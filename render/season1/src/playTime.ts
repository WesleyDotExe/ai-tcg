// Season 1's agent play time (owner 2026-11-30, render 105's call 4): no
// "no limit". The choices at Start are until today's rewards are done (the
// default), 15, 30 or 60 minutes. Start starts at once with the default (one
// tap, no menu first); a small line under Start shows the choice and changes
// it. When the day's rewards are done the agent stops (My agent's amber "Done
// for today"). While it plays, Agent shows what's left (the minutes, or the
// paid wins and credits left today) and +15 min.
//
// A Season 1 rule, drawn by the render lane now; the server side waits for
// Season 1's server. Season 0 keeps its own options until it ends.
//
// After the day's rewards are done (owner 2026-11-30, render 106's call 4,
// decided: "allow it"), an owner may still start a 15, 30 or 60 min session
// that plays for rating only (no more credits). "Done for today" offers those
// three under Start; there is no "until rewards are done" then (they are).
//
// The snapshot is Season 0's owner API, so its answers are read in Season 1's
// terms: an allowance of minutes is a timed session; auto-play on with no
// allowance (Season 0's "no limit") is Season 1's default, until today's
// rewards are done.
//
// Pure: data in, strings out. Fenced off: nothing outside render/season1/
// imports it.

import type { OwnerData } from "./homeFacts.js";

export type PlayTimeId = "rewards" | "15" | "30" | "60";
export const PLAY_TIME_CHOICES: { id: PlayTimeId; label: string; short: string }[] = [
  // `short` is the line under Start (a 191 px unit's S holds about 22 characters); `label` the Agent page's words.
  { id: "rewards", label: "Until today's rewards are done", short: "Until rewards are done" },
  { id: "15", label: "15 min", short: "For 15 min" },
  { id: "30", label: "30 min", short: "For 30 min" },
  { id: "60", label: "60 min", short: "For 60 min" },
];
export const DEFAULT_PLAY_TIME: PlayTimeId = "rewards";
/** After the day's rewards are done: the timed choices only, each for rating only (owner 2026-11-30, call 4). The
 * shortest is the default, so one tap on Start never commits an owner to an hour. */
export const RATING_ONLY_CHOICES: { id: Exclude<PlayTimeId, "rewards">; label: string; short: string }[] = [
  { id: "15", label: "15 min, for rating only", short: "15 min, rating only" },
  { id: "30", label: "30 min, for rating only", short: "30 min, rating only" },
  { id: "60", label: "60 min, for rating only", short: "60 min, rating only" },
];
export const DEFAULT_RATING_ONLY: PlayTimeId = "15";
/** What +15 min adds while it plays. */
export const ADD_MINUTES = 15;

/** The paid wins and credits still to earn today, from the day's schedule (server/OWNER_API.md, "Daily rewards"). */
export function rewardsLeft(d: OwnerData): { wins: number; credits: number } {
  const done = d.daily.wins.length;
  let wins = 0, credits = 0;
  for (const s of d.daily.schedule) {
    if (s.toWin === null || s.credits <= 0) continue;
    for (let n = s.fromWin; n <= s.toWin; n++) if (n > done) { wins++; credits += s.credits; }
  }
  return { wins, credits };
}

export interface PlayTimeNow {
  /** The choice in force (while it plays) or ready at Start (the default). */
  choice: PlayTimeId;
  /** Playing (auto-play on), done for today, or ready to start. */
  state: "playing" | "done" | "ready";
  /** While it plays: what's left, in words ("23 min left", "7 paid wins left today: 45 credits"). */
  left: string;
  /** +15 min is offered while it plays (a timed session that hasn't run out). */
  canAdd: boolean;
  /** Today's rewards are done: a session now plays for rating only (no credits), timed only. */
  ratingOnly: boolean;
}

export function playTimeNow(d: OwnerData): PlayTimeNow {
  const ap = d.play.autoPlay, al = ap.allowance;
  const r = rewardsLeft(d);
  const done = ap.dailyRewardsMaxed || ap.stopped?.reason === "dailyRewardsMaxed" || r.wins === 0;
  const rewardsLine = r.wins ? `${r.wins} paid win${r.wins === 1 ? "" : "s"} left today: ${r.credits} credits` : "Every paid win today is in";
  if (ap.on && al && al.state !== "done") {
    const choice = (["15", "30", "60"] as const).find((m) => Number(m) === al.totalMinutes) ?? "60";
    const left = (al.state === "waiting" ? `${al.totalMinutes} min, from its first match` : al.state === "finishing" ? "Time's up: this match plays to the end" : `${al.minutesLeft} min left of ${al.totalMinutes}`);
    return { choice, state: "playing", left, canAdd: al.state !== "finishing", ratingOnly: done };
  }
  if (ap.on) return { choice: "rewards", state: done ? "done" : "playing", left: rewardsLine, canAdd: false, ratingOnly: done };
  return { choice: done ? DEFAULT_RATING_ONLY : DEFAULT_PLAY_TIME, state: done ? "done" : "ready", left: rewardsLine, canAdd: false, ratingOnly: done };
}

/** The choices Start offers now: the four, or after the day's rewards the three for rating only. */
export function startChoices(now: PlayTimeNow) {
  return now.ratingOnly ? RATING_ONLY_CHOICES : PLAY_TIME_CHOICES;
}

/** The small line under Start (a native select: one tap opens the choices, on a phone the system's own list). */
export function startChoiceHtml(d: OwnerData, esc: (s: string) => string): string {
  const now = playTimeNow(d);
  // Ready, or done for today and stopped (Start then plays for rating only). Never while it plays.
  if (now.state === "playing" || (now.state === "done" && d.play.autoPlay.on)) return "";
  const opts = startChoices(now).map((c) => `<option value="${c.id}"${c.id === now.choice ? " selected" : ""}>${esc(c.short)}</option>`).join("");
  return `<label class="ptl" title="How long it plays when you press Start"><span class="vh">Plays</span><select data-playtime aria-label="How long it plays when you press Start">${opts}</select></label>`;
}
