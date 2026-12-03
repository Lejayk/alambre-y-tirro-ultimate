const DB_NAME = 'AlambreYTirroDB';
const DB_VERSION = 2;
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

  // crea stores e indices durante la actualizacion de version
  setupStores(database) {
    if (!database.objectStoreNames.contains('vehicles')) {
      const vehicleStore = database.createObjectStore('vehicles', { keyPath: 'id', autoIncrement: true });
      vehicleStore.createIndex('alias', 'alias', { unique: false });
      vehicleStore.createIndex('type', 'type', { unique: false });
      vehicleStore.createIndex('fuelType', 'fuelType', { unique: false });
      vehicleStore.createIndex('active', 'active', { unique: false });
    }

    if (!database.objectStoreNames.contains('services')) {
      const serviceStore = database.createObjectStore('services', { keyPath: 'id', autoIncrement: true });
      serviceStore.createIndex('vehicleId', 'vehicleId', { unique: false });
      serviceStore.createIndex('date', 'date', { unique: false });
      serviceStore.createIndex('type', 'type', { unique: false });
      serviceStore.createIndex('category', 'category', { unique: false });
      serviceStore.createIndex('status', 'status', { unique: false });
      serviceStore.createIndex('partIds', 'partIds', { unique: false, multiEntry: true });
    }

    if (!database.objectStoreNames.contains('parts')) {
      const partStore = database.createObjectStore('parts', { keyPath: 'id', autoIncrement: true });
      partStore.createIndex('vehicleId', 'vehicleId', { unique: false });
      partStore.createIndex('date', 'date', { unique: false });
      partStore.createIndex('category', 'category', { unique: false });
    }

    if (!database.objectStoreNames.contains('fuelLogs')) {
      const fuelStore = database.createObjectStore('fuelLogs', { keyPath: 'id', autoIncrement: true });
      fuelStore.createIndex('vehicleId', 'vehicleId', { unique: false });
      fuelStore.createIndex('date', 'date', { unique: false });
      fuelStore.createIndex('fullTank', 'fullTank', { unique: false });
    }

    // Fotos propias por vehiculo (blob normalizado). Clave: vehicleId.
    if (!database.objectStoreNames.contains('vehiclePhotos')) {
      database.createObjectStore('vehiclePhotos', { keyPath: 'vehicleId' });
    }
  },

  // abre la conexion con indexeddb
  open() {
    if (this.db) return Promise.resolve(this.db);

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        this.setupStores(event.target.result);
      };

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
  },

  // ejecuta una transaccion atomica sobre uno o varios stores
  async runTransaction(storeNames, mode, callback) {
    const database = await this.open();
    const names = Array.isArray(storeNames) ? storeNames : [storeNames];

    return new Promise((resolve, reject) => {
      const tx = database.transaction(names, mode);
      const stores = {};
      names.forEach((name) => {
        stores[name] = tx.objectStore(name);
      });

      let callbackResult;
      try {
        callbackResult = callback(stores, tx);
      } catch (err) {
        tx.abort();
        reject(new Error(this.formatDbError(err)));
        return;
      }

      tx.oncomplete = () => resolve(callbackResult);
      tx.onerror = (event) => reject(new Error(this.formatDbError(event.target.error)));
      tx.onabort = (event) => reject(new Error(this.formatDbError(event.target.error)));
    });
  },

  // obtiene todos los registros de un store
  async getAll(storeName) {
    const database = await this.open();
    return new Promise((resolve, reject) => {
      const tx = database.transaction(storeName, 'readonly');
      const request = tx.objectStore(storeName).getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = (event) => reject(new Error(this.formatDbError(event.target.error)));
    });
  },

  // obtiene un registro por su id numerico
  async getById(storeName, id) {
    const database = await this.open();
    return new Promise((resolve, reject) => {
      const tx = database.transaction(storeName, 'readonly');
      const request = tx.objectStore(storeName).get(Number(id));
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = (event) => reject(new Error(this.formatDbError(event.target.error)));
    });
  },

  // crea un registro nuevo asignando timestamps iso 8601 en hora local
  async add(storeName, record) {
    const database = await this.open();
    const now = aIsoLocal();
    const payload = { ...record, createdAt: now, updatedAt: now };

    return new Promise((resolve, reject) => {
      const tx = database.transaction(storeName, 'readwrite');
      const request = tx.objectStore(storeName).add(payload);
      request.onsuccess = () => resolve({ ...payload, id: request.result });
      request.onerror = (event) => reject(new Error(this.formatDbError(event.target.error)));
    });
  },

  // actualiza un registro existente conservando createdat
  async update(storeName, record) {
    const database = await this.open();
    const now = aIsoLocal();
    const payload = { ...record, updatedAt: now };

    return new Promise((resolve, reject) => {
      const tx = database.transaction(storeName, 'readwrite');
      const request = tx.objectStore(storeName).put(payload);
      request.onsuccess = () => resolve(payload);
      request.onerror = (event) => reject(new Error(this.formatDbError(event.target.error)));
    });
  },

  // elimina un registro por id
  async remove(storeName, id) {
    const database = await this.open();
    return new Promise((resolve, reject) => {
      const tx = database.transaction(storeName, 'readwrite');
      const request = tx.objectStore(storeName).delete(Number(id));
      request.onsuccess = () => resolve(true);
      request.onerror = (event) => reject(new Error(this.formatDbError(event.target.error)));
    });
  }
};