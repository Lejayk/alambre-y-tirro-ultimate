const RESPALDO_SCHEMA_VERSION = 1;
const RESPALDO_APP_ID = 'vehicle-maintenance';

const RespaldoDomain = {
  // valida estructura, version e integridad referencial antes de importar
  validarRespaldo(raw) {
    if (!raw || typeof raw !== 'object') {
      return { valido: false, error: 'El archivo no contiene un objeto JSON valido.' };
    }
    if (raw.app !== RESPALDO_APP_ID) {
      return { valido: false, error: 'El archivo no pertenece a esta aplicacion.' };
    }
    if (raw.schemaVersion !== RESPALDO_SCHEMA_VERSION) {
      return { valido: false, error: `Version de esquema no soportada (${raw.schemaVersion}).` };
    }
    if (!raw.data || typeof raw.data !== 'object') {
      return { valido: false, error: 'Falta el bloque de datos en el respaldo.' };
    }

    const { vehicles, services, parts, fuelLogs } = raw.data;
    if (!Array.isArray(vehicles) || !Array.isArray(services) || !Array.isArray(parts) || !Array.isArray(fuelLogs)) {
      return { valido: false, error: 'Las colecciones del respaldo tienen formato invalido.' };
    }

    const idsVehiculos = new Set();
    for (const v of vehicles) {
      if (!v || !Number.isInteger(Number(v.id)) || Number(v.id) <= 0 || !v.alias) {
        return { valido: false, error: 'Un vehiculo del respaldo tiene datos incompletos o ID invalido.' };
      }
      idsVehiculos.add(Number(v.id));
    }

    const idsRepuestos = new Set();
    for (const p of parts) {
      if (!p || !Number.isInteger(Number(p.id)) || Number(p.id) <= 0 || !p.name) {
        return { valido: false, error: 'Un repuesto del respaldo tiene datos incompletos o ID invalido.' };
      }
      if (p.vehicleId !== null && p.vehicleId !== undefined && !idsVehiculos.has(Number(p.vehicleId))) {
        return { valido: false, error: `El repuesto "${p.name}" apunta a un vehiculo inexistente.` };
      }
      idsRepuestos.add(Number(p.id));
    }

    for (const s of services) {
      if (!s || !Number.isInteger(Number(s.id)) || Number(s.id) <= 0 || !idsVehiculos.has(Number(s.vehicleId))) {
        return { valido: false, error: 'Un servicio del respaldo apunta a un vehiculo inexistente.' };
      }
      if (Array.isArray(s.partIds)) {
        for (const partId of s.partIds) {
          if (!idsRepuestos.has(Number(partId))) {
            return { valido: false, error: `El servicio #${s.id} referencia un repuesto inexistente (#${partId}).` };
          }
        }
      }
    }

    for (const f of fuelLogs) {
      if (!f || !Number.isInteger(Number(f.id)) || Number(f.id) <= 0 || !idsVehiculos.has(Number(f.vehicleId))) {
        return { valido: false, error: 'Una carga de combustible apunta a un vehiculo inexistente.' };
      }
    }

    return {
      valido: true,
      resumen: {
        vehiculos: vehicles.length,
        servicios: services.length,
        repuestos: parts.length,
        cargas: fuelLogs.length,
        tienePreferencias: Boolean(raw.preferences && typeof raw.preferences === 'object')
      }
    };
  }
};