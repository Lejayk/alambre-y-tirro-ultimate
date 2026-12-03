# Tarea para Landaeta — Fotos de vehículo con normalización

Funcionalidad extra (no exigida por el REQ, pero documentada en el README). El
objetivo es permitir una foto propia por vehículo, normalizada y optimizada, con
la imagen por tipo como respaldo.

## Alcance

- Subir una foto desde el formulario de vehículo (`VehicleForm`).
- Normalizarla en el navegador antes de guardarla.
- Mostrarla en `VehicleCard`, en la ficha (`VehiculoDetalleView`) y en la tarjeta
  destacada del Resumen cuando exista.
- Si no hay foto, usar `assets/vehicles/<tipo>.svg`.
- Poder quitarla y volver al marcador por tipo.

## Dónde se guarda

**No** en `assets/` (es estático). Crear un store nuevo en IndexedDB:

- Nombre: `vehiclePhotos`
- Clave: `vehicleId` (entero)
- Valor: `{ vehicleId, blob, width, height, type, updatedAt }`

Subir `DB_VERSION` a **2** y crear el store en `onupgradeneeded`, sin tocar los
existentes. Guardar el **Blob** (no base64) para no inflar el almacenamiento.

## Normalización y optimización

Al elegir el archivo:

1. Validar tipo (`image/jpeg`, `image/png`, `image/webp`) y tamaño máximo de
   entrada (ej. 10 MB).
2. Decodificar con `createImageBitmap` (o `Image` + `URL.createObjectURL`).
3. Redimensionar manteniendo proporción: **lado mayor ≤ 1024 px**.
4. Dibujar en un `canvas` y exportar con `canvas.toBlob(callback, 'image/webp', 0.8)`;
   si el navegador no soporta WebP, usar `image/jpeg` con fondo blanco.
5. Rechazar el resultado si supera **150 KB** y reintentar con calidad 0.7.
6. Guardar el Blob normalizado. Liberar el objeto URL con `revokeObjectURL`.

La foto original no se guarda. El resultado se muestra con
`URL.createObjectURL(blob)` y se revoca en `destroy()`.

## Archivos a tocar

- `js/db/indexedDb.js` — versión 2 y store `vehiclePhotos`.
- `js/data/fotosVehiculos.js` — `guardar(vehicleId, blob)`, `obtener(vehicleId)`,
  `eliminar(vehicleId)`.
- `js/domain/fotos.js` — `normalizarImagen(file, opciones)` puro sobre canvas.
- `js/components/vehicle-form.js` — input de archivo, vista previa, quitar foto.
- `js/components/vehicle-card.js` — usar la foto si existe.
- `js/views/vehiculo-detalle.js` — foto grande.
- `css/styles.css` — estilos del input y la vista previa.

## Coordinación con el respaldo (importante)

Si la foto entra al respaldo JSON como base64, el archivo crece ~33% y puede
superar el límite práctico. Decidir con Leandro una de estas dos opciones y
documentarla en el README:

- **A (recomendada):** el respaldo incluye las fotos como base64 dentro de
  `data.vehiclePhotos`. Más completo, respaldo más pesado.
- **B:** el respaldo no incluye fotos y avisa que se pierden al importar. Más
  liviano, restauración parcial.

Si se elige A, actualizar `js/domain/respaldo.js` (validación), `js/data/respaldo.js`
(export/import) y `docs/modelo.md`.

## Criterios de aceptación

- Subir una foto de 4 MB genera un Blob ≤ 150 KB y ≤ 1024 px de lado mayor.
- La foto persiste al recargar y se ve en tarjeta, ficha y Resumen.
- Quitar la foto vuelve al SVG por tipo sin errores.
- Eliminar el vehículo elimina también su foto.
- `destroy()` revoca los object URLs; no quedan fugas.
- Importar un respaldo restaura las fotos si se eligió la opción A.
- Todo se documenta en el README como funcionalidad extra.

## Orden sugerido

1. Store y repositorio (sin UI).
2. Normalización con pruebas manuales de tamaño y peso.
3. Formulario y vista previa.
4. Tarjeta, ficha y Resumen.
5. Respaldo (coordinado).
