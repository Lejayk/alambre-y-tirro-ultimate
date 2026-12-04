// Graficos del Resumen. Recibe datos ya calculados; no toca almacenamiento.
class DashboardCharts {
  constructor(opciones = {}) {
    this.indicadores = opciones.indicadores;
    this.rango = opciones.rango;
    this.vehiculos = opciones.vehiculos || [];
    this.servicios = opciones.servicios || [];
    this.cargas = opciones.cargas || [];
    this.rendimientos = opciones.rendimientos || new Map();
    this.preferencias = opciones.preferencias || {};
    this.vehicleId = opciones.vehicleId || '';
    this.graficos = [];
    this.grilla = null;
  }

  mount(contenedor) {
    this.grilla = crearNodo('div', { clases: 'chart-grid' });
    contenedor.appendChild(this.grilla);
    this.crearGraficos();
    return this;
  }

  crearGraficos() {
    const moneda = this.preferencias.moneda || 'USD';
    const indicadores = this.indicadores;
    const rango = this.rango;

    const mensual = serieGastoMensual(
      indicadores.completados, indicadores.cargasPeriodo,
      rango.desde, rango.hasta, indicadores.repuestosPorId
    );
    const categorias = serieCategorias(indicadores.completados, indicadores.repuestosPorId);
    const comparativa = serieComparativa(
      this.vehicleId
        ? this.vehiculos.filter((vehiculo) => Number(vehiculo.id) === Number(this.vehicleId))
        : this.vehiculos,
      indicadores.completados,
      indicadores.cargasPeriodo,
      indicadores.repuestosPorId
    );
    const costoKm = serieCostoPorKm(
      this.vehiculos, this.servicios, this.cargas,
      rango.desde, rango.hasta, indicadores.repuestosPorId, this.vehicleId
    );

    const vehiculoEconomia = this.vehicleId
      ? Number(this.vehicleId)
      : (indicadores.top ? indicadores.top.id : null);
    const rendimiento = serieRendimiento(
      this.cargas, this.rendimientos, rango.desde, rango.hasta, vehiculoEconomia
    );
    const vehiculo = vehiculoEconomia
      ? this.vehiculos.find((item) => Number(item.id) === Number(vehiculoEconomia))
      : null;

    const paleta = ['#e5a93c', '#4ade80', '#60a5fa', '#f87171', '#a78bfa', '#2dd4bf', '#f472b6', '#fbbf24'];

    const tooltipMoneda = {
      callbacks: {
        label: (contexto) => {
          const valor = contexto.parsed && contexto.parsed.y !== undefined
            ? contexto.parsed.y
            : contexto.parsed;
          return `${contexto.dataset.label ? contexto.dataset.label + ': ' : ''}${formatearMoneda(valor, moneda)}`;
        }
      }
    };

    this.graficos.push(new ChartCard({
      titulo: 'Gasto mensual por tipo',
      subtitulo: 'Mantenimiento, reparación y combustible',
      tipo: 'bar',
      etiquetas: mensual.etiquetas,
      datasets: [
        { label: 'Mantenimiento', data: mensual.mantenimiento, backgroundColor: '#4ade80', stack: 'gasto' },
        { label: 'Reparación', data: mensual.reparacion, backgroundColor: '#f87171', stack: 'gasto' },
        { label: 'Combustible', data: mensual.combustible, backgroundColor: '#60a5fa', stack: 'gasto' }
      ],
      hayDatos: [...mensual.mantenimiento, ...mensual.reparacion, ...mensual.combustible].some((valor) => valor > 0),
      opciones: {
        scales: { x: { stacked: true }, y: { stacked: true } },
        plugins: { tooltip: tooltipMoneda }
      }
    }).mount(this.grilla));

    this.graficos.push(new ChartCard({
      titulo: 'Distribución por categoría',
      subtitulo: 'Servicios completados del período',
      tipo: 'doughnut',
      etiquetas: categorias.etiquetas,
      datasets: [{ data: categorias.valores, backgroundColor: paleta, borderWidth: 0 }],
      hayDatos: categorias.valores.length > 0,
      opciones: {
        cutout: '62%',
        plugins: { tooltip: tooltipMoneda, legend: { position: 'bottom' } }
      }
    }).mount(this.grilla));

    this.graficos.push(new ChartCard({
      titulo: 'Rendimiento de combustible',
      subtitulo: vehiculo ? `km/l entre cargas llenas · ${vehiculo.alias}` : 'Seleccioná un vehículo con cargas',
      tipo: 'line',
      etiquetas: rendimiento.etiquetas.map((fecha) => formatearFecha(fecha, this.preferencias.formatoFecha)),
      datasets: [{
        label: 'km/l',
        data: rendimiento.valores,
        borderColor: '#e5a93c',
        backgroundColor: 'rgba(229, 169, 60, 0.18)',
        tension: 0.3,
        fill: true,
        pointRadius: 4
      }],
      hayDatos: rendimiento.valores.length > 0,
      opciones: {
        plugins: {
          tooltip: { callbacks: { label: (contexto) => `${formatearNumero(contexto.parsed.y, 2)} km/l` } }
        }
      }
    }).mount(this.grilla));

    this.graficos.push(new ChartCard({
      titulo: 'Costo por kilómetro',
      subtitulo: 'Mes a mes dentro del período',
      tipo: 'line',
      etiquetas: costoKm.etiquetas,
      datasets: [{
        label: 'Costo por km',
        data: costoKm.valores,
        borderColor: '#60a5fa',
        backgroundColor: 'rgba(96, 165, 250, 0.18)',
        tension: 0.3,
        fill: true,
        pointRadius: 4
      }],
      hayDatos: costoKm.valores.length > 0,
      mensajeVacio: 'Sin meses con lecturas suficientes.',
      opciones: { plugins: { tooltip: tooltipMoneda } }
    }).mount(this.grilla));

    this.graficos.push(new ChartCard({
      titulo: 'Comparativa entre vehículos',
      subtitulo: 'Gasto y cantidad de servicios en el período',
      tipo: 'bar',
      etiquetas: comparativa.etiquetas,
      datasets: [
        { label: 'Gasto', data: comparativa.gasto, backgroundColor: '#e5a93c', yAxisID: 'y' },
        { label: 'Servicios', data: comparativa.servicios, backgroundColor: '#4ade80', yAxisID: 'y1' }
      ],
      hayDatos: comparativa.etiquetas.length > 0,
      opciones: {
        plugins: {
          tooltip: {
            callbacks: {
              label: (contexto) => `${contexto.dataset.label}: ${contexto.dataset.label === 'Gasto'
                ? formatearMoneda(contexto.parsed.y, moneda)
                : contexto.parsed.y}`
            }
          }
        },
        scales: {
          y: { position: 'left' },
          y1: { position: 'right', beginAtZero: true, grid: { drawOnChartArea: false } }
        }
      }
    }).mount(this.grilla));
  }

  redimensionar() {
    this.graficos.forEach((grafico) => {
      if (grafico.grafico) grafico.grafico.resize();
    });
  }

  destroy() {
    this.graficos.forEach((grafico) => grafico.destroy());
    this.graficos = [];
    if (this.grilla) this.grilla.remove();
    this.grilla = null;
  }
}
