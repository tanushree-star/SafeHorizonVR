const SCENARIOS = {
  gas: {
    name: 'Gas Leak',
    intro: 'Toxic gas leak in the processing room.',
    steps: ['mask', 'valve', 'exit'],
    labels: {
      mask: 'Equip gas mask',
      valve: 'Shut off emergency valve',
      exit: 'Evacuate through exit door'
    }
  },
  fire: {
    name: 'Electrical Fire',
    intro: 'Electrical cabinet fire near the west corridor.',
    steps: ['extinguisher', 'alarm', 'exit'],
    labels: {
      extinguisher: 'Grab fire extinguisher',
      alarm: 'Activate alarm switch',
      exit: 'Evacuate through exit door'
    }
  }
};

const state = {
  selectedScenario: 'gas',
  running: false,
  finished: false,
  startTime: null,
  timer: null,
  stepIndex: 0,
  mistakes: 0,
  currentTarget: null,
  hasMask: false,
  valveClosed: false,
  extinguisherUsed: false,
  alarmRaised: false,
  evacuated: false
};

const $ = (id) => document.getElementById(id);

const ui = {
  scenarioName: $('scenarioName'),
  scenarioDesc: $('scenarioDesc'),
  objective: $('objective'),
  status: $('status'),
  time: $('time'),
  mistakes: $('mistakes'),
  panic: $('panic'),
  score: $('score'),
  startBtn: $('startBtn'),
  resetBtn: $('resetBtn'),
  eventLog: $('eventLog'),
  results: $('results'),
  interactPrompt: $('interactPrompt'),
  sceneMessage: $('sceneMessage'),
  cursor: $('cursor'),
  camera: $('camera'),
  alarmLight: $('alarmLight'),
  fireLight: $('fireLight'),
  gasFX: $('gasFX'),
  gasCore: $('gasCore'),
  gasMist: $('gasMist'),
  fireFX: $('fireFX'),
  flameA: $('flameA'),
  flameB: $('flameB'),
  smokeA: $('smokeA'),
  smokeB: $('smokeB'),
  mask: $('mask'),
  maskLabel: $('maskLabel'),
  valve: $('valve'),
  valveLabel: $('valveLabel'),
  extinguisher: $('extinguisher'),
  extinguisherLabel: $('extinguisherLabel'),
  alarmButton: $('alarmButton'),
  alarmLabel: $('alarmLabel'),
  exitDoor: $('exitDoor'),
  scenarioButtons: document.querySelectorAll('.scenario-btn'),
  clickable: document.querySelectorAll('.clickable')
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function getScenario() {
  return SCENARIOS[state.selectedScenario];
}

function getElapsedSeconds() {
  if (!state.startTime) return 0;
  return (Date.now() - state.startTime) / 1000;
}

function actionText(action) {
  return getScenario().labels[action] || action;
}

function nowLabel() {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

function setStatus(text) {
  ui.status.textContent = text;
  ui.sceneMessage.setAttribute('value', text);
}

function setObjective(text) {
  ui.objective.textContent = `Objective: ${text}`;
}

function addLog(text) {
  const row = document.createElement('div');
  row.className = 'log-row';
  row.innerHTML = `<span>${nowLabel()}</span><strong>${text}</strong>`;
  ui.eventLog.prepend(row);

  while (ui.eventLog.children.length > 8) {
    ui.eventLog.removeChild(ui.eventLog.lastChild);
  }
}

function calculatePanic() {
  const elapsed = getElapsedSeconds();
  let panic = elapsed * 3.4 + state.mistakes * 14;

  if (state.running) {
    if (state.selectedScenario === 'gas') {
      if (!state.hasMask) panic += 14;
      if (!state.valveClosed) panic += 10;
    }

    if (state.selectedScenario === 'fire') {
      if (!state.extinguisherUsed) panic += 16;
      if (!state.alarmRaised) panic += 8;
    }
  }

  return clamp(Math.round(panic), 0, 100);
}

function calculateScore() {
  const elapsed = getElapsedSeconds();
  let score = 100 - state.mistakes * 12 - Math.floor(elapsed * 1.15);

  if (state.selectedScenario === 'gas') {
    if (state.running && !state.hasMask) score -= 8;
    if (state.running && !state.valveClosed) score -= 8;
  }

  if (state.selectedScenario === 'fire') {
    if (state.running && !state.extinguisherUsed) score -= 8;
    if (state.running && !state.alarmRaised) score -= 6;
  }

  return clamp(score, 0, 100);
}

function updateUI() {
  const scenario = getScenario();
  ui.scenarioName.textContent = scenario.name;
  ui.scenarioDesc.textContent = scenario.intro;
  ui.time.textContent = `${getElapsedSeconds().toFixed(1)}s`;
  ui.mistakes.textContent = state.mistakes;
  ui.panic.textContent = `${calculatePanic()}%`;
  ui.score.textContent = calculateScore();
}

function updateScenarioButtons() {
  ui.scenarioButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.scenario === state.selectedScenario);
  });
}

