const PREFS_PREFIX = 'vm.';

const DEFAULT_PREFERENCES = {
  theme: 'dark',
  distanceUnit: 'km',
  currency: 'USD',
  dateFormat: 'dd/mm/yyyy',
  defaultVehicleId: null,
  dashboardPeriod: 'month',
  dashboardVehicleId: 'all',
  lastRoute: '#dashboard'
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
  }
};