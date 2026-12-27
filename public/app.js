(function () {
  'use strict';
  const AV = window.RochAvatars;
  const avImg = (e, cls) => AV.img(e, 'av-inline' + (cls ? ' ' + cls : ''));
  // Inline SVG icons (Tesla's browser has no emoji font, so raw emoji would show as empty boxes).
  const ic = (n, cls) => window.RochIcons.svg(n, cls);
  const rx = (id) => window.RochIcons.reaction(id);
  const AWARD_ICON = { funny: 'laugh', correct: 'crystal', wrong: 'upside', betWins: 'dice', fooled: 'masks', fast: 'bolt', bestStreak: 'fire' };
  const AVN = (e) => AV.name(e);


  const cfg = window.KYR_CONFIG || {
    name: 'Know Your Roch',
    tagline: 'Guess what your friends would say. Prove you know your people.',
    themeColor: '#ff7a3c',
    categories: [],
    limits: { minPlayers: 2, maxPlayers: 10, roundsMin: 1, roundsMax: 5, defaultRounds: 2, maxCustomEach: 3, maxText: 60 },
  };
  document.title = `${cfg.name} — How Well Do You Know Your Friends?`;
  const apple = document.querySelector('meta[name="apple-mobile-web-app-title"]') || document.head.appendChild(Object.assign(document.createElement('meta'), { name: 'apple-mobile-web-app-title' }));
  apple.content = cfg.name;
  const theme = document.querySelector('meta[name="theme-color"]');
  if (theme && cfg.themeColor) theme.content = cfg.themeColor;

  const app = document.getElementById('app');
  const socket = window.io({ transports: ['websocket', 'polling'] });
  const SESSION = 'kyr-session';
  const store = {
    state: null,
    screen: 'home',
    error: '',
    paintKey: '',
    skew: 0,
    yield: false,
    watching: null,
    draft: {
      nickname: '',
      code: '',
      roundKey: '',
      text: '',
      choice: null,
      number: null,
      judge: new Set(),
    },
    installEvent: null,
    chatOpen: false,
    chatSeen: 0,
    howto: false,
    double: false,
  };

  function loadSession() {
    try { return JSON.parse(localStorage.getItem(SESSION) || 'null'); } catch { return null; }
  }
  function saveSession(data) {
    try { localStorage.setItem(SESSION, JSON.stringify(data)); } catch { /* ignore */ }
  }
  function clearSession() {
    try { localStorage.removeItem(SESSION); } catch { /* ignore */ }
  }
  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function toast(message) {
    store.error = message || '';
    let el = document.querySelector('.toast');
    if (!message) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      app.prepend(el);
    }
    el.textContent = message;
  }

  function playerId() {
    const saved = loadSession();
    if (saved && saved.playerId) return saved.playerId;
    const id = `p${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`.slice(0, 40);
    return id;
  }

  function paintKey(s) {
    const ids = s.players.map((p) => p.id + (p.connected ? '1' : '0') + p.nickname + p.emoji + p.color).join(',');
    const answered = s.round && s.round.yourAnswer != null ? '1' : '0';
    const rev = s.round && s.round.reveal ? `${s.round.reveal.yourVote || ''}:${s.round.reveal.guesses.map((g) => g.votes).join('.')}` : '';
    const round = s.round ? `${s.phase}:${s.round.index}:${s.round.question.id}:${answered}:${s.round.yourDouble ? 1 : 0}:${rev}` : s.phase;
    const settings = s.phase === 'lobby'
      ? `${s.settings.categories.join('.')}:${s.settings.roundsPerPlayer}:${s.settings.pace}:${s.customs.count}:${s.customs.mine.length}`
      : '';
    return [s.code, s.you, s.role, s.hostId, ids, round, settings].join('|');
  }

  function syncDraft(s) {
    if (!s || !s.round) return;
    const key = `${s.round.index}:${s.round.question.id}`;
    if (store.draft.roundKey === key) return;
    store.draft.roundKey = key;
    store.double = false;
    const q = s.round.question;
    const mine = s.round.yourAnswer;
    store.draft.text = q.type === 'text' && mine != null ? mine : '';
    store.draft.choice = (q.type === 'choice' || q.type === 'either' || q.type === 'who') ? (mine != null ? mine : null) : null;
    store.draft.number = q.type === 'number'
      ? (mine != null ? mine : Math.round((q.min + q.max) / 2))
      : null;
    store.draft.judge = new Set();
  }

  function soundbar() {
    const reactions = window.REACTIONS || [];
    const muted = window.Sfx && Sfx.muted;
    const musicOff = window.Sfx && !Sfx.musicOn;
    return `<div class="soundbar" role="toolbar" aria-label="Reactions">${reactions.map((r) =>
      `<button type="button" class="react" data-act="react" data-id="${esc(r.id)}" aria-label="${esc(r.label)}">${rx(r.id)}</button>`).join('')
    }<button type="button" class="react" data-act="mute" aria-label="${muted ? 'Unmute sounds' : 'Mute sounds'}" aria-pressed="${muted ? 'true' : 'false'}">${muted ? ic('muted') : ic('sound')}</button><button type="button" class="react" data-act="music" aria-label="${musicOff ? 'Turn music on' : 'Turn music off'}" aria-pressed="${musicOff ? 'false' : 'true'}">${musicOff ? ic('music2') : ic('music')}</button></div>`;
  }

  function shell(s) {
    const showTimer = s.deadline && (s.phase === 'answer' || s.phase === 'judge' || s.phase === 'reveal');
    return `<header class="topbar">
      <img class="top-mascot" src="/mascot.svg" alt="">
      <div><strong>${esc(s.gameName || cfg.name)}</strong><div class="sub">${esc(s.phase === 'lobby' ? 'Lobby' : phaseLabel(s))}</div></div>
      <div class="top-actions">
        <button type="button" class="icon-btn" data-act="howto" aria-label="How to play">${ic('help')}</button>
        ${s.role !== 'tv' ? '<button type="button" class="icon-btn" data-act="chat" aria-label="Room chat">' + ic('chat') + (chatUnread(s) ? '<span class="badge">' + chatUnread(s) + '</span>' : '') + '</button>' : ''}
      </div>
      <div class="timer" ${showTimer ? '' : 'hidden'}>
        <div class="timer-track"><div data-timer-bar></div></div>
        <span data-timer>0</span>
      </div>
    </header>`;
  }
  function phaseLabel(s) {
    if (!s.round) return s.phase === 'final' ? 'Final' : '';
    return `Round ${s.round.index} / ${s.round.total}`;
  }

  function scoreStrip(s) {
    const list = s.players.slice().sort((a, b) => b.score - a.score || a.nickname.localeCompare(b.nickname));
    return `<ul class="scorestrip">${list.map((p) =>
      `<li data-player="${esc(p.id)}" class="${p.connected ? '' : 'off'}"><span class="dot" style="background:${esc(p.color)}"></span>${esc(p.nickname)} <span data-score>${p.score}</span>${p.streak >= 2 ? `<span class="streak">x${p.streak}</span>` : ''}</li>`).join('')}</ul>`;
  }

  function home() {
    const saved = loadSession();
    return `<section class="home">
      <div class="home-hero">
        <img class="mascot" src="/mascot.svg" alt="Know Your Roch mascot">
        <p class="eyebrow pill-eyebrow">Roch Games · No Accounts · 1–10 Players</p>
        <h1>${esc(cfg.name)}</h1>
        <p class="tag">${esc(cfg.tagline)}</p>
        <div class="home-steps" aria-label="How a round works">
          <span>${ic('fire')} <b>1.</b> Hot seat answers</span>
          <span>${ic('think')} <b>2.</b> Friends guess</span>
          <span>${ic('party')} <b>3.</b> Reveal &amp; roast</span>
        </div>
      </div>
      ${store.error ? `<div class="toast">${esc(store.error)}</div>` : ''}
      <div class="home-actions">
        <button class="btn primary-cta" type="button" data-act="goto" data-screen="create">
          <span>${ic('rocket')} Host a Room</span>
          <small>Start a game in 5 seconds — solo with bots or up to 10 friends</small>
        </button>
        <button class="btn secondary" type="button" data-act="goto" data-screen="join">${ic('ticket')} Join with a Code</button>
        <div class="home-utils">
          <button class="btn util" type="button" data-act="goto" data-screen="tv">${ic('tv')} Big Screen</button>
          <button class="btn util" type="button" data-act="howto">${ic('help')} How to Play</button>
        </div>
      </div>
      ${saved && saved.code ? `<div class="card rejoin"><div><b>Jump back in</b><p>${esc(saved.nickname || 'You')} in room <b>${esc(saved.code)}</b></p></div><button class="btn small" type="button" data-act="rejoin">Rejoin</button></div>` : ''}
      <p class="install" id="install-slot">${installCopy()}</p>
    </section>`;
  }
  function installCopy() {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    if (standalone) return 'You are in the app.';
    if (store.installEvent) return '<button class="btn ghost" type="button" data-act="install">Add to home screen</button>';
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent);
    if (ios) return 'On iPhone: tap Share, then Add to Home Screen. It opens like an app.';
    return 'Add this page to your home screen and it opens like an app.';
  }

  function createScreen() {
    return `<section class="panel">
      <h1>Host</h1>
      <p class="tag">You get a 4-letter code. You are the host, and you play too.</p>
      ${store.error ? `<div class="toast">${esc(store.error)}</div>` : ''}
      <label class="field"><span>Your nickname</span>
        <input name="nickname" maxlength="16" autocomplete="nickname" enterkeyhint="go" value="${esc(store.draft.nickname)}" placeholder="Ada">
      </label>
      <div class="stack" style="margin-top:14px">
        <button class="btn" type="button" data-act="create">Make a room</button>
        <button class="btn ghost" type="button" data-act="goto" data-screen="home">Back</button>
      </div>
    </section>`;
  }
  function joinScreen() {
    return `<section class="panel">
      <h1>Join</h1>
      ${store.error ? `<div class="toast">${esc(store.error)}</div>` : ''}
      <label class="field"><span>Room code</span>
        <input name="code" maxlength="4" autocapitalize="characters" autocomplete="off" value="${esc(store.draft.code)}" placeholder="BIRD">
      </label>
      <label class="field" style="margin-top:12px"><span>Your nickname</span>
        <input name="nickname" maxlength="16" autocomplete="nickname" value="${esc(store.draft.nickname)}" placeholder="Bo">
      </label>
      <div class="stack" style="margin-top:14px">
        <button class="btn" type="button" data-act="join">Join the room</button>
        <button class="btn ghost" type="button" data-act="goto" data-screen="home">Back</button>
      </div>
    </section>`;
  }
  function tvScreen() {
    return `<section class="panel">
      <h1>Big screen</h1>
      <p class="tag">Put this on the TV. Phones still answer in secret.</p>
      ${store.error ? `<div class="toast">${esc(store.error)}</div>` : ''}
      <label class="field"><span>Room code</span>
        <input name="code" maxlength="4" autocapitalize="characters" autocomplete="off" value="${esc(store.draft.code)}" placeholder="BIRD">
      </label>
      <div class="stack" style="margin-top:14px">
        <button class="btn" type="button" data-act="watch">Show the room</button>
        <button class="btn ghost" type="button" data-act="goto" data-screen="home">Back</button>
      </div>
    </section>`;
  }

  function lobby(s) {
    const host = s.you && s.you === s.hostId;
    const tiles = s.code.split('').map((ch) => `<div class="code-tile">${esc(ch)}</div>`).join('');
    const connected = s.players.filter((p) => p.connected).length;
    return `${shell(s)}<main class="main">
      <p class="eyebrow" style="text-align:center">Room code</p>
      <div class="code-row">${tiles}</div>
      <div class="actions lobby-actions">
        <button class="btn small" type="button" data-act="copy" id="copy-invite-btn">${ic('link')} Share / Copy Invite</button>
        <a class="btn small ghost" href="/tv/${esc(s.code)}" target="_blank" rel="noopener">${ic('tv')} Big screen</a>
      </div>
      <section class="card">
        <div class="card-head-row">
          <h2>Players <span class="sub">${connected} / ${s.limits.maxPlayers}</span></h2>
          ${host ? `<button class="btn small btn-bot" type="button" data-act="add-bot" ${s.players.length >= s.limits.maxPlayers ? 'disabled' : ''}>${ic('bot')} + Add Bot</button>` : ''}
        </div>
        <ul class="players">${s.players.map((p) => `<li class="player ${p.connected ? '' : 'off'}" data-player="${esc(p.id)}">
          <span class="dot" style="background:${esc(p.color)}"></span>
          <span>${avImg(p.emoji)} ${esc(p.nickname)}${p.isBot ? ' <span class="bot-tag">BOT</span>' : ''}${p.host ? ' · host' : ''}${p.id === s.you ? ' · you' : ''}</span>
          ${host && !p.host ? `<button class="kick" type="button" data-act="kick" data-id="${esc(p.id)}" aria-label="Remove ${esc(p.nickname)}">${ic('close')}</button>` : ''}
        </li>`).join('') || '<li>Waiting for phones…</li>'}</ul>
        <p class="hint">Playing solo or with 1 friend? Tap <b>+ Add Bot</b> to jump right in! Same nickname on refresh hops back into your seat.</p>
      </section>
      ${s.role === 'tv' ? '' : lookCard(s)}
      ${host ? settingsCard(s) : `<section class="card"><h2>Waiting on the host</h2><p>${esc((s.players.find((p) => p.host) || {}).nickname || 'The host')} picks the categories.</p></section>`}
      ${s.role === 'tv' ? '' : customCard(s)}
      <button class="btn ghost" type="button" data-act="leave" style="margin-top:8px">Leave</button>
    </main>
    ${host ? `<div class="go-bar"><button class="btn" type="button" data-act="start" ${connected >= s.limits.minPlayers ? '' : 'disabled'}>${connected >= s.limits.minPlayers ? 'Start the game' : 'Need 2 players to start'}</button></div>` : ''}
    ${soundbar()}`;
  }

  function settingsCard(s) {
    const cats = (s.catalog || cfg.categories).map((c) => {
      const on = s.settings.categories.includes(c.id);
      return `<button type="button" class="chip ${on ? 'on' : ''}" data-act="cat" data-id="${esc(c.id)}" aria-pressed="${on}"><b>${esc(c.label)}</b><small>${esc(c.blurb)}</small></button>`;
    }).join('');
    const paces = ['chill', 'normal', 'hasty'].map((p) =>
      `<button type="button" class="btn small ${s.settings.pace === p ? 'secondary' : 'ghost'}" data-act="pace" data-pace="${p}">${p}</button>`).join('');
    return `<section class="card">
      <h2>Categories</h2>
      <div class="cats">${cats}</div>
      <div class="stepper" style="margin-top:14px">
        <button class="btn small" type="button" data-act="rounds" data-delta="-1" aria-label="Fewer rounds">−</button>
        <div><span class="sub">Rounds per player</span><b>${s.settings.roundsPerPlayer}</b></div>
        <button class="btn small" type="button" data-act="rounds" data-delta="1" aria-label="More rounds">+</button>
      </div>
      <div class="paces" style="margin-top:12px">${paces}</div>
    </section>`;
  }