function startBeacon() {
  ui.alarmLight.setAttribute(
    'animation__flash',
    'property: color; dir: alternate; loop: true; dur: 240; from: #5b0b0b; to: #ff3b30'
  );
}

function stopBeacon() {
  ui.alarmLight.removeAttribute('animation__flash');
  ui.alarmLight.setAttribute('color', '#5b0b0b');
}

function resetWorldVisuals() {
  const gasMode = state.selectedScenario === 'gas';

  ui.mask.setAttribute('visible', gasMode);
  ui.maskLabel.setAttribute('visible', gasMode);
  ui.valve.setAttribute('visible', gasMode);
  ui.valveLabel.setAttribute('visible', gasMode);

  ui.extinguisher.setAttribute('visible', !gasMode);
  ui.extinguisherLabel.setAttribute('visible', !gasMode);
  ui.alarmButton.setAttribute('visible', !gasMode);
  ui.alarmLabel.setAttribute('visible', !gasMode);

  ui.exitDoor.setAttribute('visible', true);

  ui.gasFX.setAttribute('visible', false);
  ui.fireFX.setAttribute('visible', false);
  ui.fireLight.setAttribute('light', 'intensity', 0.08);

  ui.mask.setAttribute('color', '#243746');
  ui.valve.setAttribute('color', '#d94141');
  ui.valve.setAttribute('rotation', '90 0 0');
  ui.extinguisher.setAttribute('color', '#d62828');
  ui.alarmButton.setAttribute('color', '#b91c1c');
  ui.exitDoor.setAttribute('color', '#1f8f53');

  ui.flameA.setAttribute('visible', true);
  ui.flameB.setAttribute('visible', true);
  ui.smokeA.setAttribute('visible', true);
  ui.smokeB.setAttribute('visible', true);
  ui.smokeA.setAttribute('material', 'transparent: true; opacity: 0.22');
  ui.smokeB.setAttribute('material', 'transparent: true; opacity: 0.16');
  ui.gasCore.setAttribute('material', 'transparent: true; opacity: 0.24');
  ui.gasMist.setAttribute('material', 'transparent: true; opacity: 0.16');
}

function hardResetUI() {
  clearInterval(state.timer);
  state.running = false;
  state.finished = false;
  state.startTime = null;
  state.stepIndex = 0;
  state.mistakes = 0;
  state.currentTarget = null;
  state.hasMask = false;
  state.valveClosed = false;
  state.extinguisherUsed = false;
  state.alarmRaised = false;
  state.evacuated = false;

  stopBeacon();
  resetWorldVisuals();
  updateUI();
  renderInteractPrompt();
}

