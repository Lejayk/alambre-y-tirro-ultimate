// Seccion de repuestos de un servicio. No toca almacenamiento: usa callbacks.
class ServiceParts {
  constructor(opciones = {}) {
    this.servicio = opciones.servicio;
    this.repuestos = opciones.repuestos || [];
    this.preferencias = opciones.preferencias || {};
    this.candidatos = opciones.candidatos || (() => Promise.resolve([]));
    this.alGuardarNuevo = opciones.alGuardarNuevo || (() => Promise.resolve());
    this.alAsociar = opciones.alAsociar || (() => Promise.resolve());
    this.alDesasociar = opciones.alDesasociar || (() => Promise.resolve());
    this.alNotificar = opciones.alNotificar || (() => {});
    this.alCambiar = opciones.alCambiar || (() => {});
    this.contenedor = null;
  }

  mount(contenedor) {
    this.contenedor = contenedor;

    contenedor.appendChild(crearNodo('div', { clases: 'form-section-header' }, [
      crearNodo('h2', { clases: 'section-title', texto: 'Repuestos utilizados' }),
      crearNodo('div', { clases: 'detail-actions' }, [
        crearNodo('button', {
          clases: 'btn btn--secondary btn--sm',
          atributos: { type: 'button' },
          eventos: { click: () => this.abrirAsociar() }
        }, ['Asociar existente']),
        crearNodo('button', {
          clases: 'btn btn--secondary btn--sm',
          atributos: { type: 'button' },
          eventos: { click: () => this.abrirNuevo() }
        }, ['Registrar repuesto'])
      ])
    ]));

    contenedor.appendChild(this.crearLista());
    return this;
  }

  crearLista() {
    const moneda = this.preferencias.moneda || 'USD';

    if (!this.repuestos.length) {
      return crearNodo('div', { clases: 'inline-empty' }, [
        crearNodo('p', { clases: 'state-text', texto: 'Este servicio todavía no tiene repuestos asociados.' })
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

  abrirNuevo() {
    let modal;
    const formulario = new PartForm({
      alEnviar: (form) => this.guardarNuevo(form, modal)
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

  async guardarNuevo(formulario, modal) {
    if (!formulario.validar({ ahora: new Date() })) {
      formulario.enfocarPrimerError();
      return;
    }

    const boton = modal.dialogo.querySelector('.modal-actions .btn--primary');
    formulario.establecerGuardando(true);
    if (boton) {
      boton.disabled = true;
      boton.textContent = 'Guardando…';
    }

    try {
      await this.alGuardarNuevo(formulario.obtenerDatos());
      modal.cerrar();
      this.alNotificar('Repuesto registrado y asociado.', 'success');
      this.alCambiar();
    } catch (error) {
      formulario.establecerGuardando(false);
      if (boton) {
        boton.disabled = false;
        boton.textContent = 'Guardar repuesto';
      }
      this.alNotificar(error.message, 'error');
    }
  }

  async abrirAsociar() {
    try {
      const candidatos = await this.candidatos();

      if (!candidatos.length) {
        this.alNotificar('No hay repuestos pendientes para este vehículo.', 'info');
        return;
      }

      const select = crearNodo('select', {
        clases: 'field-input',
        atributos: { id: 'asociar-repuesto' }
      }, candidatos.map((repuesto) => crearNodo('option', {
        atributos: { value: String(repuesto.id) },
        texto: `${repuesto.name} · ${formatearMoneda(repuesto.totalCost, this.preferencias.moneda || 'USD')}`
      })));

      let modal;
      modal = new Modal({
        titulo: 'Asociar repuesto existente',
        contenido: [
          crearNodo('div', { clases: 'form-grid' }, [
            crearNodo('div', { clases: 'field' }, [
              crearNodo('label', { clases: 'field-label', atributos: { for: 'asociar-repuesto' }, texto: 'Repuesto pendiente' }),
              select
            ])
          ])
        ],
        acciones: [
          { etiqueta: 'Cancelar', variante: 'secondary', alHacerClick: () => modal.cerrar() },
          {
            etiqueta: 'Asociar',
            variante: 'primary',
            alHacerClick: async () => {
              try {
                await this.alAsociar(Number(select.value));
                modal.cerrar();
                this.alNotificar('Repuesto asociado.', 'success');
                this.alCambiar();
              } catch (error) {
                this.alNotificar(error.message, 'error');
              }
            }
          }
        ]
      }).abrir();

      select.focus();
    } catch (error) {
      this.alNotificar(error.message, 'error');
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
      await this.alDesasociar(repuesto.id);
      this.alNotificar('Repuesto desasociado.', 'success');
      this.alCambiar();
    } catch (error) {
      this.alNotificar(error.message, 'error');
    }
  }

  destroy() {
    if (this.contenedor) limpiarNodo(this.contenedor);
    this.contenedor = null;
  }
}
