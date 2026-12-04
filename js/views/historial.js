// Vista #history: linea de tiempo unificada
// vista #history con linea de tiempo unificada de servicios y cargas
class HistorialView {
  constructor(contenedor, preferencias = {}) {
    this.contenedor = contenedor;
    this.preferencias = preferencias;
    this.elemento = null;
    this.estadoActual = null;
    this.vehiculos = [];
    this.registros = [];
    this.pagina = 1;
    this.porPagina = 6;
    this.claveFiltros = '';
    this.seccionActiva = 'registros';
    this.filtros = {
      vehiculoId: 'all',
      tipo: 'all',
      desde: '',
      hasta: '',
      texto: ''
    };
  }

  async mount() {
    limpiarNodo(this.contenedor);

    this.elemento = crearNodo('section', { clases: 'view' }, [
      crearNodo('header', { clases: 'view-header' }, [
        crearNodo('div', {}, [
          crearNodo('h1', { clases: 'view-title', texto: 'Historial' }),
          crearNodo('p', { clases: 'view-subtitle', texto: 'Servicios y combustible en una línea de tiempo.' })
        ])
      ]),
      crearNodo('div', { clases: 'view-content' })
    ]);

    this.contenedor.appendChild(this.elemento);
    await this.cargarDatos();
    return this;
  }

  // carga vehiculos, servicios, repuestos y cargas en paralelo
  async cargarDatos() {
    const zonaContenido = this.elemento.querySelector('.view-content');
    limpiarNodo(zonaContenido);
    this.estadoActual = new LoadingState({ mensaje: 'Cargando historial...' }).mount(zonaContenido);

    try {
      const [vehiculos, servicios, cargas, repuestos] = await Promise.all([
        VehiculosRepo.listar(),
        ServiciosRepo.listar(),
        CombustibleRepo.listar(),
        AppDatabase.getAll('parts')
      ]);

      this.vehiculos = vehiculos;
      this.registros = this.unificarRegistros(vehiculos, servicios, cargas, repuestos);
      this.render();
    } catch (error) {
      limpiarNodo(zonaContenido);
      this.estadoActual = new ErrorState({
        titulo: 'Error al cargar el historial',
        mensaje: error.message || 'No se pudieron obtener los registros.',
        alReintentar: () => this.cargarDatos()
      }).mount(zonaContenido);
    }
  }

  // combina servicios y cargas en una sola lista ordenada
  unificarRegistros(vehiculos, servicios, cargas, repuestos) {
    const mapaVehiculos = new Map(vehiculos.map((v) => [Number(v.id), v]));
    const mapaRepuestos = new Map(repuestos.map((r) => [Number(r.id), r]));

    const itemsServicios = servicios.map((s) => {
      const vehiculo = mapaVehiculos.get(Number(s.vehicleId));
      const listaRepuestos = (s.partIds || [])
        .map((id) => mapaRepuestos.get(Number(id)))
        .filter(Boolean);
      const pendiente = s.status === 'pending';
      const costoReal = calcularCostoServicio(s, mapaRepuestos);

      return {
        kind: 'service',
        id: s.id,
        vehicleId: Number(s.vehicleId),
        vehiculoNombre: vehiculo ? `${vehiculo.alias} (${vehiculo.brand} ${vehiculo.model})` : 'Vehículo eliminado',
        date: s.date || '',
        createdAt: s.createdAt || '',
        odometer: s.odometer,
        pending: pendiente,
        costoVisual: pendiente ? 0 : costoReal,
        costoOriginal: costoReal,
        titulo: s.description || (s.type === 'repair' ? 'Reparación general' : 'Mantenimiento general'),
        subtipo: s.type === 'repair' ? 'Reparación' : 'Mantenimiento',
        categoria: s.category || 'General',
        lugar: s.shop || '',
        notas: s.notes || '',
        repuestos: listaRepuestos
      };
    });

    const itemsCargas = cargas.map((c) => {
      const vehiculo = mapaVehiculos.get(Number(c.vehicleId));
      return {
        kind: 'fuel',
        id: c.id,
        vehicleId: Number(c.vehicleId),
        vehiculoNombre: vehiculo ? `${vehiculo.alias} (${vehiculo.brand} ${vehiculo.model})` : 'Vehículo eliminado',
        date: c.date || '',
        createdAt: c.createdAt || '',
        odometer: c.odometer,
        pending: false,
        costoVisual: Number(c.totalCost || 0),
        costoOriginal: Number(c.totalCost || 0),
        titulo: `Carga de ${formatearNumero(c.liters, 2)} L${c.fullTank ? ' (Tanque lleno)' : ' (Parcial)'}`,
        subtipo: 'Combustible',
        categoria: 'Combustible',
        lugar: c.station || '',
        notas: c.notes || '',
        repuestos: []
      };
    });

    return [...itemsServicios, ...itemsCargas].sort((a, b) => {
      const porFecha = String(b.date).localeCompare(String(a.date));
      return porFecha !== 0 ? porFecha : String(b.createdAt).localeCompare(String(a.createdAt));
    });
  }

