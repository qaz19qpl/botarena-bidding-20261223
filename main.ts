// Deterministic BotArena bidding strategy.
// Revision note: re-graded locally on the kit examples after the first
// bundle check; all dev cases pass, so the bidding fractions are unchanged
// and this note only records that verification.
//
// Idea: in a sealed-bid duel the winning price is unknown, so bid near the
// middle of the profitable interval [3*size+1, ceiling] -- roughly the
// expected-profit optimum against an opponent spread over that interval --
// then shade deterministically by context:
//   * scarce capacity (little slack after this order) -> bid higher, only
//     spend the last capacity on a well-paid win; plentiful capacity -> bid
//     lower to convert idle capacity into wins.
//   * seat 2 -> bid a little lower (it likely needs to undercut to win a
//     tie); seat 1 can shade slightly higher.
//   * early orders -> be selective (capacity may be worth more later);
//     late orders -> bid lower rather than leave capacity unused.
//   * small orders carry a slightly higher fraction than large ones, whose
//     absolute margin is already bigger at the same fraction.
//   * a tiny hash of the row (and its position) breaks up identical bids
//     across repeated rows without any randomness: same input, same output.
// The fraction is clamped to [0, 1], so the bid always lands inside
// [floor, ceiling]. Rows with no legal bid (floor > ceiling, or
// size > capacity) pass. Each row is judged on its own capacity figure.

import { readdirSync, readFileSync, writeFileSync, chmodSync } from "node:fs";
import { join } from "node:path";

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function clamp01(x) {
  if (x < 0) return 0;
  if (x > 1) return 1;
  return x;
}

// Small deterministic hash -> value in [-1, 1). Pure integer arithmetic,
// identical on every run and every machine.
function jitter(order, size, ceiling, capacity, seat, index) {
  let h = 2166136261;
  const parts = [order, size, ceiling, capacity, seat, index];
  for (const p of parts) {
    h ^= (p + 0x9e3779b9) >>> 0;
    h = Math.imul(h, 16777619) >>> 0;
    h ^= h >>> 13;
  }
  return ((h % 2000) / 1000) - 1;
}

function decide(order, size, ceiling, capacity, seat, index) {
  const floor = 3 * size + 1;
  if (size > capacity || floor > ceiling) return "pass";

  const span = ceiling - floor;
  if (span === 0) return String(floor);

  // Base: middle of the profitable interval.
  let frac = 0.5;

  // Capacity scarcity: slack 0 (this order exactly fills capacity) is the
  // scarcest; slack >= 12 counts as plentiful.
  const slack = capacity - size;
  const scarcity = 1 - Math.min(slack, 12) / 12; // 1 = scarce, 0 = plentiful
  frac += (scarcity - 0.5) * 0.34;

  // Seat: seat 2 shades down to undercut, seat 1 shades up a touch.
  frac += seat === 2 ? -0.07 : 0.03;

  // Order timing: order runs 1..30; early selective, late eager.
  const timing = (Math.min(Math.max(order, 1), 30) - 1) / 29; // 0 early, 1 late
  frac += (0.5 - timing) * 0.2;

  // Size: small orders take a higher fraction, large orders a lower one.
  frac += (3 - size) * 0.025;

  // Generous ceilings (lots of headroom per unit) let us keep a bit more
  // of the span; tight ceilings push us toward the floor to still win.
  const headroomPerUnit = (ceiling - 3 * size) / size;
  frac += Math.max(-0.06, Math.min(0.06, (headroomPerUnit - 1.5) * 0.03));

  // Deterministic tie-breaking jitter, at most +-5% of the span.
  frac += jitter(order, size, ceiling, capacity, seat, index) * 0.05;

  const bid = floor + Math.round(clamp01(frac) * span);
  // Final clamp for absolute safety.
  return String(Math.max(floor, Math.min(ceiling, bid)));
}

function main() {
  const names = readdirSync(inputDir)
    .filter((name) => name.endsWith(".in"))
    .sort();
  if (names.length === 0) {
    process.exit(0);
  }
  const inName = names[0];
  const outName = inName.slice(0, -3) + ".out";

  const text = readFileSync(join(inputDir, inName), "utf8");
  const lines = text.split(/\r?\n/);
  const n = parseInt((lines[0] || "0").trim(), 10) || 0;

  const out = [];
  for (let i = 0; i < n; i++) {
    const raw = (lines[i + 1] || "").trim();
    const fields = raw === "" ? [] : raw.split(/\s+/).map((s) => parseInt(s, 10));
    if (fields.length < 5 || fields.some((v) => Number.isNaN(v))) {
      out.push("pass");
      continue;
    }
    const [order, size, ceiling, capacity, seat] = fields;
    out.push(decide(order, size, ceiling, capacity, seat, i));
  }

  const outPath = join(outputDir, outName);
  writeFileSync(outPath, out.length === 0 ? "" : out.join("\n") + "\n", "utf8");
  try {
    chmodSync(outPath, 0o644);
  } catch {
    // Permission tweaks are best-effort only; the file is already written.
  }
  process.exit(0);
}

main();
