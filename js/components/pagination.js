// Paginacion reutilizable para listados.
class Pagination {
  constructor(opciones = {}) {
    this.total = Number(opciones.total || 0);
    this.pageSize = Number(opciones.pageSize || 8);
    this.pagina = Number(opciones.pagina || 1);
    this.alCambiar = opciones.alCambiar || null;
    this.nodo = null;
  }

  paginas() {
    return Math.max(1, Math.ceil(this.total / this.pageSize));
  }

  mount(contenedor) {
    if (this.total <= this.pageSize) return this;

    this.nodo = crearNodo('nav', {
      clases: 'pagination',
      atributos: { 'aria-label': 'Paginación' }
    });

    this.render();
    contenedor.appendChild(this.nodo);
    return this;
  }

  render() {
    if (!this.nodo) return;
    limpiarNodo(this.nodo);

    const totalPaginas = this.paginas();
    const desde = (this.pagina - 1) * this.pageSize + 1;
    const hasta = Math.min(this.pagina * this.pageSize, this.total);

    this.nodo.appendChild(crearNodo('span', {
      clases: 'pagination-info',
      texto: `Mostrando ${desde}–${hasta} de ${this.total}`
    }));

    const botones = crearNodo('div', { clases: 'pagination-buttons' });

    botones.appendChild(crearNodo('button', {
      clases: 'pagination-btn',
      atributos: {
        type: 'button',
        'aria-label': 'Página anterior',
        disabled: this.pagina <= 1 ? 'disabled' : null
      },
      eventos: { click: () => this.cambiar(this.pagina - 1) }
    }, ['‹']));

    let inicio = Math.max(1, this.pagina - 2);
    let fin = Math.min(totalPaginas, inicio + 4);
    inicio = Math.max(1, fin - 4);

    if (inicio > 1) {
      botones.appendChild(this.crearBoton(1));
      if (inicio > 2) botones.appendChild(crearNodo('span', { clases: 'pagination-ellipsis', texto: '…' }));
    }

    for (let numero = inicio; numero <= fin; numero += 1) {
      botones.appendChild(this.crearBoton(numero));
    }

    if (fin < totalPaginas) {
      if (fin < totalPaginas - 1) botones.appendChild(crearNodo('span', { clases: 'pagination-ellipsis', texto: '…' }));
      botones.appendChild(this.crearBoton(totalPaginas));
    }

    botones.appendChild(crearNodo('button', {
      clases: 'pagination-btn',
      atributos: {
        type: 'button',
        'aria-label': 'Página siguiente',
        disabled: this.pagina >= totalPaginas ? 'disabled' : null
      },
      eventos: { click: () => this.cambiar(this.pagina + 1) }
    }, ['›']));

    this.nodo.appendChild(botones);
  }

  crearBoton(numero) {
    return crearNodo('button', {
      clases: 'pagination-btn',
      atributos: {
        type: 'button',
        'aria-label': `Página ${numero}`,
        'aria-current': numero === this.pagina ? 'page' : null
      },
      eventos: { click: () => this.cambiar(numero) }
    }, [String(numero)]);
  }

  cambiar(numero) {
    const totalPaginas = this.paginas();
    const destino = Math.min(Math.max(1, numero), totalPaginas);
    if (destino === this.pagina) return;
    this.pagina = destino;
    if (typeof this.alCambiar === 'function') this.alCambiar(destino);
  }

  destroy() {
    if (this.nodo) this.nodo.remove();
    this.nodo = null;
  }
}
