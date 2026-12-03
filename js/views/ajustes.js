// Vista #settings: preferencias, respaldo JSON y almacenamiento.
class AjustesView {
  constructor(contenedor, preferencias = {}) {
    this.contenedor = contenedor;
    this.preferencias = preferencias;
    this.vehiculos = [];
    this.elemento = null;
    this.estado = null;
    this.toast = new Toast();
    this.zonaAlmacenamiento = null;
  }

  async mount() {
    limpiarNodo(this.contenedor);
    this.estado = new LoadingState({ mensaje: 'Cargando ajustes…' })
      .mount(this.contenedor);

    try {
      this.vehiculos = await VehiculosRepo.listar();
      this.destruirEstado();
      this.render();
      await this.actualizarEstimacion();
    } catch (error) {
      this.destruirEstado();
      this.estado = new ErrorState({
        titulo: 'No se pudieron cargar los ajustes',
        mensaje: error.message,
        accion: { etiqueta: 'Reintentar', alHacerClick: () => this.mount() }
      }).mount(this.contenedor);
    }

    return this;
  }

  render() {
    this.elemento = crearNodo('section', { clases: 'view' }, [
      crearNodo('header', { clases: 'view-header' }, [
        crearNodo('div', {}, [
          crearNodo('h1', { clases: 'view-title', texto: 'Ajustes' }),
          crearNodo('p', { clases: 'view-subtitle', texto: 'Preferencias, respaldo y uso del almacenamiento.' })
        ])
      ]),
      this.crearPreferencias(),
      this.crearRespaldo(),
      this.crearAlmacenamiento()
    ]);

    this.contenedor.appendChild(this.elemento);
  }

  crearPreferencias() {
    const prefs = PreferencesStore.getAll();

    const tema = this.crearSelect('ajuste-tema', 'Tema', [
      { valor: 'dark', etiqueta: 'Oscuro' },
      { valor: 'light', etiqueta: 'Claro' }
    ], prefs.theme);

    const formato = this.crearSelect('ajuste-formato', 'Formato de fecha', [
      { valor: 'dd/mm/yyyy', etiqueta: 'DD/MM/AAAA' },
      { valor: 'mm/dd/yyyy', etiqueta: 'MM/DD/AAAA' },
      { valor: 'yyyy-mm-dd', etiqueta: 'AAAA-MM-DD' }
    ], prefs.dateFormat);

    const unidad = this.crearSelect('ajuste-unidad', 'Unidad de distancia', [
      { valor: 'km', etiqueta: 'Kilómetros' },
      { valor: 'mi', etiqueta: 'Millas' }
    ], prefs.distanceUnit);

    const moneda = this.crearSelect('ajuste-moneda', 'Moneda', [
      { valor: 'USD', etiqueta: 'USD' },
      { valor: 'EUR', etiqueta: 'EUR' },
      { valor: 'VES', etiqueta: 'VES' }
    ], prefs.currency);

    const vehiculo = this.crearSelect('ajuste-vehiculo', 'Vehículo por defecto', [
      { valor: '', etiqueta: 'Ninguno' },
      ...this.vehiculos.map((item) => ({ valor: String(item.id), etiqueta: item.alias }))
    ], prefs.defaultVehicleId ? String(prefs.defaultVehicleId) : '');

    const boton = crearNodo('button', {
      clases: 'btn btn--primary',
      atributos: { type: 'button' },
      eventos: { click: () => this.guardarPreferencias() }
    }, ['Guardar preferencias']);

    return crearNodo('section', { clases: 'settings-panel' }, [
      crearNodo('h2', { clases: 'section-title', texto: 'Preferencias' }),
      crearNodo('div', { clases: 'settings-grid' }, [tema, formato, unidad, moneda, vehiculo]),
      crearNodo('div', { clases: 'form-actions' }, [boton])
    ]);
  }

  crearSelect(id, etiqueta, opciones, valor) {
    const select = crearNodo('select', {
      clases: 'field-input',
      atributos: { id }
    }, opciones.map((opcion) => crearNodo('option', {
      atributos: { value: opcion.valor },
      texto: opcion.etiqueta
    })));

    select.value = valor || '';

    return crearNodo('div', { clases: 'field' }, [
      crearNodo('label', { clases: 'field-label', atributos: { for: id }, texto: etiqueta }),
      select
    ]);
  }

