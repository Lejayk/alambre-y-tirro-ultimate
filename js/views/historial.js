// Vista #history: linea de tiempo unificada
class HistorialView {
  constructor(contenedor, preferencias = {}) {
    this.contenedor = contenedor;
    this.preferencias = preferencias;
    this.elemento = null;
    this.estadoActual = null;
    this.vehiculos = [];
    this.registros = [];
    this.pagina = 1;
    this.porPagina = 25;
    this.filtros = {
      vehiculoId: 'all',
      tipo: 'all',
      desde: '',
      hasta: '',
      texto: ''
    };
  }

  async mount() {
    limpiarNodo(this.contenedor);

    this.elemento = crearNodo('section', { clases: 'view' }, [
      crearNodo('header', { clases: 'view-header' }, [
        crearNodo('div', {}, [
          crearNodo('h1', { clases: 'view-title', texto: 'Historial' }),
          crearNodo('p', { clases: 'view-subtitle', texto: 'Servicios y combustible en una línea de tiempo.' })
        ])
      ]),
      crearNodo('div', { clases: 'view-content' })
    ]);

    this.contenedor.appendChild(this.elemento);
    await this.cargarDatos();
    return this;
  }

  // carga vehiculos, servicios, repuestos y cargas en paralelo
  async cargarDatos() {
    const zonaContenido = this.elemento.querySelector('.view-content');
    limpiarNodo(zonaContenido);
    this.estadoActual = new LoadingState({ mensaje: 'Cargando historial...' }).mount(zonaContenido);

    try {
      const [vehiculos, servicios, cargas, repuestos] = await Promise.all([
        VehiculosRepo.listar(),
        ServiciosRepo.listar(),
        CombustibleRepo.listar(),
        AppDatabase.getAll('parts')
      ]);

      this.vehiculos = vehiculos;
      this.registros = this.unificarRegistros(vehiculos, servicios, cargas, repuestos);
      this.render();
    } catch (error) {
      limpiarNodo(zonaContenido);
      this.estadoActual = new ErrorState({
        titulo: 'Error al cargar el historial',
        mensaje: error.message || 'No se pudieron obtener los registros.',
        alReintentar: () => this.cargarDatos()
      }).mount(zonaContenido);
    }
  }

  // combina servicios y cargas en una sola lista ordenada
  unificarRegistros(vehiculos, servicios, cargas, repuestos) {
    const mapaVehiculos = new Map(vehiculos.map((v) => [Number(v.id), v]));
    const mapaRepuestos = new Map(repuestos.map((r) => [Number(r.id), r]));

    const itemsServicios = servicios.map((s) => {
      const vehiculo = mapaVehiculos.get(Number(s.vehicleId));
      const listaRepuestos = (s.partIds || [])
        .map((id) => mapaRepuestos.get(Number(id)))
        .filter(Boolean);
      const pendiente = s.status === 'pending';
      const costoReal = Number(s.totalCost || 0);

      return {
        kind: 'service',
        id: s.id,
        vehicleId: Number(s.vehicleId),
        vehiculoNombre: vehiculo ? `${vehiculo.alias} (${vehiculo.brand} ${vehiculo.model})` : 'Vehículo eliminado',
        date: s.date || '',
        createdAt: s.createdAt || '',
        odometer: s.odometer,
        pending: pendiente,
        costoVisual: pendiente ? 0 : costoReal,
        costoOriginal: costoReal,
        titulo: s.description || (s.type === 'repair' ? 'Reparación general' : 'Mantenimiento general'),
        subtipo: s.type === 'repair' ? 'Reparación' : 'Mantenimiento',
        categoria: s.category || 'General',
        lugar: s.workshop || '',
        notas: s.notes || '',
        repuestos: listaRepuestos
      };
    });

    const itemsCargas = cargas.map((c) => {
      const vehiculo = mapaVehiculos.get(Number(c.vehicleId));
      return {
        kind: 'fuel',
        id: c.id,
        vehicleId: Number(c.vehicleId),
        vehiculoNombre: vehiculo ? `${vehiculo.alias} (${vehiculo.brand} ${vehiculo.model})` : 'Vehículo eliminado',
        date: c.date || '',
        createdAt: c.createdAt || '',
        odometer: c.odometer,
        pending: false,
        costoVisual: Number(c.totalCost || 0),
        costoOriginal: Number(c.totalCost || 0),
        titulo: `Carga de ${formatearNumero(c.liters, 2)} L${c.fullTank ? ' (Tanque lleno)' : ' (Parcial)'}`,
        subtipo: 'Combustible',
        categoria: 'Combustible',
        lugar: c.station || '',
        notas: c.notes || '',
        repuestos: []
      };
    });

    return [...itemsServicios, ...itemsCargas].sort((a, b) => {
      const porFecha = String(b.date).localeCompare(String(a.date));
      return porFecha !== 0 ? porFecha : String(b.createdAt).localeCompare(String(a.createdAt));
    });
  }

  render() {
    const zonaContenido = this.elemento.querySelector('.view-content');
    limpiarNodo(zonaContenido);
    zonaContenido.appendChild(crearNodo('p', { texto: `Registros cargados: ${this.registros.length}` }));
  }

  destroy() {
    if (this.estadoActual && this.estadoActual.destroy) this.estadoActual.destroy();
    if (this.elemento) this.elemento.remove();
    this.estadoActual = null;
    this.elemento = null;
  }
}
