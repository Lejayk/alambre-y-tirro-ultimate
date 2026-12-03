// Confirmacion destructiva que exige escribir una palabra exacta.
class ConfirmTextDialog {
  constructor(opciones = {}) {
    this.titulo = opciones.titulo || 'Confirmar eliminación';
    this.mensaje = opciones.mensaje || '';
    this.palabra = opciones.palabra || 'ELIMINAR';
    this.etiquetaConfirmar = opciones.etiquetaConfirmar || 'Eliminar';
    this.modal = null;
    this.resolver = null;
    this.respondido = false;
  }

  abrir() {
    return new Promise((resolver) => {
      this.resolver = resolver;

      const entrada = crearNodo('input', {
        clases: 'field-input',
        atributos: { type: 'text', id: 'confirmar-texto', autocomplete: 'off' }
      });

      const contenido = crearNodo('div', { clases: 'form-grid' }, [
        crearNodo('p', { clases: 'confirm-mensaje', texto: this.mensaje }),
        crearNodo('div', { clases: 'field' }, [
          crearNodo('label', {
            clases: 'field-label',
            atributos: { for: 'confirmar-texto' },
            texto: `Escribí ${this.palabra} para confirmar`
          }),
          entrada
        ])
      ]);

      this.modal = new Modal({
        titulo: this.titulo,
        contenido: [contenido],
        alCerrar: () => this.finalizar(false),
        acciones: [
          { etiqueta: 'Cancelar', variante: 'secondary', alHacerClick: () => this.finalizar(false) },
          {
            etiqueta: this.etiquetaConfirmar,
            variante: 'danger',
            alHacerClick: () => this.finalizar(true)
          }
        ]
      }).abrir();

      const boton = this.modal.dialogo.querySelector('.modal-actions .btn--primary, .modal-actions .btn--danger');
      if (boton) boton.disabled = true;

      entrada.addEventListener('input', () => {
        if (boton) boton.disabled = entrada.value.trim() !== this.palabra;
      });

      entrada.focus();
    });
  }

  finalizar(valor) {
    if (this.respondido) return;
    this.respondido = true;
    if (this.resolver) this.resolver(valor);
    if (this.modal) this.modal.cerrar();
  }

  destroy() {
    if (this.modal) this.modal.destroy();
    this.modal = null;
    this.resolver = null;
  }
}
