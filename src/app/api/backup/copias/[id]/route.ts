import { NextResponse } from 'next/server'
import { getAdminUser } from '@/lib/admin-server'
import { buildBackupWorkbook } from '@/lib/backup'
import { loadStoredBackup, deleteStoredBackup } from '@/lib/backup-store'

export const maxDuration = 60

// Admin only: download a stored copy as Excel (default) or as the JSON file used to restore
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!(await getAdminUser())) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  try {
    const { backup, data } = await loadStoredBackup(id)
    const name = `copia-${backup.path.split('/').pop()!.slice(0, 19)}`
    if (new URL(request.url).searchParams.get('formato') === 'json') {
      return new NextResponse(JSON.stringify({ date: name.slice(6, 16), tables: data }), {
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="${name}.json"`,
          'Cache-Control': 'no-store',
        },
      })
    }
    const xlsx = await buildBackupWorkbook(data, name.slice(6, 16))
    return new NextResponse(new Uint8Array(xlsx), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${name}.xlsx"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (err) {
    return NextResponse.json({ error: String((err as Error).message || err) }, { status: 500 })
  }
}

// Admin only: delete a stored copy (the emailed one, if any, stays in Gmail)
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!(await getAdminUser())) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  try {
    await deleteStoredBackup(id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json({ error: String((err as Error).message || err) }, { status: 500 })
  }
}
