
export function crearNodo(etiqueta, opciones = {}, hijos = []) {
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

/**
 * Elimina todos los hijos de un contenedor de forma segura.
 * @param {HTMLElement} contenedor
 */
export function limpiarNodo(contenedor) {
  while (contenedor.firstChild) {
    contenedor.removeChild(contenedor.firstChild);
  }
}