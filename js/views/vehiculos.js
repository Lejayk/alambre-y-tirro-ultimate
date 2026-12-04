// Vista #vehicles: listado, filtros y CRUD completo de vehiculos.
class VehiculosView {
  constructor(contenedor, preferencias = {}) {
    this.contenedor = contenedor;
    this.preferencias = preferencias;
    this.vehiculos = [];
    this.fotosPorId = new Map();
    this.fotosUrls = [];
    this.tarjetas = [];
    this.pagina = 1;
    this.tamanoPagina = 6;
    this.seccionActiva = 'listado';
    this.estado = null;
    this.filtros = null;
    this.toast = new Toast();
    this.zonaFiltros = null;
    this.zonaLista = null;
    this.vehiculoEditando = null;
  }

  async mount() {
    this.render();
    await this.cargar();
    return this;
  }

  render() {
    limpiarNodo(this.contenedor);

    const agregar = crearNodo('button', {
      clases: 'btn btn--primary',
      atributos: { type: 'button' },
      eventos: { click: () => this.abrirFormulario(null) }
    }, ['Agregar vehículo']);

    const cabecera = crearNodo('header', { clases: 'view-header' }, [
      crearNodo('div', {}, [
        crearNodo('h1', { clases: 'view-title', texto: 'Vehículos' }),
        crearNodo('p', {
          clases: 'view-subtitle',
          texto: 'Administrá tu flota: datos, odómetro y estado de cada vehículo.'
        })
      ]),
      agregar
    ]);

    this.zonaFiltros = crearNodo('div', {
      clases: 'view-section',
      atributos: { 'data-seccion': 'filtros' }
    });
    this.zonaLista = crearNodo('div', {
      clases: 'view-content view-section',
      atributos: { 'data-seccion': 'listado' }
    });

    this.tabs = new SectionTabs({
      secciones: [
        { id: 'listado', etiqueta: 'Listado' },
        { id: 'filtros', etiqueta: 'Filtros' }
      ],
      activa: this.seccionActiva,
      alCambiar: (id) => this.aplicarSeccion(id)
    });

    this.elemento = crearNodo('section', { clases: 'view view--vehicles' }, [
      cabecera,
      this.tabs.nodo,
      this.zonaFiltros,
      this.zonaLista
    ]);

    this.contenedor.appendChild(this.elemento);

    this.filtros = new FilterBar({
      alCambiar: (filtros) => {
        this.filtrosActuales = filtros;
        this.pagina = 1;
        this.renderizarLista();
      }
    }).mount(this.zonaFiltros);

    this.zonaFiltros.appendChild(crearNodo('button', {
      clases: 'btn btn--ghost btn--sm section-back',
      atributos: { type: 'button' },
      eventos: { click: () => this.tabs.seleccionar('listado') }
    }, ['← Volver al listado']));

    this.filtrosActuales = this.filtros.obtenerFiltros();
    this.aplicarSeccion(this.seccionActiva);
  }

  aplicarSeccion(id) {
    this.seccionActiva = id;
    this.elemento.querySelectorAll('.view-section').forEach((seccion) => {
      seccion.classList.toggle('is-active', seccion.dataset.seccion === id);
    });
  }

  async cargar() {
    this.destruirEstado();
    this.destruirTarjetas();
    limpiarNodo(this.zonaLista);

    this.estado = new LoadingState({ mensaje: 'Cargando vehículos…' }).mount(this.zonaLista);

    try {
      const [vehiculos, fotos] = await Promise.all([
        VehiculosRepo.listar(),
        FotosVehiculosRepo.listarTodas()
      ]);

      this.vehiculos = vehiculos;
      this.fotosPorId = fotos;
      this.estado.destroy();
      this.estado = null;
      this.renderizarLista();
    } catch (error) {
      this.estado.destroy();
      this.estado = new ErrorState({
        titulo: 'No se pudieron cargar los vehículos',
        mensaje: error.message,
        accion: { etiqueta: 'Reintentar', alHacerClick: () => this.cargar() }
      }).mount(this.zonaLista);
    }
  }

