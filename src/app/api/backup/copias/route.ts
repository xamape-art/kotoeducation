import { NextResponse } from 'next/server'
import { getAdminUser } from '@/lib/admin-server'
import { TABLE_LABELS, todayInSpain } from '@/lib/backup'
import { createStoredBackup, listStoredBackups, AUTO_KEEP_DAYS } from '@/lib/backup-store'
import { emailBackupData } from '@/lib/backup-email'

export const maxDuration = 60

const summaryOf = (counts: Record<string, number>) =>
  Object.keys(TABLE_LABELS)
    .filter((t) => t in counts)
    .map((t) => ({ label: TABLE_LABELS[t], count: counts[t] }))

// Admin only: the stored copies, newest first
export async function GET() {
  if (!(await getAdminUser())) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  try {
    const backups = await listStoredBackups()
    return NextResponse.json({
      autoKeepDays: AUTO_KEEP_DAYS,
      backups: backups.map((b) => ({ ...b, summary: summaryOf(b.counts) })),
    })
  } catch (err) {
    return NextResponse.json({ error: String((err as Error).message || err) }, { status: 500 })
  }
}

// Admin only: make a manual copy now (kept in the panel and emailed)
export async function POST(request: Request) {
  const user = await getAdminUser()
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const body = await request.json().catch(() => ({}))
  const note = typeof body.note === 'string' ? body.note.slice(0, 200) : null

  try {
    const { backup, data } = await createStoredBackup('manual', { note, createdBy: user.email || null })
    let emailed = true
    try {
      await emailBackupData(data, todayInSpain(), { manual: true, note })
    } catch (err) {
      console.error('Emailing the manual copy failed:', err)
      emailed = false
    }
    return NextResponse.json({ backup: { ...backup, summary: summaryOf(backup.counts) }, emailed })
  } catch (err) {
    return NextResponse.json({ error: String((err as Error).message || err) }, { status: 500 })
  }
}
