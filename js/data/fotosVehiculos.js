// Fotos de vehiculo en IndexedDB. Se guarda el Blob ya normalizado.
const FotosVehiculosRepo = {
  async obtener(vehicleId) {
    return AppDatabase.getById('vehiclePhotos', Number(vehicleId));
  },

  async listarTodas() {
    const fotos = await AppDatabase.getAll('vehiclePhotos');
    return new Map(fotos.map((foto) => [Number(foto.vehicleId), foto]));
  },

  async guardar(vehicleId, normalizada) {
    const registro = {
      vehicleId: Number(vehicleId),
      blob: normalizada.blob,
      width: normalizada.width,
      height: normalizada.height,
      type: normalizada.type,
      updatedAt: aIsoLocal()
    };

    const database = await AppDatabase.open();
    return new Promise((resolve, reject) => {
      const tx = database.transaction('vehiclePhotos', 'readwrite');
      tx.objectStore('vehiclePhotos').put(registro);
      tx.oncomplete = () => resolve(registro);
      tx.onerror = () => reject(new Error(AppDatabase.formatDbError(tx.error)));
      tx.onabort = () => reject(new Error(AppDatabase.formatDbError(tx.error)));
    });
  },

  async eliminar(vehicleId) {
    const database = await AppDatabase.open();
    return new Promise((resolve, reject) => {
      const tx = database.transaction('vehiclePhotos', 'readwrite');
      tx.objectStore('vehiclePhotos').delete(Number(vehicleId));
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(new Error(AppDatabase.formatDbError(tx.error)));
      tx.onabort = () => reject(new Error(AppDatabase.formatDbError(tx.error)));
    });
  }
};
