// Vista #fuel: cargas, totales del periodo y rendimiento tanque a tanque.
class CombustibleView {
  constructor(contenedor, preferencias = {}) {
    this.contenedor = contenedor;
    this.preferencias = preferencias;
    this.cargas = [];
    this.vehiculos = [];
    this.rendimientos = new Map();
    this.filtros = { vehicleId: '', desde: '', hasta: '' };
    this.pagina = 1;
    this.tamanoPagina = 6;
    this.claveFiltros = '';
    this.seccionActiva = 'listado';
    this.vehiculosPorId = new Map();
    this.elemento = null;
    this.zonaLista = null;
    this.estado = null;
    this.toast = new Toast();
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
      eventos: { click: () => this.abrirFormulario(null) }
    }, ['Registrar carga']);

    const barraFiltros = crearNodo('div', { clases: 'filter-bar', atributos: { role: 'search' } }, [
      this.crearSelectVehiculo(),
      this.crearCampoFecha('filtro-carga-desde', 'Desde', (valor) => {
        this.filtros.desde = valor;
        this.renderizarLista();
      }),
      this.crearCampoFecha('filtro-carga-hasta', 'Hasta', (valor) => {
        this.filtros.hasta = valor;
        this.renderizarLista();
      })
    ]);

    this.tabs = new SectionTabs({
      secciones: [
        { id: 'listado', etiqueta: 'Cargas' },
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
      }, ['← Volver a las cargas'])
    ]);

    this.zonaLista = crearNodo('div', {
      clases: 'view-content view-section',
      atributos: { 'data-seccion': 'listado' }
    });

    this.elemento = crearNodo('section', { clases: 'view' }, [
      crearNodo('header', { clases: 'view-header' }, [
        crearNodo('div', {}, [
          crearNodo('h1', { clases: 'view-title', texto: 'Combustible' }),
          crearNodo('p', { clases: 'view-subtitle', texto: 'Cargas, totales del período y rendimiento tanque a tanque.' })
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

  crearSelectVehiculo() {
    const select = crearNodo('select', {
      clases: 'field-input',
      atributos: { id: 'filtro-carga-vehiculo' },
      eventos: {
        change: (evento) => {
          this.filtros.vehicleId = evento.target.value;
          this.renderizarLista();
        }
      }
    }, [crearNodo('option', { atributos: { value: '' }, texto: 'Todos los vehículos' })]);

    return crearNodo('div', { clases: 'filter-field' }, [
      crearNodo('label', { clases: 'field-label sr-only', atributos: { for: 'filtro-carga-vehiculo' }, texto: 'Vehículo' }),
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
    this.estado = new LoadingState({ mensaje: 'Cargando cargas…' }).mount(this.zonaLista);

    try {
      const [cargas, vehiculos] = await Promise.all([
        CombustibleRepo.listar(),
        VehiculosRepo.listar()
      ]);

      this.cargas = cargas;
      this.vehiculos = vehiculos;
      this.vehiculosPorId = new Map(vehiculos.map((vehiculo) => [vehiculo.id, vehiculo]));
      this.rendimientos = calcularRendimientos(cargas);
      this.cargarFiltroVehiculos();

      this.estado.destroy();
      this.estado = null;
      this.renderizarLista();
    } catch (error) {
      this.estado.destroy();
      this.estado = new ErrorState({
        titulo: 'No se pudieron cargar las cargas',
        mensaje: error.message,
        accion: { etiqueta: 'Reintentar', alHacerClick: () => this.cargar() }
      }).mount(this.zonaLista);
    }
  }

  cargarFiltroVehiculos() {
    const select = this.elemento.querySelector('#filtro-carga-vehiculo');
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
    return this.cargas.filter((carga) => {
      if (filtros.vehicleId && Number(carga.vehicleId) !== Number(filtros.vehicleId)) return false;
      const dia = String(carga.date || '').slice(0, 10);
      if (filtros.desde && dia < filtros.desde) return false;
      if (filtros.hasta && dia > filtros.hasta) return false;
      return true;
    });
  }

  renderizarLista() {
    this.destruirEstado();
    limpiarNodo(this.zonaLista);

    if (!this.cargas.length) {
      this.estado = new EmptyState({
        titulo: 'Todavía no hay cargas',
        mensaje: 'Registrá tu primera carga para empezar a calcular el rendimiento.',
        accion: { etiqueta: 'Registrar carga', alHacerClick: () => this.abrirFormulario(null) }
      }).mount(this.zonaLista);
      return;
    }

    const claveFiltros = JSON.stringify(this.filtros);
    if (this.claveFiltros !== claveFiltros) {
      this.pagina = 1;
      this.claveFiltros = claveFiltros;
    }

    const visibles = this.filtrar();
    const resumen = calcularResumenCargas(visibles, this.rendimientos);
    const moneda = this.preferencias.moneda || 'USD';
    const unidad = this.preferencias.unidad || 'km';

    this.zonaLista.appendChild(crearNodo('div', { clases: 'summary-grid' }, [
      this.crearResumen('Litros', formatearNumero(resumen.litros, 2)),
      this.crearResumen('Costo', formatearMoneda(resumen.costo, moneda)),
      this.crearResumen('Rendimiento promedio', this.formatearRendimiento(resumen.rendimiento))
    ]));

    if (!visibles.length) {
      this.estado = new EmptyState({
        titulo: 'Sin resultados',
        mensaje: 'Ninguna carga coincide con los filtros aplicados.'
      }).mount(this.zonaLista);
      return;
    }

    const totalPaginas = Math.max(1, Math.ceil(visibles.length / this.tamanoPagina));
    if (this.pagina > totalPaginas) this.pagina = totalPaginas;
    const inicio = (this.pagina - 1) * this.tamanoPagina;
    const paginaItems = visibles.slice(inicio, inicio + this.tamanoPagina);

    const lista = crearNodo('ul', { clases: 'service-list' });

    paginaItems.forEach((carga) => {
      const vehiculo = this.vehiculosPorId.get(carga.vehicleId);
      const punto = this.rendimientos.get(Number(carga.id));

      lista.appendChild(crearNodo('li', { clases: 'service-row' }, [
        crearNodo('div', { clases: 'service-row-main' }, [
          crearNodo('div', { clases: 'service-row-heading' }, [
            crearNodo('span', {
              clases: ['badge', carga.fullTank ? 'badge--success' : 'badge--muted'],
              texto: carga.fullTank ? 'Tanque lleno' : 'Parcial'
            }),
            crearNodo('strong', {
              clases: 'service-row-title',
              texto: `${formatearNumero(carga.liters, 2)} L · ${formatearMoneda(carga.totalCost, moneda)}`
            })
          ]),
          crearNodo('p', {
            clases: 'record-meta',
            texto: [
              formatearFecha(carga.date, this.preferencias.formatoFecha),
              vehiculo ? vehiculo.alias : 'Vehículo eliminado',
              formatearDistancia(carga.odometer, unidad),
              carga.station || 'Sin estación'
            ].join(' · ')
          })
        ]),
        crearNodo('div', { clases: 'service-row-side' }, [
          crearNodo('span', {
            clases: ['fuel-economy', punto ? 'fuel-economy--value' : ''],
            texto: this.formatearRendimiento(punto ? punto.rendimiento : null)
          }),
          crearNodo('button', {
            clases: 'btn btn--ghost btn--sm',
            atributos: { type: 'button' },
            eventos: { click: () => this.abrirFormulario(carga) }
          }, ['Editar']),
          crearNodo('button', {
            clases: 'btn btn--ghost btn--sm btn--danger',
            atributos: { type: 'button' },
            eventos: { click: () => this.eliminar(carga) }
          }, ['Eliminar'])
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

  crearResumen(etiqueta, valor) {
    return crearNodo('div', { clases: 'summary-card' }, [
      crearNodo('span', { clases: 'summary-label', texto: etiqueta }),
      crearNodo('strong', { clases: 'summary-value', texto: valor })
    ]);
  }

  formatearRendimiento(valor) {
    if (valor === null || valor === undefined || !Number.isFinite(Number(valor))) return '—';
    return `${formatearNumero(valor, 2)} km/l`;
  }

  abrirFormulario(carga) {
    const disponible = this.vehiculos.filter((vehiculo) =>
      vehiculo.active || (carga && Number(vehiculo.id) === Number(carga.vehicleId))
    );

    if (!disponible.length) {
      this.toast.mostrar('No hay vehículos activos para registrar cargas.', 'error');
      return;
    }

    let modal;
    const formulario = new FuelForm({
      carga,
      vehiculos: disponible,
      alEnviar: (form) => this.guardar(form, modal, carga)
    });

    modal = new Modal({
      titulo: carga ? 'Editar carga' : 'Registrar carga',
      contenido: [],
      clase: 'modal--wide',
      acciones: [
        { etiqueta: 'Cancelar', variante: 'secondary', alHacerClick: () => modal.cerrar() },
        {
          etiqueta: carga ? 'Guardar cambios' : 'Registrar carga',
          variante: 'primary',
          alHacerClick: () => formulario.enviar()
        }
      ]
    }).abrir();

    formulario.mount(modal.dialogo.querySelector('.modal-body'));
    formulario.campos.odometer.input.focus();
  }

  async guardar(formulario, modal, carga) {
    const datos = formulario.obtenerDatos();
    const vehiculo = this.vehiculos.find((item) => Number(item.id) === Number(datos.vehicleId));

    if (!formulario.validar({
      odometroVehiculo: vehiculo ? vehiculo.odometer : 0,
      cargaActual: carga
    })) {
      formulario.enfocarPrimerError();
      return;
    }

    const boton = modal.dialogo.querySelector('.modal-actions .btn--primary');
    const textoOriginal = boton ? boton.textContent : '';
    formulario.establecerGuardando(true);
    if (boton) {
      boton.disabled = true;
      boton.textContent = 'Guardando…';
    }

    try {
      if (carga) {
        await CombustibleRepo.actualizar(carga.id, datos);
      } else {
        await CombustibleRepo.crear(datos);
      }
      modal.cerrar();
      this.toast.mostrar(carga ? 'Carga actualizada.' : 'Carga registrada.', 'success');
      await this.cargar();
    } catch (error) {
      formulario.establecerGuardando(false);
      if (boton) {
        boton.disabled = false;
        boton.textContent = textoOriginal;
      }
      this.toast.mostrar(error.message, 'error');
    }
  }

  async eliminar(carga) {
    const confirmado = await new ConfirmDialog({
      titulo: 'Eliminar carga',
      mensaje: 'La carga se borrará de forma permanente.',
      detalle: 'El rendimiento se recalcula sin esta carga.',
      etiquetaConfirmar: 'Eliminar carga'
    }).abrir();

    if (!confirmado) return;

    try {
      await CombustibleRepo.eliminar(carga.id);
      this.toast.mostrar('Carga eliminada.', 'success');
      await this.cargar();
    } catch (error) {
      this.toast.mostrar(error.message, 'error');
    }
  }

  destruirEstado() {
    if (this.estado) this.estado.destroy();
    this.estado = null;
  }

  destroy() {
    this.destruirEstado();
    if (this.toast) this.toast.destroy();
    if (this.elemento) this.elemento.remove();
    this.elemento = null;
    this.zonaLista = null;
    this.cargas = [];
    this.vehiculos = [];
  }
}
