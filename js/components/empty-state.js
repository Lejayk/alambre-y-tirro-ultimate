// Estado vacio con una unica accion que lo resuelve.
class EmptyState {
  constructor(opciones = {}) {
    this.titulo = opciones.titulo || 'Sin datos';
    this.mensaje = opciones.mensaje || '';
    this.accion = opciones.accion || null;
    this.nodo = null;
  }

  mount(contenedor) {
    const hijos = [
      crearIconoSvg('M4 8l8-4 8 4v8l-8 4-8-4z', { clases: 'state-icon', tamano: 44 }),
      crearNodo('h2', { clases: 'state-title', texto: this.titulo })
    ];

    if (this.mensaje) {
      hijos.push(crearNodo('p', { clases: 'state-text', texto: this.mensaje }));
    }

    if (this.accion) {
      hijos.push(crearNodo('button', {
        clases: 'btn btn--primary',
        atributos: { type: 'button' },
        eventos: { click: this.accion.alHacerClick }
      }, [this.accion.etiqueta]));
    }

    this.nodo = crearNodo('div', { clases: 'state state--empty' }, hijos);
    contenedor.appendChild(this.nodo);
    return this;
  }

  destroy() {
    if (this.nodo) this.nodo.remove();
    this.nodo = null;
  }
}
