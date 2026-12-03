// PWA: registro del Service Worker y captura del evento de instalacion.
const InstalacionPWA = {
  evento: null,

  iniciar() {
    window.addEventListener('beforeinstallprompt', (evento) => {
      evento.preventDefault();
      this.evento = evento;
      window.dispatchEvent(new CustomEvent('pwa-instalable'));
    });

    window.addEventListener('appinstalled', () => {
      this.evento = null;
    });

    const seguro = location.protocol === 'https:' ||
      location.hostname === 'localhost' ||
      location.hostname === '127.0.0.1';

    if ('serviceWorker' in navigator && seguro) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {
          // sin service worker la app sigue funcionando en linea
        });
      });
    }
  },

  disponible() {
    return Boolean(this.evento);
  },

  async instalar() {
    if (!this.evento) return false;
    const evento = this.evento;
    this.evento = null;
    evento.prompt();
    const eleccion = await evento.userChoice;
    return eleccion.outcome === 'accepted';
  }
};

InstalacionPWA.iniciar();
