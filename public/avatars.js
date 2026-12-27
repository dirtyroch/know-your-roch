// Roch Games picture-book characters. Player avatars are one of 12 flat characters (ids below),
// drawn from /avatars/<id>.webp|png. Older saves and older clients may still send an emoji string;
// normalize() maps those onto a character so nothing breaks.
(function () {
  'use strict';
  const LIST = [
    ['rex', 'Little Green T-Rex'], ['rooster', 'Sheriff Rooster'], ['bear', 'Charcoal Bear'], ['fox', 'Tangerine Fox'],
    ['frog', 'Sage Frog'], ['cat', 'Mustard Cat'], ['puppy', 'Cream Puppy'], ['owl', 'Navy Owl'],
    ['penguin', 'Slate Penguin'], ['pig', 'Warm-Pink Pig'], ['sheep', 'Cream Sheep'], ['ghost', 'Friendly Ghost'],
  ];
  const IDS = LIST.map(c => c[0]);
  const NAMES = Object.fromEntries(LIST);
  const LEGACY = {
    '\u{1F996}': 'rex', '\u{1F995}': 'rex', '\u{1F409}': 'rex', '\u{1F432}': 'rex', '\u{1F30B}': 'rex',
    '\u{1F414}': 'rooster', '\u{1F413}': 'rooster', '\u{1F423}': 'rooster', '\u{1F983}': 'rooster', '\u{1F424}': 'rooster', '\u{1F425}': 'rooster',
    '\u{1F43B}': 'bear', '\u{1F43C}': 'bear', '\u{1F428}': 'bear', '\u{1F9F8}': 'bear',
    '\u{1F98A}': 'fox', '\u{1F405}': 'fox', '\u{1F981}': 'fox', '\u{1F42F}': 'fox',
    '\u{1F438}': 'frog', '\u{1F40A}': 'frog', '\u{1F422}': 'frog', '\u{1F98E}': 'frog', '\u{1F335}': 'frog',
    '\u{1F431}': 'cat', '\u{1F408}': 'cat', '\u{1F981}x': 'cat',
    '\u{1F436}': 'puppy', '\u{1F415}': 'puppy', '\u{1F429}': 'puppy', '\u{1F920}': 'puppy',
    '\u{1F989}': 'owl', '\u{1F319}': 'owl', '\u{1F31F}': 'owl', '\u{1F31E}': 'owl', '\u2600': 'owl',
    '\u{1F427}': 'penguin', '\u{1F433}': 'penguin', '\u{1F40B}': 'penguin', '\u{1F419}': 'penguin', '\u2693': 'penguin',
    '\u{1F437}': 'pig', '\u{1F416}': 'pig', '\u{1F43D}': 'pig', '\u{1F437}x': 'pig',
    '\u{1F411}': 'sheep', '\u{1F410}': 'sheep', '\u{1F404}': 'sheep', '\u{1F42E}': 'sheep', '\u{1F434}': 'sheep', '\u{1F40E}': 'sheep', '\u{1F984}': 'sheep', '\u{1F423}x': 'sheep',
    '\u{1F47B}': 'ghost', '\u{1F47D}': 'ghost', '\u{1F916}': 'ghost', '\u{1F480}': 'ghost',
    '\u{1F412}': 'bear', '\u{1F435}': 'bear', '\u{1F355}': 'pig', '\u{1F369}': 'bear', '\u{1F95F}': 'sheep',
    '\u{1F95A}': 'rooster', '\u{1F9B4}': 'ghost', '\u{1F388}': 'pig', '\u{1F340}': 'frog', '\u{1F3B5}': 'owl', '\u{1F9E1}': 'fox', '\u{1F98B}': 'owl',
    '\u{1F396}': 'rooster', '\u2694': 'rex', '\u{1F6E1}': 'bear', '\u{1F451}': 'rooster', '\u{1F985}': 'owl', '\u{1F5FA}': 'sheep', '\u{1F6A9}': 'fox', '\u{1F4A3}': 'bear', '\u{1F3F0}': 'bear',
    '\u{1F54A}': 'ghost', '\u{1F3A4}': 'rooster',
  };
  const bare = (s) => String(s).replace(/\uFE0F|\uFE0E/g, '');
  function isId(v) { return typeof v === 'string' && IDS.includes(v); }
  function legacy(v) {
    if (typeof v !== 'string') return null;
    const b = bare(v);
    return LEGACY[v] || LEGACY[b] || null;
  }
  // Returns a character id. Unknown values fall back to fallback (default: first character).
  function normalize(v, fallback) {
    if (isId(v)) return v;
    const l = legacy(v);
    if (l) return l;
    return fallback === undefined ? IDS[0] : fallback;
  }
  function name(v) { return NAMES[normalize(v)]; }
  function img(v, cls) {
    const id = normalize(v);
    return '<picture class="rav' + (cls ? ' ' + cls : '') + '"><source type="image/webp" srcset="/avatars/' + id + '.webp"><img src="/avatars/' + id + '.png" alt="' + NAMES[id] + '" width="192" height="192" decoding="async" draggable="false"></picture>';
  }
  const cache = {};
  function image(v) {
    const id = normalize(v);
    if (!cache[id]) { const im = new Image(); im.decoding = 'async'; im.src = '/avatars/' + id + '.png'; cache[id] = im; }
    return cache[id];
  }
  // Draw a character clipped to a circle of radius r centered at (cx, cy). If the picture is still
  // loading, onload() is called once it arrives so the caller can redraw.
  function draw(ctx, v, cx, cy, r, onload) {
    const im = image(v);
    if (im.complete && im.naturalWidth) {
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(im, cx - r, cy - r, r * 2, r * 2); ctx.restore();
      return true;
    }
    if (onload) im.addEventListener('load', onload, { once: true });
    return false;
  }
  if (typeof Image !== 'undefined') IDS.forEach(id => image(id));
  window.RochAvatars = { LIST, IDS, NAMES, isId, legacy, normalize, name, img, image, draw };
})();
