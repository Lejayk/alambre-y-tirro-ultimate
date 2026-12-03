// Iconos de la navegacion. Son paths propios, sin librerias externas.
const ICONOS_NAV = {
  resumen: [
    'M4 4h7v7H4z',
    'M13 4h7v7h-7z',
    'M4 13h7v7H4z',
    'M13 13h7v7h-7z'
  ],
  vehiculos: [
    'M4 15l1.7-4.6A2 2 0 0 1 7.6 9h8.8a2 2 0 0 1 1.9 1.4L20 15',
    'M3 15h18v4h-3',
    'M6 19H3v-4',
    'M7.5 19a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
    'M13.5 19a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0'
  ],
  servicios: [
    'M9.5 4.5a3 3 0 1 0 3.2 4.6l6.8 6.8a1.8 1.8 0 0 1-2.5 2.5l-6.8-6.8A3 3 0 0 0 9.5 4.5z'
  ],
  repuestos: [
    'M4 8l8-4 8 4v8l-8 4-8-4z',
    'M4 8l8 4 8-4',
    'M12 12v8'
  ],
  combustible: [
    'M5 20V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v14',
    'M4 20h10',
    'M5 10h8',
    'M13 8h2a2 2 0 0 1 2 2v6a2 2 0 0 0 4 0V9l-2-2'
  ],
  historial: [
    'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18',
    'M12 7v5l3 2'
  ],
  ajustes: [
    'M4 7h9',
    'M17 7h3',
    'M4 17h3',
    'M11 17h9',
    'M15 5v4',
    'M7 15v4'
  ],
  descargar: [
    'M12 3v12',
    'M7 10l5 5 5-5',
    'M5 21h14'
  ],
  colapsar: 'M15 6l-6 6 6 6'
};

class Sidebar {
  constructor(options = {}) {
    this.items = options.items || [];
    this.footerItems = options.footerItems || [];
    this.contenedor = null;
    this.menu = null;
    this.botonColapsar = null;
    this.botonMenu = null;
    this.colapsado = Boolean(options.colapsado);
    this.alCambiarColapso = options.alCambiarColapso || null;
    this.abierto = false;

    this.alColapsar = this.alColapsar.bind(this);
    this.alAbrirMenu = this.alAbrirMenu.bind(this);
    this.alPresionarTecla = this.alPresionarTecla.bind(this);
    this.alPresionarEscape = this.alPresionarEscape.bind(this);
  }

  mount(contenedor) {
    if (!contenedor) throw new Error('Sidebar necesita un contenedor donde montarse.');
    this.contenedor = contenedor;
    this.render();
    document.addEventListener('keydown', this.alPresionarEscape);
    return this;
  }

  render() {
    limpiarNodo(this.contenedor);
    this.contenedor.classList.add('sidebar');
    this.contenedor.classList.toggle('collapsed', this.colapsado);
    this.aplicarClaseGlobal();

    const marca = crearNodo('a', {
      clases: 'brand',
      atributos: { href: '#dashboard', 'aria-label': 'Ir al Resumen' }
    }, [
      crearNodo('img', {
        clases: 'brand-mark',
        atributos: {
          src: './assets/icons/logo.svg',
          alt: '',
          width: 34,
          height: 34,
          decoding: 'async'
        }
      }),
      crearNodo('span', { clases: 'brand-text' }, [
        crearNodo('span', { clases: 'brand-title', texto: 'ALAMBRE & TIRRO' }),
        crearNodo('span', { clases: 'brand-subtitle', texto: 'ULTIMATE' })
      ])
    ]);

    this.botonColapsar = crearNodo('button', {
      clases: 'sidebar-toggle',
      atributos: {
        type: 'button',
        'aria-controls': 'sidebar-menu',
        'aria-expanded': String(!this.colapsado),
        'aria-label': this.etiquetaColapso(),
        title: this.etiquetaColapso()
      },
      eventos: { click: this.alColapsar }
    }, [crearIconoSvg(ICONOS_NAV.colapsar, { clases: 'sidebar-toggle-icon', tamano: 18 })]);

    this.botonMenu = crearNodo('button', {
      clases: 'nav-toggle',
      atributos: {
        type: 'button',
        'aria-controls': 'sidebar-menu',
        'aria-expanded': 'false',
        'aria-label': 'Abrir o cerrar menú'
      },
      eventos: { click: this.alAbrirMenu }
    }, ['☰']);

    this.menu = crearNodo('nav', {
      clases: 'sidebar-menu',
      atributos: { id: 'sidebar-menu', 'aria-label': 'Secciones' }
    }, [
      crearNodo('ul', { clases: 'nav-list' }, this.items.map((item) => this.crearItem(item))),
      crearNodo('div', { clases: 'sidebar-footer' }, [
        crearNodo('ul', { clases: 'nav-list' }, this.footerItems.map((item) => this.crearItem(item)))
      ])
    ]);

    this.menu.addEventListener('keydown', this.alPresionarTecla);

    this.contenedor.appendChild(
      crearNodo('div', { clases: 'sidebar-header' }, [marca, this.botonMenu, this.botonColapsar])
    );
    this.contenedor.appendChild(this.menu);
  }

