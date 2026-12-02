// Estado de error con accion de reintento o enlace de salida.
class ErrorState {
  constructor(opciones = {}) {
    this.titulo = opciones.titulo || 'No se pudo cargar';
    this.mensaje = opciones.mensaje || 'Ocurrió un error inesperado.';
    this.accion = opciones.accion || null;
    this.nodo = null;
  }

  mount(contenedor) {
    const hijos = [
      crearIconoSvg('M12 4l9 16H3zM12 10v4M12 17h.01', { clases: 'state-icon', tamano: 44 }),
      crearNodo('h2', { clases: 'state-title', texto: this.titulo }),
      crearNodo('p', { clases: 'state-text', texto: this.mensaje })
    ];

    if (this.accion) {
      hijos.push(crearNodo('button', {
        clases: 'btn btn--secondary',
        atributos: { type: 'button' },
        eventos: { click: this.accion.alHacerClick }
      }, [this.accion.etiqueta]));
    }

    this.nodo = crearNodo('div', {
      clases: 'state state--error',
      atributos: { role: 'alert' }
    }, hijos);

    contenedor.appendChild(this.nodo);
    return this;
  }

  destroy() {
    if (this.nodo) this.nodo.remove();
    this.nodo = null;
  }
}
