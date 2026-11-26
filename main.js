/* HypeRate Desktop addon. Plain browser JavaScript; no external dependencies. */
(function () {
  'use strict';

  const api = window.hyperate;
  const STORAGE_KEY = 'panic-counter-v1';
  const SIGNAL_GAP_MS = 60000;
  const DEFAULTS = {
    limit: 120,
    finished: false,
    reset: false,
    color: '#5edcff',
    text: 'Heute {count}-mal die Fassung verloren.',
    test: false
  };

  let settings = Object.assign({}, DEFAULTS);
  let real = freshState(0);
  let simulation = null;
  let day = localDay();
  let resetActive = false;
  let ready = false;
  let pending = [];
  let writes = Promise.resolve();
  let lastPayload = '';
  let storageErrorReported = false;

  function localDay() {
    const now = new Date();
    return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0')].join('-');
  }

  function freshState(count) {
    // A new/reconnected source must first be seen below the limit.
    return { count: count, armed: false, bpm: null, lastAt: null };
  }

  function normalize(values) {
    const input = Object.assign({}, DEFAULTS, values || {});
    const limit = Number(input.limit);
    return {
      limit: Number.isFinite(limit) ? Math.max(40, Math.min(220, limit)) : DEFAULTS.limit,
      finished: input.finished === true,
      reset: input.reset === true,
      color: typeof input.color === 'string' && /^#[0-9a-f]{6}$/i.test(input.color)
        ? input.color : DEFAULTS.color,
      text: typeof input.text === 'string' && input.text.trim()
        ? input.text.slice(0, 160) : DEFAULTS.text,
      test: input.test === true
    };
  }

  function persist() {
    // Serialize writes so a slow older write cannot overwrite a newer count.
    const saved = { schema: 1, day: day, count: real.count, resetActive: resetActive };
    writes = writes.then(function () {
      return api.storage.set(STORAGE_KEY, saved);
    }).catch(function () {
      if (!storageErrorReported) {
        api.log('Der Tagesstand konnte nicht gespeichert werden. Der Zähler läuft weiter.');
        storageErrorReported = true;
      }
    });
  }

  function rollDay() {
    const today = localDay();
    if (day === today) return;
    day = today;
    real = freshState(0);
    simulation = null;
    persist();
  }

  function isFresh(state, now) {
    return state.lastAt !== null && now >= state.lastAt && now - state.lastAt < SIGNAL_GAP_MS;
  }

  function rearmFromCurrent(state) {
    state.armed = isFresh(state, Date.now()) && state.bpm < settings.limit;
  }

  function publish(force) {
    if (!ready) return;
    const current = simulation || real;
    const test = settings.test || simulation !== null;
    const count = settings.test ? 8 : current.count;
    const finished = settings.finished || settings.test;
    const fresh = isFresh(current, Date.now());
    let status;
    if (finished) status = 'Auswertung · Zählen pausiert';
    else if (!fresh) status = 'Warte auf Puls';
    else if (current.armed) status = 'Bereit';
    else status = 'Warte auf Absinken';

    const payload = {
      type: 'panic-counter:state', count: count, limit: settings.limit,
      bpm: fresh && !settings.test ? current.bpm : null,
      text: settings.text.split('{count}').join(String(count)),
      status: status, finished: finished, test: test, color: settings.color
    };
    const serialized = JSON.stringify(payload);
    if (force || serialized !== lastPayload) {
      api.send(payload);
      lastPayload = serialized;
    }
  }

  function handleHeartRate(event, at) {
    if (!event || typeof event.bpm !== 'number' || !Number.isFinite(event.bpm) || event.bpm <= 0) return;
    rollDay();
    const simulated = event.simulated === true;
    if (simulated && !simulation) simulation = freshState(0);
    if (!simulated) simulation = null;
    const state = simulated ? simulation : real;

    if (!isFresh(state, at)) state.armed = false;
    state.bpm = event.bpm;
    state.lastAt = at;

    if (settings.finished || settings.test) {
      state.armed = false;
    } else if (event.bpm < settings.limit) {
      state.armed = true;
    } else if (event.bpm > settings.limit && state.armed) {
      state.armed = false;
      state.count += 1;
      if (!simulated) persist();
    }
    // Exactly at the limit neither counts nor re-arms a completed crossing.
    publish(false);
  }

  function applySettings(values) {
    rollDay();
    const previous = settings;
    settings = normalize(Object.assign({}, settings, values || {}));
    const shouldReset = settings.reset && !resetActive;
    const resetChanged = settings.reset !== resetActive;
    resetActive = settings.reset;

    if (shouldReset) {
      real.count = 0;
      if (simulation) simulation.count = 0;
    }
    if (shouldReset || settings.limit !== previous.limit ||
        settings.finished !== previous.finished || settings.test !== previous.test) {
      rearmFromCurrent(real);
      if (simulation) rearmFromCurrent(simulation);
    }
    if (resetChanged || shouldReset) persist();
    publish(true);
  }

  // Register listeners before asynchronous reads, preserving events during startup.
  api.on('heartRate', function (event) {
    const at = Date.now();
    if (!ready) {
      pending.push({ kind: 'heartRate', event: event, at: at });
      return;
    }
    handleHeartRate(event, at);
  });
  api.on('settings', function (values) {
    if (!ready) {
      pending.push({ kind: 'settings', values: values });
      return;
    }
    applySettings(values);
  });
  api.on('message', function (message) {
    if (message && message.type === 'panic-counter:request-state') publish(true);
  });

  async function start() {
    const loaded = await Promise.all([
      api.settings.get().catch(function () {
        api.log('Einstellungen konnten nicht geladen werden. Standardwerte werden verwendet.');
        return {};
      }),
      api.storage.get(STORAGE_KEY).catch(function () {
        api.log('Tagesstand konnte nicht geladen werden. Der Zähler startet bei 0.');
        return null;
      })
    ]);
    const saved = loaded[1];
    day = localDay();
    if (saved && saved.schema === 1) {
      if (saved.day === day && Number.isSafeInteger(saved.count) && saved.count >= 0) {
        real.count = saved.count;
      }
      resetActive = saved.resetActive === true;
    }
    applySettings(loaded[0]);
    ready = true;
    const queued = pending;
    pending = [];
    queued.forEach(function (item) {
      if (item.kind === 'heartRate') handleHeartRate(item.event, item.at);
      else applySettings(item.values);
    });
    publish(true);

    // One light timer handles midnight and signal gaps; no sample-rate assumptions.
    setInterval(function () {
      rollDay();
      if (!isFresh(real, Date.now())) real.armed = false;
      if (simulation && !isFresh(simulation, Date.now())) simulation.armed = false;
      publish(false);
    }, 5000);
  }

  start().catch(function () {
    api.log('Panikzähler konnte nicht starten. Bitte das Addon neu starten.');
  });
}());
