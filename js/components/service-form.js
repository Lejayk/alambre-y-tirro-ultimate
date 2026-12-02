// Formulario de alta y edicion de servicios. No guarda: valida y avisa.
class ServiceForm {
  constructor(opciones = {}) {
    this.servicio = opciones.servicio || null;
    this.vehiculos = opciones.vehiculos || [];
    this.alEnviar = opciones.alEnviar || null;
    this.campos = {};
    this.filasTareas = [];
    this.nodo = null;
    this.guardando = false;
  }

  mount(contenedor) {
    const servicio = this.servicio || {};
    const fechaInicial = servicio.date || aIsoLocal();

    this.campos.vehicleId = this.crearSelectCampo({
      id: 'service-vehicleId',
      etiqueta: 'Vehículo',
      valor: servicio.vehicleId,
      opciones: this.vehiculos.map((vehiculo) => ({
        valor: String(vehiculo.id),
        etiqueta: `${vehiculo.alias} · ${vehiculo.brand} ${vehiculo.model}`
      }))
    });

    this.campos.type = this.crearSelectCampo({
      id: 'service-type',
      etiqueta: 'Tipo',
      valor: servicio.type,
      opciones: TIPOS_SERVICIO
    });

    this.campos.category = this.crearSelectCampo({
      id: 'service-category',
      etiqueta: 'Categoría',
      valor: servicio.category,
      opciones: CATEGORIAS_SERVICIO
    });

    this.campos.status = this.crearSelectCampo({
      id: 'service-status',
      etiqueta: 'Estado',
      valor: servicio.status,
      opciones: ESTADOS_SERVICIO
    });

    this.campos.date = this.crearCampo({
      id: 'service-date',
      etiqueta: 'Fecha y hora',
      tipo: 'datetime-local',
      valor: fechaInicial,
      atributos: { required: true }
    });

    this.campos.odometer = this.crearCampo({
      id: 'service-odometer',
      etiqueta: 'Odómetro (km)',
      tipo: 'number',
      valor: servicio.odometer !== undefined ? servicio.odometer : 0,
      atributos: { min: 0, max: LIMITE_ODOMETRO, step: 1, required: true }
    });

    this.campos.shop = this.crearCampo({
      id: 'service-shop',
      etiqueta: 'Taller (opcional)',
      valor: servicio.shop,
      atributos: { maxlength: 80 }
    });

    this.campos.laborCost = this.crearCampo({
      id: 'service-laborCost',
      etiqueta: 'Mano de obra (opcional)',
      tipo: 'number',
      valor: servicio.laborCost !== undefined ? servicio.laborCost : 0,
      atributos: { min: 0, step: '0.01' }
    });

    this.campos.description = this.crearCampo({
      id: 'service-description',
      etiqueta: 'Descripción',
      tipo: 'textarea',
      valor: servicio.description,
      atributos: { rows: 3, maxlength: 400 }
    });

    this.campos.notes = this.crearCampo({
      id: 'service-notes',
      etiqueta: 'Notas (opcional)',
      tipo: 'textarea',
      valor: servicio.notes,
      atributos: { rows: 2, maxlength: 400 }
    });

    this.advertencia = crearNodo('p', {
      clases: 'form-warning',
      atributos: { role: 'status', 'aria-live': 'polite' }
    });

    this.listaTareas = crearNodo('div', { clases: 'task-list' });
    (servicio.tasks && servicio.tasks.length ? servicio.tasks : [])
      .forEach((tarea) => this.agregarTarea(tarea));

    const botonTarea = crearNodo('button', {
      clases: 'btn btn--secondary btn--sm',
      atributos: { type: 'button' },
      eventos: { click: () => this.agregarTarea(null, true) }
    }, ['Agregar tarea']);

    this.nodo = crearNodo('form', {
      clases: 'service-form',
      atributos: { id: 'service-form', novalidate: 'novalidate' },
      eventos: {
        submit: (evento) => {
          evento.preventDefault();
          this.enviar();
        }
      }
    }, [
      crearNodo('div', { clases: 'form-grid' }, [
        this.campos.vehicleId.contenedor,
        crearNodo('div', { clases: 'form-grid form-grid--pair' }, [
          this.campos.type.contenedor,
          this.campos.category.contenedor
        ]),
        crearNodo('div', { clases: 'form-grid form-grid--pair' }, [
          this.campos.date.contenedor,
          this.campos.status.contenedor
        ]),
        crearNodo('div', { clases: 'form-grid form-grid--pair' }, [
          this.campos.odometer.contenedor,
          this.campos.shop.contenedor
        ]),
        this.campos.description.contenedor,
        crearNodo('div', { clases: 'form-section' }, [
          crearNodo('div', { clases: 'form-section-header' }, [
            crearNodo('h2', { clases: 'form-section-title', texto: 'Tareas realizadas' }),
            botonTarea
          ]),
          this.listaTareas
        ]),
        this.campos.laborCost.contenedor,
        this.advertencia,
        this.campos.notes.contenedor,
        crearNodo('button', { clases: 'sr-only', atributos: { type: 'submit' }, texto: 'Guardar' })
      ])
    ]);

    this.campos.laborCost.input.addEventListener('input', () => this.actualizarAdvertencia());
    this.listaTareas.addEventListener('input', () => this.actualizarAdvertencia());

    contenedor.appendChild(this.nodo);
    return this;
  }

