PreferencesStore.applyTheme(PreferencesStore.get('theme'));
const appContainer = document.getElementById('app');

const sidebar = new Sidebar({
  items: [
    { label: 'Resumen', path: 'dashboard', icono: ICONOS_NAV.resumen },
    { label: 'Vehículos', path: 'vehicles', icono: ICONOS_NAV.vehiculos },
    { label: 'Servicios', path: 'services', icono: ICONOS_NAV.servicios },
    { label: 'Repuestos', path: 'parts', icono: ICONOS_NAV.repuestos },
    { label: 'Combustible', path: 'fuel', icono: ICONOS_NAV.combustible },
    { label: 'Historial', path: 'history', icono: ICONOS_NAV.historial }
  ],
  footerItems: [
    { label: 'Instalar app', path: 'instalar', icono: ICONOS_NAV.descargar },
    { label: 'Ajustes', path: 'settings', icono: ICONOS_NAV.ajustes }
  ],
  colapsado: Boolean(PreferencesStore.get('sidebarCollapsed')),
  alCambiarColapso: (valor) => PreferencesStore.set('sidebarCollapsed', valor)
}).mount(document.getElementById('sidebar'));

// Las vistas reciben las preferencias ya resueltas: no leen LocalStorage.
function preferenciasDeVista() {
  return {
    unidad: PreferencesStore.get('distanceUnit'),
    moneda: PreferencesStore.get('currency'),
    formatoFecha: PreferencesStore.get('dateFormat'),
    dashboardPeriod: PreferencesStore.get('dashboardPeriod'),
    dashboardVehicleId: PreferencesStore.get('dashboardVehicleId')
  };
}

// limpia el contenedor y dibuja una vista provisional
function renderPlaceholderView(title, subtitle) {
  limpiarNodo(appContainer);

  const section = crearNodo('section', { classes: 'view-placeholder' }, [
    crearNodo('h1', { texto: title }),
    crearNodo('p', { texto: subtitle })
  ]);

  appContainer.appendChild(section);
  return { destroy() {} };
}

const routes = [
  {
    path: 'dashboard',
    title: 'Resumen',
    handler: () => new DashboardView(
      appContainer,
      preferenciasDeVista(),
      (filtros) => {
        PreferencesStore.set('dashboardPeriod', filtros.periodo);
        PreferencesStore.set('dashboardVehicleId', filtros.vehicleId);
      }
    ).mount()
  },
  {
    path: 'vehicles',
    title: 'Vehículos',
    handler: () => new VehiculosView(appContainer, preferenciasDeVista()).mount()
  },
  {
    path: 'vehicle/:id',
    title: 'Detalle de Vehículo',
    handler: (params) => new VehiculoDetalleView(appContainer, params, preferenciasDeVista()).mount()
  },
  {
    path: 'services',
    title: 'Servicios',
    handler: () => new ServiciosView(appContainer, preferenciasDeVista()).mount()
  },
  {
    path: 'service/new',
    title: 'Registrar Servicio',
    handler: () => new ServicioFormView(appContainer, {}, preferenciasDeVista()).mount()
  },
  {
    path: 'service/:id/edit',
    title: 'Editar Servicio',
    handler: (params) => new ServicioFormView(appContainer, params, preferenciasDeVista()).mount()
  },
  {
    path: 'service/:id',
    title: 'Detalle de Servicio',
    handler: (params) => new ServicioDetalleView(appContainer, params, preferenciasDeVista()).mount()
  },
  {
    path: 'parts',
    title: 'Repuestos',
    handler: () => new PartsView(appContainer, preferenciasDeVista()).mount()
  },
  {
    path: 'part/new',
    title: 'Registrar Repuesto',
    handler: () => new PartFormView(appContainer, {}, preferenciasDeVista()).mount()
  },
  {
    path: 'part/:id/edit',
    title: 'Editar Repuesto',
    handler: (params) => new PartFormView(appContainer, params, preferenciasDeVista()).mount()
  },
  {
    path: 'part/:id',
    title: 'Detalle de Repuesto',
    handler: (params) => new PartDetailView(appContainer, params, preferenciasDeVista()).mount()
  },
  {
    path: 'fuel',
    title: 'Combustible',
    handler: () => new CombustibleView(appContainer, preferenciasDeVista()).mount()
  },
  {
    path: 'history',
    title: 'Historial',
    handler: () => new HistorialView(appContainer, preferenciasDeVista()).mount()
  },
  {
    path: 'settings',
    title: 'Ajustes',
    handler: () => new AjustesView(appContainer, preferenciasDeVista()).mount()
  },
  {
    path: 'instalar',
    title: 'Instalar aplicación',
    handler: () => new InstalarView(appContainer, preferenciasDeVista()).mount()
  }
];

const router = new Router(routes, (badHash) =>
  renderPlaceholderView('404 — Ruta no encontrada', `La ruta "${badHash}" no existe.`)
);

router.start();