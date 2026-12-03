// Calculos puros del Resumen: periodos, indicadores y series de graficos.
const TIPOS_PERIODO = [
  { valor: 'month', etiqueta: 'Este mes' },
  { valor: 'quarter', etiqueta: 'Este trimestre' },
  { valor: 'year', etiqueta: 'Este año' },
  { valor: 'custom', etiqueta: 'Rango personalizado' }
];

function fechaIsoDia(fecha) {
  const valor = fecha instanceof Date ? fecha : new Date(fecha);
  if (Number.isNaN(valor.getTime())) return '';
  const desfase = valor.getTimezoneOffset() * 60000;
  return new Date(valor.getTime() - desfase).toISOString().slice(0, 10);
}

function rangoPeriodo(periodo, referencia = new Date(), personalizado = {}) {
  const anio = referencia.getFullYear();
  const mes = referencia.getMonth();

  if (periodo === 'quarter') {
    const inicio = Math.floor(mes / 3) * 3;
    return {
      desde: fechaIsoDia(new Date(anio, inicio, 1)),
      hasta: fechaIsoDia(new Date(anio, inicio + 3, 0))
    };
  }

  if (periodo === 'year') {
    return { desde: `${anio}-01-01`, hasta: `${anio}-12-31` };
  }

  if (periodo === 'custom') {
    const desde = personalizado.desde || '';
    const hasta = personalizado.hasta || '';
    if (!desde || !hasta) return rangoPeriodo('month', referencia);
    return desde <= hasta ? { desde, hasta } : { desde: hasta, hasta: desde };
  }

  return {
    desde: fechaIsoDia(new Date(anio, mes, 1)),
    hasta: fechaIsoDia(new Date(anio, mes + 1, 0))
  };
}

function enRango(fecha, desde, hasta) {
  const dia = String(fecha || '').slice(0, 10);
  return Boolean(dia) && dia >= desde && dia <= hasta;
}

function mesesDelRango(desde, hasta) {
  const meses = [];
  if (!desde || !hasta) return meses;

  const [anioIni, mesIni] = desde.split('-').map(Number);
  const [anioFin, mesFin] = hasta.split('-').map(Number);
  const formateador = new Intl.DateTimeFormat('es-VE', { month: 'short', year: '2-digit' });

  let anio = anioIni;
  let mes = mesIni - 1;

  while (anio < anioFin || (anio === anioFin && mes <= mesFin - 1)) {
    meses.push({
      clave: `${anio}-${String(mes + 1).padStart(2, '0')}`,
      etiqueta: formateador.format(new Date(anio, mes, 1)).replace('.', '')
    });
    mes += 1;
    if (mes > 11) {
      mes = 0;
      anio += 1;
    }
  }

  return meses;
}

function mapaRepuestos(repuestos) {
  return new Map((repuestos || []).map((repuesto) => [Number(repuesto.id), repuesto]));
}

function idsRepuestosAsociados(servicios) {
  const ids = new Set();
  (servicios || []).forEach((servicio) => {
    (servicio.partIds || []).forEach((id) => ids.add(Number(id)));
  });
  return ids;
}

function lecturasDeVehiculo(vehiculoId, servicios, cargas) {
  const lecturas = [];

  servicios.forEach((servicio) => {
    if (Number(servicio.vehicleId) !== vehiculoId) return;
    lecturas.push({ fecha: servicio.date, odometro: Number(servicio.odometer) });
  });
  cargas.forEach((carga) => {
    if (Number(carga.vehicleId) !== vehiculoId) return;
    lecturas.push({ fecha: carga.date, odometro: Number(carga.odometer) });
  });

  return lecturas
    .filter((lectura) => lectura.fecha && Number.isFinite(lectura.odometro))
    .sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
}

// Ultima lectura del periodo menos la ultima lectura anterior al inicio.
function kilometrosEnRango(vehiculos, servicios, cargas, desde, hasta) {
  let total = 0;
  let conDatos = false;

  (vehiculos || []).forEach((vehiculo) => {
    const lecturas = lecturasDeVehiculo(Number(vehiculo.id), servicios, cargas);
    const dentro = lecturas.filter((lectura) => enRango(lectura.fecha, desde, hasta));
    const antes = lecturas.filter((lectura) => String(lectura.fecha).slice(0, 10) < desde);

    if (!dentro.length || !antes.length) return;

    const km = dentro[dentro.length - 1].odometro - antes[antes.length - 1].odometro;
    if (km >= 0) {
      total += km;
      conDatos = true;
    }
  });

  return conDatos ? total : null;
}