  // filtra por vehiculo, tipo, rango inclusivo y texto
  obtenerFiltrados() {
    const termino = this.filtros.texto.trim().toLowerCase();

    return this.registros.filter((item) => {
      if (this.filtros.vehiculoId !== 'all' && item.vehicleId !== Number(this.filtros.vehiculoId)) {
        return false;
      }
      if (this.filtros.tipo !== 'all' && item.kind !== this.filtros.tipo) {
        return false;
      }
      const soloFecha = String(item.date).slice(0, 10);
      if (this.filtros.desde && soloFecha < this.filtros.desde) return false;
      if (this.filtros.hasta && soloFecha > this.filtros.hasta) return false;

      if (termino) {
        const bolsa = `${item.titulo} ${item.lugar} ${item.notas} ${item.categoria}`.toLowerCase();
        if (!bolsa.includes(termino)) return false;
      }
      return true;
    });
  }

  // construye las tarjetas de totales del periodo
  crearTotales(filtrados) {
    const moneda = this.preferencias.moneda || 'USD';
    let totalServicios = 0;
    let totalCombustible = 0;

    filtrados.forEach((item) => {
      if (item.kind === 'service') totalServicios += item.costoVisual;
      if (item.kind === 'fuel') totalCombustible += item.costoVisual;
    });

    const totalGeneral = Math.round((totalServicios + totalCombustible) * 100) / 100;

    return crearNodo('section', { clases: 'history-summary', atributos: { 'aria-label': 'Totales del período' } }, [
      this.crearTarjetaKpi('Total general', formatearMoneda(totalGeneral, moneda)),
      this.crearTarjetaKpi('Servicios completados', formatearMoneda(totalServicios, moneda)),
      this.crearTarjetaKpi('Combustible', formatearMoneda(totalCombustible, moneda))
    ]);
  }

  crearTarjetaKpi(etiqueta, valor) {
    return crearNodo('article', { clases: 'history-kpi' }, [
      crearNodo('span', { clases: 'history-kpi-label', texto: etiqueta }),
      crearNodo('strong', { clases: 'history-kpi-value', texto: valor })
    ]);
  }

