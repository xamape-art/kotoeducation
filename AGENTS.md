<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Novedades del panel

Cuando un cambio se note en el panel de administración (algo nuevo, distinto o arreglado que se vea al usarlo), añade una entrada arriba del todo en `src/lib/novedades.ts`, en el mismo commit. Escríbela para quien usa el panel, sin jerga técnica, y dale un `id` mayor que el anterior (fecha + letra). Al recargar tras la actualización, el panel la muestra en una ventana.

# Manual del panel

El manual que ve quien usa el panel está en `src/lib/manual.ts` (pantalla `/admin/manual`). Cuando un cambio altere cómo se usa algo del panel, actualiza en el mismo commit el apartado que corresponda, con el mismo estilo: frases cortas, nombres de botones en **negrita** y lo importante en rojo con `!!texto!!`. No quites las marcas en rojo existentes sin preguntar.
