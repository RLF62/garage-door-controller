(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const defaults = { position: 100, destination: 100, motion: '', activeCommand: '', light: false, autoVent: true, fan: false, temperature: 78, humidity: 46, lastVentRequest: null };
  const state = { ...defaults, lastTick: performance.now(), fanTimer: null };
  const label = (text) => { $('last-command').textContent = text; };
  const formatTime = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const ventPosition = () => Number($('vent-position').value);
  const notificationsEnabled = () => $('notifications-enabled').checked;

  function previewNotification(type, message) {
    const allowed = type === 'close' ? $('notify-close').checked : $('notify-vent').checked;
    if (notificationsEnabled() && allowed) $('notification-result').textContent = 'Notification preview: ' + message + ' (no Pushover message sent).';
    else $('notification-result').textContent = 'Automatic notification skipped by the demo settings.';
  }

  function inVentWindow(time, start, stop) {
    if (start === stop) return false;
    return start < stop ? time >= start && time < stop : time >= start || time < stop;
  }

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
    document.querySelectorAll('.commands [data-command]').forEach((button) => {
      const active = button.dataset.command === state.activeCommand && !!state.motion;
      button.textContent = active ? 'STOP' : button.dataset.command[0].toUpperCase() + button.dataset.command.slice(1);
      button.classList.toggle('stop-mode', active);
      button.setAttribute('aria-label', active ? 'Stop the door' : button.textContent);
    });
  }

  function move(destination, name, command) {
    if (state.motion) {
      state.destination = state.position;
      state.motion = '';
      state.activeCommand = '';
      label(`Door stopped at ${Math.round(state.position)}% · ${formatTime()}`);
      render();
      return false;
    }
    state.destination = destination;
    if (Math.abs(state.position - destination) < 0.6) {
      label(`Door already ${name.toLowerCase()} · ${formatTime()}`);
      render();
      return false;
    }
    state.motion = destination > state.position ? 'CLOSING' : 'OPENING';
    state.activeCommand = command;
    label(`${name} requested · ${formatTime()}`);
    render();
    return true;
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
        state.activeCommand = '';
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
    } else move(command === 'open' ? 0 : command === 'close' ? 100 : ventPosition(), command.toUpperCase(), command);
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
    const time = $('scenario-time').value;
    const start = $('vent-start').value;
    const stop = $('vent-stop').value;
    let result;
    if (!state.autoVent) result = 'Auto Vent is off.';
    else if (!inVentWindow(time, start, stop)) result = `Time ${time} is outside the Auto Vent window (${start}–${stop}).`;
    else if (state.position < 95) result = 'Door must be at least 95% closed before Auto Vent requests a move.';
    else if (state.lastVentRequest !== null && Date.now() - state.lastVentRequest < 3600000) result = 'Auto Vent cooldown: one hour since the previous request.';
    else if (state.motion) result = 'Wait for the current door move to finish.';
    else if (move(ventPosition(), 'AUTO VENT', 'vent')) {
      state.lastVentRequest = Date.now();
      result = `At ${time} and ${state.temperature}°F, Auto Vent requested ${ventPosition()}% closed.`;
      previewNotification('vent', 'Truck Garage Auto Vent requested');
    } else result = 'Door is already at the vent position.';
    $('scenario-result').textContent = result;
    render();
  });
  $('try-close').addEventListener('click', () => {
    let result;
    if (!$('auto-close-enabled').checked) result = 'Daily Auto Close is off.';
    else if (state.position >= 98) result = 'Door is already closed; no close request.';
    else if (state.motion) result = 'Wait for the current door move to finish.';
    else if (move(100, 'AUTO CLOSE', 'close')) {
      result = `Auto Close requested at the configured time ${$('auto-close-time').value}.`;
      previewNotification('close', 'Truck Garage Auto Close requested');
    } else result = 'No close request was needed.';
    $('scenario-result').textContent = result;
  });
  $('fan-test').addEventListener('click', () => {
    clearTimeout(state.fanTimer);
    state.fan = true;
    $('scenario-result').textContent = 'CPU fan test running for five seconds.';
    render();
    state.fanTimer = setTimeout(() => { state.fan = false; $('scenario-result').textContent = 'CPU fan test complete.'; render(); }, 5000);
  });
  $('test-notification').addEventListener('click', () => {
    $('notification-result').textContent = 'Test notification preview: Truck Garage test (no Pushover message sent).';
  });
  $('reset').addEventListener('click', () => {
    clearTimeout(state.fanTimer);
    Object.assign(state, defaults, { lastTick: performance.now(), fanTimer: null });
    $('vent-position').value = '86'; $('threshold').value = '100';
    $('auto-close-enabled').checked = true; $('auto-close-time').value = '19:00';
    $('vent-start').value = '11:00'; $('vent-stop').value = '18:00'; $('scenario-time').value = '13:00';
    $('notifications-enabled').checked = true; $('notify-close').checked = true; $('notify-vent').checked = true;
    $('scenario-result').textContent = 'Automation changes affect this demo only.';
    $('notification-result').textContent = 'No notifications previewed.';
    label('Last command: none');
    render();
  });
  render();
  requestAnimationFrame(tick);
})();
