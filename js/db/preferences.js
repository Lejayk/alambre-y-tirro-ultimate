const PREFS_PREFIX = 'vm.';

const DEFAULT_PREFERENCES = {
  theme: 'dark',
  distanceUnit: 'km',
  currency: 'USD',
  dateFormat: 'dd/mm/yyyy',
  defaultVehicleId: null,
  dashboardPeriod: 'month',
  dashboardVehicleId: 'all',
  lastRoute: '#dashboard',
  sidebarCollapsed: false
};

const PreferencesStore = {
  // lee una clave y devuelve el valor por defecto si falla
  get(key) {
    const fallback = DEFAULT_PREFERENCES[key];
    try {
      const raw = localStorage.getItem(PREFS_PREFIX + key);
      if (raw === null) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== undefined ? parsed : fallback;
    } catch (error) {
      return fallback;
    }
  },

  // devuelve todas las preferencias combinadas con los valores base
  getAll() {
    const result = {};
    Object.keys(DEFAULT_PREFERENCES).forEach((key) => {
      result[key] = this.get(key);
    });
    return result;
  },

  // guarda una preferencia valida en localstorage
  set(key, value) {
    if (!(key in DEFAULT_PREFERENCES)) return false;
    try {
      localStorage.setItem(PREFS_PREFIX + key, JSON.stringify(value));
      if (key === 'theme') {
        this.applyTheme(value);
      }
      return true;
    } catch (error) {
      return false;
    }
  },

  // aplica varias preferencias juntas al importar respaldo
  setMany(prefsObj) {
    if (!prefsObj || typeof prefsObj !== 'object') return;
    Object.entries(prefsObj).forEach(([key, value]) => {
      this.set(key, value);
    });
  },

  // restablece preferencias por defecto
  reset() {
    Object.keys(DEFAULT_PREFERENCES).forEach((key) => {
      localStorage.removeItem(PREFS_PREFIX + key);
    });
    this.applyTheme(DEFAULT_PREFERENCES.theme);
  },

  // actualiza el atributo de tema en el documento
  applyTheme(theme) {
    const validTheme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', validTheme);
  }
};