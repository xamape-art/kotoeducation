'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ArrowLeft, Plus, Trash2, Loader2, AlertTriangle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { calcTotals, calcTotalsFromGross, formatEuro, formatInvoiceNumber, formatDate, DEFAULT_VAT_RATE } from '@/lib/invoice'
import { alertDbError } from '@/lib/db-error'
import { todayDb } from '@/lib/dates'
import type { Client, Invoice, Service } from '@/types'
import { loadInvoiceApts, removeAptIncomes, aptLabel, sumIncome, chargedSummary, type InvoiceApt } from '@/lib/invoice-appointments'
import AddressFields, { parseAddress, formatAddress, type AddressParts } from '@/components/admin/AddressFields'

const nativeSelect =
  'h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

// Lines are edited as strings so the inputs can be empty while typing
type DraftLine = { description: string; quantity: string; price: string }

const emptyLine: DraftLine = { description: '', quantity: '1', price: '' }

const round2 = (n: number) => Math.round(n * 100) / 100
// Base prices derived from IVA-included prices keep extra decimals so totals add up
const round6 = (n: number) => Math.round(n * 1e6) / 1e6

export default function InvoiceForm({ invoice, initialClientId }: { invoice?: Invoice; initialClientId?: string }) {
  const supabase = createClient()
  const router = useRouter()

  const [clients, setClients] = useState<Client[]>([])
  const [services, setServices] = useState<Service[]>([])
  // Descriptions used in previous invoices, offered as suggestions on each line
  const [pastConcepts, setPastConcepts] = useState<{ description: string; price: number }[]>([])
  const [saving, setSaving] = useState(false)

  const [clientId, setClientId] = useState(invoice?.client_id || '')
  const [clientName, setClientName] = useState(invoice?.client_name || '')
  const [clientNif, setClientNif] = useState(invoice?.client_nif || '')
  const [address, setAddress] = useState<AddressParts>(() => parseAddress(invoice?.client_address))
  const [date, setDate] = useState(invoice?.date || todayDb())
  const [vatRate, setVatRate] = useState(String(invoice?.vat_rate ?? DEFAULT_VAT_RATE))
  // Tarifas are public prices with IVA included, so the user types final prices by default
  const [pricesIncludeVat, setPricesIncludeVat] = useState(true)
  const [notes, setNotes] = useState(invoice?.notes || '')
  // Appointments of the client that this invoice bills (so they can't also be charged from the calendar)
  const [clientApts, setClientApts] = useState<InvoiceApt[]>([])
  const [selectedApts, setSelectedApts] = useState<Set<string>>(new Set())
  const [aptsLoaded, setAptsLoaded] = useState(false)
  const [lines, setLines] = useState<DraftLine[]>(
    invoice
      ? invoice.items.map((i) => ({
          description: i.description,
          quantity: String(i.quantity),
          price: String(round2(i.unit_price * (1 + Number(invoice.vat_rate) / 100))),
        }))
      : [{ ...emptyLine }]
  )

  useEffect(() => {
    const load = async () => {
      const [{ data: c, error: cErr }, { data: s }, { data: past }] = await Promise.all([
        supabase.from('clients').select('*').order('name'),
        supabase.from('services').select('*').eq('active', true).order('name'),
        supabase.from('invoices').select('items, vat_rate').order('date', { ascending: false }).limit(300),
      ])
      if (cErr) alertDbError(cErr, 'cargar los clientes')
      setClients(c || [])
      setServices(s || [])

      // Most recent use of each description wins; price shown IVA included like the inputs
      const seen = new Map<string, { description: string; price: number }>()
      for (const inv of (past || []) as Pick<Invoice, 'items' | 'vat_rate'>[]) {
        for (const item of inv.items || []) {
          const key = item.description?.trim().toLowerCase()
          if (!key || seen.has(key)) continue
          seen.set(key, {
            description: item.description.trim(),
            price: round2(item.unit_price * (1 + Number(inv.vat_rate) / 100)),
          })
        }
      }
      setPastConcepts([...seen.values()])

      // Coming from a client's page: fill in their details
      const preselected = !invoice && initialClientId ? c?.find((cl) => cl.id === initialClientId) : undefined
      if (preselected) {
        setClientId(preselected.id)
        setClientName(preselected.name)
        setClientNif(preselected.nif || '')
        setAddress(parseAddress(preselected.address))
      }
    }
    load()
  }, [])

  useEffect(() => {
    if (!clientId && !invoice) return
    let cancelled = false
    loadInvoiceApts(supabase, { clientId: clientId || undefined, invoiceId: invoice?.id })
      .then((apts) => {
        if (cancelled) return
        setClientApts(apts)
        if (!aptsLoaded) {
          setSelectedApts(new Set(apts.filter((a) => invoice && a.invoice?.id === invoice.id).map((a) => a.id)))
          setAptsLoaded(true)
        }
      })
      .catch((err) => alertDbError(err, 'cargar las citas del cliente'))
    return () => {
      cancelled = true
    }
  }, [clientId])

  const vat = Number(vatRate) || 0

  const filledLines = lines.filter((l) => l.description.trim())
  const items = filledLines.map((l) => {
    const price = Number(l.price) || 0
    return {
      description: l.description.trim(),
      quantity: Number(l.quantity) || 0,
      unit_price: pricesIncludeVat ? round6(price / (1 + vat / 100)) : price,
    }
  })
  const totals = pricesIncludeVat
    ? calcTotalsFromGross(
        filledLines.reduce((s, l) => s + (Number(l.quantity) || 0) * (Number(l.price) || 0), 0),
        vat
      )
    : calcTotals(items, vat)

  const handleSelectClient = (id: string) => {
    setClientId(id)
    setSelectedApts(new Set())
    if (!id && !invoice) setClientApts([])
    const client = clients.find((c) => c.id === id)
    if (client) {
      setClientName(client.name)
      setClientNif(client.nif || '')
      setAddress(parseAddress(client.address))
    }
  }

  const updateLine = (index: number, patch: Partial<DraftLine>) => {
    setLines((prev) => prev.map((l, i) => (i === index ? { ...l, ...patch } : l)))
  }

  // Tarifas first, then past concepts that aren't already a tarifa
  const conceptOptions = [
    ...services.map((s) => ({ description: s.name, price: Number(s.price) })),
    ...pastConcepts.filter((p) => !services.some((s) => s.name.trim().toLowerCase() === p.description.toLowerCase())),
  ]

  // Picking a known concept fills its usual price if the line has none yet
  const handleDescriptionChange = (index: number, value: string) => {
    const match = conceptOptions.find((o) => o.description === value)
    setLines((prev) =>
      prev.map((l, i) =>
        i !== index ? l : { ...l, description: value, price: match && !l.price ? String(match.price) : l.price }
      )
    )
  }

  const addService = (serviceId: string) => {
    const service = services.find((s) => s.id === serviceId)
    if (!service) return
    const line = { description: service.name, quantity: '1', price: String(service.price) }
    setLines((prev) => {
      const blank = prev.findIndex((l) => !l.description && !l.price)
      return blank >= 0 ? prev.map((l, i) => (i === blank ? line : l)) : [...prev, line]
    })
  }

  // Ticking an appointment adds it as a line; unticking removes that line if it wasn't changed
  const aptLineDescription = (a: InvoiceApt) => aptLabel(a)
  const aptLinePrice = (a: InvoiceApt) => String(pricesIncludeVat ? a.price : round6(a.price / (1 + vat / 100)))

  const toggleApt = (a: InvoiceApt) => {
    const next = new Set(selectedApts)
    if (next.has(a.id)) {
      next.delete(a.id)
      setLines((prev) => {
        const rest = prev.filter((l) => !(l.description === aptLineDescription(a) && l.quantity === '1' && l.price === aptLinePrice(a)))
        return rest.length ? rest : [{ ...emptyLine }]
      })
    } else {
      next.add(a.id)
      const line = { description: aptLineDescription(a), quantity: '1', price: aptLinePrice(a) }
      setLines((prev) => {
        if (prev.some((l) => l.description === line.description)) return prev
        const blank = prev.findIndex((l) => !l.description && !l.price)
        return blank >= 0 ? prev.map((l, i) => (i === blank ? line : l)) : [...prev, line]
      })
    }
    setSelectedApts(next)
  }

  const selectedList = clientApts.filter((a) => selectedApts.has(a.id))
  const chargedSelected = selectedList.filter((a) => a.income)

  // Keeps invoice_appointments in step with the ticked appointments
  const saveAptLinks = async (invoiceId: string) => {
    const { error: delErr } = await supabase.from('invoice_appointments').delete().eq('invoice_id', invoiceId)
    if (delErr) throw delErr
    if (!selectedApts.size) return
    const { error } = await supabase
      .from('invoice_appointments')
      .insert([...selectedApts].map((appointment_id) => ({ invoice_id: invoiceId, appointment_id })))
    if (error) {
      if (error.code === '23505') {
        throw new Error('Alguna de las citas marcadas ya está incluida en otra factura. Recarga la página y revísalo.')
      }
      throw error
    }
  }

  const handleSave = async () => {
    if (!clientName.trim()) {
      alert('El nombre del cliente es obligatorio.')
      return
    }
    if (items.length === 0) {
      alert('Añade al menos un concepto.')
      return
    }

    // A paid invoice already has its income: calendar charges of newly ticked appointments would count twice
    const newlyCharged = invoice?.status === 'paid' ? chargedSelected.filter((a) => a.invoice?.id !== invoice.id) : []
    if (
      newlyCharged.length &&
      !confirm(
        `Esta factura ya está cobrada y estas citas también se cobraron en el calendario:\n\n${chargedSummary(newlyCharged)}\n\n` +
          `Para no contar el dinero dos veces, se eliminarán esos ${newlyCharged.length === 1 ? 'cobro' : 'cobros'} ` +
          `(${formatEuro(sumIncome(newlyCharged))}) de Contabilidad y quedará solo el ingreso de la factura. ¿Continuar?`
      )
    ) {
      return
    }

    setSaving(true)
    try {
      const payload = {
        date,
        client_id: clientId || null,
        client_name: clientName.trim(),
        client_nif: clientNif.trim() || null,
        client_address: formatAddress(address),
        items,
        vat_rate: vat,
        subtotal: totals.subtotal,
        vat_amount: totals.vatAmount,
        total: totals.total,
        notes: notes.trim() || null,
      }

      // Remember the NIF on the client record for next time
      if (clientId && clientNif.trim()) {
        await supabase.from('clients').update({ nif: clientNif.trim().toUpperCase() }).eq('id', clientId)
      }

      if (invoice) {
        const { error } = await supabase.from('invoices').update(payload).eq('id', invoice.id)
        if (error) throw error
        await saveAptLinks(invoice.id)
        await removeAptIncomes(supabase, newlyCharged)
        // A paid invoice has an income in Contabilidad that must keep the same amount
        if (invoice.income_id) {
          const { error: incErr } = await supabase
            .from('income')
            .update({ amount: totals.total, description: `Factura ${invoice.number} · ${payload.client_name}` })
            .eq('id', invoice.income_id)
          if (incErr) throw incErr
        }
        router.push(`/admin/facturas/${invoice.id}`)
      } else {
        const year = Number(date.slice(0, 4))
        const { data: last, error: lastErr } = await supabase
          .from('invoices')
          .select('seq, date')
          .eq('year', year)
          .order('seq', { ascending: false })
          .limit(1)
        if (lastErr) throw lastErr

        // Numbers must follow the dates: a new invoice can't be dated before the previous one
        const lastDate = last?.[0]?.date
        if (lastDate && date < lastDate) {
          alert(
            `La última factura de ${year} es del ${formatDate(lastDate)}. ` +
              'La nueva factura no puede tener una fecha anterior, porque la numeración debe seguir el orden de las fechas.'
          )
          setSaving(false)
          return
        }
        const seq = (last?.[0]?.seq || 0) + 1

        const { data, error } = await supabase
          .from('invoices')
          .insert([{ ...payload, year, seq, number: formatInvoiceNumber(year, seq) }])
          .select()
        if (error) throw error
        try {
          await saveAptLinks(data[0].id)
        } catch (linkErr) {
          // The invoice exists: open it and let the admin fix the appointments from "Editar"
          alertDbError(linkErr, 'guardar las citas de la factura')
        }
        router.push(`/admin/facturas/${data[0].id}`)
      }
    } catch (err) {
      alertDbError(err, 'guardar la factura')
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon" className="rounded-xl">
          <Link href={invoice ? `/admin/facturas/${invoice.id}` : '/admin/facturas'}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">
            {invoice ? `Editar factura ${invoice.number}` : 'Nueva factura'}
          </h1>
          {!invoice && (
            <p className="text-muted-foreground text-sm">El número se asigna automáticamente al guardar.</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Client */}
        <Card className="border border-border/60 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-base font-semibold">Cliente</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Seleccionar cliente</Label>
              <select className={nativeSelect} value={clientId} onChange={(e) => handleSelectClient(e.target.value)}>
                <option value="">— Escribir datos a mano —</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Nombre *</Label>
              <Input value={clientName} onChange={(e) => setClientName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>DNI / NIF</Label>
              <Input placeholder="Opcional" value={clientNif} onChange={(e) => setClientNif(e.target.value)} />
            </div>
            <AddressFields value={address} onChange={setAddress} />
          </CardContent>
        </Card>

        {/* Invoice data */}
        <Card className="border border-border/60 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-base font-semibold">Datos de la factura</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Fecha</Label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} disabled={!!invoice} />
                <p className="text-[11px] text-muted-foreground leading-snug">
                  {invoice
                    ? 'No se puede cambiar una vez creada, por la numeración.'
                    : 'Revísala bien: una vez creada no se podrá cambiar.'}
                </p>
              </div>
              <div className="space-y-1.5">
                <Label>IVA (%)</Label>
                <Input type="number" value={vatRate} onChange={(e) => setVatRate(e.target.value)} />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-primary"
                checked={pricesIncludeVat}
                onChange={(e) => setPricesIncludeVat(e.target.checked)}
              />
              Los precios que escribo ya incluyen IVA
            </label>
            <div className="space-y-1.5">
              <Label>Notas</Label>
              <Textarea
                placeholder="Ej. Forma de pago: transferencia a ES00 0000 ..."
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Appointments billed by this invoice */}
      {(clientId || clientApts.length > 0) && (
        <Card className="border border-border/60 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-base font-semibold">Citas incluidas en la factura</CardTitle>
            <p className="text-xs text-muted-foreground">
              Marca las citas que cobra esta factura. Se añaden como conceptos y ya no se podrán cobrar desde el calendario,
              para que el ingreso no se cuente dos veces.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            {clientApts.length === 0 ? (
              <p className="text-sm text-muted-foreground">Este cliente no tiene citas.</p>
            ) : (
              <div className="max-h-72 overflow-y-auto rounded-md border divide-y">
                {clientApts.map((a) => {
                  const otherInvoice = a.invoice && a.invoice.id !== invoice?.id ? a.invoice : null
                  return (
                    <label
                      key={a.id}
                      className={`flex items-center gap-3 px-3 py-2 text-sm ${otherInvoice ? 'opacity-50' : 'cursor-pointer hover:bg-muted/30'}`}
                    >
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-primary"
                        checked={selectedApts.has(a.id)}
                        disabled={!!otherInvoice}
                        onChange={() => toggleApt(a)}
                      />
                      <span className="flex-1 min-w-0 truncate">{aptLabel(a)}</span>
                      {otherInvoice ? (
                        <span className="text-xs text-muted-foreground shrink-0">En factura {otherInvoice.number}</span>
                      ) : a.income ? (
                        <span className="text-xs font-medium text-red-700 shrink-0">Ya cobrada en el calendario</span>
                      ) : null}
                      <span className="w-16 text-right font-medium shrink-0">{formatEuro(a.price)}</span>
                    </label>
                  )
                })}
              </div>
            )}
            {chargedSelected.length > 0 && (
              <div className="flex gap-2 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800">
                <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                <p>
                  {chargedSelected.length === 1 ? 'Una cita marcada ya está cobrada' : `${chargedSelected.length} citas marcadas ya están cobradas`}{' '}
                  en el calendario ({formatEuro(sumIncome(chargedSelected))}). Cuando la factura quede cobrada, esos cobros
                  se quitarán de Contabilidad y quedará solo el ingreso de la factura, para no contar el dinero dos veces.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Lines */}
      <Card className="border border-border/60 shadow-sm">
        <CardHeader className="pb-3 flex flex-row items-center justify-between gap-3 space-y-0">
          <CardTitle className="font-display text-base font-semibold">Conceptos</CardTitle>
          <select
            className={`${nativeSelect} max-w-56`}
            value=""
            onChange={(e) => addService(e.target.value)}
          >
            <option value="">+ Añadir desde tarifas</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({Number(s.price).toFixed(2)}€)
              </option>
            ))}
          </select>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="hidden sm:grid grid-cols-[1fr_80px_110px_90px_32px] gap-2 text-[11px] uppercase tracking-wider text-muted-foreground">
            <span>Descripción</span>
            <span>Cant.</span>
            <span>Precio {pricesIncludeVat ? '(IVA incl.)' : '(sin IVA)'}</span>
            <span className="text-right">Importe</span>
            <span />
          </div>
          <datalist id="invoice-concepts">
            {conceptOptions.map((o) => (
              <option key={o.description} value={o.description}>
                {formatEuro(o.price)}
              </option>
            ))}
          </datalist>
          {lines.map((line, index) => (
            <div key={index} className="grid grid-cols-[1fr_32px] sm:grid-cols-[1fr_80px_110px_90px_32px] gap-2 items-center border-b sm:border-0 pb-3 sm:pb-0">
              <Input
                list="invoice-concepts"
                autoComplete="off"
                placeholder="Elige o escribe un concepto"
                value={line.description}
                onChange={(e) => handleDescriptionChange(index, e.target.value)}
                className="col-span-1"
              />
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-md text-destructive hover:text-destructive hover:bg-destructive/10 sm:order-last"
                onClick={() => setLines((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : [{ ...emptyLine }]))}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
              <div className="col-span-2 sm:col-span-1 sm:contents grid grid-cols-3 gap-2">
                <Input
                  type="number"
                  min="0"
                  step="0.5"
                  value={line.quantity}
                  onChange={(e) => updateLine(index, { quantity: e.target.value })}
                />
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={line.price}
                  onChange={(e) => updateLine(index, { price: e.target.value })}
                />
                <span className="text-sm font-medium text-right self-center">
                  {formatEuro((Number(line.quantity) || 0) * (Number(line.price) || 0))}
                </span>
              </div>
            </div>
          ))}
          <Button variant="outline" size="sm" className="rounded-xl" onClick={() => setLines((prev) => [...prev, { ...emptyLine }])}>
            <Plus className="h-4 w-4 mr-1" />
            Añadir línea
          </Button>

          {/* Totals */}
          <div className="ml-auto max-w-xs space-y-1.5 pt-4 border-t text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Base imponible</span>
              <span>{formatEuro(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">IVA ({vat}%)</span>
              <span>{formatEuro(totals.vatAmount)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold pt-1.5 border-t">
              <span>Total</span>
              <span className="text-primary">{formatEuro(totals.total)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button asChild variant="outline">
          <Link href={invoice ? `/admin/facturas/${invoice.id}` : '/admin/facturas'}>Cancelar</Link>
        </Button>
        <Button onClick={handleSave} disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
          {invoice ? 'Guardar cambios' : 'Crear factura'}
        </Button>
      </div>
    </div>
  )
}
