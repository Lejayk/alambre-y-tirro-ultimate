// Tarjeta de vehiculo para listados y resultados de busqueda.
class VehicleCard {
  constructor(opciones = {}) {
    this.vehiculo = opciones.vehiculo;
    this.fotoUrl = opciones.fotoUrl || null;
    this.unidad = opciones.unidad || 'km';
    this.alVer = opciones.alVer || null;
    this.alEditar = opciones.alEditar || null;
    this.alCambiarEstado = opciones.alCambiarEstado || null;
    this.alEliminar = opciones.alEliminar || null;
    this.nodo = null;
  }

  mount(contenedor) {
    const vehiculo = this.vehiculo;
    const estado = vehiculo.active ? 'Activo' : 'Archivado';
    const claseEstado = vehiculo.active ? 'badge--success' : 'badge--muted';

    const media = crearNodo('div', { clases: 'vehicle-card-media' }, [
      crearNodo('img', {
        atributos: {
          src: this.fotoUrl || `./assets/vehicles/${imagenPorTipo(vehiculo.type)}`,
          alt: `${etiquetaTipo(vehiculo.type)} ${vehiculo.brand} ${vehiculo.model}`,
          loading: 'lazy'
        }
      })
    ]);

    const datos = crearNodo('dl', { clases: 'vehicle-card-data' }, [
      crearNodo('div', {}, [
        crearNodo('dt', { texto: 'Odómetro' }),
        crearNodo('dd', { texto: formatearDistancia(vehiculo.odometer, this.unidad) })
      ]),
      crearNodo('div', {}, [
        crearNodo('dt', { texto: 'Placa' }),
        crearNodo('dd', { texto: vehiculo.plate || '—' })
      ])
    ]);

    const cuerpo = crearNodo('div', { clases: 'vehicle-card-body' }, [
      crearNodo('div', { clases: 'vehicle-card-heading' }, [
        crearNodo('h3', { clases: 'vehicle-card-title', texto: vehiculo.alias }),
        crearNodo('span', { clases: ['badge', claseEstado], texto: estado })
      ]),
      crearNodo('p', {
        clases: 'vehicle-card-meta',
        texto: `${vehiculo.brand} ${vehiculo.model} · ${vehiculo.year}`
      }),
      datos
    ]);

    const acciones = crearNodo('div', { clases: 'vehicle-card-actions' }, [
      crearNodo('a', {
        clases: 'btn btn--ghost btn--sm',
        atributos: {
          href: `#vehicle/${vehiculo.id}`,
          'aria-label': `Ver ficha de ${vehiculo.alias}`
        },
        eventos: { click: (evento) => this.alVer && this.alVer(evento, vehiculo) }
      }, ['Ver ficha']),
      crearNodo('button', {
        clases: 'btn btn--ghost btn--sm',
        atributos: { type: 'button', 'aria-label': `Editar ${vehiculo.alias}` },
        eventos: { click: () => this.alEditar && this.alEditar(vehiculo) }
      }, ['Editar']),
      crearNodo('button', {
        clases: 'btn btn--ghost btn--sm',
        atributos: { type: 'button', 'aria-label': `${vehiculo.active ? 'Archivar' : 'Reactivar'} ${vehiculo.alias}` },
        eventos: { click: () => this.alCambiarEstado && this.alCambiarEstado(vehiculo) }
      }, [vehiculo.active ? 'Archivar' : 'Reactivar']),
      crearNodo('button', {
        clases: 'btn btn--ghost btn--sm btn--danger',
        atributos: { type: 'button', 'aria-label': `Eliminar ${vehiculo.alias}` },
        eventos: { click: () => this.alEliminar && this.alEliminar(vehiculo) }
      }, ['Eliminar'])
    ]);

    this.nodo = crearNodo('article', { clases: 'vehicle-card' }, [media, cuerpo, acciones]);
    contenedor.appendChild(this.nodo);
    return this;
  }

  destroy() {
    if (this.nodo) this.nodo.remove();
    this.nodo = null;
  }
}
