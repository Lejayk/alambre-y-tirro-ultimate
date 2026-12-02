function crearNodo(etiqueta, opciones = {}, hijos = []) {
  const elemento = document.createElement(etiqueta);

  if (opciones.clases) {
    const listaClases = Array.isArray(opciones.clases)
      ? opciones.clases
      : opciones.clases.split(' ');
    listaClases.filter(Boolean).forEach((clase) => elemento.classList.add(clase));
  }

  if (opciones.texto !== undefined && opciones.texto !== null) {
    elemento.textContent = String(opciones.texto);
  }

  if (opciones.atributos) {
    Object.entries(opciones.atributos).forEach(([clave, valor]) => {
      if (valor !== undefined && valor !== null) {
        elemento.setAttribute(clave, String(valor));
      }
    });
  }

  if (opciones.eventos) {
    Object.entries(opciones.eventos).forEach(([evento, handler]) => {
      elemento.addEventListener(evento, handler);
    });
  }

  hijos.forEach((hijo) => {
    if (hijo === null || hijo === undefined) return;
    if (typeof hijo === 'string' || typeof hijo === 'number') {
      elemento.appendChild(document.createTextNode(String(hijo)));
    } else {
      elemento.appendChild(hijo);
    }
  });

  return elemento;
}

const ESPACIO_SVG = 'http://www.w3.org/2000/svg';

/**
 * Crea un icono SVG a partir de uno o varios atributos `d` de un path.
 * No usa innerHTML: los nodos se construyen con createElementNS.
 */
function crearIconoSvg(paths, opciones = {}) {
  const svg = document.createElementNS(ESPACIO_SVG, 'svg');
  const tamano = opciones.tamano || 20;
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(tamano));
  svg.setAttribute('height', String(tamano));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', String(opciones.grosor || 1.7));
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  if (opciones.clases) svg.setAttribute('class', opciones.clases);

  (Array.isArray(paths) ? paths : [paths]).forEach((d) => {
    const path = document.createElementNS(ESPACIO_SVG, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  });

  return svg;
}

/**
 * Elimina todos los hijos de un contenedor de forma segura.
 */
function limpiarNodo(contenedor) {
  while (contenedor.firstChild) {
    contenedor.removeChild(contenedor.firstChild);
  }
}