  filtrar() {
    const filtros = this.filtrosActuales || { texto: '', type: '', fuelType: '', estado: 'todos' };

    return this.vehiculos.filter((vehiculo) => {
      if (filtros.estado === 'active' && !vehiculo.active) return false;
      if (filtros.estado === 'archived' && vehiculo.active) return false;
      if (filtros.type && vehiculo.type !== filtros.type) return false;
      if (filtros.fuelType && vehiculo.fuelType !== filtros.fuelType) return false;

      if (filtros.texto) {
        const texto = `${vehiculo.alias} ${vehiculo.brand} ${vehiculo.model} ${vehiculo.plate || ''}`
          .toLowerCase();
        if (!texto.includes(filtros.texto)) return false;
      }

      return true;
    });
  }

  renderizarLista() {
    this.destruirEstado();
    this.destruirTarjetas();
    limpiarNodo(this.zonaLista);

    const visibles = this.filtrar();

    if (!this.vehiculos.length) {
      this.estado = new EmptyState({
        titulo: 'Todavía no hay vehículos',
        mensaje: 'Agregá tu primer vehículo para empezar a registrar servicios y cargas.',
        accion: { etiqueta: 'Agregar vehículo', alHacerClick: () => this.abrirFormulario(null) }
      }).mount(this.zonaLista);
      return;
    }

    if (!visibles.length) {
      this.estado = new EmptyState({
        titulo: 'Sin resultados',
        mensaje: 'Ningún vehículo coincide con los filtros aplicados.',
        accion: { etiqueta: 'Limpiar filtros', alHacerClick: () => this.filtros.limpiar() }
      }).mount(this.zonaLista);
      return;
    }

    const totalPaginas = Math.max(1, Math.ceil(visibles.length / this.tamanoPagina));
    if (this.pagina > totalPaginas) this.pagina = totalPaginas;
    const inicio = (this.pagina - 1) * this.tamanoPagina;
    const paginaItems = visibles.slice(inicio, inicio + this.tamanoPagina);

    const grilla = crearNodo('div', { clases: 'vehicle-grid' });
    this.zonaLista.appendChild(grilla);

    paginaItems.forEach((vehiculo) => {
      const foto = this.fotosPorId.get(Number(vehiculo.id));
      const fotoUrl = foto ? URL.createObjectURL(foto.blob) : null;
      if (fotoUrl) this.fotosUrls.push(fotoUrl);

      const tarjeta = new VehicleCard({
        vehiculo,
        fotoUrl,
        unidad: this.preferencias.unidad || 'km',
        alEditar: (item) => this.abrirFormulario(item),
        alCambiarEstado: (item) => this.cambiarEstado(item),
        alEliminar: (item) => this.eliminar(item)
      }).mount(grilla);
      this.tarjetas.push(tarjeta);
    });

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

  abrirFormulario(vehiculo) {
    this.vehiculoEditando = vehiculo;

    let modal;
    const formulario = new VehicleForm({
      vehiculo,
      foto: vehiculo ? this.fotosPorId.get(Number(vehiculo.id)) || null : null,
      alEnviar: (form) => this.guardar(form, modal, Boolean(vehiculo))
    });

    modal = new Modal({
      titulo: vehiculo ? 'Editar vehículo' : 'Agregar vehículo',
      contenido: [],
      clase: 'modal--wide',
      acciones: [
        { etiqueta: 'Cancelar', variante: 'secondary', alHacerClick: () => modal.cerrar() },
        {
          etiqueta: vehiculo ? 'Guardar cambios' : 'Agregar vehículo',
          variante: 'primary',
          alHacerClick: () => formulario.enviar()
        }
      ]
    }).abrir();

    formulario.mount(modal.dialogo.querySelector('.modal-body'));
    formulario.campos.alias.input.focus();
  }

  async guardar(formulario, modal, esEdicion) {
    const datos = formulario.obtenerDatos();
    const contexto = {
      idActual: esEdicion && this.vehiculoEditando ? this.vehiculoEditando.id : null,
      odometroActual: esEdicion && this.vehiculoEditando ? this.vehiculoEditando.odometer : 0,
      placasActivas: this.vehiculos.filter((vehiculo) => vehiculo.active)
    };

    if (!formulario.validar(contexto)) {
      formulario.enfocarPrimerError();
      return;
    }

    const botonGuardar = modal.dialogo.querySelector('.modal-actions .btn--primary');
    const textoOriginal = botonGuardar ? botonGuardar.textContent : '';

    formulario.establecerGuardando(true);
    if (botonGuardar) {
      botonGuardar.disabled = true;
      botonGuardar.textContent = 'Guardando…';
    }

    const cambioFoto = formulario.obtenerCambioFoto();

    try {
      let vehiculoId = this.vehiculoEditando ? this.vehiculoEditando.id : null;

      if (esEdicion) {
        await VehiculosRepo.actualizar(this.vehiculoEditando.id, datos);
      } else {
        const creado = await VehiculosRepo.crear(datos);
        vehiculoId = creado.id;
      }

      let errorFoto = null;
      try {
        if (cambioFoto.tipo === 'nueva') {
          await FotosVehiculosRepo.guardar(vehiculoId, cambioFoto.foto);
        }
        if (cambioFoto.tipo === 'quitar') {
          await FotosVehiculosRepo.eliminar(vehiculoId);
        }
      } catch (fallo) {
        errorFoto = fallo;
      }

      modal.cerrar();
      this.toast.mostrar(
        errorFoto
          ? `Vehículo guardado, pero la foto falló: ${errorFoto.message}`
          : (esEdicion ? 'Vehículo actualizado.' : 'Vehículo agregado.'),
        errorFoto ? 'error' : 'success'
      );
      await this.cargar();
    } catch (error) {
      formulario.establecerGuardando(false);
      if (botonGuardar) {
        botonGuardar.disabled = false;
        botonGuardar.textContent = textoOriginal;
      }
      this.toast.mostrar(error.message, 'error');
    }
  }

  async cambiarEstado(vehiculo) {
    try {
      await VehiculosRepo.cambiarEstado(vehiculo.id, !vehiculo.active);
      this.toast.mostrar(
        vehiculo.active ? 'Vehículo archivado.' : 'Vehículo reactivado.',
        'success'
      );
      await this.cargar();
    } catch (error) {
      this.toast.mostrar(error.message, 'error');
    }
  }

  async eliminar(vehiculo) {
    try {
      const impacto = await VehiculosRepo.impactoEliminar(vehiculo.id);
      const detalle = `Impacto: ${this.contar(impacto.servicios, 'servicio', 'servicios')}, ${this.contar(impacto.repuestos, 'repuesto', 'repuestos')} y ${this.contar(impacto.cargas, 'carga', 'cargas')} de combustible. Esta acción no se puede deshacer.`;

      const confirmado = await new ConfirmDialog({
        titulo: `Eliminar ${vehiculo.alias}`,
        mensaje: 'El vehículo y todo su historial se borrarán de forma permanente.',
        detalle,
        etiquetaConfirmar: 'Eliminar vehículo'
      }).abrir();

      if (!confirmado) return;

      await VehiculosRepo.eliminar(vehiculo.id);
      this.toast.mostrar('Vehículo eliminado.', 'success');
      await this.cargar();
    } catch (error) {
      this.toast.mostrar(error.message, 'error');
    }
  }

  contar(cantidad, singular, plural) {
    return `${cantidad} ${cantidad === 1 ? singular : plural}`;
  }

  destruirTarjetas() {
    this.tarjetas.forEach((tarjeta) => tarjeta.destroy());
    this.tarjetas = [];
    this.fotosUrls.forEach((url) => URL.revokeObjectURL(url));
    this.fotosUrls = [];
  }

  destruirEstado() {
    if (this.estado) this.estado.destroy();
    this.estado = null;
  }

  destroy() {
    this.destruirTarjetas();
    this.destruirEstado();
    if (this.filtros) this.filtros.destroy();
    if (this.toast) this.toast.destroy();
    if (this.elemento) this.elemento.remove();
    this.filtros = null;
    this.elemento = null;
    this.vehiculos = [];
  }
}