function startDrill() {
  if (state.running) return;

  hardResetUI();
  state.running = true;
  state.startTime = Date.now();

  if (state.selectedScenario === 'gas') {
    ui.gasFX.setAttribute('visible', true);
  } else {
    ui.fireFX.setAttribute('visible', true);
    ui.fireLight.setAttribute('light', 'intensity', 1.6);
  }

  startBeacon();
  setStatus(`${getScenario().name} started`);
  setObjective(actionText(getScenario().steps[0]));
  addLog(`Drill started: ${getScenario().intro}`);
  state.timer = setInterval(updateUI, 200);
  updateUI();
  renderInteractPrompt();
}

function saveResult() {
  const record = {
    scenario: getScenario().name,
    time: getElapsedSeconds().toFixed(1),
    mistakes: state.mistakes,
    panic: calculatePanic(),
    score: calculateScore(),
    date: new Date().toLocaleString()
  };

  const existing = JSON.parse(localStorage.getItem('safehorizon_results') || '[]');
  existing.unshift(record);
  const trimmed = existing.slice(0, 6);
  localStorage.setItem('safehorizon_results', JSON.stringify(trimmed));
  renderResults();
}

function renderResults() {
  const results = JSON.parse(localStorage.getItem('safehorizon_results') || '[]');
  if (!results.length) {
    ui.results.innerHTML = '<p class="muted">No saved attempts yet.</p>';
    return;
  }

  ui.results.innerHTML = results
    .map((r) => `
      <div class="result-card">
        <strong>${r.scenario}</strong>
        <div>${r.time}s · score ${r.score} · mistakes ${r.mistakes} · panic ${r.panic}%</div>
        <small>${r.date}</small>
      </div>
    `)
    .join('');
}

function finishDrill() {
  state.running = false;
  state.finished = true;
  clearInterval(state.timer);
  stopBeacon();

  const finalScore = calculateScore();
  setStatus(`Drill complete - final score ${finalScore}`);
  setObjective('Completed');
  addLog(`Drill complete in ${getElapsedSeconds().toFixed(1)}s with score ${finalScore}`);
  updateUI();
  saveResult();
  renderInteractPrompt();
}

function addMistake(message) {
  state.mistakes += 1;
  setStatus(`Mistake: ${message}`);
  addLog(`Mistake: ${message}`);
  updateUI();
}

function completeAction(action) {
  switch (action) {
    case 'mask':
      state.hasMask = true;
      ui.mask.setAttribute('visible', false);
      ui.maskLabel.setAttribute('visible', false);
      addLog('Gas mask equipped');
      break;

    case 'valve':
      state.valveClosed = true;
      ui.valve.setAttribute('color', '#94a3b8');
      ui.valve.setAttribute('rotation', '90 0 45');
      ui.gasCore.setAttribute('animation__fade', 'property: material.opacity; to: 0.05; dur: 900');
      ui.gasMist.setAttribute('animation__fade', 'property: material.opacity; to: 0.03; dur: 1000');
      addLog('Emergency valve closed, gas dispersion reduced');
      break;

    case 'extinguisher':
      state.extinguisherUsed = true;
      ui.extinguisher.setAttribute('visible', false);
      ui.extinguisherLabel.setAttribute('visible', false);
      ui.flameA.setAttribute('visible', false);
      ui.flameB.setAttribute('visible', false);
      ui.smokeA.setAttribute('animation__thin', 'property: material.opacity; to: 0.05; dur: 1200');
      ui.smokeB.setAttribute('animation__thin', 'property: material.opacity; to: 0.03; dur: 1200');
      ui.fireLight.setAttribute('light', 'intensity', 0.15);
      addLog('Extinguisher deployed, flame knocked down');
      break;

    case 'alarm':
      state.alarmRaised = true;
      ui.alarmButton.setAttribute('color', '#22c55e');
      addLog('Alarm activated');
      break;

    case 'exit':
      state.evacuated = true;
      ui.exitDoor.setAttribute('color', '#22c55e');
      addLog('Worker reached exit safely');
      break;
  }
}

