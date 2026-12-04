// Vista #parts: listado de repuestos con pendientes y asociados por separado.
class PartsView {
  constructor(contenedor, preferencias = {}) {
    this.contenedor = contenedor;
    this.preferencias = preferencias;
    this.repuestos = [];
    this.vehiculos = [];
    this.servicios = [];
    this.filtros = { texto: '', vehicleId: '', category: '', estado: 'todos', desde: '', hasta: '' };
    this.pagina = 1;
    this.tamanoPagina = 6;
    this.claveFiltros = '';
    this.seccionActiva = 'listado';
    this.elemento = null;
    this.zonaLista = null;
    this.estado = null;
    this.vehiculosPorId = new Map();
    this.servicioPorRepuesto = new Map();
  }

  async mount() {
    limpiarNodo(this.contenedor);
    this.render();
    await this.cargar();
    return this;
  }

  render() {
    const registrar = crearNodo('button', {
      clases: 'btn btn--primary',
      atributos: { type: 'button' },
      eventos: { click: () => { window.location.hash = '#part/new'; } }
    }, ['Registrar repuesto']);

    const barraFiltros = crearNodo('div', { clases: 'filter-bar', atributos: { role: 'search' } }, [
      this.crearCampoTexto(),
      this.crearSelect('filtro-repuesto-vehiculo', 'Vehículo', [], (valor) => {
        this.filtros.vehicleId = valor;
        this.renderizarLista();
      }),
      this.crearSelect('filtro-repuesto-categoria', 'Categoría', CATEGORIAS_REPUESTO, (valor) => {
        this.filtros.category = valor;
        this.renderizarLista();
      }),
      this.crearSelect('filtro-repuesto-estado', 'Estado', [
        { valor: 'pendiente', etiqueta: 'Pendientes' },
        { valor: 'asociado', etiqueta: 'Asociados' }
      ], (valor) => {
        this.filtros.estado = valor || 'todos';
        this.renderizarLista();
      }),
      this.crearCampoFecha('filtro-repuesto-desde', 'Desde', (valor) => {
        this.filtros.desde = valor;
        this.renderizarLista();
      }),
      this.crearCampoFecha('filtro-repuesto-hasta', 'Hasta', (valor) => {
        this.filtros.hasta = valor;
        this.renderizarLista();
      })
    ]);

    this.tabs = new SectionTabs({
      secciones: [
        { id: 'listado', etiqueta: 'Listado' },
        { id: 'filtros', etiqueta: 'Filtros' }
      ],
      activa: this.seccionActiva,
      alCambiar: (id) => this.aplicarSeccion(id)
    });

    this.zonaFiltros = crearNodo('div', {
      clases: 'view-section',
      atributos: { 'data-seccion': 'filtros' }
    }, [
      barraFiltros,
      crearNodo('button', {
        clases: 'btn btn--ghost btn--sm section-back',
        atributos: { type: 'button' },
        eventos: { click: () => this.tabs.seleccionar('listado') }
      }, ['← Volver al listado'])
    ]);

    this.zonaLista = crearNodo('div', {
      clases: 'view-content view-section',
      atributos: { 'data-seccion': 'listado' }
    });

    this.elemento = crearNodo('section', { clases: 'view' }, [
      crearNodo('header', { clases: 'view-header' }, [
        crearNodo('div', {}, [
          crearNodo('h1', { clases: 'view-title', texto: 'Repuestos' }),
          crearNodo('p', { clases: 'view-subtitle', texto: 'Piezas, accesorios y consumibles. Los pendientes no suman al Resumen.' })
        ]),
        registrar
      ]),
      this.tabs.nodo,
      this.zonaFiltros,
      this.zonaLista
    ]);

    this.contenedor.appendChild(this.elemento);
    this.aplicarSeccion(this.seccionActiva);
  }

  aplicarSeccion(id) {
    this.seccionActiva = id;
    this.elemento.querySelectorAll('.view-section').forEach((seccion) => {
      seccion.classList.toggle('is-active', seccion.dataset.seccion === id);
    });
  }

  crearCampoTexto() {
    return crearNodo('div', { clases: 'filter-field filter-field--grow' }, [
      crearNodo('label', { clases: 'field-label sr-only', atributos: { for: 'filtro-repuesto-texto' }, texto: 'Buscar' }),
      crearNodo('input', {
        clases: 'field-input',
        atributos: {
          id: 'filtro-repuesto-texto',
          type: 'search',
          placeholder: 'Nombre, marca, nº de parte o proveedor'
        },
        eventos: {
          input: (evento) => {
            this.filtros.texto = evento.target.value.trim().toLowerCase();
            this.renderizarLista();
          }
        }
      })
    ]);
  }

