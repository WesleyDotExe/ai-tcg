// Render session 127: `mockup/buildMusicSheet.ts` crashed ("Cannot access 'MUSIC_OWNERS' before initialization")
// because musicSheet.ts reaches loopMaker.ts through homeMockupB.ts, and loopMaker.ts used MUSIC_OWNERS at load.
// This file imports musicSheet.ts first, as the build script does (vitest loads each test file in its own module
// graph), so a load-order cycle like that fails here instead of only in the build.
import { describe, expect, it } from "vitest";
import { musicSheetPage } from "../src/musicSheet.js";
import { musicSeed } from "../src/loopMaker.js";

describe("the music design sheet builds when musicSheet.ts is loaded first (render 127)", () => {
  it("draws the page", () => {
    const html = musicSheetPage();
    expect(html.startsWith("<!doctype html") || html.startsWith("<!DOCTYPE html")).toBe(true);
    expect(html.length).toBeGreaterThan(10_000);
  });
  it("the loop maker's seed still checks its loops on the call", () => {
    const seed = musicSeed();
    expect(Object.keys(seed)).toEqual(["nova", "wren"]);
    expect(seed.nova!.slots.filter(Boolean).length).toBe(3);
  });
});
