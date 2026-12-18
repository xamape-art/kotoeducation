import { NextResponse } from 'next/server'
import { timingSafeEqual } from 'node:crypto'
import {
  fetchBackupData,
  todayInSpain,
  newPhotoBatches,
  downloadPhoto,
  emptyOldTrash,
} from '@/lib/backup'
import { sendEmail, emailLayout, OWNER_EMAIL } from '@/lib/email'
import { emailBackupData } from '@/lib/backup-email'
import { createStoredBackup, pruneAutoBackups } from '@/lib/backup-store'

export const maxDuration = 300

// Photos uploaded in this window are emailed. A bit more than a day, so a cron that runs
// late never leaves a gap (a photo may arrive twice, never zero times).
const PHOTO_WINDOW_HOURS = 26

// Only Vercel Cron may call this: it sends "Authorization: Bearer <CRON_SECRET>"
function isAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  const given = Buffer.from(request.headers.get('authorization') || '')
  const expected = Buffer.from(`Bearer ${secret}`)
  return given.length === expected.length && timingSafeEqual(given, expected)
}

const uiDate = (date: string) => date.split('-').reverse().join('/')

async function emailNewPhotos(date: string) {
  const since = new Date(Date.now() - PHOTO_WINDOW_HOURS * 3600000)
  const { batches, tooBig } = await newPhotoBatches(since)

  for (const [i, batch] of batches.entries()) {
    const attachments = []
    for (const f of batch) {
      // Keep the folder in the name (e.g. pets__<client>__foto.jpg) so it can be put back in place
      attachments.push({ filename: f.path.replace(/\//g, '__'), content: await downloadPhoto(f.path) })
    }
    const part = batches.length > 1 ? ` (${i + 1} de ${batches.length})` : ''
    const note =
      i === 0 && tooBig.length
        ? `<p>Estas fotos pesan demasiado para el correo y no van adjuntas (siguen guardadas en Supabase): ${tooBig
            .map((f) => f.path)
            .join(', ')}</p>`
        : ''
    const sent = await sendEmail({
      to: OWNER_EMAIL,
      subject: `Fotos nuevas Koto Education · ${date}${part}`,
      html: emailLayout(
        `Fotos nuevas del ${uiDate(date)}${part}`,
        `<p>Copia de las ${batch.length} foto(s) subidas a la galería, a las mascotas o a la tienda.</p>${note}`
      ),
      attachments,
    })
    if (!sent) throw new Error(`No se pudo enviar el correo de fotos${part}`)
  }
  return { emails: batches.length, photos: batches.flat().length, tooBig: tooBig.length }
}

// Nightly backup: data as Excel + JSON, new photos, and emptying the photo trash
export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }

  const date = todayInSpain()
  try {
    // Data first: a problem with the photos must never cost us the data copy
    const data = await fetchBackupData()
    // Also kept in the panel (Copias de seguridad) so it can be restored from there
    let stored: string | null = null
    try {
      stored = (await createStoredBackup('auto', { data })).backup.id
      await pruneAutoBackups()
    } catch (err) {
      console.error('Storing the nightly copy failed:', err)
    }
    const summary = await emailBackupData(data, date)
    const photos = await emailNewPhotos(date)
    const trashEmptied = await emptyOldTrash()
    return NextResponse.json({ ok: true, date, summary, stored, photos, trashEmptied })
  } catch (err) {
    console.error('Backup failed:', err)
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
