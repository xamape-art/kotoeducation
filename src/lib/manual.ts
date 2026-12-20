/**
 * Manual del panel (pantalla /admin/manual).
 *
 * Escrito para quien usa el panel, sin jerga. Al cambiar cómo funciona algo
 * del panel, actualiza aquí el apartado que corresponda en el mismo commit.
 *
 * Formato dentro de los textos:
 *   **negrita**  ·  !!importante, en rojo!!  ·  [enlace](/admin/ruta)
 */

export type Bloque =
  | { tipo: 'p'; texto: string }
  | { tipo: 'pasos'; items: string[] }
  | { tipo: 'lista'; items: string[] }
  | { tipo: 'aviso'; texto: string } // recuadro rojo
  | { tipo: 'nota'; texto: string } // recuadro azul
  | { tipo: 'tabla'; cabecera: string[]; filas: string[][] }

export type Apartado = { id: string; titulo: string; bloques: Bloque[] }
export type Seccion = { id: string; titulo: string; resumen: string; apartados: Apartado[] }

const p = (texto: string): Bloque => ({ tipo: 'p', texto })
const pasos = (...items: string[]): Bloque => ({ tipo: 'pasos', items })
const lista = (...items: string[]): Bloque => ({ tipo: 'lista', items })
const aviso = (texto: string): Bloque => ({ tipo: 'aviso', texto })
const nota = (texto: string): Bloque => ({ tipo: 'nota', texto })
const tabla = (cabecera: string[], ...filas: string[][]): Bloque => ({ tipo: 'tabla', cabecera, filas })

