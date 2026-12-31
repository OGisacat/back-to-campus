const icons = {
  undo: '<path d="M4 11a8 8 0 1 1 2 7m-2-7V5m0 6h6"/>',
  shuffle: '<path d="M3 5h3c5 0 7 14 12 14h3m-4-4 4 4-4 3M3 19h3c2 0 3-2 4-4m4-7c1-2 2-3 4-3h3m-4-3 4 3-4 4"/>',
  face: '<path d="M6 4C9 2 15 2 18 4s3 5 2 10q-1 6-8 8-7-2-8-8C3 9 3 6 6 4ZM4 10q5 0 8-5 1 4 8 5"/><path d="M9 12v1m6-1v1m-5 3q2 2 4 0"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>',
  postcard: '<rect x="3" y="4" width="18" height="16" rx="2.4"/><path d="m4 17 4.5-5 3 3L15 11l5.5 6M8 8h.2" stroke-linecap="round"/><circle cx="8" cy="8" r="1"/>',
  cubicle: '<path d="M3 21h18M5 21V4h14v17M5 4l9-2v20l-9-1"/><circle cx="11" cy="12" r=".9"/>',
  settings: '<path d="M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10"/><circle cx="9" cy="6" r="2.2"/><circle cx="15" cy="12" r="2.2"/><circle cx="9" cy="18" r="2.2"/>',
  trophy: '<path d="M7 3h10v6c0 4.4-2.3 6.7-5 6.7S7 13.4 7 9zm0 2H3v2.5a5 5 0 0 0 4.9 5M17 5h4v2.5a5 5 0 0 1-4.9 5M12 16v4M8 21h8"/>',
  mouseLook: '<rect x="7.2" y="2" width="11.4" height="19.8" rx="5.7"/><path d="M13 2v6.7M7.5 9.1h10.7M4.7 4.5 2.6 2.7M4.3 8h-3M6.9 1.2l.6.9" stroke-linecap="round"/><path d="M11.2 4.4A3 3 0 0 0 9.3 7h1.9Z" fill="currentColor" stroke="none"/>',
  runPad: '<circle cx="16.2" cy="4.1" r="1.7"/><path d="m6.2 9.6 3.4-2.4 4.3.8 2.9 4.1 4-1.1m-7.1-2.7-4.1 6 5 1.8 1.2 5M9.8 14.1l-3.3 2.2-4-1.8M2 11h2.6"/>',
  walkPad: '<circle cx="13.8" cy="4.3" r="1.7"/><path d="m4.8 13 2-4 4.6-1.2 3.6 4 4.3 1M11.4 8l-1.3 6.2 4.4 2.6 1.2 4.4M10.3 14l-2.1 4.5-4.6 1.8"/>',
  share:
    '<path d="M12 15V3m-4 4 4-4 4 4M6 10H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1"/>',
  link: '<path d="M10 13a5 5 0 0 0 7 .1l3-3a5 5 0 0 0-7-7L11 5m3 6a5 5 0 0 0-7-.1l-3 3a5 5 0 0 0 7 7l2-2"/>',
  message:
    '<path d="M8 18H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-4l-6 4Z"/><path d="M7 8h10M7 12h6"/>',
  student:
    '<rect x="2" y="5" width="20" height="15" rx="2"/><path d="M10 3h4v4h-4zM14 11h5m-5 4h3M5 17c.4-3.4 6-3.4 6 0"/><circle cx="8" cy="11.5" r="1.8"/>',
  top: '<path d="M5 20v-7m7 7V6m7 14V9M2 20h20"/>',
  uniform: '<path d="M8 3a4 4 0 0 0 8 0l6 4-2 5-3-1v10H7V11l-3 1-2-5zM12 8v12"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  send: '<path d="m3 9 18-6-6 18-4-8ZM11 13 21 3"/>',
  moments: '<circle cx="12" cy="12" r="9.3"/><path d="m9.2 3.2 5.1 8.9M18.2 5.3H10m11.2 9.2-4.7-8.9M14.8 20.8 9.7 12m-3.9 6.7H14M2.8 9.5l4.7 8.9"/>',
  friends:
    '<circle cx="8" cy="8" r="3.3"/><circle cx="17.3" cy="9" r="2.6"/><path d="M2 20v-1a6 5.6 0 0 1 12 0v1H2Zm13-6c4.3-1.2 7 1.4 7 5h-5"/>',
  play: '<circle cx="12" cy="12" r="9"/><path d="M10 8l6 4-6 4z"/>',
  board: '<path d="M3 5h18v13H3zM2 20h20M12 6v12M6 10h3M6 13h2M15 10h3"/>',
  book: '<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1Zm0 0v14M5 9h4M5 12h4M15 9h4M15 12h4"/>',
  seat: '<path d="M4 21v-6h16v6M4 15l2-4h12l2 4M6 11V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v7"/>',
  bell: '<path d="M4 17h16l-2-3V9a6 6 0 0 0-12 0v5l-2 3Zm6 3a2.2 2.2 0 0 0 4 0M12 2v1"/>',
  stairs: '<path d="M3 20h18V4h-5v5h-5v5H6v5H3M4 10l6-6m-6 0h6v6"/>',
  sunset: '<path d="M3 16h18M6 20h12M5.8 16a6.2 6.2 0 0 1 12.4 0M12 2v4m-8.4.8 2.2 2.1m14.6-2.1-2.2 2.1M2 12h1.6M20.4 12H22"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42m-11.3 11.3-1.42 1.42"/>',
  moon: '<path d="M20.8 14.5A9.1 9.1 0 0 1 9.5 3.2 9.2 9.2 0 1 0 20.8 14.5Z"/><path d="M17.4 3.2v5.6m-2.8-2.8h5.6"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3zM15 8.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9.5l5 5m0-5-5 5"/>',
  camera:
    '<path d="M4 7h3.3L9 4h6l1.7 3H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.2 9a2.8 2.8 0 1 1 4.5 2.3c-1.2.9-1.7 1-1.7 2.4M12 17h.01"/>',
  pin: '<path d="M20 10c0 5.7-8 12-8 12s-8-6.3-8-12a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.4"/>',
  expand: '<path d="M14 4h6v6m0-6-6.5 6.5M10 20H4v-6m0 6 6.5-6.5"/>',
  brush:
    '<path d="M10.5 12 19 3.8c1.5-1.4 3.2.2 2 1.9L13.5 15zM10.5 12.5c-4-.4-4.3 2.8-5 4.5-.4 1.2-1.4 1.8-2.6 2.1 4 3.3 10.8 2 10.4-3.7z"/>',
  chevron: '<path d="m6 14 6-6 6 6"/>',
  hop: '<path d="M3 20h18M7 15c0-6 2-10 7-11m-4 5 4-5-6-1"/><path d="M17 6v1m2 3v1m1 3v1"/>',
  land: '<path d="M4 21h16m-8-18v13m-6-6 6 6 6-6"/>',
  rise: '<path d="m5 13 7-7 7 7M5 19l7-7 7 7"/>',
  fall: '<path d="m5 5 7 7 7-7M5 11l7 7 7-7"/>',
  plus: '<path d="M4 12h16M12 4v16"/>',
  minus: '<path d="M4 12h16"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  focus: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  frame:
    '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m3 16 5.5-5.5 4 4 3-3 5.5 5.5"/><circle cx="15.5" cy="7.6" r="1.38"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  fly: '<path d="m3 4 18 7-18 8 4-8zM7 11h14"/>',
  gate: '<path d="M2 21h20M3 4h18v4H3zM5 8v11m3-11v11m8-11v11m3-11v11M3 19h18"/>',
};
export function icon(name) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24">' + icons[name] + '</svg>';
}
export function setIcon(el, name) {
  el.innerHTML = icon(name);
}