  crearSelect(id, etiqueta, opciones, alCambiar) {
    const select = crearNodo('select', {
      clases: 'field-input',
      atributos: { id },
      eventos: { change: (evento) => alCambiar(evento.target.value) }
    }, [
      crearNodo('option', { atributos: { value: '' }, texto: `Todos: ${etiqueta.toLowerCase()}` }),
      ...opciones.map((opcion) => crearNodo('option', {
        atributos: { value: opcion.valor },
        texto: opcion.etiqueta
      }))
    ]);

    return crearNodo('div', { clases: 'filter-field' }, [
      crearNodo('label', { clases: 'field-label sr-only', atributos: { for: id }, texto: etiqueta }),
      select
    ]);
  }

  crearCampoFecha(id, etiqueta, alCambiar) {
    return crearNodo('div', { clases: 'filter-field filter-field--date' }, [
      crearNodo('label', { clases: 'field-label', atributos: { for: id }, texto: etiqueta }),
      crearNodo('input', {
        clases: 'field-input',
        atributos: { id, type: 'date' },
        eventos: { change: (evento) => alCambiar(evento.target.value) }
      })
    ]);
  }

  async cargar() {
    this.destruirEstado();
    limpiarNodo(this.zonaLista);
    this.estado = new LoadingState({ mensaje: 'Cargando repuestos…' }).mount(this.zonaLista);

    try {
      const [repuestos, vehiculos, servicios] = await Promise.all([
        RepuestosRepo.listar(),
        VehiculosRepo.listar(),
        ServiciosRepo.listar()
      ]);

      this.repuestos = repuestos;
      this.vehiculos = vehiculos;
      this.servicios = servicios;
      this.vehiculosPorId = new Map(vehiculos.map((vehiculo) => [vehiculo.id, vehiculo]));
      this.servicioPorRepuesto = new Map();

      servicios.forEach((servicio) => {
        (servicio.partIds || []).forEach((id) => {
          this.servicioPorRepuesto.set(Number(id), servicio);
        });
      });

      this.cargarFiltroVehiculos();
      this.estado.destroy();
      this.estado = null;
      this.renderizarLista();
    } catch (error) {
      this.estado.destroy();
      this.estado = new ErrorState({
        titulo: 'No se pudieron cargar los repuestos',
        mensaje: error.message,
        accion: { etiqueta: 'Reintentar', alHacerClick: () => this.cargar() }
      }).mount(this.zonaLista);
    }
  }

  cargarFiltroVehiculos() {
    const select = this.elemento.querySelector('#filtro-repuesto-vehiculo');
    if (!select) return;
    while (select.options.length > 1) select.remove(1);
    this.vehiculos.forEach((vehiculo) => {
      select.appendChild(crearNodo('option', {
        atributos: { value: String(vehiculo.id) },
        texto: vehiculo.alias
      }));
    });
  }

  filtrar() {
    const filtros = this.filtros;
    return this.repuestos.filter((repuesto) => {
      const asociado = this.servicioPorRepuesto.has(Number(repuesto.id));

      if (filtros.estado === 'pendiente' && asociado) return false;
      if (filtros.estado === 'asociado' && !asociado) return false;
      if (filtros.vehicleId && Number(repuesto.vehicleId) !== Number(filtros.vehicleId)) return false;
      if (filtros.category && repuesto.category !== filtros.category) return false;

      const dia = String(repuesto.date || '').slice(0, 10);
      if (filtros.desde && dia < filtros.desde) return false;
      if (filtros.hasta && dia > filtros.hasta) return false;

      if (filtros.texto) {
        const vehiculo = this.vehiculosPorId.get(repuesto.vehicleId);
        const texto = `${repuesto.name} ${repuesto.brand} ${repuesto.partNumber} ${repuesto.supplier} ${vehiculo ? vehiculo.alias : ''}`
          .toLowerCase();
        if (!texto.includes(filtros.texto)) return false;
      }

      return true;
    });
  }

