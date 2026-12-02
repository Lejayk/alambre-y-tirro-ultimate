// Vista #part/new y #part/:id/edit: alta y edicion de un repuesto.
class PartFormView {
  constructor(contenedor, params = {}, preferencias = {}) {
    this.contenedor = contenedor;
    this.id = params.id ? Number(params.id) : null;
    this.preferencias = preferencias;
    this.vehiculos = [];
    this.repuesto = null;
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
      const [vehiculos, repuesto] = await Promise.all([
        VehiculosRepo.listar(),
        this.id ? RepuestosRepo.obtener(this.id) : Promise.resolve(null)
      ]);

      if (this.id && !repuesto) {
        this.estado.destroy();
        this.estado = new ErrorState({
          titulo: 'Repuesto no encontrado',
          mensaje: `No existe un repuesto con el ID ${this.id}.`,
          accion: { etiqueta: 'Volver a repuestos', alHacerClick: () => { window.location.hash = '#parts'; } }
        }).mount(this.elemento);
        return this;
      }

      this.repuesto = repuesto;
      this.vehiculos = vehiculos.filter((vehiculo) =>
        vehiculo.active || (repuesto && Number(vehiculo.id) === Number(repuesto.vehicleId))
      );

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

    this.formulario = new PartForm({
      repuesto: this.repuesto,
      vehiculos: this.vehiculos,
      incluirVehiculo: true,
      alEnviar: (form) => this.guardar(form)
    });

    const acciones = crearNodo('div', { clases: 'form-actions' }, [
      crearNodo('a', {
        clases: 'btn btn--secondary',
        atributos: { href: esEdicion ? `#part/${this.id}` : '#parts' },
        texto: 'Cancelar'
      }),
      crearNodo('button', {
        clases: 'btn btn--primary',
        atributos: { type: 'submit', form: 'part-form' },
        texto: esEdicion ? 'Guardar cambios' : 'Registrar repuesto'
      })
    ]);

    this.elemento.append(
      crearNodo('a', { clases: 'back-link', atributos: { href: '#parts' }, texto: '← Volver a repuestos' }),
      crearNodo('header', { clases: 'view-header' }, [
        crearNodo('div', {}, [
          crearNodo('h1', { clases: 'view-title', texto: esEdicion ? 'Editar repuesto' : 'Registrar repuesto' }),
          crearNodo('p', { clases: 'view-subtitle', texto: 'El costo total es editable si la factura difiere de cantidad × costo unitario.' })
        ])
      ]),
      crearNodo('div', { clases: 'form-panel' })
    );

    const panel = this.elemento.querySelector('.form-panel');
    this.formulario.mount(panel);
    panel.appendChild(acciones);
  }

  async guardar(formulario) {
    if (!formulario.validar({ ahora: new Date() })) {
      formulario.enfocarPrimerError();
      return;
    }

    const datos = formulario.obtenerDatos();
    const boton = this.elemento.querySelector('.form-actions .btn--primary');
    const textoOriginal = boton.textContent;
    formulario.establecerGuardando(true);
    boton.disabled = true;
    boton.textContent = 'Guardando…';

    try {
      let repuestoId = this.id;
      if (this.id) {
        await RepuestosRepo.actualizar(this.id, datos);
      } else {
        const creado = await RepuestosRepo.crear(datos);
        repuestoId = creado.id;
      }

      this.toast.mostrar(this.id ? 'Repuesto actualizado.' : 'Repuesto registrado.', 'success');
      window.location.hash = `#part/${repuestoId}`;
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
