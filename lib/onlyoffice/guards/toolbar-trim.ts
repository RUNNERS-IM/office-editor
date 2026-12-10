/**
 * 20. Keep only the toolbar tabs and buttons a visitor needs to open, edit and
 * save a document.
 *
 * The vendor toolbar mirrors desktop Office: eight or nine tabs and well over a
 * hundred buttons, most of them for features a single-user browser editor has
 * no use for (pen drawing, co-editing, macros) or that few visitors reach for
 * (style galleries, footnotes, pivot tables, animations). The picker a visitor
 * wanted -- font, size, bold, a table -- got lost among them.
 * runners-wiki 2026-12-10, choice 2A ("only what people actually use").
 *
 * Only the buttons that start a feature are hidden. Anything already in a
 * document -- tracked changes, footnotes, a pivot table, an animation -- is
 * still drawn and still saved. Hidden with CSS because the vendor has no
 * config switch for most of these, and a stylesheet also covers buttons the
 * vendor renders later (contextual tabs, late toolbar slots).
 */

type EditorKind = 'word' | 'cell' | 'slide';

/** Tabs dropped from every editor: pen drawing, co-editing, protection, plugins. */
const COMMON_TABS = ['draw', 'review', 'protect', 'plugins'];

/** Buttons dropped from every editor: macros, interface theme, toolbar/panel toggles, change case. */
const COMMON_SLOTS = [
  'btn-macros',
  'btn-macro-start',
  'btn-macro-pause',
  'btn-interface-theme',
  'chk-toolbar',
  'chk-statusbar',
  'chk-leftmenu',
  'chk-rightmenu',
  'btn-changecase',
  'btn-inssmartart',
  'btn-instextart',
  'btn-colorschemas',
];

const TRIM: Record<EditorKind, { tabs: string[]; slots: string[] }> = {
  word: {
    // References (contents, footnotes, captions) and form building.
    tabs: ['links', 'forms'],
    slots: [
      'field-styles',
      'btn-dropcap',
      'btn-text-from-file',
      'btn-controls',
      'btn-insequation',
      'btn-line-numbers',
      'btn-hyphenation',
      'btn-watermark',
    ],
  },
  cell: {
    // Formulas (functions are typed into cells or summed with the home tab's sum button) and pivot tables.
    tabs: ['formula', 'pivot'],
    slots: [
      'field-styles',
      'btn-named-range',
      'btn-text-orient',
      'btn-insert-pivot',
      'btn-insrecommend',
      'btn-inssparkline',
      'btn-insslicer',
      'btn-insert-slicer',
      'btn-insequation',
      'btn-rtl-sheet',
      'btn-sheet-view',
      'createview',
      'closeview',
    ],
  },
  slide: {
    tabs: ['animate'],
    slots: [
      'btn-insertequation',
      'btn-insaudio',
      'btn-insvideo',
      'btn-shapes-merge',
      'btn-guides',
      'btn-gridlines',
      'btn-slide-master',
    ],
  },
};

/** Which editor a frame runs, from its address (/web-apps/apps/<editor>/main/...). */
export function editorKindOf(path: string): EditorKind | null {
  if (/\/documenteditor\//.test(path)) return 'word';
  if (/\/spreadsheeteditor\//.test(path)) return 'cell';
  if (/\/presentationeditor\//.test(path)) return 'slide';
  return null;
}

/** The stylesheet that hides the trimmed tabs and buttons of one editor. */
export function toolbarTrimCss(kind: EditorKind): string {
  const tabs = [...COMMON_TABS, ...TRIM[kind].tabs];
  const slots = [...COMMON_SLOTS, ...TRIM[kind].slots];
  return [
    `${tabs.map((tab) => `li.ribtab:has(> a[data-tab="${tab}"]), section.panel[data-tab="${tab}"]`).join(',\n')} { display: none !important; }`,
    `${slots.map((slot) => `#slot-${slot}`).join(',\n')} { display: none !important; }`,
  ].join('\n');
}

export function injectToolbarTrimCss(doc: Document): void {
  if (doc.getElementById('oo-toolbar-trim-css')) return;
  const kind = editorKindOf(doc.location?.pathname || '');
  if (!kind) return;
  const style = doc.createElement('style');
  style.id = 'oo-toolbar-trim-css';
  style.textContent = toolbarTrimCss(kind);
  (doc.head || doc.documentElement).appendChild(style);
}
