// Vista #service/new y #service/:id/edit: alta y edicion de un servicio.
class ServicioFormView {
  constructor(contenedor, params = {}, preferencias = {}) {
    this.contenedor = contenedor;
    this.id = params.id ? Number(params.id) : null;
    this.preferencias = preferencias;
    this.vehiculos = [];
    this.servicio = null;
    this.formulario = null;
    this.estado = null;
    this.toast = new Toast();
    this.elemento = null;
  }

  async mount() {
    limpiarNodo(this.contenedor);
    this.elemento = crearNodo('section', { clases: 'view' });
    this.contenedor.appendChild(this.elemento);
    this.estado = new LoadingState({ mensaje: 'Cargando formulario…' }).mount(this.elemento);

    try {
      const [vehiculos, servicio] = await Promise.all([
        VehiculosRepo.listar(),
        this.id ? ServiciosRepo.obtener(this.id) : Promise.resolve(null)
      ]);

      if (this.id && !servicio) {
        this.estado.destroy();
        this.estado = new ErrorState({
          titulo: 'Servicio no encontrado',
          mensaje: `No existe un servicio con el ID ${this.id}.`,
          accion: { etiqueta: 'Volver a servicios', alHacerClick: () => { window.location.hash = '#services'; } }
        }).mount(this.elemento);
        return this;
      }

      this.servicio = servicio;
      this.vehiculos = vehiculos.filter((vehiculo) =>
        vehiculo.active || (servicio && Number(vehiculo.id) === Number(servicio.vehicleId))
      );

      if (!this.vehiculos.length) {
        this.estado.destroy();
        this.estado = new EmptyState({
          titulo: 'No hay vehículos disponibles',
          mensaje: 'Agregá o reactivá un vehículo para registrar servicios.',
          accion: { etiqueta: 'Ir a vehículos', alHacerClick: () => { window.location.hash = '#vehicles'; } }
        }).mount(this.elemento);
        return this;
      }

      this.estado.destroy();
      this.estado = null;
      this.renderizar();
    } catch (error) {
      if (this.estado) this.estado.destroy();
      this.estado = new ErrorState({
        titulo: 'No se pudo abrir el formulario',
        mensaje: error.message,
        accion: { etiqueta: 'Reintentar', alHacerClick: () => this.mount() }
      }).mount(this.elemento);
    }

    return this;
  }

  renderizar() {
    const esEdicion = Boolean(this.id);

    this.formulario = new ServiceForm({
      servicio: this.servicio,
      vehiculos: this.vehiculos,
      alEnviar: (form) => this.guardar(form)
    });

    const acciones = crearNodo('div', { clases: 'form-actions' }, [
      crearNodo('a', {
        clases: 'btn btn--secondary',
        atributos: { href: esEdicion ? `#service/${this.id}` : '#services' },
        texto: 'Cancelar'
      }),
      crearNodo('button', {
        clases: 'btn btn--primary',
        atributos: { type: 'submit', form: 'service-form' },
        texto: esEdicion ? 'Guardar cambios' : 'Registrar servicio'
      })
    ]);

    this.elemento.append(
      crearNodo('a', { clases: 'back-link', atributos: { href: '#services' }, texto: '← Volver a servicios' }),
      crearNodo('header', { clases: 'view-header' }, [
        crearNodo('div', {}, [
          crearNodo('h1', { clases: 'view-title', texto: esEdicion ? 'Editar servicio' : 'Registrar servicio' }),
          crearNodo('p', { clases: 'view-subtitle', texto: 'Las tareas y los repuestos se suman al costo total.' })
        ])
      ]),
      crearNodo('div', { clases: 'form-panel' })
    );

    const panel = this.elemento.querySelector('.form-panel');
    this.formulario.mount(panel);
    panel.appendChild(acciones);
  }

  async guardar(formulario) {
    const datos = formulario.obtenerDatos();
    const vehiculo = this.vehiculos.find((item) => Number(item.id) === Number(datos.vehicleId));

    if (!formulario.validar({
      odometroVehiculo: vehiculo ? vehiculo.odometer : 0,
      servicioActual: this.servicio
    })) {
      formulario.enfocarPrimerError();
      return;
    }

    const boton = this.elemento.querySelector('.form-actions .btn--primary');
    const textoOriginal = boton.textContent;
    formulario.establecerGuardando(true);
    boton.disabled = true;
    boton.textContent = 'Guardando…';

    try {
      let servicioId = this.id;
      if (this.id) {
        await ServiciosRepo.actualizar(this.id, datos);
      } else {
        const creado = await ServiciosRepo.crear(datos);
        servicioId = creado.id;
      }

      this.toast.mostrar(this.id ? 'Servicio actualizado.' : 'Servicio registrado.', 'success');
      window.location.hash = `#service/${servicioId}`;
    } catch (error) {
      formulario.establecerGuardando(false);
      boton.disabled = false;
      boton.textContent = textoOriginal;
      this.toast.mostrar(error.message, 'error');
    }
  }

  destroy() {
    if (this.formulario) this.formulario.destroy();
    if (this.estado) this.estado.destroy();
    if (this.toast) this.toast.destroy();
    if (this.elemento) this.elemento.remove();
    this.formulario = null;
    this.estado = null;
    this.elemento = null;
  }
}