  crearCampo(opciones) {
    const id = opciones.id;
    const idError = `${id}-error`;
    const atributos = {
      id,
      name: id.replace('service-', ''),
      'aria-describedby': idError,
      'aria-invalid': 'false',
      ...(opciones.atributos || {})
    };

    let input;
    if (opciones.tipo === 'textarea') {
      input = crearNodo('textarea', { clases: 'field-input', atributos });
      if (opciones.valor) input.value = opciones.valor;
    } else {
      input = crearNodo('input', {
        clases: 'field-input',
        atributos: { ...atributos, type: opciones.tipo || 'text' }
      });
      if (opciones.valor !== undefined && opciones.valor !== null) input.value = opciones.valor;
    }

    const error = crearNodo('p', { clases: 'field-error', atributos: { id: idError, role: 'alert' } });
    const contenedor = crearNodo('div', { clases: 'field' }, [
      crearNodo('label', { clases: 'field-label', atributos: { for: id }, texto: opciones.etiqueta }),
      input,
      error
    ]);

    const clave = id.replace('service-', '');
    this.campos[clave] = { contenedor, input, error };
    return { contenedor, input, error };
  }

  crearSelectCampo(opciones) {
    const id = opciones.id;
    const idError = `${id}-error`;
    const input = crearNodo('select', {
      clases: 'field-input',
      atributos: { id, name: id.replace('service-', ''), 'aria-describedby': idError, 'aria-invalid': 'false' }
    }, opciones.opciones.map((item) => crearNodo('option', {
      atributos: { value: item.valor },
      texto: item.etiqueta
    })));

    if (opciones.valor !== undefined && opciones.valor !== null) input.value = String(opciones.valor);

    const error = crearNodo('p', { clases: 'field-error', atributos: { id: idError, role: 'alert' } });
    const contenedor = crearNodo('div', { clases: 'field' }, [
      crearNodo('label', { clases: 'field-label', atributos: { for: id }, texto: opciones.etiqueta }),
      input,
      error
    ]);

    const clave = id.replace('service-', '');
    this.campos[clave] = { contenedor, input, error };
    return { contenedor, input, error };
  }

