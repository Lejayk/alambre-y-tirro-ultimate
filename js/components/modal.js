// Modal generico sobre <dialog>: foco atrapado nativo, Esc y retorno de foco.
class Modal {
  constructor(opciones = {}) {
    this.titulo = opciones.titulo || '';
    this.contenido = opciones.contenido || null;
    this.acciones = opciones.acciones || [];
    this.alCerrar = opciones.alCerrar || null;
    this.clase = opciones.clase || '';
    this.dialogo = null;
    this.focoPrevio = null;
    this.abierto = false;

    this.alCancelar = this.alCancelar.bind(this);
    this.alCerrarNativo = this.alCerrarNativo.bind(this);
    this.alClicFondo = this.alClicFondo.bind(this);
  }

  abrir() {
    if (this.abierto) return this;
    this.focoPrevio = document.activeElement;

    this.dialogo = crearNodo('dialog', {
      clases: ['modal', this.clase].filter(Boolean),
      atributos: { role: 'dialog', 'aria-modal': 'true' }
    });

    const idTitulo = `modal-titulo-${Date.now()}`;
    const cabecera = crearNodo('header', { clases: 'modal-header' }, [
      crearNodo('h2', { clases: 'modal-title', atributos: { id: idTitulo }, texto: this.titulo }),
      crearNodo('button', {
        clases: 'modal-close',
        atributos: { type: 'button', 'aria-label': 'Cerrar' },
        eventos: { click: () => this.cerrar() }
      }, ['×'])
    ]);

    this.dialogo.setAttribute('aria-labelledby', idTitulo);

    const cuerpo = crearNodo('div', { clases: 'modal-body' });
    if (Array.isArray(this.contenido)) {
      this.contenido.forEach((nodo) => nodo && cuerpo.appendChild(nodo));
    } else if (this.contenido) {
      cuerpo.appendChild(this.contenido);
    }

    const pie = crearNodo('footer', { clases: 'modal-actions' });
    this.acciones.forEach((accion) => {
      pie.appendChild(crearNodo('button', {
        clases: ['btn', `btn--${accion.variante || 'secondary'}`],
        atributos: { type: accion.tipo || 'button' },
        eventos: { click: () => accion.alHacerClick && accion.alHacerClick(this) }
      }, [accion.etiqueta]));
    });

    this.dialogo.append(cabecera, cuerpo);
    if (this.acciones.length) this.dialogo.appendChild(pie);

    this.dialogo.addEventListener('cancel', this.alCancelar);
    this.dialogo.addEventListener('close', this.alCerrarNativo);
    this.dialogo.addEventListener('click', this.alClicFondo);

    document.body.appendChild(this.dialogo);
    this.dialogo.showModal();
    this.abierto = true;

    const primerCampo = this.dialogo.querySelector('input, select, textarea, button');
    if (primerCampo) primerCampo.focus();

    return this;
  }

  alCancelar(evento) {
    evento.preventDefault();
    this.cerrar();
  }

  alCerrarNativo() {
    this.abierto = false;
    const focoPrevio = this.focoPrevio;
    this.focoPrevio = null;

    if (focoPrevio && typeof focoPrevio.focus === 'function') {
      focoPrevio.focus();
    }
    if (typeof this.alCerrar === 'function') this.alCerrar();

    this.destroy();
  }

  alClicFondo(evento) {
    if (evento.target === this.dialogo) this.cerrar();
  }

  // El cierre real lo completa el evento close, que devuelve el foco.
  cerrar() {
    if (!this.dialogo) return;
    if (this.abierto) {
      this.dialogo.close();
    } else {
      this.destroy();
    }
  }

  destroy() {
    if (this.dialogo) {
      this.dialogo.removeEventListener('cancel', this.alCancelar);
      this.dialogo.removeEventListener('close', this.alCerrarNativo);
      this.dialogo.removeEventListener('click', this.alClicFondo);
      this.dialogo.remove();
    }
    this.dialogo = null;
    this.abierto = false;
  }
}
