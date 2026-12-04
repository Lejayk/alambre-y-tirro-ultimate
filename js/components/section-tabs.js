// Menu de subpantallas para separar bloques en pantallas chicas.
class SectionTabs {
  constructor(opciones = {}) {
    this.secciones = opciones.secciones || [];
    this.activa = opciones.activa || (this.secciones[0] && this.secciones[0].id);
    this.alCambiar = opciones.alCambiar || null;
    this.siempre = Boolean(opciones.siempre);
    this.nodo = crearNodo('div', {
      clases: ['section-tabs', this.siempre ? 'section-tabs--siempre' : ''].filter(Boolean),
      atributos: { role: 'tablist', 'aria-label': 'Secciones de la pantalla' }
    });
    this.render();
  }

  render() {
    limpiarNodo(this.nodo);
    this.secciones.forEach((seccion) => {
      this.nodo.appendChild(crearNodo('button', {
        clases: 'section-tab',
        atributos: {
          type: 'button',
          role: 'tab',
          'aria-selected': String(seccion.id === this.activa),
          'data-seccion-tab': seccion.id
        },
        eventos: { click: () => this.seleccionar(seccion.id) }
      }, [seccion.etiqueta]));
    });
  }

  mount(contenedor) {
    contenedor.appendChild(this.nodo);
    return this;
  }

  seleccionar(id) {
    this.activa = id;
    this.nodo.querySelectorAll('.section-tab').forEach((boton) => {
      boton.setAttribute('aria-selected', String(boton.dataset.seccionTab === id));
    });
    if (typeof this.alCambiar === 'function') this.alCambiar(id);
  }

  destroy() {
    if (this.nodo) this.nodo.remove();
    this.nodo = null;
  }
}
