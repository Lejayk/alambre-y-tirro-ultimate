// Calculos puros de servicios y totales. No toca DOM ni almacenamiento.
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
