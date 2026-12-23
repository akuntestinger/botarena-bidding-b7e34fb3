// BotArena bidding strategy -- deterministic, stateless, integer-only.
//
// How a bid is chosen (each input line is decided independently; the
// capacity given on the line is authoritative and is never decremented
// locally, so the same line always produces the same output):
//
//   cost = 3 * size            (production cost, 3 points per unit)
//   S    = ceiling - cost      (surplus available above cost)
//   r    = 31 - order          (orders remaining, including this one)
//
//   PASS if size > capacity or ceiling <= cost (no valid bid exists).
//
//   Scarcity threshold T (minimum surplus per unit worth spending
//   capacity on), based on how much capacity is left relative to the
//   orders still to come:
//     r == 1 or capacity >= 5*r  -> T = 0  (capacity is plentiful / last
//                                           order: take any profit)
//     capacity > 2*r             -> T = 1
//     capacity > r               -> T = 2
//     2*capacity > r             -> T = 3
//     otherwise                  -> T = 4  (capacity is scarce: only bid
//                                           on high-surplus orders)
//   PASS if S < T * size.
//
//   Margin M above cost: at least ~1.5 points per unit, at least a
//   quarter of the surplus, but never so much that the bid reaches the
//   ceiling (leaving headroom to undercut a ceiling-level opponent):
//     M = min( max(ceil(3*size/2), ceil(S/4)), max(1, S-1) )
//
//   Seat 1 bids cost + M. Seat 2 bids one point less (floor cost + 1):
//   ties are decided by fixed seat priority and every order is replayed
//   with seats swapped, so shaving one point from seat 2 wins the
//   mirror-image tie against an identical strategy at minimal cost.
//
//   Final guard: any bid that is not strictly above cost, exceeds the
//   ceiling, or exceeds capacity is replaced by "pass".
//
// No randomness, clock, network, or cross-line state is used, so the
// output is byte-identical across runs for identical input.

const { readdirSync, readFileSync, writeFileSync, mkdirSync, chmodSync } =
  process.getBuiltinModule("node:fs");
const { join } = process.getBuiltinModule("node:path");

function ceilDiv(a, b) {
  return Math.floor((a + b - 1) / b);
}

// Returns the bid for one line, or null for "pass".
function decide(order, size, ceiling, capacity, seat) {
  const cost = 3 * size;
  const S = ceiling - cost;
  const r = 31 - order;

  if (size > capacity || ceiling <= cost) return null;

  let T;
  if (r === 1 || capacity >= 5 * r) T = 0;
  else if (capacity > 2 * r) T = 1;
  else if (capacity > r) T = 2;
  else if (2 * capacity > r) T = 3;
  else T = 4;

  if (S < T * size) return null;

  const M = Math.min(
    Math.max(ceilDiv(3 * size, 2), ceilDiv(S, 4)),
    Math.max(1, S - 1),
  );

  const bid = seat === 1 ? cost + M : Math.max(cost + 1, cost + M - 1);

  if (bid <= cost || bid > ceiling || size > capacity) return null;
  return bid;
}

function decideLine(line) {
  const parts = line.trim().split(/\s+/);
  if (parts.length !== 5) return "pass";
  const nums = parts.map((p) => (/^-?\d+$/.test(p) ? Number(p) : NaN));
  const [order, size, ceiling, capacity, seat] = nums;
  if (
    !nums.every((n) => Number.isInteger(n)) ||
    order < 1 || order > 30 ||
    size < 1 || size > 5 ||
    ceiling < 0 ||
    capacity < 0 ||
    (seat !== 1 && seat !== 2)
  ) {
    return "pass";
  }
  const bid = decide(order, size, ceiling, capacity, seat);
  return bid === null ? "pass" : String(bid);
}

function main() {
  const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

  let entries;
  try {
    entries = readdirSync(inputDir).filter((f) => f.endsWith(".in")).sort();
  } catch {
    return; // No input directory: nothing to do.
  }
  if (entries.length === 0) return;

  const inputName = entries[0];
  const id = inputName.slice(0, -".in".length);

  let text;
  try {
    text = readFileSync(join(inputDir, inputName), "utf8");
  } catch {
    return;
  }

  const lines = text.split(/\r?\n/);
  const n = /^\s*\d+\s*$/.test(lines[0] ?? "") ? Number(lines[0]) : 0;

  const out = [];
  for (let i = 0; i < n; i++) {
    const line = lines[i + 1];
    out.push(line === undefined ? "pass" : decideLine(line));
  }

  mkdirSync(outputDir, { recursive: true });
  const outputPath = join(outputDir, `${id}.out`);
  writeFileSync(outputPath, out.length > 0 ? out.join("\n") + "\n" : "");
  try {
    chmodSync(outputPath, 0o644);
  } catch {
    // Permissions on the output file are best-effort only.
  }
}

main();
