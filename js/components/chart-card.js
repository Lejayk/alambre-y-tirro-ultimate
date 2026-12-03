// Tarjeta de grafico con Chart.js. Destruye la instancia anterior al salir.
class ChartCard {
  constructor(opciones = {}) {
    this.titulo = opciones.titulo || '';
    this.subtitulo = opciones.subtitulo || '';
    this.tipo = opciones.tipo || 'bar';
    this.etiquetas = opciones.etiquetas || [];
    this.datasets = opciones.datasets || [];
    this.opciones = opciones.opciones || {};
    this.hayDatos = Boolean(opciones.hayDatos);
    this.mensajeVacio = opciones.mensajeVacio || 'Sin datos para el período.';
    this.grafico = null;
    this.nodo = null;
  }

  mount(contenedor) {
    const cabecera = crearNodo('header', { clases: 'chart-card-header' }, [
      crearNodo('h2', { clases: 'chart-card-title', texto: this.titulo }),
      this.subtitulo ? crearNodo('p', { clases: 'chart-card-subtitle', texto: this.subtitulo }) : null
    ]);

    const cuerpo = crearNodo('div', { clases: 'chart-body' });

    if (!this.hayDatos) {
      cuerpo.appendChild(crearNodo('p', { clases: 'chart-empty', texto: this.mensajeVacio }));
    } else {
      const lienzo = crearNodo('canvas', { atributos: { 'aria-label': this.titulo, role: 'img' } });
      const marco = crearNodo('div', { clases: 'chart-canvas' }, [lienzo]);
      cuerpo.appendChild(marco);

      this.grafico = new Chart(lienzo.getContext('2d'), {
        type: this.tipo,
        data: { labels: this.etiquetas, datasets: this.datasets },
        options: this.crearOpciones()
      });
    }

    this.nodo = crearNodo('section', { clases: 'chart-card' }, [cabecera, cuerpo]);
    contenedor.appendChild(this.nodo);
    return this;
  }

  crearOpciones() {
    const claro = document.documentElement.getAttribute('data-theme') === 'light';
    const colorTexto = claro ? '#475569' : '#94a3b8';
    const colorGrilla = claro ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.08)';

    const base = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: colorTexto, boxWidth: 12, padding: 12, usePointStyle: true }
        }
      },
      scales: this.tipo === 'doughnut' ? undefined : {
        x: { ticks: { color: colorTexto }, grid: { color: colorGrilla } },
        y: {
          beginAtZero: true,
          ticks: { color: colorTexto },
          grid: { color: colorGrilla }
        }
      }
    };

    const escalas = this.opciones.scales === undefined
      ? base.scales
      : { ...(base.scales || {}) };

    if (escalas && this.opciones.scales) {
      Object.entries(this.opciones.scales).forEach(([eje, valores]) => {
        escalas[eje] = { ...(escalas[eje] || {}), ...valores };
      });
    }

    return {
      ...base,
      ...this.opciones,
      plugins: { ...base.plugins, ...(this.opciones.plugins || {}) },
      scales: escalas
    };
  }

  destroy() {
    if (this.grafico) {
      this.grafico.destroy();
      this.grafico = null;
    }
    if (this.nodo) this.nodo.remove();
    this.nodo = null;
  }
}