  guardarPreferencias() {
    const seleccion = (id) => document.getElementById(id).value;
    PreferencesStore.setMany({
      theme: seleccion('ajuste-tema'),
      dateFormat: seleccion('ajuste-formato'),
      distanceUnit: seleccion('ajuste-unidad'),
      currency: seleccion('ajuste-moneda'),
      defaultVehicleId: seleccion('ajuste-vehiculo') ? Number(seleccion('ajuste-vehiculo')) : null
    });

    this.preferencias = {
      ...this.preferencias,
      unidad: seleccion('ajuste-unidad'),
      moneda: seleccion('ajuste-moneda'),
      formatoFecha: seleccion('ajuste-formato')
    };

    this.toast.mostrar('Preferencias guardadas.', 'success');
  }

  crearRespaldo() {
    const exportar = crearNodo('button', {
      clases: 'btn btn--secondary',
      atributos: { type: 'button' },
      eventos: { click: () => this.exportar() }
    }, ['Exportar respaldo']);

    const archivo = crearNodo('input', {
      clases: 'sr-only',
      atributos: { type: 'file', id: 'ajuste-archivo', accept: '.json,application/json' },
      eventos: { change: (evento) => this.seleccionarArchivo(evento) }
    });

    const importar = crearNodo('button', {
      clases: 'btn btn--secondary',
      atributos: { type: 'button' },
      eventos: { click: () => archivo.click() }
    }, ['Importar respaldo']);

    return crearNodo('section', { clases: 'settings-panel' }, [
      crearNodo('h2', { clases: 'section-title', texto: 'Respaldo' }),
      crearNodo('p', {
        clases: 'settings-hint',
        texto: 'El respaldo incluye vehículos, servicios, repuestos, cargas y preferencias. La importación reemplaza los datos actuales.'
      }),
      crearNodo('div', { clases: 'detail-actions' }, [exportar, importar, archivo])
    ]);
  }

  async exportar() {
    try {
      const respaldo = await RespaldoRepo.exportar();
      const nombre = `respaldo-${fechaIsoDia(new Date())}.json`;
      RespaldoRepo.descargar(respaldo, nombre);
      this.toast.mostrar('Respaldo exportado.', 'success');
    } catch (error) {
      this.toast.mostrar(error.message, 'error');
    }
  }

  async seleccionarArchivo(evento) {
    const input = evento.target;
    const archivo = input.files && input.files[0];
    if (!archivo) return;

    try {
      const texto = await archivo.text();
      let objeto;
      try {
        objeto = JSON.parse(texto);
      } catch (error) {
        this.mostrarInvalido(['El archivo no contiene JSON válido.']);
        return;
      }

      const validacion = validarRespaldo(objeto);
      if (!validacion.valido) {
        this.mostrarInvalido(validacion.errores);
        return;
      }

      this.confirmarImportacion(objeto, validacion.resumen);
    } catch (error) {
      this.toast.mostrar(error.message, 'error');
    } finally {
      input.value = '';
    }
  }

  mostrarInvalido(errores) {
    const lista = crearNodo('ul', { clases: 'respaldo-errores' },
      errores.slice(0, 8).map((error) => crearNodo('li', { texto: error }))
    );

    new Modal({
      titulo: 'Respaldo inválido',
      contenido: [
        crearNodo('p', { clases: 'confirm-mensaje', texto: 'No se importó nada. Corregí el archivo y volvé a intentar.' }),
        lista
      ],
      acciones: [{ etiqueta: 'Entendido', variante: 'secondary', alHacerClick: (modal) => modal.cerrar() }]
    }).abrir();
  }

