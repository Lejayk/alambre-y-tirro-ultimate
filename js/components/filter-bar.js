// Barra de filtros del listado de vehiculos. Emite los cambios por callback.
class FilterBar {
  constructor(opciones = {}) {
    this.alCambiar = opciones.alCambiar || null;
    this.filtros = {
      texto: '',
      type: '',
      fuelType: '',
      estado: 'todos'
    };
    this.nodo = null;
    this.temporizador = null;
  }

  mount(contenedor) {
    const buscar = crearNodo('input', {
      clases: 'field-input',
      atributos: {
        type: 'search',
        id: 'filtro-vehiculo-texto',
        placeholder: 'Alias, marca, modelo o placa',
        'aria-label': 'Buscar vehículo'
      },
      eventos: {
        input: (evento) => {
          this.filtros.texto = evento.target.value.trim().toLowerCase();
          this.emitirConRetraso();
        }
      }
    });

    const tipo = this.crearSelect('filtro-vehiculo-tipo', 'Tipo', [
      { valor: '', etiqueta: 'Todos los tipos' },
      ...TIPOS_VEHICULO
    ], (valor) => {
      this.filtros.type = valor;
      this.emitir();
    });

    const combustible = this.crearSelect('filtro-vehiculo-combustible', 'Combustible', [
      { valor: '', etiqueta: 'Todos los combustibles' },
      ...COMBUSTIBLES
    ], (valor) => {
      this.filtros.fuelType = valor;
      this.emitir();
    });

    const estado = this.crearSelect('filtro-vehiculo-estado', 'Estado', [
      { valor: 'todos', etiqueta: 'Todos los estados' },
      ...ESTADOS_VEHICULO
    ], (valor) => {
      this.filtros.estado = valor;
      this.emitir();
    });

    const limpiar = crearNodo('button', {
      clases: 'btn btn--ghost btn--sm',
      atributos: { type: 'button' },
      eventos: { click: () => this.limpiar() }
    }, ['Limpiar filtros']);

    this.nodo = crearNodo('div', { clases: 'filter-bar', atributos: { role: 'search' } }, [
      crearNodo('div', { clases: 'filter-field filter-field--grow' }, [
        crearNodo('label', { clases: 'field-label sr-only', atributos: { for: 'filtro-vehiculo-texto' }, texto: 'Buscar' }),
        buscar
      ]),
      tipo,
      combustible,
      estado,
      limpiar
    ]);

    contenedor.appendChild(this.nodo);
    return this;
  }

  crearSelect(id, etiqueta, opciones, alSeleccionar) {
    const select = crearNodo('select', {
      clases: 'field-input',
      atributos: { id },
      eventos: { change: (evento) => alSeleccionar(evento.target.value) }
    }, opciones.map((opcion) => crearNodo('option', {
      atributos: { value: opcion.valor },
      texto: opcion.etiqueta
    })));

    return crearNodo('div', { clases: 'filter-field' }, [
      crearNodo('label', { clases: 'field-label sr-only', atributos: { for: id }, texto: etiqueta }),
      select
    ]);
  }

  emitirConRetraso() {
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => this.emitir(), 250);
  }

  emitir() {
    if (typeof this.alCambiar === 'function') this.alCambiar(this.obtenerFiltros());
  }

  obtenerFiltros() {
    return { ...this.filtros };
  }

  limpiar() {
    this.filtros = { texto: '', type: '', fuelType: '', estado: 'todos' };
    if (!this.nodo) return;
    this.nodo.querySelectorAll('input, select').forEach((campo) => {
      campo.value = campo.tagName === 'SELECT' ? (campo.id.includes('estado') ? 'todos' : '') : '';
    });
    this.emitir();
  }

  destroy() {
    clearTimeout(this.temporizador);
    if (this.nodo) this.nodo.remove();
    this.nodo = null;
  }
}
