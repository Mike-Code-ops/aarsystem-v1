import { describe, expect, it } from 'vitest';
import { SCENERY_PARTS, hiddenParts } from './parts';

describe('hiddenParts', () => {
  it('hides nothing without the parameter', () => {
    expect(hiddenParts('').size).toBe(0);
    expect(hiddenParts('?debug=fps').size).toBe(0);
  });

  it('reads a list of names', () => {
    expect([...hiddenParts('?ocultar=estatuas,chozas')]).toEqual(['estatuas', 'chozas']);
  });

  it('knows every part by its name', () => {
    expect([...hiddenParts(`?ocultar=${SCENERY_PARTS.join(',')}`)]).toEqual([...SCENERY_PARTS]);
  });

  it('knows the parts added after the first scenery', () => {
    expect([...hiddenParts('?ocultar=Mirador,lago,torre,islas')]).toEqual([
      'mirador',
      'lago',
      'torre',
      'islas',
    ]);
  });

  it('ignores upper case, accents, spaces and unknown names', () => {
    const hidden = hiddenParts('?debug=fps&ocultar=%C3%81rboles,%20Castillo%20,nubes,,');
    expect([...hidden]).toEqual(['arboles', 'castillo']);
  });
});
