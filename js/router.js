class Router {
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

  goBack(fallbackHash = '#dashboard') {
    if (this.historyStack.length > 1) {
      this.historyStack.pop();
      const previous = this.historyStack.pop();
      this.navigate(previous);
    } else {
      this.navigate(fallbackHash);
    }
  }

  async handleHashChange() {
    const currentHash = window.location.hash || '#dashboard';

    if (this.historyStack[this.historyStack.length - 1] !== currentHash) {
      this.historyStack.push(currentHash);
    }

    if (this.currentView && typeof this.currentView.destroy === 'function') {
      this.currentView.destroy();
      this.currentView = null;
    }

    window.scrollTo(0, 0);

    const matched = this.matchRoute(currentHash);
    if (!matched) {
      document.title = 'Error — Alambre & Tirro ULTIMATE';
      if (typeof this.onNotFound === 'function') {
        this.currentView = await this.onNotFound(currentHash);
      }
      return;
    }

    const { route, params, cleanPath } = matched;
    document.title = `${route.title} — Alambre & Tirro ULTIMATE`;
    this.updateActiveNav(cleanPath);

    this.currentView = await route.handler(params);
  }

  updateActiveNav(cleanPath) {
    const baseSection = cleanPath.split('/')[0];
    const sectionMap = {
      vehicle: 'vehicles',
      service: 'services',
      part: 'parts'
    };
    const activeKey = sectionMap[baseSection] || baseSection;

    document.querySelectorAll('[data-route]').forEach((link) => {
      const esActivo = link.dataset.route === activeKey;
      link.classList.toggle('active', esActivo);
      if (esActivo) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }
}