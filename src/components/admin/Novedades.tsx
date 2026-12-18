'use client'

/**
 * «Novedades»: botón en la cabecera y ventana con lo que ha cambiado.
 *
 * Cada navegador recuerda la última novedad vista (localStorage). Si después
 * de una actualización hay alguna más nueva, la ventana se abre sola con las
 * que faltan por ver; al cerrarla se dan por vistas.
 */

import { useState, useSyncExternalStore } from 'react'
import { Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { NOVEDADES, ULTIMA_NOVEDAD } from '@/lib/novedades'
import { formatDate } from '@/lib/invoice'

const CLAVE = 'koto-novedades-vista'
const EVENTO = 'koto-novedades'
// Primera vez en este navegador: se enseñan solo las más recientes
const PRIMERA_VEZ = 3

const suscribir = (cb: () => void) => {
  window.addEventListener('storage', cb)
  window.addEventListener(EVENTO, cb)
  return () => {
    window.removeEventListener('storage', cb)
    window.removeEventListener(EVENTO, cb)
  }
}
const leer = () => {
  try {
    return localStorage.getItem(CLAVE) ?? ''
  } catch {
    return ULTIMA_NOVEDAD
  }
}
// En el servidor todo cuenta como visto, para no pintar nada que luego cambie
const leerEnServidor = () => ULTIMA_NOVEDAD

export default function Novedades() {
  const vista = useSyncExternalStore(suscribir, leer, leerEnServidor)
  const [abierta, setAbierta] = useState(false)

  const pendientes = vista
    ? NOVEDADES.filter((n) => n.id > vista)
    : NOVEDADES.slice(0, PRIMERA_VEZ)
  const hayNuevas = pendientes.length > 0
  const visible = abierta || hayNuevas
  // Abierta a mano se ven todas; sola, solo las que faltan por ver
  const lista = abierta ? NOVEDADES : pendientes
  const nuevas = new Set(pendientes.map((n) => n.id))

  const cerrar = () => {
    try {
      localStorage.setItem(CLAVE, ULTIMA_NOVEDAD)
    } catch {
      // Sin almacenamiento (modo privado): se volverá a ver, no pasa nada
    }
    window.dispatchEvent(new Event(EVENTO))
    setAbierta(false)
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setAbierta(true)}
        className="relative h-8 px-2.5 rounded-lg gap-1.5 text-xs font-medium text-muted-foreground"
        title="Ver las novedades del panel"
      >
        <Sparkles className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Novedades</span>
        {hayNuevas && <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-primary" />}
      </Button>

      <Dialog open={visible} onOpenChange={(o) => (o ? setAbierta(true) : cerrar())}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              {abierta ? 'Novedades del panel' : 'Novedades de esta actualización'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-5 pt-1">
            {lista.map((n) => (
              <section key={n.id} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-sm font-semibold">
                    {n.titulo}
                    {abierta && nuevas.has(n.id) && (
                      <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">Nuevo</span>
                    )}
                  </h3>
                  <span className="text-xs text-muted-foreground shrink-0">{formatDate(n.fecha)}</span>
                </div>
                <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
                  {n.cambios.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <div className="flex justify-end pt-2">
            <Button onClick={cerrar}>Entendido</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
