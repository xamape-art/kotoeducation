import type { createClient } from '@/lib/supabase/client'
import { formatDate, formatEuro } from '@/lib/invoice'

type Supabase = ReturnType<typeof createClient>

// An appointment as seen from an invoice: who it is, whether it was already charged
// from the calendar (income) and which invoice includes it, if any.
export type InvoiceApt = {
  id: string
  date: string
  time: string
  price: number
  status: string
  service: string
  pet: string
  income: { id: string; date: string; amount: number; payment_method: string } | null
  invoice: { id: string; number: string; status: 'pending' | 'paid' } | null
}

const APT_FIELDS = 'id, date, time, price, status, services(name), pets(name)'

type Named = { name: string }
type AptRow = { id: string; date: string; time: string; price: number; status: string; services: unknown; pets: unknown }

// Supabase types a joined row as an array or an object depending on the relation
export const one = <T,>(v: unknown): T | null => ((Array.isArray(v) ? v[0] : v) as T) ?? null

export const aptLabel = (a: Pick<InvoiceApt, 'service' | 'pet' | 'date'>) =>
  [a.service, a.pet, formatDate(a.date)].filter(Boolean).join(' · ')

export const sumIncome = (apts: InvoiceApt[]) => apts.reduce((s, a) => s + Number(a.income?.amount || 0), 0)

export const chargedSummary = (apts: InvoiceApt[]) =>
  apts.map((a) => `• ${aptLabel(a)}: ${formatEuro(Number(a.income?.amount || 0))}`).join('\n')

// Loads a client's recent appointments and/or the ones linked to an invoice
export async function loadInvoiceApts(
  supabase: Supabase,
  opts: { clientId?: string; invoiceId?: string; limit?: number }
): Promise<InvoiceApt[]> {
  let linkedIds: string[] = []
  if (opts.invoiceId) {
    const { data, error } = await supabase
      .from('invoice_appointments')
      .select('appointment_id')
      .eq('invoice_id', opts.invoiceId)
    if (error) throw error
    linkedIds = (data || []).map((r) => r.appointment_id)
  }

  const queries = []
  if (opts.clientId) {
    queries.push(
      supabase
        .from('appointments')
        .select(APT_FIELDS)
        .eq('client_id', opts.clientId)
        .neq('status', 'cancelled')
        .order('date', { ascending: false })
        .limit(opts.limit ?? 60)
    )
  }
  if (linkedIds.length) queries.push(supabase.from('appointments').select(APT_FIELDS).in('id', linkedIds))
  const results = await Promise.all(queries)

  const rows = new Map<string, AptRow>()
  for (const r of results) {
    if (r.error) throw r.error
    for (const row of (r.data || []) as AptRow[]) rows.set(row.id, row)
  }
  const ids = [...rows.keys()]
  if (!ids.length) return []

  const [links, incomes] = await Promise.all([
    supabase.from('invoice_appointments').select('appointment_id, invoices(id, number, status)').in('appointment_id', ids),
    supabase.from('income').select('id, appointment_id, date, amount, payment_method').in('appointment_id', ids),
  ])
  if (links.error) throw links.error
  if (incomes.error) throw incomes.error

  const invoiceByApt = new Map<string, InvoiceApt['invoice']>()
  for (const l of links.data || []) invoiceByApt.set(l.appointment_id, one<NonNullable<InvoiceApt['invoice']>>(l.invoices))
  const incomeByApt = new Map<string, InvoiceApt['income']>()
  for (const i of incomes.data || []) incomeByApt.set(i.appointment_id, i)

  return [...rows.values()]
    .map((row) => ({
      id: row.id,
      date: row.date,
      time: row.time,
      price: Number(row.price),
      status: row.status,
      service: one<Named>(row.services)?.name || '',
      pet: one<Named>(row.pets)?.name || '',
      income: incomeByApt.get(row.id) || null,
      invoice: invoiceByApt.get(row.id) || null,
    }))
    .sort((a, b) => (a.date === b.date ? b.time.localeCompare(a.time) : b.date.localeCompare(a.date)))
}

// Removes the calendar charges of appointments now billed by a paid invoice, so the money counts once
export async function removeAptIncomes(supabase: Supabase, apts: InvoiceApt[]) {
  const ids = apts.map((a) => a.income?.id).filter(Boolean) as string[]
  if (!ids.length) return
  const { error } = await supabase.from('income').delete().in('id', ids)
  if (error) throw error
}
