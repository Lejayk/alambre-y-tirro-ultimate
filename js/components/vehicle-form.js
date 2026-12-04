// Formulario de alta y edicion de vehiculos. No guarda: valida y avisa.
class VehicleForm {
  constructor(opciones = {}) {
    this.vehiculo = opciones.vehiculo || null;
    this.alEnviar = opciones.alEnviar || null;
    this.campos = {};
    this.nodo = null;
    this.guardando = false;
    this.fotoActual = opciones.foto || null;
    this.fotoNueva = null;
    this.fotoQuitada = false;
    this.previewUrl = this.fotoActual ? URL.createObjectURL(this.fotoActual.blob) : null;
    this.zonaFoto = null;
  }

  mount(contenedor) {
    const vehiculo = this.vehiculo || {};
    const anioActual = new Date().getFullYear();

    const alias = this.crearCampo({
      id: 'vehicle-alias',
      etiqueta: 'Alias',
      valor: vehiculo.alias,
      atributos: { maxlength: 40, autocomplete: 'off', required: true }
    });

    const marca = this.crearCampo({
      id: 'vehicle-brand',
      etiqueta: 'Marca',
      valor: vehiculo.brand,
      atributos: { maxlength: 40, autocomplete: 'off', list: 'lista-marcas', required: true }
    });

    const modelo = this.crearCampo({
      id: 'vehicle-model',
      etiqueta: 'Modelo',
      valor: vehiculo.model,
      atributos: { maxlength: 40, autocomplete: 'off', list: 'lista-modelos', required: true }
    });

    const anio = this.crearCampo({
      id: 'vehicle-year',
      etiqueta: 'Año',
      tipo: 'number',
      valor: vehiculo.year || anioActual,
      atributos: { min: 1950, max: anioActual + 1, step: 1, required: true }
    });

    const placa = this.crearCampo({
      id: 'vehicle-plate',
      etiqueta: 'Placa',
      valor: vehiculo.plate,
      atributos: { maxlength: 12, autocomplete: 'off', required: true }
    });

    const tipo = this.crearSelect({
      id: 'vehicle-type',
      etiqueta: 'Tipo',
      valor: vehiculo.type,
      opciones: TIPOS_VEHICULO
    });

    const combustible = this.crearSelect({
      id: 'vehicle-fuelType',
      etiqueta: 'Combustible',
      valor: vehiculo.fuelType,
      opciones: COMBUSTIBLES
    });

    const odometro = this.crearCampo({
      id: 'vehicle-odometer',
      etiqueta: 'Odómetro actual (km)',
      tipo: 'number',
      valor: vehiculo.odometer !== undefined ? vehiculo.odometer : 0,
      atributos: { min: 0, max: LIMITE_ODOMETRO, step: 1, required: true }
    });

    const notas = this.crearCampo({
      id: 'vehicle-notes',
      etiqueta: 'Notas (opcional)',
      tipo: 'textarea',
      valor: vehiculo.notes,
      atributos: { maxlength: 400 }
    });

    const datalistMarcas = crearNodo('datalist', { atributos: { id: 'lista-marcas' } },
      CATALOGO_MARCAS.map((item) => crearNodo('option', { atributos: { value: item.nombre } }))
    );

    const datalistModelos = crearNodo('datalist', { atributos: { id: 'lista-modelos' } });

    const actualizarModelos = () => {
      limpiarNodo(datalistModelos);
      modelosDeMarca(marca.input.value).forEach((nombre) => {
        datalistModelos.appendChild(crearNodo('option', { atributos: { value: nombre } }));
      });
    };

    marca.input.addEventListener('input', actualizarModelos);
    actualizarModelos();

    this.nodo = crearNodo('form', {
      clases: 'vehicle-form',
      atributos: { id: 'vehicle-form', novalidate: 'novalidate' },
      eventos: {
        submit: (evento) => {
          evento.preventDefault();
          this.enviar();
        }
      }
    }, [
      this.crearZonaFoto(),
      crearNodo('div', { clases: 'form-grid' }, [
        alias.contenedor,
        crearNodo('div', { clases: 'form-grid form-grid--pair' }, [marca.contenedor, modelo.contenedor]),
        crearNodo('div', { clases: 'form-grid form-grid--pair' }, [anio.contenedor, placa.contenedor]),
        crearNodo('div', { clases: 'form-grid form-grid--pair' }, [tipo.contenedor, combustible.contenedor]),
        odometro.contenedor,
        notas.contenedor,
        datalistMarcas,
        datalistModelos,
        crearNodo('button', { clases: 'sr-only', atributos: { type: 'submit' }, texto: 'Guardar' })
      ])
    ]);

    contenedor.appendChild(this.nodo);
    return this;
  }

  crearZonaFoto() {
    this.zonaFoto = crearNodo('div', { clases: 'photo-field' });
    this.renderizarFoto();
    return this.zonaFoto;
  }