  renderizarLista() {
    this.destruirEstado();
    limpiarNodo(this.zonaLista);

    if (!this.repuestos.length) {
      this.estado = new EmptyState({
        titulo: 'Todavía no hay repuestos',
        mensaje: 'Registrá piezas, accesorios o consumibles. Podés asociarlos a un servicio después.',
        accion: { etiqueta: 'Registrar repuesto', alHacerClick: () => { window.location.hash = '#part/new'; } }
      }).mount(this.zonaLista);
      return;
    }

    const claveFiltros = JSON.stringify(this.filtros);
    if (this.claveFiltros !== claveFiltros) {
      this.pagina = 1;
      this.claveFiltros = claveFiltros;
    }

    const visibles = this.filtrar();
    const pendientes = this.repuestos.filter((r) => !this.servicioPorRepuesto.has(Number(r.id)));
    const asociados = this.repuestos.filter((r) => this.servicioPorRepuesto.has(Number(r.id)));
    const moneda = this.preferencias.moneda || 'USD';

    const totalPendiente = pendientes.reduce((suma, r) => suma + Number(r.totalCost || 0), 0);
    const totalAsociado = asociados.reduce((suma, r) => suma + Number(r.totalCost || 0), 0);

    this.zonaLista.appendChild(crearNodo('div', { clases: 'summary-grid' }, [
      this.crearResumen('Pendientes', `${pendientes.length} · ${formatearMoneda(totalPendiente, moneda)}`),
      this.crearResumen('Asociados', `${asociados.length} · ${formatearMoneda(totalAsociado, moneda)}`),
      this.crearResumen('Total registrado', formatearMoneda(totalPendiente + totalAsociado, moneda))
    ]));

    if (!visibles.length) {
      this.estado = new EmptyState({
        titulo: 'Sin resultados',
        mensaje: 'Ningún repuesto coincide con los filtros aplicados.'
      }).mount(this.zonaLista);
      return;
    }

    const totalPaginas = Math.max(1, Math.ceil(visibles.length / this.tamanoPagina));
    if (this.pagina > totalPaginas) this.pagina = totalPaginas;
    const inicio = (this.pagina - 1) * this.tamanoPagina;
    const paginaItems = visibles.slice(inicio, inicio + this.tamanoPagina);

    const pendientesVisibles = paginaItems.filter((r) => !this.servicioPorRepuesto.has(Number(r.id)));
    const asociadosVisibles = paginaItems.filter((r) => this.servicioPorRepuesto.has(Number(r.id)));

    if (pendientesVisibles.length) {
      this.zonaLista.appendChild(this.crearGrupo('Pendientes', pendientesVisibles));
    }
    if (asociadosVisibles.length) {
      this.zonaLista.appendChild(this.crearGrupo('Asociados a servicios', asociadosVisibles));
    }

    new Pagination({
      total: visibles.length,
      pageSize: this.tamanoPagina,
      pagina: this.pagina,
      alCambiar: (numero) => {
        this.pagina = numero;
        this.renderizarLista();
      }
    }).mount(this.zonaLista);
  }

  crearResumen(etiqueta, valor) {
    return crearNodo('div', { clases: 'summary-card' }, [
      crearNodo('span', { clases: 'summary-label', texto: etiqueta }),
      crearNodo('strong', { clases: 'summary-value', texto: valor })
    ]);
  }

  crearGrupo(titulo, repuestos) {
    const moneda = this.preferencias.moneda || 'USD';
    const lista = crearNodo('ul', { clases: 'service-list' });

    repuestos.forEach((repuesto) => {
      const servicio = this.servicioPorRepuesto.get(Number(repuesto.id));
      const vehiculo = this.vehiculosPorId.get(repuesto.vehicleId);

      lista.appendChild(crearNodo('li', { clases: 'service-row' }, [
        crearNodo('div', { clases: 'service-row-main' }, [
          crearNodo('div', { clases: 'service-row-heading' }, [
            crearNodo('span', { clases: 'badge badge--muted', texto: etiquetaCategoriaRepuesto(repuesto.category) }),
            crearNodo('strong', { clases: 'service-row-title', texto: repuesto.name }),
            servicio
              ? crearNodo('span', { clases: 'badge badge--success', texto: 'Asociado' })
              : crearNodo('span', { clases: ['badge', 'badge--warning'], texto: 'Pendiente' })
          ]),
          crearNodo('p', {
            clases: 'record-meta',
            texto: [
              vehiculo ? vehiculo.alias : 'Sin vehículo',
              `${repuesto.quantity} × ${formatearMoneda(repuesto.unitCost, moneda)}`,
              formatearFecha(repuesto.date, this.preferencias.formatoFecha)
            ].join(' · ')
          })
        ]),
        crearNodo('div', { clases: 'service-row-side' }, [
          crearNodo('span', { clases: 'service-row-amount', texto: formatearMoneda(repuesto.totalCost, moneda) }),
          crearNodo('a', {
            clases: 'btn btn--ghost btn--sm',
            atributos: { href: `#part/${repuesto.id}` },
            texto: 'Ver detalle'
          })
        ])
      ]));
    });

    return crearNodo('section', { clases: 'detail-section' }, [
      crearNodo('h2', { clases: 'section-title', texto: titulo }),
      lista
    ]);
  }

  destruirEstado() {
    if (this.estado) this.estado.destroy();
    this.estado = null;
  }

  destroy() {
    this.destruirEstado();
    if (this.elemento) this.elemento.remove();
    this.elemento = null;
    this.zonaLista = null;
    this.repuestos = [];
    this.vehiculos = [];
    this.servicios = [];
  }
}
