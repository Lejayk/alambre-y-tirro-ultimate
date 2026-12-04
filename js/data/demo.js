// Datos de demostracion para probar todas las vistas. Reemplazan los actuales.
const DemoRepo = {
  async cargar() {
    await this.limpiar();

    const v1 = await VehiculosRepo.crear({
      alias: 'El Corolla', brand: 'Toyota', model: 'Corolla', year: 2020,
      plate: 'ABC123', type: 'sedan', fuelType: 'gasoline', odometer: 42000,
      image: 'sedan.webp', notes: 'Auto familiar', active: true
    });
    const v2 = await VehiculosRepo.crear({
      alias: 'La camioneta', brand: 'Ford', model: 'Ranger', year: 2022,
      plate: 'XYZ789', type: 'pickup', fuelType: 'diesel', odometer: 50000,
      image: 'pickup.webp', notes: 'Trabajo y carga', active: true
    });
    const v3 = await VehiculosRepo.crear({
      alias: 'La moto', brand: 'Honda', model: 'CB 190', year: 2021,
      plate: 'MOTO01', type: 'motorcycle', fuelType: 'gasoline', odometer: 12000,
      image: 'motorcycle.webp', notes: 'Archivada para probar el filtro', active: false
    });

    const p1 = await RepuestosRepo.crear({
      vehicleId: v1.id, date: this.fecha(70), name: 'Filtro de aceite',
      category: 'part', brand: 'Bosch', partNumber: 'F-1', quantity: 1,
      unitCost: 8, totalCost: 8, supplier: 'AutoParts', notes: ''
    });
    const p2 = await RepuestosRepo.crear({
      vehicleId: v1.id, date: this.fecha(30), name: 'Filtro de aire',
      category: 'part', brand: 'Bosch', partNumber: 'F-2', quantity: 1,
      unitCost: 12, totalCost: 12, supplier: 'AutoParts', notes: ''
    });
    const p3 = await RepuestosRepo.crear({
      vehicleId: v2.id, date: this.fecha(1), name: 'Aceite 5W-30',
      category: 'consumable', brand: 'Mobil', partNumber: 'A-5W30', quantity: 4,
      unitCost: 5, totalCost: 20, supplier: 'Lubricantes', notes: ''
    });
    await RepuestosRepo.crear({
      vehicleId: null, date: this.fecha(5), name: 'Batería 12V',
      category: 'part', brand: 'Willard', partNumber: 'B-12', quantity: 1,
      unitCost: 80, totalCost: 80, supplier: 'Baterías del Sur', notes: 'Pendiente de instalar'
    });
    const p5 = await RepuestosRepo.crear({
      vehicleId: v3.id, date: this.fecha(65), name: 'Kit de arrastre',
      category: 'part', brand: 'DID', partNumber: 'K-428', quantity: 1,
      unitCost: 45, totalCost: 45, supplier: 'Motoshop', notes: ''
    });

    await ServiciosRepo.crear({
      vehicleId: v1.id, type: 'maintenance', category: 'Motor', date: this.fecha(70),
      odometer: 42000, shop: 'Taller Central', description: 'Cambio de aceite',
      tasks: [{ name: 'Aceite', cost: 25, notes: 'Sintético' }],
      partIds: [p1.id], laborCost: 10, status: 'completed',
      completedAt: this.fecha(70), notes: ''
    });
    await ServiciosRepo.crear({
      vehicleId: v1.id, type: 'repair', category: 'Frenos', date: this.fecha(45),
      odometer: 43000, shop: 'Frenos del Este', description: 'Cambio de pastillas',
      tasks: [{ name: 'Pastillas', cost: 40, notes: 'Delanteras' }],
      partIds: [], laborCost: 15, status: 'completed',
      completedAt: this.fecha(45), notes: ''
    });
    await ServiciosRepo.crear({
      vehicleId: v1.id, type: 'maintenance', category: 'General', date: this.fecha(30),
      odometer: 44000, shop: 'Taller Central', description: 'Mantenimiento de 40.000 km',
      tasks: [{ name: 'Cambio de aceite', cost: 30, notes: '' }],
      partIds: [p2.id], laborCost: 0, status: 'completed',
      completedAt: this.fecha(30), notes: ''
    });
    await ServiciosRepo.crear({
      vehicleId: v1.id, type: 'repair', category: 'Suspensión', date: this.fecha(1),
      odometer: 45500, shop: 'Taller Central', description: 'Amortiguadores delanteros',
      tasks: [{ name: 'Amortiguadores', cost: 120, notes: 'Pendiente de repuesto' }],
      partIds: [], laborCost: 0, status: 'pending', completedAt: null, notes: ''
    });

    await ServiciosRepo.crear({
      vehicleId: v2.id, type: 'repair', category: 'Motor', date: this.fecha(55),
      odometer: 50000, shop: 'Diésel Caracas', description: 'Limpieza de inyectores',
      tasks: [{ name: 'Inyectores', cost: 90, notes: '' }],
      partIds: [], laborCost: 20, status: 'completed',
      completedAt: this.fecha(55), notes: ''
    });
    await ServiciosRepo.crear({
      vehicleId: v2.id, type: 'maintenance', category: 'Fluidos', date: this.fecha(1),
      odometer: 51700, shop: 'Diésel Caracas', description: 'Cambio de aceite de motor',
      tasks: [{ name: 'Aceite', cost: 35, notes: '' }],
      partIds: [p3.id], laborCost: 0, status: 'completed',
      completedAt: this.fecha(1), notes: ''
    });

    await ServiciosRepo.crear({
      vehicleId: v3.id, type: 'maintenance', category: 'General', date: this.fecha(65),
      odometer: 12000, shop: 'Motoshop', description: 'Service de la moto',
      tasks: [{ name: 'Aceite moto', cost: 15, notes: '' }],
      partIds: [p5.id], laborCost: 0, status: 'completed',
      completedAt: this.fecha(65), notes: ''
    });

    const cargas = [
      { vehicleId: v1.id, dias: 69, odometer: 42100, liters: 40, totalCost: 20, fullTank: true },
      { vehicleId: v1.id, dias: 40, odometer: 43500, liters: 10, totalCost: 5, fullTank: false },
      { vehicleId: v1.id, dias: 25, odometer: 44100, liters: 35, totalCost: 17.5, fullTank: true },
      { vehicleId: v1.id, dias: 2, odometer: 45100, liters: 30, totalCost: 15, fullTank: true },
      { vehicleId: v2.id, dias: 50, odometer: 50500, liters: 60, totalCost: 30, fullTank: true },
      { vehicleId: v2.id, dias: 15, odometer: 51100, liters: 20, totalCost: 10, fullTank: true },
      { vehicleId: v2.id, dias: 0, odometer: 52000, liters: 55, totalCost: 27.5, fullTank: true },
      { vehicleId: v3.id, dias: 64, odometer: 12100, liters: 10, totalCost: 5, fullTank: true },
      { vehicleId: v3.id, dias: 20, odometer: 12300, liters: 9, totalCost: 4.5, fullTank: true }
    ];

    for (const carga of cargas) {
      await CombustibleRepo.crear({
        vehicleId: carga.vehicleId,
        date: this.fecha(carga.dias),
        odometer: carga.odometer,
        liters: carga.liters,
        pricePerLiter: 0.5,
        totalCost: carga.totalCost,
        station: carga.vehicleId === v2.id ? 'PDV Diésel' : 'PDV Centro',
        fullTank: carga.fullTank,
        notes: ''
      });
    }

    return { vehiculos: 3, servicios: 7, repuestos: 5, cargas: 9 };
  },

  async limpiar() {
    const database = await AppDatabase.open();
    const claves = ['vehicles', 'services', 'parts', 'fuelLogs', 'vehiclePhotos'];

    return new Promise((resolve, reject) => {
      const tx = database.transaction(claves, 'readwrite');
      claves.forEach((clave) => tx.objectStore(clave).clear());
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(new Error(AppDatabase.formatDbError(tx.error)));
      tx.onabort = () => reject(new Error(AppDatabase.formatDbError(tx.error)));
    });
  },

  fecha(diasAtras, hora = 10) {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() - diasAtras);
    fecha.setHours(hora, 0, 0, 0);
    return aIsoLocal(fecha);
  }
};
