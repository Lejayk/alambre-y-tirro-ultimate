// Vista #service/:id: detalle del servicio, tareas, repuestos y costos.
class ServicioDetalleView {
  constructor(contenedor, params = {}, preferencias = {}) {
    this.contenedor = contenedor;
    this.id = Number(params.id);
    this.preferencias = preferencias;
    this.servicio = null;
    this.vehiculo = null;
    this.repuestos = [];
    this.toast = new Toast();
    this.estado = null;
    this.elemento = null;
  }

  async mount() {
    limpiarNodo(this.contenedor);
    this.elemento = crearNodo('section', { clases: 'view' });
    this.contenedor.appendChild(this.elemento);
    this.estado = new LoadingState({ mensaje: 'Cargando servicio…' }).mount(this.elemento);

    try {
      const servicio = await ServiciosRepo.obtener(this.id);

      if (!servicio) {
        this.estado.destroy();
        this.estado = new ErrorState({
          titulo: 'Servicio no encontrado',
          mensaje: `No existe un servicio con el ID ${this.id}.`,
          accion: { etiqueta: 'Volver a servicios', alHacerClick: () => { window.location.hash = '#services'; } }
        }).mount(this.elemento);
        return this;
      }

      const [vehiculo, repuestos] = await Promise.all([
        VehiculosRepo.obtener(servicio.vehicleId),
        RepuestosRepo.listarPorIds(servicio.partIds || [])
      ]);

      this.servicio = servicio;
      this.vehiculo = vehiculo;
      this.repuestos = repuestos;

      this.estado.destroy();
      this.estado = null;
      this.renderizar();
    } catch (error) {
      if (this.estado) this.estado.destroy();
      this.estado = new ErrorState({
        titulo: 'No se pudo cargar el servicio',
        mensaje: error.message,
        accion: { etiqueta: 'Reintentar', alHacerClick: () => this.mount() }
      }).mount(this.elemento);
    }

    return this;
  }

