'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import AvisoCopias from '@/components/admin/AvisoCopias'
import {
  DatabaseBackup,
  Download,
  History,
  Loader2,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react'

type Kind = 'auto' | 'manual' | 'pre_restore'

type Backup = {
  id: string
  created_at: string
  kind: Kind
  note: string | null
  size: number
  created_by: string | null
  summary: { label: string; count: number }[]
}

type Group = { key: string; label: string; count: number }
type GroupPlan = { key: string; label: string; recovered: number; reverted: number; unchanged: number; newer: number }

const KIND: Record<Kind, { label: string; className: string }> = {
  manual: { label: 'Manual', className: 'bg-blue-50 border-blue-200 text-blue-700' },
  auto: { label: 'Automática', className: 'bg-gray-50 border-gray-200 text-gray-600' },
  pre_restore: { label: 'Antes de restaurar', className: 'bg-amber-50 border-amber-200 text-amber-700' },
}

const whenLabel = (iso: string) =>
  new Date(iso).toLocaleString('es-ES', {
    timeZone: 'Europe/Madrid',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

const sizeLabel = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error || 'Algo ha fallado. Inténtalo de nuevo.')
  return body as T
}

export default function CopiasPage() {
  const [loading, setLoading] = useState(true)
  const [backups, setBackups] = useState<Backup[]>([])
  const [autoKeepDays, setAutoKeepDays] = useState(30)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [note, setNote] = useState('')
  const [creating, setCreating] = useState(false)
  const [created, setCreated] = useState<{ emailed: boolean } | null>(null)

  // Restore dialog
  const [target, setTarget] = useState<Backup | null>(null)
  const [groups, setGroups] = useState<Group[]>([])
  const [mode, setMode] = useState<'all' | 'some'>('all')
  const [chosen, setChosen] = useState<Set<string>>(new Set())
  const [plan, setPlan] = useState<GroupPlan[] | null>(null)
  const [confirmText, setConfirmText] = useState('')
  const [working, setWorking] = useState(false)
  const [restoreError, setRestoreError] = useState<string | null>(null)
  const [restored, setRestored] = useState<{ safetyAt: string } | null>(null)

  const load = () =>
    api<{ backups: Backup[]; autoKeepDays: number }>('/api/backup/copias')
      .then((r) => {
        setBackups(r.backups)
        setAutoKeepDays(r.autoKeepDays)
        setLoadError(null)
      })
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false))

  useEffect(() => {
    load()
  }, [])

  const handleCreate = async () => {
    setCreating(true)
    setCreated(null)
    try {
      const r = await api<{ backup: Backup; emailed: boolean }>('/api/backup/copias', {
        method: 'POST',
        body: JSON.stringify({ note }),
      })
      setBackups((prev) => [r.backup, ...prev])
      setCreated({ emailed: r.emailed })
      setNote('')
    } catch (err) {
      alert((err as Error).message)
    } finally {
      setCreating(false)
    }
  }

  const handleDelete = async (b: Backup) => {
    const warning =
      b.kind === 'pre_restore'
        ? '\n\nEs la copia de cómo estaba todo antes de una restauración: sin ella no podrás deshacerla.'
        : ''
    if (!confirm(`¿Borrar la copia del ${whenLabel(b.created_at)}?${warning}`)) return
    try {
      await api(`/api/backup/copias/${b.id}`, { method: 'DELETE' })
      setBackups((prev) => prev.filter((x) => x.id !== b.id))
    } catch (err) {
      alert((err as Error).message)
    }
  }

  const openRestore = async (b: Backup) => {
    setTarget(b)
    setGroups([])
    setMode('all')
    setChosen(new Set())
    setPlan(null)
    setConfirmText('')
    setRestoreError(null)
    setRestored(null)
    try {
      const r = await api<{ groups: Group[] }>(`/api/backup/copias/${b.id}/restaurar`)
      setGroups(r.groups)
    } catch (err) {
      setRestoreError((err as Error).message)
    }
  }

  const selection = (): string[] | 'all' => (mode === 'all' ? 'all' : [...chosen])

  const handleSimulate = async () => {
    if (!target) return
    if (mode === 'some' && chosen.size === 0) {
      setRestoreError('Marca al menos un apartado.')
      return
    }
    setWorking(true)
    setRestoreError(null)
    try {
      const r = await api<{ plan: GroupPlan[] }>(`/api/backup/copias/${target.id}/restaurar`, {
        method: 'POST',
        body: JSON.stringify({ groups: selection(), simular: true }),
      })
      setPlan(r.plan)
    } catch (err) {
      setRestoreError((err as Error).message)
    } finally {
      setWorking(false)
    }
  }

  const handleRestore = async () => {
    if (!target) return
    setWorking(true)
    setRestoreError(null)
    try {
      const r = await api<{ safetyAt: string }>(`/api/backup/copias/${target.id}/restaurar`, {
        method: 'POST',
        body: JSON.stringify({ groups: selection(), confirmar: confirmText.trim().toUpperCase() }),
      })
      setRestored({ safetyAt: r.safetyAt })
      load()
    } catch (err) {
      setRestoreError((err as Error).message)
    } finally {
      setWorking(false)
    }
  }

  const changes = plan ? plan.reduce((s, p) => s + p.recovered + p.reverted, 0) : 0

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Copias de seguridad</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Guardan todos los datos del panel: clientes, mascotas, citas, facturas, contabilidad, agenda y tienda. Las fotos
          tienen su propia copia por correo.
        </p>
      </div>

      <AvisoCopias />

      {/* Make a copy now */}
      <Card className="border border-border/60 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="font-display text-base font-semibold flex items-center gap-2">
            <DatabaseBackup className="h-4 w-4 text-primary" />
            Hacer una copia ahora
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Útil antes de un cambio grande, de cerrar el año o de presentar impuestos. Se guarda aquí sin fecha de caducidad
            y llega también por correo.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="backup-note">Nota (opcional)</Label>
              <Input
                id="backup-note"
                placeholder="Ej. Antes de cerrar el año"
                value={note}
                maxLength={200}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <Button className="sm:self-end" onClick={handleCreate} disabled={creating}>
              {creating ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <DatabaseBackup className="h-4 w-4 mr-1" />}
              {creating ? 'Haciendo copia…' : 'Hacer copia ahora'}
            </Button>
          </div>
          {created && (
            <p className="flex items-center gap-1.5 text-sm text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              Copia hecha y guardada.{' '}
              {created.emailed ? 'También se ha enviado por correo.' : 'No se ha podido enviar por correo, pero está guardada aquí.'}
            </p>
          )}
        </CardContent>
      </Card>

      {/* List */}
      <Card className="border border-border/60 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="font-display text-base font-semibold flex items-center gap-2">
            <History className="h-4 w-4 text-primary" />
            Copias guardadas
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Cada noche se hace una copia automática, que se guarda {autoKeepDays} días. Las manuales y las de «Antes de
            restaurar» se guardan hasta que las borres.
          </p>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : loadError ? (
            <p className="text-sm text-destructive px-6 py-8 text-center">{loadError}</p>
          ) : backups.length === 0 ? (
            <p className="text-sm text-muted-foreground px-6 py-8 text-center">
              Todavía no hay copias guardadas. Haz la primera con «Hacer copia ahora».
            </p>
          ) : (
            <ul className="divide-y">
              {backups.map((b) => (
                <li key={b.id} className="px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold capitalize">{whenLabel(b.created_at)}</span>
                      <Badge variant="outline" className={`text-[10px] py-0 px-1.5 font-normal ${KIND[b.kind].className}`}>
                        {KIND[b.kind].label}
                      </Badge>
                    </div>
                    {b.note && <p className="text-sm mt-0.5">{b.note}</p>}
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">
                      {b.summary
                        .filter((s) => ['Clientes', 'Citas', 'Facturas', 'Ingresos'].includes(s.label))
                        .map((s) => `${s.count} ${s.label.toLowerCase()}`)
                        .join(' · ')}{' '}
                      · {sizeLabel(b.size)}
                      {b.created_by && ` · ${b.created_by}`}
                    </p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button asChild variant="ghost" size="sm" className="h-8 px-2 text-xs">
                      <a href={`/api/backup/copias/${b.id}`} download title="Descargar en Excel">
                        <Download className="h-3.5 w-3.5 mr-1" />
                        Excel
                      </a>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 px-2.5 text-xs border-amber-300 text-amber-800 hover:bg-amber-50"
                      onClick={() => openRestore(b)}
                    >
                      <History className="h-3.5 w-3.5 mr-1" />
                      Restaurar
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => handleDelete(b)}
                      title="Borrar copia"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Restore dialog */}
      <Dialog open={!!target} onOpenChange={(o) => !o && !working && setTarget(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Restaurar la copia</DialogTitle>
          </DialogHeader>
          {target && restored ? (
            <div className="space-y-4 pt-2">
              <div className="flex gap-2 rounded-md border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">
                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
                <p>
                  Restaurado. Los datos han vuelto a como estaban el {whenLabel(target.created_at)}.
                </p>
              </div>
              <div className="flex gap-2 rounded-md border p-3 text-sm">
                <ShieldCheck className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                <p>
                  Justo antes se ha guardado una copia de cómo estaba todo ({whenLabel(restored.safetyAt)}, «Antes de
                  restaurar»). Si te has equivocado, restaura esa copia y todo volverá a como estaba.
                </p>
              </div>
              <div className="flex justify-end">
                <Button onClick={() => window.location.reload()}>Cerrar y recargar</Button>
              </div>
            </div>
          ) : target ? (
            <div className="space-y-4 pt-2">
              <p className="text-sm">
                Copia del <strong className="capitalize">{whenLabel(target.created_at)}</strong>
                {target.note && <> · {target.note}</>}
              </p>

              {/* Step 1: what */}
              <div className="space-y-2">
                <p className="text-sm font-medium">1. ¿Qué quieres recuperar?</p>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="radio"
                    className="accent-primary"
                    checked={mode === 'all'}
                    onChange={() => {
                      setMode('all')
                      setPlan(null)
                    }}
                  />
                  Todo
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="radio"
                    className="accent-primary"
                    checked={mode === 'some'}
                    onChange={() => {
                      setMode('some')
                      setPlan(null)
                    }}
                  />
                  Solo algunos apartados
                </label>
                {mode === 'some' && (
                  <div className="ml-6 space-y-1.5 rounded-md border p-3">
                    {groups.length === 0 && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                    {groups.map((g) => (
                      <label key={g.key} className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          className="h-4 w-4 accent-primary"
                          checked={chosen.has(g.key)}
                          onChange={() => {
                            const next = new Set(chosen)
                            if (next.has(g.key)) next.delete(g.key)
                            else next.add(g.key)
                            setChosen(next)
                            setPlan(null)
                          }}
                        />
                        <span className="flex-1">{g.label}</span>
                        <span className="text-xs text-muted-foreground">{g.count}</span>
                      </label>
                    ))}
                  </div>
                )}
                {!plan && (
                  <Button variant="outline" size="sm" onClick={handleSimulate} disabled={working}>
                    {working && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                    Ver qué cambiaría
                  </Button>
                )}
              </div>

              {/* Step 2: preview */}
              {plan && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">2. Esto es lo que cambiaría</p>
                  <div className="rounded-md border overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-muted/40 text-muted-foreground">
                        <tr>
                          <th className="text-left font-medium px-2 py-1.5">Apartado</th>
                          <th className="text-right font-medium px-2 py-1.5">Se recuperan</th>
                          <th className="text-right font-medium px-2 py-1.5">Vuelven a como estaban</th>
                          <th className="text-right font-medium px-2 py-1.5">Nuevos, se quedan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {plan.map((p) => (
                          <tr key={p.key}>
                            <td className="px-2 py-1.5">{p.label}</td>
                            <td className="px-2 py-1.5 text-right font-medium">{p.recovered || '–'}</td>
                            <td className="px-2 py-1.5 text-right font-medium">{p.reverted || '–'}</td>
                            <td className="px-2 py-1.5 text-right text-muted-foreground">{p.newer || '–'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    «Se recuperan»: estaban en la copia y ahora no existen (por ejemplo, borrados por error). «Vuelven a como
                    estaban»: se han modificado desde la copia y perderán esos cambios. Lo creado después de la copia no se toca.
                  </p>
                  {changes === 0 && (
                    <p className="text-sm text-emerald-700">No hay nada que cambiar: los datos ya están como en la copia.</p>
                  )}
                </div>
              )}

              {/* Step 3: confirm */}
              {plan && changes > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">3. Confirmar</p>
                  <div className="flex gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                    <ShieldCheck className="h-4 w-4 mt-0.5 shrink-0" />
                    <p>
                      Antes de restaurar se guardará sola una copia de cómo está todo ahora, para poder deshacerlo.
                    </p>
                  </div>
                  <Label htmlFor="confirm-restore">Escribe RESTAURAR para confirmar</Label>
                  <Input
                    id="confirm-restore"
                    autoComplete="off"
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                  />
                </div>
              )}

              {restoreError && (
                <div className="flex gap-2 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800">
                  <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                  <p>{restoreError}</p>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setTarget(null)} disabled={working}>
                  Cancelar
                </Button>
                {plan && changes > 0 && (
                  <Button
                    variant="destructive"
                    onClick={handleRestore}
                    disabled={working || confirmText.trim().toUpperCase() !== 'RESTAURAR'}
                  >
                    {working && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                    {working ? 'Restaurando…' : 'Restaurar'}
                  </Button>
                )}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
