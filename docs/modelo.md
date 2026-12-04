# Modelo de datos

Base IndexedDB `AlambreYTirroDB`, versión **1**. Todo se crea en `onupgradeneeded`
(`js/db/indexedDb.js`). Los IDs son enteros autoincrementales y no se reutilizan.

## Stores e índices

### `vehicles`

| Campo | Tipo | Regla |
|---|---|---|
| `id` | entero | autoincremental |
| `alias` | texto | obligatorio, 1–40 |
| `brand` | texto | obligatorio, 1–40 |
| `model` | texto | obligatorio, 1–40 |
| `year` | entero | 1950 – año actual + 1 |
| `plate` | texto | obligatorio, 1–12 alfanumérico, único entre activos |
| `type` | texto | `sedan`, `hatchback`, `suv`, `pickup`, `van`, `motorcycle`, `sport` |
| `fuelType` | texto | `gasoline`, `diesel`, `hybrid`, `electric`, `glp` |
| `odometer` | entero | 0 – 9 999 999, monotónico |
| `image` | texto | archivo de `assets/vehicles/` |
| `notes` | texto | opcional |
| `active` | booleano | archivo/reactivación |
| `createdAt`, `updatedAt` | ISO local | automáticos |

Índices: `alias`, `type`, `fuelType`, `active`.

### `services`

| Campo | Tipo | Regla |
|---|---|---|
| `id` | entero | autoincremental |
| `vehicleId` | entero | referencia a `vehicles` |
| `type` | texto | `maintenance` \| `repair` |
| `category` | texto | Motor, Frenos, Neumáticos, Fluidos, Eléctrico, Suspensión, Transmisión, General |
| `date` | ISO local | no futura si está completado |
| `odometer` | entero | ≥ 0 |
| `shop` | texto | opcional |
| `description` | texto | obligatoria si no hay tareas |
| `tasks` | arreglo | `{ name, cost, notes }` |
| `partIds` | arreglo | IDs de repuestos asociados |
| `laborCost` | número | ≥ 0 |
| `status` | texto | `completed` \| `pending` |
| `completedAt` | ISO local | se guarda al completar |
| `notes` | texto | opcional |

Índices: `vehicleId`, `date`, `type`, `category`, `status`, `partIds` (multiEntry).

### `parts`

| Campo | Tipo | Regla |
|---|---|---|
| `id` | entero | autoincremental |
| `vehicleId` | entero \| null | opcional |
| `date` | ISO local | no futura |
| `name` | texto | obligatorio, 1–60 |
| `category` | texto | `part`, `accessory`, `consumable`, `tool` |
| `brand`, `partNumber`, `supplier` | texto | opcionales |
| `quantity` | entero | ≥ 1 |
| `unitCost` | número | ≥ 0 |
| `totalCost` | número | ≥ 0, editable si la factura difiere |
| `notes` | texto | opcional |

Índices: `vehicleId`, `date`, `category`.

### `fuelLogs`

| Campo | Tipo | Regla |
|---|---|---|
| `id` | entero | autoincremental |
| `vehicleId` | entero | referencia a `vehicles` |
| `date` | ISO local | no futura |
| `odometer` | entero | ≥ 0 |
| `liters` | número | > 0 y ≤ 500 |
| `pricePerLiter` | número | ≥ 0 |
| `totalCost` | número | ≥ 0, editable |
| `station` | texto | opcional |
| `fullTank` | booleano | necesario para el rendimiento |
| `notes` | texto | opcional |

Índices: `vehicleId`, `date`, `fullTank`.

### `vehiclePhotos`

| Campo | Tipo | Regla |
|---|---|---|
| `vehicleId` | entero | clave, referencia a `vehicles` |
| `blob` | Blob | WebP (o JPEG) normalizado, ≤150 KB |
| `width`, `height` | entero | lado mayor ≤1024 px |
| `type` | texto | `image/webp` o `image/jpeg` |
| `updatedAt` | ISO local | último reemplazo |

Un vehículo tiene como máximo una foto. Se elimina en cascada con el vehículo.

## Invariantes

1. **Odómetro monotónico por vehículo.** Ninguna operación lo reduce. Servicios y
   cargas lo elevan cuando su lectura es mayor.
2. **Integridad referencial.** No existe un servicio, repuesto o carga que apunte a
   un vehículo inexistente, ni un servicio que referencie un repuesto inexistente.
3. **Repuesto 1:1.** Un repuesto pertenece como máximo a un servicio. Para moverlo
   hay que desasociarlo primero.
4. **Repuesto del mismo vehículo.** Al asociar, si el repuesto no tenía vehículo se
   le asigna el del servicio; si tenía otro, se rechaza.
5. **Eliminar un servicio** no elimina sus repuestos: vuelven a quedar pendientes.
6. **Eliminar un repuesto** quita su ID de todos los servicios que lo referencian.
7. **Eliminar un vehículo** borra en cascada servicios, repuestos y cargas en una
   sola transacción.
8. **Totales.** Solo los servicios completados y sus repuestos suman. Los
   pendientes se muestran etiquetados y aportan 0.
9. **Importes.** Números con hasta dos decimales, nunca negativos. Se redondea al
   mostrar, no en cada sumando.
10. **Fechas.** ISO 8601 local (`YYYY-MM-DDTHH:mm`). Los filtros por rango son
    inclusivos.

## Transacciones de varios stores

| Operación | Stores |
|---|---|
| Alta/edición de servicio y odómetro del vehículo | `services`, `vehicles` |
| Alta/edición de carga y odómetro del vehículo | `fuelLogs`, `vehicles` |
| Asociar repuesto | `services`, `parts` |
| Eliminar repuesto y limpiar referencias | `parts`, `services` |
| Eliminar vehículo en cascada | `vehicles`, `services`, `parts`, `fuelLogs`, `vehiclePhotos` |
| Importar respaldo | los cuatro stores |
| Borrar todos los datos | los cuatro stores |

## Rendimiento tanque a tanque

Se calcula por vehículo con las cargas ordenadas por fecha:

- Para cada carga con `fullTank`, se toma la distancia desde la llena anterior y
  se divide entre la suma de litros de todas las cargas posteriores a esa,
  incluidas las parciales intermedias y la actual.
- La primera carga llena no genera rendimiento.
- Las cargas parciales no generan un punto propio.
- Sin dos cargas llenas o con litros en 0, el valor es `—`, nunca `Infinity` ni
  `NaN`.

## Respaldo

`schemaVersion: 1`, `app: "vehicle-maintenance"`. Antes de escribir se valida:

- estructura y versión;
- IDs enteros, positivos y únicos por store;
- `vehicleId` y `partId` existentes;
- un repuesto asociado a un solo servicio.

La importación conserva los IDs del archivo y se aplica en una única transacción.
Las preferencias se aplican solo si el usuario lo confirma.

Las fotos propias (`vehiclePhotos`) **no** viajan en el respaldo JSON: son datos
locales del dispositivo y se pierden al importar en otro navegador. El respaldo
restaura vehículos, servicios, repuestos, cargas y preferencias.
