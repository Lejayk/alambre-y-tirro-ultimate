// Reglas puras del dominio de vehiculos. No toca DOM ni almacenamiento.
const TIPOS_VEHICULO = [
  { valor: 'sedan', etiqueta: 'Sedán', imagen: 'sedan.webp' },
  { valor: 'hatchback', etiqueta: 'Hatchback', imagen: 'hatchback.webp' },
  { valor: 'suv', etiqueta: 'SUV', imagen: 'suv.webp' },
  { valor: 'pickup', etiqueta: 'Camioneta', imagen: 'pickup.webp' },
  { valor: 'van', etiqueta: 'Van', imagen: 'van.webp' },
  { valor: 'motorcycle', etiqueta: 'Motocicleta', imagen: 'motorcycle.webp' },
  { valor: 'sport', etiqueta: 'Deportivo', imagen: 'sport.webp' }
];

const COMBUSTIBLES = [
  { valor: 'gasoline', etiqueta: 'Gasolina' },
  { valor: 'diesel', etiqueta: 'Diésel' },
  { valor: 'hybrid', etiqueta: 'Híbrido' },
  { valor: 'electric', etiqueta: 'Eléctrico' },
  { valor: 'glp', etiqueta: 'GLP' }
];

const ESTADOS_VEHICULO = [
  { valor: 'active', etiqueta: 'Activo' },
  { valor: 'archived', etiqueta: 'Archivado' }
];

const LIMITE_ODOMETRO = 9999999;
const PATRON_PLACA = /^[A-Za-z0-9]{1,12}$/;

function buscarEtiqueta(lista, valor) {
  const encontrado = lista.find((item) => item.valor === valor);
  return encontrado ? encontrado.etiqueta : valor;
}

function etiquetaTipo(valor) {
  return buscarEtiqueta(TIPOS_VEHICULO, valor);
}

function etiquetaCombustible(valor) {
  return buscarEtiqueta(COMBUSTIBLES, valor);
}

function imagenPorTipo(tipo) {
  const encontrado = TIPOS_VEHICULO.find((item) => item.valor === tipo);
  return encontrado ? encontrado.imagen : 'sedan.webp';
}

function normalizarVehiculo(datos) {
  return {
    alias: String(datos.alias || '').trim(),
    brand: String(datos.brand || '').trim(),
    model: String(datos.model || '').trim(),
    year: Number(datos.year),
    plate: String(datos.plate || '').trim().toUpperCase(),
    type: datos.type,
    fuelType: datos.fuelType,
    odometer: Number(datos.odometer),
    image: imagenPorTipo(datos.type),
    notes: String(datos.notes || '').trim(),
    active: datos.active !== false
  };
}

// Valida con el contexto: idActual, odometroActual, placasActivas, anioActual.
function validarVehiculo(datos, contexto = {}) {
  const errores = {};
  const anioActual = contexto.anioActual || new Date().getFullYear();
  const alias = String(datos.alias || '').trim();
  const brand = String(datos.brand || '').trim();
  const model = String(datos.model || '').trim();
  const plate = String(datos.plate || '').trim().toUpperCase();

  if (alias.length < 1 || alias.length > 40) {
    errores.alias = 'El alias es obligatorio y debe tener entre 1 y 40 caracteres.';
  }
  if (brand.length < 1 || brand.length > 40) {
    errores.brand = 'La marca es obligatoria y debe tener entre 1 y 40 caracteres.';
  }
  if (model.length < 1 || model.length > 40) {
    errores.model = 'El modelo es obligatorio y debe tener entre 1 y 40 caracteres.';
  }

  const anio = Number(datos.year);
  if (!Number.isInteger(anio) || anio < 1950 || anio > anioActual + 1) {
    errores.year = `El año debe ser un entero entre 1950 y ${anioActual + 1}.`;
  }

  if (!plate) {
    errores.plate = 'La placa es obligatoria.';
  } else if (!PATRON_PLACA.test(plate)) {
    errores.plate = 'La placa admite hasta 12 caracteres alfanuméricos.';
  } else if (Array.isArray(contexto.placasActivas)) {
    const repetida = contexto.placasActivas.some(
      (vehiculo) => vehiculo.plate === plate && vehiculo.id !== contexto.idActual
    );
    if (repetida) {
      errores.plate = 'Ya existe un vehículo activo con esa placa.';
    }
  }

  if (!TIPOS_VEHICULO.some((tipo) => tipo.valor === datos.type)) {
    errores.type = 'Seleccioná un tipo de vehículo válido.';
  }
  if (!COMBUSTIBLES.some((combustible) => combustible.valor === datos.fuelType)) {
    errores.fuelType = 'Seleccioná un tipo de combustible válido.';
  }

  const odometro = Number(datos.odometer);
  if (!Number.isInteger(odometro) || odometro < 0 || odometro > LIMITE_ODOMETRO) {
    errores.odometer = `El odómetro debe ser un entero entre 0 y ${LIMITE_ODOMETRO}.`;
  } else if (
    contexto.idActual &&
    Number.isFinite(contexto.odometroActual) &&
    odometro < contexto.odometroActual
  ) {
    errores.odometer = `El odómetro no puede ser menor al actual (${contexto.odometroActual} km).`;
  }

  return { valido: Object.keys(errores).length === 0, errores };
}

// Mayor lectura conocida: ficha + lecturas de servicios y cargas.
function calcularOdometroActual(vehiculo, lecturas = []) {
  const valores = [Number(vehiculo && vehiculo.odometer), ...lecturas.map(Number)];
  return valores.filter(Number.isFinite).reduce((maximo, valor) => Math.max(maximo, valor), 0);
}
