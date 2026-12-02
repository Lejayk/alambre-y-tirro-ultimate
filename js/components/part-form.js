// Formulario de repuestos. Se usa desde el detalle del servicio y desde #parts.
class PartForm {
  constructor(opciones = {}) {
    this.repuesto = opciones.repuesto || null;
    this.vehiculos = opciones.vehiculos || [];
    this.incluirVehiculo = Boolean(opciones.incluirVehiculo);
    this.alEnviar = opciones.alEnviar || null;
    this.campos = {};
    this.nodo = null;
    this.guardando = false;
    this.totalManual = Boolean(opciones.repuesto);
  }

  mount(contenedor) {
    const repuesto = this.repuesto || {};

    if (this.incluirVehiculo) {
      this.campos.vehicleId = this.crearSelect({
        id: 'part-vehicleId',
        etiqueta: 'Vehículo (opcional)',
        valor: repuesto.vehicleId || '',
        opciones: [
          { valor: '', etiqueta: 'Sin vehículo' },
          ...this.vehiculos.map((vehiculo) => ({
            valor: String(vehiculo.id),
            etiqueta: vehiculo.alias
          }))
        ]
      });
    }

    this.campos.name = this.crearCampo({
      id: 'part-name',
      etiqueta: 'Nombre',
      valor: repuesto.name,
      atributos: { maxlength: 60, required: true }
    });

    this.campos.category = this.crearSelect({
      id: 'part-category',
      etiqueta: 'Categoría',
      valor: repuesto.category,
      opciones: CATEGORIAS_REPUESTO
    });

    this.campos.date = this.crearCampo({
      id: 'part-date',
      etiqueta: 'Fecha',
      tipo: 'date',
      valor: (repuesto.date || aIsoLocal()).slice(0, 10),
      atributos: { required: true }
    });

    this.campos.quantity = this.crearCampo({
      id: 'part-quantity',
      etiqueta: 'Cantidad',
      tipo: 'number',
      valor: repuesto.quantity !== undefined ? repuesto.quantity : 1,
      atributos: { min: 1, step: 1, required: true }
    });

    this.campos.unitCost = this.crearCampo({
      id: 'part-unitCost',
      etiqueta: 'Costo unitario',
      tipo: 'number',
      valor: repuesto.unitCost !== undefined ? repuesto.unitCost : 0,
      atributos: { min: 0, step: '0.01' }
    });

    this.campos.totalCost = this.crearCampo({
      id: 'part-totalCost',
      etiqueta: 'Costo total (editable)',
      tipo: 'number',
      valor: repuesto.totalCost !== undefined ? repuesto.totalCost : 0,
      atributos: { min: 0, step: '0.01' }
    });

    this.campos.brand = this.crearCampo({
      id: 'part-brand',
      etiqueta: 'Marca (opcional)',
      valor: repuesto.brand,
      atributos: { maxlength: 40 }
    });

    this.campos.partNumber = this.crearCampo({
      id: 'part-partNumber',
      etiqueta: 'Número de parte (opcional)',
      valor: repuesto.partNumber,
      atributos: { maxlength: 40 }
    });

    this.campos.supplier = this.crearCampo({
      id: 'part-supplier',
      etiqueta: 'Proveedor (opcional)',
      valor: repuesto.supplier,
      atributos: { maxlength: 60 }
    });

    this.campos.notes = this.crearCampo({
      id: 'part-notes',
      etiqueta: 'Notas (opcional)',
      tipo: 'textarea',
      valor: repuesto.notes,
      atributos: { rows: 2, maxlength: 400 }
    });

    const recalcular = () => {
      if (this.totalManual) return;
      const cantidad = Number(this.campos.quantity.input.value || 0);
      const unitario = Number(this.campos.unitCost.input.value || 0);
      const total = Math.round(cantidad * unitario * 100) / 100;
      this.campos.totalCost.input.value = total.toFixed(2);
    };

    this.campos.quantity.input.addEventListener('input', recalcular);
    this.campos.unitCost.input.addEventListener('input', recalcular);
    this.campos.totalCost.input.addEventListener('input', () => {
      this.totalManual = true;
    });

    this.nodo = crearNodo('form', {
      clases: 'part-form',
      atributos: { id: 'part-form', novalidate: 'novalidate' },
      eventos: {
        submit: (evento) => {
          evento.preventDefault();
          this.enviar();
        }
      }
    }, [
      crearNodo('div', { clases: 'form-grid' }, [
        this.campos.name.contenedor,
        ...(this.incluirVehiculo ? [this.campos.vehicleId.contenedor] : []),
        crearNodo('div', { clases: 'form-grid form-grid--pair' }, [
          this.campos.category.contenedor,
          this.campos.date.contenedor
        ]),
        crearNodo('div', { clases: 'form-grid form-grid--pair' }, [
          this.campos.quantity.contenedor,
          this.campos.unitCost.contenedor
        ]),
        this.campos.totalCost.contenedor,
        crearNodo('div', { clases: 'form-grid form-grid--pair' }, [
          this.campos.brand.contenedor,
          this.campos.partNumber.contenedor
        ]),
        this.campos.supplier.contenedor,
        this.campos.notes.contenedor,
        crearNodo('button', { clases: 'sr-only', atributos: { type: 'submit' }, texto: 'Guardar' })
      ])
    ]);

    contenedor.appendChild(this.nodo);
    return this;
  }

  crearCampo(opciones) {
    const id = opciones.id;
    const idError = `${id}-error`;
    const atributos = {
      id,
      name: id.replace('part-', ''),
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

    this.campos[id.replace('part-', '')] = { contenedor, input, error };
    return { contenedor, input, error };
  }

  crearSelect(opciones) {
    const id = opciones.id;
    const idError = `${id}-error`;
    const input = crearNodo('select', {
      clases: 'field-input',
      atributos: { id, name: id.replace('part-', ''), 'aria-describedby': idError, 'aria-invalid': 'false' }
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

    this.campos[id.replace('part-', '')] = { contenedor, input, error };
    return { contenedor, input, error };
  }

  obtenerDatos() {
    const vehicleId = this.incluirVehiculo
      ? this.campos.vehicleId.input.value
      : (this.repuesto ? this.repuesto.vehicleId : null);

    return normalizarRepuesto({
      vehicleId,
      date: this.campos.date.input.value,
      name: this.campos.name.input.value,
      category: this.campos.category.input.value,
      brand: this.campos.brand.input.value,
      partNumber: this.campos.partNumber.input.value,
      quantity: this.campos.quantity.input.value,
      unitCost: this.campos.unitCost.input.value === '' ? 0 : this.campos.unitCost.input.value,
      totalCost: this.campos.totalCost.input.value === '' ? 0 : this.campos.totalCost.input.value,
      supplier: this.campos.supplier.input.value,
      notes: this.campos.notes.input.value
    });
  }

  validar(contexto) {
    this.limpiarErrores();
    const resultado = validarRepuesto(this.obtenerDatos(), contexto);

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
  }
}