  crearItem(item) {
    const enlace = crearNodo('a', {
      clases: 'nav-link',
      atributos: {
        href: `#${item.path}`,
        'data-route': item.path,
        title: item.label,
        'aria-label': item.label
      },
      eventos: {
        click: () => {
          if (this.abierto) this.abrirMenu(false, false);
        }
      }
    }, [
      crearIconoSvg(item.icono, { clases: 'nav-icon', tamano: 20 }),
      crearNodo('span', { clases: 'nav-label', texto: item.label })
    ]);

    return crearNodo('li', {}, [enlace]);
  }

  etiquetaColapso() {
    return this.colapsado ? 'Expandir menú' : 'Colapsar menú';
  }

  alColapsar() {
    this.setCollapsed(!this.colapsado);
  }

  setCollapsed(valor) {
    this.colapsado = Boolean(valor);
    this.contenedor.classList.toggle('collapsed', this.colapsado);
    this.aplicarClaseGlobal();

    if (this.botonColapsar) {
      this.botonColapsar.setAttribute('aria-expanded', String(!this.colapsado));
      this.botonColapsar.setAttribute('aria-label', this.etiquetaColapso());
      this.botonColapsar.setAttribute('title', this.etiquetaColapso());
    }

    if (typeof this.alCambiarColapso === 'function') {
      this.alCambiarColapso(this.colapsado);
    }
  }

  aplicarClaseGlobal() {
    document.body.classList.toggle('sidebar-collapsed', this.colapsado);
  }

  alAbrirMenu(evento) {
    const porTeclado = evento && evento.detail === 0;
    this.abrirMenu(!this.abierto, porTeclado);
  }

  abrirMenu(abrir, moverFoco) {
    this.abierto = Boolean(abrir);
    if (!this.menu) return;

    this.menu.classList.toggle('open', this.abierto);
    if (this.botonMenu) this.botonMenu.setAttribute('aria-expanded', String(this.abierto));

    if (this.abierto && moverFoco) {
      const primero = this.menu.querySelector('a');
      if (primero) primero.focus();
    } else if (!this.abierto && moverFoco && this.botonMenu) {
      this.botonMenu.focus();
    }
  }

  alPresionarTecla(evento) {
    const teclas = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
    if (!teclas.includes(evento.key) || !this.menu) return;

    const enlaces = Array.from(this.menu.querySelectorAll('a'));
    const actual = enlaces.indexOf(document.activeElement);
    if (actual === -1) return;

    evento.preventDefault();
    let siguiente = actual;

    if (evento.key === 'ArrowDown') siguiente = (actual + 1) % enlaces.length;
    if (evento.key === 'ArrowUp') siguiente = (actual - 1 + enlaces.length) % enlaces.length;
    if (evento.key === 'Home') siguiente = 0;
    if (evento.key === 'End') siguiente = enlaces.length - 1;

    enlaces[siguiente].focus();
  }

  alPresionarEscape(evento) {
    if (evento.key !== 'Escape' || !this.abierto) return;
    evento.stopPropagation();
    this.abrirMenu(false, true);
  }

  destroy() {
    document.removeEventListener('keydown', this.alPresionarEscape);
    if (this.menu) this.menu.removeEventListener('keydown', this.alPresionarTecla);
    if (this.botonColapsar) this.botonColapsar.removeEventListener('click', this.alColapsar);
    if (this.botonMenu) this.botonMenu.removeEventListener('click', this.alAbrirMenu);
    if (this.contenedor) {
      limpiarNodo(this.contenedor);
      this.contenedor.classList.remove('sidebar', 'collapsed');
    }
    document.body.classList.remove('sidebar-collapsed');
    this.menu = null;
    this.botonColapsar = null;
    this.botonMenu = null;
    this.contenedor = null;
  }
}
