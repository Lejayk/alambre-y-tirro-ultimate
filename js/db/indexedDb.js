const DB_NAME = 'AlambreYTirroDB';
const DB_VERSION = 1;
const STORES = ['vehicles', 'services', 'parts', 'fuelLogs'];

const AppDatabase = {
  db: null,

  // traduce errores de indexeddb a mensajes claros para el usuario
  formatDbError(error) {
    if (!error) return 'Error desconocido en la base de datos.';
    if (error.name === 'QuotaExceededError') {
      return 'Almacenamiento lleno. Exporta un respaldo JSON desde Ajustes y libera espacio.';
    }
    return error.message || 'No se pudo completar la operacion en la base de datos.';
  },

  // abre la conexion con indexeddb
  open() {
    if (this.db) return Promise.resolve(this.db);

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onblocked = () => {
        reject(new Error('Otra pestana tiene una version anterior abierta. Recarga la pagina.'));
      };

      request.onsuccess = (event) => {
        this.db = event.target.result;
        this.db.onversionchange = () => {
          this.db.close();
          this.db = null;
          alert('Se actualizo la base de datos en otra pestana. Por favor recarga esta pagina.');
        };
        resolve(this.db);
      };

      request.onerror = (event) => {
        reject(new Error(this.formatDbError(event.target.error)));
      };
    });
  }
};