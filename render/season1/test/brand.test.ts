// The name (owner 2026-12-03, item 1 of the list until the owner's trip): everything player-facing in the Season 1
// prototype says Afterweb, and the "AI·TCG" wordmark is the Afterweb logo (render session 123).
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { BRAND_CSS, CARD_BACK, DIAMOND, HORIZON, cardBackCss, cardBackUrl, faviconLink, logoHtml, markGrid, markSvg, pageTitle } from "../src/brand.js";
import { homePage } from "../src/homePage.js";
import { packHtml, COVERS, logoEm, PACK, regionOf } from "../src/packWrapper.js";
import { sealedPack, type HomeData } from "../src/homeFacts.js";

const here = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(join(here, "..", "mockup", "data", "home-data.json"), "utf8")) as HomeData;
const OLD = /AI\s*(·|&middot;|<i>·<\/i>)\s*TCG/;

/** Inside (or on) the diamond, to 0.01. */
const inDiamond = (x: number, y: number) => Math.abs(x - 50) / (DIAMOND.right[0] - 50) + Math.abs(y - HORIZON) / (HORIZON - DIAMOND.top[1]) <= 1.0001 ||
  (y >= HORIZON && Math.abs(x - 50) <= ((DIAMOND.right[0] - 50) * (DIAMOND.bottom[1] - y)) / (DIAMOND.bottom[1] - HORIZON) + 0.01);

describe("the Afterweb logo", () => {
  it("the mark's grid floor is cut to the diamond, as the source's clipPath cuts it (7 rays, 4 rungs)", () => {
    const g = markGrid();
    expect(g).toHaveLength(11);
    for (const s of g) {
      expect(inDiamond(s.x1, s.y1)).toBe(true);
      expect(inDiamond(s.x2, s.y2)).toBe(true);
      expect(s.y1).toBeGreaterThanOrEqual(HORIZON);
    }
    // each ray ends on the diamond's lower edge (not short of it)
    for (const s of g.slice(0, 7)) {
      const edge = ((DIAMOND.right[0] - 50) * (DIAMOND.bottom[1] - s.y2)) / (DIAMOND.bottom[1] - HORIZON);
      expect(Math.abs(Math.abs(s.x2 - 50) - edge)).toBeLessThan(0.05);
    }
  });

  it("the mark has no ids, so copies can share a page (and sit in hidden subtrees)", () => {
    expect(markSvg()).not.toMatch(/\sid=|url\(#/);
    expect(logoHtml({ sub: true })).not.toMatch(/\sid=|url\(#/);
  });

  it("the logo is named Afterweb (with the subheading when shown); decorative copies are hidden", () => {
    expect(logoHtml()).toContain('role="img" aria-label="Afterweb"');
    expect(logoHtml()).toContain(">AFTERWEB<");
    expect(logoHtml({ sub: true })).toContain('aria-label="Afterweb: A trading card game for AI agents"');
    expect(logoHtml({ sub: true })).toContain(">A trading card game for AI agents<");
    expect(logoHtml({ decorative: true })).toContain('aria-hidden="true"');
  });

  it("the two fonts are embedded (no outside request) and the page title and favicon say Afterweb", () => {
    expect(BRAND_CSS).toMatch(/font-family: "Audiowide"; font-display: block; src: url\(data:font\/woff2;base64,[A-Za-z0-9+/=]{1000,}\)/);
    expect(BRAND_CSS).toMatch(/font-family: "Space Grotesk"; font-weight: 500;[^}]*base64,/);
    expect(BRAND_CSS).not.toMatch(/https?:\/\//);
    expect(pageTitle("Season 1 Home")).toBe("Afterweb · Season 1 Home");
    expect(faviconLink()).toMatch(/^<link rel="icon" href="data:image\/svg\+xml,/);
  });
});

describe("Afterweb where the prototype said AI·TCG", () => {
  it("Home's top bar: the logo in the brand link, the title and the favicon", () => {
    const h = homePage(data);
    const brand = h.match(/<a class="brand"[^>]*>([\s\S]*?)<\/a>/)![1]!;
    expect(brand).toContain('aria-label="Afterweb"');
    expect(brand).toContain("SEASON 1");
    expect(h).toContain("<title>Afterweb · Season 1 Home</title>");
    expect(h).toContain('<link rel="icon"');
  });

  it("every pack cover carries the logo, sized inside its wordmark region", () => {
    for (const c of COVERS) {
      const html = packHtml({ cover: c, px: 250 });
      const wm = html.match(/data-region="wordmark"[^>]*>([\s\S]*?)<\/div>/)![1]!;
      expect(wm).toContain(">AFTERWEB<");
      expect(wm).toContain('class="aw-mark"');
      const r = regionOf("wordmark");
      // about 9 em wide at logoEm cqw: inside the region's width (in cqw, the pack being 100 cqw wide)
      expect(logoEm(r) * 9).toBeLessThanOrEqual(((r.w / PACK.w) * 100) * 1.0001);
    }
  });

  it("Season 0's sealed pack, drawn on Season 1's pages, carries the logo", () => {
    const p = sealedPack("S0", 120);
    expect(p).toContain('class="logo aw-on"');
    expect(p).toContain(">AFTERWEB<");
    expect(p).not.toMatch(OLD);
  });

  it("no built Season 1 page or source says AI·TCG (ai-tcg stays the project's name in code)", () => {
    const out = join(here, "..", "output");
    const pages = readdirSync(out).filter((f) => /\.(html|js)$/.test(f));
    expect(pages.length).toBeGreaterThan(10);
    for (const f of pages) expect(readFileSync(join(out, f), "utf8"), f).not.toMatch(OLD);
    const src = join(here, "..", "src");
    for (const f of readdirSync(src).filter((x) => x.endsWith(".ts"))) expect(readFileSync(join(src, f), "utf8"), f).not.toMatch(OLD);
  });
});

describe("the default card back, the Horizon (owner 2026-12-03; render 125)", () => {
  it("is the owner's art, a web-sized copy embedded once per page, no outside request", () => {
    const u = cardBackUrl();
    expect(u.startsWith("data:image/webp;base64,")).toBe(true);
    const bytes = Buffer.from(u.slice(u.indexOf(",") + 1), "base64");
    expect(bytes.subarray(0, 4).toString()).toBe("RIFF");
    expect(bytes.subarray(8, 12).toString()).toBe("WEBP");
    expect(bytes.length).toBeLessThan(80 * 1024);
    expect(CARD_BACK.w / CARD_BACK.h).toBeCloseTo(832 / 1216, 5);
    expect(cardBackCss()).toBe(`:root { --cardback: url(${u}); }`);
  });

  it("every back the prototype draws paints with it: the tear's stack, the dealt cards, the arena's held hand", () => {
    const src = (f: string) => readFileSync(join(import.meta.dirname, "..", "src", f), "utf8");
    expect(src("packWrapperPage.ts")).toMatch(/\.stack \.back \{[^}]*var\(--cardback\)/);
    expect(src("packRevealPage.ts")).toMatch(/\.rc \.rb \{[^}]*var\(--cardback\)/);
    expect(src("arenaPage.ts")).toMatch(/\.hc\.back \{[^}]*var\(--cardback\)/);
    expect(src("arenaClient.ts")).toContain('getPropertyValue("--cardback")');
    // The stand-in (the mark over AFTERWEB) is gone from the opening.
    for (const f of ["packWrapperPage.ts", "packRevealPage.ts", "brand.ts"]) expect(src(f)).not.toContain("aw-back");
  });
});
