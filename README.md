# Alambre & Tirro ULTIMATE

Sistema de control de mantenimiento de vehículos: gastos, servicios, repuestos, combustible e historial.
SPA sin backend, con los datos guardados en el navegador.

Proyecto final de **Clientes Web** — Universidad Rafael Urdaneta, trimestre 2026C.
Requerimientos: `REQ-2026C-VEH-01` (versión 1.3).

## Funcionalidades

- **Vehículos** (`#vehicles`): alta, edición, archivo/reactivación, eliminación con
  cascada, filtros por tipo/combustible/estado, búsqueda, ficha con totales y
  **foto propia** normalizada (WebP, máximo 1024 px y 150 KB).
- **Servicios** (`#services`): mantenimientos y reparaciones con tareas, costos,
  mano de obra, repuestos asociados, cambio de estado y filtros por vehículo,
  tipo, categoría, estado y rango de fechas.
- **Repuestos** (`#parts`): pendientes y asociados por separado, alta desde el
  servicio o desde la vista, edición, eliminación y asociación 1:1 con servicios.
- **Combustible** (`#fuel`): cargas con litros, precio, tanque lleno, totales del
  período y rendimiento tanque a tanque.
- **Historial** (`#history`): línea de tiempo unificada de servicios y cargas con
  filtros y totales.
- **Resumen** (`#dashboard`): indicadores del período, cinco gráficos y últimos
  cinco registros.
- **Ajustes** (`#settings`): preferencias, exportación e importación de respaldo
  JSON, uso del almacenamiento, **carga de datos de demo** y borrado total con
  confirmación por texto.

## Tecnologías

- HTML, CSS y **JavaScript vanilla** con scripts clásicos (sin frameworks, sin
  build, sin Web Components).
- **IndexedDB** para las entidades y **LocalStorage** solo para preferencias.
- **Chart.js 4.6.2**, fijado y versionado en `vendor/chart.js/chart.umd.js`. No
  se carga desde CDN.
- Formato de números, importes y fechas con `Intl`.

## Ejecución local

El proyecto no tiene paso de build. Necesita un servidor porque IndexedDB no
funciona desde `file://`:

```bash
npx serve .
```

Abrir la URL que imprime la consola. Alternativa: extensión Live Server de VS Code.

## Estructura

```
.
├─ index.html                 único HTML; carga los scripts en orden
├─ manifest.webmanifest       metadatos de la PWA
├─ sw.js                      Service Worker (App Shell sin conexión)
├─ css/
│  ├─ styles.css              base, shell, componentes compartidos
│  ├─ dashboard.css           estilos del Resumen
│  ├─ historial.css           estilos del Historial
│  └─ ajustes.css             estilos de Ajustes
├─ js/
│  ├─ app.js                  arranque, rutas y preferencias de las vistas
│  ├─ router.js               rutas por hash, parámetros, título y destroy()
│  ├─ utils/
│  │  ├─ dom.js               crearNodo, limpiarNodo y crearIconoSvg
│  │  └─ formato.js           Intl, ISO local y conversión de distancia
│  ├─ domain/                 reglas puras, sin DOM ni almacenamiento
│  │  ├─ vehiculos.js
│  │  ├─ servicios.js
│  │  ├─ repuestos.js
│  │  ├─ combustible.js       rendimiento tanque a tanque
│  │  ├─ analisis.js          períodos, indicadores y series de gráficos
│  │  ├─ respaldo.js          validación del respaldo JSON
│  │  └─ fotos.js             normalización de fotos de vehículo
│  ├─ data/                   acceso a IndexedDB y LocalStorage
│  │  ├─ vehiculos.js
│  │  ├─ servicios.js
│  │  ├─ repuestos.js
│  │  ├─ combustible.js
│  │  ├─ respaldo.js
│  │  ├─ fotosVehiculos.js    fotos normalizadas por vehículo
│  │  ├─ demo.js              datos de demostración
│  │  └─ catalogo.js          marcas y modelos
│  ├─ components/             un archivo por pseudocomponente
│  └─ views/                  una vista por ruta
├─ assets/
│  ├─ icons/logo.svg          emblema vectorial
│  └─ vehicles/               fotos por tipo y CREDITS.md de licencias
├─ vendor/chart.js/           Chart.js local
└─ docs/
   ├─ modelo.md               stores, claves, índices e invariantes
   ├─ plan-trabajo.md         reparto de trabajo del equipo
   └─ screenshots/            capturas para el informe
```

