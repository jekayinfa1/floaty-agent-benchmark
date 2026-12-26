# Earlier Setapp channel attempts

The [initial design](../../DESIGN.md) specified separate runs for regular Floaty and the Setapp channel. During collection, after partial results were visible, the project owner clarified that the two channels represented one product. The main comparison uses the regular channel alone. It never substitutes a Setapp success for a regular failure. This archive preserves every Setapp attempt and the change in reporting scope. No Setapp records enter the main comparison or the shared subset.

The Setapp run had already stopped when the service reported exhaustion of its included allowance on the sixth step of `route-normal`. In that episode the simulator recorded one write and received no final answer. The other miss was `draft-before-write`, where the agent returned to History after **Try again** and reported blocked. Seventeen episodes passed and two failed. The remaining five were never started. There is no full-suite score.

The authenticated Setapp channel was checked for active membership on the same production release as regular Floaty. As with the direct channel, requests were text-only, free-only and used ghost mode with execution and Reach disabled. These observations cannot establish whether underlying routing or service limits were identical.

[Records](records.jsonl) · [Summary of attempts](summary.json) · [Meter](meter.json) · [Configuration](config.json)

From the repository root, `node study/replay.mjs setapp` checks the recorded actions offline. `node study/metrics.mjs` also verifies this archive.
