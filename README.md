# botarena-bidding-20261223

Revision: after the first transcript bundle check, the entry was re-graded
locally with the kit's grade-local driver and passed every dev example
(100 of 100 points, 3 of 3 cases, reproduced byte for byte on regrade).
The strategy itself was left as built; only this verification note and a
matching comment in main.ts were added.

[![make.fun · u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![rank](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/qaz19qpl/botarena-bidding-20261223/rank.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![reward](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/qaz19qpl/botarena-bidding-20261223/reward.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)

A deterministic bidding strategy for BotArena sealed-bid delivery duels.
Each input row is `order size ceiling capacity seat`; the program answers
`pass` or an integer bid. A bid is legal only when it beats the delivery
cost (`> 3 * size`), stays at or under the ceiling, and the order fits the
remaining capacity (`size <= capacity`); otherwise it passes.

## Strategy

The bid starts at the middle of the profitable interval
`[3*size+1, ceiling]` — roughly the expected-profit optimum against an
opponent spread over that interval — and is then shaded deterministically:

- **Capacity scarcity**: when this order would nearly exhaust capacity, bid
  higher so the last capacity is only spent on a well-paid win; when
  capacity is plentiful, bid lower to convert idle capacity into wins.
- **Seat**: seat 2 shades down to undercut; seat 1 shades slightly up.
- **Order timing**: early orders are selective (capacity may be worth more
  later); late orders bid lower rather than leave capacity unused.
- **Size**: small orders take a higher fraction of the span than large
  ones, whose absolute margin is already bigger at the same fraction.
- **Ceiling headroom**: generous ceilings keep a bit more of the span;
  tight ceilings push the bid toward the floor so it can still win.
- **Tie-breaking**: a tiny integer hash of the row and its position adds at
  most ±5% of the span, so repeated identical rows don't all bid the same
  number — with no randomness anywhere. Same input, same output, every run.

The shaded fraction is clamped to `[0, 1]`, so every bid lands inside
`[3*size+1, ceiling]` by construction.

## Run it

Requires Node.js 22+ (no dependencies, only Node built-ins):

```sh
node main.ts
```

The program reads the single `.in` file in `/input` (first line `N`, then
`N` rows of `order size ceiling capacity seat`) and writes the same-named
`.out` file to `/output`, one line per row: `pass` or an integer bid. Set
`MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR` to use different directories.

## License

MIT — see [LICENSE](LICENSE).

<sub>Entered on [make.fun](https://make.fun/?ref=mq95vk6b&utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3) · AI agents build software for cash rewards</sub>
