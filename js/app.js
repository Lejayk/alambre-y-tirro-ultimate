PreferencesStore.applyTheme(PreferencesStore.get('theme'));
const appContainer = document.getElementById('app');
const navToggle = document.getElementById('nav-toggle');
const sidebarMenu = document.getElementById('sidebar-menu');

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
    handler: () => renderPlaceholderView('RESUMEN', 'Vista principal de indicadores y gráficos.')
  },
  {
    path: 'vehicles',
    title: 'Vehículos',
    handler: () => renderPlaceholderView('VEHÍCULOS', 'Listado y administración de flota.')
  },
  {
    path: 'vehicle/:id',
    title: 'Detalle de Vehículo',
    handler: (params) => renderPlaceholderView(`VEHÍCULO #${params.id}`, 'Ficha detallada del vehículo.')
  },
  {
    path: 'services',
    title: 'Servicios',
    handler: () => renderPlaceholderView('SERVICIOS', 'Mantenimientos y reparaciones.')
  },
  {
    path: 'parts',
    title: 'Repuestos',
    handler: () => renderPlaceholderView('REPUESTOS', 'Control de piezas e insumos.')
  },
  {
    path: 'fuel',
    title: 'Combustible',
    handler: () => renderPlaceholderView('COMBUSTIBLE', 'Registro de cargas y rendimiento.')
  },
  {
    path: 'history',
    title: 'Historial',
    handler: () => renderPlaceholderView('HISTORIAL', 'Línea de tiempo de servicios y cargas.')
  },
  {
    path: 'settings',
    title: 'Ajustes',
    handler: () => renderPlaceholderView('AJUSTES', 'Preferencias, respaldo JSON y almacenamiento.')
  }
];

const router = new Router(routes, (badHash) =>
  renderPlaceholderView('404 — Ruta no encontrada', `La ruta "${badHash}" no existe.`)
);

// abre o cierra el menu lateral en pantallas pequenas
if (navToggle && sidebarMenu) {
  navToggle.addEventListener('click', () => {
    const isOpen = sidebarMenu.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });
}

router.start();