// Reaction soundboard. One entry here is one button.
//
// A button can play a recorded clip, a synthesized sound, or both:
//
//   { id: 'boing', label: 'Boing', file: 'sounds/boing.mp3' },
//   { id: 'spark', label: 'Spark', play(fx) { fx.tone({ freq: 520, slide: 400, dur: 0.12 }); } },
//
// id     unique short name the server broadcasts
// (button art is an inline SVG picked by id in /icons.js, so no device needs an emoji font)
// label  screen-reader name
// file   optional clip under public/ (fetched as /sounds/....mp3). Credits: public/sounds/README.md
// duck   optional [amount, hold]
// gain   optional playback level (default 1)
// play   optional synthesized sound. Helpers: fx.tone, fx.burst, fx.voice, fx.duck
//
// Every reaction clip is a real CC0 recording (no popping/plop sounds, no synthesis).
// Credits: public/sounds/README.md and AUDIO-CREDITS.md.
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.REACTIONS = api;
})(typeof window !== 'undefined' ? window : null, function () {
  return [
    { id: 'toot', label: 'Squeak', file: 'sounds/toot.mp3' },
    { id: 'hoo', label: 'Hype shout', file: 'sounds/hoo.mp3', duck: [0.5, 1.5] },
    { id: 'boo', label: 'Boo', file: 'sounds/boo.mp3', duck: [0.55, 1.4] },
    { id: 'yay', label: 'Cheer', file: 'sounds/yay.mp3', duck: [0.55, 1.2] },
    { id: 'laugh', label: 'Laugh', file: 'sounds/laugh.mp3' },
    { id: 'fire', label: 'Fire', file: 'sounds/fire.mp3' },
    { id: 'skull', label: 'Skull', file: 'sounds/skull.mp3' },
    { id: 'clap', label: 'Clap', file: 'sounds/clap.mp3' },
    { id: 'gasp', label: 'Gasp', file: 'sounds/gasp.mp3' },
    { id: 'spark', label: 'Sparkle', sound: 'audio/sparkle.mp3' },
  ];
});
