// dialogo modal que exige escribir una palabra clave para confirmar acciones criticas
class ConfirmTextDialog {
  constructor(opciones = {}) {
    this.titulo = opciones.titulo || 'Confirmar acción';
    this.mensaje = opciones.mensaje || '';
    this.palabraClave = opciones.palabraClave || 'BORRAR';
    this.etiquetaConfirmar = opciones.etiquetaConfirmar || 'Eliminar definitivamente';
    this.etiquetaCancelar = opciones.etiquetaCancelar || 'Cancelar';
    this.modal = null;
    this.resolver = null;
    this.respondido = false;
  }

  abrir() {
    return new Promise((resolver) => {
      this.resolver = resolver;

      const inputId = 'confirm-text-input-' + Date.now();
      const input = crearNodo('input', {
        clases: 'confirm-text-input',
        atributos: {
          id: inputId,
          type: 'text',
          autocomplete: 'off',
          placeholder: this.palabraClave
        }
      });

      const contenido = [];
      if (this.mensaje) {
        contenido.push(crearNodo('p', { clases: 'confirm-mensaje', texto: this.mensaje }));
      }
      contenido.push(
        crearNodo('div', { clases: 'confirm-text-field' }, [
          crearNodo('label', {
            atributos: { for: inputId },
            texto: `Escribe "${this.palabraClave}" para confirmar:`
          }),
          input
        ])
      );

      this.modal = new Modal({
        titulo: this.titulo,
        contenido,
        clase: 'modal--confirm',
        alCerrar: () => this.finalizar(false),
        acciones: [
          {
            etiqueta: this.etiquetaCancelar,
            variante: 'secondary',
            alHacerClick: () => this.finalizar(false)
          },
          {
            etiqueta: this.etiquetaConfirmar,
            variante: 'danger',
            alHacerClick: () => {
              if (input.value.trim().toUpperCase() === this.palabraClave.toUpperCase()) {
                this.finalizar(true);
              } else {
                input.focus();
              }
            }
          }
        ]
      }).abrir();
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