export class Router {
  constructor(routes, onNotFound) {
    this.routes = routes;
    this.onNotFound = onNotFound;
    this.currentView = null;
    this.historyStack = [];
    this.handleHashChange = this.handleHashChange.bind(this);
  }

  start() {
    window.addEventListener('hashchange', this.handleHashChange);
    if (!window.location.hash) {
      window.location.hash = '#dashboard';
    } else {
      this.handleHashChange();
    }
  }

  stop() {
    window.removeEventListener('hashchange', this.handleHashChange);
  }

  navigate(hash) {
    window.location.hash = hash;
  }

  matchRoute(rawHash) {
    const cleanPath = rawHash.replace(/^#/, '').split('?')[0] || 'dashboard';

    for (const route of this.routes) {
      const patternParts = route.path.split('/');
      const pathParts = cleanPath.split('/');

      if (patternParts.length !== pathParts.length) continue;

      const params = {};
      let isMatch = true;

      for (let i = 0; i < patternParts.length; i++) {
        if (patternParts[i].startsWith(':')) {
          const paramName = patternParts[i].slice(1);
          params[paramName] = decodeURIComponent(pathParts[i]);
        } else if (patternParts[i] !== pathParts[i]) {
          isMatch = false;
          break;
        }
      }

      if (isMatch) {
        return { route, params, cleanPath };
      }
    }

    return null;
  }
}