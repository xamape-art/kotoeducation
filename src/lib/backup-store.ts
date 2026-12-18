/**
 * Copias de seguridad guardadas en el panel (bucket privado "copias" + tabla backups).
 * Solo para código de servidor: usa la service role.
 */
import { createAdminClient } from '@/lib/supabase/admin'
import { fetchBackupData, listTables, type BackupData } from '@/lib/backup'

export const BACKUP_BUCKET = 'copias'
// Nightly copies older than this are removed from the panel (they stay in Gmail)
export const AUTO_KEEP_DAYS = 30

export type BackupKind = 'auto' | 'manual' | 'pre_restore'

export type StoredBackup = {
  id: string
  created_at: string
  kind: BackupKind
  note: string | null
  path: string
  size: number
  counts: Record<string, number>
  created_by: string | null
}

// Sections the admin can restore. Tables are listed parents first, and the
// sections in an order that keeps foreign keys satisfied when restored together.
export const RESTORE_GROUPS: { key: string; label: string; tables: string[] }[] = [
  { key: 'clientes', label: 'Clientes y mascotas', tables: ['clients', 'pets'] },
  { key: 'tarifas', label: 'Tarifas', tables: ['services'] },
  { key: 'citas', label: 'Citas e informes de paseo', tables: ['appointments', 'walk_reports'] },
  { key: 'contabilidad', label: 'Contabilidad (ingresos y gastos)', tables: ['income', 'expenses'] },
  { key: 'facturas', label: 'Facturas', tables: ['invoices', 'invoice_appointments'] },
  { key: 'tienda', label: 'Tienda y pedidos', tables: ['products', 'shop_settings', 'orders'] },
  { key: 'agenda', label: 'Agenda', tables: ['agenda_events'] },
  { key: 'galeria', label: 'Galería (datos de las fotos)', tables: ['gallery_photos'] },
  { key: 'contacto', label: 'Solicitudes de contacto', tables: ['contact_requests'] },
]
const KNOWN_TABLES = RESTORE_GROUPS.flatMap((g) => g.tables)

// Groups with the tables of this backup; tables not listed above go to "Otros"
export function groupsFor(data: BackupData) {
  const groups = RESTORE_GROUPS.map((g) => ({ ...g, tables: g.tables.filter((t) => t in data) })).filter(
    (g) => g.tables.length
  )
  const others = Object.keys(data).filter((t) => !KNOWN_TABLES.includes(t))
  if (others.length) groups.push({ key: 'otros', label: 'Otros datos', tables: others })
  return groups
}

function stampNow() {
  // 2026-12-18T21-05-33 in Spanish time, safe as a file name
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date())
  return parts.replace(' ', 'T').replace(/:/g, '-')
}

// Saves the given data (or a fresh read of everything) as a stored copy
export async function createStoredBackup(
  kind: BackupKind,
  opts: { note?: string | null; createdBy?: string | null; data?: BackupData } = {}
) {
  const supabase = createAdminClient()
  const data = opts.data ?? (await fetchBackupData())
  const stamp = stampNow()
  const path = `${kind}/${stamp}-${crypto.randomUUID().slice(0, 8)}.json`
  const body = JSON.stringify({ date: stamp.slice(0, 10), createdAt: new Date().toISOString(), tables: data })

  const { error: upErr } = await supabase.storage
    .from(BACKUP_BUCKET)
    .upload(path, new Blob([body], { type: 'application/json' }), { contentType: 'application/json' })
  if (upErr) throw new Error(`No se pudo guardar la copia: ${upErr.message}`)

  const counts = Object.fromEntries(Object.entries(data).map(([t, rows]) => [t, rows.length]))
  const { data: row, error } = await supabase
    .from('backups')
    .insert([{ kind, note: opts.note?.trim() || null, path, size: body.length, counts, created_by: opts.createdBy || null }])
    .select()
    .single()
  if (error) {
    await supabase.storage.from(BACKUP_BUCKET).remove([path])
    throw new Error(`No se pudo apuntar la copia: ${error.message}`)
  }
  return { backup: row as StoredBackup, data }
}

export async function listStoredBackups() {
  const { data, error } = await createAdminClient()
    .from('backups')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw new Error(`No se pudo leer la lista de copias: ${error.message}`)
  return (data || []) as StoredBackup[]
}

export async function loadStoredBackup(id: string) {
  const supabase = createAdminClient()
  const { data: row, error } = await supabase.from('backups').select('*').eq('id', id).single()
  if (error || !row) throw new Error('Esa copia no existe.')
  const { data: file, error: dlErr } = await supabase.storage.from(BACKUP_BUCKET).download(row.path)
  if (dlErr || !file) throw new Error('No se pudo abrir el archivo de la copia.')
  const parsed = JSON.parse(await file.text())
  return { backup: row as StoredBackup, data: parsed.tables as BackupData }
}

