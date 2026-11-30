// The pager (render 106, shared since render 108): a row of same-size things
// that pages through by itself, the owner's showcase rule (2026-11-29, point
// 2): more things than fit page through without reducing their size. The
// Card showcase uses it for its cards and the Store for its shelf of packs.
// Its CSS and script are PAGER_CSS / PAGER_JS in tileSheet.ts.
//
// Pure: data in, an HTML string out. Fenced off: nothing outside
// render/season1/ imports it.

const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

/** The pause control a self-playing row carries (WCAG 2.2.2). */
export const PAUSE_BTN = `<button type="button" class="pz" aria-pressed="false" aria-label="Pause"><svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path class="i-pause" d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor"/><path class="i-play" d="M4 3l9 5-9 5z" fill="currentColor"/></svg></button>`;

/** A row of things that pages through by itself (the showcase rule): `per`
 * things a page, each the same size at every size of tile. Wheel, trackpad,
 * a swipe and the arrow keys page it; it stops on hover, focus and
 * touch, has a pause button, and never moves under reduced motion. */
export function pager(kind: "show" | "shelf", per: number, items: string[], layout: string): string {
  const pages: string[][] = [];
  for (let i = 0; i < items.length; i += per) pages.push(items.slice(i, i + per));
  const n = pages.length;
  return `<div class="pager ${kind} ${layout}" data-per="${per}" data-pages="${n}" data-items="${items.length}" tabindex="0" role="region" aria-roledescription="carousel" aria-label="${kind === "show" ? "Showcase" : "Shelf"}, ${plural(items.length, "item")}">` +
    `<div class="track">${pages.map((p, i) => `<div class="pgp" aria-hidden="${i ? "true" : "false"}">${p.join("")}</div>`).join("")}</div>` +
    (n > 1 ? `<div class="pctl">${PAUSE_BTN}<span class="pnum">1/${n}</span></div>` : "") +
    `</div>`;
}
