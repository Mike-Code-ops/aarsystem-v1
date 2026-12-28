/** The parts of the scenery that `?ocultar=` can switch off, to measure what each one costs. */
export const SCENERY_PARTS = [
  'terreno',
  'escaleras',
  'castillo',
  'estatuas',
  'arboles',
  'cascada',
  'chozas',
  'puente',
  'mirador',
  'lago',
  'torre',
  'islas',
] as const;

export type SceneryPart = (typeof SCENERY_PARTS)[number];

/**
 * Reads `?ocultar=estatuas,chozas` from the page address. Upper case, accents and spaces do
 * not matter ("Árboles" is "arboles"); unknown names are ignored.
 */
export function hiddenParts(search: string): ReadonlySet<SceneryPart> {
  const raw = new URLSearchParams(search).get('ocultar') ?? '';
  const names = raw
    .split(',')
    .map((name) => name.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase())
    .filter((name): name is SceneryPart => (SCENERY_PARTS as readonly string[]).includes(name));
  return new Set(names);
}
