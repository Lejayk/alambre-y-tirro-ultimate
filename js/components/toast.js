// Aviso breve y no bloqueante. Vive en #toast-container.
class Toast {
  constructor(contenedor = document.getElementById('toast-container')) {
    // Un unico contenedor global: los avisos sobreviven al cambio de vista.
    if (Toast.instancia) return Toast.instancia;

    this.contenedor = contenedor;
    this.temporizadores = new Set();
    Toast.instancia = this;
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

  // Intencionalmente vacio: el aviso se retira solo y sobrevive al cambio de vista.
  destroy() {}
}