## Pseudocomponentes

Cada componente es una clase con estado, `render()` y `destroy()`. No extiende
`HTMLElement` ni usa `customElements.define`.

| Componente | Archivo | Rol |
|---|---|---|
| `Router` | `js/router.js` | rutas por hash, `:id`, título y ciclo de vida |
| `Sidebar` | `js/components/sidebar.js` | navegación, colapso persistido y teclado |
| `Modal` | `js/components/modal.js` | `<dialog>` con foco atrapado, Esc y retorno de foco |
| `ConfirmDialog` | `js/components/confirm-dialog.js` | confirmación con impacto |
| `ConfirmTextDialog` | `js/components/confirm-text-dialog.js` | confirmación por palabra |
| `Toast` | `js/components/toast.js` | avisos no bloqueantes (singleton) |
| `LoadingState` | `js/components/loading-state.js` | estado de carga |
| `EmptyState` | `js/components/empty-state.js` | estado vacío con acción |
| `ErrorState` | `js/components/error-state.js` | error con reintento |
| `VehicleCard` | `js/components/vehicle-card.js` | tarjeta de vehículo |
| `VehicleForm` | `js/components/vehicle-form.js` | formulario de vehículo |
| `FilterBar` | `js/components/filter-bar.js` | filtros del listado de vehículos |
| `ServiceForm` | `js/components/service-form.js` | servicio con tareas dinámicas |
| `ServiceParts` | `js/components/service-parts.js` | repuestos del servicio |
| `PartForm` | `js/components/part-form.js` | formulario de repuesto |
| `FuelForm` | `js/components/fuel-form.js` | formulario de carga |
| `ChartCard` | `js/components/chart-card.js` | gráfico con `destroy()` de Chart.js |
| `DashboardCharts` | `js/components/dashboard-charts.js` | los cinco gráficos del Resumen |

Vistas: `vehiculos`, `vehiculo-detalle`, `servicios`, `servicio-form`,
`servicio-detalle`, `repuestos`, `repuesto-form`, `repuesto-detalle`,
`combustible`, `historial`, `dashboard`, `ajustes`.

## Modelo de datos

Detalle completo en `docs/modelo.md`. Resumen:

| Store | Clave | Índices |
|---|---|---|
| `vehicles` | `id` autoincremental | `alias`, `type`, `fuelType`, `active` |
| `services` | `id` autoincremental | `vehicleId`, `date`, `type`, `category`, `status`, `partIds` (multiEntry) |
| `parts` | `id` autoincremental | `vehicleId`, `date`, `category` |
| `fuelLogs` | `id` autoincremental | `vehicleId`, `date`, `fullTank` |
| `vehiclePhotos` | `vehicleId` | — (Blob normalizado por vehículo) |

Los IDs son enteros autoincrementales. Todas las entidades guardan `createdAt` y
`updatedAt` en ISO 8601 local (`YYYY-MM-DDTHH:mm`).

## Reglas implementadas

- El odómetro solo aumenta; servicios y cargas actualizan el vehículo cuando la
  lectura es mayor.
- Los importes se guardan como números; se redondean al mostrar y se rechazan
  negativos.
- Los servicios pendientes se etiquetan y no suman a los totales.
- Un repuesto pertenece como máximo a un servicio; al eliminar el servicio queda
  pendiente, y al eliminarlo se quita su ID de los servicios.
- Toda operación de varios stores va en una sola transacción de IndexedDB.
- Los borrados destructivos confirman con el impacto.
- El texto del usuario se inserta con `textContent`, nunca con `innerHTML`.