export async function deleteStoredBackup(id: string) {
  const supabase = createAdminClient()
  const { data: row, error } = await supabase.from('backups').select('path').eq('id', id).single()
  if (error || !row) throw new Error('Esa copia no existe.')
  await supabase.storage.from(BACKUP_BUCKET).remove([row.path])
  const { error: delErr } = await supabase.from('backups').delete().eq('id', id)
  if (delErr) throw new Error(`No se pudo borrar la copia: ${delErr.message}`)
}

// Removes nightly copies older than AUTO_KEEP_DAYS
export async function pruneAutoBackups() {
  const supabase = createAdminClient()
  const limit = new Date(Date.now() - AUTO_KEEP_DAYS * 86400000).toISOString()
  const { data: old, error } = await supabase.from('backups').select('id, path').eq('kind', 'auto').lt('created_at', limit)
  if (error) throw new Error(`No se pudo limpiar las copias antiguas: ${error.message}`)
  if (!old?.length) return 0
  await supabase.storage.from(BACKUP_BUCKET).remove(old.map((b) => b.path))
  await supabase.from('backups').delete().in('id', old.map((b) => b.id))
  return old.length
}

// ─── Restore ──────────────────────────────────────────────────────────────────

const same = (a: Record<string, unknown>, b: Record<string, unknown>) =>
  Object.keys(a).every((k) => JSON.stringify(a[k] ?? null) === JSON.stringify(b[k] ?? null))

export type GroupPlan = {
  key: string
  label: string
  recovered: number // in the copy, missing now: they come back
  reverted: number // changed since the copy: they go back to how they were
  unchanged: number
  newer: number // created after the copy: they stay as they are
}

// What restoring these groups would do, compared with the data as it is now
export async function planRestore(data: BackupData, groupKeys: string[] | 'all') {
  const current = await fetchBackupData()
  const groups = groupsFor(data).filter((g) => groupKeys === 'all' || groupKeys.includes(g.key))
  return groups.map((g): GroupPlan => {
    const plan = { key: g.key, label: g.label, recovered: 0, reverted: 0, unchanged: 0, newer: 0 }
    for (const t of g.tables) {
      const now = new Map((current[t] || []).map((r) => [String(r.id), r]))
      const inCopy = new Set<string>()
      for (const row of data[t] || []) {
        const id = String(row.id)
        inCopy.add(id)
        const existing = now.get(id)
        if (!existing) plan.recovered++
        else if (same(row, existing)) plan.unchanged++
        else plan.reverted++
      }
      for (const id of now.keys()) if (!inCopy.has(id)) plan.newer++
    }
    return plan
  })
}

const FRIENDLY: Record<string, string> = {
  '23503':
    'Falta algo de otro apartado (por ejemplo, el cliente de una cita o la tarifa de un servicio). ' +
    'Marca también ese apartado o restaura todo. No se ha cambiado nada.',
  '23505':
    'Algún registro de la copia choca con otro creado después (por ejemplo, el mismo número de factura). ' +
    'No se ha cambiado nada. Pide ayuda técnica para recuperarlo.',
}

// Restores the chosen groups in one transaction, after saving a "before restoring" copy
export async function restoreBackup(id: string, groupKeys: string[] | 'all', createdBy: string | null) {
  const { backup, data } = await loadStoredBackup(id)
  const existing = new Set(await listTables())
  const groups = groupsFor(data).filter((g) => groupKeys === 'all' || groupKeys.includes(g.key))
  const tables = groups.flatMap((g) => g.tables).filter((t) => existing.has(t))
  if (!tables.length) throw new Error('No hay nada que restaurar en los apartados elegidos.')

  const when = new Date(backup.created_at).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })
  const { backup: safety } = await createStoredBackup('pre_restore', {
    note: `Antes de restaurar la copia del ${when} (${groups.map((g) => g.label).join(', ')})`,
    createdBy,
  })

  const payload = Object.fromEntries(tables.map((t) => [t, data[t]]))
  const { data: result, error } = await createAdminClient().rpc('restore_backup_tables', { payload, tables })
  if (error) {
    // Nothing was changed, so the safety copy isn't needed
    await deleteStoredBackup(safety.id).catch(() => {})
    throw new Error(FRIENDLY[error.code] || `No se pudo restaurar: ${error.message}. No se ha cambiado nada.`)
  }
  return { safety, restored: result as Record<string, number> }
}
