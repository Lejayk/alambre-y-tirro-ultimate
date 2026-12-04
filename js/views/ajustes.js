// Vista #settings: preferencias, respaldo y almacenamiento

class AjustesView {
  constructor(contenedor, preferencias = {}) {
    this.contenedor = contenedor;
    this.preferencias = preferencias;
    this.elemento = null;
    this.vehiculos = [];
    this.seccionActiva = 'preferencias';
    this.dialogoActivo = null;
    this.infoAlmacenamiento = {
      usado: 'Calculando...',
      cuota: 'Calculando...',
      persistente: 'Verificando...'
    };
  }

  async mount() {
    limpiarNodo(this.contenedor);

    this.elemento = crearNodo('section', { clases: 'view' }, [
      crearNodo('header', { clases: 'view-header' }, [
        crearNodo('div', {}, [
          crearNodo('h1', { clases: 'view-title', texto: 'Ajustes' }),
          crearNodo('p', { clases: 'view-subtitle', texto: 'Preferencias, respaldo y almacenamiento.' })
        ])
      ]),
      crearNodo('div', { clases: 'view-content' })
    ]);

    this.contenedor.appendChild(this.elemento);
    await this.cargarEstadoInicial();
    return this;
  }

  // carga vehiculos y estadisticas de almacenamiento del navegador
  async cargarEstadoInicial() {
    try {
      this.vehiculos = await VehiculosRepo.listar();
    } catch (error) {
      this.vehiculos = [];
    }

    await this.actualizarInfoAlmacenamiento();
    this.render();
  }

  // consulta cuota estimada y estado de persistencia del navegador
  async actualizarInfoAlmacenamiento() {
    if (navigator.storage && navigator.storage.estimate) {
      try {
        const est = await navigator.storage.estimate();
        const usadoMb = ((est.usage || 0) / (1024 * 1024)).toFixed(2);
        const cuotaMb = ((est.quota || 0) / (1024 * 1024)).toFixed(0);
        this.infoAlmacenamiento.usado = `${usadoMb} MB`;
        this.infoAlmacenamiento.cuota = `${cuotaMb} MB`;
      } catch (error) {
        this.infoAlmacenamiento.usado = 'No disponible';
        this.infoAlmacenamiento.cuota = 'No disponible';
      }
    } else {
      this.infoAlmacenamiento.usado = 'No soportado';
      this.infoAlmacenamiento.cuota = 'No soportado';
    }

    if (navigator.storage && navigator.storage.persisted) {
      try {
        const esPersistente = await navigator.storage.persisted();
        this.infoAlmacenamiento.persistente = esPersistente ? 'Activado (protegido)' : 'No garantizado';
      } catch (error) {
        this.infoAlmacenamiento.persistente = 'No disponible';
      }
    } else {
      this.infoAlmacenamiento.persistente = 'No soportado';
    }
  }

  // notifica al usuario con el Toast global de la aplicacion
  notificar(mensaje, tipo = 'success') {
    if (typeof Toast === 'undefined') return;
    if (!this.toast) this.toast = new Toast();
    this.toast.mostrar(mensaje, tipo);
  }

