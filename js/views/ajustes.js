// Vista #settings: preferencias, respaldo y almacenamiento. PENDIENTE (Landaeta).
class AjustesView {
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
          crearNodo('h1', { clases: 'view-title', texto: 'Ajustes' }),
          crearNodo('p', { clases: 'view-subtitle', texto: 'Preferencias, respaldo y almacenamiento.' })
        ])
      ]),
      crearNodo('div', { clases: 'view-content' })
    ]);

    this.contenedor.appendChild(this.elemento);
    this.estado = new EmptyState({
      titulo: 'Vista en construcción',
      mensaje: 'Las preferencias y el respaldo están pendientes de implementación.'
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
