/**
 * Two line drawings per research field, on a 32-unit square: the field at rest (a) and the shape
 * it turns into while its card is hovered (b). scripts/field-icons.ts samples both into the same
 * number of dots and plays a → b → a frame by frame, the way the reference plays its team
 * icons from a sprite sheet. Plain SVG geometry only (paths, circles, rects, ellipses), no
 * transforms, so the dots land where the strokes are.
 */
import type { FieldId } from "./research";

export const GLYPHS: Record<FieldId, { a: string; b: string }> = {
  // buildings under the sun → a thermometer with heat rising off it
  urban: {
    a: '<path d="M5 27V15h6v12M11 27V9h8v18M19 27V17h7v10M3 27h26M14 13h2M14 17h2M14 21h2"/><circle cx="25" cy="8" r="2.75"/>',
    b: '<path d="M12.5 7a3.5 3.5 0 0 1 7 0v12.2a5.8 5.8 0 1 1-7 0z"/><path d="M16 11v12"/><path d="M23.5 9.5c1.5-1.2 3-1.2 4.5 0M23.5 14.5c1.5-1.2 3-1.2 4.5 0M23.5 19.5c1.5-1.2 3-1.2 4.5 0"/>',
  },
  // three people → an age pyramid narrowing at its base
  population: {
    a: '<circle cx="16" cy="9.5" r="3.5"/><path d="M9.5 26v-3.5a6.5 6.5 0 0 1 13 0V26"/><circle cx="6.5" cy="13" r="2.5"/><path d="M2.5 26v-2.5a4.5 4.5 0 0 1 5.5-4.4"/><circle cx="25.5" cy="13" r="2.5"/><path d="M29.5 26v-2.5a4.5 4.5 0 0 0-5.5-4.4"/>',
    b: '<path d="M16 4v24M12 6h8M9 10h14M6 14h20M5 18h22M7 22h18M10 26h12"/>',
  },
  // a sprout → an ear of grain
  rural: {
    a: '<path d="M16 27V12M16 19c-5 0-8-3-8-8 5 0 8 3 8 8zM16 15c0-5 3-8 8-8 0 5-3 8-8 8zM5 27h22"/>',
    b: '<path d="M16 28V5M16 9.5c-3-.8-4.2-2.8-4.2-5M16 9.5c3-.8 4.2-2.8 4.2-5M16 14.5c-3.2-.8-4.6-3-4.6-5.6M16 14.5c3.2-.8 4.6-3 4.6-5.6M16 19.5c-3.4-.8-5-3.2-5-6M16 19.5c3.4-.8 5-3.2 5-6M5 28h22"/>',
  },
  // a globe → a balance of power
  politics: {
    a: '<circle cx="16" cy="16" r="11"/><path d="M5 16h22M16 5c3.3 3 5 6.7 5 11s-1.7 8-5 11c-3.3-3-5-6.7-5-11s1.7-8 5-11z"/>',
    b: '<path d="M16 5v21M7 9h18M10 27h12M7 9l-4 8.5h8zM25 9l-4 8.5h8z"/><circle cx="16" cy="5" r="1.5"/>',
  },
  // a public building → the offices under it
  governance: {
    a: '<path d="M4 12 16 5l12 7zM7 12v11M12.5 12v11M19.5 12v11M25 12v11M4 23h24M3 27h26"/>',
    b: '<rect x="12" y="4" width="8" height="6" rx="1"/><rect x="3" y="22" width="8" height="6" rx="1"/><rect x="12" y="22" width="8" height="6" rx="1"/><rect x="21" y="22" width="8" height="6" rx="1"/><path d="M16 10v12M7 22v-5h18v5"/>',
  },
  // a claim passed along → looked at closely
  sources: {
    a: '<circle cx="7" cy="8" r="2.5"/><circle cx="7" cy="24" r="2.5"/><circle cx="25" cy="16" r="2.5"/><path d="M9.5 8h2.5a4 4 0 0 1 4 4v8a4 4 0 0 0 4 4M9.5 24h3M16 16h6.5"/>',
    b: '<circle cx="13.5" cy="13.5" r="8"/><path d="m19.5 19.5 7.5 7.5M9.5 13.5h8M13.5 9.5v8"/>',
  },
  // a chip → what it is made to model
  technology: {
    a: '<rect x="9" y="9" width="14" height="14" rx="2"/><path d="M13 13h6v6h-6zM13 5v4M19 5v4M13 23v4M19 23v4M5 13h4M5 19h4M23 13h4M23 19h4"/>',
    b: '<circle cx="16" cy="16" r="2"/><ellipse cx="16" cy="16" rx="12" ry="4.5"/><ellipse cx="16" cy="16" rx="4.5" ry="12"/><circle cx="28" cy="16" r="1.2"/><circle cx="16" cy="4" r="1.2"/>',
  },
};

/** the resting drawing as a stroked SVG: the fallback before (or without) the dots */
export const glyphSvg = (id: FieldId, size = 40) =>
  `<svg viewBox="0 0 32 32" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GLYPHS[id].a}</svg>`;
