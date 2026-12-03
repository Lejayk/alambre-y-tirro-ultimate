// Reglas puras del respaldo JSON: estructura, version e integridad referencial.
const ESQUEMA_RESPALDO = 1;
const APP_RESPALDO = 'vehicle-maintenance';
const LISTAS_RESPALDO = ['vehicles', 'services', 'parts', 'fuelLogs'];

function crearRespaldo(preferences, data) {
  return {
    schemaVersion: ESQUEMA_RESPALDO,
    app: APP_RESPALDO,
    exportedAt: aIsoLocal(),
    preferences: preferences || {},
    data: {
      vehicles: data.vehicles || [],
      services: data.services || [],
      parts: data.parts || [],
      fuelLogs: data.fuelLogs || []
    }
  };
}

function validarRespaldo(objeto) {
  const errores = [];

  if (!objeto || typeof objeto !== 'object' || Array.isArray(objeto)) {
    return { valido: false, errores: ['El archivo no contiene un objeto JSON válido.'], resumen: null };
  }

  if (Number(objeto.schemaVersion) !== ESQUEMA_RESPALDO) {
    errores.push(`Versión de esquema no soportada: ${objeto.schemaVersion}.`);
  }
  if (objeto.app !== APP_RESPALDO) {
    errores.push('El archivo no fue exportado por esta aplicación.');
  }

  const data = objeto.data;
  if (!data || typeof data !== 'object') {
    errores.push('Falta la sección "data".');
  }

  if (data) {
    LISTAS_RESPALDO.forEach((clave) => {
      if (!Array.isArray(data[clave])) errores.push(`Falta la lista "${clave}".`);
    });
  }

  if (errores.length) return { valido: false, errores, resumen: null };

  const ids = {};

  LISTAS_RESPALDO.forEach((clave) => {
    const vistos = new Set();
    data[clave].forEach((item, indice) => {
      const id = Number(item && item.id);
      if (!Number.isInteger(id) || id <= 0) {
        errores.push(`${clave}[${indice}]: id inválido.`);
        return;
      }
      if (vistos.has(id)) {
        errores.push(`${clave}[${indice}]: id duplicado (${id}).`);
        return;
      }
      vistos.add(id);
    });
    ids[clave] = vistos;
  });

  const referenciasSimples = [
    ['services', 'vehicleId', 'vehicles'],
    ['fuelLogs', 'vehicleId', 'vehicles'],
    ['parts', 'vehicleId', 'vehicles']
  ];

  referenciasSimples.forEach(([lista, campo, destino]) => {
    data[lista].forEach((item, indice) => {
      const valor = item[campo];
      if (valor === null || valor === undefined) return;
      if (!ids[destino].has(Number(valor))) {
        errores.push(`${lista}[${indice}]: ${campo} inexistente (${valor}).`);
      }
    });
  });

  const repuestosUsados = new Set();
  data.services.forEach((servicio, indice) => {
    (servicio.partIds || []).forEach((partId) => {
      const numero = Number(partId);
      if (!ids.parts.has(numero)) {
        errores.push(`services[${indice}]: partId inexistente (${partId}).`);
        return;
      }
      if (repuestosUsados.has(numero)) {
        errores.push(`services[${indice}]: el repuesto ${partId} está asociado a más de un servicio.`);
        return;
      }
      repuestosUsados.add(numero);
    });
  });

  if (errores.length) return { valido: false, errores, resumen: null };

  return {
    valido: true,
    errores: [],
    resumen: {
      vehicles: data.vehicles.length,
      services: data.services.length,
      parts: data.parts.length,
      fuelLogs: data.fuelLogs.length,
      preferences: Object.keys(objeto.preferences || {}).length
    }
  };
}