## Decisiones de diseño

- **Scripts clásicos en vez de ES modules.** Se mantiene el orden de `index.html`
  para no requerir build ni cambiar el trabajo del compañero. Cada archivo expone
  una clase o un objeto global con nombre único.
- **Las vistas no leen almacenamiento.** `app.js` resuelve las preferencias y las
  inyecta; los componentes se comunican por callbacks.
- **Chart.js local y fijado** para que la aplicación funcione sin conexión.
- **Fotografías por tipo de vehículo** en `assets/vehicles/`, normalizadas a WebP
  de 900 px. Provienen de Wikimedia Commons y sus licencias están en
  `assets/vehicles/CREDITS.md`. No se enlazan imágenes externas en tiempo de
  ejecución.
- **Fotos propias en IndexedDB**, en un store aparte y como Blob. Se normalizan a
  WebP (o JPEG de respaldo), máximo 1024 px del lado mayor y 150 KB. Si no hay
  foto, se usa la imagen del tipo.
- **Respaldo con `schemaVersion: 1`**. La importación valida estructura, tipos e
  integridad referencial y escribe en una sola transacción. Las fotos propias no
  se incluyen en el JSON: quedan en el dispositivo.

## Respaldo

```json
{
  "schemaVersion": 1,
  "app": "vehicle-maintenance",
  "exportedAt": "2026-12-03T10:00",
  "preferences": { "theme": "dark", "distanceUnit": "km", "currency": "USD" },
  "data": { "vehicles": [], "services": [], "parts": [], "fuelLogs": [] }
}
```

## Despliegue

La aplicación es estática y usa rutas por hash, así que no necesita rewrites.

Estado: rama `gh-pages` publicada con el proyecto. Para activarla, en GitHub:
**Settings → Pages → Source: Deploy from a branch → Branch: `gh-pages` / root**.
URL: <https://lejayk.github.io/alambre-y-tirro-ultimate/>.

Para actualizar el despliegue después de nuevos cambios:

```bash
git push origin main:gh-pages
```

## PWA

La aplicación es instalable y funciona sin conexión después de la primera visita.

- `manifest.webmanifest` con íconos 192, 512 y una versión maskable.
- `sw.js` cachea el App Shell (HTML, CSS, JS, Chart.js, íconos) y responde
  `index.html` para las navegaciones cuando no hay red.
- El registro se hace en `js/pwa.js`, solo en HTTPS o localhost.
- Guía e instalación en `#instalar` (también en la barra lateral como
  **Instalar app**).
- QR para imprimir: `docs/qr-para-imprimir.html` y `docs/qr-instalacion.png`.
  Apunta a `#instalar`.
- Después de cada despliegue hay que subir `CACHE_VERSION` en `sw.js` para que
  los celulares descarguen la versión nueva.
- En iPhone no existe el aviso automático: se instala desde Compartir → “Añadir a
  pantalla de inicio”. La vista lo explica.

## Capturas

En `docs/screenshots/`:

- `resumen.jpeg` — indicadores y gráficos del período.
- `vehiculos.jpeg` — listado con filtros y tarjetas.
- `servicios.jpeg` — listado con tareas, repuestos y estados.
- `repuestos.jpeg` — pendientes y asociados.
- `combustible.jpeg` — cargas, totales y rendimiento.
- `historial.jpeg` — línea de tiempo unificada.
- `ajustes.jpeg` — preferencias, respaldo y almacenamiento.

## Datos de demo

En Ajustes, **Cargar datos de demo** reemplaza el contenido actual por 3 vehículos
(uno archivado), 7 servicios (uno pendiente), 5 repuestos (uno pendiente) y 9
cargas, con fechas relativas al día de hoy. Sirve para probar los filtros, los
totales, el rendimiento y los cinco gráficos sin cargar nada a mano.

## Pendientes conocidos

- Paginación o carga incremental a partir de 100 registros por lista.
- PWA (plus opcional) no implementada.

## Autores

Leandro Jay y Santiago Landaeta.
