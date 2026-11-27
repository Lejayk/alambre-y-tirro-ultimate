# Sistema de Control de Mantenimiento de Vehículos

Aplicación web para administrar vehículos, mantenimientos y reparaciones, repuestos, cargas de combustible e historial de gastos.

## Alcance y tecnologías

- SPA implementada con HTML, CSS y JavaScript vanilla; sin frameworks ni Web Components.
- IndexedDB para los datos y LocalStorage únicamente para preferencias.
- Chart.js local para los gráficos del Resumen.
- Interfaz en español y persistencia de datos local en el navegador.
- La PWA es una mejora opcional.

El alcance funcional y las reglas de validación se basan en los requerimientos del proyecto. Las decisiones no especificadas se documentarán aquí a medida que se implemente la aplicación.

## Ejecución local

El proyecto no tiene paso de build. Usa ES modules, por lo que no funciona abriendo `index.html` con doble clic (`file://`): necesita un servidor.

```bash
npx serve .
```

Abrir la URL que imprime la consola (por defecto `http://localhost:3000`).

Alternativa: extensión Live Server de VS Code.

## Estructura

```
.
├─ index.html
├─ manifest.webmanifest
├─ sw.js
├─ assets/
│  ├─ icons/            logo e iconos de la aplicación
│  └─ vehicles/         una imagen por tipo de vehículo
├─ css/
│  ├─ main.css          único punto de entrada; solo @import
│  ├─ base.css          reset, tokens de diseño y temas
│  ├─ layout.css        estructura de página, navegación y grillas
│  ├─ components.css    botones, campos, tarjetas, modales, tablas, avisos
│  └─ views.css         estilos propios de cada vista
├─ js/
│  ├─ app.js            arranque de la aplicación
│  ├─ router.js         rutas por hash, parámetros, título y estado de error
│  ├─ core/             utilidades sin dependencias del dominio
│  ├─ data/             acceso a IndexedDB y LocalStorage
│  ├─ domain/           reglas y cálculos del negocio
│  ├─ components/       pseudocomponentes reutilizables
│  └─ views/            una vista por ruta
├─ vendor/
│  └─ chart.js/         Chart.js versionado localmente, sin CDN
└─ docs/
   ├─ modelo.md         modelo de datos y reglas de integridad
   └─ screenshots/      capturas de cada vista
```

Chart.js se descarga una única vez y se versiona en `vendor/chart.js/`. No se carga desde CDN, para que la aplicación funcione sin conexión.

## Reglas de arquitectura

1. **Dirección única de dependencias:** `core → data → domain → components → views`. Un módulo nunca importa desde una capa superior.
2. **Las vistas no acceden al almacenamiento.** Ningún componente importa `db.js` ni `preferences.js` directamente; los datos llegan a través de la capa `data`.
3. **Un archivo por pseudocomponente**, con ciclo de vida `mount()`, `render()` y `destroy()`. No se usan Web Components.
4. **Toda vista destruye los componentes que reemplaza**, incluidos los gráficos de Chart.js.
5. **Ningún texto del usuario se inserta con `innerHTML`.** El DOM se construye con `crearNodo()` (`core/dom.js`), que escribe con `textContent`.
6. **Ningún archivo supera ~400 líneas.** Si crece, se divide por responsabilidad.

## Convención de nombres

- Los artefactos que nombra el documento de requerimientos conservan su nombre: `Router`, `Modal`, `ConfirmDialog`, `Toast`, `LoadingState`, `EmptyState`, `ErrorState`, `VehicleCard`, `FilterBar`, `ChartCard`, `mount()`, `render()`, `destroy()`.
- Los campos persistidos van en inglés y camelCase (`vehicleId`, `fuelType`, `partIds`).
- La interfaz va en español.
- El resto de los identificadores internos se escriben en español.

## Requerimientos principales

- Gestionar vehículos, servicios, repuestos y cargas de combustible.
- Consultar historial y un Resumen con gastos, rendimiento y gráficos.
- Exportar e importar respaldos JSON con validación e integridad referencial.
- Mantener los datos en IndexedDB; guardar solo preferencias en LocalStorage.
- Usar una interfaz accesible y adaptable a móviles.

## Decisiones de diseño

Pendiente de completar. Cada decisión debe indicar el problema, la alternativa elegida y el motivo.

## Estado

Estructura del repositorio definida. Sin funcionalidad implementada.
