// Reglas puras de servicios (mantenimientos y reparaciones).
const TIPOS_SERVICIO = [
  { valor: 'maintenance', etiqueta: 'Mantenimiento' },
  { valor: 'repair', etiqueta: 'Reparación' }
];

const CATEGORIAS_SERVICIO = [
  'Motor',
  'Frenos',
  'Neumáticos',
  'Fluidos',
  'Eléctrico',
  'Suspensión',
  'Transmisión',
  'General'
].map((nombre) => ({ valor: nombre, etiqueta: nombre }));

const ESTADOS_SERVICIO = [
  { valor: 'completed', etiqueta: 'Completado' },
  { valor: 'pending', etiqueta: 'Pendiente' }
];

function etiquetaTipoServicio(valor) {
  const encontrado = TIPOS_SERVICIO.find((item) => item.valor === valor);
  return encontrado ? encontrado.etiqueta : valor;
}

function etiquetaEstadoServicio(valor) {
  const encontrado = ESTADOS_SERVICIO.find((item) => item.valor === valor);
  return encontrado ? encontrado.etiqueta : valor;
}

// Acepta solo montos con hasta dos decimales y sin negativos.
function esMontoValido(valor) {
  if (valor === '' || valor === null || valor === undefined) return false;
  const numero = Number(valor);
  if (!Number.isFinite(numero) || numero < 0) return false;
  return Math.abs(numero * 100 - Math.round(numero * 100)) < 1e-9;
}

function normalizarServicio(datos) {
  return {
    vehicleId: Number(datos.vehicleId),
    type: datos.type,
    category: datos.category,
    date: String(datos.date || '').slice(0, 16),
    odometer: Number(datos.odometer),
    shop: String(datos.shop || '').trim(),
    description: String(datos.description || '').trim(),
    tasks: (datos.tasks || []).map((tarea) => ({
      name: String(tarea.name || '').trim(),
      cost: Number(tarea.cost || 0),
      notes: String(tarea.notes || '').trim()
    })),
    partIds: (datos.partIds || []).map(Number),
    laborCost: Number(datos.laborCost || 0),
    status: datos.status === 'pending' ? 'pending' : 'completed',
    completedAt: datos.completedAt || null,
    notes: String(datos.notes || '').trim()
  };
}

// contexto: odometroVehiculo, servicioActual, ahora
function validarServicio(datos, contexto = {}) {
  const errores = {};
  const ahora = contexto.ahora || new Date();

  if (!Number.isInteger(datos.vehicleId) || datos.vehicleId <= 0) {
    errores.vehicleId = 'Seleccioná un vehículo.';
  }

  if (!TIPOS_SERVICIO.some((tipo) => tipo.valor === datos.type)) {
    errores.type = 'Seleccioná el tipo de servicio.';
  }

  if (!CATEGORIAS_SERVICIO.some((categoria) => categoria.valor === datos.category)) {
    errores.category = 'Seleccioná una categoría.';
  }

  const fecha = new Date(datos.date);
  if (!datos.date || Number.isNaN(fecha.getTime())) {
    errores.date = 'La fecha y hora son obligatorias.';
  } else if (datos.status === 'completed' && fecha.getTime() > ahora.getTime()) {
    errores.date = 'Un servicio completado no puede tener fecha futura.';
  }

  const odometro = Number(datos.odometer);
  if (!Number.isInteger(odometro) || odometro < 0 || odometro > LIMITE_ODOMETRO) {
    errores.odometer = `El odómetro debe ser un entero entre 0 y ${LIMITE_ODOMETRO}.`;
  } else {
    const actual = Number(contexto.odometroVehiculo || 0);
    const original = contexto.servicioActual ? Number(contexto.servicioActual.odometer) : null;
    const esValorOriginal = original !== null && odometro === original;
    if (odometro < actual && !esValorOriginal) {
      errores.odometer = `El odómetro no puede ser menor al actual del vehículo (${actual} km).`;
    }
  }

  const tareasValidas = (datos.tasks || []).filter((tarea) => String(tarea.name || '').trim());
  if (!tareasValidas.length && !String(datos.description || '').trim()) {
    errores.description = 'Agregá al menos una tarea o una descripción.';
  }

  (datos.tasks || []).forEach((tarea, indice) => {
    const nombre = String(tarea.name || '').trim();
    const costo = tarea.cost;
    if (!nombre && Number(costo) > 0) {
      errores[`tarea-${indice}`] = 'La tarea necesita un nombre.';
    }
    if (costo !== '' && costo !== null && costo !== undefined && !esMontoValido(costo)) {
      errores[`tarea-${indice}`] = 'El costo debe ser un número mayor o igual a 0 con hasta dos decimales.';
    }
  });

  if (!esMontoValido(datos.laborCost === '' ? 0 : datos.laborCost)) {
    errores.laborCost = 'La mano de obra debe ser un número mayor o igual a 0 con hasta dos decimales.';
  }

  if (!['completed', 'pending'].includes(datos.status)) {
    errores.status = 'Seleccioná un estado válido.';
  }

  return { valido: Object.keys(errores).length === 0, errores };
}

// Devuelve un aviso si la mano de obra se registro en los dos lugares.
function advertenciaManoDeObra(servicio) {
  const tareasConCosto = (servicio.tasks || []).some((tarea) => Number(tarea.cost || 0) > 0);
  if (tareasConCosto && Number(servicio.laborCost || 0) > 0) {
    return 'La mano de obra está en el campo y también dentro de las tareas. Registrala en un solo lugar.';
  }
  return '';
}

function esServicioCompletado(servicio) {
  return Boolean(servicio) && servicio.status === 'completed';
}

// Los repuestos se cuentan una sola vez y aportan su totalCost editable.
function calcularCostoServicio(servicio, repuestosPorId = new Map()) {
  if (!servicio) return 0;
  const tareas = (servicio.tasks || []).reduce(
    (suma, tarea) => suma + Number(tarea.cost || 0),
    0
  );
  const repuestos = (servicio.partIds || []).reduce((suma, id) => {
    const repuesto = repuestosPorId.get(Number(id));
    return suma + Number(repuesto ? repuesto.totalCost || 0 : 0);
  }, 0);
  return tareas + repuestos + Number(servicio.laborCost || 0);
}

function calcularTotalesVehiculo(servicios, cargas, repuestos) {
  const repuestosPorId = new Map(
    (repuestos || []).map((repuesto) => [Number(repuesto.id), repuesto])
  );

  const totalServicios = (servicios || [])
    .filter(esServicioCompletado)
    .reduce((suma, servicio) => suma + calcularCostoServicio(servicio, repuestosPorId), 0);

  const totalCombustible = (cargas || []).reduce(
    (suma, carga) => suma + Number(carga.totalCost || 0),
    0
  );

  return {
    servicios: totalServicios,
    combustible: totalCombustible,
    total: totalServicios + totalCombustible
  };
}
