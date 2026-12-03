// Normalizacion de fotos de vehiculo: recorte por escala y WebP optimizado.
const FOTO_MAX_LADO = 1024;
const FOTO_MAX_BYTES = 150 * 1024;
const FOTO_MAX_ENTRADA = 10 * 1024 * 1024;
const FOTO_TIPOS = ['image/jpeg', 'image/png', 'image/webp'];

async function cargarBitmap(archivo) {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(archivo, { imageOrientation: 'from-image' });
    } catch (error) {
      // continua con la alternativa
    }
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(archivo);
    const imagen = new Image();
    imagen.onload = () => {
      URL.revokeObjectURL(url);
      resolve(imagen);
    };
    imagen.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer la imagen.'));
    };
    imagen.src = url;
  });
}

function exportarCanvas(canvas, calidad) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (blob && blob.type === 'image/webp') {
        resolve(blob);
        return;
      }

      // Fallback: JPEG con fondo blanco para no dejar transparencias en negro.
      const contexto = canvas.getContext('2d');
      contexto.save();
      contexto.globalCompositeOperation = 'destination-over';
      contexto.fillStyle = '#ffffff';
      contexto.fillRect(0, 0, canvas.width, canvas.height);
      contexto.restore();
      canvas.toBlob((jpeg) => resolve(jpeg), 'image/jpeg', calidad);
    }, 'image/webp', calidad);
  });
}

async function normalizarImagen(archivo) {
  if (!archivo) throw new Error('No se seleccionó una imagen.');
  if (!FOTO_TIPOS.includes(archivo.type)) {
    throw new Error('Formato no soportado. Usá JPG, PNG o WebP.');
  }
  if (archivo.size > FOTO_MAX_ENTRADA) {
    throw new Error('La imagen supera los 10 MB.');
  }

  const bitmap = await cargarBitmap(archivo);
  const anchoOriginal = bitmap.width;
  const altoOriginal = bitmap.height;
  const escala = Math.min(1, FOTO_MAX_LADO / Math.max(anchoOriginal, altoOriginal));
  const ancho = Math.max(1, Math.round(anchoOriginal * escala));
  const alto = Math.max(1, Math.round(altoOriginal * escala));

  const canvas = document.createElement('canvas');
  canvas.width = ancho;
  canvas.height = alto;

  const contexto = canvas.getContext('2d');
  contexto.drawImage(bitmap, 0, 0, ancho, alto);
  if (typeof bitmap.close === 'function') bitmap.close();

  let blob = null;
  for (const calidad of [0.8, 0.7, 0.6]) {
    blob = await exportarCanvas(canvas, calidad);
    if (blob && blob.size <= FOTO_MAX_BYTES) break;
  }

  if (!blob) throw new Error('No se pudo procesar la imagen.');
  if (blob.size > FOTO_MAX_BYTES) {
    throw new Error('La imagen sigue superando 150 KB después de optimizarla. Probá con otra.');
  }

  return { blob, width: ancho, height: alto, type: blob.type };
}
