// Vista #history: servicios y combustible en una linea de tiempo unificada.
class HistorialView {
  constructor(contenedor, preferencias = {}) {
    this.contenedor = contenedor;
    this.preferencias = preferencias;
    this.servicios = [];
    this.cargas = [];
    this.vehiculos = [];
    this.repuestos = [];
    this.filtros = { vehicleId: '', tipo: '', desde: '', hasta: '', texto: '' };
    this.vehiculosPorId = new Map();
    this.elemento = null;
    this.zonaLista = null;
    this.estado = null;
  }

  async mount() {
    limpiarNodo(this.contenedor);
    this.render();
    await this.cargar();
    return this;
  }

  render() {
    this.elemento = crearNodo('section', { clases: 'view' }, [
      crearNodo('header', { clases: 'view-header' }, [
        crearNodo('div', {}, [
          crearNodo('h1', { clases: 'view-title', texto: 'Historial' }),
          crearNodo('p', { clases: 'view-subtitle', texto: 'Servicios y cargas de combustible en una sola línea de tiempo.' })
        ])
      ]),
      crearNodo('div', { clases: 'filter-bar', atributos: { role: 'search' } }, [
        this.crearCampoTexto(),
        this.crearSelectVehiculo(),
        this.crearSelectTipo(),
        this.crearCampoFecha('filtro-historial-desde', 'Desde', (valor) => {
          this.filtros.desde = valor;
          this.renderizarLista();
        }),
        this.crearCampoFecha('filtro-historial-hasta', 'Hasta', (valor) => {
          this.filtros.hasta = valor;
          this.renderizarLista();
        })
      ]),
      this.zonaLista = crearNodo('div', { clases: 'view-content' })
    ]);

    this.contenedor.appendChild(this.elemento);
  }

