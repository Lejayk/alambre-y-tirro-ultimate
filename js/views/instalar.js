// Vista #instalar: guia y boton para instalar la PWA en el celular o la computadora.
class InstalarView {
  constructor(contenedor, preferencias = {}) {
    this.contenedor = contenedor;
    this.preferencias = preferencias;
    this.elemento = null;
    this.boton = null;
    this.estado = null;
    this.toast = new Toast();
    this.alInstalable = this.alInstalable.bind(this);
  }

  async mount() {
    limpiarNodo(this.contenedor);
    this.render();
    window.addEventListener('pwa-instalable', this.alInstalable);
    this.actualizarBoton();
    return this;
  }

  render() {
    this.boton = crearNodo('button', {
      clases: 'btn btn--primary',
      atributos: { type: 'button' },
      eventos: { click: () => this.instalar() }
    }, ['Instalar ahora']);

    this.estado = crearNodo('p', { clases: 'settings-hint' });

    const esIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);

    this.elemento = crearNodo('section', { clases: 'view' }, [
      crearNodo('header', { clases: 'view-header' }, [
        crearNodo('div', {}, [
          crearNodo('h1', { clases: 'view-title', texto: 'Instalar la aplicación' }),
          crearNodo('p', {
            clases: 'view-subtitle',
            texto: 'Queda como una app en el celular, abre a pantalla completa y funciona sin conexión.'
          })
        ])
      ]),
      crearNodo('div', { clases: 'install-grid' }, [
        crearNodo('article', { clases: 'install-card' }, [
          crearNodo('h2', { clases: 'section-title', texto: 'Escaneá el código' }),
          crearNodo('img', {
            clases: 'install-qr',
            atributos: {
              src: './assets/icons/qr-instalar.svg',
              alt: 'Código QR para abrir e instalar la aplicación',
              width: 240,
              height: 240
            }
          }),
          crearNodo('p', { clases: 'install-url', texto: 'lejayk.github.io/alambre-y-tirro-ultimate' }),
          this.boton,
          this.estado,
          crearNodo('a', {
            clases: 'btn btn--ghost btn--sm',
            atributos: {
              href: './docs/qr-para-imprimir.html',
              target: '_blank',
              rel: 'noopener'
            },
            texto: 'Abrir hoja para imprimir'
          })
        ]),
        crearNodo('article', { clases: 'install-card' }, [
          crearNodo('h2', { clases: 'section-title', texto: 'Desde el celular' }),
          crearNodo('ol', { clases: 'install-steps' }, [
            crearNodo('li', { texto: 'Android (Chrome): menú ⋮ → "Instalar aplicación".' }),
            crearNodo('li', { texto: 'iPhone (Safari): Compartir → "Añadir a pantalla de inicio".' }),
            crearNodo('li', { texto: 'Se abre a pantalla completa y conserva los datos en el dispositivo.' })
          ]),
          crearNodo('p', {
            clases: 'settings-hint',
            texto: esIOS
              ? 'En iPhone la instalación se hace desde Compartir; no aparece el botón automático.'
              : 'La primera visita necesita internet. Después, la app abre sin conexión.'
          }),
          crearNodo('a', {
            clases: 'btn btn--secondary',
            atributos: { href: '#dashboard' },
            texto: 'Abrir la aplicación'
          })
        ])
      ])
    ]);

    this.contenedor.appendChild(this.elemento);
  }

  actualizarBoton() {
    if (!this.boton) return;
    const disponible = InstalacionPWA.disponible();
    this.boton.disabled = !disponible;
    this.boton.textContent = disponible ? 'Instalar ahora' : 'Instalación desde el menú del navegador';
    this.estado.textContent = disponible
      ? 'El navegador permite instalar la aplicación.'
      : 'Si el botón está deshabilitado, usá el menú del navegador o instalala desde el celular.';
  }

  alInstalable() {
    this.actualizarBoton();
  }

  async instalar() {
    try {
      const aceptada = await InstalacionPWA.instalar();
      this.toast.mostrar(
        aceptada ? 'Aplicación instalada.' : 'Instalación cancelada.',
        aceptada ? 'success' : 'info'
      );
      this.actualizarBoton();
    } catch (error) {
      this.toast.mostrar('No se pudo iniciar la instalación.', 'error');
    }
  }

  destroy() {
    window.removeEventListener('pwa-instalable', this.alInstalable);
    if (this.toast) this.toast.destroy();
    if (this.elemento) this.elemento.remove();
    this.elemento = null;
    this.boton = null;
    this.estado = null;
  }
}
