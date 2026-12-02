// Formulario de cargas de combustible. No guarda: valida y avisa.
class FuelForm {
  constructor(opciones = {}) {
    this.carga = opciones.carga || null;
    this.vehiculos = opciones.vehiculos || [];
    this.alEnviar = opciones.alEnviar || null;
    this.campos = {};
    this.nodo = null;
    this.guardando = false;
    this.totalManual = false;
  }

  mount(contenedor) {
    const carga = this.carga || {};
    const fechaInicial = carga.date || aIsoLocal();

    this.campos.vehicleId = this.crearSelect({
      id: 'fuel-vehicleId',
      etiqueta: 'Vehículo',
      valor: carga.vehicleId,
      opciones: this.vehiculos.map((vehiculo) => ({
        valor: String(vehiculo.id),
        etiqueta: `${vehiculo.alias} · ${vehiculo.brand} ${vehiculo.model}`
      }))
    });

    this.campos.date = this.crearCampo({
      id: 'fuel-date',
      etiqueta: 'Fecha y hora',
      tipo: 'datetime-local',
      valor: fechaInicial,
      atributos: { required: true }
    });

    this.campos.odometer = this.crearCampo({
      id: 'fuel-odometer',
      etiqueta: 'Odómetro (km)',
      tipo: 'number',
      valor: carga.odometer !== undefined ? carga.odometer : 0,
      atributos: { min: 0, max: LIMITE_ODOMETRO, step: 1, required: true }
    });

    this.campos.liters = this.crearCampo({
      id: 'fuel-liters',
      etiqueta: 'Litros',
      tipo: 'number',
      valor: carga.liters !== undefined ? carga.liters : 0,
      atributos: { min: 0, max: LIMITE_LITROS, step: '0.01', required: true }
    });

    this.campos.pricePerLiter = this.crearCampo({
      id: 'fuel-pricePerLiter',
      etiqueta: 'Precio por litro',
      tipo: 'number',
      valor: carga.pricePerLiter !== undefined ? carga.pricePerLiter : 0,
      atributos: { min: 0, step: '0.01' }
    });

    this.campos.totalCost = this.crearCampo({
      id: 'fuel-totalCost',
      etiqueta: 'Costo total (editable)',
      tipo: 'number',
      valor: carga.totalCost !== undefined ? carga.totalCost : 0,
      atributos: { min: 0, step: '0.01' }
    });

    this.campos.station = this.crearCampo({
      id: 'fuel-station',
      etiqueta: 'Estación (opcional)',
      valor: carga.station,
      atributos: { maxlength: 60 }
    });

    this.campos.notes = this.crearCampo({
      id: 'fuel-notes',
      etiqueta: 'Notas (opcional)',
      tipo: 'textarea',
      valor: carga.notes,
      atributos: { rows: 2, maxlength: 400 }
    });

    const tanque = crearNodo('input', {
      atributos: { type: 'checkbox', id: 'fuel-fullTank' }
    });
    tanque.checked = Boolean(carga.fullTank);

    this.campos.fullTank = {
      input: tanque,
      error: crearNodo('p', { clases: 'field-error', atributos: { role: 'alert' } })
    };

    const bloqueTanque = crearNodo('div', { clases: 'field' }, [
      crearNodo('label', { clases: 'field-check', atributos: { for: 'fuel-fullTank' } }, [
        tanque,
        crearNodo('span', { texto: 'Tanque lleno (necesario para calcular rendimiento)' })
      ]),
      this.campos.fullTank.error
    ]);

    const recalcular = () => {
      if (this.totalManual) return;
      const litros = Number(this.campos.liters.input.value || 0);
      const precio = Number(this.campos.pricePerLiter.input.value || 0);
      this.campos.totalCost.input.value = (Math.round(litros * precio * 100) / 100).toFixed(2);
    };

    this.campos.liters.input.addEventListener('input', recalcular);
    this.campos.pricePerLiter.input.addEventListener('input', recalcular);
    this.campos.totalCost.input.addEventListener('input', () => {
      this.totalManual = true;
    });

    this.nodo = crearNodo('form', {
      clases: 'fuel-form',
      atributos: { id: 'fuel-form', novalidate: 'novalidate' },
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
          this.campos.date.contenedor,
          this.campos.odometer.contenedor
        ]),
        crearNodo('div', { clases: 'form-grid form-grid--pair' }, [
          this.campos.liters.contenedor,
          this.campos.pricePerLiter.contenedor
        ]),
        this.campos.totalCost.contenedor,
        this.campos.station.contenedor,
        bloqueTanque,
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
      name: id.replace('fuel-', ''),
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

    this.campos[id.replace('fuel-', '')] = { contenedor, input, error };
    return { contenedor, input, error };
  }

  crearSelect(opciones) {
    const id = opciones.id;
    const idError = `${id}-error`;
    const input = crearNodo('select', {
      clases: 'field-input',
      atributos: { id, name: id.replace('fuel-', ''), 'aria-describedby': idError, 'aria-invalid': 'false' }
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

    this.campos[id.replace('fuel-', '')] = { contenedor, input, error };
    return { contenedor, input, error };
  }

  obtenerDatos() {
    return normalizarCarga({
      vehicleId: this.campos.vehicleId.input.value,
      date: this.campos.date.input.value,
      odometer: this.campos.odometer.input.value,
      liters: this.campos.liters.input.value,
      pricePerLiter: this.campos.pricePerLiter.input.value === '' ? 0 : this.campos.pricePerLiter.input.value,
      totalCost: this.campos.totalCost.input.value === '' ? 0 : this.campos.totalCost.input.value,
      station: this.campos.station.input.value,
      fullTank: this.campos.fullTank.input.checked,
      notes: this.campos.notes.input.value
    });
  }

  validar(contexto) {
    this.limpiarErrores();
    const resultado = validarCarga(this.obtenerDatos(), contexto);

    Object.entries(resultado.errores).forEach(([campo, mensaje]) => {
      const referencia = this.campos[campo];
      if (!referencia) return;
      referencia.error.textContent = mensaje;
      if (referencia.input.setAttribute) {
        referencia.input.setAttribute('aria-invalid', 'true');
      }
      if (referencia.contenedor) referencia.contenedor.classList.add('field--invalid');
    });

    return resultado.valido;
  }

  limpiarErrores() {
    Object.values(this.campos).forEach((referencia) => {
      referencia.error.textContent = '';
      if (referencia.input.setAttribute) referencia.input.setAttribute('aria-invalid', 'false');
      if (referencia.contenedor) referencia.contenedor.classList.remove('field--invalid');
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