  agregarTarea(valores, enfocar = false) {
    const tarea = valores || { name: '', cost: 0, notes: '' };

    const nombre = crearNodo('input', {
      clases: 'field-input',
      atributos: { type: 'text', placeholder: 'Nombre de la tarea', 'aria-label': 'Nombre de la tarea', maxlength: 60 }
    });
    const costo = crearNodo('input', {
      clases: 'field-input',
      atributos: { type: 'number', min: 0, step: '0.01', placeholder: '0', 'aria-label': 'Costo de la tarea' }
    });
    const notas = crearNodo('input', {
      clases: 'field-input',
      atributos: { type: 'text', placeholder: 'Notas', 'aria-label': 'Notas de la tarea', maxlength: 120 }
    });

    nombre.value = tarea.name || '';
    costo.value = tarea.cost !== undefined && tarea.cost !== null ? tarea.cost : '';
    notas.value = tarea.notes || '';

    const error = crearNodo('p', { clases: 'field-error', atributos: { role: 'alert' } });

    const fila = crearNodo('div', { clases: 'task-row' }, [
      nombre,
      costo,
      notas,
      crearNodo('button', {
        clases: 'btn btn--ghost btn--danger btn--sm',
        atributos: { type: 'button', 'aria-label': 'Quitar tarea' },
        eventos: {
          click: () => {
            this.filasTareas = this.filasTareas.filter((item) => item.fila !== fila);
            fila.remove();
            this.actualizarAdvertencia();
          }
        }
      }, ['Quitar']),
      error
    ]);

    this.filasTareas.push({ fila, nombre, costo, notas, error });
    this.listaTareas.appendChild(fila);
    if (enfocar) nombre.focus();
  }

  obtenerDatos() {
    const completado = this.campos.status.input.value === 'completed';
    const yaCompletado = this.servicio ? this.servicio.completedAt : null;

    return normalizarServicio({
      vehicleId: this.campos.vehicleId.input.value,
      type: this.campos.type.input.value,
      category: this.campos.category.input.value,
      status: this.campos.status.input.value,
      date: this.campos.date.input.value,
      odometer: this.campos.odometer.input.value,
      shop: this.campos.shop.input.value,
      description: this.campos.description.input.value,
      laborCost: this.campos.laborCost.input.value === '' ? 0 : this.campos.laborCost.input.value,
      notes: this.campos.notes.input.value,
      tasks: this.filasTareas.map((fila) => ({
        name: fila.nombre.value,
        cost: fila.costo.value === '' ? 0 : fila.costo.value,
        notes: fila.notas.value
      })),
      partIds: this.servicio ? this.servicio.partIds || [] : [],
      completedAt: completado ? yaCompletado || aIsoLocal() : null
    });
  }

  validar(contexto) {
    this.limpiarErrores();
    const resultado = validarServicio(this.obtenerDatos(), contexto);

    Object.entries(resultado.errores).forEach(([campo, mensaje]) => {
      if (campo.startsWith('tarea-')) {
        const indice = Number(campo.split('-')[1]);
        const fila = this.filasTareas[indice];
        if (fila) {
          fila.error.textContent = mensaje;
          fila.nombre.setAttribute('aria-invalid', 'true');
        }
        return;
      }

      const referencia = this.campos[campo];
      if (!referencia) return;
      referencia.error.textContent = mensaje;
      referencia.input.setAttribute('aria-invalid', 'true');
      referencia.contenedor.classList.add('field--invalid');
    });

    return resultado.valido;
  }

  limpiarErrores() {
    Object.values(this.campos).forEach((referencia) => {
      referencia.error.textContent = '';
      referencia.input.setAttribute('aria-invalid', 'false');
      referencia.contenedor.classList.remove('field--invalid');
    });
    this.filasTareas.forEach((fila) => {
      fila.error.textContent = '';
      fila.nombre.setAttribute('aria-invalid', 'false');
    });
  }

  actualizarAdvertencia() {
    const aviso = advertenciaManoDeObra(this.obtenerDatos());
    this.advertencia.textContent = aviso;
    this.advertencia.classList.toggle('form-warning--visible', Boolean(aviso));
  }

  enfocarPrimerError() {
    const primero = this.nodo.querySelector('[aria-invalid="true"]');
    if (primero) primero.focus();
  }

  establecerGuardando(valor) {
    this.guardando = Boolean(valor);
    this.nodo.querySelectorAll('input, select, textarea, button').forEach((campo) => {
      campo.disabled = this.guardando;
    });
  }

  enviar() {
    if (this.guardando) return;
    if (typeof this.alEnviar === 'function') this.alEnviar(this);
  }

  destroy() {
    if (this.nodo) this.nodo.remove();
    this.nodo = null;
    this.campos = {};
    this.filasTareas = [];
  }
}
