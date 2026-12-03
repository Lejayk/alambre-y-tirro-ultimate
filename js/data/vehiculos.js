// Acceso a los vehiculos en IndexedDB. No conoce el DOM ni las vistas.
const VehiculosRepo = {
  async listar() {
    const vehiculos = await AppDatabase.getAll('vehicles');
    return vehiculos.sort((a, b) => {
      const porFecha = String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      return porFecha !== 0 ? porFecha : String(a.alias).localeCompare(String(b.alias));
    });
  },

  async obtener(id) {
    return AppDatabase.getById('vehicles', Number(id));
  },

  async crear(datos) {
    return AppDatabase.add('vehicles', datos);
  },

  async actualizar(id, datos) {
    const actual = await this.obtener(id);
    if (!actual) throw new Error('El vehículo ya no existe.');
    return AppDatabase.update('vehicles', { ...actual, ...datos, id: Number(id) });
  },

  async cambiarEstado(id, activo) {
    const actual = await this.obtener(id);
    if (!actual) throw new Error('El vehículo ya no existe.');
    return AppDatabase.update('vehicles', { ...actual, active: Boolean(activo) });
  },

  // Historial resumido del vehiculo para la ficha.
  async historial(id) {
    const numeroId = Number(id);
    const [servicios, repuestos, cargas] = await Promise.all([
      AppDatabase.getAll('services'),
      AppDatabase.getAll('parts'),
      AppDatabase.getAll('fuelLogs')
    ]);

    return {
      servicios: servicios.filter((servicio) => servicio.vehicleId === numeroId),
      repuestos: repuestos.filter((repuesto) => repuesto.vehicleId === numeroId),
      cargas: cargas.filter((carga) => carga.vehicleId === numeroId)
    };
  },

  // Cuenta exacta de lo que se pierde al eliminar, para el ConfirmDialog.
  async impactoEliminar(id) {
    const [vehiculos, servicios, repuestos, cargas] = await Promise.all([
      AppDatabase.getAll('vehicles'),
      AppDatabase.getAll('services'),
      AppDatabase.getAll('parts'),
      AppDatabase.getAll('fuelLogs')
    ]);
    const numeroId = Number(id);
    return {
      vehiculo: vehiculos.find((vehiculo) => vehiculo.id === numeroId) || null,
      servicios: servicios.filter((servicio) => servicio.vehicleId === numeroId).length,
      repuestos: repuestos.filter((repuesto) => repuesto.vehicleId === numeroId).length,
      cargas: cargas.filter((carga) => carga.vehicleId === numeroId).length
    };
  },

  // Borra el vehiculo y todo su historial en una sola transaccion.
  async eliminar(id) {
    const database = await AppDatabase.open();
    const numeroId = Number(id);

    return new Promise((resolve, reject) => {
      const tx = database.transaction(['vehicles', 'services', 'parts', 'fuelLogs', 'vehiclePhotos'], 'readwrite');

      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(new Error(AppDatabase.formatDbError(tx.error)));
      tx.onabort = () => reject(new Error(AppDatabase.formatDbError(tx.error)));

      ['services', 'parts', 'fuelLogs'].forEach((nombreStore) => {
        const indice = tx.objectStore(nombreStore).index('vehicleId');
        const peticion = indice.openCursor(IDBKeyRange.only(numeroId));
        peticion.onsuccess = () => {
          const cursor = peticion.result;
          if (cursor) {
            cursor.delete();
            cursor.continue();
          }
        };
      });

      tx.objectStore('vehicles').delete(numeroId);
      tx.objectStore('vehiclePhotos').delete(numeroId);
    });
  }
};
