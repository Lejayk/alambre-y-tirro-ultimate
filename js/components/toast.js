// Aviso breve y no bloqueante. Vive en #toast-container.
class Toast {
  constructor(contenedor = document.getElementById('toast-container')) {
    this.contenedor = contenedor;
    this.temporizadores = new Set();
  }

  mostrar(mensaje, tipo = 'info', duracion = 4000) {
    if (!this.contenedor) return null;

    const aviso = crearNodo('div', {
      clases: ['toast', `toast--${tipo}`],
      atributos: {
        role: tipo === 'error' ? 'alert' : 'status',
        'aria-live': tipo === 'error' ? 'assertive' : 'polite'
      }
    }, [
      crearNodo('span', { clases: 'toast-mensaje', texto: mensaje })
    ]);

    this.contenedor.appendChild(aviso);

    const temporizador = setTimeout(() => {
      this.temporizadores.delete(temporizador);
      aviso.remove();
    }, duracion);

    this.temporizadores.add(temporizador);
    return aviso;
  }

  destroy() {
    this.temporizadores.forEach((temporizador) => clearTimeout(temporizador));
    this.temporizadores.clear();
    if (this.contenedor) limpiarNodo(this.contenedor);
  }
}
