// Reglas puras de cargas de combustible y rendimiento tanque a tanque.
const LIMITE_LITROS = 500;

function normalizarCarga(datos) {
  return {
    vehicleId: Number(datos.vehicleId),
    date: String(datos.date || '').slice(0, 16),
    odometer: Number(datos.odometer),
    liters: Number(datos.liters),
    pricePerLiter: Number(datos.pricePerLiter || 0),
    totalCost: Number(datos.totalCost || 0),
    station: String(datos.station || '').trim(),
    fullTank: Boolean(datos.fullTank),
    notes: String(datos.notes || '').trim()
  };
}

// contexto: odometroVehiculo, cargaActual, ahora
function validarCarga(datos, contexto = {}) {
  const errores = {};
  const ahora = contexto.ahora || new Date();

  if (!Number.isInteger(datos.vehicleId) || datos.vehicleId <= 0) {
    errores.vehicleId = 'Seleccioná un vehículo.';
  }

  const fecha = new Date(datos.date);
  if (!datos.date || Number.isNaN(fecha.getTime())) {
    errores.date = 'La fecha y hora son obligatorias.';
  } else if (fecha.getTime() > ahora.getTime()) {
    errores.date = 'La carga no puede tener fecha futura.';
  }

  const odometro = Number(datos.odometer);
  if (!Number.isInteger(odometro) || odometro < 0 || odometro > LIMITE_ODOMETRO) {
    errores.odometer = `El odómetro debe ser un entero entre 0 y ${LIMITE_ODOMETRO}.`;
  } else {
    const actual = Number(contexto.odometroVehiculo || 0);
    const original = contexto.cargaActual ? Number(contexto.cargaActual.odometer) : null;
    const esValorOriginal = original !== null && odometro === original;
    if (odometro < actual && !esValorOriginal) {
      errores.odometer = `El odómetro no puede ser menor al actual del vehículo (${actual} km).`;
    }
  }

  const litros = Number(datos.liters);
  if (!Number.isFinite(litros) || litros <= 0 || litros > LIMITE_LITROS) {
    errores.liters = `Los litros deben ser mayores que 0 y hasta ${LIMITE_LITROS}.`;
  }

  if (!esMontoValido(datos.pricePerLiter === '' ? 0 : datos.pricePerLiter)) {
    errores.pricePerLiter = 'El precio por litro debe ser un número mayor o igual a 0.';
  }
  if (!esMontoValido(datos.totalCost === '' ? 0 : datos.totalCost)) {
    errores.totalCost = 'El costo total debe ser un número mayor o igual a 0.';
  }

  return { valido: Object.keys(errores).length === 0, errores };
}

function ordenarCargas(cargas) {
  return [...cargas].sort((a, b) => {
    const porFecha = String(a.date || '').localeCompare(String(b.date || ''));
    if (porFecha !== 0) return porFecha;
    return Number(a.odometer || 0) - Number(b.odometer || 0);
  });
}

/**
 * Rendimiento tanque a tanque por vehiculo.
 * Cada carga llena (menos la primera) usa los km desde la llena anterior y
 * los litros de todas las cargas posteriores, incluidas las parciales.
 * Devuelve Map(idCarga -> { km, litros, rendimiento }).
 */
function calcularRendimientos(cargas) {
  const porVehiculo = new Map();

  cargas.forEach((carga) => {
    const clave = Number(carga.vehicleId);
    if (!porVehiculo.has(clave)) porVehiculo.set(clave, []);
    porVehiculo.get(clave).push(carga);
  });

  const resultados = new Map();

  porVehiculo.forEach((lista) => {
    const ordenadas = ordenarCargas(lista);
    let ultimaLlena = null;
    let litrosAcumulados = 0;

    ordenadas.forEach((carga) => {
      if (ultimaLlena) litrosAcumulados += Number(carga.liters || 0);

      if (!carga.fullTank) return;

      if (ultimaLlena) {
        const km = Number(carga.odometer || 0) - Number(ultimaLlena.odometer || 0);
        resultados.set(Number(carga.id), {
          km,
          litros: litrosAcumulados,
          rendimiento: litrosAcumulados > 0 ? km / litrosAcumulados : null
        });
      }

      ultimaLlena = carga;
      litrosAcumulados = 0;
    });
  });

  return resultados;
}

function calcularResumenCargas(cargas, rendimientos) {
  const litros = cargas.reduce((suma, carga) => suma + Number(carga.liters || 0), 0);
  const costo = cargas.reduce((suma, carga) => suma + Number(carga.totalCost || 0), 0);

  let kmValidos = 0;
  let litrosValidos = 0;

  cargas.forEach((carga) => {
    const punto = rendimientos.get(Number(carga.id));
    if (punto && punto.rendimiento !== null) {
      kmValidos += punto.km;
      litrosValidos += punto.litros;
    }
  });

  return {
    litros,
    costo,
    rendimiento: litrosValidos > 0 ? kmValidos / litrosValidos : null
  };
}
