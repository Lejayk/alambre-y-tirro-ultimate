// Acceso a cargas de combustible. Mantiene el odometro del vehiculo al dia.
const CombustibleRepo = {
  async listar() {
    const cargas = await AppDatabase.getAll('fuelLogs');
    return cargas.sort((a, b) => {
      const porFecha = String(b.date || '').localeCompare(String(a.date || ''));
      return porFecha !== 0 ? porFecha : String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
  },

  async obtener(id) {
    return AppDatabase.getById('fuelLogs', Number(id));
  },

  async crear(datos) {
    const database = await AppDatabase.open();
    const ahora = aIsoLocal();
    const payload = { ...datos, createdAt: ahora, updatedAt: ahora };

    return new Promise((resolve, reject) => {
      const tx = database.transaction(['fuelLogs', 'vehicles'], 'readwrite');
      const cargas = tx.objectStore('fuelLogs');
      const vehiculos = tx.objectStore('vehicles');
      let nuevoId = null;

      const peticion = cargas.add(payload);
      peticion.onsuccess = () => {
        nuevoId = peticion.result;
        const pedidoVehiculo = vehiculos.get(payload.vehicleId);
        pedidoVehiculo.onsuccess = () => {
          const vehiculo = pedidoVehiculo.result;
          if (vehiculo && Number(payload.odometer) > Number(vehiculo.odometer || 0)) {
            vehiculos.put({ ...vehiculo, odometer: Number(payload.odometer), updatedAt: ahora });
          }
        };
      };

      tx.oncomplete = () => resolve({ ...payload, id: nuevoId });
      tx.onerror = () => reject(new Error(AppDatabase.formatDbError(tx.error)));
      tx.onabort = () => reject(new Error(AppDatabase.formatDbError(tx.error)));
    });
  },

  async actualizar(id, datos) {
    const actual = await this.obtener(id);
    if (!actual) throw new Error('La carga ya no existe.');

    const database = await AppDatabase.open();
    const ahora = aIsoLocal();
    const payload = { ...actual, ...datos, id: Number(id), updatedAt: ahora };

    return new Promise((resolve, reject) => {
      const tx = database.transaction(['fuelLogs', 'vehicles'], 'readwrite');
      const cargas = tx.objectStore('fuelLogs');
      const vehiculos = tx.objectStore('vehicles');

      cargas.put(payload);
      const pedidoVehiculo = vehiculos.get(payload.vehicleId);
      pedidoVehiculo.onsuccess = () => {
        const vehiculo = pedidoVehiculo.result;
        if (vehiculo && Number(payload.odometer) > Number(vehiculo.odometer || 0)) {
          vehiculos.put({ ...vehiculo, odometer: Number(payload.odometer), updatedAt: ahora });
        }
      };

      tx.oncomplete = () => resolve(payload);
      tx.onerror = () => reject(new Error(AppDatabase.formatDbError(tx.error)));
      tx.onabort = () => reject(new Error(AppDatabase.formatDbError(tx.error)));
    });
  },

  async eliminar(id) {
    return AppDatabase.remove('fuelLogs', Number(id));
  }
};
