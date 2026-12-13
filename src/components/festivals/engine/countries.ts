/** Every country the world can stage, by the id used in content/festivals. */
import { GERMANY } from './germany';
import { MYANMAR } from './myanmar';
import { SINGAPORE } from './singapore';
import { THAILAND } from './thailand';
import type { CountryDef } from './map';

export const DEFS: Record<string, CountryDef> = { de: GERMANY, mm: MYANMAR, sg: SINGAPORE, th: THAILAND };