  confirmarImportacion(objeto, resumen) {
    const aplicar = crearNodo('input', {
      atributos: { type: 'checkbox', id: 'importar-preferencias' }
    });
    aplicar.checked = true;

    const contenido = crearNodo('div', { clases: 'form-grid' }, [
      crearNodo('p', {
        clases: 'confirm-mensaje',
        texto: 'Se reemplazarán todos los datos actuales por los del archivo.'
      }),
      crearNodo('ul', { clases: 'respaldo-resumen' }, [
        crearNodo('li', { texto: `${resumen.vehicles} vehículos` }),
        crearNodo('li', { texto: `${resumen.services} servicios` }),
        crearNodo('li', { texto: `${resumen.parts} repuestos` }),
        crearNodo('li', { texto: `${resumen.fuelLogs} cargas de combustible` })
      ]),
      crearNodo('label', { clases: 'field-check', atributos: { for: 'importar-preferencias' } }, [
        aplicar,
        crearNodo('span', { texto: 'Aplicar también las preferencias del archivo' })
      ])
    ]);

    let modal;
    modal = new Modal({
      titulo: 'Importar respaldo',
      contenido: [contenido],
      acciones: [
        { etiqueta: 'Cancelar', variante: 'secondary', alHacerClick: () => modal.cerrar() },
        {
          etiqueta: 'Importar y reemplazar',
          variante: 'danger',
          alHacerClick: async () => {
            try {
              await RespaldoRepo.importar(objeto, aplicar.checked);
              modal.cerrar();
              this.toast.mostrar('Respaldo importado.', 'success');
              await this.actualizarEstimacion();
            } catch (error) {
              this.toast.mostrar(error.message, 'error');
            }
          }
        }
      ]
    }).abrir();
  }

  crearAlmacenamiento() {
    this.zonaAlmacenamiento = crearNodo('div', { clases: 'settings-storage' });

    const persistir = crearNodo('button', {
      clases: 'btn btn--secondary',
      atributos: { type: 'button' },
      eventos: { click: () => this.solicitarPersistencia() }
    }, ['Solicitar persistencia']);

    const borrar = crearNodo('button', {
      clases: 'btn btn--ghost btn--danger',
      atributos: { type: 'button' },
      eventos: { click: () => this.borrarTodo() }
    }, ['Eliminar todos los datos']);

    const panel = crearNodo('section', { clases: 'settings-panel' }, [
      crearNodo('h2', { clases: 'section-title', texto: 'Almacenamiento' }),
      this.zonaAlmacenamiento,
      crearNodo('div', { clases: 'detail-actions' }, [persistir, borrar])
    ]);

    return panel;
  }

  async actualizarEstimacion() {
    if (!this.zonaAlmacenamiento) return;
    limpiarNodo(this.zonaAlmacenamiento);

    try {
      const estimado = await RespaldoRepo.estimacion();

      if (!estimado.disponible) {
        this.zonaAlmacenamiento.appendChild(crearNodo('p', {
          clases: 'settings-hint',
          texto: 'El navegador no informa el uso de almacenamiento.'
        }));
        return;
      }

      this.zonaAlmacenamiento.appendChild(crearNodo('p', {
        clases: 'settings-hint',
        texto: `Uso estimado: ${this.formatearBytes(estimado.uso)} de ${this.formatearBytes(estimado.cuota)}.`
      }));
      this.zonaAlmacenamiento.appendChild(crearNodo('p', {
        clases: 'settings-hint',
        texto: estimado.persistida
          ? 'El almacenamiento persistente está concedido.'
          : 'El almacenamiento persistente no está concedido todavía.'
      }));
    } catch (error) {
      this.zonaAlmacenamiento.appendChild(crearNodo('p', {
        clases: 'settings-hint',
        texto: error.message
      }));
    }
  }

  formatearBytes(bytes) {
    const numero = Number(bytes || 0);
    if (numero < 1024) return `${numero} B`;
    if (numero < 1024 * 1024) return `${(numero / 1024).toFixed(1)} KB`;
    return `${(numero / (1024 * 1024)).toFixed(1)} MB`;
  }

  async solicitarPersistencia() {
    try {
      const concedida = await RespaldoRepo.solicitarPersistencia();
      this.toast.mostrar(
        concedida ? 'Persistencia concedida.' : 'El navegador no concedió la persistencia.',
        concedida ? 'success' : 'info'
      );
      await this.actualizarEstimacion();
    } catch (error) {
      this.toast.mostrar(error.message, 'error');
    }
  }

  async borrarTodo() {
    const confirmado = await new ConfirmTextDialog({
      titulo: 'Eliminar todos los datos',
      mensaje: 'Se borrarán vehículos, servicios, repuestos y cargas. Esta acción no se puede deshacer. Exportá un respaldo antes de continuar.',
      palabra: 'ELIMINAR',
      etiquetaConfirmar: 'Eliminar todo'
    }).abrir();

    if (!confirmado) return;

    try {
      await RespaldoRepo.borrarTodo();
      this.toast.mostrar('Todos los datos fueron eliminados.', 'success');
      await this.actualizarEstimacion();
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
    this.zonaAlmacenamiento = null;
    this.vehiculos = [];
  }
}