function calcularIndicadores(datos, opciones) {
  const servicios = datos.servicios || [];
  const cargas = datos.cargas || [];
  const repuestos = datos.repuestos || [];
  const vehiculos = datos.vehiculos || [];
  const desde = opciones.desde;
  const hasta = opciones.hasta;
  const vehicleId = opciones.vehicleId ? Number(opciones.vehicleId) : null;

  const repuestosPorId = mapaRepuestos(repuestos);
  const asociados = idsRepuestosAsociados(servicios);

  const serviciosPeriodo = servicios.filter((servicio) =>
    enRango(servicio.date, desde, hasta) &&
    (!vehicleId || Number(servicio.vehicleId) === vehicleId)
  );
  const cargasPeriodo = cargas.filter((carga) =>
    enRango(carga.date, desde, hasta) &&
    (!vehicleId || Number(carga.vehicleId) === vehicleId)
  );
  const completados = serviciosPeriodo.filter(esServicioCompletado);

  let gastoServicios = 0;
  let gastoMantenimiento = 0;
  let gastoReparacion = 0;

  completados.forEach((servicio) => {
    const costo = calcularCostoServicio(servicio, repuestosPorId);
    gastoServicios += costo;
    if (servicio.type === 'maintenance') gastoMantenimiento += costo;
    if (servicio.type === 'repair') gastoReparacion += costo;
  });

  const gastoCombustible = cargasPeriodo.reduce(
    (suma, carga) => suma + Number(carga.totalCost || 0),
    0
  );
  const litros = cargasPeriodo.reduce(
    (suma, carga) => suma + Number(carga.liters || 0),
    0
  );
  const total = gastoServicios + gastoCombustible;

  const vehiculosFiltrados = vehicleId
    ? vehiculos.filter((vehiculo) => Number(vehiculo.id) === vehicleId)
    : vehiculos;
  const km = kilometrosEnRango(vehiculosFiltrados, servicios, cargas, desde, hasta);
  const costoPorKm = km && km > 0 ? total / km : null;

  const pendientes = repuestos.filter((repuesto) => !asociados.has(Number(repuesto.id)));
  const totalPendientes = pendientes.reduce(
    (suma, repuesto) => suma + Number(repuesto.totalCost || 0),
    0
  );
  const repuestosDelPeriodo = new Set();
  completados.forEach((servicio) => {
    (servicio.partIds || []).forEach((id) => repuestosDelPeriodo.add(Number(id)));
  });
  const totalAsociados = repuestos
    .filter((repuesto) => repuestosDelPeriodo.has(Number(repuesto.id)))
    .reduce((suma, repuesto) => suma + Number(repuesto.totalCost || 0), 0);

  const gastoPorVehiculo = new Map();
  completados.forEach((servicio) => {
    const clave = Number(servicio.vehicleId);
    gastoPorVehiculo.set(
      clave,
      (gastoPorVehiculo.get(clave) || 0) + calcularCostoServicio(servicio, repuestosPorId)
    );
  });
  cargasPeriodo.forEach((carga) => {
    const clave = Number(carga.vehicleId);
    gastoPorVehiculo.set(
      clave,
      (gastoPorVehiculo.get(clave) || 0) + Number(carga.totalCost || 0)
    );
  });

  let top = null;
  vehiculosFiltrados.forEach((vehiculo) => {
    const gasto = gastoPorVehiculo.get(Number(vehiculo.id)) || 0;
    if (gasto <= 0) return;
    if (
      !top ||
      gasto > top.gasto ||
      (gasto === top.gasto && String(vehiculo.alias).localeCompare(String(top.alias)) < 0)
    ) {
      top = { id: vehiculo.id, alias: vehiculo.alias, gasto };
    }
  });

  const registros = [
    ...serviciosPeriodo.map((servicio) => ({ tipo: 'service', fecha: servicio.date, servicio })),
    ...cargasPeriodo.map((carga) => ({ tipo: 'fuel', fecha: carga.date, carga }))
  ]
    .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)))
    .slice(0, 5);

  return {
    serviciosPeriodo,
    cargasPeriodo,
    completados,
    gastoServicios,
    gastoMantenimiento,
    gastoReparacion,
    gastoCombustible,
    litros,
    total,
    km,
    costoPorKm,
    pendientes,
    totalPendientes,
    totalAsociados,
    top,
    registros,
    repuestosPorId
  };
}