  renderizar() {
    const servicio = this.servicio;
    const moneda = this.preferencias.moneda || 'USD';
    const unidad = this.preferencias.unidad || 'km';
    const fecha = this.preferencias.formatoFecha;

    const repuestosPorId = new Map(this.repuestos.map((repuesto) => [Number(repuesto.id), repuesto]));
    const totalTareas = (servicio.tasks || []).reduce((suma, tarea) => suma + Number(tarea.cost || 0), 0);
    const totalRepuestos = this.repuestos.reduce((suma, repuesto) => suma + Number(repuesto.totalCost || 0), 0);
    const total = calcularCostoServicio(servicio, repuestosPorId);
    const advertencia = advertenciaManoDeObra(servicio);

    const acciones = crearNodo('div', { clases: 'detail-actions' }, [
      crearNodo('button', {
        clases: 'btn btn--secondary btn--sm',
        atributos: { type: 'button' },
        eventos: { click: () => { window.location.hash = `#service/${servicio.id}/edit`; } }
      }, ['Editar']),
      crearNodo('button', {
        clases: 'btn btn--secondary btn--sm',
        atributos: { type: 'button' },
        eventos: { click: () => this.cambiarEstado() }
      }, [servicio.status === 'completed' ? 'Marcar pendiente' : 'Marcar completado']),
      crearNodo('button', {
        clases: 'btn btn--ghost btn--sm btn--danger',
        atributos: { type: 'button' },
        eventos: { click: () => this.eliminar() }
      }, ['Eliminar'])
    ]);

    this.elemento.append(
      crearNodo('a', { clases: 'back-link', atributos: { href: '#services' }, texto: '← Volver a servicios' }),
      crearNodo('header', { clases: 'detail-header' }, [
        crearNodo('div', {}, [
          crearNodo('div', { clases: 'detail-title-row' }, [
            crearNodo('h1', { clases: 'view-title', texto: servicio.description || servicio.category }),
            crearNodo('span', {
              clases: ['badge', servicio.status === 'completed' ? 'badge--success' : 'badge--muted'],
              texto: etiquetaEstadoServicio(servicio.status)
            })
          ]),
          crearNodo('p', {
            clases: 'view-subtitle',
            texto: [
              this.vehiculo ? this.vehiculo.alias : 'Vehículo eliminado',
              etiquetaTipoServicio(servicio.type),
              servicio.category
            ].join(' · ')
          })
        ]),
        acciones
      ]),
      crearNodo('dl', { clases: 'detail-data' }, [
        this.crearDato('Fecha', formatearFecha(servicio.date, fecha)),
        this.crearDato('Odómetro', formatearDistancia(servicio.odometer, unidad)),
        this.crearDato('Taller', servicio.shop || '—'),
        this.crearDato('Estado', etiquetaEstadoServicio(servicio.status))
      ]),
      advertencia ? crearNodo('p', { clases: 'form-warning form-warning--visible', texto: advertencia }) : null,
      crearNodo('section', { clases: 'detail-section' }, [
        crearNodo('h2', { clases: 'section-title', texto: 'Tareas' }),
        this.crearTareas()
      ]),
      crearNodo('section', { clases: 'detail-section' }, [
        crearNodo('div', { clases: 'form-section-header' }, [
          crearNodo('h2', { clases: 'section-title', texto: 'Repuestos utilizados' }),
          crearNodo('div', { clases: 'detail-actions' }, [
            crearNodo('button', {
              clases: 'btn btn--secondary btn--sm',
              atributos: { type: 'button' },
              eventos: { click: () => this.abrirAsociarRepuesto() }
            }, ['Asociar existente']),
            crearNodo('button', {
              clases: 'btn btn--secondary btn--sm',
              atributos: { type: 'button' },
              eventos: { click: () => this.abrirFormularioRepuesto() }
            }, ['Registrar repuesto'])
          ])
        ]),
        this.crearRepuestos()
      ]),
      crearNodo('div', { clases: 'summary-grid' }, [
        this.crearTotal('Tareas', formatearMoneda(totalTareas, moneda)),
        this.crearTotal('Repuestos', formatearMoneda(totalRepuestos, moneda)),
        this.crearTotal('Mano de obra', formatearMoneda(servicio.laborCost || 0, moneda)),
        this.crearTotal('Total', formatearMoneda(total, moneda), true)
      ]),
      servicio.status === 'pending'
        ? crearNodo('p', { clases: 'inline-note', texto: 'Este servicio está pendiente: se muestra etiquetado y no suma a los totales.' })
        : null,
      servicio.notes
        ? crearNodo('section', { clases: 'detail-section' }, [
          crearNodo('h2', { clases: 'section-title', texto: 'Notas' }),
          crearNodo('p', { clases: 'detail-notes', texto: servicio.notes })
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

  crearTotal(etiqueta, valor, destacado = false) {
    return crearNodo('div', { clases: ['summary-card', destacado ? 'summary-card--accent' : ''].filter(Boolean) }, [
      crearNodo('span', { clases: 'summary-label', texto: etiqueta }),
      crearNodo('strong', { clases: 'summary-value', texto: valor })
    ]);
  }

  crearTareas() {
    const tareas = this.servicio.tasks || [];
    if (!tareas.length) {
      return crearNodo('p', { clases: 'inline-empty', texto: 'Este servicio no tiene tareas registradas.' });
    }

    const moneda = this.preferencias.moneda || 'USD';
    return crearNodo('ul', { clases: 'task-summary' }, tareas.map((tarea) => crearNodo('li', {
      clases: 'task-summary-item'
    }, [
      crearNodo('div', { clases: 'task-summary-main' }, [
        crearNodo('strong', { texto: tarea.name }),
        tarea.notes ? crearNodo('span', { clases: 'record-meta', texto: tarea.notes }) : null
      ]),
      crearNodo('span', { clases: 'task-summary-cost', texto: formatearMoneda(tarea.cost || 0, moneda) })
    ])));
  }

  crearRepuestos() {
    const moneda = this.preferencias.moneda || 'USD';

    if (!this.repuestos.length) {
      return crearNodo('div', { clases: 'inline-empty' }, [
        crearNodo('p', { clases: 'state-text', texto: 'Este servicio todavía no tiene repuestos asociados.' }),
        crearNodo('div', { clases: 'detail-actions' }, [
          crearNodo('button', {
            clases: 'btn btn--secondary btn--sm',
            atributos: { type: 'button' },
            eventos: { click: () => this.abrirAsociarRepuesto() }
          }, ['Asociar existente']),
          crearNodo('button', {
            clases: 'btn btn--secondary btn--sm',
            atributos: { type: 'button' },
            eventos: { click: () => this.abrirFormularioRepuesto() }
          }, ['Registrar repuesto'])
        ])
      ]);
    }

    return crearNodo('ul', { clases: 'record-list' }, this.repuestos.map((repuesto) => crearNodo('li', {
      clases: 'record-item'
    }, [
      crearNodo('div', { clases: 'record-main' }, [
        crearNodo('span', { clases: 'badge badge--muted', texto: etiquetaCategoriaRepuesto(repuesto.category) }),
        crearNodo('strong', { clases: 'record-title', texto: repuesto.name }),
        crearNodo('span', {
          clases: 'record-meta',
          texto: `${repuesto.quantity} × ${formatearMoneda(repuesto.unitCost, moneda)}`
        })
      ]),
      crearNodo('div', { clases: 'record-side' }, [
        crearNodo('span', { clases: 'record-amount', texto: formatearMoneda(repuesto.totalCost, moneda) }),
        crearNodo('button', {
          clases: 'btn btn--ghost btn--sm btn--danger',
          atributos: { type: 'button', 'aria-label': `Desasociar ${repuesto.name}` },
          eventos: { click: () => this.desasociar(repuesto) }
        }, ['Desasociar'])
      ])
    ])));
  }

  abrirFormularioRepuesto() {
    let modal;
    const formulario = new PartForm({
      alEnviar: (form) => this.guardarRepuesto(form, modal)
    });

    modal = new Modal({
      titulo: 'Registrar repuesto',
      contenido: [],
      clase: 'modal--wide',
      acciones: [
        { etiqueta: 'Cancelar', variante: 'secondary', alHacerClick: () => modal.cerrar() },
        { etiqueta: 'Guardar repuesto', variante: 'primary', alHacerClick: () => formulario.enviar() }
      ]
    }).abrir();

    formulario.mount(modal.dialogo.querySelector('.modal-body'));
    formulario.campos.name.input.focus();
  }

  async abrirAsociarRepuesto() {
    try {
      const [repuestos, servicios] = await Promise.all([
        RepuestosRepo.listar(),
        ServiciosRepo.listar()
      ]);

      const asociados = new Set();
      servicios.forEach((servicio) => {
        (servicio.partIds || []).forEach((id) => asociados.add(Number(id)));
      });

      const candidatos = repuestos.filter((repuesto) =>
        !asociados.has(Number(repuesto.id)) &&
        (!repuesto.vehicleId || Number(repuesto.vehicleId) === Number(this.servicio.vehicleId))
      );

      if (!candidatos.length) {
        this.toast.mostrar('No hay repuestos pendientes para este vehículo.', 'info');
        return;
      }

      const select = crearNodo('select', {
        clases: 'field-input',
        atributos: { id: 'asociar-repuesto' }
      }, candidatos.map((repuesto) => crearNodo('option', {
        atributos: { value: String(repuesto.id) },
        texto: `${repuesto.name} · ${formatearMoneda(repuesto.totalCost, this.preferencias.moneda || 'USD')}`
      })));

      const contenido = crearNodo('div', { clases: 'form-grid' }, [
        crearNodo('div', { clases: 'field' }, [
          crearNodo('label', { clases: 'field-label', atributos: { for: 'asociar-repuesto' }, texto: 'Repuesto pendiente' }),
          select
        ])
      ]);

      let modal;
      modal = new Modal({
        titulo: 'Asociar repuesto existente',
        contenido: [contenido],
        acciones: [
          { etiqueta: 'Cancelar', variante: 'secondary', alHacerClick: () => modal.cerrar() },
          {
            etiqueta: 'Asociar',
            variante: 'primary',
            alHacerClick: async () => {
              try {
                await ServiciosRepo.asociarRepuesto(this.servicio.id, Number(select.value));
                modal.cerrar();
                this.toast.mostrar('Repuesto asociado.', 'success');
                await this.recargar();
              } catch (error) {
                this.toast.mostrar(error.message, 'error');
              }
            }
          }
        ]
      }).abrir();

      select.focus();
    } catch (error) {
      this.toast.mostrar(error.message, 'error');
    }
  }

  async guardarRepuesto(formulario, modal) {
    if (!formulario.validar({ ahora: new Date() })) {
      formulario.enfocarPrimerError();
      return;
    }

    const datos = formulario.obtenerDatos();
    const boton = modal.dialogo.querySelector('.modal-actions .btn--primary');
    formulario.establecerGuardando(true);
    if (boton) {
      boton.disabled = true;
      boton.textContent = 'Guardando…';
    }

    try {
      await ServiciosRepo.crearRepuestoYAsociar(this.servicio.id, datos);
      modal.cerrar();
      this.toast.mostrar('Repuesto registrado y asociado.', 'success');
      await this.recargar();
    } catch (error) {
      formulario.establecerGuardando(false);
      if (boton) {
        boton.disabled = false;
        boton.textContent = 'Guardar repuesto';
      }
      this.toast.mostrar(error.message, 'error');
    }
  }

  async desasociar(repuesto) {
    const confirmado = await new ConfirmDialog({
      titulo: `Desasociar ${repuesto.name}`,
      mensaje: 'El repuesto volverá a quedar pendiente y su importe se descontará del costo del servicio.',
      etiquetaConfirmar: 'Desasociar'
    }).abrir();

    if (!confirmado) return;

    try {
      await ServiciosRepo.desasociarRepuesto(this.servicio.id, repuesto.id);
      this.toast.mostrar('Repuesto desasociado.', 'success');
      await this.recargar();
    } catch (error) {
      this.toast.mostrar(error.message, 'error');
    }
  }

  async cambiarEstado() {
    const nuevo = this.servicio.status === 'completed' ? 'pending' : 'completed';
    try {
      await ServiciosRepo.cambiarEstado(this.servicio.id, nuevo);
      this.toast.mostrar(
        nuevo === 'completed' ? 'Servicio marcado como completado.' : 'Servicio marcado como pendiente.',
        'success'
      );
      await this.recargar();
    } catch (error) {
      this.toast.mostrar(error.message, 'error');
    }
  }

  async eliminar() {
    try {
      const impacto = await ServiciosRepo.impactoEliminar(this.servicio.id);
      const detalle = impacto.repuestos
        ? `${this.contar(impacto.repuestos, 'repuesto', 'repuestos')} ${impacto.repuestos === 1
          ? 'volverá a quedar pendiente y saldrá'
          : 'volverán a quedar pendientes y saldrán'} del costo del servicio.`
        : 'El servicio no tiene repuestos asociados.';

      const confirmado = await new ConfirmDialog({
        titulo: 'Eliminar servicio',
        mensaje: 'El servicio se borrará de forma permanente.',
        detalle,
        etiquetaConfirmar: 'Eliminar servicio'
      }).abrir();

      if (!confirmado) return;

      await ServiciosRepo.eliminar(this.servicio.id);
      this.toast.mostrar('Servicio eliminado.', 'success');
      window.location.hash = '#services';
    } catch (error) {
      this.toast.mostrar(error.message, 'error');
    }
  }

  contar(cantidad, singular, plural) {
    return `${cantidad} ${cantidad === 1 ? singular : plural}`;
  }

  async recargar() {
    await this.mount();
  }

  destroy() {
    if (this.estado) this.estado.destroy();
    if (this.toast) this.toast.destroy();
    if (this.elemento) this.elemento.remove();
    this.estado = null;
    this.elemento = null;
    this.servicio = null;
    this.repuestos = [];
  }
}