function doAction(action) {
  if (!state.running) {
    setStatus('Press Start Drill first');
    return;
  }

  const scenario = getScenario();
  const expected = scenario.steps[state.stepIndex];

  if (action !== expected) {
    addMistake(`Wrong order. Expected: ${actionText(expected)}`);
    return;
  }

  completeAction(action);
  state.stepIndex += 1;

  if (action === 'exit') {
    finishDrill();
    return;
  }

  const nextStep = scenario.steps[state.stepIndex];
  setStatus(`Step complete: ${actionText(action)}`);
  setObjective(actionText(nextStep));
  updateUI();
  renderInteractPrompt();
}

function renderInteractPrompt() {
  if (!state.running) {
    ui.interactPrompt.textContent = state.finished
      ? 'Drill finished. Press Reset or choose a new scenario.'
      : 'Press Start Drill to begin';
    return;
  }

  if (!state.currentTarget) {
    ui.interactPrompt.innerHTML = 'Aim at a highlighted object and press <strong>E</strong> or click';
    return;
  }

  const label = state.currentTarget.dataset.label || 'Object';
  ui.interactPrompt.innerHTML = `Press <strong>E</strong> to interact with <strong>${label}</strong>`;
}

function watchFocus() {
  let target = null;
  const raycaster = ui.cursor.components?.raycaster;
  const firstHit = raycaster?.intersections?.[0]?.object?.el || null;

  if (firstHit) {
    target = firstHit;
    while (target && !target.classList?.contains('clickable')) {
      target = target.parentElement;
    }
  }

  if (target !== state.currentTarget) {
    state.currentTarget = target;
    renderInteractPrompt();
  }

  requestAnimationFrame(watchFocus);
}

function selectScenario(name) {
  if (state.running) return;
  state.selectedScenario = name;
  updateScenarioButtons();
  hardResetUI();
  setStatus('Waiting');
  setObjective('Press Start Drill');
  addLog(`Scenario selected: ${getScenario().name}`);
}

ui.scenarioButtons.forEach((btn) => {
  btn.addEventListener('click', () => selectScenario(btn.dataset.scenario));
});

ui.startBtn.addEventListener('click', startDrill);
ui.resetBtn.addEventListener('click', () => {
  hardResetUI();
  setStatus('Waiting');
  setObjective('Select a scenario and press Start Drill');
  addLog('Simulation reset');
});

ui.clickable.forEach((el) => {
  el.addEventListener('click', () => doAction(el.dataset.action));
  el.addEventListener('mouseenter', () => {
    if (!el.getAttribute('visible')) return;
    el.setAttribute('scale', '1.08 1.08 1.08');
    el.setAttribute('material', 'emissive', '#f59e0b');
  });
  el.addEventListener('mouseleave', () => {
    el.setAttribute('scale', '1 1 1');
    el.setAttribute('material', 'emissive', '#000000');
  });
});

document.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();

  if (key === 'e' && state.currentTarget) {
    state.currentTarget.emit('click');
  }

  if (key === 'r') {
    hardResetUI();
    setStatus('Waiting');
    setObjective('Select a scenario and press Start Drill');
    addLog('Simulation reset');
  }

  if (key === '1') {
    if (state.selectedScenario === 'gas') doAction('mask');
    else doAction('extinguisher');
  }

  if (key === '2') {
    if (state.selectedScenario === 'gas') doAction('valve');
    else doAction('alarm');
  }

  if (key === '3') {
    doAction('exit');
  }

  if (key === 'shift') {
    ui.camera.setAttribute('wasd-controls', 'acceleration', 125);
  }
});

document.addEventListener('keyup', (e) => {
  if (e.key.toLowerCase() === 'shift') {
    ui.camera.setAttribute('wasd-controls', 'acceleration', 85);
  }
});

hardResetUI();
setStatus('Waiting');
setObjective('Select a scenario and press Start Drill');
addLog('System ready');
renderResults();
updateScenarioButtons();
watchFocus();