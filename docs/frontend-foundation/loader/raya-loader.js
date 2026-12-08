(function () {
  'use strict';

  const states = new Set(['working', 'done', 'error', 'waiting', 'paused', 'stopped']);

  function span(className) {
    const element = document.createElement('span');
    element.className = className;
    return element;
  }

  function setRayaLoaderState(element, state) {
    if (states.has(state)) element.dataset.state = state;
  }

  function createRayaLoader({ size = 24, state = 'working', label = '', tone = 'ai' } = {}) {
    const loader = span('raya-loader');
    loader.dataset.size = String(size);
    loader.dataset.tone = tone;
    loader.style.setProperty('--loader-size', `${size}px`);
    if (size <= 16) loader.dataset.micro = '';
    if (label) {
      loader.setAttribute('role', 'img');
      loader.setAttribute('aria-label', label);
    } else {
      loader.setAttribute('aria-hidden', 'true');
    }
    setRayaLoaderState(loader, 'working');
    setRayaLoaderState(loader, state);

    const track = span('raya-loader__track');
    const orbit = span('raya-loader__orbit');
    orbit.append(span('raya-loader__comet'));
    track.append(orbit);
    const glint = span('raya-loader__glint');
    glint.append(span('raya-loader__glint-light'));
    loader.append(span('raya-loader__core'), track, span('raya-loader__satellite'), glint);
    return loader;
  }

  function createTextDots() {
    const element = span('raya-text-dots');
    element.setAttribute('aria-hidden', 'true');
    for (let index = 0; index < 3; index++) {
      const dot = span('');
      dot.textContent = '.';
      element.append(dot);
    }
    return element;
  }

  window.RayaLoader = Object.freeze({ createRayaLoader, setRayaLoaderState, createTextDots });
})();