  // construye la tarjeta de preferencias de interfaz y unidades
  crearTarjetaPreferencias() {
    const prefs = PreferencesStore.getAll();

    const selectTema = crearNodo('select', { atributos: { id: 'pref-theme' } }, [
      crearNodo('option', { atributos: { value: 'dark', ...(prefs.theme === 'dark' ? { selected: 'selected' } : {}) }, texto: 'Oscuro' }),
      crearNodo('option', { atributos: { value: 'light', ...(prefs.theme === 'light' ? { selected: 'selected' } : {}) }, texto: 'Claro' })
    ]);

    const selectFecha = crearNodo('select', { atributos: { id: 'pref-date' } }, [
      crearNodo('option', { atributos: { value: 'dd/mm/yyyy', ...(prefs.dateFormat === 'dd/mm/yyyy' ? { selected: 'selected' } : {}) }, texto: 'DD/MM/AAAA' }),
      crearNodo('option', { atributos: { value: 'mm/dd/yyyy', ...(prefs.dateFormat === 'mm/dd/yyyy' ? { selected: 'selected' } : {}) }, texto: 'MM/DD/AAAA' }),
      crearNodo('option', { atributos: { value: 'yyyy-mm-dd', ...(prefs.dateFormat === 'yyyy-mm-dd' ? { selected: 'selected' } : {}) }, texto: 'AAAA-MM-DD' })
    ]);

    const selectUnidad = crearNodo('select', { atributos: { id: 'pref-unit' } }, [
      crearNodo('option', { atributos: { value: 'km', ...(prefs.distanceUnit === 'km' ? { selected: 'selected' } : {}) }, texto: 'Kilómetros (km)' }),
      crearNodo('option', { atributos: { value: 'mi', ...(prefs.distanceUnit === 'mi' ? { selected: 'selected' } : {}) }, texto: 'Millas (mi)' })
    ]);

    const selectMoneda = crearNodo('select', { atributos: { id: 'pref-currency' } }, [
      crearNodo('option', { atributos: { value: 'USD', ...(prefs.currency === 'USD' ? { selected: 'selected' } : {}) }, texto: 'USD ($)' }),
      crearNodo('option', { atributos: { value: 'EUR', ...(prefs.currency === 'EUR' ? { selected: 'selected' } : {}) }, texto: 'EUR (€)' }),
      crearNodo('option', { atributos: { value: 'VES', ...(prefs.currency === 'VES' ? { selected: 'selected' } : {}) }, texto: 'VES (Bs.)' })
    ]);

    const vehiculosActivos = this.vehiculos.filter((v) => v.active !== false);
    const selectVehiculoDefecto = crearNodo('select', { atributos: { id: 'pref-default-vehicle' } }, [
      crearNodo('option', { atributos: { value: '' }, texto: 'Ninguno (seleccionar manualmente)' }),
      ...vehiculosActivos.map((v) =>
        crearNodo('option', {
          atributos: {
            value: String(v.id),
            ...(Number(prefs.defaultVehicleId) === Number(v.id) ? { selected: 'selected' } : {})
          },
          texto: `${v.alias} — ${v.brand} ${v.model}`
        })
      )
    ]);

    selectTema.addEventListener('change', (e) => {
      PreferencesStore.set('theme', e.target.value);
      this.notificar('Tema actualizado.');
    });
    selectFecha.addEventListener('change', (e) => {
      PreferencesStore.set('dateFormat', e.target.value);
      this.notificar('Formato de fecha guardado.');
    });
    selectUnidad.addEventListener('change', (e) => {
      PreferencesStore.set('distanceUnit', e.target.value);
      this.notificar('Unidad de distancia actualizada.');
    });
    selectMoneda.addEventListener('change', (e) => {
      PreferencesStore.set('currency', e.target.value);
      this.notificar('Moneda de presentación actualizada.');
    });
    selectVehiculoDefecto.addEventListener('change', (e) => {
      const val = e.target.value ? Number(e.target.value) : null;
      PreferencesStore.set('defaultVehicleId', val);
      this.notificar('Vehículo por defecto actualizado.');
    });

    return crearNodo('article', { clases: 'settings-card' }, [
      crearNodo('h2', { clases: 'settings-card-title', texto: 'Preferencias generales' }),
      crearNodo('p', { clases: 'settings-card-desc', texto: 'Las unidades y la moneda solo afectan la presentación; los datos siguen en km.' }),
      crearNodo('div', { clases: 'settings-fields' }, [
        crearNodo('div', { clases: 'settings-field' }, [
          crearNodo('label', { atributos: { for: 'pref-theme' }, texto: 'Tema' }),
          selectTema
        ]),
        crearNodo('div', { clases: 'settings-field' }, [
          crearNodo('label', { atributos: { for: 'pref-date' }, texto: 'Formato de fecha' }),
          selectFecha
        ]),
        crearNodo('div', { clases: 'settings-field' }, [
          crearNodo('label', { atributos: { for: 'pref-unit' }, texto: 'Unidad de distancia' }),
          selectUnidad
        ]),
        crearNodo('div', { clases: 'settings-field' }, [
          crearNodo('label', { atributos: { for: 'pref-currency' }, texto: 'Moneda' }),
          selectMoneda
        ]),
        crearNodo('div', { clases: 'settings-field' }, [
          crearNodo('label', { atributos: { for: 'pref-default-vehicle' }, texto: 'Vehículo por defecto' }),
          selectVehiculoDefecto
        ])
      ])
    ]);
  }

