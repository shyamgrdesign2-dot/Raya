(function () {
  'use strict';

  const { createRayaLoader, setRayaLoaderState, createTextDots } = window.RayaLoader;
  const query = new URLSearchParams(location.search);
  const root = document.documentElement;
  const stateNames = {
    working: 'Working',
    done: 'Done',
    error: 'Error',
    waiting: 'Waiting on you',
    paused: 'Paused',
    stopped: 'Stopped',
  };
  const copyByState = {
    working: ['Applying', 'Drafting with Raya', 'Thinking', 'Drafting 3 emails', 'Loading your pipeline', 'Preparing your workspace'],
    done: ['Applied', 'Draft ready', 'Draft ready', '3 emails drafted', 'Pipeline ready', 'Workspace ready'],
    error: ['Try again', 'Retry with Raya', 'Could not finish', 'Drafts need attention', 'Pipeline could not load', 'Could not load your workspace'],
    waiting: ['Review', 'Review draft', 'Waiting on you', 'Review 2 drafts', 'Choose a workspace', 'Choose a workspace'],
    paused: ['Resume', 'Resume drafting', 'Paused', 'Drafting paused', 'Loading paused', 'Setup paused'],
    stopped: ['Start again', 'Start again', 'Stopped', 'Drafting stopped', 'Loading stopped', 'Setup stopped'],
  };
  const statusSteps = ['Reading the Northstar deal', 'Checking linked emails', 'Preparing a draft'];
  const sizeGrid = document.querySelector('[data-size-grid]');

  for (const size of [12, 16, 20, 24, 32, 48, 64, 96]) {
    const figure = document.createElement('figure');
    const host = document.createElement('span');
    const caption = document.createElement('figcaption');
    host.dataset.mark = String(size);
    caption.className = 'mono';
    caption.textContent = `${size}px`;
    figure.append(host, caption);
    sizeGrid.append(figure);
  }

  const marks = [...document.querySelectorAll('[data-mark]')].map((host) => {
    const element = createRayaLoader({
      size: Number(host.dataset.mark),
      tone: host.dataset.tone,
      state: host.dataset.static,
    });
    host.append(element);
    return { host, element };
  });
  const dotsHost = document.querySelector('[data-dots]');
  dotsHost.append(createTextDots());

  const stateButtons = [...document.querySelectorAll('[data-select-state]')];
  const labels = ['button', 'draft', 'thinking', 'job', 'page'].map((role) => document.querySelector(`[data-copy="${role}"]`));
  for (const [index, slot] of [...document.querySelectorAll('[data-button-label]')].entries()) {
    for (const copy of Object.values(copyByState)) {
      const measure = document.createElement('span');
      measure.className = 'measure';
      measure.textContent = copy[index];
      measure.setAttribute('aria-hidden', 'true');
      slot.append(measure);
    }
  }
  const roll = document.querySelector('[data-status-roll]');
  let currentLabel = roll.querySelector('[data-roll-value]');
  let previousLabel;
  let rotationTimer;
  let handoffTimer;
  let state;

  function setStatus(text) {
    if (currentLabel.textContent === text) return;
    previousLabel?.remove();
    previousLabel = currentLabel;
    previousLabel.className = 'raya-status-roll__previous';
    previousLabel.setAttribute('aria-hidden', 'true');
    currentLabel = document.createElement('span');
    currentLabel.className = 'raya-status-roll__value';
    currentLabel.textContent = text;
    roll.append(currentLabel);
  }

  function motionMultiplier() {
    return Number(root.style.getPropertyValue('--raya-loader-speed'));
  }

  function showState(next) {
    if (!Object.hasOwn(stateNames, next)) return;
    state = next;
    root.dataset.workshopState = state;
    clearInterval(rotationTimer);
    clearTimeout(handoffTimer);
    const working = state === 'working';
    const done = state === 'done';
    const copy = copyByState[state];

    for (const { host, element } of marks) {
      if (!host.hasAttribute('data-static')) setRayaLoaderState(element, state);
    }
    for (const button of stateButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.selectState === state));
    }
    for (let index = 0; index < labels.length; index++) labels[index].textContent = copy[index];
    for (const element of document.querySelectorAll('[data-copy="state"]')) element.textContent = stateNames[state];
    const heroLabel = document.querySelector('[data-hero-label]');
    heroLabel.textContent = copy[5];
    document.querySelector('.raya-label-sweep__clip').hidden = !working;
    document.querySelector('[data-dots]').hidden = !working;
    document.querySelector('.job-progress').value = done ? 3 : 2;
    document.querySelector('[data-job-progress]').textContent = done ? '3 of 3 drafts ready' : '2 of 3 drafts ready';

    setStatus(working ? statusSteps[0] : stateNames[state]);
    if (working && !query.has('freeze')) {
      let step = 0;
      rotationTimer = setInterval(() => {
        step = (step + 1) % statusSteps.length;
        setStatus(statusSteps[step]);
      }, 2200 * motionMultiplier());
    }
    if (done) {
      const handoff = root.dataset.motion === 'reduce' ? 0 : 240 * motionMultiplier();
      handoffTimer = setTimeout(() => {
        for (const element of document.querySelectorAll('[data-hero-mark], [data-stage-mark]')) {
          element.classList.add('settled-mark');
        }
      }, handoff);
    } else {
      for (const element of document.querySelectorAll('.settled-mark')) element.classList.remove('settled-mark');
    }
  }

  function configureToggle(id, get, set) {
    const button = document.getElementById(id);
    button.setAttribute('aria-pressed', String(get()));
    button.addEventListener('click', () => {
      const next = !get();
      set(next);
      button.setAttribute('aria-pressed', String(next));
    });
  }

  configureToggle('theme', () => root.dataset.theme === 'dark', (next) => {
    root.dataset.theme = next ? 'dark' : 'light';
  });
  configureToggle('motion', () => root.dataset.motion === 'reduce', (next) => {
    root.dataset.motion = next ? 'reduce' : 'full';
  });
  configureToggle('speed', () => motionMultiplier() === 4, (next) => {
    root.style.setProperty('--raya-loader-speed', next ? 4 : 1);
    showState(state);
  });

  for (const button of stateButtons) {
    button.addEventListener('click', () => showState(button.dataset.selectState));
  }
  for (const button of document.querySelectorAll('[data-example-action]')) {
    button.addEventListener('click', () => showState(state === 'working' ? 'done' : 'working'));
  }
  const firstState = query.get('state');
  showState(Object.hasOwn(stateNames, firstState) ? firstState : 'working');
})();
