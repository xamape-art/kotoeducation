'use client'

import { useMemo, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { BookOpen, Search, AlertTriangle, Info, ArrowUp } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { MANUAL, type Bloque, type Seccion } from '@/lib/manual'

// **negrita**, !!importante (rojo)!! and [texto](/admin/ruta) inside manual text
function rich(text: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /\*\*(.+?)\*\*|!!(.+?)!!|\[(.+?)\]\((.+?)\)/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    if (m[1]) out.push(<strong key={m.index} className="font-semibold text-foreground">{m[1]}</strong>)
    else if (m[2])
      out.push(
        <span key={m.index} className="font-medium text-[#8b0000]">
          {rich(m[2])}
        </span>
      )
    else
      out.push(
        <Link key={m.index} href={m[3]} className="text-primary underline underline-offset-2">
          {m[2]}
        </Link>
      )
    last = re.lastIndex
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

function BloqueView({ b }: { b: Bloque }) {
  switch (b.tipo) {
    case 'p':
      return <p>{rich(b.texto)}</p>
    case 'pasos':
      return (
        <ol className="list-decimal pl-5 space-y-1">
          {b.items.map((i) => (
            <li key={i}>{rich(i)}</li>
          ))}
        </ol>
      )
    case 'lista':
      return (
        <ul className="list-disc pl-5 space-y-1">
          {b.items.map((i) => (
            <li key={i}>{rich(i)}</li>
          ))}
        </ul>
      )
    case 'aviso':
      return (
        <div className="flex gap-2 rounded-lg border border-red-300 bg-red-50 p-3 text-red-900">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          <p>{rich(b.texto)}</p>
        </div>
      )
    case 'nota':
      return (
        <div className="flex gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-blue-900">
          <Info className="h-4 w-4 mt-0.5 shrink-0" />
          <p>{rich(b.texto)}</p>
        </div>
      )
    case 'tabla':
      return (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40">
              <tr>
                {b.cabecera.map((c) => (
                  <th key={c} className="text-left font-medium text-foreground px-3 py-2">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {b.filas.map((f, i) => (
                <tr key={i}>
                  {f.map((c, j) => (
                    <td key={j} className="px-3 py-2 align-top">
                      {rich(c)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
  }
}

const textoDe = (s: Seccion) =>
  [
    s.titulo,
    s.resumen,
    ...s.apartados.flatMap((a) => [
      a.titulo,
      ...a.bloques.flatMap((b) =>
        b.tipo === 'tabla' ? [...b.cabecera, ...b.filas.flat()] : 'items' in b ? b.items : [b.texto]
      ),
    ]),
  ]
    .join(' ')
    .toLowerCase()

// Accents don't matter when searching ("facturacion" finds "facturación")
const normal = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export default function ManualPage() {
  const [q, setQ] = useState('')
  const indexed = useMemo(() => MANUAL.map((s) => ({ s, text: normal(textoDe(s)) })), [])
  const words = normal(q).split(/\s+/).filter(Boolean)
  const visibles = words.length ? indexed.filter((x) => words.every((w) => x.text.includes(w))).map((x) => x.s) : MANUAL

  return (
    <div className="max-w-5xl">
      <div id="inicio" className="scroll-mt-4 mb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight flex items-center gap-2">
          <BookOpen className="h-7 w-7 text-primary" />
          Manual del panel
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Cómo funciona cada parte del panel de Koto Education. Pulsa un tema del índice para ir directamente.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-8 items-start">
        {/* Index */}
        <nav className="lg:sticky lg:top-0 space-y-3 rounded-xl border bg-card p-4">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar en el manual" value={q} onChange={(e) => setQ(e.target.value)} className="pl-8" />
          </div>
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Índice</p>
          <ol className="space-y-2 text-sm">
            {visibles.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="font-medium hover:text-primary">
                  {s.titulo}
                </a>
                <ul className="mt-1 ml-3 space-y-0.5 border-l pl-3">
                  {s.apartados.map((a) => (
                    <li key={a.id}>
                      <a href={`#${s.id}-${a.id}`} className="text-xs text-muted-foreground hover:text-primary">
                        {a.titulo}
                      </a>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
            {visibles.length === 0 && <li className="text-muted-foreground text-xs">Nada coincide con «{q}».</li>}
          </ol>
        </nav>

        {/* Content */}
        <div className="space-y-10 min-w-0">
          {visibles.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-4 space-y-5">
              <div className="border-b pb-2">
                <h2 className="font-display text-2xl font-bold tracking-tight">{s.titulo}</h2>
                <p className="text-muted-foreground text-sm mt-1">{rich(s.resumen)}</p>
              </div>
              {s.apartados.map((a) => (
                <div key={a.id} id={`${s.id}-${a.id}`} className="scroll-mt-4 space-y-2.5 text-sm text-muted-foreground leading-relaxed">
                  <h3 className="text-base font-semibold text-foreground">{a.titulo}</h3>
                  {a.bloques.map((b, i) => (
                    <BloqueView key={i} b={b} />
                  ))}
                </div>
              ))}
              <a href="#inicio" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary">
                <ArrowUp className="h-3 w-3" />
                Volver al índice
              </a>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
