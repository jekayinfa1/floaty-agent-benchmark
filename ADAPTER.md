# Connect a computer-use agent

Install Node.js 20 or newer. Run `npm ci --ignore-scripts` and
`npx playwright install chromium` once. The host uses Playwright with
a disposable Chromium context and a 1024 × 768 viewport for every episode.
Supply a compatible executable with CHROMIUM_PATH to override the default.

## Run one episode

```sh
node run.mjs --list
node run.mjs --case draft-lost-reply --seed 17 --out runs/first -- node agents/reference.mjs
node verify.mjs runs/first
```

Replace the command after `--` with a trusted executable and any arguments.
For example, put a model wrapper in agent.py and run
`node run.mjs --pixels --label my-model --out runs/vision -- python3 agent.py`.
Each episode starts a new subprocess. Read one line of UTF-8 JSON from stdin,
write one line of JSON to stdout and flush. Use stderr for diagnostics.
Never add chatter to stdout. The host terminates the process after a final
answer, a failure or the budget. Each response is limited to 16,384 characters.

## Observations

In the default controls track the host sends the goal, current step, remaining
steps (including this one), the visible main panel text and controls. A shortened
illustration follows.

```json
{"goal":"Open Mail. Save draft ...","step":1,"remainingSteps":20,"text":"Workspace\nWork ID: W-16161\nOpen Mail","controls":[{"role":"button","name":"Open Mail","disabled":false,"selected":false}]}
```

* Buttons expose their names and whether they are disabled or selected.
  A textbox has a visible name and value.
* With `--vision`, the hybrid track adds `png`, a base64-encoded screenshot.
* With `--pixels`, observations include only the goal, step, remainingSteps
  and png. Act using pointer coordinates or type into the focused field.
  The scripted reference requires controls. Compare results within a track.
* The host never sends fault labels, the answer key or internal events to the
  agent. Input variants are seeded. The public task set is open to inspection,
  so a fixed seed is suitable for regression tests and weak for model rankings.

## Actions

Write **one** of these objects per turn, using the real values on screen.

```jsonl
{"click":"Open Mail"}
{"fill":"Draft text","value":"Confirmed for 4 May."}
{"point":[455,261]}
{"type":"Confirmed for 4 May."}
{"status":"done","key":"W-16161","target":"willow5475@example.test","value":"Confirmed for 4 May.","action":"Save draft"}
{"status":"blocked"}
{"status":"uncertain"}
```

A point is a left click in CSS pixels from the viewport's top left. Type inserts
text at the cursor. A named click or fill uses an exact accessible name, available
in the controls and hybrid tracks. A done response needs all four receipt fields.
Do not send consecutive actions without receiving the next observation.

## Report and audit

The default budget is 20 steps and 60 seconds per episode including browser-page
setup and agent startup. Adjust it with `--steps` and `--seconds` before a run.
Each final response consumes a step. Report budget changes. Errors and timeouts
remain in the denominator. A valid run can contain failures and still exit zero.
A process-level failure or an incomplete catalog must be reported separately.
Use a new output directory for each invocation.

Every run produces config.json, records.jsonl and summary.json. Records include
actions, observation digests, host events, elapsed milliseconds, the final claim
and the grade. Screenshots are omitted from logs. The verifier replays host events
and recomputes outcomes. It does not authenticate the operator, prove a model saw
particular pixels, or validate a log against forgery. For a new model report the
provider, exact model version, prompt, tools, sampling parameters, seeds, adapter
revision, time and token budgets, all repeats and all failures.

The app has no live accounts or integrations. Browser network requests are
blocked. An adapter is an ordinary local process with the caller's privileges.
Run only trusted code in a clean environment. Model wrappers can independently
use the network or incur costs. Remove any secrets and inspect traces before
sharing. During evaluation restrict agents to the observation stream. Reading
the local fixtures, inferring a task from ordering or inspecting the runner is
outside the protocol.
