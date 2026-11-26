(function () {
  'use strict';
  const api = window.hyperate;
  const count = document.getElementById('count');
  const text = document.getElementById('text');
  const limit = document.getElementById('limit');
  const status = document.getElementById('status');
  const bpm = document.getElementById('bpm');
  const test = document.getElementById('test');

  api.on('message', function (state) {
    if (!state || state.type !== 'panic-counter:state') return;
    count.textContent = String(state.count);
    count.classList.toggle('compact', state.count >= 100);
    text.textContent = state.text;
    limit.textContent = state.limit + ' BPM Grenze';
    status.textContent = state.status;
    bpm.textContent = state.bpm === null ? '' : Math.round(state.bpm) + ' BPM';
    test.hidden = !state.test;
    if (typeof state.color === 'string' && /^#[0-9a-f]{6}$/i.test(state.color)) {
      document.documentElement.style.setProperty('--accent', state.color);
    }
  });

  // If main.js is already running it replies. If it starts later, it broadcasts.
  api.send({ type: 'panic-counter:request-state' });
}());