function customCard(s, compact) {
  const mine = s.customs.mine.map((c) =>
    `<li>${esc(c.prompt)} <button class="kick" type="button" data-act="drop-custom" data-id="${esc(c.id)}" aria-label="Remove question">${ic('close')}</button></li>`).join('');
  const heading = compact ? '' : '<h2>Write a question</h2>';
  const body = `
      ${heading}
      <p class="hint">It shows up as “question by you.” Up to ${s.limits.maxCustomEach}. You can add them while you wait, too.</p>
      <form id="custom-form">
        <label class="field"><span>Type</span>
          <select name="ctype">
            <option value="either">This or that</option>
            <option value="choice">Multiple choice</option>
            <option value="number">Number guess</option>
            <option value="who">Who in this room</option>
            <option value="text">Short free answer</option>
          </select>
        </label>
        <label class="field" style="margin-top:10px"><span>Prompt. Use {{name}} for the hot seat.</span>
          <textarea name="cprompt" maxlength="${s.limits.maxPrompt || 110}" placeholder="What would {{name}} put on a pancake?"></textarea>
        </label>
        <div data-for="choice either">
          ${[0, 1, 2, 3].map((i) => `<label class="field optline" data-opt="${i}" style="margin-top:8px"><span>Choice ${i + 1}</span><input name="copt" maxlength="32"></label>`).join('')}
        </div>
        <div data-for="number" class="row" style="margin-top:8px">
          <label class="field"><span>Low</span><input name="cmin" type="number" value="0"></label>
          <label class="field"><span>High</span><input name="cmax" type="number" value="10"></label>
          <label class="field"><span>Unit</span><input name="cunit" maxlength="18" placeholder="hours"></label>
        </div>
        <button class="btn secondary" type="submit" style="margin-top:12px">Add question</button>
      </form>
${mine ? `<ul class="players" style="flex-direction:column;align-items:stretch">${mine}</ul>` : `<p class="hint">${s.customs.count} waiting in the deck.</p>`}
  `;
  if (compact) return `<details class="card"><summary>Write a question while you wait</summary>${body}</details>`;
  return `<section class="card">${body}</section>`;
}

  function questionBlock(s) {
    const q = s.round.question;
    const credit = q.byName ? `<p class="credit">question by ${esc(q.byName)}</p>` : '';
    return `<p class="eyebrow">${esc(q.categoryLabel || '')}</p>
      <div class="hot">Hot seat · ${avImg(s.round.hotSeat.emoji)} ${esc(s.round.hotSeat.nickname)}</div>
      <h2 class="prompt">${esc(q.prompt)}</h2>
      ${credit}`;
  }

  function answer(s) {
    if (s.role === 'tv') return tvAnswer(s);
    const q = s.round.question;
    const locked = s.round.yourAnswer != null;
    let controls = '';
    if (locked) {
      controls = `<div class="you-note locked-note">Locked in: <b>${esc(labelMine(s))}</b>
        <button class="btn ghost" type="button" data-act="unlock" style="margin-top:10px">Wait, change it</button></div>`;
    } else if (q.type === 'number') {
      controls = `<div class="num-read" data-num>${esc(String(store.draft.number))} ${esc(q.unit || '')}</div>
        <input class="range" type="range" min="${q.min}" max="${q.max}" step="1" value="${store.draft.number}" data-field="number" aria-label="${esc(q.unit || 'Number')}">
        <button class="btn" type="button" data-act="lock">Lock in</button>`;
    } else if (q.type === 'text') {
      controls = `<label class="field"><span>${s.round.youAreHot ? 'Your secret answer' : 'What will they say?'}</span>
        <input data-field="text" maxlength="${cfg.limits.maxText || 60}" placeholder="${esc(q.placeholder || 'A few words')}" value="${esc(store.draft.text)}"></label>
        <button class="btn" type="button" data-act="lock" style="margin-top:10px">Lock in</button>`;
    } else {
      const grid = q.type === 'who' ? 'who-grid' : 'opts';
      controls = `<div class="${grid}">${optionButtons(q, store.draft.choice)}</div>
        <button class="btn" type="button" data-act="lock" style="margin-top:12px">Lock in</button>`;
    }
    const group = !!s.round.group;
    const canBet = !locked && (group || !s.round.youAreHot);
    const dbl = s.round.yourDouble || store.double;
    const betBtn = canBet ? `<button type="button" class="btn double ${dbl ? 'on' : ''}" data-act="double" aria-pressed="${dbl ? 'true' : 'false'}">${ic('dice')} Double Down${dbl ? ' · ON' : ''}<small>Right: 2× points · Wrong: −${50 * (s.round.multiplier || 1)} (never below 0)</small></button>` : '';
    if (locked && s.round.yourDouble) controls += `<p class="bet-note">${ic('dice')} You doubled down!</p>`;
    controls += betBtn;
    const note = group
      ? 'Everyone answers, even the hot seat. Match the majority to score!'
      : s.round.youAreHot
      ? 'This stays secret until the reveal. You score +50 for every guesser you fool.'
      : `Guess what ${esc(s.round.hotSeat.nickname)} will say.`;
    return `${shell(s)}<main class="main">
      ${scoreStrip(s)}
      ${bannerBlock(s)}
      ${questionBlock(s)}
      <p class="you-note">${note}</p>
      <div class="card">${controls}</div>
      ${waiting(s)}
      ${locked && s.role !== 'tv' ? customCard(s, true) : ''}
      ${s.you === s.hostId ? '<button class="btn ghost" type="button" data-act="next">Skip ahead</button>' : ''}
    </main>${soundbar()}`;
  }

  function optionButtons(q, selected) {
    if (q.type === 'who') {
      return q.options.map((o) => `<button type="button" class="opt ${selected === o.id ? 'on' : ''}" data-act="pick" data-value="${esc(o.id)}">${esc(o.label)}</button>`).join('');
    }
    return q.options.map((label, i) => `<button type="button" class="opt ${Number(selected) === i ? 'on' : ''}" data-act="pick" data-value="${i}">${esc(label)}</button>`).join('');
  }
  function labelMine(s) {
    const q = s.round.question;
    const v = s.round.yourAnswer;
    if (q.type === 'choice' || q.type === 'either') return q.options[v] || '';
    if (q.type === 'who') return (q.options.find((o) => o.id === v) || {}).label || '';
    if (q.type === 'number') return `${v} ${q.unit || ''}`.trim();
    return v;
  }
  function waiting(s) {
    const locked = new Set(s.round.lockedIds);
    return `<ul class="players">${s.players.map((p) =>
      `<li class="player ${locked.has(p.id) ? '' : 'off'}" data-wait="${esc(p.id)}">${avImg(p.emoji)} ${esc(p.nickname)} · <span data-status>${locked.has(p.id) ? 'in' : 'thinking'}</span></li>`).join('')}</ul>`;
  }
  function tvAnswer(s) {
    return `${shell(s)}<main class="main">
      ${scoreStrip(s)}
      ${bannerBlock(s)}
      ${questionBlock(s)}
      <p class="you-note">Phones are answering. Nothing secret shows up here yet.</p>
      ${waiting(s)}
    </main>${soundbar()}`;
  }

  function judge(s) {
    const guesses = (s.round.judge && s.round.judge.guesses) || [];
    const cards = guesses.map((g) => {
      const on = store.draft.judge.has(g.id);
      if (s.round.youAreHot && s.role !== 'tv') {
        return `<button type="button" class="opt ${on ? 'on' : ''}" data-act="mark" data-id="${esc(g.id)}"><span class="who">${esc(g.nickname)} guessed</span><br>${esc(g.label)}</button>`;
      }
      return `<div class="guess-card"><div class="who">${esc(g.nickname)}</div><div class="said">${esc(g.label)}</div></div>`;
    }).join('');
    const help = s.round.youAreHot
      ? 'Tap every guess that counts as right, then confirm. Close enough is fair game.'
      : `${esc(s.round.hotSeat.nickname)} is deciding which guesses count.`;
    return `${shell(s)}<main class="main">
      ${questionBlock(s)}
      <p class="you-note">${help}</p>
      <div class="opts">${cards || '<p>No guesses came in.</p>'}</div>
      ${s.round.youAreHot && s.role !== 'tv' ? '<button class="btn" type="button" data-act="judge" style="margin-top:12px">These count</button>' : ''}
      ${!s.round.youAreHot && s.role !== 'tv' ? customCard(s, true) : ''}
      ${s.you === s.hostId ? '<button class="btn ghost" type="button" data-act="next">Skip ahead</button>' : ''}
    </main>${soundbar()}`;
  }

  function reveal(s) {
    const rev = s.round.reveal;
    if (!rev || rev.skipped) {
      return `${shell(s)}<main class="main">
        ${questionBlock(s)}
        <div class="card skip-note">${esc((rev && rev.message) || 'No points this round.')}</div>
        ${s.you === s.hostId ? '<button class="btn" type="button" data-act="next">Next</button>' : ''}
      </main>${soundbar()}`;
    }
    const cards = rev.guesses.map((g, i) => `<article class="guess-card ${g.correct ? 'correct' : 'miss'}" style="--i:${i}">
      <div class="who">${avImg(g.emoji)} ${esc(g.nickname)}</div>
      <div class="said">${esc(g.label)}</div>
      <div class="pts">${g.gain > 0 ? `+${g.gain}` : g.gain < 0 ? `−${-g.gain}` : g.correct ? '+0' : 'miss'}${g.speed ? ` · ${ic('bolt')} fast +${g.speed}` : ''}${g.bonus ? ` · ${ic('fire')} streak +${g.bonus}` : ''}${g.doubled ? ` · ${ic('dice')} 2×` : ''}${g.streak >= 2 && g.correct ? ` · x${g.streak}` : ''}</div>
      ${voteRow(s, g)}
    </article>`).join('');
    const hotLine = rev.hot ? `<div class="hot-score">${ic('masks')} ${esc(rev.hot.nickname)} (hot seat) fooled ${rev.hot.fooled} · +${rev.hot.gain}</div>` : '';
    return `${shell(s)}<main class="main">
      <div class="stage play" id="stage">
        ${bannerBlock(s)}
        ${questionBlock(s)}
        ${cards}
        <div class="truth"><span>${rev.group ? 'The majority picked' : `${esc(s.round.hotSeat.nickname)} said`}</span><strong>${esc(rev.truthLabel)}</strong></div>
        ${hotLine}
        ${voteHint(s)}
      </div>
      ${s.role !== 'tv' ? customCard(s, true) : ''}
      ${s.you === s.hostId ? '<button class="btn" type="button" data-act="next">Next round</button>' : ''}
    </main>${soundbar()}`;
  }

  function finalScreen(s) {
    const places = s.final.podium;
    const byRank = (rank) => places.filter((p) => p.rank === rank);
    const block = (rank, cls) => byRank(rank).map((p) => `<div class="place ${cls}"><div>${avImg(p.emoji, 'av-pod')}</div><div>${esc(p.nickname)}</div><div class="score">${p.score}</div><div>#${rank}</div></div>`).join('');
    const awards = s.final.awards.map((a) => {
      const who = a.guessers.length ? a.guessers.map((g) => esc(g.nickname)).join(' & ') : 'Nobody landed one yet';
      return `<div class="award"><div><b>${esc(a.subjectName)}</b><div class="sub">Knows you best</div></div><div>${who}${a.correct ? ` · ${a.correct} right` : ''}</div></div>`;
    }).join('');
    return `${shell(s)}<main class="main">
      <p class="eyebrow">That is the game</p>
      <h2 class="prompt">The podium</h2>
      <div class="podium">${block(2, 'second')}${block(1, 'first')}${block(3, 'third')}</div>
      ${specialAwards(s)}
      <section class="card"><h2>${ic('heart')} Knows You Best</h2>${awards}</section>
      <div class="final-actions">
        <button class="btn secondary" type="button" data-act="share-png">${ic('camera')} Save Scorecard PNG</button>
        ${s.you === s.hostId ? `<button class="btn primary-cta-sm" type="button" data-act="again">${ic('refresh')} Play Again</button>` : '<p class="hint">The host can start a 1-click rematch.</p>'}
        <button class="btn ghost" type="button" data-act="leave">Leave</button>
      </div>
    </main>${soundbar()}`;
  }

  function renderRoom(s) {
    document.body.classList.toggle('tv', s.role === 'tv');
    setTimeout(() => paintOverlays(s), 0);
    return roomScreen(s) ;
  }
  function roomScreen(s) {
    if (s.phase === 'lobby') return lobby(s);
    if (s.phase === 'answer') return answer(s);
    if (s.phase === 'judge') return judge(s);
    if (s.phase === 'reveal') return reveal(s);
    if (s.phase === 'final') return finalScreen(s);
    return `${shell(s)}<main class="main"><p>One moment…</p></main>`;
  }

  function renderLocal() {
    document.body.classList.remove('tv');
    if (store.screen === 'create') return createScreen();
    if (store.screen === 'join') return joinScreen();
    if (store.screen === 'tv') return tvScreen();
    return home();
  }

  let revealTimer = null;
  let revealGen = 0;
  function render() {
    const s = store.state;
    if (!s) {
      store.paintKey = '';
      app.innerHTML = renderLocal();
      bindCustomForm();
      paintOverlays(null);
      return;
    }
    syncDraft(s);
    const key = paintKey(s);
    if (key === store.paintKey) {
      patch(s);
      return;
    }
    store.paintKey = key;
    app.innerHTML = renderRoom(s);
    window.scrollTo(0, 0);
    bindCustomForm();
    tick();
    if (s.phase === 'reveal' && s.round && s.round.reveal && !s.round.reveal.skipped) cueReveal(s);
    if (s.phase === 'final') burst(90);
  }

  function patch(s) {
    if (!s.round) return;
    const locked = new Set(s.round.lockedIds || []);
    document.querySelectorAll('[data-wait]').forEach((el) => {
      const id = el.dataset.wait;
      const status = el.querySelector('[data-status]');
      const inNow = locked.has(id);
      el.classList.toggle('off', !inNow);
      if (status) status.textContent = inNow ? 'in' : 'thinking';
    });
    document.querySelectorAll('[data-score]').forEach((el) => {
      const row = el.closest('[data-player]');
      const p = row && s.players.find((x) => x.id === row.dataset.player);
      if (p) el.textContent = p.score;
    });
  }

  function cueReveal(s) {
    if (revealTimer) clearTimeout(revealTimer);
    const gen = ++revealGen;
    const n = s.round.reveal.guesses.length;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const truthAt = reduce ? 0 : 600 + n * 480;
    const stage = document.getElementById('stage');
    if (reduce && stage) {
      stage.classList.add('show-truth', 'show-scores');
      return;
    }
    if (window.Sfx && !Sfx.muted) Sfx.drumroll();
    revealTimer = setTimeout(() => {
      if (gen !== revealGen) return;
      stage && stage.classList.add('show-truth');
      if (window.Sfx && !Sfx.muted) Sfx.tada();
      setTimeout(() => {
        if (gen !== revealGen) return;
        stage && stage.classList.add('show-scores');
        const mine = s.round.reveal.guesses.find((g) => g.id === s.you);
        if (mine && mine.correct) burst(36);
      }, 650);
    }, truthAt);
  }

  function burst(count) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'confetti';
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);
    const colors = ['#e23d1b', '#ffc857', '#0f8f86', '#4c3fd0', '#fffdf8', '#ff8fab'];
    const bits = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: -20 - Math.random() * h * 0.5,
      r: 4 + Math.random() * 7,
      v: 2.2 + Math.random() * 3.4,
      spin: (Math.random() - 0.5) * 0.2,
      a: Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));
    let frame = 0;
    function step() {
      ctx.clearRect(0, 0, w, h);
      for (const b of bits) {
        b.y += b.v;
        b.a += b.spin;
        b.x += Math.sin(b.a) * 1.1;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.a);
        ctx.fillStyle = b.color;
        ctx.fillRect(-b.r / 2, -b.r / 2, b.r, b.r * 0.55);
        ctx.restore();
      }
      frame += 1;
      if (frame < 180) requestAnimationFrame(step);
      else canvas.remove();
    }
    step();
  }

  function tick() {
    const s = store.state;
    const label = document.querySelector('[data-timer]');
    const bar = document.querySelector('[data-timer-bar]');
    if (!s || !label || !s.deadline) return;
    const left = Math.max(0, s.deadline - (Date.now() + store.skew));
    label.textContent = String(Math.ceil(left / 1000));
    if (bar && s.duration) bar.style.transform = `scaleX(${Math.max(0, Math.min(1, left / s.duration))})`;
  }
  setInterval(tick, 200);

  function readFields() {
    const nick = document.querySelector('input[name="nickname"]');
    const code = document.querySelector('input[name="code"]');
    if (nick) store.draft.nickname = nick.value;
    if (code) store.draft.code = code.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  }

  function bindCustomForm() {
    const form = document.getElementById('custom-form');
    if (!form) return;
    const sync = () => {
      const type = form.querySelector('[name="ctype"]').value;
      form.querySelectorAll('[data-for]').forEach((el) => {
        el.hidden = !el.dataset.for.split(' ').includes(type);
      });
      form.querySelectorAll('[data-opt]').forEach((el) => {
        const i = Number(el.dataset.opt);
        el.hidden = type === 'either' ? i > 1 : type !== 'choice';
      });
    };
    form.querySelector('[name="ctype"]').addEventListener('change', sync);
    sync();
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const type = form.querySelector('[name="ctype"]').value;
      const spec = {
        type,
        prompt: form.querySelector('[name="cprompt"]').value,
        options: [...form.querySelectorAll('[name="copt"]')].map((el) => el.value),
        min: Number(form.querySelector('[name="cmin"]').value),
        max: Number(form.querySelector('[name="cmax"]').value),
        unit: form.querySelector('[name="cunit"]').value,
      };
      if (type === 'either') spec.options = spec.options.slice(0, 2);
      socket.emit('custom', spec, (res) => {
        if (res && res.error) toast(res.error);
        else toast('');
      });
    });
  }

  function currentValue() {
    const q = store.state.round.question;
    if (q.type === 'text') {
      const field = document.querySelector('[data-field="text"]');
      return field ? field.value : store.draft.text;
    }
    if (q.type === 'number') return Number(store.draft.number);
    return store.draft.choice;
  }

  app.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'howto') { store.howto = true; paintOverlays(store.state); return; }
    if (act === 'goto') {
      readFields();
      store.screen = btn.dataset.screen;
      store.error = '';
      store.state = null;
      render();
      return;
    }
    if (act === 'create') return createRoom();
    if (act === 'join' || act === 'rejoin') return joinRoom(act === 'rejoin');
    if (act === 'watch') return watchRoom();
    if (act === 'install' && store.installEvent) {
      store.installEvent.prompt();
      store.installEvent = null;
      return;
    }
    if (act === 'copy') return copyInvite();
    if (act === 'leave') {
      socket.emit('leave');
      clearSession();
      store.state = null;
      store.watching = null;
      store.screen = 'home';
      history.pushState({}, '', '/');
      render();
      return;
    }
    if (!store.state) return;
    if (act === 'cat') return toggleCat(btn.dataset.id);
    if (act === 'rounds') return changeRounds(Number(btn.dataset.delta));
    if (act === 'pace') return socket.emit('settings', { pace: btn.dataset.pace });
    if (act === 'add-bot') return socket.emit('add-bot', {}, (res) => { if (res && res.error) toast(res.error); else if (window.Sfx && !Sfx.muted) Sfx.lock(); });
    if (act === 'share-png') return downloadScorecard(store.state);
    if (act === 'kick') return socket.emit('kick', btn.dataset.id);
    if (act === 'drop-custom') return socket.emit('custom:remove', btn.dataset.id);
    if (act === 'start') return socket.emit('start', {}, (res) => { if (res && res.error) toast(res.error); });
    if (act === 'pick') {
      const q = store.state.round.question;
      store.draft.choice = q.type === 'who' ? btn.dataset.value : Number(btn.dataset.value);
      document.querySelectorAll('.opt').forEach((el) => el.classList.toggle('on', el === btn));
      return;
    }
    if (act === 'howto-close') { if (btn.classList.contains('modal-back') && event.target !== btn) return; store.howto = false; paintOverlays(store.state); return; }
    if (act === 'chat') {
      store.chatOpen = !store.chatOpen;
      if (store.state) store.chatSeen = (store.state.chat || []).length;
      paintOverlays(store.state);
      const b = document.querySelector('[data-act="chat"] .badge'); if (b && store.chatOpen) b.remove();
      return;
    }
    if (act === 'avatar') return socket.emit('look', { emoji: btn.dataset.emoji });
    if (act === 'color') return socket.emit('look', { color: btn.dataset.color });
    if (act === 'double') {
      const on = !btn.classList.contains('on');
      store.double = on;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.innerHTML = ic('dice') + (on ? ' Double Down · ON' : ' Double Down');
      return;
    }
    if (act === 'vote') {
      const rev = store.state.round && store.state.round.reveal;
      const id = rev && rev.yourVote === btn.dataset.id ? null : btn.dataset.id;
      socket.emit('vote', id);
      if (window.Sfx) Sfx.vote();
      return;
    }
    if (act === 'music' && window.Sfx) {
      const on = Sfx.toggleMusic();
      btn.innerHTML = on ? ic('music') : ic('music2');
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      return;
    }
    if (act === 'lock') return lockIn();
    if (act === 'unlock') return socket.emit('unlock', {}, (res) => { if (res && res.error) toast(res.error); });
    if (act === 'mark') {
      const id = btn.dataset.id;
      if (store.draft.judge.has(id)) store.draft.judge.delete(id);
      else store.draft.judge.add(id);
      btn.classList.toggle('on');
      return;
    }
    if (act === 'judge') {
      return socket.emit('judge', { ids: [...store.draft.judge] }, (res) => { if (res && res.error) toast(res.error); });
    }
    if (act === 'next') return socket.emit('next');
    if (act === 'again') return socket.emit('lobby');
    if (act === 'react') {
      socket.emit('react', btn.dataset.id);
      if (window.Sfx) Sfx.unlock();
      return;
    }
    if (act === 'mute' && window.Sfx) {
      const on = Sfx.toggle();
      btn.innerHTML = on ? ic('sound') : ic('muted');
      btn.setAttribute('aria-pressed', on ? 'false' : 'true');
      btn.setAttribute('aria-label', on ? 'Mute sounds' : 'Unmute sounds');
    }
  });

  document.addEventListener('click', (event) => {
    const host = document.getElementById('overlays');
    if (!host || !host.contains(event.target)) return;
    const btn = event.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'howto-close') { if (btn.classList.contains('modal-back') && event.target !== btn) return; store.howto = false; paintOverlays(store.state); }
    if (act === 'chat') { store.chatOpen = false; paintOverlays(store.state); }
    if (act === 'react') { socket.emit('react', btn.dataset.id); if (window.Sfx) Sfx.unlock(); }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && store.howto) { store.howto = false; paintOverlays(store.state); }
  });

  app.addEventListener('input', (event) => {
    const field = event.target.dataset.field;
    if (field === 'text') store.draft.text = event.target.value;
    if (field === 'number') {
      store.draft.number = Number(event.target.value);
      const read = document.querySelector('[data-num]');
      const unit = store.state && store.state.round ? store.state.round.question.unit : '';
      if (read) read.textContent = `${store.draft.number} ${unit || ''}`.trim();
    }
    if (event.target.name === 'nickname' || event.target.name === 'code') readFields();
  });

  function lockIn() {
    const value = currentValue();
    socket.emit('answer', { value, double: !!store.double }, (res) => {
      if (res && res.error) toast(res.error);
      else if (window.Sfx && !Sfx.muted) Sfx.lock();
    });
  }
  function toggleCat(id) {
    const s = store.state;
    const has = s.settings.categories.includes(id);
    let categories = has ? s.settings.categories.filter((c) => c !== id) : s.settings.categories.concat(id);
    if (!categories.length) return toast('Keep at least one category.');
    toast('');
    socket.emit('settings', { categories });
  }
  function changeRounds(delta) {
    const s = store.state;
    const next = s.settings.roundsPerPlayer + delta;
    if (next < s.limits.roundsMin || next > s.limits.roundsMax) return;
    socket.emit('settings', { roundsPerPlayer: next });
  }
  async function copyInvite() {
    const code = store.state.code;
    const link = `${location.origin}/r/${code}`;
    if (navigator.share && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
      try {
        await navigator.share({
          title: `Join my ${cfg.name} room (${code})`,
          text: `Guess what we'd say in ${cfg.name}! Room code: ${code}`,
          url: link,
        });
        return;
      } catch { /* fall through to clipboard */ }
    }
    try {
      await navigator.clipboard.writeText(link);
      const btn = document.getElementById('copy-invite-btn');
      if (btn) {
        const prev = btn.textContent;
        btn.innerHTML = ic('check') + ' Link Copied!';
        setTimeout(() => { if (btn) btn.textContent = prev; }, 1800);
      }
      toast('Invite link copied — drop it in the group chat!');
    } catch {
      toast(link);
    }
  }

  function createRoom() {
    readFields();
    const nickname = store.draft.nickname.trim();
    if (!nickname) return fail('Pick a nickname first.');
    socket.emit('create', { nickname, playerId: playerId() }, (res) => {
      if (!res || res.error) return fail(res && res.error);
      saveSession({ playerId: res.you, nickname, code: res.code });
      history.pushState({}, '', `/r/${res.code}`);
      store.error = '';
    });
  }
  function joinRoom(fromSaved) {
    readFields();
    const saved = loadSession() || {};
    const code = (fromSaved ? saved.code : store.draft.code).toUpperCase();
    const nickname = (fromSaved ? saved.nickname : store.draft.nickname).trim();
    if (!nickname) return fail('Pick a nickname first.');
    if (!/^[A-Z]{4}$/.test(code)) return fail('Enter the 4-letter code.');
    socket.emit('join', { code, nickname, playerId: saved.playerId || playerId() }, (res) => {
      if (!res || res.error) return fail(res && res.error);
      saveSession({ playerId: res.you, nickname, code: res.code });
      history.pushState({}, '', `/r/${res.code}`);
      store.error = '';
      store.watching = null;
    });
  }
  function watchRoom(codeFromPath) {
    readFields();
    const code = (codeFromPath || store.draft.code || '').toUpperCase();
    if (!/^[A-Z]{4}$/.test(code)) return fail('Enter the 4-letter code.');
    store.watching = code;
    socket.emit('watch', { code }, (res) => {
      if (!res || res.error) return fail(res && res.error);
      history.pushState({}, '', `/tv/${code}`);
      store.error = '';
    });
  }
  function fail(message) {
    store.error = message || 'Try that again.';
    if (!store.state) render();
    else toast(store.error);
  }

  let booted = false;
  function boot() {
    if (store.yield) return;
    const parts = location.pathname.split('/').filter(Boolean);
    if (parts[0] === 'tv') {
      store.screen = 'tv';
      if (parts[1]) watchRoom(parts[1].toUpperCase());
      else render();
      return;
    }
    if (parts[0] === 'r' && parts[1]) {
      const code = parts[1].toUpperCase();
      store.draft.code = code;
      const saved = loadSession();
      if (saved && saved.nickname && (!saved.code || saved.code === code)) {
        store.draft.nickname = saved.nickname;
        app.innerHTML = `<section class="panel"><h1>${esc(cfg.name)}</h1><p class="tag">Joining ${esc(code)}…</p></section>`;
        joinRoom(false);
        return;
      }
      store.screen = 'join';
      render();
      return;
    }
    store.screen = 'home';
    render();
  }

  socket.on('connect', () => {
    if (!booted) {
      booted = true;
      boot();
      return;
    }
    if (store.yield) return;
    if (store.watching) {
      socket.emit('watch', { code: store.watching });
      return;
    }
    const saved = loadSession();
    if (saved && saved.code && saved.nickname) socket.emit('join', saved);
  });
  socket.on('state', (s) => {
    const prev = store.state && store.state.phase;
    store.state = s;
    store.skew = (s.serverNow || Date.now()) - Date.now();
    if (s.you) {
      const nick = (s.players.find((p) => p.id === s.you) || {}).nickname;
      saveSession({ playerId: s.you, nickname: nick || (loadSession() || {}).nickname, code: s.code });
    }
    render();
    if (window.Sfx) Sfx.startMusic();
    if (store.chatOpen) paintOverlays(s);
    if (prev && prev !== s.phase && s.phase === 'final') { launchConfetti(); if (window.Sfx && !Sfx.muted) Sfx.winner(); }
    if (prev && prev !== s.phase && s.phase === 'answer' && window.Sfx && !Sfx.muted) Sfx.roundChime();
  });
  socket.on('react', (payload) => {
    if (window.Sfx) Sfx.playReaction(payload.id);
    const el = document.createElement('div');
    el.className = 'floater';
    el.innerHTML = rx(payload.id);
    el.style.left = `${12 + Math.random() * 70}%`;
    document.getElementById('floats').appendChild(el);
    setTimeout(() => el.remove(), 1500);
  });
  socket.on('kicked', (payload) => {
    store.yield = true;
    store.state = null;
    store.watching = null;
    clearSession();
    store.screen = 'home';
    store.error = (payload && payload.reason) || 'You left the room.';
    history.pushState({}, '', '/');
    render();
  });
  socket.on('disconnect', () => {
    if (store.state) toast('Reconnecting…');
  });

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    store.installEvent = event;
    if (!store.state && store.screen === 'home') render();
  });
  window.addEventListener('popstate', () => {
    store.state = null;
    store.paintKey = '';
    boot();
  });


  // ---------- Party-show additions ----------
  function chatUnread(s) {
    const n = (s.chat || []).length;
    return store.chatOpen ? 0 : Math.max(0, n - store.chatSeen);
  }

  function bannerBlock(s) {
    const r = s.round;
    if (!r) return '';
    const out = [];
    if (r.twist === 'double') out.push(`<div class="banner twist">${ic('sparkle')} TWIST · DOUBLE POINTS</div>`);
    if (r.twist === 'majority') out.push(`<div class="banner twist">${ic('sparkle')} TWIST · MAJORITY RULES<div class="banner-sub">Everyone answers. Match the majority to score!</div></div>`);
    if (r.twist === 'challenge') out.push(`<div class="banner twist">${ic('sparkle')} TWIST · FAMILY CHALLENGE<div class="banner-sub">Everyone votes for someone in the room. Go with the crowd!</div></div>`);
    if (r.finalLap) out.push(`<div class="banner final">${ic('flagcheck')} FINAL LAP · 2× POINTS</div>`);
    return out.length ? `<div class="banners">${out.join('')}</div>` : '';
  }

  function lookCard(s) {
    const me = s.players.find((p) => p.id === s.you);
    if (!me || !s.looks) return '';
    const avatars = s.looks.avatars.map((e) => `<button type="button" class="pick-emoji ${me.emoji === e ? 'on' : ''}" data-act="avatar" data-emoji="${esc(e)}" aria-label="${esc(AVN(e))}" title="${esc(AVN(e))}" aria-pressed="${me.emoji === e}">${AV.img(e)}</button>`).join('');
    const colors = s.looks.colors.map((c) => `<button type="button" class="pick-color ${me.color === c ? 'on' : ''}" data-act="color" data-color="${esc(c)}" style="background:${esc(c)}" aria-label="Color ${esc(c)}" aria-pressed="${me.color === c}"></button>`).join('');
    return `<section class="card look"><h2>Your character <span class="look-preview" style="background:${esc(me.color)}">${AV.img(me.emoji)}</span></h2>
      <div class="pick-row">${avatars}</div><div class="pick-row colors">${colors}</div></section>`;
  }

  function voteRow(s, g) {
    const rev = s.round.reveal;
    if (g.value == null) return '';
    const mine = g.id === s.you;
    const voted = rev.yourVote === g.id;
    const count = g.votes ? `<span class="vote-count">${ic('laugh')} ${g.votes}</span>` : '';
    if (s.role === 'tv' || mine) return `<div class="vote-row">${mine && s.role !== 'tv' ? '<span class="vote-self">your guess</span>' : ''}${count}</div>`;
    return `<div class="vote-row"><button type="button" class="vote ${voted ? 'on' : ''}" data-act="vote" data-id="${esc(g.id)}" aria-pressed="${voted}">${ic('thumbup')} ${voted ? 'Funniest!' : 'Funniest'}</button>${count}</div>`;
  }

  function voteHint(s) {
    if (s.role === 'tv') return `<p class="vote-hint">${ic('laugh')} Vote for the funniest guess on your phone! Each thumbs-up is worth points.</p>`;
    return `<p class="vote-hint">${ic('laugh')} Tap ${ic('thumbup')} on the funniest guess (not your own). Each thumbs-up earns points!</p>`;
  }

  function specialAwards(s) {
    const list = (s.final && s.final.special) || [];
    if (!list.length) return '';
    const cards = list.map((a) => {
      const who = a.winners.length ? a.winners.map((w) => `${avImg(w.emoji)} ${esc(w.nickname)}`).join(' & ') : 'Nobody yet';
      return `<div class="award special ${a.winners.length ? '' : 'none'}"><div class="award-emoji">${ic(AWARD_ICON[a.key] || 'trophy')}</div><div><b>${esc(a.title)}</b><div>${who}</div>${a.count ? `<div class="sub">${a.count} ${esc(a.note)}</div>` : ''}</div></div>`;
    }).join('');
    return `<section class="card"><h2>${ic('trophy')} Awards</h2><div class="award-grid">${cards}</div></section>`;
  }

  const HOWTO = [
    [ic('target'), 'The goal', 'Each round one player is in the <b>hot seat</b>. They answer in secret, and everyone else guesses what they said. Guess right to score.'],
    [ic('cards2'), 'Question types', 'Multiple choice, this-or-that and "who in this room" need an exact match. On number questions the closest guess wins (ties share). On free-text, the hot seat decides which guesses count.'],
    [ic('bolt'), 'Speed Bonus', 'Lock in a right guess in the first 40% of the timer for an extra <b>+25 Speed Bonus</b> (doubled on 2× rounds!).'],
    [ic('fire'), 'Streaks', 'Correct guesses in a row add a streak bonus: +50, then +100, up to +200. A miss resets it.'],
    [ic('dice'), 'Double Down', 'Guessers can tap <b>Double Down</b> before locking in. Right = double points. Wrong = lose half the base points (never below 0).'],
    [ic('masks'), 'Hot seat points', 'The hot seat earns <b>+50 for every guesser they fool</b>, up to +200 a round.'],
    [ic('laugh'), 'Funniest vote', 'After the reveal, give one ' + ic('thumbup') + ' to the funniest guess (not your own). Each thumbs-up earns that player points and counts toward the Funniest award.'],
    [ic('sparkle'), 'Twist rounds', '<b>Double Points</b>: everything is worth 2×. <b>Majority Rules</b>: everyone answers, even the hot seat, and matching the majority scores. <b>Family Challenge</b>: everyone votes for someone in the room, and the majority wins.'],
    [ic('flagcheck'), 'Final Lap', 'The last lap, where everyone takes the hot seat one more time, is worth <b>2× points</b>. With one lap, only the very last round is doubled.'],
    [ic('bot'), 'Bots &amp; Solo Play', 'Only 1 or 2 people around? Tap <b>+ Add Bot</b> in the lobby so you can start immediately with realistic bot answers and votes.'],
    [ic('trophy'), 'Awards &amp; Scorecard', 'The podium hands out Knows You Best, Funniest, Mind Reader, Quick Draw, On Fire, Best Poker Face, Boldest Bettor and Most Fooled — plus a 1-tap PNG scorecard to drop in your group chat.'],
    [ic('chat'), 'Chat & reactions', 'Chat with the room anytime. Links, emails and phone numbers are hidden, but no words are blocked. Use the emoji bar to react.'],
    [ic('timer'), 'Pace', 'You have 30 seconds to answer (a bit more on chill, less on hasty). The round moves on as soon as everyone locks in.'],
  ];

  function howtoHtml() {
    if (!store.howto) return '';
    return `<div class="modal-back" data-act="howto-close"><div class="modal" role="dialog" aria-modal="true" aria-label="How to play"><div class="modal-head"><h2>How to play</h2><button type="button" class="icon-btn" data-act="howto-close" aria-label="Close">${ic('close')}</button></div><div class="modal-body">${HOWTO.map(([e, t, b]) => `<div class="rule"><div class="rule-emoji">${e}</div><div><b>${t}</b><p>${b}</p></div></div>`).join('')}</div></div></div>`;
  }

  function chatHtml(s) {
    if (!store.chatOpen || !s || s.role === 'tv') return '';
    const msgs = (s.chat || []).map((m) => `<div class="msg ${m.id === s.you ? 'mine' : ''}"><span class="msg-who" style="color:${esc(m.color)}">${avImg(m.emoji)} ${esc(m.nickname)}</span><span class="msg-text">${esc(m.text)}</span></div>`).join('') || '<p class="hint">No messages yet. Say hi!</p>';
    const reacts = (window.REACTIONS || []).slice(0, 11).map((r) => `<button type="button" class="react small" data-act="react" data-id="${esc(r.id)}" aria-label="${esc(r.label)}">${rx(r.id)}</button>`).join('');
    return `<aside class="chat" aria-label="Room chat"><div class="chat-head"><b>${ic('chat')} Room chat</b><button type="button" class="icon-btn" data-act="chat" aria-label="Close chat">${ic('close')}</button></div><div class="chat-list" id="chat-list">${msgs}</div><div class="chat-reacts">${reacts}</div><form class="chat-form" id="chat-form"><input id="chat-input" maxlength="140" autocomplete="off" placeholder="Say something…" value="${esc(store.chatDraft || '')}"><button class="btn small" type="submit">Send</button></form></aside>`;
  }

  function paintOverlays(s) {
    let host = document.getElementById('overlays');
    if (!host) {
      host = document.createElement('div');
      host.id = 'overlays';
      document.body.appendChild(host);
    }
    const input = document.getElementById('chat-input');
    const typing = !!input && document.activeElement === input;
    if (input) store.chatDraft = input.value;
    const wantChat = chatHtml(s);
    const existing = host.querySelector('.chat');
    if (!wantChat) { if (existing) existing.remove(); }
    else if (!existing) host.insertAdjacentHTML('beforeend', wantChat);
    else {
      const list = existing.querySelector('#chat-list');
      const tmp = document.createElement('div');
      tmp.innerHTML = wantChat;
      list.innerHTML = tmp.querySelector('#chat-list').innerHTML;
    }
    const modal = host.querySelector('.modal-back');
    if (store.howto && !modal) host.insertAdjacentHTML('beforeend', howtoHtml());
    if (!store.howto && modal) modal.remove();
    bindChatForm();
    const list = host.querySelector('#chat-list');
    if (list) list.scrollTop = list.scrollHeight;
    if (typing) { const i = document.getElementById('chat-input'); if (i) i.focus(); }
    if (store.chatOpen && s) store.chatSeen = (s.chat || []).length;
  }

  function bindChatForm() {
    const form = document.getElementById('chat-form');
    if (!form || form.dataset.bound) return;
    form.dataset.bound = '1';
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const input = document.getElementById('chat-input');
      const text = input.value.trim();
      if (!text) return;
      socket.emit('chat', text);
      input.value = '';
      store.chatDraft = '';
    });
  }


  function launchConfetti() {
    const host = document.getElementById('confetti');
    if (!host) return;
    host.innerHTML = '';
    const colors = ['#ff7a3c', '#1b7a6e', '#f4b942', '#e23d1b', '#6c5ce7', '#d4537e'];
    for (let i = 0; i < 36; i++) {
      const p = document.createElement('span');
      p.className = 'confetti-piece';
      p.style.left = `${Math.random() * 100}%`;
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = `${(Math.random() * 0.6).toFixed(2)}s`;
      p.style.animationDuration = `${(1.8 + Math.random() * 1.4).toFixed(2)}s`;
      host.appendChild(p);
    }
    setTimeout(() => { if (host) host.innerHTML = ''; }, 3600);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function downloadScorecard(s) {
    if (!s || !s.final) return;
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return toast('Could not create scorecard image.');

    // Warm party-show background
    const bg = ctx.createRadialGradient(W * 0.5, 220, 80, W * 0.5, H * 0.5, 920);
    bg.addColorStop(0, '#fffaf0');
    bg.addColorStop(0.65, '#fff0dc');
    bg.addColorStop(1, '#ffd9b3');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Outer frame
    ctx.strokeStyle = '#ff7a3c';
    ctx.lineWidth = 22;
    ctx.strokeRect(11, 11, W - 22, H - 22);

    // Header pill
    roundRect(ctx, W / 2 - 210, 56, 420, 50, 25);
    ctx.fillStyle = '#1b7a6e';
    ctx.fill();
    ctx.fillStyle = '#fff8ec';
    ctx.font = '800 22px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ROCH GAMES · PARTY SCORECARD', W / 2, 89);

    // Game title
    ctx.fillStyle = '#261c15';
    ctx.font = '900 72px system-ui, -apple-system, sans-serif';
    ctx.fillText(cfg.name.toUpperCase(), W / 2, 180);
    ctx.fillStyle = '#6c5647';
    ctx.font = '600 28px system-ui, -apple-system, sans-serif';
    ctx.fillText('How Well Do You Know Your Friends?', W / 2, 222);

    // Podium Top 3
    const podiumList = (s.final.podium || []).slice(0, 3);
    const p1 = podiumList[0];
    const p2 = podiumList[1];
    const p3 = podiumList[2];
    const drawStand = (p, x, y, w, h, color, medal) => {
      if (!p) return;
      roundRect(ctx, x, y, w, h, 24);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#261c15';
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = '64px system-ui, Apple Color Emoji, Segoe UI Emoji, sans-serif';
      AV.draw(ctx, p.emoji, x + w / 2, y + 52, 36);
      ctx.fillStyle = '#261c15';
      ctx.font = '800 32px system-ui, -apple-system, sans-serif';
      ctx.fillText(String(p.nickname || '').slice(0, 14), x + w / 2, y + 124);
      ctx.fillStyle = '#e23d1b';
      ctx.font = '900 44px system-ui, -apple-system, sans-serif';
      ctx.fillText(`${p.score} pts`, x + w / 2, y + 178);
      ctx.fillStyle = '#5a4638';
      ctx.font = '800 24px system-ui, -apple-system, sans-serif';
      ctx.fillText(medal, x + w / 2, y + h - 24);
    };
    drawStand(p2, 74, 310, 290, 250, '#e8f4f2', '#2');
    drawStand(p1, 386, 260, 308, 300, '#ffe399', '#1 CHAMPION');
    drawStand(p3, 716, 330, 290, 230, '#ffe8d6', '#3');

    // Superlative Awards (up to 6 earned)
    const earned = ((s.final.special || []).filter((a) => a.winners && a.winners.length)).slice(0, 6);
    let cursorY = 606;
    if (earned.length) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#261c15';
      ctx.font = '900 32px system-ui, -apple-system, sans-serif';
      ctx.fillText('Superlative Awards', 74, cursorY);
      cursorY += 24;
      earned.forEach((a, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const bx = 74 + col * 476;
        const by = cursorY + row * 114;
        roundRect(ctx, bx, by, 456, 98, 18);
        ctx.fillStyle = '#fffdf8';
        ctx.fill();
        ctx.strokeStyle = '#ecd8c4';
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.font = '40px system-ui, Apple Color Emoji, Segoe UI Emoji, sans-serif';
        ctx.fillText('*', bx + 20, by + 62);
        ctx.fillStyle = '#261c15';
        ctx.font = '800 24px system-ui, -apple-system, sans-serif';
        ctx.fillText(a.title, bx + 78, by + 40);
        ctx.fillStyle = '#1b7a6e';
        ctx.font = '700 22px system-ui, -apple-system, sans-serif';
        const names = a.winners.map((w) => w.nickname).join(' & ').slice(0, 24);
        ctx.fillText(names, bx + 78, by + 74);
      });
      cursorY += Math.ceil(earned.length / 2) * 114 + 34;
    }

    // Full Leaderboard strip
    const rest = (s.final.podium || []).slice(0, 6);
    if (rest.length) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#261c15';
      ctx.font = '900 30px system-ui, -apple-system, sans-serif';
      ctx.fillText('Final Standings', 74, cursorY);
      cursorY += 20;
      rest.forEach((p, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const bx = 74 + col * 476;
        const by = cursorY + row * 56;
        roundRect(ctx, bx, by, 456, 46, 12);
        ctx.fillStyle = 'rgba(255,253,248,0.85)';
        ctx.fill();
        ctx.fillStyle = '#261c15';
        ctx.font = '700 22px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'left';
        AV.draw(ctx, p.emoji, bx + 16 + ctx.measureText(`#${p.rank} `).width + 14, by + 23, 15);
        ctx.fillStyle = '#261c15';
        ctx.fillText(`#${p.rank}      ${String(p.nickname || '').slice(0, 14)}`, bx + 16, by + 31);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#e23d1b';
        ctx.font = '800 22px system-ui, -apple-system, sans-serif';
        ctx.fillText(`${p.score}`, bx + 440, by + 31);
      });
    }

    // Footer watermark
    roundRect(ctx, 74, H - 114, W - 148, 66, 18);
    ctx.fillStyle = '#261c15';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff8ec';
    ctx.font = '800 28px system-ui, -apple-system, sans-serif';
    ctx.fillText('Know Your Roch · rochgames.com', W / 2, H - 72);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'know-your-roch-scorecard.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('Scorecard PNG saved! Drop it in the group chat.');
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
})();