  // construye la tarjeta de exportacion e importacion json
  crearTarjetaRespaldo() {
    const btnExportar = crearNodo('button', {
      clases: 'btn btn--primary',
      atributos: { type: 'button' },
      texto: 'Exportar respaldo JSON'
    });

    const inputArchivo = crearNodo('input', {
      atributos: { id: 'import-json-file', type: 'file', accept: 'application/json,.json' }
    });

    btnExportar.addEventListener('click', async () => {
      btnExportar.disabled = true;
      try {
        const respaldo = await RespaldoRepo.exportar(PreferencesStore.getAll());
        const blob = new Blob([JSON.stringify(respaldo, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = `alambre-y-tirro-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(enlace);
        enlace.click();
        enlace.remove();
        URL.revokeObjectURL(url);
        this.notificar('Respaldo JSON descargado correctamente.');
      } catch (error) {
        this.notificar(error.message || 'No se pudo exportar el respaldo.', 'error');
      } finally {
        btnExportar.disabled = false;
      }
    });

    inputArchivo.addEventListener('change', async (e) => {
      const archivo = e.target.files && e.target.files[0];
      if (!archivo) return;

      try {
        const texto = await archivo.text();
        const json = JSON.parse(texto);
        const validacion = RespaldoDomain.validarRespaldo(json);

        if (!validacion.valido) {
          this.notificar(validacion.error, 'error');
          inputArchivo.value = '';
          return;
        }

        const { vehiculos, servicios, repuestos, cargas, tienePreferencias } = validacion.resumen;
        this.dialogoActivo = new ConfirmDialog({
          titulo: 'Confirmar importación de respaldo',
          mensaje: `Se reemplazarán todos los datos actuales por: ${vehiculos} vehículos, ${servicios} servicios, ${repuestos} repuestos y ${cargas} cargas.`,
          detalle: tienePreferencias
            ? 'El archivo también incluye preferencias guardadas y se aplicarán al confirmar.'
            : 'El archivo no incluye preferencias; se conservarán tus ajustes actuales.',
          etiquetaConfirmar: 'Importar y reemplazar',
          variante: 'primary'
        });

        const confirmado = await this.dialogoActivo.abrir();
        if (!confirmado) {
          inputArchivo.value = '';
          return;
        }

        await RespaldoRepo.importar(json);
        if (tienePreferencias) {
          PreferencesStore.setMany(json.preferences);
        }
        this.notificar('Respaldo importado correctamente.');
        await this.cargarEstadoInicial();
      } catch (error) {
        this.notificar('El archivo seleccionado no es un JSON válido o falló la importación.', 'error');
      } finally {
        inputArchivo.value = '';
      }
    });

    return crearNodo('article', { clases: 'settings-card' }, [
      crearNodo('h2', { clases: 'settings-card-title', texto: 'Respaldo de datos' }),
      crearNodo('p', { clases: 'settings-card-desc', texto: 'Exporta tus vehículos, servicios, repuestos, cargas y preferencias a JSON, o restaura un archivo validado. Las fotos propias no se incluyen.' }),
      crearNodo('div', { clases: 'settings-actions' }, [btnExportar]),
      crearNodo('div', { clases: 'settings-field' }, [
        crearNodo('label', { atributos: { for: 'import-json-file' }, texto: 'Importar respaldo (.json)' }),
        inputArchivo
      ])
    ]);
  }

  // datos de demostracion para probar todas las vistas
  crearTarjetaDemo() {
    const boton = crearNodo('button', {
      clases: 'btn btn--secondary',
      atributos: { type: 'button' },
      texto: 'Cargar datos de demo'
    });

    boton.addEventListener('click', () => this.cargarDemo(boton));

    return crearNodo('article', { clases: 'settings-card' }, [
      crearNodo('h2', { clases: 'settings-card-title', texto: 'Datos de demo' }),
      crearNodo('p', {
        clases: 'settings-card-desc',
        texto: 'Reemplaza los datos actuales por 3 vehículos, 7 servicios, 5 repuestos y 9 cargas para probar todas las vistas.'
      }),
      crearNodo('div', { clases: 'settings-actions' }, [boton])
    ]);
  }

  async cargarDemo(boton) {
    const confirmado = await new ConfirmDialog({
      titulo: 'Cargar datos de demo',
      mensaje: 'Se eliminarán los datos actuales y se cargará el conjunto de demostración.',
      detalle: 'Exportá un respaldo primero si querés conservar lo que ya cargaste.',
      etiquetaConfirmar: 'Cargar demo'
    }).abrir();

    if (!confirmado) return;

    boton.disabled = true;
    try {
      const resumen = await DemoRepo.cargar();
      this.notificar(
        `Demo cargada: ${resumen.vehiculos} vehículos, ${resumen.servicios} servicios, ` +
        `${resumen.repuestos} repuestos y ${resumen.cargas} cargas.`
      );
      await this.cargarEstadoInicial();
    } catch (error) {
      this.notificar(error.message || 'No se pudo cargar la demo.', 'error');
    } finally {
      boton.disabled = false;
    }
  }

  // construye la tarjeta de almacenamiento y borrado total
  crearTarjetaAlmacenamiento() {
    const btnPersistir = crearNodo('button', {
      clases: 'btn btn--secondary',
      atributos: { type: 'button' },
      texto: 'Solicitar almacenamiento persistente'
    });

    const btnBorrarTodo = crearNodo('button', {
      clases: 'btn btn--danger',
      atributos: { type: 'button' },
      texto: 'Eliminar todos los datos'
    });

    btnPersistir.addEventListener('click', async () => {
      if (!navigator.storage || !navigator.storage.persist) {
        this.notificar('Tu navegador no soporta almacenamiento persistente.', 'error');
        return;
      }
      const concedido = await navigator.storage.persist();
      await this.actualizarInfoAlmacenamiento();
      this.render();
      this.notificar(
        concedido ? 'Almacenamiento persistente activado.' : 'El navegador no concedió persistencia automática.',
        concedido ? 'success' : 'error'
      );
    });

    btnBorrarTodo.addEventListener('click', async () => {
      this.dialogoActivo = new ConfirmTextDialog({
        titulo: 'Eliminar todos los datos',
        mensaje: 'Esta acción borrará permanentemente todos los vehículos, servicios, repuestos y cargas de combustible.',
        palabraClave: 'BORRAR',
        etiquetaConfirmar: 'Eliminar todo'
      });

      const confirmado = await this.dialogoActivo.abrir();
      if (!confirmado) return;

      btnBorrarTodo.disabled = true;
      try {
        await RespaldoRepo.borrarTodo();
        PreferencesStore.reset();
        this.notificar('Todos los datos fueron eliminados.');
        await this.cargarEstadoInicial();
      } catch (error) {
        this.notificar(error.message || 'No se pudieron eliminar los datos.', 'error');
      } finally {
        btnBorrarTodo.disabled = false;
      }
    });

    return crearNodo('article', { clases: 'settings-card settings-card--danger' }, [
      crearNodo('h2', { clases: 'settings-card-title', texto: 'Almacenamiento y reinicio' }),
      crearNodo('div', { clases: 'settings-storage-box' }, [
        crearNodo('span', { texto: `Espacio utilizado: ${this.infoAlmacenamiento.usado}` }),
        crearNodo('span', { texto: `Cuota estimada: ${this.infoAlmacenamiento.cuota}` }),
        crearNodo('span', { texto: `Persistencia del navegador: ${this.infoAlmacenamiento.persistente}` })
      ]),
      crearNodo('div', { clases: 'settings-actions' }, [btnPersistir, btnBorrarTodo])
    ]);
  }

  render() {
    const zonaContenido = this.elemento.querySelector('.view-content');
    limpiarNodo(zonaContenido);

    this.tabs = new SectionTabs({
      secciones: [
        { id: 'preferencias', etiqueta: 'Preferencias' },
        { id: 'respaldo', etiqueta: 'Respaldo' },
        { id: 'demo', etiqueta: 'Demo' },
        { id: 'almacenamiento', etiqueta: 'Almacenamiento' }
      ],
      activa: this.seccionActiva,
      alCambiar: (id) => this.aplicarSeccion(id)
    });

    const grid = crearNodo('div', { clases: 'settings-grid' }, [
      crearNodo('div', { clases: 'view-section', atributos: { 'data-seccion': 'preferencias' } }, [this.crearTarjetaPreferencias()]),
      crearNodo('div', { clases: 'view-section', atributos: { 'data-seccion': 'respaldo' } }, [this.crearTarjetaRespaldo()]),
      crearNodo('div', { clases: 'view-section', atributos: { 'data-seccion': 'demo' } }, [this.crearTarjetaDemo()]),
      crearNodo('div', { clases: 'view-section', atributos: { 'data-seccion': 'almacenamiento' } }, [this.crearTarjetaAlmacenamiento()])
    ]);

    zonaContenido.appendChild(this.tabs.nodo);
    zonaContenido.appendChild(grid);
    this.aplicarSeccion(this.seccionActiva);
  }

  aplicarSeccion(id) {
    this.seccionActiva = id;
    this.elemento.querySelectorAll('.view-section').forEach((seccion) => {
      seccion.classList.toggle('is-active', seccion.dataset.seccion === id);
    });
  }

  destroy() {
    if (this.dialogoActivo && this.dialogoActivo.destroy) this.dialogoActivo.destroy();
    if (this.elemento) this.elemento.remove();
    this.dialogoActivo = null;
    this.elemento = null;
  }
}