'use client'

/**
 * Aviso si la copia automática de cada noche ha dejado de hacerse.
 * Si falla (por ejemplo, por la configuración en Vercel), nadie se enteraría
 * hasta el día que hiciera falta restaurar.
 */

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, Info } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

// One night plus a margin for a late run
const MAX_HORAS = 36

type Estado = { tipo: 'ok' } | { tipo: 'ninguna' } | { tipo: 'vieja'; dias: number; fecha: string }

export default function AvisoCopias({ enlace = false }: { enlace?: boolean }) {
  const [estado, setEstado] = useState<Estado | null>(null)

  useEffect(() => {
    let vivo = true
    createClient()
      .from('backups')
      .select('created_at')
      .eq('kind', 'auto')
      .order('created_at', { ascending: false })
      .limit(1)
      .then(({ data, error }) => {
        if (!vivo || error) return
        const ultima = data?.[0]?.created_at as string | undefined
        if (!ultima) return setEstado({ tipo: 'ninguna' })
        const horas = (Date.now() - new Date(ultima).getTime()) / 3600000
        setEstado(
          horas <= MAX_HORAS
            ? { tipo: 'ok' }
            : {
                tipo: 'vieja',
                dias: Math.floor(horas / 24),
                fecha: new Date(ultima).toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid' }),
              }
        )
      })
    return () => {
      vivo = false
    }
  }, [])

  if (!estado || estado.tipo === 'ok') return null

  if (estado.tipo === 'ninguna') {
    return (
      <div className="flex gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
        <Info className="h-4 w-4 mt-0.5 shrink-0" />
        <p>
          Todavía no hay ninguna copia automática guardada en el panel. La primera se hace de noche: si mañana sigue sin
          aparecer, avisa a quien lleve la parte técnica.
          {enlace && (
            <>
              {' '}
              <Link href="/admin/copias" className="underline font-medium">
                Ver copias
              </Link>
            </>
          )}
        </p>
      </div>
    )
  }

  return (
    <div className="flex gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-900">
      <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
      <p>
        <strong>Las copias automáticas no se están haciendo.</strong> La última es del {estado.fecha} (hace {estado.dias}{' '}
        {estado.dias === 1 ? 'día' : 'días'}). Haz una copia manual ahora y avisa a quien lleve la parte técnica.
        {enlace && (
          <>
            {' '}
            <Link href="/admin/copias" className="underline font-medium">
              Ir a Copias de seguridad
            </Link>
          </>
        )}
      </p>
    </div>
  )
}
