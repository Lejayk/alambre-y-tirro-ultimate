// Vista #services: listado de mantenimientos y reparaciones.
class ServiciosView {
  constructor(contenedor, preferencias = {}) {
    this.contenedor = contenedor;
    this.preferencias = preferencias;
    this.servicios = [];
    this.vehiculos = [];
    this.repuestos = [];
    this.filtros = { vehicleId: '', type: '', category: '', status: '', texto: '', desde: '', hasta: '' };
    this.pagina = 1;
    this.tamanoPagina = 6;
    this.claveFiltros = '';
    this.seccionActiva = 'listado';
    this.elemento = null;
    this.zonaLista = null;
    this.estado = null;
    this.vehiculosPorId = new Map();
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
      eventos: { click: () => { window.location.hash = '#service/new'; } }
    }, ['Registrar servicio']);

    const barraFiltros = crearNodo('div', { clases: 'filter-bar', atributos: { role: 'search' } }, [
      this.crearCampoTexto(),
      this.crearSelect('filtro-servicio-vehiculo', 'Vehículo', [], (valor) => {
        this.filtros.vehicleId = valor;
        this.renderizarLista();
      }),
      this.crearSelect('filtro-servicio-tipo', 'Tipo', TIPOS_SERVICIO, (valor) => {
        this.filtros.type = valor;
        this.renderizarLista();
      }),
      this.crearSelect('filtro-servicio-categoria', 'Categoría', CATEGORIAS_SERVICIO, (valor) => {
        this.filtros.category = valor;
        this.renderizarLista();
      }),
      this.crearSelect('filtro-servicio-estado', 'Estado', ESTADOS_SERVICIO, (valor) => {
        this.filtros.status = valor;
        this.renderizarLista();
      }),
      this.crearCampoFecha('filtro-servicio-desde', 'Desde', (valor) => {
        this.filtros.desde = valor;
        this.renderizarLista();
      }),
      this.crearCampoFecha('filtro-servicio-hasta', 'Hasta', (valor) => {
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
          crearNodo('h1', { clases: 'view-title', texto: 'Servicios' }),
          crearNodo('p', { clases: 'view-subtitle', texto: 'Mantenimientos y reparaciones con sus tareas, repuestos y costos.' })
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
      crearNodo('label', { clases: 'field-label sr-only', atributos: { for: 'filtro-servicio-texto' }, texto: 'Buscar' }),
      crearNodo('input', {
        clases: 'field-input',
        atributos: {
          id: 'filtro-servicio-texto',
          type: 'search',
          placeholder: 'Descripción, taller o notas'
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

    select.dataset.filtro = etiqueta;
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
    this.estado = new LoadingState({ mensaje: 'Cargando servicios…' }).mount(this.zonaLista);

    try {
      const [servicios, vehiculos, repuestos] = await Promise.all([
        ServiciosRepo.listar(),
        VehiculosRepo.listar(),
        RepuestosRepo.listar()
      ]);

      this.servicios = servicios;
      this.vehiculos = vehiculos;
      this.repuestos = repuestos;
      this.vehiculosPorId = new Map(vehiculos.map((vehiculo) => [vehiculo.id, vehiculo]));

      this.cargarFiltroVehiculos();
      this.estado.destroy();
      this.estado = null;
      this.renderizarLista();
    } catch (error) {
      this.estado.destroy();
      this.estado = new ErrorState({
        titulo: 'No se pudieron cargar los servicios',
        mensaje: error.message,
        accion: { etiqueta: 'Reintentar', alHacerClick: () => this.cargar() }
      }).mount(this.zonaLista);
    }
  }

  cargarFiltroVehiculos() {
    const select = this.elemento.querySelector('#filtro-servicio-vehiculo');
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
    return this.servicios.filter((servicio) => {
      if (filtros.vehicleId && Number(servicio.vehicleId) !== Number(filtros.vehicleId)) return false;
      if (filtros.type && servicio.type !== filtros.type) return false;
      if (filtros.category && servicio.category !== filtros.category) return false;
      if (filtros.status && servicio.status !== filtros.status) return false;

      const dia = String(servicio.date || '').slice(0, 10);
      if (filtros.desde && dia < filtros.desde) return false;
      if (filtros.hasta && dia > filtros.hasta) return false;

      if (filtros.texto) {
        const vehiculo = this.vehiculosPorId.get(servicio.vehicleId);
        const texto = `${servicio.description} ${servicio.shop} ${servicio.notes} ${vehiculo ? vehiculo.alias : ''}`
          .toLowerCase();
        if (!texto.includes(filtros.texto)) return false;
      }

      return true;
    });
  }

  renderizarLista() {
    this.destruirEstado();
    limpiarNodo(this.zonaLista);

    if (!this.vehiculos.length) {
      this.estado = new EmptyState({
        titulo: 'Primero agregá un vehículo',
        mensaje: 'Los servicios se registran sobre un vehículo.',
        accion: { etiqueta: 'Ir a vehículos', alHacerClick: () => { window.location.hash = '#vehicles'; } }
      }).mount(this.zonaLista);
      return;
    }

    const claveFiltros = JSON.stringify(this.filtros);
    if (this.claveFiltros !== claveFiltros) {
      this.pagina = 1;
      this.claveFiltros = claveFiltros;
    }

    const visibles = this.filtrar();

    if (!this.servicios.length) {
      this.estado = new EmptyState({
        titulo: 'Todavía no hay servicios',
        mensaje: 'Registrá el primer mantenimiento o reparación.',
        accion: { etiqueta: 'Registrar servicio', alHacerClick: () => { window.location.hash = '#service/new'; } }
      }).mount(this.zonaLista);
      return;
    }

    if (!visibles.length) {
      this.estado = new EmptyState({
        titulo: 'Sin resultados',
        mensaje: 'Ningún servicio coincide con los filtros aplicados.'
      }).mount(this.zonaLista);
      return;
    }

    const totalPaginas = Math.max(1, Math.ceil(visibles.length / this.tamanoPagina));
    if (this.pagina > totalPaginas) this.pagina = totalPaginas;
    const inicio = (this.pagina - 1) * this.tamanoPagina;
    const paginaItems = visibles.slice(inicio, inicio + this.tamanoPagina);

    const repuestosPorId = new Map(this.repuestos.map((repuesto) => [Number(repuesto.id), repuesto]));
    const lista = crearNodo('ul', { clases: 'service-list' });

    paginaItems.forEach((servicio) => {
      const vehiculo = this.vehiculosPorId.get(servicio.vehicleId);
      const monto = servicio.status === 'completed'
        ? formatearMoneda(calcularCostoServicio(servicio, repuestosPorId), this.preferencias.moneda || 'USD')
        : 'Pendiente';

      lista.appendChild(crearNodo('li', { clases: 'service-row' }, [
        crearNodo('div', { clases: 'service-row-main' }, [
          crearNodo('div', { clases: 'service-row-heading' }, [
            crearNodo('span', {
              clases: ['badge', servicio.status === 'completed' ? 'badge--success' : 'badge--muted'],
              texto: etiquetaEstadoServicio(servicio.status)
            }),
            crearNodo('strong', {
              clases: 'service-row-title',
              texto: servicio.description || servicio.category
            })
          ]),
          crearNodo('p', {
            clases: 'record-meta',
            texto: [
              formatearFecha(servicio.date, this.preferencias.formatoFecha),
              vehiculo ? vehiculo.alias : 'Vehículo eliminado',
              etiquetaTipoServicio(servicio.type),
              formatearDistancia(servicio.odometer, this.preferencias.unidad)
            ].join(' · ')
          })
        ]),
        crearNodo('div', { clases: 'service-row-side' }, [
          crearNodo('span', {
            clases: ['service-row-amount', servicio.status === 'pending' ? 'service-row-amount--pending' : ''],
            texto: monto
          }),
          crearNodo('a', {
            clases: 'btn btn--ghost btn--sm',
            atributos: { href: `#service/${servicio.id}` },
            texto: 'Ver detalle'
          })
        ])
      ]));
    });

    this.zonaLista.appendChild(lista);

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

  destruirEstado() {
    if (this.estado) this.estado.destroy();
    this.estado = null;
  }

  destroy() {
    this.destruirEstado();
    if (this.elemento) this.elemento.remove();
    this.elemento = null;
    this.zonaLista = null;
    this.servicios = [];
    this.vehiculos = [];
    this.repuestos = [];
  }
}