  // construye la barra de filtros con etiquetas accesibles
  crearBarraFiltros() {
    const selectVehiculo = crearNodo('select', { atributos: { id: 'hist-vehiculo' } }, [
      crearNodo('option', { atributos: { value: 'all' }, texto: 'Todos los vehículos' }),
      ...this.vehiculos.map((v) =>
        crearNodo('option', {
          atributos: { value: String(v.id), ...(this.filtros.vehiculoId === String(v.id) ? { selected: 'selected' } : {}) },
          texto: `${v.alias} — ${v.brand} ${v.model}${v.active === false ? ' (Archivado)' : ''}`
        })
      )
    ]);

    const selectTipo = crearNodo('select', { atributos: { id: 'hist-tipo' } }, [
      crearNodo('option', { atributos: { value: 'all', ...(this.filtros.tipo === 'all' ? { selected: 'selected' } : {}) }, texto: 'Todos los tipos' }),
      crearNodo('option', { atributos: { value: 'service', ...(this.filtros.tipo === 'service' ? { selected: 'selected' } : {}) }, texto: 'Servicios' }),
      crearNodo('option', { atributos: { value: 'fuel', ...(this.filtros.tipo === 'fuel' ? { selected: 'selected' } : {}) }, texto: 'Combustible' })
    ]);

    const inputDesde = crearNodo('input', {
      atributos: { id: 'hist-desde', type: 'date', value: this.filtros.desde }
    });
    const inputHasta = crearNodo('input', {
      atributos: { id: 'hist-hasta', type: 'date', value: this.filtros.hasta }
    });
    const inputTexto = crearNodo('input', {
      atributos: {
        id: 'hist-texto',
        type: 'search',
        placeholder: 'Descripción, taller, estación o notas...',
        value: this.filtros.texto
      }
    });

    const btnLimpiar = crearNodo('button', {
      clases: 'btn btn--secondary',
      atributos: { type: 'button' },
      texto: 'Limpiar'
    });

    selectVehiculo.addEventListener('change', (e) => {
      this.filtros.vehiculoId = e.target.value;
      this.pagina = 1;
      this.render();
    });
    selectTipo.addEventListener('change', (e) => {
      this.filtros.tipo = e.target.value;
      this.pagina = 1;
      this.render();
    });
    inputDesde.addEventListener('change', (e) => {
      this.filtros.desde = e.target.value;
      this.pagina = 1;
      this.render();
    });
    inputHasta.addEventListener('change', (e) => {
      this.filtros.hasta = e.target.value;
      this.pagina = 1;
      this.render();
    });
    inputTexto.addEventListener('input', (e) => {
      this.filtros.texto = e.target.value;
      this.pagina = 1;
      this.render();
    });
    btnLimpiar.addEventListener('click', () => {
      this.filtros = { vehiculoId: 'all', tipo: 'all', desde: '', hasta: '', texto: '' };
      this.pagina = 1;
      this.render();
    });

    return crearNodo('form', { clases: 'history-filters', eventos: { submit: (e) => e.preventDefault() } }, [
      crearNodo('div', { clases: 'history-field' }, [
        crearNodo('label', { atributos: { for: 'hist-vehiculo' }, texto: 'Vehículo' }),
        selectVehiculo
      ]),
      crearNodo('div', { clases: 'history-field' }, [
        crearNodo('label', { atributos: { for: 'hist-tipo' }, texto: 'Tipo de registro' }),
        selectTipo
      ]),
      crearNodo('div', { clases: 'history-field' }, [
        crearNodo('label', { atributos: { for: 'hist-desde' }, texto: 'Desde' }),
        inputDesde
      ]),
      crearNodo('div', { clases: 'history-field' }, [
        crearNodo('label', { atributos: { for: 'hist-hasta' }, texto: 'Hasta' }),
        inputHasta
      ]),
      crearNodo('div', { clases: 'history-field history-field--wide' }, [
        crearNodo('label', { atributos: { for: 'hist-texto' }, texto: 'Buscar' }),
        inputTexto
      ]),
      crearNodo('div', { clases: 'history-actions' }, [btnLimpiar])
    ]);
  }

  // construye una tarjeta individual de la linea de tiempo
  crearTarjetaRegistro(item) {
    const moneda = this.preferencias.moneda || 'USD';
    const unidad = this.preferencias.unidad || 'km';
    const formatoFecha = this.preferencias.formatoFecha || 'dd/mm/yyyy';
    const esCombustible = item.kind === 'fuel';

    const badges = [
      crearNodo('span', {
        clases: esCombustible ? 'history-badge history-badge--fuel' : 'history-badge',
        texto: esCombustible ? 'Combustible' : 'Servicio'
      }),
      crearNodo('span', { texto: `${formatearFecha(item.date, formatoFecha)} · ${String(item.date).slice(11, 16) || ''}` })
    ];

    if (item.pending) {
      badges.push(crearNodo('span', { clases: 'history-badge history-badge--pending', texto: 'Pendiente (no suma)' }));
    }

    const textoCosto = item.pending
      ? `${formatearMoneda(0, moneda)} (est. ${formatearMoneda(item.costoOriginal, moneda)})`
      : formatearMoneda(item.costoVisual, moneda);

    const meta = [
      crearNodo('span', { texto: `Vehículo: ${item.vehiculoNombre}` }),
      crearNodo('span', { texto: `Odómetro: ${formatearDistancia(item.odometer, unidad)}` })
    ];

    if (!esCombustible) {
      meta.push(crearNodo('span', { texto: `Tipo: ${item.subtipo} · ${item.categoria}` }));
    }
    if (item.lugar) {
      meta.push(crearNodo('span', { texto: `${esCombustible ? 'Estación' : 'Taller'}: ${item.lugar}` }));
    }

    const hijos = [
      crearNodo('div', { clases: 'history-item-top' }, [
        crearNodo('div', { clases: 'history-badges' }, badges),
        crearNodo('span', { clases: 'history-cost', texto: textoCosto })
      ]),
      crearNodo('p', { clases: 'history-title', texto: item.titulo }),
      crearNodo('div', { clases: 'history-meta' }, meta)
    ];

    if (item.notas) {
      hijos.push(crearNodo('p', { clases: 'history-parts', texto: `Notas: ${item.notas}` }));
    }

    if (item.repuestos.length > 0) {
      const resumenRepuestos = item.repuestos
        .map((r) => `${r.name} (${formatearMoneda(r.totalCost, moneda)})`)
        .join(', ');
      hijos.push(crearNodo('div', { clases: 'history-parts', texto: `Repuestos asociados: ${resumenRepuestos}` }));
    }

    return crearNodo('article', { clases: esCombustible ? 'history-item history-item--fuel' : 'history-item' }, hijos);
  }

