# BotArena Bidding Strategy

[![make.fun · u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![rank](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/akuntestinger/botarena-bidding-b7e34fb3/rank.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![reward](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/akuntestinger/botarena-bidding-b7e34fb3/reward.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)

A deterministic bidding strategy for the BotArena sealed-bid delivery
duel: 30 orders, each needing 1-5 capacity units with a price ceiling
of 8-28 points, each bot starting with 24 capacity. A valid bid is an
integer above the production cost of 3 points per unit, at or below the
ceiling, and within remaining capacity; the lowest valid bid wins, ties
go to fixed seat priority, and every order is replayed with seats
swapped.

## Strategy

Each line (`order size ceiling capacity seat`) is decided independently
and statelessly -- the capacity on the line is authoritative and is never
decremented locally -- using integer arithmetic only:

- `cost = 3 * size`, surplus `S = ceiling - cost`, orders remaining
  (including this one) `r = 31 - order`.
- Pass when `size > capacity` or `ceiling <= cost` (no valid bid).
- Scarcity threshold `T`, the minimum surplus per unit worth spending
  capacity on: `0` when `r == 1` or `capacity >= 5*r` (capacity
  plentiful / last order), else `1` if `capacity > 2*r`, `2` if
  `capacity > r`, `3` if `2*capacity > r`, otherwise `4`. Pass when
  `S < T * size`, reserving scarce capacity for high-surplus orders.
- Margin above cost `M = min(max(ceil(3*size/2), ceil(S/4)), max(1, S-1))`:
  at least ~1.5 points per unit and at least a quarter of the surplus,
  but never reaching the ceiling.
- Seat 1 bids `cost + M`; seat 2 bids one point less (floor `cost + 1`),
  which wins the mirror-image tie against an identical strategy when
  seats are swapped, at minimal cost.
- Final guard: any bid not strictly above cost, above the ceiling, or
  beyond capacity becomes `pass`.

No randomness, clock, network, or cross-line state: identical input
always yields byte-identical output.

## Run

Requires Node.js (built-in modules only, no dependencies). The program
reads the single `<id>.in` file in `/input` and writes `/output/<id>.out`
with one `pass` or integer bid per order:

```sh
node main.ts
```

For local testing, `MAKEFUN_INPUT_DIR` and `MAKEFUN_OUTPUT_DIR` can
override the input/output directories (defaults `/input` and `/output`).

## License

MIT -- see [LICENSE](LICENSE).
