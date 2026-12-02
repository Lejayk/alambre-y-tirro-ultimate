// Vista #part/:id: ficha del repuesto y servicio que lo referencia.
class PartDetailView {
  constructor(contenedor, params = {}, preferencias = {}) {
    this.contenedor = contenedor;
    this.id = Number(params.id);
    this.preferencias = preferencias;
    this.repuesto = null;
    this.vehiculo = null;
    this.servicio = null;
    this.toast = new Toast();
    this.estado = null;
    this.elemento = null;
  }

  async mount() {
    limpiarNodo(this.contenedor);
    this.elemento = crearNodo('section', { clases: 'view' });
    this.contenedor.appendChild(this.elemento);
    this.estado = new LoadingState({ mensaje: 'Cargando repuesto…' }).mount(this.elemento);

    try {
      const repuesto = await RepuestosRepo.obtener(this.id);

      if (!repuesto) {
        this.estado.destroy();
        this.estado = new ErrorState({
          titulo: 'Repuesto no encontrado',
          mensaje: `No existe un repuesto con el ID ${this.id}.`,
          accion: { etiqueta: 'Volver a repuestos', alHacerClick: () => { window.location.hash = '#parts'; } }
        }).mount(this.elemento);
        return this;
      }

      const [vehiculo, servicios] = await Promise.all([
        repuesto.vehicleId ? VehiculosRepo.obtener(repuesto.vehicleId) : Promise.resolve(null),
        ServiciosRepo.listar()
      ]);

      this.repuesto = repuesto;
      this.vehiculo = vehiculo;
      this.servicio = servicioQueUsaRepuesto(repuesto.id, servicios);

      this.estado.destroy();
      this.estado = null;
      this.renderizar();
    } catch (error) {
      if (this.estado) this.estado.destroy();
      this.estado = new ErrorState({
        titulo: 'No se pudo cargar el repuesto',
        mensaje: error.message,
        accion: { etiqueta: 'Reintentar', alHacerClick: () => this.mount() }
      }).mount(this.elemento);
    }

    return this;
  }

  renderizar() {
    const repuesto = this.repuesto;
    const moneda = this.preferencias.moneda || 'USD';

    const acciones = crearNodo('div', { clases: 'detail-actions' }, [
      crearNodo('button', {
        clases: 'btn btn--secondary btn--sm',
        atributos: { type: 'button' },
        eventos: { click: () => { window.location.hash = `#part/${repuesto.id}/edit`; } }
      }, ['Editar']),
      this.servicio
        ? crearNodo('button', {
          clases: 'btn btn--secondary btn--sm',
          atributos: { type: 'button' },
          eventos: { click: () => this.desasociar() }
        }, ['Desasociar'])
        : null,
      crearNodo('button', {
        clases: 'btn btn--ghost btn--sm btn--danger',
        atributos: { type: 'button' },
        eventos: { click: () => this.eliminar() }
      }, ['Eliminar'])
    ]);

    this.elemento.append(
      crearNodo('a', { clases: 'back-link', atributos: { href: '#parts' }, texto: '← Volver a repuestos' }),
      crearNodo('header', { clases: 'detail-header' }, [
        crearNodo('div', {}, [
          crearNodo('div', { clases: 'detail-title-row' }, [
            crearNodo('h1', { clases: 'view-title', texto: repuesto.name }),
            crearNodo('span', {
              clases: ['badge', this.servicio ? 'badge--success' : 'badge--warning'],
              texto: this.servicio ? 'Asociado' : 'Pendiente'
            })
          ]),
          crearNodo('p', {
            clases: 'view-subtitle',
            texto: [
              this.vehiculo ? this.vehiculo.alias : 'Sin vehículo',
              etiquetaCategoriaRepuesto(repuesto.category)
            ].join(' · ')
          })
        ]),
        acciones
      ]),
      crearNodo('dl', { clases: 'detail-data' }, [
        this.crearDato('Fecha', formatearFecha(repuesto.date, this.preferencias.formatoFecha)),
        this.crearDato('Cantidad', String(repuesto.quantity)),
        this.crearDato('Costo unitario', formatearMoneda(repuesto.unitCost, moneda)),
        this.crearDato('Costo total', formatearMoneda(repuesto.totalCost, moneda)),
        this.crearDato('Marca', repuesto.brand || '—'),
        this.crearDato('Número de parte', repuesto.partNumber || '—'),
        this.crearDato('Proveedor', repuesto.supplier || '—')
      ]),
      this.servicio
        ? crearNodo('section', { clases: 'detail-section' }, [
          crearNodo('h2', { clases: 'section-title', texto: 'Asociado al servicio' }),
          crearNodo('div', { clases: 'inline-note' }, [
            crearNodo('p', { texto: this.servicio.description || this.servicio.category }),
            crearNodo('a', {
              clases: 'btn btn--ghost btn--sm',
              atributos: { href: `#service/${this.servicio.id}` },
              texto: 'Ver servicio'
            })
          ])
        ])
        : crearNodo('p', {
          clases: 'inline-note',
          texto: 'Este repuesto está pendiente: no suma al Resumen hasta asociarse a un servicio.'
        }),
      repuesto.notes
        ? crearNodo('section', { clases: 'detail-section' }, [
          crearNodo('h2', { clases: 'section-title', texto: 'Notas' }),
          crearNodo('p', { clases: 'detail-notes', texto: repuesto.notes })
        ])
        : null
    );
  }

  crearDato(etiqueta, valor) {
    return crearNodo('div', { clases: 'detail-data-item' }, [
      crearNodo('dt', { texto: etiqueta }),
      crearNodo('dd', { texto: valor })
    ]);
  }

  async desasociar() {
    if (!this.servicio) return;

    const confirmado = await new ConfirmDialog({
      titulo: `Desasociar ${this.repuesto.name}`,
      mensaje: 'El repuesto volverá a quedar pendiente y su importe se descontará del costo del servicio.',
      etiquetaConfirmar: 'Desasociar'
    }).abrir();

    if (!confirmado) return;

    try {
      await ServiciosRepo.desasociarRepuesto(this.servicio.id, this.repuesto.id);
      this.toast.mostrar('Repuesto desasociado.', 'success');
      await this.mount();
    } catch (error) {
      this.toast.mostrar(error.message, 'error');
    }
  }

  async eliminar() {
    const detalle = this.servicio
      ? 'Está asociado a un servicio: también se quitará de su lista de repuestos.'
      : 'El repuesto está pendiente y no afecta a ningún servicio.';

    const confirmado = await new ConfirmDialog({
      titulo: 'Eliminar repuesto',
      mensaje: 'El repuesto se borrará de forma permanente.',
      detalle,
      etiquetaConfirmar: 'Eliminar repuesto'
    }).abrir();

    if (!confirmado) return;

    try {
      await RepuestosRepo.eliminar(this.repuesto.id);
      this.toast.mostrar('Repuesto eliminado.', 'success');
      window.location.hash = '#parts';
    } catch (error) {
      this.toast.mostrar(error.message, 'error');
    }
  }

  destroy() {
    if (this.estado) this.estado.destroy();
    if (this.toast) this.toast.destroy();
    if (this.elemento) this.elemento.remove();
    this.estado = null;
    this.elemento = null;
    this.repuesto = null;
  }
}