  renderizarFoto() {
    limpiarNodo(this.zonaFoto);

    const tieneFoto = Boolean(this.previewUrl);
    const input = crearNodo('input', {
      clases: 'sr-only',
      atributos: {
        id: 'vehicle-photo-input',
        type: 'file',
        accept: 'image/jpeg,image/png,image/webp'
      }
    });

    const error = crearNodo('p', { clases: 'field-error', atributos: { role: 'alert' } });

    input.addEventListener('change', async () => {
      const archivo = input.files && input.files[0];
      input.value = '';
      if (!archivo) return;

      error.textContent = '';
      try {
        const normalizada = await normalizarImagen(archivo);
        if (this.previewUrl) URL.revokeObjectURL(this.previewUrl);
        this.fotoNueva = normalizada;
        this.fotoQuitada = false;
        this.previewUrl = URL.createObjectURL(normalizada.blob);
        this.renderizarFoto();
      } catch (fallo) {
        error.textContent = fallo.message;
      }
    });

    const botones = [
      crearNodo('button', {
        clases: 'btn btn--secondary btn--sm',
        atributos: { type: 'button' },
        eventos: { click: () => input.click() }
      }, [tieneFoto ? 'Cambiar foto' : 'Elegir foto'])
    ];

    if (tieneFoto) {
      botones.push(crearNodo('button', {
        clases: 'btn btn--ghost btn--sm btn--danger',
        atributos: { type: 'button' },
        eventos: { click: () => this.quitarFoto() }
      }, ['Quitar foto']));
    }

    botones.push(input);

    const contenido = tieneFoto
      ? [
        crearNodo('img', {
          clases: 'photo-preview',
          atributos: { src: this.previewUrl, alt: 'Foto del vehículo' }
        }),
        crearNodo('span', { clases: 'photo-status', texto: this.describirFoto() })
      ]
      : [
        crearNodo('div', { clases: 'photo-placeholder' }, [
          crearIconoSvg('M4 6h16v12H4zM8 6l2-2h4l2 2', { tamano: 30 }),
          crearNodo('span', { texto: 'Sin foto propia: se usa la imagen del tipo' })
        ])
      ];

    this.zonaFoto.appendChild(crearNodo('div', { clases: 'photo-body' }, [
      ...contenido,
      crearNodo('div', { clases: 'photo-controls' }, botones)
    ]));
    this.zonaFoto.appendChild(error);
  }

  describirFoto() {
    const foto = this.fotoNueva || this.fotoActual;
    if (!foto) return '';
    const kb = Math.max(1, Math.round((foto.blob.size || 0) / 1024));
    return `${foto.width}×${foto.height} · ${kb} KB`;
  }

  quitarFoto() {
    if (this.previewUrl) URL.revokeObjectURL(this.previewUrl);
    this.previewUrl = null;
    this.fotoNueva = null;
    this.fotoQuitada = true;
    this.renderizarFoto();
  }

  obtenerCambioFoto() {
    if (this.fotoNueva) return { tipo: 'nueva', foto: this.fotoNueva };
    if (this.fotoQuitada) return { tipo: 'quitar' };
    return { tipo: 'ninguno' };
  }

  crearCampo(opciones) {
    const id = opciones.id;
    const idError = `${id}-error`;
    const atributos = {
      id,
      name: id.replace('vehicle-', ''),
      'aria-describedby': idError,
      'aria-invalid': 'false',
      ...(opciones.atributos || {})
    };

    let input;
    if (opciones.tipo === 'textarea') {
      input = crearNodo('textarea', { clases: 'field-input', atributos: { ...atributos, rows: 3 } });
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

    this.campos[id.replace('vehicle-', '')] = { contenedor, input, error };
    return { contenedor, input, error };
  }

  crearSelect(opciones) {
    const id = opciones.id;
    const idError = `${id}-error`;
    const input = crearNodo('select', {
      clases: 'field-input',
      atributos: {
        id,
        name: id.replace('vehicle-', ''),
        'aria-describedby': idError,
        'aria-invalid': 'false'
      }
    }, opciones.opciones.map((item) => crearNodo('option', {
      atributos: { value: item.valor },
      texto: item.etiqueta
    })));

    if (opciones.valor) input.value = opciones.valor;

    const error = crearNodo('p', { clases: 'field-error', atributos: { id: idError, role: 'alert' } });
    const contenedor = crearNodo('div', { clases: 'field' }, [
      crearNodo('label', { clases: 'field-label', atributos: { for: id }, texto: opciones.etiqueta }),
      input,
      error
    ]);

    this.campos[id.replace('vehicle-', '')] = { contenedor, input, error };
    return { contenedor, input, error };
  }

  obtenerDatos() {
    return normalizarVehiculo({
      alias: this.campos.alias.input.value,
      brand: this.campos.brand.input.value,
      model: this.campos.model.input.value,
      year: this.campos.year.input.value,
      plate: this.campos.plate.input.value,
      type: this.campos.type.input.value,
      fuelType: this.campos.fuelType.input.value,
      odometer: this.campos.odometer.input.value,
      notes: this.campos.notes.input.value,
      active: this.vehiculo ? this.vehiculo.active : true
    });
  }

  validar(contexto) {
    this.limpiarErrores();
    const resultado = validarVehiculo(this.obtenerDatos(), contexto);

    Object.entries(resultado.errores).forEach(([campo, mensaje]) => {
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
  }

  enfocarPrimerError() {
    const primero = this.nodo.querySelector('[aria-invalid="true"]');
    if (primero) primero.focus();
  }

  establecerGuardando(valor) {
    this.guardando = Boolean(valor);
    this.nodo.querySelectorAll('input, select, textarea').forEach((campo) => {
      campo.disabled = this.guardando;
    });
  }

  enviar() {
    if (this.guardando) return;
    if (typeof this.alEnviar === 'function') this.alEnviar(this);
  }

  destroy() {
    if (this.previewUrl) URL.revokeObjectURL(this.previewUrl);
    if (this.nodo) this.nodo.remove();
    this.previewUrl = null;
    this.nodo = null;
    this.campos = {};
  }
}
