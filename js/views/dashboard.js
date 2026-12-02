// Vista #dashboard: resumen con indicadores y graficos. PENDIENTE (Leandro).
class DashboardView {
  constructor(contenedor, preferencias = {}) {
    this.contenedor = contenedor;
    this.preferencias = preferencias;
    this.elemento = null;
    this.estado = null;
  }

  async mount() {
    limpiarNodo(this.contenedor);

    this.elemento = crearNodo('section', { clases: 'view' }, [
      crearNodo('header', { clases: 'view-header' }, [
        crearNodo('div', {}, [
          crearNodo('h1', { clases: 'view-title', texto: 'Resumen' }),
          crearNodo('p', { clases: 'view-subtitle', texto: 'Indicadores y gráficos del período.' })
        ])
      ]),
      crearNodo('div', { clases: 'view-content' })
    ]);

    this.contenedor.appendChild(this.elemento);
    this.estado = new EmptyState({
      titulo: 'Vista en construcción',
      mensaje: 'El Resumen con indicadores y gráficos está pendiente de implementación.'
    }).mount(this.elemento.querySelector('.view-content'));

    return this;
  }

  destroy() {
    if (this.estado) this.estado.destroy();
    if (this.elemento) this.elemento.remove();
    this.estado = null;
    this.elemento = null;
  }
}
