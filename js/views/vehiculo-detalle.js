// Vista #vehicle/:id: ficha del vehiculo, totales e historial resumido.
class VehiculoDetalleView {
  constructor(contenedor, params = {}, preferencias = {}) {
    this.contenedor = contenedor;
    this.id = Number(params.id);
    this.preferencias = preferencias;
    this.elemento = null;
    this.estado = null;
    this.fotoUrl = null;
  }

  async mount() {
    limpiarNodo(this.contenedor);
    this.elemento = crearNodo('section', { clases: 'view' });
    this.contenedor.appendChild(this.elemento);
    this.estado = new LoadingState({ mensaje: 'Cargando vehículo…' }).mount(this.elemento);

    try {
      const [vehiculo, historial, foto] = await Promise.all([
        VehiculosRepo.obtener(this.id),
        VehiculosRepo.historial(this.id),
        FotosVehiculosRepo.obtener(this.id)
      ]);

      if (!vehiculo) {
        this.estado.destroy();
        this.estado = new ErrorState({
          titulo: 'Vehículo no encontrado',
          mensaje: `No existe un vehículo con el ID ${this.id}.`,
          accion: {
            etiqueta: 'Volver a vehículos',
            alHacerClick: () => { window.location.hash = '#vehicles'; }
          }
        }).mount(this.elemento);
        return this;
      }

      this.estado.destroy();
      this.estado = null;
      this.fotoUrl = foto ? URL.createObjectURL(foto.blob) : null;
      this.renderizar(vehiculo, historial);
    } catch (error) {
      if (this.estado) this.estado.destroy();
      this.estado = new ErrorState({
        titulo: 'No se pudo cargar la ficha',
        mensaje: error.message,
        accion: { etiqueta: 'Reintentar', alHacerClick: () => this.mount() }
      }).mount(this.elemento);
    }

    return this;
  }

  renderizar(vehiculo, historial) {
    const totales = calcularTotalesVehiculo(historial.servicios, historial.cargas, historial.repuestos);
    const moneda = this.preferencias.moneda || 'USD';
    const unidad = this.preferencias.unidad || 'km';
    const formatoFecha = this.preferencias.formatoFecha || 'dd/mm/yyyy';

    const volver = crearNodo('a', {
      clases: 'back-link',
      atributos: { href: '#vehicles' },
      texto: '← Volver a vehículos'
    });

    const cabecera = crearNodo('header', { clases: 'detail-header' }, [
      crearNodo('div', {}, [
        crearNodo('div', { clases: 'detail-title-row' }, [
          crearNodo('h1', { clases: 'view-title', texto: vehiculo.alias }),
          crearNodo('span', {
            clases: ['badge', vehiculo.active ? 'badge--success' : 'badge--muted'],
            texto: vehiculo.active ? 'Activo' : 'Archivado'
          })
        ]),
        crearNodo('p', {
          clases: 'view-subtitle',
          texto: `${vehiculo.brand} ${vehiculo.model} · ${vehiculo.year}`
        })
      ]),
      crearNodo('img', {
        clases: 'detail-photo',
        atributos: {
          src: this.fotoUrl || `./assets/vehicles/${imagenPorTipo(vehiculo.type)}`,
          alt: `${etiquetaTipo(vehiculo.type)} ${vehiculo.brand} ${vehiculo.model}`
        }
      })
    ]);

    const datos = crearNodo('dl', { clases: 'detail-data' }, [
      this.crearDato('Placa', vehiculo.plate || '—'),
      this.crearDato('Tipo', etiquetaTipo(vehiculo.type)),
      this.crearDato('Combustible', etiquetaCombustible(vehiculo.fuelType)),
      this.crearDato('Odómetro', formatearDistancia(vehiculo.odometer, unidad)),
      this.crearDato('Registrado', formatearFecha(vehiculo.createdAt, formatoFecha)),
      this.crearDato('Notas', vehiculo.notes || '—')
    ]);

    const tarjetas = crearNodo('div', { clases: 'summary-grid' }, [
      this.crearTotal('Servicios', formatearMoneda(totales.servicios, moneda)),
      this.crearTotal('Combustible', formatearMoneda(totales.combustible, moneda)),
      this.crearTotal('Total', formatearMoneda(totales.total, moneda), true)
    ]);

    const tituloHistorial = crearNodo('h2', { clases: 'section-title', texto: 'Últimos registros' });
    const registros = this.crearRegistros(historial, moneda, formatoFecha, unidad);

    this.elemento.append(
      volver,
      cabecera,
      datos,
      crearNodo('h2', { clases: 'section-title', texto: 'Totales' }),
      tarjetas,
      tituloHistorial,
      registros
    );
  }

  crearDato(etiqueta, valor) {
    return crearNodo('div', { clases: 'detail-data-item' }, [
      crearNodo('dt', { texto: etiqueta }),
      crearNodo('dd', { texto: valor })
    ]);
  }

  crearTotal(etiqueta, valor, destacado = false) {
    return crearNodo('div', { clases: ['summary-card', destacado ? 'summary-card--accent' : ''].filter(Boolean) }, [
      crearNodo('span', { clases: 'summary-label', texto: etiqueta }),
      crearNodo('strong', { clases: 'summary-value', texto: valor })
    ]);
  }

  crearRegistros(historial, moneda, formatoFecha, unidad) {
    const registros = [
      ...historial.servicios.map((servicio) => ({
        tipo: 'Servicio',
        fecha: servicio.date || servicio.createdAt,
        titulo: servicio.description || servicio.category || 'Servicio',
        odometro: servicio.odometer,
        monto: servicio.status === 'completed'
          ? calcularCostoServicio(servicio, new Map(historial.repuestos.map((r) => [r.id, r])))
          : null,
        pendiente: servicio.status === 'pending'
      })),
      ...historial.cargas.map((carga) => ({
        tipo: 'Combustible',
        fecha: carga.date || carga.createdAt,
        titulo: carga.station || 'Carga de combustible',
        odometro: carga.odometer,
        monto: Number(carga.totalCost || 0),
        pendiente: false
      }))
    ].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))).slice(0, 5);

    if (!registros.length) {
      const vacio = crearNodo('div', { clases: 'inline-empty' }, [
        crearNodo('p', {
          clases: 'state-text',
          texto: 'Este vehículo todavía no tiene servicios ni cargas registradas.'
        })
      ]);
      return vacio;
    }

    return crearNodo('ul', { clases: 'record-list' }, registros.map((registro) => {
      const monto = registro.pendiente
        ? 'Pendiente'
        : formatearMoneda(registro.monto, moneda);

      return crearNodo('li', { clases: 'record-item' }, [
        crearNodo('div', { clases: 'record-main' }, [
          crearNodo('span', { clases: 'badge badge--muted', texto: registro.tipo }),
          crearNodo('strong', { clases: 'record-title', texto: registro.titulo }),
          crearNodo('span', {
            clases: 'record-meta',
            texto: `${formatearFecha(registro.fecha, formatoFecha)} · ${formatearDistancia(registro.odometro, unidad)}`
          })
        ]),
        crearNodo('span', {
          clases: ['record-amount', registro.pendiente ? 'record-amount--pending' : ''].filter(Boolean),
          texto: monto
        })
      ]);
    }));
  }

  destroy() {
    if (this.fotoUrl) URL.revokeObjectURL(this.fotoUrl);
    if (this.estado) this.estado.destroy();
    if (this.elemento) this.elemento.remove();
    this.fotoUrl = null;
    this.estado = null;
    this.elemento = null;
  }
}
