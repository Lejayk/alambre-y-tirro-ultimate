// Estado de carga mientras se espera una operacion asincrona.
class LoadingState {
  constructor(opciones = {}) {
    this.mensaje = opciones.mensaje || 'Cargando…';
    this.nodo = null;
  }

  mount(contenedor) {
    this.nodo = crearNodo('div', {
      clases: 'state state--loading',
      atributos: { role: 'status', 'aria-live': 'polite' }
    }, [
      crearNodo('span', { clases: 'spinner', atributos: { 'aria-hidden': 'true' } }),
      crearNodo('p', { clases: 'state-text', texto: this.mensaje })
    ]);

    contenedor.appendChild(this.nodo);
    return this;
  }

  destroy() {
    if (this.nodo) this.nodo.remove();
    this.nodo = null;
  }
}
