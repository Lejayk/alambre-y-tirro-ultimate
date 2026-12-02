// Confirmacion destructiva con el detalle exacto del impacto.
class ConfirmDialog {
  constructor(opciones = {}) {
    this.titulo = opciones.titulo || '¿Confirmar?';
    this.mensaje = opciones.mensaje || '';
    this.detalle = opciones.detalle || '';
    this.etiquetaConfirmar = opciones.etiquetaConfirmar || 'Confirmar';
    this.etiquetaCancelar = opciones.etiquetaCancelar || 'Cancelar';
    this.variante = opciones.variante || 'danger';
    this.modal = null;
    this.resolver = null;
    this.respondido = false;
  }

  abrir() {
    return new Promise((resolver) => {
      this.resolver = resolver;

      const contenido = [];
      if (this.mensaje) {
        contenido.push(crearNodo('p', { clases: 'confirm-mensaje', texto: this.mensaje }));
      }
      if (this.detalle) {
        contenido.push(crearNodo('p', { clases: 'confirm-detalle', texto: this.detalle }));
      }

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
            variante: this.variante,
            alHacerClick: () => this.finalizar(true)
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
