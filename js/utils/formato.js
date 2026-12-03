// Formato de numeros, dinero y fechas con Intl. Sin dependencias.
const LOCALE_APP = 'es-VE';

function formatearNumero(valor, decimales = 0) {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return '—';
  return new Intl.NumberFormat(LOCALE_APP, {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales
  }).format(numero);
}

function formatearMoneda(valor, moneda = 'USD') {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return '—';
  try {
    return new Intl.NumberFormat(LOCALE_APP, {
      style: 'currency',
      currency: moneda,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(numero);
  } catch (error) {
    return `${formatearNumero(numero, 2)} ${moneda}`;
  }
}

// Recibe ISO 8601 (YYYY-MM-DDTHH:mm) y devuelve la fecha segun la preferencia.
function formatearFecha(iso, formato = 'dd/mm/yyyy') {
  if (!iso) return '—';
  const texto = String(iso);
  const fecha = new Date(texto.length === 10 ? `${texto}T00:00` : texto);
  if (Number.isNaN(fecha.getTime())) return '—';

  const dia = String(fecha.getDate()).padStart(2, '0');
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const anio = String(fecha.getFullYear());

  if (formato === 'mm/dd/yyyy') return `${mes}/${dia}/${anio}`;
  if (formato === 'yyyy-mm-dd') return `${anio}-${mes}-${dia}`;
  return `${dia}/${mes}/${anio}`;
}

// Convierte una fecha local a ISO 8601 sin segundos ni zona.
function aIsoLocal(fecha = new Date()) {
  const desfase = fecha.getTimezoneOffset() * 60000;
  return new Date(fecha.getTime() - desfase).toISOString().slice(0, 16);
}

// Convierte km a la unidad visible. Los datos siempre se guardan en km.
function convertirDistancia(km, unidad = 'km') {
  const numero = Number(km);
  if (!Number.isFinite(numero)) return null;
  return unidad === 'mi' ? numero / 1.609344 : numero;
}

function formatearDistancia(km, unidad = 'km') {
  const valor = convertirDistancia(km, unidad);
  if (valor === null) return '—';
  return `${formatearNumero(valor, 0)} ${unidad}`;
}
