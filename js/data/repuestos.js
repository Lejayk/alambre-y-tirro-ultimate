// Acceso a repuestos. Al eliminar uno, se quita su ID de los servicios.
const RepuestosRepo = {
  async listar() {
    const repuestos = await AppDatabase.getAll('parts');
    return repuestos.sort((a, b) => {
      const porFecha = String(b.date || '').localeCompare(String(a.date || ''));
      return porFecha !== 0 ? porFecha : String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
  },

  async obtener(id) {
    return AppDatabase.getById('parts', Number(id));
  },

  async listarPorIds(ids = []) {
    const numeros = ids.map(Number);
    const repuestos = await AppDatabase.getAll('parts');
    return repuestos.filter((repuesto) => numeros.includes(Number(repuesto.id)));
  },

  async crear(datos) {
    return AppDatabase.add('parts', datos);
  },

  async actualizar(id, datos) {
    const actual = await this.obtener(id);
    if (!actual) throw new Error('El repuesto ya no existe.');
    return AppDatabase.update('parts', { ...actual, ...datos, id: Number(id) });
  },

  // Borra el repuesto y limpia su referencia en todos los servicios.
  async eliminar(id) {
    const database = await AppDatabase.open();
    const numeroId = Number(id);

    return new Promise((resolve, reject) => {
      const tx = database.transaction(['parts', 'services'], 'readwrite');
      const repuestos = tx.objectStore('parts');
      const servicios = tx.objectStore('services');
      const ahora = aIsoLocal();

      repuestos.delete(numeroId);

      const pedidoServicios = servicios.getAll();
      pedidoServicios.onsuccess = () => {
        pedidoServicios.result.forEach((servicio) => {
          const ids = (servicio.partIds || []).map(Number);
          if (!ids.includes(numeroId)) return;
          servicios.put({
            ...servicio,
            partIds: ids.filter((item) => item !== numeroId),
            updatedAt: ahora
          });
        });
      };

      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(new Error(AppDatabase.formatDbError(tx.error)));
      tx.onabort = () => reject(new Error(AppDatabase.formatDbError(tx.error)));
    });
  }
};
