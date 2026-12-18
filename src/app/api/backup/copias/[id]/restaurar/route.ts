import { NextResponse } from 'next/server'
import { getAdminUser } from '@/lib/admin-server'
import { loadStoredBackup, groupsFor, planRestore, restoreBackup } from '@/lib/backup-store'

export const maxDuration = 120

const fail = (err: unknown) =>
  NextResponse.json({ error: String((err as Error)?.message || err) }, { status: 500 })

const parseGroups = (v: unknown): string[] | 'all' | null =>
  v === 'all' ? 'all' : Array.isArray(v) && v.length && v.every((g) => typeof g === 'string') ? v : null

// Admin only: the sections this copy can restore
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!(await getAdminUser())) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  try {
    const { data } = await loadStoredBackup(id)
    return NextResponse.json({
      groups: groupsFor(data).map((g) => ({
        key: g.key,
        label: g.label,
        count: g.tables.reduce((s, t) => s + (data[t]?.length || 0), 0),
      })),
    })
  } catch (err) {
    return fail(err)
  }
}

// Admin only: { groups, simular: true } shows what would change; { groups, confirmar: "RESTAURAR" } restores
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await getAdminUser()
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const body = await request.json().catch(() => ({}))
  const groups = parseGroups(body.groups)
  if (!groups) return NextResponse.json({ error: 'Elige qué quieres restaurar.' }, { status: 400 })

  try {
    if (body.simular) {
      const { data } = await loadStoredBackup(id)
      return NextResponse.json({ plan: await planRestore(data, groups) })
    }
    if (body.confirmar !== 'RESTAURAR') {
      return NextResponse.json({ error: 'Escribe RESTAURAR para confirmar.' }, { status: 400 })
    }
    const { safety, restored } = await restoreBackup(id, groups, user.email || null)
    return NextResponse.json({ ok: true, safetyId: safety.id, safetyAt: safety.created_at, restored })
  } catch (err) {
    return fail(err)
  }
}
