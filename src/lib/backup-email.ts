import { buildBackupWorkbook, backupSummary, type BackupData } from '@/lib/backup'
import { sendEmail, emailLayout, escapeHtml, OWNER_EMAIL } from '@/lib/email'

const uiDate = (date: string) => date.split('-').reverse().join('/')

// Emails a data copy as Excel (to read) + JSON (to restore). Returns the summary lines.
export async function emailBackupData(data: BackupData, date: string, opts: { manual?: boolean; note?: string | null } = {}) {
  const xlsx = await buildBackupWorkbook(data, date)
  const summary = backupSummary(data)
  const title = opts.manual ? `Copia manual del ${uiDate(date)}` : `Copia de seguridad del ${uiDate(date)}`

  const sent = await sendEmail({
    to: OWNER_EMAIL,
    subject: `${opts.manual ? 'Copia manual' : 'Copia de seguridad'} Koto Education · ${date}`,
    html: emailLayout(
      title,
      `${opts.note ? `<p><strong>Nota:</strong> ${escapeHtml(opts.note)}</p>` : ''}
       <p>Adjunta va la copia de todos los datos del panel:</p>
       <ul>${summary.map((s) => `<li>${s}</li>`).join('')}</ul>
       <p><strong>copia-${date}.xlsx</strong>: para consultar los datos en Excel o Google Sheets.<br>
       <strong>copia-${date}.json</strong>: para restaurar la base de datos si hiciera falta.</p>
       <p>También está guardada en el panel, en <strong>Copias de seguridad</strong>, desde donde se puede restaurar.</p>
       ${opts.manual ? '' : '<p>Si hoy se han subido fotos, llegan en otro correo "Fotos nuevas".</p>'}
       <p style="color:#999;font-size:12px">Contiene datos personales de clientes: no reenvíes este correo.</p>`
    ),
    attachments: [
      {
        filename: `copia-${date}.xlsx`,
        content: xlsx,
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      },
      { filename: `copia-${date}.json`, content: JSON.stringify({ date, tables: data }), contentType: 'application/json' },
    ],
  })
  if (!sent) throw new Error('No se pudo enviar el correo con los datos')
  return summary
}
