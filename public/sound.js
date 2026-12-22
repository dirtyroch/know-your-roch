// Game sounds for Know Your Roch. Every sound is a real recording (CC0 / public domain);
// see AUDIO-CREDITS.md. Nothing is synthesized.
// Playback waits for a user gesture, and iOS is nudged onto the media audio session
// so the silent switch does not swallow the soundboard.
window.Sfx = (() => {
  'use strict';
  const KEY = 'kyr-audio';
  const settings = (() => {
    const base = { sfx: true, music: true };
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (saved && typeof saved === 'object') return { ...base, ...saved };
    } catch { /* ignore */ }
    return base;
  })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* ignore */ } };

  const CUES = {
    lock: 'audio/lock.mp3',
    drumroll: 'audio/drumroll.mp3',
    reveal: 'audio/reveal.mp3',
    podium: 'audio/podium.mp3',
    round: 'audio/round.mp3',
    vote: 'audio/vote.mp3',
    sparkle: 'audio/sparkle.mp3',
  };
  const MUSIC = 'audio/music.mp3';
  const MUSIC_VOL = 0.36;

  let ctx = null;
  let master = null;
  let sfxBus = null;
  let primed = false;
  let silentEl = null;
  let musicEl = null;
  let musicWanted = false;

  function wake() {
    if (!ctx || ctx.state === 'running' || ctx.state === 'closed' || document.hidden) return;
    try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch { /* ignore */ }
  }
  function ac() {
    if (ctx) { wake(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch { try { ctx = new AC(); } catch { return null; } }
    ctx.onstatechange = () => { if (ctx.state === 'running') preload(); };
    master = ctx.createDynamicsCompressor();
    master.threshold.value = -14;
    master.knee.value = 8;
    master.ratio.value = 3;
    master.attack.value = 0.004;
    master.release.value = 0.2;
    master.connect(ctx.destination);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = settings.sfx ? 0.9 : 0;
    sfxBus.connect(master);
    wake();
    return ctx;
  }
  function ready() {
    if (!settings.sfx) return false;
    if (!ac()) return false;
    return ctx.state === 'running' || ctx.state === 'suspended';
  }

  const sampleBuffers = new Map();
  let preloading = false;
  function sampleUrl(file) { return '/' + String(file || '').replace(/^\/+/, ''); }
  function decodeAudio(raw) {
    const copy = raw.slice(0);
    return new Promise((resolve, reject) => {
      let settled = false;
      const ok = (buf) => { if (!settled) { settled = true; resolve(buf); } };
      const bad = (err) => { if (!settled) { settled = true; reject(err || new Error('decode')); } };
      try {
        const p = ctx.decodeAudioData(copy, ok, bad);
        if (p && typeof p.then === 'function') p.then(ok, bad);
      } catch (err) { bad(err); }
    });
  }
  function loadSample(file) {
    const url = sampleUrl(file);
    const hit = sampleBuffers.get(url);
    if (hit instanceof AudioBuffer) return Promise.resolve(hit);
    if (hit && typeof hit.then === 'function') return hit;
    const pending = fetch(url).then((res) => {
      if (!res.ok) throw new Error(String(res.status));
      return res.arrayBuffer();
    }).then(decodeAudio).then((buf) => {
      sampleBuffers.set(url, buf);
      return buf;
    }).catch((err) => {
      sampleBuffers.delete(url);
      throw err;
    });
    sampleBuffers.set(url, pending);
    return pending;
  }
  function preload() {
    if (!ctx || ctx.state !== 'running' || preloading) return;
    preloading = true;
    const list = window.REACTIONS || [];
    list.forEach((r) => { if (r && r.file) loadSample(r.file).catch(() => {}); });
    Object.values(CUES).forEach((f) => loadSample(f).catch(() => {}));
  }
  function playSample(file, gain) {
    const start = (buf) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = typeof gain === 'number' ? gain : 1;
      src.connect(g);
      g.connect(sfxBus);
      src.start();
    };
    const hit = sampleBuffers.get(sampleUrl(file));
    if (hit instanceof AudioBuffer) { start(hit); return; }
    loadSample(file).then((buf) => {
      if (!settings.sfx || !ctx) return;
      start(buf);
    }).catch(() => {});
  }
  function cue(name, gain) {
    if (!ready()) return;
    playSample(CUES[name], gain);
  }

  // Music: one looping public-domain ragtime track, streamed through an <audio> element.
  function music() {
    if (!musicEl) {
      musicEl = document.createElement('audio');
      musicEl.src = '/' + MUSIC;
      musicEl.loop = true;
      musicEl.preload = 'auto';
      musicEl.volume = MUSIC_VOL;
      musicEl.setAttribute('playsinline', '');
    }
    return musicEl;
  }
  function syncMusic() {
    if (!musicWanted || !settings.music || document.hidden) {
      if (musicEl && !musicEl.paused) { try { musicEl.pause(); } catch { /* ignore */ } }
      return;
    }
    const p = music().play();
    if (p && p.catch) p.catch(() => {});
  }

  function setSession() {
    try {
      if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback';
    } catch { /* ignore */ }
  }
  function silentWavURL() {
    const n = 4000;
    const b = new ArrayBuffer(44 + n);
    const d = new DataView(b);
    const w = (o, str) => { for (let i = 0; i < str.length; i++) d.setUint8(o + i, str.charCodeAt(i)); };
    w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVEfmt ');
    d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
    d.setUint32(24, 8000, true); d.setUint32(28, 8000, true);
    d.setUint16(32, 1, true); d.setUint16(34, 8, true);
    w(36, 'data'); d.setUint32(40, n, true);
    for (let i = 0; i < n; i++) d.setUint8(44 + i, 128);
    return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  }
  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function keepSilentTrack() {
    if (!isIOS || document.hidden || !settings.sfx) return;
    try {
      if (!silentEl) {
        silentEl = document.createElement('audio');
        silentEl.setAttribute('playsinline', '');
        silentEl.setAttribute('webkit-playsinline', '');
        silentEl.preload = 'auto';
        silentEl.loop = true;
        silentEl.src = silentWavURL();
      }
      if (silentEl.paused) {
        const p = silentEl.play();
        if (p && p.catch) p.catch(() => {});
      }
    } catch { /* ignore */ }
  }
  function prime() {
    if (primed || !ctx) return;
    try {
      const b = ctx.createBuffer(1, 1, 22050);
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.connect(ctx.destination);
      s.start(0);
      primed = true;
    } catch { /* ignore */ }
  }
  let gestured = false;
  function onGesture() {
    setSession();
    ac();
    prime();
    keepSilentTrack();
    if (ctx && ctx.state === 'running') preload();
    gestured = true;
    // Retry on every gesture: iOS may refuse the first attempt, and only touchend/click reliably count.
    if (!musicWanted || !settings.music || !musicEl || musicEl.paused) syncMusic();
  }
  ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'click', 'keydown'].forEach((ev) => {
    window.addEventListener(ev, onGesture, { capture: true, passive: true });
  });
  setSession();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
      if (silentEl && !silentEl.paused) { try { silentEl.pause(); } catch { /* ignore */ } }
    } else { wake(); keepSilentTrack(); }
    syncMusic();
  });
  window.addEventListener('pageshow', () => { if (!document.hidden) { wake(); keepSilentTrack(); } });

  return {
    get muted() { return !settings.sfx; },
    get musicOn() { return !!settings.music; },
    unlock() { onGesture(); },
    toggle() {
      settings.sfx = !settings.sfx;
      save();
      if (ctx && sfxBus) sfxBus.gain.setTargetAtTime(settings.sfx ? 0.9 : 0, ctx.currentTime, 0.03);
      if (settings.sfx) { onGesture(); playSample(CUES.lock, 0.8); }
      return settings.sfx;
    },
    toggleMusic() {
      settings.music = !settings.music;
      save();
      musicWanted = true;
      syncMusic();
      return settings.music;
    },
    startMusic() { musicWanted = true; if (gestured) syncMusic(); },
    playReaction(id) {
      if (!settings.sfx) return;
      if (!ac()) return;
      preload();
      const list = window.REACTIONS || [];
      const r = list.find((x) => x.id === id);
      if (!r) return;
      try {
        if (r.file) playSample(r.file, r.gain);
        else if (r.sound) playSample(r.sound, r.gain);
      } catch { /* a bad sound never breaks the game */ }
    },
    roundChime() { cue('round', 0.7); },
    lock() { cue('lock', 0.9); },
    drumroll() { cue('drumroll', 0.8); },
    tada() { cue('reveal', 0.9); },
    winner() { cue('podium', 0.9); },
    vote() { cue('vote', 0.8); },
  };
})();