export const MANUAL: Seccion[] = [
  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'empezar',
    titulo: 'Primeros pasos',
    resumen: 'Entrar al panel, moverse por él y cambiar la contraseña.',
    apartados: [
      {
        id: 'entrar',
        titulo: 'Entrar y salir',
        bloques: [
          pasos(
            'Abre la página de acceso y escribe tu **Email de administrador** y tu **Contraseña**.',
            'Pulsa **Iniciar sesión**. Entrarás en el [Dashboard](/admin/dashboard).',
            'Para salir, pulsa **Salir** arriba a la derecha (o **Cerrar sesión** al final del menú lateral).'
          ),
          nota(
            'Solo pueden entrar las cuentas de administración de Koto Education. Si otra cuenta intenta entrar, vuelve a la página de acceso sin mensaje. No hay opción de «he olvidado la contraseña»: si la pierdes, pide ayuda técnica.'
          ),
        ],
      },
      {
        id: 'menu',
        titulo: 'El menú',
        bloques: [
          p(
            'En el ordenador, el menú está a la izquierda: Dashboard, Clientes, Calendario, Contabilidad, Facturas, Pedidos, Tienda, Tarifas, Galería, Copias de seguridad y Manual.'
          ),
          p(
            'En el móvil, la barra de abajo tiene Dashboard, Clientes, Calendario, Finanzas (es Contabilidad), Facturas y **Más**. **Más** abre el resto: Pedidos, Tienda, Tarifas, Galería, Copias de seguridad y Manual.'
          ),
          p('Arriba hay botones con icono para **Novedades**, **Manual**, **Copias**, **Contraseña** y **Salir**.'),
        ],
      },
      {
        id: 'contrasena',
        titulo: 'Cambiar la contraseña',
        bloques: [
          pasos(
            'Pulsa **Contraseña** en la barra de arriba.',
            'Escribe la **Nueva contraseña** y repítela en **Repite la contraseña**. Debe tener al menos 10 caracteres.',
            'Pulsa **Guardar**. Saldrá «Contraseña cambiada».'
          ),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'dashboard',
    titulo: 'Dashboard',
    resumen: 'El resumen del negocio de un vistazo: ingresos, clientes, facturas pendientes, agenda y próximas citas.',
    apartados: [
      {
        id: 'cifras',
        titulo: 'Qué se ve',
        bloques: [
          lista(
            '**Ingresos del mes**, comparados con el mes anterior (en verde si suben, en rojo si bajan).',
            '**Clientes**: el total y cuántos se han dado de alta este mes.',
            '**Facturas pendientes de cobro**: el importe total y cuántas son.',
            '**Agenda y avisos**: los eventos sin hacer de los próximos 14 días. Los atrasados salen con borde rojo y «Atrasado».',
            '**Próximas citas**: hasta 8 citas pendientes o confirmadas desde hoy.',
            '**Facturas pendientes de cobro**: hasta 8, la más antigua primero. Pulsa una para abrirla.',
            '**Ingresos últimos 6 meses**: un gráfico de barras.'
          ),
        ],
      },
      {
        id: 'acciones',
        titulo: 'Qué se puede hacer',
        bloques: [
          lista(
            'Marcar un evento de la agenda como hecho con el círculo de la izquierda. Desaparece de la lista; para desmarcarlo, ve al Calendario.',
            'Pulsar un evento para editarlo, o **+ Evento** para crear uno.',
            'Pulsar el nombre de un cliente para abrir su ficha.',
            '**Acciones rápidas**: **Nueva cita** (lleva al Calendario), **Nuevo cliente** (lleva a Clientes), **Nueva factura** (abre el formulario) e **Ingreso o gasto** (lleva a Contabilidad).'
          ),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'clientes',
    titulo: 'Clientes y mascotas',
    resumen: 'Las fichas de los clientes, con sus mascotas, su historial de citas y sus facturas.',
    apartados: [
      {
        id: 'nuevo',
        titulo: 'Dar de alta un cliente',
        bloques: [
          pasos(
            'En [Clientes](/admin/clientes), pulsa **+ Nuevo cliente**.',
            'Rellena el **Nombre** (obligatorio) y lo que tengas: teléfono, email, DNI/NIF, dirección (calle, código postal, población, provincia) y notas.',
            'Pulsa **Guardar cliente**.'
          ),
          nota('El NIF solo hace falta para hacer facturas completas, por ejemplo a empresas. Se guarda siempre en mayúsculas.'),
        ],
      },
      {
        id: 'buscar',
        titulo: 'Buscar y abrir la ficha',
        bloques: [
          p('El buscador encuentra clientes por nombre, teléfono, email o nombre de mascota mientras escribes.'),
          p('Para abrir la ficha de un cliente, pulsa la flecha **>** de su tarjeta.'),
        ],
      },
      {
        id: 'ficha',
        titulo: 'La ficha del cliente',
        bloques: [
          lista(
            'Cifras: total de citas, citas completadas, mascotas y el valor de las citas completadas (es lo que valen, no lo que se ha cobrado).',
            'Datos de contacto: al pulsar el email se abre el correo; al pulsar el teléfono, se llama.',
            '**Mascotas**, con **+ Añadir mascota**.',
            '**Historial de citas**, solo para consultar.',
            '**Facturas**, con **+ Nueva factura**, que abre una factura con este cliente ya elegido.'
          ),
          p('Con **Editar** se cambian los datos del cliente.'),
        ],
      },
      {
        id: 'mascotas',
        titulo: 'Mascotas',
        bloques: [
          pasos(
            'En la ficha del cliente, pulsa **+ Añadir mascota**.',
            'Rellena el **Nombre** (obligatorio) y lo que sepas: raza, animal, sexo, peso, edad, foto (máximo 10 MB), necesidades especiales y notas.',
            'Pulsa **Guardar**.'
          ),
          p('Con el lápiz se edita una mascota y con la papelera se elimina.'),
        ],
      },
      {
        id: 'eliminar',
        titulo: 'Eliminar un cliente o una mascota',
        bloques: [
          aviso(
            'Un cliente o una mascota con citas en el calendario no se puede eliminar. Si de verdad quieres borrarlos, elimina antes sus citas.'
          ),
          lista(
            'Al eliminar un cliente se eliminan también sus mascotas.',
            'Sus facturas se conservan, con los datos del cliente tal como estaban.'
          ),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'calendario',
    titulo: 'Calendario',
    resumen: 'Las citas de servicio y la agenda (reuniones, avisos e impuestos).',
    apartados: [
      {
        id: 'vista',
        titulo: 'Cómo se lee',
        bloques: [
          lista(
            'Se ve el mes entero; con las flechas cambias de mes y con **Hoy** vuelves al mes actual.',
            'Al pulsar un día, su detalle sale en el panel de la derecha: primero los eventos de agenda y luego las citas, por hora.',
            'Cada cita lleva el color de su tipo de servicio: Paseos (verde), Visitas (azul), Cuidado (ámbar), Educación (violeta) y otros (gris).',
            'El número de cada día se pone naranja si ese día hay un impuesto sin hacer.',
            'Las citas canceladas y los eventos hechos salen tachados.'
          ),
        ],
      },
      {
        id: 'cita',
        titulo: 'Crear o cambiar una cita',
        bloques: [
          pasos(
            'Pulsa **+ Nueva cita** (o **Crear cita** en un día vacío).',
            'Elige el **Cliente** y la **Mascota**. Si el cliente solo tiene una, se elige sola.',
            'Elige el **Servicio**: el precio y la duración se rellenan solos con los de la tarifa. Puedes cambiarlos.',
            'Pon la **Fecha** y la **Hora**, el **Estado** (por defecto, Confirmada) y notas si hace falta.',
            'Pulsa **Crear cita**.'
          ),
          p('Para cambiarla, pulsa **Editar** en la cita.'),
          nota('Cada cita guarda su propio precio: si cambias el precio de una tarifa, las citas que ya existen no cambian.'),
        ],
      },
      {
        id: 'estados',
        titulo: 'Estados de una cita',
        bloques: [
          tabla(
            ['Estado', 'Qué significa'],
            ['Pendiente', 'Falta confirmarla'],
            ['Confirmada', 'Está acordada (es el estado por defecto)'],
            ['Completada', 'Ya se ha hecho. El botón **Hecha** la pasa a este estado'],
            ['Cancelada', 'No se hará. Se pone desde **Editar** → Estado']
          ),
          p(
            'Mejor cancelar que eliminar: una cita cancelada queda en el historial del cliente. Para eliminarla, usa la papelera.'
          ),
        ],
      },
      {
        id: 'agenda',
        titulo: 'Agenda: reuniones, avisos e impuestos',
        bloques: [
          p('La agenda sirve para lo que no es una cita con un cliente: reuniones, recordatorios y fechas de impuestos.'),
          pasos(
            'Pulsa **Nuevo evento** en el Calendario (o **+ Evento** en el Dashboard).',
            'Escribe el **Título**, elige el **Tipo** (Reunión, Aviso, Impuestos u Otro) y la **Fecha**. La **Hora** es opcional: sin hora, es para todo el día.',
            'Pulsa **Guardar**.'
          ),
          p('El círculo de cada evento lo marca como hecho o lo vuelve a pendiente. Para borrarlo, ábrelo y pulsa **Eliminar**.'),
          nota(
            'Las fechas de impuestos de autónoma ya están cargadas hasta 2030: IVA (303) e IRPF (130) cada trimestre, el resumen anual de IVA (390) y la Renta. Si el último día cae en fin de semana, pasan al lunes.'
          ),
        ],
      },
      {
        id: 'cobrar',
        titulo: 'Cobrar una cita',
        bloques: [p('Se explica en [Cobros](#cobros-cita).')],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'cobros',
    titulo: 'Cobros y formas de pago',
    resumen:
      'Todo cobro acaba como un ingreso en **Contabilidad**, con su fecha, importe y forma de pago. Hay cinco formas de pago: Efectivo, Transferencia, Tarjeta, Bizum y Stripe.',
    apartados: [
      {
        id: 'resumen',
        titulo: 'Dónde se cobra',
        bloques: [
          tabla(
            ['Dónde se cobra', 'Formas de pago que se pueden elegir', 'Qué se crea en Contabilidad'],
            ['Calendario (cita)', 'Efectivo, Transferencia, Tarjeta, Bizum, Stripe', 'Un ingreso con el precio de la cita'],
            ['Factura', 'Transferencia, Efectivo, Tarjeta, Bizum, Stripe', 'Un ingreso con el total de la factura'],
            ['Contabilidad (ingreso a mano)', 'Efectivo, Transferencia, Tarjeta, Bizum, Stripe', 'El ingreso que escribas'],
            ['Tienda online', 'Se paga en la web; siempre queda como Tarjeta', 'Un ingreso y una factura ya cobrada']
          ),
          p(
            'En la lista de ingresos de Contabilidad, cada forma de pago lleva una etiqueta de color: verde Efectivo, azul Transferencia, morado Tarjeta, cian Bizum y naranja Stripe.'
          ),
        ],
      },
      {
        id: 'cita',
        titulo: 'Cobrar una cita desde el calendario',
        bloques: [
          p('Una cita se cobra con el botón **Cobrar** del calendario; sale en las citas que no están cobradas ni canceladas.'),
          pasos(
            'En **Calendario**, pulsa **Cobrar** en la cita.',
            'Revisa la **Fecha de cobro**. Por defecto es el día de la cita, o hoy si la cita es futura.',
            'Elige el **Método**. Por defecto es Efectivo.',
            'Confirma. Se crea un ingreso en Contabilidad con el precio de la cita y la descripción «servicio · mascota · cliente».'
          ),
          p('Después, la cita muestra la etiqueta **Cobrada** y pasa a estado completada si no lo estaba.'),
          lista(
            '!!El importe es siempre el precio de la cita.!! Para cobrar otra cantidad, corrige el ingreso en Contabilidad.',
            '!!Si borras una cita ya cobrada, el ingreso se queda en Contabilidad.!!',
            'Si borras ese ingreso en Contabilidad, la cita vuelve a mostrar **Cobrar**.'
          ),
          p('Si la cita está incluida en una factura, no sale **Cobrar**: se cobra desde la factura (ver «Citas incluidas en una factura»).'),
        ],
      },
      {
        id: 'factura',
        titulo: 'Cobrar una factura',
        bloques: [
          p('Una factura se cobra con **Marcar cobrada**, en la página de la factura.'),
          pasos(
            'Abre la factura en **Facturas**.',
            'Pulsa **Marcar cobrada**.',
            'Revisa la **Fecha de cobro** (por defecto, hoy).',
            'Elige el **Método**. Por defecto es Transferencia.',
            'Confirma. Se crea un ingreso en Contabilidad por el total de la factura, con la descripción «Factura número · cliente».'
          ),
          p('La factura queda **Cobrada** y su texto dice «Pagada el [fecha] mediante [forma de pago]», por ejemplo «mediante bizum».'),
          lista(
            'Para deshacer un cobro, pulsa **Marcar pendiente**. !!Se borra el ingreso de Contabilidad.!!',
            '!!Si borras la factura, también se borra su ingreso. Solo se puede borrar la última factura del año, para no dejar huecos en la numeración.!!',
            '!!El ingreso de una factura no se puede borrar ni cambiar de importe desde Contabilidad: se hace desde la factura.!!'
          ),
        ],
      },
      {
        id: 'citas-factura',
        titulo: 'Citas incluidas en una factura',
        bloques: [
          p('Cada factura guarda las citas que cobra, para que ninguna se cobre dos veces.'),
          pasos(
            'Al crear o editar la factura, marca las citas en **Citas incluidas en la factura**. Cada cita marcada se añade como concepto con su precio.',
            'Las citas ya cobradas en el calendario salen con el texto rojo «Ya cobrada en el calendario». Las que están en otra factura salen bloqueadas con «En factura número».',
            'Al pulsar **Marcar cobrada**, si alguna cita ya estaba cobrada en el calendario, la ventana lo avisa en rojo. Al guardar, se borran esos cobros de Contabilidad y queda solo el ingreso de la factura.'
          ),
          p(
            'En el calendario, una cita incluida en una factura no muestra **Cobrar**. Lleva la etiqueta «Facturada · número» (pendiente) o «Cobrada · número» (cobrada), que abre la factura.'
          ),
          p(
            '!!**Atención:** las facturas creadas antes de este cambio no tienen citas marcadas. Si una está pendiente, la factura muestra un aviso naranja con las citas del cliente cobradas en el calendario en los 60 días anteriores; si las incluye, márcalas en **Editar** antes de cobrarla. Y si una factura cobrada pasa a **Marcar pendiente**, los cobros del calendario que se quitaron no vuelven.!!'
          ),
        ],
      },
      {
        id: 'a-mano',
        titulo: 'Ingresos a mano en Contabilidad',
        bloques: [
          p('Los cobros que no vienen de una cita, una factura ni la tienda se apuntan a mano en **Contabilidad**.'),
          pasos(
            'En **Contabilidad**, pulsa **+ Ingreso**.',
            'Escribe la descripción, la fecha y el importe.',
            'Elige el **Método**. Por defecto es Efectivo.',
            'Guarda.'
          ),
          lista(
            'Un ingreso a mano, o uno que viene de una cita, se puede editar y borrar libremente.',
            'Un ingreso que viene de una factura o de un pedido lleva un enlace a su origen. !!Su importe no se puede cambiar aquí y no se puede borrar desde Contabilidad.!!'
          ),
        ],
      },
      {
        id: 'tienda',
        titulo: 'Pedidos de la tienda online',
        bloques: [
          p('Los pedidos de la tienda se pagan en la web a través de Stripe y !!no hay que registrar nada a mano!!.'),
          p('Cuando Stripe confirma el pago, la aplicación hace todo esto sola:'),
          lista(
            'Marca el pedido como pagado.',
            'Crea un ingreso en Contabilidad con la descripción «Pedido tienda #número · cliente».',
            'Emite una factura ya cobrada, con el IVA desglosado y los gastos de envío.',
            'Envía un correo con el pedido a Koto Education y otro de confirmación al cliente.'
          ),
          p('Estos ingresos y facturas siempre quedan con forma de pago Tarjeta, aunque se paguen a través de Stripe. Bizum y Stripe solo se usan en los cobros que registras tú.'),
        ],
      },
      {
        id: 'bizum',
        titulo: 'Cobrar por Bizum',
        bloques: [
          p(
            'Bizum funciona igual que las otras formas de pago: el cliente te hace el Bizum desde su móvil y tú lo apuntas en la aplicación eligiendo **Bizum** en el **Método**. !!La aplicación no cobra el Bizum ni lo comprueba con el banco.!!'
          ),
          pasos(
            '!!Comprueba en la app de tu banco que el Bizum ha llegado.!!',
            'Regístralo donde corresponda: una cita en **Calendario** → **Cobrar** → Método **Bizum**; una factura con **Marcar cobrada** → Método **Bizum**; otro cobro en **Contabilidad** → **+ Ingreso** → Método **Bizum**.',
            '!!Pon como fecha de cobro el día en que llegó el Bizum.!!'
          ),
          p('En Contabilidad el ingreso aparece con la etiqueta cian **Bizum**, y en la factura se lee «mediante bizum».'),
          p(
            'Los cobros antiguos que se hicieron por Bizum y se apuntaron con otro método se pueden corregir editando el ingreso en Contabilidad. Los de facturas se corrigen con **Marcar pendiente** y volviendo a marcarla cobrada con Bizum.'
          ),
        ],
      },
      {
        id: 'stripe',
        titulo: 'Cobrar por Stripe',
        bloques: [
          p(
            'Elige **Stripe** en el **Método** cuando un cliente te haya pagado una cita o una factura a través de Stripe, fuera de la tienda online. !!La aplicación solo apunta el cobro: no cobra al cliente ni comprueba el pago en Stripe.!!'
          ),
          pasos(
            'Comprueba en tu cuenta de Stripe que el pago se ha completado.',
            'Regístralo donde corresponda: en la cita, en la factura o en **Contabilidad** → **+ Ingreso**, con Método **Stripe**.'
          ),
          p('!!Los pedidos de la tienda online no se apuntan aquí: su ingreso y su factura se crean solos.!!'),
        ],
      },
      {
        id: 'corregir',
        titulo: 'Cómo corregir un cobro',
        bloques: [
          tabla(
            ['Situación', 'Qué hacer'],
            ['Cita cobrada con el método, la fecha o el importe equivocado', 'Edita el ingreso en Contabilidad'],
            ['Cita marcada como cobrada por error', 'Borra el ingreso en Contabilidad; la cita vuelve a mostrar **Cobrar**'],
            ['Factura cobrada con el método o la fecha equivocada', '**Marcar pendiente** y volver a **Marcar cobrada** con los datos buenos'],
            ['Factura marcada como cobrada por error', '**Marcar pendiente**; se borra su ingreso'],
            ['Importe equivocado en el ingreso de una factura', 'Edita la factura; !!el importe no se cambia desde Contabilidad!!'],
            ['Pedido de la tienda', '!!No se toca a mano!!: ingreso y factura se crean solos al confirmarse el pago']
          ),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'contabilidad',
    titulo: 'Contabilidad',
    resumen: 'Los ingresos y gastos, con los totales del mes y del año.',
    apartados: [
      {
        id: 'pantalla',
        titulo: 'Qué se ve',
        bloques: [
          lista(
            'Arriba, **Ingresos**, **Gastos** y **Beneficio neto** del mes en curso (en rojo si es negativo). Estas tres cifras son siempre del mes actual.',
            'Debajo del título, un botón por año: cambia las listas y el gráfico a ese año.',
            'Las listas **Ingresos** y **Gastos** del año, la más reciente primero.',
            'El gráfico **Resumen anual: Ingresos vs Gastos**, con los totales del año.'
          ),
        ],
      },
      {
        id: 'ingreso',
        titulo: 'Apuntar un ingreso',
        bloques: [p('Pulsa **+ Ingreso**. Se explica paso a paso en [Ingresos a mano](#cobros-a-mano).')],
      },
      {
        id: 'gasto',
        titulo: 'Apuntar un gasto',
        bloques: [
          pasos(
            'Pulsa **+ Gasto**.',
            'Escribe la **Descripción**, la **Fecha** y el **Importe**.',
            'Elige la **Categoría**: Suministros, Equipo, Transporte, Formación, Seguros, Impuestos y tasas u Otros.',
            'Pulsa **Guardar**.'
          ),
        ],
      },
      {
        id: 'editar',
        titulo: 'Editar o borrar',
        bloques: [
          p('Cada fila tiene un lápiz para editar y una papelera para borrar (en el ordenador aparecen al pasar el ratón).'),
          p('Los ingresos que vienen de una factura o de un pedido llevan un enlace a su origen y tienen el importe bloqueado: se gestionan desde la factura.'),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'facturas',
    titulo: 'Facturas',
    resumen: 'Crear facturas, descargarlas en PDF y registrar su cobro.',
    apartados: [
      {
        id: 'lista',
        titulo: 'La lista de facturas',
        bloques: [
          p(
            'En [Facturas](/admin/facturas) se ven las facturas del año elegido, con lo facturado, lo pendiente de cobro y el IVA repercutido. Pulsa una factura para abrirla.'
          ),
        ],
      },
      {
        id: 'nueva',
        titulo: 'Hacer una factura',
        bloques: [
          pasos(
            'Pulsa **+ Nueva factura** (o **+ Nueva factura** en la ficha del cliente, que ya lo deja elegido).',
            'En **Seleccionar cliente**, elige el cliente: se rellenan su nombre, NIF y dirección. También puedes escribirlos a mano.',
            'Revisa la **Fecha** y el **IVA (%)** (por defecto, 21).',
            'Si la factura cobra citas, márcalas en **Citas incluidas en la factura**: se añaden solas como conceptos.',
            'Añade los demás conceptos: escribe o elige uno de la lista (tarifas y conceptos de facturas anteriores), o usa **+ Añadir desde tarifas**.',
            'Pulsa **Crear factura**.'
          ),
          nota(
            'Con la casilla **Los precios que escribo ya incluyen IVA** marcada (por defecto), los precios que escribes son finales y la base y el IVA se calculan solos. Desmárcala si quieres escribir precios sin IVA.'
          ),
        ],
      },
      {
        id: 'numeracion',
        titulo: 'Numeración y fechas',
        bloques: [
          p('El número se pone solo al guardar, con el formato año-número (por ejemplo 2026-001), seguido dentro de cada año.'),
          aviso(
            'Una factura nueva no puede tener fecha anterior a la última factura del año, porque la numeración debe seguir el orden de las fechas. Y una vez creada, su fecha ya no se puede cambiar.'
          ),
        ],
      },
      {
        id: 'pdf',
        titulo: 'Descargar en PDF',
        bloques: [
          pasos(
            'Abre la factura y pulsa **Descargar PDF**.',
            'Se abre la ventana de imprimir del navegador: elige **Guardar como PDF**.',
            'El archivo se propone con el nombre «Factura número - cliente».'
          ),
          p('Los botones y los avisos de la pantalla no salen en el PDF. Los datos del emisor son fijos; para cambiarlos hay que pedir ayuda técnica.'),
        ],
      },
      {
        id: 'cobrar',
        titulo: 'Cobrar una factura',
        bloques: [p('Se explica en [Cobros](#cobros-factura).')],
      },
      {
        id: 'editar',
        titulo: 'Editar o borrar una factura',
        bloques: [
          p('Con **Editar** se cambia una factura, esté pendiente o cobrada. Si está cobrada, su ingreso en Contabilidad se actualiza solo.'),
          aviso(
            'Solo se puede eliminar la última factura del año, para no dejar huecos en la numeración. Si otra factura está mal, edítala. Al eliminar una factura se elimina también su ingreso.'
          ),
          nota('La app no hace facturas rectificativas. Si necesitas una, consúltalo con la gestoría.'),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'tarifas',
    titulo: 'Tarifas',
    resumen: 'Los servicios y sus precios. Se usan en la web, en las citas y en las facturas.',
    apartados: [
      {
        id: 'nueva',
        titulo: 'Crear o cambiar una tarifa',
        bloques: [
          pasos(
            'En [Tarifas](/admin/tarifas), pulsa **+ Nueva tarifa** (o **Editar** en una que ya exista).',
            'Escribe el **Nombre** y el **Precio** (con IVA). La descripción y la duración son opcionales.',
            'Elige la **Categoría**: Paseos, Visitas, Cuidado, Educación o una nueva con **+ Nueva categoría...**.',
            'Marca **Es un extra o suplemento** si es un añadido: en la web sale como «+X€».',
            'Pulsa **Guardar**.'
          ),
          nota('Una tarifa con precio 0 sale en la web como «Consultar».'),
          nota('Cambiar el precio de una tarifa no cambia las citas ni las facturas que ya existen: cada una guarda su propio precio.'),
        ],
      },
      {
        id: 'web',
        titulo: 'Cómo se ven en la web',
        bloques: [
          lista(
            'Solo salen las tarifas **activas**.',
            'Cada categoría muestra su precio más bajo, con «desde» si hay varios precios.',
            'La página de servicios lista todas las tarifas y los extras de cada categoría.'
          ),
        ],
      },
      {
        id: 'desactivar',
        titulo: 'Desactivar o eliminar',
        bloques: [
          p('El interruptor de cada tarjeta activa o desactiva la tarifa al momento. Una tarifa desactivada deja de salir en la web y al crear citas.'),
          aviso('Una tarifa con citas en el calendario no se puede eliminar: desactívala con el interruptor.'),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'tienda',
    titulo: 'Tienda y pedidos',
    resumen: 'Los productos de la tienda online y los pedidos que llegan.',
    apartados: [
      {
        id: 'activar',
        titulo: 'Mostrar u ocultar la tienda',
        bloques: [
          p(
            'En [Tienda](/admin/tienda), el botón **Activar tienda** la hace visible para todo el mundo y **Ocultar tienda** la esconde. Oculta, solo la ves tú (con el aviso «Vista previa»).'
          ),
          p('Ahí también se configura el **Envío por correo (€)** y **Envío gratis desde (€)**. Pulsa **Guardar envío**.'),
        ],
      },
      {
        id: 'productos',
        titulo: 'Productos',
        bloques: [
          pasos(
            'Pulsa **+ Producto**.',
            'Escribe el **Nombre** y el **Precio** (con IVA). Añade la descripción y las fotos (la primera es la principal).',
            'Si el producto tiene colores, escríbelos separados por comas: el cliente tendrá que elegir uno.',
            'Si necesitas una medida (por ejemplo, el cuello) o un texto para grabar, escribe qué pedir; si lo dejas vacío, no se pide.',
            'Pon los **Días de elaboración** (por defecto, 7).',
            'Marca **Visible en la tienda** y pulsa **Guardar**.'
          ),
          aviso('Los productos nuevos están ocultos hasta que marques **Visible en la tienda**.'),
        ],
      },
      {
        id: 'pedidos',
        titulo: 'Gestionar los pedidos',
        bloques: [
          p('En [Pedidos](/admin/pedidos) salen los pedidos ya pagados. El filtro **Por hacer** muestra los que faltan por preparar o enviar.'),
          pasos(
            'Abre el pedido para ver los productos, la dirección y el contacto.',
            'Pulsa **Empezar a prepararlo** cuando te pongas con él.',
            'Al enviarlo, escribe el número de seguimiento (opcional) y pulsa **Enviado**. La app pide confirmación y el cliente recibe un correo. !!Revisa el número de seguimiento antes de confirmar: el correo no se puede deshacer.!!',
            'Cuando llegue, pulsa **Marcar como entregado**.'
          ),
          aviso('**Cancelar pedido** no devuelve el dinero: el reembolso se hace en Stripe. Tampoco borra su factura ni su ingreso en Contabilidad; la app lo recuerda al cancelar.'),
          p('El cobro, la factura y el ingreso de cada pedido se crean solos; ver [Pedidos de la tienda online](#cobros-tienda).'),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'galeria',
    titulo: 'Galería',
    resumen: 'Las fotos que salen en la página Galería de la web.',
    apartados: [
      {
        id: 'subir',
        titulo: 'Subir una foto',
        bloques: [
          pasos(
            'En [Galería](/admin/galeria), pulsa **Subir foto**.',
            'Elige la foto, escribe una descripción y elige la categoría (Paseo, Perros, Gatos, Cuidado o General).',
            '**Visible en web** viene desmarcado. !!Si lo marcas, la foto se verá en la web en cuanto la subas.!!',
            'Pulsa **Subir**.'
          ),
        ],
      },
      {
        id: 'gestionar',
        titulo: 'Editar, ocultar o borrar',
        bloques: [
          lista(
            'El lápiz cambia la descripción y la categoría.',
            'El ojo la oculta o la muestra en la web al momento. !!Ocultar no es borrar: quien tenga el enlace directo de la foto aún puede verla. Si una foto no debe estar en internet, elimínala.!!',
            'La papelera la elimina de la galería y de la web.'
          ),
          nota(
            'Una foto eliminada se guarda 30 días en una papelera por si fue un error. Para recuperarla hay que pedir ayuda técnica; también está en el correo «Fotos nuevas» del día en que se subió.'
          ),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'copias',
    titulo: 'Copias de seguridad',
    resumen: 'Copias de todos los datos del panel, automáticas y manuales, y cómo recuperarlos.',
    apartados: [
      {
        id: 'cuando',
        titulo: 'Qué copias se hacen',
        bloques: [
          tabla(
            ['Copia', 'Cuándo', 'Dónde queda'],
            ['Automática', 'Cada noche, a las 3:00 (4:00 en verano)', 'En el panel 30 días, y por correo'],
            ['Manual', 'Cuando pulses **Hacer copia ahora**', 'En el panel sin caducidad, y por correo'],
            ['Antes de restaurar', 'Sola, justo antes de cada restauración', 'En el panel, hasta que la borres']
          ),
          p('Las copias guardan clientes, mascotas, citas, agenda, tarifas, facturas, contabilidad y tienda. Las fotos tienen su propia copia por correo cada noche.'),
          p(
            '!!Si un día no llega el correo «Copia de seguridad», o el panel avisa en rojo de que las copias automáticas no se están haciendo, haz una copia manual y avisa a quien lleve la parte técnica.!! El aviso sale en el Dashboard y en Copias de seguridad cuando la última copia automática tiene más de un día y medio.'
          ),
          aviso('Las copias contienen datos personales de los clientes. No reenvíes los correos de copia ni compartas los archivos.'),
        ],
      },
      {
        id: 'hacer',
        titulo: 'Hacer una copia',
        bloques: [
          pasos(
            'Pulsa **Copias** arriba (o [Copias de seguridad](/admin/copias) en el menú).',
            'Escribe una nota si quieres, por ejemplo «Antes de cerrar el año».',
            'Pulsa **Hacer copia ahora**. Aparecerá en la lista y te llegará por correo.'
          ),
          p('Con **Excel** descargas cualquier copia para consultarla en Excel o Google Sheets.'),
        ],
      },
      {
        id: 'restaurar',
        titulo: 'Restaurar en caso de urgencia',
        bloques: [
          pasos(
            'En la copia que quieras, pulsa **Restaurar**.',
            'Elige **Todo** o **Solo algunos apartados** (por ejemplo, solo Clientes y mascotas).',
            'Pulsa **Ver qué cambiaría**: verás qué se recupera, qué vuelve a como estaba y qué se queda.',
            'Escribe RESTAURAR y pulsa **Restaurar**.'
          ),
          lista(
            'Se recupera lo borrado y lo modificado vuelve a como estaba en la copia. Lo creado después de la copia se queda.',
            'Justo antes, se guarda sola una copia «Antes de restaurar». Si te equivocas, restaura esa y todo vuelve a como estaba.',
            'Si algo falla, no se cambia nada y un mensaje explica qué hacer.'
          ),
          aviso(
            'Si eliges solo un apartado que depende de otro (por ejemplo, citas de un cliente que ya no existe), la restauración no se hace: marca también ese otro apartado o restaura todo.'
          ),
        ],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'novedades',
    titulo: 'Actualizaciones y novedades',
    resumen: 'Cada vez que se publica una mejora, el panel te avisa y te enseña qué ha cambiado.',
    apartados: [
      {
        id: 'aviso',
        titulo: 'Aviso de versión nueva',
        bloques: [
          pasos(
            'Si tienes el panel abierto, sale el aviso **Hay una versión nueva**. Termina lo que estés haciendo, guarda y pulsa **Recargar**. Con la **X** lo pospones 30 minutos.',
            'Al recargar se abre la ventana **Novedades de esta actualización** con los cambios que aún no has visto.',
            'Pulsa **Entendido** para cerrarla. No vuelve a abrirse sola hasta la siguiente actualización.'
          ),
        ],
      },
      {
        id: 'ver',
        titulo: 'Volver a ver las novedades',
        bloques: [
          p(
            'Pulsa **Novedades** en la cabecera del panel. Se abre con todo el historial, y las que no habías visto llevan la etiqueta **Nuevo**. Un punto de color en el botón indica que hay novedades sin ver.'
          ),
          p('Cada navegador recuerda por su cuenta lo que has visto: si usas el panel en el móvil y en el ordenador, verás la ventana una vez en cada uno.'),
        ],
      },
    ],
  },
]
