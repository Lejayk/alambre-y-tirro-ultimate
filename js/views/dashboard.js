// Vista #dashboard: indicadores, graficos y ultimos registros del periodo.
class DashboardView {
  constructor(contenedor, preferencias = {}, alGuardarFiltros = null) {
    this.contenedor = contenedor;
    this.preferencias = preferencias;
    this.alGuardarFiltros = alGuardarFiltros;
    this.periodo = preferencias.dashboardPeriod || 'month';
    this.vehicleId = preferencias.dashboardVehicleId === 'all'
      ? ''
      : (preferencias.dashboardVehicleId || '');
    this.personalizado = { desde: '', hasta: '' };
    this.vehiculos = [];
    this.servicios = [];
    this.cargas = [];
    this.repuestos = [];
    this.rendimientos = new Map();
    this.elemento = null;
    this.zonaContenido = null;
    this.estado = null;
    this.graficosComponente = null;
    this.seccionActiva = 'indicadores';
    this.fotosPorId = new Map();
    this.heroFotoUrl = null;
    this.vehiculosPorId = new Map();

    const hoy = new Date();
    this.personalizado.desde = fechaIsoDia(new Date(hoy.getFullYear(), hoy.getMonth(), 1));
    this.personalizado.hasta = fechaIsoDia(new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0));
  }

  async mount() {
    limpiarNodo(this.contenedor);
    this.render();
    await this.cargar();
    return this;
  }

  render() {
    this.elemento = crearNodo('section', { clases: 'view view--dashboard' }, [
      crearNodo('header', { clases: 'view-header' }, [
        crearNodo('div', {}, [
          crearNodo('h1', { clases: 'view-title', texto: 'Resumen' }),
          crearNodo('p', {
            clases: 'view-subtitle',
            texto: 'Gastos, kilómetros y rendimiento del período seleccionado.'
          })
        ]),
        this.crearFiltros()
      ]),
      this.zonaCarousel = crearNodo('div', {
        clases: 'dash-carousel',
        atributos: { 'aria-label': 'Selección de vehículos' }
      }),
      this.zonaContenido = crearNodo('div', { clases: 'view-content' })
    ]);

    this.contenedor.appendChild(this.elemento);
  }

  crearFiltros() {
    const selectorPeriodo = crearNodo('select', {
      clases: 'field-input',
      atributos: { id: 'dash-periodo', 'aria-label': 'Período' },
      eventos: {
        change: (evento) => {
          this.periodo = evento.target.value;
          this.actualizarVisibilidadFechas();
          this.guardarFiltros();
          this.renderContenido();
        }
      }
    }, TIPOS_PERIODO.map((tipo) => crearNodo('option', {
      atributos: { value: tipo.valor },
      texto: tipo.etiqueta
    })));
    selectorPeriodo.value = this.periodo;

    const desde = crearNodo('input', {
      clases: 'field-input',
      atributos: { id: 'dash-desde', type: 'date', 'aria-label': 'Desde' },
      eventos: {
        change: (evento) => {
          this.personalizado.desde = evento.target.value;
          this.renderContenido();
        }
      }
    });
    desde.value = this.personalizado.desde;

    const hasta = crearNodo('input', {
      clases: 'field-input',
      atributos: { id: 'dash-hasta', type: 'date', 'aria-label': 'Hasta' },
      eventos: {
        change: (evento) => {
          this.personalizado.hasta = evento.target.value;
          this.renderContenido();
        }
      }
    });
    hasta.value = this.personalizado.hasta;

    this.rangoPersonalizado = crearNodo('div', { clases: 'dash-dates' }, [
      crearNodo('label', { clases: 'field-label sr-only', atributos: { for: 'dash-desde' }, texto: 'Desde' }),
      desde,
      crearNodo('span', { clases: 'dash-dates-sep', texto: '→' }),
      crearNodo('label', { clases: 'field-label sr-only', atributos: { for: 'dash-hasta' }, texto: 'Hasta' }),
      hasta
    ]);

    this.filtrosNodo = crearNodo('div', { clases: 'dash-filters' }, [
      selectorPeriodo,
      this.rangoPersonalizado
    ]);

    this.actualizarVisibilidadFechas();
    return this.filtrosNodo;
  }

  actualizarVisibilidadFechas() {
    if (!this.rangoPersonalizado) return;
    this.rangoPersonalizado.classList.toggle('dash-dates--visible', this.periodo === 'custom');
  }

  guardarFiltros() {
    if (typeof this.alGuardarFiltros === 'function') {
      this.alGuardarFiltros({ periodo: this.periodo, vehicleId: this.vehicleId || 'all' });
    }
  }

  async cargar() {
    this.destruirEstado();
    limpiarNodo(this.zonaContenido);
    this.estado = new LoadingState({ mensaje: 'Calculando el resumen…' }).mount(this.zonaContenido);

    try {
      const [servicios, cargas, repuestos, vehiculos, fotos] = await Promise.all([
        ServiciosRepo.listar(),
        CombustibleRepo.listar(),
        RepuestosRepo.listar(),
        VehiculosRepo.listar(),
        FotosVehiculosRepo.listarTodas()
      ]);

      this.servicios = servicios;
      this.cargas = cargas;
      this.repuestos = repuestos;
      this.vehiculos = vehiculos;
      this.fotosPorId = fotos;
      this.rendimientos = calcularRendimientos(cargas);
      this.vehiculosPorId = new Map(vehiculos.map((vehiculo) => [vehiculo.id, vehiculo]));

      this.renderCarousel();
      this.estado.destroy();
      this.estado = null;
      this.renderContenido();
    } catch (error) {
      this.estado.destroy();
      this.estado = new ErrorState({
        titulo: 'No se pudo calcular el resumen',
        mensaje: error.message,
        accion: { etiqueta: 'Reintentar', alHacerClick: () => this.cargar() }
      }).mount(this.zonaContenido);
    }
  }

  renderCarousel() {
    if (!this.zonaCarousel) return;
    limpiarNodo(this.zonaCarousel);

    const anterior = crearNodo('button', {
      clases: 'dash-carousel-btn',
      atributos: { type: 'button', 'aria-label': 'Vehículos anteriores' },
      eventos: { click: () => this.desplazarCarousel(-1) }
    }, ['‹']);

    const siguiente = crearNodo('button', {
      clases: 'dash-carousel-btn',
      atributos: { type: 'button', 'aria-label': 'Vehículos siguientes' },
      eventos: { click: () => this.desplazarCarousel(1) }
    }, ['›']);

    const pills = crearNodo('div', {
      clases: 'dash-carousel-pills',
      atributos: { role: 'tablist', 'aria-label': 'Vehículos' }
    });

    const opciones = [{ id: '', alias: 'Todos' }].concat(
      this.vehiculos.map((vehiculo) => ({ id: String(vehiculo.id), alias: vehiculo.alias }))
    );

    opciones.forEach((opcion) => {
      const activa = opcion.id === (this.vehicleId || '');
      pills.appendChild(crearNodo('button', {
        clases: ['dash-pill', activa ? 'is-active' : ''].filter(Boolean),
        atributos: {
          type: 'button',
          role: 'tab',
          'aria-selected': String(activa)
        },
        eventos: { click: () => this.seleccionarVehiculo(opcion.id) }
      }, [opcion.alias]));
    });

    this.zonaCarousel.append(anterior, pills, siguiente);
  }

  desplazarCarousel(direccion) {
    const pills = this.zonaCarousel && this.zonaCarousel.querySelector('.dash-carousel-pills');
    if (pills) pills.scrollBy({ left: direccion * 180, behavior: 'smooth' });
  }

  seleccionarVehiculo(id) {
    this.vehicleId = id;
    this.guardarFiltros();
    this.renderCarousel();
    this.renderContenido();
  }

  renderContenido() {
    this.destruirGraficos();
    this.destruirEstado();
    if (this.heroFotoUrl) {
      URL.revokeObjectURL(this.heroFotoUrl);
      this.heroFotoUrl = null;
    }
    limpiarNodo(this.zonaContenido);

    if (!this.vehiculos.length) {
      this.estado = new EmptyState({
        titulo: 'Todavía no hay vehículos',
        mensaje: 'Agregá tu primer vehículo para ver gastos e indicadores.',
        accion: { etiqueta: 'Agregar vehículo', alHacerClick: () => { window.location.hash = '#vehicles'; } }
      }).mount(this.zonaContenido);
      return;
    }

    const rango = rangoPeriodo(this.periodo, new Date(), this.personalizado);
    const indicadores = calcularIndicadores(
      { servicios: this.servicios, cargas: this.cargas, repuestos: this.repuestos, vehiculos: this.vehiculos },
      { desde: rango.desde, hasta: rango.hasta, vehicleId: this.vehicleId }
    );

    this.tabs = new SectionTabs({
      secciones: [
        { id: 'indicadores', etiqueta: 'Indicadores' },
        { id: 'registros', etiqueta: 'Registros' }
      ],
      activa: this.seccionActiva,
      siempre: true,
      alCambiar: (id) => this.aplicarSeccion(id)
    });
    this.zonaContenido.appendChild(this.tabs.nodo);

    const zonaGraficos = crearNodo('div', { clases: 'dash-charts' });

    const seccionIndicadores = crearNodo('div', {
      clases: 'view-section',
      atributos: { 'data-seccion': 'indicadores' }
    }, [
      this.crearIndicadores(indicadores, rango),
      zonaGraficos
    ]);

    const seccionRegistros = crearNodo('div', {
      clases: 'view-section',
      atributos: { 'data-seccion': 'registros' }
    }, [
      crearNodo('button', {
        clases: 'btn btn--ghost btn--sm section-back',
        atributos: { type: 'button' },
        eventos: { click: () => this.tabs.seleccionar('indicadores') }
      }, ['← Volver a indicadores']),
      this.crearRecientes(indicadores)
    ]);

    this.zonaContenido.append(seccionIndicadores, seccionRegistros);

    // Primero se muestra la seccion: Chart.js mide el lienzo al crearlo.
    this.aplicarSeccion(this.seccionActiva);

    this.graficosComponente = new DashboardCharts({
      indicadores,
      rango,
      vehiculos: this.vehiculos,
      servicios: this.servicios,
      cargas: this.cargas,
      rendimientos: this.rendimientos,
      preferencias: this.preferencias,
      vehicleId: this.vehicleId
    }).mount(zonaGraficos);

    if (this.seccionActiva === 'indicadores') {
      this.graficosComponente.redimensionar();
    }
  }

  aplicarSeccion(id) {
    this.seccionActiva = id;
    if (!this.zonaContenido) return;

    this.zonaContenido.querySelectorAll('.view-section').forEach((seccion) => {
      seccion.classList.toggle('is-active', seccion.dataset.seccion === id);
    });

    if (id === 'indicadores' && this.graficosComponente) {
      requestAnimationFrame(() => {
        if (this.graficosComponente) this.graficosComponente.redimensionar();
      });
    }
  }

  crearIndicadores(indicadores, rango) {
    const moneda = this.preferencias.moneda || 'USD';
    const unidad = this.preferencias.unidad || 'km';

    const kmTexto = indicadores.km === null
      ? '—'
      : formatearDistancia(indicadores.km, unidad);

    const costoPorKm = indicadores.costoPorKm;
    const costoTexto = costoPorKm === null
      ? '—'
      : formatearMoneda(unidad === 'mi' ? costoPorKm * 1.609344 : costoPorKm, moneda);

    const kpis = crearNodo('div', { clases: 'kpi-grid' }, [
      this.crearKpi('Gasto total', formatearMoneda(indicadores.total, moneda), 'Servicios completados + combustible'),
      this.crearKpi('Combustible', `${formatearNumero(indicadores.litros, 2)} L`, formatearMoneda(indicadores.gastoCombustible, moneda)),
      this.crearKpi('Kilómetros recorridos', kmTexto, 'Última lectura del período'),
      this.crearKpi(unidad === 'mi' ? 'Costo por milla' : 'Costo por kilómetro', costoTexto, 'Gasto total ÷ distancia')
    ]);

    const banda = crearNodo('div', { clases: 'dash-band' }, [
      this.crearDatoBanda('Mantenimiento', formatearMoneda(indicadores.gastoMantenimiento, moneda)),
      this.crearDatoBanda('Reparación', formatearMoneda(indicadores.gastoReparacion, moneda)),
      this.crearDatoBanda('Repuestos pendientes', formatearMoneda(indicadores.totalPendientes, moneda), 'Informativo'),
      this.crearDatoBanda('Repuestos asociados', formatearMoneda(indicadores.totalAsociados, moneda), 'Informativo'),
      this.crearDatoBanda(
        'Mayor gasto del período',
        indicadores.top ? indicadores.top.alias : '—',
        indicadores.top ? formatearMoneda(indicadores.top.gasto, moneda) : ''
      )
    ]);

    const rangoTexto = crearNodo('p', {
      clases: 'dash-rango',
      texto: `Período: ${formatearFecha(rango.desde, this.preferencias.formatoFecha)} — ${formatearFecha(rango.hasta, this.preferencias.formatoFecha)}`
    });

    const izquierda = crearNodo('div', { clases: 'dash-left' }, [rangoTexto, kpis, banda]);
    const hero = this.crearHero(indicadores, unidad);

    return crearNodo('div', { clases: 'dash-resumen' }, [
      crearNodo('div', { clases: 'dash-top' }, [izquierda, hero])
    ]);
  }

  crearHero(indicadores, unidad) {
    let hero = null;

    if (this.vehicleId) {
      hero = this.vehiculos.find((vehiculo) => Number(vehiculo.id) === Number(this.vehicleId)) || null;
    } else if (indicadores.top) {
      hero = this.vehiculos.find((vehiculo) => Number(vehiculo.id) === Number(indicadores.top.id)) || null;
    }
    if (!hero) hero = this.vehiculos[0] || null;
    if (!hero) return null;

    const foto = this.fotosPorId.get(Number(hero.id));
    let src = `./assets/vehicles/${imagenPorTipo(hero.type)}`;
    if (foto) {
      this.heroFotoUrl = URL.createObjectURL(foto.blob);
      src = this.heroFotoUrl;
    }

    return crearNodo('aside', { clases: 'dash-hero' }, [
      crearNodo('img', {
        clases: 'dash-hero-photo',
        atributos: {
          src,
          alt: `${hero.brand} ${hero.model} ${hero.year}`,
          loading: 'lazy'
        }
      }),
      crearNodo('div', { clases: 'dash-hero-info' }, [
        crearNodo('strong', {
          clases: 'dash-hero-title',
          texto: `${hero.brand} ${hero.model} ${hero.year}`
        }),
        crearNodo('span', {
          clases: ['badge', hero.active ? 'badge--success' : 'badge--muted'],
          texto: hero.active ? 'Activo' : 'Archivado'
        }),
        crearNodo('span', {
          clases: 'record-meta',
          texto: `${hero.alias} · ${formatearDistancia(hero.odometer, unidad)}`
        })
      ])
    ]);
  }

  crearKpi(etiqueta, valor, nota) {
    return crearNodo('div', { clases: 'kpi-card' }, [
      crearNodo('span', { clases: 'kpi-label', texto: etiqueta }),
      crearNodo('strong', { clases: 'kpi-value', texto: valor }),
      nota ? crearNodo('span', { clases: 'kpi-note', texto: nota }) : null
    ]);
  }

  crearDatoBanda(etiqueta, valor, nota) {
    return crearNodo('div', { clases: 'dash-band-item' }, [
      crearNodo('span', { clases: 'kpi-label', texto: etiqueta }),
      crearNodo('strong', { clases: 'dash-band-value', texto: valor }),
      nota ? crearNodo('span', { clases: 'kpi-note', texto: nota }) : null
    ]);
  }

  crearRecientes(indicadores) {
    const moneda = this.preferencias.moneda || 'USD';
    const seccion = crearNodo('section', { clases: 'detail-section' }, [
      crearNodo('h2', { clases: 'section-title', texto: 'Últimos 5 registros' })
    ]);

    if (!indicadores.registros.length) {
      seccion.appendChild(crearNodo('p', {
        clases: 'inline-empty',
        texto: 'No hay registros en el período seleccionado.'
      }));
      return seccion;
    }

    const lista = crearNodo('ul', { clases: 'record-list' });

    indicadores.registros.forEach((registro) => {
      const vehiculo = this.vehiculosPorId.get(
        Number(registro.tipo === 'service' ? registro.servicio.vehicleId : registro.carga.vehicleId)
      );

      const esServicio = registro.tipo === 'service';
      const pendiente = esServicio && registro.servicio.status === 'pending';
      const titulo = esServicio
        ? (registro.servicio.description || registro.servicio.category)
        : `${formatearNumero(registro.carga.liters, 2)} L · ${registro.carga.station || 'Carga'}`;
      const monto = pendiente
        ? 'Pendiente'
        : formatearMoneda(
          esServicio
            ? calcularCostoServicio(registro.servicio, indicadores.repuestosPorId)
            : registro.carga.totalCost,
          moneda
        );

      const fila = crearNodo('li', { clases: 'record-item' }, [
        crearNodo('div', { clases: 'record-main' }, [
          crearNodo('span', {
            clases: ['badge', esServicio ? 'badge--muted' : 'badge--warning'],
            texto: esServicio ? 'Servicio' : 'Combustible'
          }),
          crearNodo('strong', { clases: 'record-title', texto: titulo }),
          crearNodo('span', {
            clases: 'record-meta',
            texto: `${formatearFecha(registro.fecha, this.preferencias.formatoFecha)} · ${vehiculo ? vehiculo.alias : 'Vehículo eliminado'}`
          })
        ]),
        crearNodo('span', {
          clases: ['record-amount', pendiente ? 'record-amount--pending' : ''],
          texto: monto
        })
      ]);

      if (esServicio) {
        fila.classList.add('record-item--link');
        fila.addEventListener('click', () => {
          window.location.hash = `#service/${registro.servicio.id}`;
        });
      }

      lista.appendChild(fila);
    });

    seccion.appendChild(lista);
    return seccion;
  }

  destruirGraficos() {
    if (this.graficosComponente) this.graficosComponente.destroy();
    this.graficosComponente = null;
  }

  destruirEstado() {
    if (this.estado) this.estado.destroy();
    this.estado = null;
  }

  destroy() {
    this.destruirGraficos();
    this.destruirEstado();
    if (this.heroFotoUrl) URL.revokeObjectURL(this.heroFotoUrl);
    if (this.elemento) this.elemento.remove();
    this.heroFotoUrl = null;
    this.elemento = null;
    this.zonaContenido = null;
    this.vehiculos = [];
    this.servicios = [];
    this.cargas = [];
    this.repuestos = [];
  }
}
