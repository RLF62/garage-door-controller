(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const state = { position: 100, destination: 100, motion: '', light: false, autoVent: true, fan: false, temperature: 78, humidity: 46, lastTick: performance.now(), fanTimer: null };
  const label = (text) => { $('last-command').textContent = text; };
  const formatTime = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const ventPosition = () => Number($('vent-position').value);

  function render() {
    const p = Math.round(state.position);
    $('door-panels').style.setProperty('--lift', `${-100 + p}%`);
    $('position').textContent = `${p}% closed`;
    $('door-state').textContent = state.motion || (Math.abs(p - ventPosition()) <= 1 && p !== 100 ? 'VENTED' : p >= 99 ? 'CLOSED' : p <= 1 ? 'OPEN' : `${p}%`);
    $('light-state').innerHTML = `<i class="led${state.light ? ' on' : ''}"></i> ${state.light ? 'ON' : 'OFF'}`;
    $('stage-light').classList.toggle('on', state.light);
    $('garage-interior').classList.toggle('lit', state.light);
    $('auto-vent-button').textContent = `AUTO VENT ${state.autoVent ? 'ON' : 'OFF'}`;
    $('auto-vent-button').classList.toggle('off', !state.autoVent);
    $('auto-vent-enabled').checked = state.autoVent;
    $('temperature').textContent = `${state.temperature}°F`;
    $('humidity').textContent = `${state.humidity}%`;
    $('fan').textContent = state.fan ? 'RUNNING' : 'OFF';
    $('vent-readout').textContent = `${ventPosition()}% closed`;
    $('threshold-readout').textContent = `${$('threshold').value}°F`;
  }

  function move(destination, name) {
    if (state.motion) {
      state.destination = state.position;
      state.motion = '';
      label(`Door stopped at ${Math.round(state.position)}% · ${formatTime()}`);
      render();
      return;
    }
    state.destination = destination;
    if (Math.abs(state.position - destination) < 0.6) {
      label(`Door already ${name.toLowerCase()} · ${formatTime()}`);
    } else {
      state.motion = destination > state.position ? 'CLOSING' : 'OPENING';
      label(`${name} requested · ${formatTime()}`);
    }
    render();
  }

  function tick(now) {
    const elapsed = Math.min(0.15, Math.max(0, (now - state.lastTick) / 1000));
    state.lastTick = now;
    if (state.motion) {
      const step = 26 * elapsed;
      const delta = state.destination - state.position;
      if (Math.abs(delta) <= step) {
        state.position = state.destination;
        state.motion = '';
        label(`Door ${state.position === 100 ? 'closed' : state.position === 0 ? 'open' : 'vented'} · ${formatTime()}`);
      } else state.position += Math.sign(delta) * step;
      render();
    }
    requestAnimationFrame(tick);
  }

  document.querySelectorAll('[data-command]').forEach((button) => button.addEventListener('click', () => {
    const command = button.dataset.command;
    if (command === 'light') {
      state.light = !state.light;
      label(`Light ${state.light ? 'on' : 'off'} · ${formatTime()}`);
      render();
      return;
    }
    move(command === 'open' ? 0 : command === 'close' ? 100 : ventPosition(), command.toUpperCase());
  }));
  $('auto-vent-button').addEventListener('click', () => {
    state.autoVent = !state.autoVent;
    label(`Auto Vent ${state.autoVent ? 'enabled' : 'disabled'} · ${formatTime()}`);
    render();
  });
  $('auto-vent-enabled').addEventListener('change', (event) => { state.autoVent = event.target.checked; render(); });
  $('vent-position').addEventListener('input', render);
  $('threshold').addEventListener('input', render);
  $('try-hot').addEventListener('click', () => {
    state.temperature = Number($('threshold').value) + 2;
    if (!state.autoVent) {
      $('scenario-result').textContent = 'Hot day simulated. Auto Vent is off, so the door stays where it is.';
    } else {
      $('scenario-result').textContent = `Hot day simulated at ${state.temperature}°F. Auto Vent moves the door to ${ventPosition()}% closed.`;
      state.motion = '';
      move(ventPosition(), 'AUTO VENT');
    }
    render();
  });
  $('try-close').addEventListener('click', () => {
    if (!$('auto-close-enabled').checked) {
      $('scenario-result').textContent = 'The daily auto close is off. The door stays where it is.';
    } else {
      $('scenario-result').textContent = `Daily close simulated for ${$('auto-close-time').value}. The door is closing.`;
      state.motion = '';
      move(100, 'AUTO CLOSE');
    }
  });
  $('fan-test').addEventListener('click', () => {
    clearTimeout(state.fanTimer);
    state.fan = true;
    $('scenario-result').textContent = 'CPU fan test running for five seconds.';
    render();
    state.fanTimer = setTimeout(() => { state.fan = false; $('scenario-result').textContent = 'CPU fan test complete.'; render(); }, 5000);
  });
  $('reset').addEventListener('click', () => {
    clearTimeout(state.fanTimer);
    Object.assign(state, { position: 100, destination: 100, motion: '', light: false, autoVent: true, fan: false, temperature: 78, humidity: 46 });
    $('vent-position').value = '86'; $('threshold').value = '100'; $('auto-close-enabled').checked = true; $('auto-close-time').value = '19:00';
    $('scenario-result').textContent = 'Automation changes affect this demo only.';
    label('Last command: none');
    render();
  });
  render();
  requestAnimationFrame(tick);
})();
