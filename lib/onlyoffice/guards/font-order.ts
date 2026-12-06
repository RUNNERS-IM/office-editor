/**
 * 19. Fonts of the interface language first in the font picker.
 *
 * The SDK hands the font picker its catalog sorted by Latin name, so on a
 * Korean screen the Korean families (NanumGothic and friends are listed under
 * their Korean names, e.g. "나눔고딕", and Noto Sans KR) sit at the very end,
 * after some 190 Latin, Chinese and symbol fonts. A Korean visitor scrolling
 * from the top saw Calibri, Carlito, Comic Sans MS, DejaVu... and concluded
 * there were no Korean fonts at all.
 *
 * This moves the families written in the interface language's script to the
 * front, keeping the vendor's order inside each part. Nothing is added or
 * removed and documents are untouched: only the order of the picker changes.
 * Languages written in Latin script keep the vendor order.
 *
 * Two paths, because the picker can be filled before or after this guard
 * lands: the `fonts:load` notification that fills every picker is reordered
 * in flight, and a toolbar picker that was already filled is refilled once.
 */

type FontEntry = { name?: string; isRecent?: boolean };

/** Families that belong to a language, by script or by the region tag in the family name. */
const LANGUAGE_FONTS: Record<string, RegExp> = {
  ko: /[가-힣]|\bKR\b/,
  ja: /[぀-ヿ]|\bJP\b/,
  zh: /[一-鿿]|\b(?:SC|TC|CN|HK|TW)\b/,
};

/** The matcher for an editor locale (`ko`, `ko-KR`, `zh-TW`), or null when the vendor order is right already. */
export function languageFontMatcher(locale: string | null | undefined): RegExp | null {
  const primary = String(locale || '')
    .split(/[-_]/)[0]
    .toLowerCase();
  return LANGUAGE_FONTS[primary] ?? null;
}

/**
 * Families of `locale` first, the rest after, each part in its original order.
 * Returns the input itself when nothing moves, so callers can tell.
 */
export function orderFontsForLanguage<T extends FontEntry>(fonts: T[], locale: string | null | undefined): T[] {
  const matcher = languageFontMatcher(locale);
  if (!matcher) return fonts;
  const own: T[] = [];
  const rest: T[] = [];
  for (const font of fonts) (font.name && matcher.test(font.name) ? own : rest).push(font);
  if (own.length === 0) return fonts;
  const ordered = own.concat(rest);
  return ordered.every((font, i) => font === fonts[i]) ? fonts : ordered;
}

type BackboneCollection = {
  models: unknown[];
  toJSON(): FontEntry[];
  reset(models: unknown[], options?: { silent?: boolean }): void;
  off(event: string, callback?: unknown, context?: unknown): void;
};

type FontCombo = {
  store?: BackboneCollection;
  fillFonts?: (collection: BackboneCollection, select?: unknown) => void;
  onInsertItem?: unknown;
  onRemoveItem?: unknown;
};

type FontWindow = Window & {
  Common?: {
    NotificationCenter?: { trigger: (event: string, ...args: unknown[]) => unknown };
    Locale?: { getCurrentLanguage?: () => string };
  };
  Backbone?: { Collection: new (models?: unknown[]) => BackboneCollection };
  DE?: { getController?: (name: string) => { toolbar?: { cmbFontName?: FontCombo } } | undefined };
  SSE?: FontWindow['DE'];
  PE?: FontWindow['DE'];
  PDFE?: FontWindow['DE'];
  __ooFontOrderHooked?: boolean;
  __ooFontOrderRefilled?: boolean;
};

function editorLanguage(win: FontWindow): string {
  try {
    const current = win.Common?.Locale?.getCurrentLanguage?.();
    if (current) return current;
  } catch {
    // fall through to the frame address
  }
  return new URLSearchParams(win.location.search).get('lang') || '';
}

/** Reorder a vendor fonts collection in place. */
function reorderCollection(collection: BackboneCollection, locale: string): boolean {
  const models = collection.models as Array<FontEntry & { get?(key: string): unknown }>;
  const entries = models.map((model) => ({ model, name: String(model.get ? model.get('name') : model.name) }));
  const ordered = orderFontsForLanguage(entries, locale);
  if (ordered === entries) return false;
  collection.reset(
    ordered.map((entry) => entry.model),
    { silent: true },
  );
  return true;
}

/** The toolbar picker of whichever editor this frame runs. */
function toolbarCombo(win: FontWindow): FontCombo | undefined {
  for (const app of [win.DE, win.SSE, win.PE, win.PDFE]) {
    try {
      const combo = app?.getController?.('Toolbar')?.toolbar?.cmbFontName;
      if (combo) return combo;
    } catch {
      // controller not created yet
    }
  }
  return undefined;
}

export function installFontOrderGuard(win: Window): boolean {
  const frame = win as FontWindow;
  const center = frame.Common?.NotificationCenter;
  if (!center || !frame.Common?.Locale) return false;
  const locale = editorLanguage(frame);
  if (!languageFontMatcher(locale)) return true;

  if (!frame.__ooFontOrderHooked) {
    frame.__ooFontOrderHooked = true;
    const trigger = center.trigger;
    center.trigger = function (this: unknown, event: string, ...args: unknown[]) {
      if (event === 'fonts:load' && args[0] && typeof (args[0] as BackboneCollection).reset === 'function') {
        try {
          reorderCollection(args[0] as BackboneCollection, editorLanguage(frame));
        } catch {
          // keep the vendor order rather than break the picker
        }
      }
      return trigger.apply(this, [event, ...args]);
    };
  }

  // The notification may have gone out before this guard landed.
  if (frame.__ooFontOrderRefilled) return true;
  const combo = toolbarCombo(frame);
  const store = combo?.store;
  if (!combo || !store || typeof combo.fillFonts !== 'function' || !frame.Backbone) return false;
  const fonts = store.toJSON().filter((font) => !font.isRecent);
  if (fonts.length < 2) return false;
  frame.__ooFontOrderRefilled = true;
  const ordered = orderFontsForLanguage(fonts, locale);
  if (ordered === fonts) return true;
  try {
    // fillFonts subscribes these again; drop the first subscription so a
    // recent-font insert does not run twice.
    store.off('add', combo.onInsertItem, combo);
    store.off('remove', combo.onRemoveItem, combo);
    store.reset([], { silent: true });
    combo.fillFonts(new frame.Backbone.Collection(ordered));
  } catch {
    // the picker keeps whatever state the vendor left it in
  }
  return true;
}
