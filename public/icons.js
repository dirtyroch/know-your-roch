'use strict';
// Roch Risk inline SVG icons. Every UI symbol is drawn as vector paths (stroke = currentColor), so it
// renders the same on the Tesla browser, phones and desktops without depending on an emoji font.
// Usage: <span data-icon="sound"></span> in HTML, or RochIcons.svg('dice') inside generated markup.
(function () {
  const S = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  const F = 'fill="currentColor"';
  const P = {
    sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" ' + F + '/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" ' + S + '/>',
    muted: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" ' + F + '/><path d="M16 9.5l5 5M21 9.5l-5 5" ' + S + '/>',
    bot: '<rect x="4.5" y="8" width="15" height="11" rx="3" ' + S + '/><path d="M12 4.5V8M2.5 12.5v3M21.5 12.5v3" ' + S + '/><circle cx="12" cy="3.8" r="1.3" ' + F + '/><circle cx="9" cy="13" r="1.4" ' + F + '/><circle cx="15" cy="13" r="1.4" ' + F + '/><path d="M9.5 16.2h5" ' + S + '/>',
    map: '<path d="M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2z" ' + S + '/><path d="M9 4.5v13M15 6.5v13" ' + S + '/>',
    book: '<path d="M12 6.5C10 5 7.5 4.5 4 5v13.5c3.5-.5 6 0 8 1.5 2-1.5 4.5-2 8-1.5V5c-3.5-.5-6 0-8 1.5z" ' + S + '/><path d="M12 6.5V20" ' + S + '/>',
    chat: '<path d="M4 5.5h16v10.5H9.5L5 19.5V16H4z" ' + S + '/><path d="M8 9.5h8M8 12.5h5" ' + S + '/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l2.8-2.8a4 4 0 0 0-5.7-5.7l-1.3 1.3" ' + S + '/><path d="M14 10a4 4 0 0 0-5.7 0l-2.8 2.8a4 4 0 0 0 5.7 5.7l1.3-1.3" ' + S + '/>',
    shield: '<path d="M12 3.5l7 2.5v5.5c0 4.3-2.9 7.6-7 9-4.1-1.4-7-4.7-7-9V6z" ' + S + '/><path d="M12 7v9.5" ' + S + ' opacity=".55"/>',
    bolt: '<path d="M13.5 2.5L5 13.5h6l-.5 8 8.5-11h-6z" ' + F + '/>',
    swords: '<path d="M4 4h3.2L19 15.8V19h-3.2L4 7.2z" ' + S + '/><path d="M20 4h-3.2L5 15.8V19h3.2L20 7.2z" ' + S + '/>',
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" ' + S + '/>',
    menu: '<path d="M4.5 7h15M4.5 12h15M4.5 17h15" ' + S + '/>',
    help: '<circle cx="12" cy="12" r="8.5" ' + S + '/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.8" ' + S + '/><circle cx="12" cy="16.8" r="1.1" ' + F + '/>',
    fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" ' + S + '/>',
    chevron: '<path d="M6.5 9.5l5.5 5.5 5.5-5.5" ' + S + '/>',
    globe: '<circle cx="12" cy="12" r="8.5" ' + S + '/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.2 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.2-3.8-8.5S9.4 5.9 12 3.5z" ' + S + '/>',
    trophy: '<path d="M7.5 4h9v4.5a4.5 4.5 0 0 1-9 0z" ' + S + '/><path d="M7.5 6H4.5v1.5a3 3 0 0 0 3 3M16.5 6h3v1.5a3 3 0 0 1-3 3M12 13v3.5M8.5 20h7M9.5 16.5h5V20h-5z" ' + S + '/>',
    pause: '<rect x="6.5" y="5" width="4" height="14" rx="1" ' + F + '/><rect x="13.5" y="5" width="4" height="14" rx="1" ' + F + '/>',
    refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" ' + S + '/><path d="M19.8 4.5v4.3h-4.3" ' + S + '/>',
    door: '<path d="M13.5 4H6v16h7.5" ' + S + '/><path d="M10.5 12H21M17.5 8.5L21 12l-3.5 3.5" ' + S + '/>',
    cards: '<rect x="4" y="6.5" width="10" height="13.5" rx="1.8" transform="rotate(-10 9 13)" ' + S + '/><rect x="10" y="4.5" width="10" height="13.5" rx="1.8" transform="rotate(8 15 11)" ' + S + '/>',
    dice: '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5" ' + S + '/><circle cx="8.3" cy="8.3" r="1.5" ' + F + '/><circle cx="15.7" cy="8.3" r="1.5" ' + F + '/><circle cx="12" cy="12" r="1.5" ' + F + '/><circle cx="8.3" cy="15.7" r="1.5" ' + F + '/><circle cx="15.7" cy="15.7" r="1.5" ' + F + '/>',
    flag: '<path d="M6 21V4" ' + S + '/><path d="M6 4.5h12l-2.8 4 2.8 4H6z" ' + F + '/>',
    castle: '<path d="M4.5 20.5V8h2.5v2h2.5V8h2v2H14V8h2.5v2H19v10.5z" ' + S + '/><path d="M10 20.5V16a2 2 0 0 1 4 0v4.5" ' + S + '/>',
    infantry: '<path d="M12 3.5l1.8 4.2c3.6.6 5.7 3.2 5.7 6.8v1.5H4.5v-1.5c0-3.6 2.1-6.2 5.7-6.8z" ' + S + '/><path d="M3.5 16h17v2.2c-2.5 1.4-5.3 2-8.5 2s-6-.6-8.5-2z" ' + S + '/><circle cx="12" cy="3.6" r="1.2" ' + F + '/>',
    cavalry: '<path d="M5 20.5c0-4.5 1.2-7.5 3.5-9.3L7 7.5l2.2-3.5 1.6 2.2c3.4-.4 6.2 1.4 7.4 4.3l1.8 1.3-2.2 1.4c-.3 2.6-1.3 4.8-2.8 7.3" ' + S + '/><path d="M9.5 14.5c1.8 1 3.8 1 5.6 0M11 8.5h.01" ' + S + '/>',
    artillery: '<circle cx="8" cy="16.5" r="3.3" ' + S + '/><circle cx="8" cy="16.5" r=".9" ' + F + '/><path d="M6.5 13.5L17.5 5l2 2.6-9.8 8" ' + S + '/><path d="M11 17.5h8" ' + S + '/>',
    star: '<path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17.1 6.6 20l1.1-6.1-4.5-4.3 6.1-.8z" ' + S + '/>',
    skull: '<path d="M12 3.5c-4.4 0-7.5 3-7.5 7 0 2.3 1 4 2.7 5.1V19h9.6v-3.4c1.7-1.1 2.7-2.8 2.7-5.1 0-4-3.1-7-7.5-7z" ' + S + '/><circle cx="9.2" cy="11" r="1.7" ' + F + '/><circle cx="14.8" cy="11" r="1.7" ' + F + '/><path d="M10.5 19v-2M13.5 19v-2" ' + S + '/>',
    check: '<path d="M4.5 12.5l5 5L19.5 6.5" ' + S + '/>',
    bulb: '<path d="M9 17.5h6M10 20.5h4" ' + S + '/><path d="M12 3.5a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2.2h5c.1-1 .5-1.7 1.1-2.2A6 6 0 0 0 12 3.5z" ' + S + '/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" ' + F + '/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" ' + F + '/>',
    users: '<circle cx="9" cy="8.5" r="3.3" ' + S + '/><path d="M3.5 19.5c.4-3.4 2.6-5.3 5.5-5.3s5.1 1.9 5.5 5.3" ' + S + '/><path d="M15.5 5.6a3.2 3.2 0 0 1 0 5.9M17.5 14.6c1.8.7 2.8 2.4 3 4.9" ' + S + '/>',
    log: '<path d="M6 3.5h9l4 4v13H6z" ' + S + '/><path d="M14.5 3.5v4.5H19M9 12h7M9 15.5h7" ' + S + '/>',
    arrow: '<path d="M4.5 12h15M13.5 6l6 6-6 6" ' + S + '/>',
    target: '<circle cx="12" cy="12" r="8.5" ' + S + '/><circle cx="12" cy="12" r="4.5" ' + S + '/><circle cx="12" cy="12" r="1.3" ' + F + '/>',
    medal: '<circle cx="12" cy="14.5" r="5.5" ' + S + '/><path d="M8.5 9.8L6 3.5h4l2 4.6 2-4.6h4l-2.5 6.3" ' + S + '/>',
    music: '<path d="M9 17.5V5.5l10-2v12" ' + S + '/><circle cx="6.7" cy="17.7" r="2.4" ' + F + '/><circle cx="16.7" cy="15.7" r="2.4" ' + F + '/>',
    music2: '<path d="M9 17.5V5.5l10-2v12" ' + S + '/><circle cx="6.7" cy="17.7" r="2.4" ' + F + '/><circle cx="16.7" cy="15.7" r="2.4" ' + F + '/><path d="M12 9.2l4-.8" ' + S + '/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z" ' + S + '/><path d="M10 20.5a2 2 0 0 0 4 0" ' + S + '/>',
    tv: '<rect x="3" y="5" width="18" height="12.5" rx="2" ' + S + '/><path d="M8.5 21h7M12 17.5V21" ' + S + '/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.2" ' + S + '/><path d="M10.5 18.5h3" ' + S + '/>',
    rocket: '<path d="M12 2.8c3.2 2 4.8 5.4 4.8 9.2l-2 3H9.2l-2-3c0-3.8 1.6-7.2 4.8-9.2z" ' + S + '/><circle cx="12" cy="9.5" r="1.8" ' + S + '/><path d="M7.2 12.5L4.5 15.5l3 .5M16.8 12.5l2.7 3-3 .5M10.5 17.5L12 21.5l1.5-4" ' + S + '/>',
    ticket: '<path d="M3.5 7.5h17v3a1.8 1.8 0 0 0 0 3.6v3h-17v-3a1.8 1.8 0 0 0 0-3.6z" ' + S + '/><path d="M14.5 7.5v10" ' + S + ' stroke-dasharray="1.6 1.8"/>',
    fire: '<path d="M12.5 2.8c.4 3 2.2 4.2 3.6 6.1A6.6 6.6 0 0 1 17.5 13a5.5 5.5 0 0 1-11 0c0-2 .8-3.4 2-4.6.2 1.2.8 2 1.7 2.4-.4-3 .6-5.6 2.3-8z" ' + S + '/>',
    think: '<circle cx="12" cy="12" r="8.5" ' + S + '/><circle cx="9" cy="10.5" r="1" ' + F + '/><circle cx="15" cy="10.5" r="1" ' + F + '/><path d="M9 15.5c1-.8 2-.8 3 0s2 .8 3 0" ' + S + '/>',
    party: '<path d="M4 20.5l4.2-11.3 6.6 6.6z" ' + S + '/><path d="M14 4.5c1.5.5 2 1.8 1.5 3M18 8c1.2-.8 2.4-.5 3 .6M16.5 12.5c1.5.2 2.5 1 2.8 2.3" ' + S + '/><circle cx="19.5" cy="4" r="1" ' + F + '/>',
    laugh: '<circle cx="12" cy="12" r="8.5" ' + S + '/><path d="M7.5 9.5c.6-.8 1.6-.8 2.2 0M14.3 9.5c.6-.8 1.6-.8 2.2 0" ' + S + '/><path d="M7.5 13h9a4.5 4.5 0 0 1-9 0z" ' + F + '/>',
    smile: '<circle cx="12" cy="12" r="8.5" ' + S + '/><circle cx="9" cy="10" r="1" ' + F + '/><circle cx="15" cy="10" r="1" ' + F + '/><path d="M8.5 14.2a4.2 4.2 0 0 0 7 0" ' + S + '/>',
    upside: '<circle cx="12" cy="12" r="8.5" ' + S + '/><circle cx="9" cy="13.5" r="1" ' + F + '/><circle cx="15" cy="13.5" r="1" ' + F + '/><path d="M8.5 9.8a4.2 4.2 0 0 1 7 0" ' + S + '/>',
    gasp: '<circle cx="12" cy="12" r="8.5" ' + S + '/><circle cx="9" cy="9.8" r="1.1" ' + F + '/><circle cx="15" cy="9.8" r="1.1" ' + F + '/><ellipse cx="12" cy="15.5" rx="1.8" ry="2.4" ' + S + '/>',
    thumbup: '<path d="M7 10.5l3.5-6.5c1.4 0 2.3 1 2.1 2.4L12 9.5h5.6c1.3 0 2.2 1.2 1.9 2.4l-1.3 6c-.2 1-1.1 1.6-2.1 1.6H7z" ' + S + '/><rect x="3" y="10.5" width="4" height="9" rx="1" ' + S + '/>',
    thumbdown: '<path d="M7 13.5l3.5 6.5c1.4 0 2.3-1 2.1-2.4L12 14.5h5.6c1.3 0 2.2-1.2 1.9-2.4l-1.3-6c-.2-1-1.1-1.6-2.1-1.6H7z" ' + S + '/><rect x="3" y="4.5" width="4" height="9" rx="1" ' + S + '/>',
    clap: '<path d="M8.5 20.5L5 14.8a1.6 1.6 0 0 1 2.7-1.7l1.3 2-2.6-5.3a1.5 1.5 0 0 1 2.7-1.4l2.4 4.4" ' + S + '/><path d="M15.5 20.5l3.5-5.7a1.6 1.6 0 0 0-2.7-1.7l-1.3 2 2.6-5.3a1.5 1.5 0 0 0-2.7-1.4l-2.4 4.4" ' + S + '/><path d="M9 20.5h6M4 6.5L3 4.5M20 6.5l1-2M12 4V2" ' + S + '/>',
    speak: '<circle cx="9" cy="8" r="3.2" ' + S + '/><path d="M3.5 20c.4-3.6 2.6-5.6 5.5-5.6s5.1 2 5.5 5.6" ' + S + '/><path d="M17 7a4 4 0 0 1 0 6M19.5 4.8a7 7 0 0 1 0 10.4" ' + S + '/>',
    peach: '<path d="M12 7c-1.5-1.6-4-1.8-5.6-.2-2.2 2.2-1.8 6.6.4 9.4 1.6 2 3.4 3.3 5.2 3.3s3.6-1.3 5.2-3.3c2.2-2.8 2.6-7.2.4-9.4C16 5.2 13.5 5.4 12 7z" ' + S + '/><path d="M12 7c0-2 .6-3.4 2-4.5M12 4.5c-1.4-1-3-1-4.2-.2" ' + S + '/>',
    heart: '<path d="M12 20.5S3.5 15.4 3.5 9.4A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 8.5 2.1c0 6-8.5 11.1-8.5 11.1z" ' + S + '/>',
    camera: '<path d="M3.5 8h3.8l1.6-2.5h6.2L16.7 8h3.8v11.5h-17z" ' + S + '/><circle cx="12" cy="13.5" r="3.4" ' + S + '/>',
    crown: '<path d="M4 17.5L3 7l5 4 4-6.5 4 6.5 5-4-1 10.5z" ' + S + '/><path d="M5 20.5h14" ' + S + '/>',
    masks: '<path d="M3.5 5.5c2.5.8 5 .8 7.5 0v6c0 3.3-1.6 5.5-3.75 5.5S3.5 14.8 3.5 11.5z" ' + S + '/><path d="M13 8.5c2.5.8 5 .8 7.5 0v6c0 3.3-1.6 5.5-3.75 5.5S13 17.8 13 14.5z" ' + S + '/><path d="M5.5 9.5h1.5M8.5 9.5H10M5.8 13c.9.7 1.8.7 2.7 0M15 12.5h1.5M18 12.5h1.5M15.3 17c.9-.7 1.8-.7 2.7 0" ' + S + '/>',
    crystal: '<circle cx="12" cy="10.5" r="6.5" ' + S + '/><path d="M9 9.5a3 3 0 0 1 2.5-2.3" ' + S + '/><path d="M6 20.5h12l-1.5-3h-9z" ' + S + '/>',
    cards2: '<rect x="6" y="3.5" width="12" height="17" rx="2" ' + S + '/><path d="M12 8l2.5 4-2.5 4-2.5-4z" ' + S + '/>',
    chart: '<path d="M4 20h16" ' + S + '/><rect x="5.5" y="11" width="3.5" height="7" ' + S + '/><rect x="10.5" y="6" width="3.5" height="12" ' + S + '/><rect x="15.5" y="9" width="3.5" height="9" ' + S + '/>',
    timer: '<circle cx="12" cy="13.5" r="7.5" ' + S + '/><path d="M12 9.5v4l2.5 1.5M9.5 3h5M12 3v3" ' + S + '/>',
    flagcheck: '<path d="M5.5 21V3.5" ' + S + '/><path d="M5.5 4.5h13v9h-13z" ' + S + '/><path d="M5.5 4.5h3.25v3h3.25v-3h3.25v3h3.25M5.5 7.5h3.25v3H5.5M8.75 10.5H12v3H8.75M12 7.5h3.25v3H12M15.25 10.5h3.25v3h-3.25" ' + F + '/>',
    pencil: '<path d="M4 20l1-4.2L15.8 5a2 2 0 0 1 2.9 2.9L8 18.7z" ' + S + '/><path d="M13.8 7l3 3" ' + S + '/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2" ' + S + '/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" ' + S + '/><circle cx="12" cy="15.5" r="1.3" ' + F + '/>',
    clipboard: '<rect x="5" y="4.5" width="14" height="16" rx="2" ' + S + '/><rect x="9" y="2.8" width="6" height="3.4" rx="1" ' + S + '/><path d="M8.5 11h7M8.5 14.5h7" ' + S + '/>',
    share: '<path d="M12 15V3.5M8 7l4-3.5L16 7" ' + S + '/><path d="M6 11H4.5v9.5h15V11H18" ' + S + '/>',
    popcorn: '<path d="M6 9.5h12l-1.3 11H7.3z" ' + S + '/><path d="M10 9.5l-.6 11M14 9.5l.6 11" ' + S + '/><path d="M6 9.5a2.2 2.2 0 0 1 .6-4 2.4 2.4 0 0 1 4.2-1.6 2.4 2.4 0 0 1 4.4.6 2.2 2.2 0 0 1 2.8 3" ' + S + '/>',
    vest: '<path d="M8.5 3.5h7l1 6 1.5 2v9h-12v-9l1.5-2z" ' + S + '/><path d="M12 3.5v17M6 14h12" ' + S + '/>',
    soap: '<rect x="3.5" y="9" width="13" height="9" rx="2.5" ' + S + '/><circle cx="18" cy="6" r="2.2" ' + S + '/><circle cx="20.5" cy="11" r="1.3" ' + S + '/>',
    comet: '<circle cx="16" cy="8" r="3.8" ' + S + '/><path d="M13.3 10.7L4 20M15 13l-6 6M10 9.5l-5 5" ' + S + '/>',
    handshake: '<path d="M3 8.5l4-2.5 5 2 5-2 4 2.5v7l-3 2-6-5-2 1.8c-.8.7-2 .6-2.6-.3L3 15.5z" ' + S + '/><path d="M12 8l-2.5 2.3" ' + S + '/>',
    crossed: '<path d="M8.5 20.5c-1.5-3-1.5-6.5.5-9.5l1.5-5.5c.3-1 1.7-.8 1.7.3V11" ' + S + '/><path d="M15.5 20.5c1.5-3 1.5-6.5-.5-9.5L13.5 5.5c-.3-1-1.7-.8-1.7.3" ' + S + '/><path d="M8.5 20.5h7" ' + S + '/>',
    ballot: '<path d="M4 11.5h16v9H4z" ' + S + '/><path d="M9 11.5l1.5-3h3l1.5 3" ' + S + '/><rect x="9" y="3" width="6" height="6" rx="1" transform="rotate(-12 12 6)" ' + S + '/>',
    play: '<path d="M7 4.5v15l12-7.5z" ' + F + '/>',
    left: '<path d="M20 12H5M11 5.5 4.5 12 11 18.5" ' + S + '/>',
    down: '<path d="M6.5 9.5l5.5 5.5 5.5-5.5" ' + S + '/>',
    dino: '<path d="M4 18.5c0-3 1.5-5 4-5.5V10a4.5 4.5 0 0 1 4.5-4.5H17c2 0 3.5 1.4 3.5 3.2 0 1.5-1 2.6-2.5 2.8h-3V14c0 3-2 5-5 5H6.5" ' + S + '/><path d="M9.5 19v2M13 19v2M11 13.5l2 .8" ' + S + '/><circle cx="16.3" cy="8.3" r=".9" ' + F + '/>',
    sauropod: '<path d="M3.5 8.5c0-1.5 1-2.5 2.3-2.5 1 0 1.8.6 2.1 1.5L9 12c2-1 5.5-1 7.5.5 1.5 1.1 2 2.6 2 4v2.5h-3V17H9v2H6v-3.5C4.5 14.5 3.5 12.5 3.5 10.5z" ' + S + '/><path d="M18.5 16.5c1.5 0 2.5-1 2.5-2.5" ' + S + '/><circle cx="5.6" cy="7.6" r=".7" ' + F + '/>',
    turtle: '<ellipse cx="11.5" cy="13" rx="6.5" ry="5" ' + S + '/><circle cx="20" cy="11.5" r="1.8" ' + S + '/><path d="M6.5 17.5l-1.5 2.5M16 17.5l1.5 2.5M5 12.5L3 11M9 9.5l1.5 3 2.5-1.5 2 2" ' + S + '/>',
    chili: '<path d="M6 8.5c0 6 4 11 10.5 11 2 0 3.5-1 3.5-2.5 0-1-.8-1.6-2-1.6-5 0-8-3-8.5-7.5z" ' + S + '/><path d="M6 8.5c1.5-1 3.5-1 5 0M8.5 8.5c0-2 .8-3.5 2.5-4.5" ' + S + '/>',
    volcano: '<path d="M3 20.5l5.5-11h7l5.5 11z" ' + S + '/><path d="M8.5 9.5c1 1.2 2.2 1.2 3.5 0s2.5-1.2 3.5 0" ' + S + '/><path d="M12 6V3.5M9 6.5L7.5 4.5M15 6.5l1.5-2" ' + S + '/>',
    medal1: '<circle cx="12" cy="14.5" r="5.5" ' + S + '/><path d="M8.5 9.8L6 3.5h4l2 4.6 2-4.6h4l-2.5 6.3" ' + S + '/><path d="M11.2 12.8l1.2-.6v4.6" ' + S + '/>',
    palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-.9 2-1.8 0-1.2-1-1.6-1-2.6 0-.8.7-1.4 1.6-1.4H17a3.5 3.5 0 0 0 3.5-3.5c0-4.2-3.8-7.7-8.5-7.7z" ' + S + '/><circle cx="7.8" cy="11" r="1.1" ' + F + '/><circle cx="10.5" cy="7.5" r="1.1" ' + F + '/><circle cx="15" cy="8" r="1.1" ' + F + '/>',
  };
  function svg(name, cls) {
    const body = P[name];
    if (!body) return '';
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false">' + body + '</svg>';
  }
  function fill(root) {
    (root || document).querySelectorAll('[data-icon]').forEach(el => {
      if (el.dataset.iconDone === el.dataset.icon) return;
      el.innerHTML = svg(el.dataset.icon);
      el.dataset.iconDone = el.dataset.icon;
    });
  }
  const REACT = { toot: 'peach', hoo: 'speak', boo: 'thumbdown', yay: 'thumbup', laugh: 'laugh', fire: 'fire', skull: 'skull', clap: 'clap', gasp: 'gasp', spark: 'sparkle', roar: 'dino' };
  function reaction(id, cls) { return svg(REACT[id] || 'sparkle', cls); }
  window.RochIcons = { svg, fill, reaction, names: Object.keys(P) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => fill());
  else fill();
})();
