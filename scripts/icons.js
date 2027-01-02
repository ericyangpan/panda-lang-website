export const paths = {
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15.5 15.5 5.5 5.5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  file: '<path d="M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h4"/>',
  hash: '<path d="M4 9h16M3 15h16M10 3 7 21M17 3l-3 18"/>',
  languages:
    '<path d="M2 5h13M8.5 2v3M12 5c-1 5-4.5 9-9 11M5 8c1.3 2.6 3.4 4.8 6 6.3M12 22l5-12 5 12M13.7 18h6.6"/>',
  moon: '<path d="M21 13A9 9 0 0 1 11 3a9.1 9.1 0 1 0 10 10Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  book: '<path d="M12 6C9 4 6 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2v15"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h1"/>',
  play: '<path d="M6 4 20 12 6 20Z" fill="currentColor"/>',
  check: '<path d="m4 12 5 5 11-11"/>',
  code: '<path d="m6 7-5 5 5 5m12-10 5 5-5 5m-4-14-4 18"/>',
  terminal: '<path d="m4 6 6 6-6 6m9 0h7"/>',
  menu: '<path d="M3 7h18M3 17h18"/>',
  plus: '<path d="M4 12h16M12 4v16"/>',
}

export function icon(name) {
  return (
    '<svg class="icon ' +
    name +
    '" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">' +
    paths[name] +
    '</svg>'
  )
}
