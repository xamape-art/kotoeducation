/**
 * Novedades del panel, la más reciente primero.
 *
 * Tras una actualización, el panel abre una ventana con las novedades que esa
 * persona aún no ha visto (src/components/admin/Novedades.tsx). Al publicar una
 * mejora visible, añade una entrada arriba del todo con un id nuevo y mayor que
 * los anteriores (fecha + letra), escrita para quien usa el panel, no en jerga.
 */

export type Novedad = {
  id: string // 'AAAA-MM-DD' + letra, ordena de más antigua a más nueva
  fecha: string // 'AAAA-MM-DD'
  titulo: string
  cambios: string[]
}

export const NOVEDADES: Novedad[] = [
  {
    id: '2026-12-20a',
    fecha: '2026-12-20',
    titulo: 'Stripe como forma de pago',
    cambios: [
      'Ya puedes elegir Stripe al cobrar una cita, al marcar una factura como cobrada y al apuntar un ingreso en Contabilidad.',
      'Sirve para apuntar pagos que ya has recibido por Stripe. Los pedidos de la tienda online se siguen registrando solos, como Tarjeta.',
      'En Contabilidad los cobros por Stripe llevan una etiqueta de color naranja.',
    ],
  },
  {
    id: '2026-12-18g',
    fecha: '2026-12-18',
    titulo: 'Más avisos para evitar sustos',
    cambios: [
      'Si las copias automáticas de cada noche dejan de hacerse, sale un aviso rojo en el Dashboard y en Copias de seguridad.',
      'Las fotos nuevas de la galería ya no se publican solas: «Visible en web» viene desmarcado, y si lo marcas avisa de que se verá en la web.',
      'Antes de marcar un pedido como enviado, la app pide confirmación, porque el correo al cliente no se puede deshacer.',
      'En la factura, junto a la fecha, se explica que no se puede cambiar una vez creada.',
    ],
  },
  {
    id: '2026-12-18f',
    fecha: '2026-12-18',
    titulo: 'Botón «Más» en el móvil y avisos más claros',
    cambios: [
      'En el móvil, el botón «Más» de la barra de abajo da acceso a Pedidos, Tienda, Tarifas, Galería, Copias de seguridad y Manual.',
      'Al eliminar una factura cobrada, la app avisa de que también se elimina su ingreso en Contabilidad.',
      'Al pasar a pendiente una factura con citas, avisa de que los cobros del calendario que se quitaron al cobrarla no vuelven.',
      'Al cancelar un pedido, recuerda que su factura y su ingreso no se borran.',
    ],
  },
  {
    id: '2026-12-18e',
    fecha: '2026-12-18',
    titulo: 'Manual del panel',
    cambios: [
      'Nuevo botón «Manual» arriba y en el menú: explica cómo funciona cada parte del panel.',
      'Tiene un índice para ir directamente al tema que te interese y un buscador.',
    ],
  },
  {
    id: '2026-12-18d',
    fecha: '2026-12-18',
    titulo: 'Copias de seguridad en el panel',
    cambios: [
      'Nueva pantalla «Copias de seguridad» (botón «Copias» arriba y en el menú). Con «Hacer copia ahora» guardas una copia cuando quieras, con una nota opcional.',
      'Ahí están también las copias automáticas de cada noche, guardadas 30 días. Las manuales no caducan.',
      'Cualquier copia se puede restaurar desde el panel, entera o solo algunos apartados. Antes se enseña qué va a cambiar y se guarda sola una copia de cómo estaba todo, para poder deshacerlo.',
    ],
  },
  {
    id: '2026-12-18c',
    fecha: '2026-12-18',
    titulo: 'Ventana de novedades',
    cambios: [
      'Después de cada actualización verás esta ventana con lo que ha cambiado.',
      'Puedes volver a abrirla cuando quieras con el botón «Novedades» de arriba.',
    ],
  },
  {
    id: '2026-12-18b',
    fecha: '2026-12-18',
    titulo: 'Facturas y citas: cada cobro cuenta una sola vez',
    cambios: [
      'Al crear o editar una factura, marca en «Citas incluidas en la factura» las citas que cobra. Se añaden solas como conceptos.',
      'Una cita incluida en una factura ya no se puede cobrar desde el calendario: lleva la etiqueta «Facturada» o «Cobrada» con el número de factura.',
      'Si una cita ya estaba cobrada en el calendario, al marcar la factura como cobrada se avisa en rojo y se quita ese cobro, para no contarlo dos veces.',
      'En las facturas antiguas pendientes sale un aviso naranja si el cliente tiene citas cobradas en el calendario que podrían estar repetidas.',
    ],
  },
  {
    id: '2026-12-18a',
    fecha: '2026-12-18',
    titulo: 'Bizum como forma de pago',
    cambios: [
      'Ya puedes elegir Bizum al cobrar una cita, al marcar una factura como cobrada y al apuntar un ingreso en Contabilidad.',
      'En Contabilidad los cobros por Bizum llevan una etiqueta de color cian.',
    ],
  },
  {
    id: '2026-11-05a',
    fecha: '2026-11-05',
    titulo: 'Aviso de versión nueva y direcciones completas',
    cambios: [
      'Si se publica una actualización mientras tienes el panel abierto, sale un aviso para recargar.',
      'Las direcciones de los clientes tienen campos para código postal, población y provincia.',
      'Al escribir un concepto en una factura se sugieren las tarifas y los conceptos de facturas anteriores.',
    ],
  },
  {
    id: '2026-10-29a',
    fecha: '2026-10-29',
    titulo: 'Agenda y copias de seguridad',
    cambios: [
      'El calendario tiene agenda para reuniones, avisos y fechas de impuestos.',
      'Cada noche se hace una copia de seguridad que llega por correo, y con el botón «Copia» puedes descargarla en Excel.',
      'Las fotos borradas pasan a una papelera antes de eliminarse del todo.',
    ],
  },
]

export const ULTIMA_NOVEDAD = NOVEDADES[0]?.id ?? ''
