// Reglas puras de repuestos. Un repuesto pendiente no suma al Resumen.
const CATEGORIAS_REPUESTO = [
  { valor: 'part', etiqueta: 'Repuesto' },
  { valor: 'accessory', etiqueta: 'Accesorio' },
  { valor: 'consumable', etiqueta: 'Consumible' },
  { valor: 'tool', etiqueta: 'Herramienta' }
];

function etiquetaCategoriaRepuesto(valor) {
  const encontrado = CATEGORIAS_REPUESTO.find((item) => item.valor === valor);
  return encontrado ? encontrado.etiqueta : valor;
}

function normalizarRepuesto(datos) {
  const fecha = String(datos.date || '').slice(0, 16);
  return {
    vehicleId: datos.vehicleId ? Number(datos.vehicleId) : null,
    date: fecha.length === 10 ? `${fecha}T00:00` : fecha,
    name: String(datos.name || '').trim(),
    category: datos.category,
    brand: String(datos.brand || '').trim(),
    partNumber: String(datos.partNumber || '').trim(),
    quantity: Number(datos.quantity),
    unitCost: Number(datos.unitCost || 0),
    totalCost: Number(datos.totalCost || 0),
    supplier: String(datos.supplier || '').trim(),
    notes: String(datos.notes || '').trim()
  };
}

// contexto: ahora
function validarRepuesto(datos, contexto = {}) {
  const errores = {};
  const ahora = contexto.ahora || new Date();
  const nombre = String(datos.name || '').trim();

  if (nombre.length < 1 || nombre.length > 60) {
    errores.name = 'El nombre es obligatorio y debe tener entre 1 y 60 caracteres.';
  }

  if (!CATEGORIAS_REPUESTO.some((categoria) => categoria.valor === datos.category)) {
    errores.category = 'Seleccioná una categoría.';
  }

  const cantidad = Number(datos.quantity);
  if (!Number.isInteger(cantidad) || cantidad < 1) {
    errores.quantity = 'La cantidad debe ser un entero mayor o igual a 1.';
  }

  if (!esMontoValido(datos.unitCost === '' ? 0 : datos.unitCost)) {
    errores.unitCost = 'El costo unitario debe ser un número mayor o igual a 0.';
  }
  if (!esMontoValido(datos.totalCost === '' ? 0 : datos.totalCost)) {
    errores.totalCost = 'El costo total debe ser un número mayor o igual a 0.';
  }

  const fecha = new Date(datos.date);
  if (!datos.date || Number.isNaN(fecha.getTime())) {
    errores.date = 'La fecha es obligatoria.';
  } else if (fecha.getTime() > ahora.getTime()) {
    errores.date = 'La fecha no puede ser futura.';
  }

  return { valido: Object.keys(errores).length === 0, errores };
}

// Devuelve el servicio que referencia el repuesto, o null si esta pendiente.
function servicioQueUsaRepuesto(repuestoId, servicios = []) {
  const numeroId = Number(repuestoId);
  return servicios.find((servicio) => (servicio.partIds || []).map(Number).includes(numeroId)) || null;
}
