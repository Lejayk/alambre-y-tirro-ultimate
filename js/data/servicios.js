// Acceso a servicios en IndexedDB. Mantiene el odometro del vehiculo al dia.
const ServiciosRepo = {
  async listar() {
    const servicios = await AppDatabase.getAll('services');
    return servicios.sort((a, b) => {
      const porFecha = String(b.date || '').localeCompare(String(a.date || ''));
      if (porFecha !== 0) return porFecha;
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
  },

  async obtener(id) {
    return AppDatabase.getById('services', Number(id));
  },

  // Alta del servicio y actualizacion del odometro en una sola transaccion.
  async crear(datos) {
    const database = await AppDatabase.open();
    const ahora = aIsoLocal();
    const payload = { ...datos, createdAt: ahora, updatedAt: ahora };

    return new Promise((resolve, reject) => {
      const tx = database.transaction(['services', 'vehicles'], 'readwrite');
      const servicios = tx.objectStore('services');
      const vehiculos = tx.objectStore('vehicles');
      let nuevoId = null;

      const peticion = servicios.add(payload);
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
    if (!actual) throw new Error('El servicio ya no existe.');

    const database = await AppDatabase.open();
    const ahora = aIsoLocal();
    const payload = { ...actual, ...datos, id: Number(id), updatedAt: ahora };

    return new Promise((resolve, reject) => {
      const tx = database.transaction(['services', 'vehicles'], 'readwrite');
      const servicios = tx.objectStore('services');
      const vehiculos = tx.objectStore('vehicles');

      servicios.put(payload);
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

  async cambiarEstado(id, estado) {
    const actual = await this.obtener(id);
    if (!actual) throw new Error('El servicio ya no existe.');

    const completado = estado === 'completed';
    return AppDatabase.update('services', {
      ...actual,
      status: completado ? 'completed' : 'pending',
      completedAt: completado ? aIsoLocal() : null
    });
  },

  async eliminar(id) {
    return AppDatabase.remove('services', Number(id));
  },

  async impactoEliminar(id) {
    const servicio = await this.obtener(id);
    if (!servicio) return null;

    const repuestos = await AppDatabase.getAll('parts');
    const ids = (servicio.partIds || []).map(Number);
    const asociados = repuestos.filter((repuesto) => ids.includes(Number(repuesto.id)));

    return {
      servicio,
      repuestos: asociados.length,
      montoRepuestos: asociados.reduce((suma, repuesto) => suma + Number(repuesto.totalCost || 0), 0)
    };
  },

  // Asocia un repuesto existente. Un repuesto pertenece como maximo a un servicio.
  async asociarRepuesto(servicioId, repuestoId) {
    const database = await AppDatabase.open();

    return new Promise((resolve, reject) => {
      const tx = database.transaction(['services', 'parts'], 'readwrite');
      const servicios = tx.objectStore('services');
      const repuestos = tx.objectStore('parts');
      let mensajeError = '';

      const pedidoServicio = servicios.get(Number(servicioId));
      pedidoServicio.onsuccess = () => {
        const servicio = pedidoServicio.result;
        if (!servicio) {
          mensajeError = 'El servicio no existe.';
          tx.abort();
          return;
        }

        const pedidoRepuesto = repuestos.get(Number(repuestoId));
        pedidoRepuesto.onsuccess = () => {
          const repuesto = pedidoRepuesto.result;
          if (!repuesto) {
            mensajeError = 'El repuesto no existe.';
            tx.abort();
            return;
          }
          if ((servicio.partIds || []).map(Number).includes(Number(repuesto.id))) {
            mensajeError = 'El repuesto ya está asociado a este servicio.';
            tx.abort();
            return;
          }
          if (repuesto.vehicleId && Number(repuesto.vehicleId) !== Number(servicio.vehicleId)) {
            mensajeError = 'Ese repuesto pertenece a otro vehículo.';
            tx.abort();
            return;
          }

          const pedidoTodos = servicios.getAll();
          pedidoTodos.onsuccess = () => {
            const enOtro = pedidoTodos.result.find(
              (item) => Number(item.id) !== Number(servicio.id) &&
                (item.partIds || []).map(Number).includes(Number(repuesto.id))
            );
            if (enOtro) {
              mensajeError = 'El repuesto ya está asociado a otro servicio. Desasocialo primero.';
              tx.abort();
              return;
            }

            const ahora = aIsoLocal();
            servicios.put({
              ...servicio,
              partIds: [...(servicio.partIds || []).map(Number), Number(repuesto.id)],
              updatedAt: ahora
            });
            repuestos.put({
              ...repuesto,
              vehicleId: repuesto.vehicleId || servicio.vehicleId,
              updatedAt: ahora
            });
          };
        };
      };

      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(new Error(mensajeError || AppDatabase.formatDbError(tx.error)));
      tx.onabort = () => reject(new Error(mensajeError || AppDatabase.formatDbError(tx.error)));
    });
  },

  // Crea el repuesto y lo asocia al servicio en una sola transaccion.
  async crearRepuestoYAsociar(servicioId, datos) {
    const database = await AppDatabase.open();

    return new Promise((resolve, reject) => {
      const tx = database.transaction(['services', 'parts'], 'readwrite');
      const servicios = tx.objectStore('services');
      const repuestos = tx.objectStore('parts');
      let mensajeError = '';

      const pedidoServicio = servicios.get(Number(servicioId));
      pedidoServicio.onsuccess = () => {
        const servicio = pedidoServicio.result;
        if (!servicio) {
          mensajeError = 'El servicio no existe.';
          tx.abort();
          return;
        }

        const ahora = aIsoLocal();
        const payload = {
          ...datos,
          vehicleId: datos.vehicleId || servicio.vehicleId,
          createdAt: ahora,
          updatedAt: ahora
        };

        const pedidoAlta = repuestos.add(payload);
        pedidoAlta.onsuccess = () => {
          servicios.put({
            ...servicio,
            partIds: [...(servicio.partIds || []).map(Number), pedidoAlta.result],
            updatedAt: ahora
          });
        };
      };

      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(new Error(mensajeError || AppDatabase.formatDbError(tx.error)));
      tx.onabort = () => reject(new Error(mensajeError || AppDatabase.formatDbError(tx.error)));
    });
  },

  async desasociarRepuesto(servicioId, repuestoId) {
    const servicio = await this.obtener(servicioId);
    if (!servicio) throw new Error('El servicio ya no existe.');

    const ids = (servicio.partIds || []).map(Number).filter((id) => id !== Number(repuestoId));
    return AppDatabase.update('services', { ...servicio, partIds: ids });
  }
};
