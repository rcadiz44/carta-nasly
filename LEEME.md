# Carta digital · más NASLY

Página de la carta para el código QR. El dueño edita una planilla de Google
desde el celular y la página se actualiza sola.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html`, `styles.css`, `app.js` | La página |
| `config.js` | Enlace de la planilla, dirección, horario, WhatsApp, Instagram |
| `carta-para-google-sheets.csv` | Carta inicial para importar a Google Sheets |
| `carta-respaldo.js` | Copia de la carta que se muestra si la planilla no responde |

## Puesta en marcha (una sola vez)

1. **Crear la planilla.** En Google Sheets: Archivo → Importar → Subir →
   `carta-para-google-sheets.csv`.
2. **Publicarla.** Archivo → Compartir → Publicar en la Web → elegir la hoja y
   formato **Valores separados por comas (.csv)** → Publicar. Copiar el enlace.
3. **Conectarla.** Pegar ese enlace en `config.js`, en `planillaCsv: "..."`.
   Completar ahí también dirección, horario y WhatsApp si se quieren mostrar.
4. **Subir la carpeta a un hosting** gratuito (Netlify, Cloudflare Pages o
   GitHub Pages). Entrega una dirección web fija.
5. **Generar el QR nuevo** con esa dirección e imprimirlo. El QR no cambia más:
   en adelante solo se edita la planilla.

## Cómo edita el dueño

Cada fila de la planilla es un producto. No cambiar los títulos de la primera fila.

| Columna | Qué poner |
|---|---|
| `categoria` | Sección donde aparece. Las secciones salen en el orden en que aparecen en la planilla |
| `nombre` | Nombre del producto |
| `descripcion` | Ingredientes o detalle (opcional) |
| `precio` | Solo el número: `3400`. Con tamaños: `Mediano 7900 / Grande 8900`. Vacío muestra "Consultar" |
| `disponible` | `si` o `no`. Con `no` aparece como **Agotado** |

- **Cambiar un precio:** editar el número.
- **Agregar un producto:** insertar una fila nueva.
- **Quitar un producto:** borrar la fila (o poner `no` si es temporal).
- **Nota de sección:** fila con `categoria` y `descripcion`, dejando `nombre` vacío.

Los cambios tardan hasta unos 5 minutos en verse (demora de Google).
