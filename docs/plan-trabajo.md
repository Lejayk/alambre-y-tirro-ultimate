# Plan de trabajo — block final

Reparto para que Leandro y Landaeta trabajen en paralelo sin pisarse.
Completar antes de la entrega: Resumen, Historial, Ajustes, documentación y despliegue.

## Regla de oro

Cada uno es dueño de sus archivos. **No se edita un archivo del otro.** Los únicos
archivos compartidos son `js/app.js`, `index.html` y `css/styles.css`, y se tocan
solo para agregar la ruta o el script de la propia vista.

## Ramas y flujo

- `main` es la rama de integración.
- Una rama por bloque: `feat/dashboard` (Leandro), `feat/historial` y
  `feat/ajustes` (Landaeta).
- Antes de empezar cada sesión: `git pull --rebase origin main`.
- Commits convencionales en español (`feat(resumen): ...`, `fix(historial): ...`).
- Al terminar: push y PR a `main`. El segundo en mergear rebasea y resuelve
  los conflictos de `app.js` / `index.html` conservando las dos rutas.

## Propiedad de archivos

### Leandro — Resumen (`#dashboard`)

- `js/views/dashboard.js`
- `js/components/chart-card.js`
- `js/components/vehicle-selector-bar.js`
- `js/domain/analisis.js` (períodos, agrupaciones y KPIs puros)
- `vendor/chart.js/` (Chart.js fijado y local, sin CDN)
- `css/dashboard.css`
- `docs/screenshots/resumen.png`

### Landaeta — Historial (`#history`) y Ajustes (`#settings`)

- `js/views/historial.js`
- `js/views/ajustes.js`
- `js/domain/respaldo.js` (validación del JSON)
- `js/data/respaldo.js` (exportar, importar en transacción, borrar todo)
- `js/components/confirm-text-dialog.js` (confirmación por texto)
- `css/historial.css`
- `css/ajustes.css`
- `docs/modelo.md` (stores, claves, índices e invariantes)
- `docs/screenshots/historial.png`, `docs/screenshots/ajustes.png`

### Compartidos

- `js/app.js`: una línea de ruta por vista.
- `index.html`: un `<script>` por vista.
- `css/styles.css`: solo estilos compartidos. Si es de tu vista, va en tu CSS.
- `js/data/*.js` existentes: si hace falta un método nuevo, agregarlo al final
  del repositorio de esa entidad y avisar por mensaje.

## Contratos de arquitectura

- Las vistas no leen IndexedDB ni LocalStorage: usan repositorios y reciben las
  preferencias ya resueltas desde `app.js`.
- Un archivo por pseudocomponente, con `mount()`, `render()` y `destroy()`.
- Los componentes se comunican por callbacks o `CustomEvent`.
- Todo texto del usuario se escribe con `textContent`; nunca `innerHTML`.
- Campos persistidos en inglés y camelCase; interfaz en español.
- Ningún archivo supera ~400 líneas.
- Toda operación de varios stores va en una sola transacción.

## Criterios de aceptación

### Resumen (Leandro)

- Indicadores: gasto total, mantenimiento, reparación, combustible, kilómetros,
  costo por kilómetro y repuestos pendientes (informativo, no suma).
- Filtros de período (mes en curso por defecto, trimestre calendario, año, rango)
  y selector de vehículo (uno o todos) que afecta a todos los indicadores.
- Mínimo 4 gráficos (se recomiendan 5): gasto mensual apilado, distribución por
  categoría, rendimiento, costo por km y comparativa entre vehículos.
- Chart.js local y `destroy()` de la instancia anterior antes de redibujar.
- Estado vacío propio por gráfico.

### Historial (Landaeta)

- Lista unificada de servicios y cargas, fecha descendente y desempate por
  `createdAt`.
- Cada registro etiquetado Servicio/Combustible con fecha, vehículo, odómetro,
  estado y costo.
- Filtros por vehículo, tipo de registro, rango de fechas y texto.
- Totales del período: general, servicios y combustible.
- Servicios pendientes etiquetados y aportando 0.

### Ajustes (Landaeta)

- Tema, formato de fecha, vehículo por defecto, unidad km/mi y moneda.
- Exportar todas las entidades y preferencias a JSON (`schemaVersion`, `app`,
  `exportedAt`, `preferences`, `data`).
- Importar con validación previa, resumen y confirmación; escritura en una sola
  transacción.
- `navigator.storage.estimate()` y `persist()`, y borrar todo con confirmación
  por texto.

## Puntos de integración

- `js/app.js`: reemplazar el handler de la vista asignada. No tocar los demás.
- `index.html`: agregar el `<script>` antes de `app.js`.
- Si ambos agregan líneas contiguas, el conflicto se resuelve conservando las dos.

## Próximos pasos

1. Push de los commits actuales de `main`.
2. Crear las ramas y repartir.
3. Integrar PRs en orden de finalización, rebaseando el segundo.
4. Pasada final: paginación a partir de 100 registros, “← Volver” con historial,
   accesibilidad, README, capturas y deploy.
