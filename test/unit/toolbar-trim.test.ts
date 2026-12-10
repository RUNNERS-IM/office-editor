import { describe, expect, it } from 'vitest';
import { editorKindOf, toolbarTrimCss } from '../../lib/onlyoffice/guards/toolbar-trim';

describe('toolbar trim', () => {
  it('tells the editor from the frame address', () => {
    expect(editorKindOf('/web-apps/apps/documenteditor/main/index.html')).toBe('word');
    expect(editorKindOf('/web-apps/apps/spreadsheeteditor/main/index.html')).toBe('cell');
    expect(editorKindOf('/web-apps/apps/presentationeditor/main/index.html')).toBe('slide');
    expect(editorKindOf('/web-apps/apps/pdfeditor/main/index.html')).toBeNull();
    expect(editorKindOf('/')).toBeNull();
  });

  it('drops the tabs nobody needs in each editor and keeps the everyday ones', () => {
    const word = toolbarTrimCss('word');
    expect(word).toContain('a[data-tab="links"]');
    expect(word).toContain('a[data-tab="review"]');
    expect(word).toContain('#slot-field-styles');
    expect(word).not.toContain('"home"');
    expect(word).not.toContain('"ins"');
    expect(word).not.toContain('"layout"');

    const cell = toolbarTrimCss('cell');
    expect(cell).toContain('a[data-tab="formula"]');
    expect(cell).toContain('a[data-tab="pivot"]');
    expect(cell).not.toContain('"data"');

    const slide = toolbarTrimCss('slide');
    expect(slide).toContain('a[data-tab="animate"]');
    expect(slide).not.toContain('"transit"');
    expect(slide).not.toContain('"design"');
  });
});