  render() {
    const zonaContenido = this.elemento.querySelector('.view-content');
    limpiarNodo(zonaContenido);

    const claveFiltros = JSON.stringify(this.filtros);
    if (this.claveFiltros !== claveFiltros) {
      this.pagina = 1;
      this.claveFiltros = claveFiltros;
    }

    const filtrados = this.obtenerFiltrados();

    this.tabs = new SectionTabs({
      secciones: [
        { id: 'registros', etiqueta: 'Registros' },
        { id: 'totales', etiqueta: 'Totales' },
        { id: 'filtros', etiqueta: 'Filtros' }
      ],
      activa: this.seccionActiva,
      siempre: true,
      alCambiar: (id) => this.aplicarSeccion(id)
    });
    zonaContenido.appendChild(this.tabs.nodo);

    const botonVolver = () => crearNodo('button', {
      clases: 'btn btn--ghost btn--sm section-back',
      atributos: { type: 'button' },
      eventos: { click: () => this.tabs.seleccionar('registros') }
    }, ['← Volver a registros']);

    const seccionTotales = crearNodo('div', {
      clases: 'view-section',
      atributos: { 'data-seccion': 'totales' }
    }, [this.crearTotales(filtrados), botonVolver()]);

    const seccionFiltros = crearNodo('div', {
      clases: 'view-section',
      atributos: { 'data-seccion': 'filtros' }
    }, [this.crearBarraFiltros(), botonVolver()]);

    const seccionRegistros = crearNodo('div', {
      clases: 'view-section',
      atributos: { 'data-seccion': 'registros' }
    });

    zonaContenido.append(seccionTotales, seccionFiltros, seccionRegistros);

    if (filtrados.length === 0) {
      this.estadoActual = new EmptyState({
        titulo: 'Sin registros en el historial',
        mensaje: 'No hay servicios ni cargas de combustible que coincidan con los filtros seleccionados.'
      }).mount(seccionRegistros);
      this.aplicarSeccion(this.seccionActiva);
      return;
    }

    const totalPaginas = Math.max(1, Math.ceil(filtrados.length / this.porPagina));
    if (this.pagina > totalPaginas) this.pagina = totalPaginas;
    const inicio = (this.pagina - 1) * this.porPagina;
    const visibles = filtrados.slice(inicio, inicio + this.porPagina);

    const lista = crearNodo(
      'div',
      { clases: 'history-list' },
      visibles.map((item) => this.crearTarjetaRegistro(item))
    );
    seccionRegistros.appendChild(lista);

    if (filtrados.length > this.porPagina) {
      const btnAnterior = crearNodo('button', {
        clases: 'btn btn--secondary',
        atributos: { type: 'button', ...(this.pagina <= 1 ? { disabled: 'disabled' } : {}) },
        texto: 'Anterior'
      });
      const btnSiguiente = crearNodo('button', {
        clases: 'btn btn--secondary',
        atributos: { type: 'button', ...(this.pagina >= totalPaginas ? { disabled: 'disabled' } : {}) },
        texto: 'Siguiente'
      });

      btnAnterior.addEventListener('click', () => {
        if (this.pagina > 1) {
          this.pagina -= 1;
          this.render();
        }
      });
      btnSiguiente.addEventListener('click', () => {
        if (this.pagina < totalPaginas) {
          this.pagina += 1;
          this.render();
        }
      });

      seccionRegistros.appendChild(
        crearNodo('div', { clases: 'history-pagination' }, [
          btnAnterior,
          crearNodo('span', { texto: `Página ${this.pagina} de ${totalPaginas} (${filtrados.length} registros)` }),
          btnSiguiente
        ])
      );
    }

    this.aplicarSeccion(this.seccionActiva);
  }

  aplicarSeccion(id) {
    this.seccionActiva = id;
    this.elemento.querySelectorAll('.view-section').forEach((seccion) => {
      seccion.classList.toggle('is-active', seccion.dataset.seccion === id);
    });
  }

  destroy() {
    if (this.estadoActual && this.estadoActual.destroy) this.estadoActual.destroy();
    if (this.elemento) this.elemento.remove();
    this.estadoActual = null;
    this.elemento = null;
  }
}