function serieGastoMensual(completados, cargas, desde, hasta, repuestosPorId) {
  const meses = mesesDelRango(desde, hasta);
  const indice = new Map(meses.map((mes, posicion) => [mes.clave, posicion]));
  const mantenimiento = meses.map(() => 0);
  const reparacion = meses.map(() => 0);
  const combustible = meses.map(() => 0);

  completados.forEach((servicio) => {
    const posicion = indice.get(String(servicio.date).slice(0, 7));
    if (posicion === undefined) return;
    const costo = calcularCostoServicio(servicio, repuestosPorId);
    if (servicio.type === 'maintenance') mantenimiento[posicion] += costo;
    if (servicio.type === 'repair') reparacion[posicion] += costo;
  });

  cargas.forEach((carga) => {
    const posicion = indice.get(String(carga.date).slice(0, 7));
    if (posicion === undefined) return;
    combustible[posicion] += Number(carga.totalCost || 0);
  });

  return {
    etiquetas: meses.map((mes) => mes.etiqueta),
    mantenimiento,
    reparacion,
    combustible
  };
}

function serieCategorias(completados, repuestosPorId) {
  const acumulado = new Map();

  completados.forEach((servicio) => {
    const costo = calcularCostoServicio(servicio, repuestosPorId);
    const clave = servicio.category || 'General';
    acumulado.set(clave, (acumulado.get(clave) || 0) + costo);
  });

  const entradas = [...acumulado.entries()].sort((a, b) => b[1] - a[1]);
  return {
    etiquetas: entradas.map((entrada) => entrada[0]),
    valores: entradas.map((entrada) => entrada[1])
  };
}

function serieComparativa(vehiculos, completados, cargas, repuestosPorId) {
  const etiquetas = [];
  const gasto = [];
  const servicios = [];

  vehiculos.forEach((vehiculo) => {
    const completadosVehiculo = completados.filter(
      (servicio) => Number(servicio.vehicleId) === Number(vehiculo.id)
    );
    const cargasVehiculo = cargas.filter(
      (carga) => Number(carga.vehicleId) === Number(vehiculo.id)
    );

    const totalServicios = completadosVehiculo.reduce(
      (suma, servicio) => suma + calcularCostoServicio(servicio, repuestosPorId),
      0
    );
    const totalCombustible = cargasVehiculo.reduce(
      (suma, carga) => suma + Number(carga.totalCost || 0),
      0
    );
    const total = totalServicios + totalCombustible;

    if (total <= 0 && !completadosVehiculo.length) return;

    etiquetas.push(vehiculo.alias);
    gasto.push(total);
    servicios.push(completadosVehiculo.length);
  });

  return { etiquetas, gasto, servicios };
}

function serieCostoPorKm(vehiculos, servicios, cargas, desde, hasta, repuestosPorId, vehicleId) {
  const meses = mesesDelRango(desde, hasta);
  const filtrados = vehicleId
    ? vehiculos.filter((vehiculo) => Number(vehiculo.id) === Number(vehicleId))
    : vehiculos;
  const etiquetas = [];
  const valores = [];

  meses.forEach((mes) => {
    const inicioMes = `${mes.clave}-01`;
    const [anio, numeroMes] = mes.clave.split('-').map(Number);
    const finMes = fechaIsoDia(new Date(anio, numeroMes, 0));

    const completadosMes = servicios.filter(
      (servicio) =>
        esServicioCompletado(servicio) &&
        enRango(servicio.date, inicioMes, finMes) &&
        (!vehicleId || Number(servicio.vehicleId) === Number(vehicleId))
    );
    const cargasMes = cargas.filter(
      (carga) =>
        enRango(carga.date, inicioMes, finMes) &&
        (!vehicleId || Number(carga.vehicleId) === Number(vehicleId))
    );

    const gastoMes =
      completadosMes.reduce(
        (suma, servicio) => suma + calcularCostoServicio(servicio, repuestosPorId),
        0
      ) + cargasMes.reduce((suma, carga) => suma + Number(carga.totalCost || 0), 0);

    const km = kilometrosEnRango(filtrados, servicios, cargas, inicioMes, finMes);
    if (!km || km <= 0) return;

    etiquetas.push(mes.etiqueta);
    valores.push(gastoMes / km);
  });

  return { etiquetas, valores };
}

function serieRendimiento(cargas, rendimientos, desde, hasta, vehicleId) {
  if (!vehicleId) return { etiquetas: [], valores: [] };

  const puntos = cargas
    .filter((carga) => Number(carga.vehicleId) === Number(vehicleId) && enRango(carga.date, desde, hasta))
    .map((carga) => ({ carga, punto: rendimientos.get(Number(carga.id)) }))
    .filter((item) => item.punto && item.punto.rendimiento !== null)
    .sort((a, b) => String(a.carga.date).localeCompare(String(b.carga.date)));

  return {
    etiquetas: puntos.map((item) => String(item.carga.date).slice(0, 10)),
    valores: puntos.map((item) => item.punto.rendimiento)
  };
}
