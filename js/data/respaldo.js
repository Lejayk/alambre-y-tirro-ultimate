// Acceso al respaldo: exportar, importar en transaccion, borrar y estimar cuota.
const RespaldoRepo = {
  async exportar() {
    const [vehicles, services, parts, fuelLogs] = await Promise.all([
      AppDatabase.getAll('vehicles'),
      AppDatabase.getAll('services'),
      AppDatabase.getAll('parts'),
      AppDatabase.getAll('fuelLogs')
    ]);

    return crearRespaldo(PreferencesStore.getAll(), { vehicles, services, parts, fuelLogs });
  },

  descargar(respaldo, nombre = 'respaldo.json') {
    const contenido = JSON.stringify(respaldo, null, 2);
    const blob = new Blob([contenido], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  // Reemplaza todas las entidades en una sola transaccion.
  async importar(respaldo, aplicarPreferencias) {
    const database = await AppDatabase.open();

    return new Promise((resolve, reject) => {
      const tx = database.transaction(LISTAS_RESPALDO, 'readwrite');

      LISTAS_RESPALDO.forEach((clave) => {
        const store = tx.objectStore(clave);
        store.clear();
        (respaldo.data[clave] || []).forEach((item) => store.put(item));
      });

      tx.oncomplete = () => {
        if (aplicarPreferencias && respaldo.preferences) {
          PreferencesStore.setMany(respaldo.preferences);
        }
        resolve(true);
      };
      tx.onerror = () => reject(new Error(AppDatabase.formatDbError(tx.error)));
      tx.onabort = () => reject(new Error(AppDatabase.formatDbError(tx.error)));
    });
  },

  async borrarTodo() {
    const database = await AppDatabase.open();

    return new Promise((resolve, reject) => {
      const tx = database.transaction(LISTAS_RESPALDO, 'readwrite');
      LISTAS_RESPALDO.forEach((clave) => tx.objectStore(clave).clear());
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(new Error(AppDatabase.formatDbError(tx.error)));
      tx.onabort = () => reject(new Error(AppDatabase.formatDbError(tx.error)));
    });
  },

  async estimacion() {
    if (!navigator.storage || !navigator.storage.estimate) {
      return { disponible: false, uso: 0, cuota: 0, persistida: false };
    }

    const estimado = await navigator.storage.estimate();
    const persistida = navigator.storage.persisted
      ? await navigator.storage.persisted()
      : false;

    return {
      disponible: true,
      uso: Number(estimado.usage || 0),
      cuota: Number(estimado.quota || 0),
      persistida
    };
  },

  async solicitarPersistencia() {
    if (!navigator.storage || !navigator.storage.persist) return false;
    return navigator.storage.persist();
  }
};
