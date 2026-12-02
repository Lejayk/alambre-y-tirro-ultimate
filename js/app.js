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
  }
];