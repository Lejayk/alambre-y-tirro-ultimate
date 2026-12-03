// operaciones de respaldo y limpieza total sobre indexeddb
const RespaldoRepo = {
  // genera el objeto json completo con datos y preferencias
  async exportar(preferenciasActuales = {}) {
    const [vehicles, services, parts, fuelLogs] = await Promise.all([
      AppDatabase.getAll('vehicles'),
      AppDatabase.getAll('services'),
      AppDatabase.getAll('parts'),
      AppDatabase.getAll('fuelLogs')
    ]);

    return {
      schemaVersion: RESPALDO_SCHEMA_VERSION,
      app: RESPALDO_APP_ID,
      exportedAt: new Date().toISOString().slice(0, 19),
      preferences: preferenciasActuales,
      data: { vehicles, services, parts, fuelLogs }
    };
  },

  // reemplaza todas las colecciones en una unica transaccion atomica
  async importar(respaldo) {
    const database = await AppDatabase.open();
    const { vehicles, services, parts, fuelLogs } = respaldo.data;

    const ordenarPorId = (lista) => [...lista].sort((a, b) => Number(a.id) - Number(b.id));

    return new Promise((resolve, reject) => {
      const tx = database.transaction(['vehicles', 'services', 'parts', 'fuelLogs'], 'readwrite');

      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(new Error(AppDatabase.formatDbError(tx.error)));
      tx.onabort = () => reject(new Error(AppDatabase.formatDbError(tx.error)));

      const vStore = tx.objectStore('vehicles');
      const sStore = tx.objectStore('services');
      const pStore = tx.objectStore('parts');
      const fStore = tx.objectStore('fuelLogs');

      vStore.clear();
      sStore.clear();
      pStore.clear();
      fStore.clear();

      ordenarPorId(vehicles).forEach((item) => vStore.put({ ...item, id: Number(item.id) }));
      ordenarPorId(parts).forEach((item) => pStore.put({ ...item, id: Number(item.id) }));
      ordenarPorId(services).forEach((item) => sStore.put({ ...item, id: Number(item.id) }));
      ordenarPorId(fuelLogs).forEach((item) => fStore.put({ ...item, id: Number(item.id) }));
    });
  },

  // vacia todos los stores de indexeddb en una sola transaccion
  async borrarTodo() {
    const database = await AppDatabase.open();

    return new Promise((resolve, reject) => {
      const tx = database.transaction(['vehicles', 'services', 'parts', 'fuelLogs'], 'readwrite');

      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(new Error(AppDatabase.formatDbError(tx.error)));
      tx.onabort = () => reject(new Error(AppDatabase.formatDbError(tx.error)));

      tx.objectStore('vehicles').clear();
      tx.objectStore('services').clear();
      tx.objectStore('parts').clear();
      tx.objectStore('fuelLogs').clear();
    });
  }
};