  crearCampoTexto() {
    return crearNodo('div', { clases: 'filter-field filter-field--grow' }, [
      crearNodo('label', { clases: 'field-label sr-only', atributos: { for: 'filtro-historial-texto' }, texto: 'Buscar' }),
      crearNodo('input', {
        clases: 'field-input',
        atributos: {
          id: 'filtro-historial-texto',
          type: 'search',
          placeholder: 'Descripción, taller, estación o notas'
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

  crearSelectVehiculo() {
    const select = crearNodo('select', {
      clases: 'field-input',
      atributos: { id: 'filtro-historial-vehiculo' },
      eventos: {
        change: (evento) => {
          this.filtros.vehicleId = evento.target.value;
          this.renderizarLista();
        }
      }
    }, [crearNodo('option', { atributos: { value: '' }, texto: 'Todos los vehículos' })]);

    return crearNodo('div', { clases: 'filter-field' }, [
      crearNodo('label', { clases: 'field-label sr-only', atributos: { for: 'filtro-historial-vehiculo' }, texto: 'Vehículo' }),
      select
    ]);
  }

  crearSelectTipo() {
    const select = crearNodo('select', {
      clases: 'field-input',
      atributos: { id: 'filtro-historial-tipo' },
      eventos: {
        change: (evento) => {
          this.filtros.tipo = evento.target.value;
          this.renderizarLista();
        }
      }
    }, [
      crearNodo('option', { atributos: { value: '' }, texto: 'Todos los registros' }),
      crearNodo('option', { atributos: { value: 'service' }, texto: 'Servicios' }),
      crearNodo('option', { atributos: { value: 'fuel' }, texto: 'Combustible' })
    ]);

    return crearNodo('div', { clases: 'filter-field' }, [
      crearNodo('label', { clases: 'field-label sr-only', atributos: { for: 'filtro-historial-tipo' }, texto: 'Tipo' }),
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
    this.estado = new LoadingState({ mensaje: 'Cargando historial…' }).mount(this.zonaLista);

    try {
      const [servicios, cargas, vehiculos, repuestos] = await Promise.all([
        ServiciosRepo.listar(),
        CombustibleRepo.listar(),
        VehiculosRepo.listar(),
        RepuestosRepo.listar()
      ]);

      this.servicios = servicios;
      this.cargas = cargas;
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
        titulo: 'No se pudo cargar el historial',
        mensaje: error.message,
        accion: { etiqueta: 'Reintentar', alHacerClick: () => this.cargar() }
      }).mount(this.zonaLista);
    }
  }

  cargarFiltroVehiculos() {
    const select = this.elemento.querySelector('#filtro-historial-vehiculo');
    if (!select) return;
    while (select.options.length > 1) select.remove(1);
    this.vehiculos.forEach((vehiculo) => {
      select.appendChild(crearNodo('option', {
        atributos: { value: String(vehiculo.id) },
        texto: vehiculo.alias
      }));
    });
  }

  todosLosRegistros() {
    return [
      ...this.servicios.map((servicio) => ({
        tipo: 'service',
        fecha: servicio.date,
        creado: servicio.createdAt,
        vehicleId: servicio.vehicleId,
        servicio,
        texto: `${servicio.description} ${servicio.shop} ${servicio.notes}`
      })),
      ...this.cargas.map((carga) => ({
        tipo: 'fuel',
        fecha: carga.date,
        creado: carga.createdAt,
        vehicleId: carga.vehicleId,
        carga,
        texto: `${carga.station} ${carga.notes}`
      }))
    ].sort((a, b) => {
      const porFecha = String(b.fecha).localeCompare(String(a.fecha));
      return porFecha !== 0 ? porFecha : String(b.creado || '').localeCompare(String(a.creado || ''));
    });
  }

  filtrar(registros) {
    const filtros = this.filtros;
    return registros.filter((registro) => {
      if (filtros.tipo && registro.tipo !== filtros.tipo) return false;
      if (filtros.vehicleId && Number(registro.vehicleId) !== Number(filtros.vehicleId)) return false;

      const dia = String(registro.fecha || '').slice(0, 10);
      if (filtros.desde && dia < filtros.desde) return false;
      if (filtros.hasta && dia > filtros.hasta) return false;

      if (filtros.texto) {
        const vehiculo = this.vehiculosPorId.get(registro.vehicleId);
        const texto = `${registro.texto} ${vehiculo ? vehiculo.alias : ''}`.toLowerCase();
        if (!texto.includes(filtros.texto)) return false;
      }

      return true;
    });
  }

  renderizarLista() {
    this.destruirEstado();
    limpiarNodo(this.zonaLista);

    const registros = this.filtrar(this.todosLosRegistros());

    if (!registros.length) {
      this.estado = new EmptyState({
        titulo: this.servicios.length || this.cargas.length ? 'Sin resultados' : 'Todavía no hay registros',
        mensaje: this.servicios.length || this.cargas.length
          ? 'Ningún registro coincide con los filtros aplicados.'
          : 'Registrá un servicio o una carga para ver el historial.'
      }).mount(this.zonaLista);
      return;
    }

    const repuestosPorId = new Map(this.repuestos.map((repuesto) => [Number(repuesto.id), repuesto]));
    const moneda = this.preferencias.moneda || 'USD';
    const unidad = this.preferencias.unidad || 'km';

    let totalServicios = 0;
    let totalCombustible = 0;

    const lista = crearNodo('ul', { clases: 'record-list' });

    registros.forEach((registro) => {
      const vehiculo = this.vehiculosPorId.get(registro.vehicleId);
      const esServicio = registro.tipo === 'service';
      const servicio = registro.servicio;
      const carga = registro.carga;
      const pendiente = esServicio && servicio.status === 'pending';

      let monto = Number(carga ? carga.totalCost : 0);
      if (esServicio && !pendiente) {
        monto = calcularCostoServicio(servicio, repuestosPorId);
        totalServicios += monto;
      }
      if (!esServicio) totalCombustible += monto;

      const titulo = esServicio
        ? (servicio.description || servicio.category)
        : `${formatearNumero(carga.liters, 2)} L · ${carga.station || 'Combustible'}`;

      const fila = crearNodo('li', { clases: 'record-item' }, [
        crearNodo('div', { clases: 'record-main' }, [
          crearNodo('div', { clases: 'record-badges' }, [
            crearNodo('span', {
              clases: ['badge', esServicio ? 'badge--muted' : 'badge--warning'],
              texto: esServicio ? 'Servicio' : 'Combustible'
            }),
            pendiente ? crearNodo('span', { clases: 'badge badge--warning', texto: 'Pendiente' }) : null
          ]),
          crearNodo('strong', { clases: 'record-title', texto: titulo }),
          crearNodo('span', {
            clases: 'record-meta',
            texto: [
              formatearFecha(registro.fecha, this.preferencias.formatoFecha),
              vehiculo ? vehiculo.alias : 'Vehículo eliminado',
              formatearDistancia(esServicio ? servicio.odometer : carga.odometer, unidad),
              esServicio ? (servicio.shop || 'Sin taller') : (carga.station || 'Sin estación')
            ].join(' · ')
          })
        ]),
        crearNodo('div', { clases: 'record-side' }, [
          crearNodo('span', {
            clases: ['record-amount', pendiente ? 'record-amount--pending' : ''],
            texto: pendiente ? 'Pendiente' : formatearMoneda(monto, moneda)
          }),
          esServicio
            ? crearNodo('a', {
              clases: 'btn btn--ghost btn--sm',
              atributos: { href: `#service/${servicio.id}` },
              texto: 'Ver'
            })
            : null
        ])
      ]);

      lista.appendChild(fila);
    });

    this.zonaLista.appendChild(crearNodo('div', { clases: 'summary-grid' }, [
      this.crearResumen('Total general', formatearMoneda(totalServicios + totalCombustible, moneda)),
      this.crearResumen('Servicios', formatearMoneda(totalServicios, moneda)),
      this.crearResumen('Combustible', formatearMoneda(totalCombustible, moneda))
    ]));
    this.zonaLista.appendChild(lista);
  }

  crearResumen(etiqueta, valor) {
    return crearNodo('div', { clases: 'summary-card' }, [
      crearNodo('span', { clases: 'summary-label', texto: etiqueta }),
      crearNodo('strong', { clases: 'summary-value', texto: valor })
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
    this.servicios = [];
    this.cargas = [];
    this.vehiculos = [];
  }
}
