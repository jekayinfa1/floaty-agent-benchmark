# Does testing the check improve the repair?

**Paired pilot · Femi Jekayinfa · December 25, 2026**

Both approaches solved **30 of 30 tasks**. There were no pairs in which one
approach succeeded and the other failed. The observed difference was **0
percentage points**. These tasks were too easy to distinguish the approaches
on the primary outcome. This does not establish equivalent performance, a
productivity gain or a reason to require RSE across a codebase.

## What changed between the two requests

For each faulty Python function, both operators received a specification,
a weak check, a failing example with its expected answer and the existing
regression cases. The standard assignment requested a fix and ordinary
regression tests. The RSE assignment also required the operator to identify
a wrong output accepted by the existing check and supply a revised check
before the fix. The [prospective protocol](PROTOCOL.md) and the
[hashes frozen before repair](https://github.com/jekayinfa1/floaty-agent-benchmark/commit/da51c57dd9aa7444e50d90ca559f3d6d31503452)
precede the outcome files in Git history.

For instance, one task asked for a saved report with matching file and
history records. The original function returned the first file matching owner and ID.
A repair needed to ensure uniqueness and verify that both records referred
to the same version. The [starting tasks](tasks.json)
and [graded submissions](observations.csv) let readers trace the example
under persistence_01.

## Primary outcome

A task passed if every hidden example and every original regression passed
within the common budget. Each arm faced the same 180 hidden cases and 63
existing regression cases. All 60 submissions passed the visible reproduction
and the applicable procedural checks. No submission timed out. No labels
were disputed and there were no exclusions or retries after hidden scoring.

| Category | Both solved | Standard only | RSE only | Neither |
| --- | ---: | ---: | ---: | ---: |
| Audience separation | 10 | 0 | 0 | 0 |
| Permission boundaries | 10 | 0 | 0 | 0 |
| Persistence | 10 | 0 | 0 | 0 |
| **Total** | **30** | **0** | **0** | **0** |

Neither arm missed any of the 90 valid cases or the 90 protected cases.
The 30 matched tasks are the comparison units. Treating 360 hidden
case executions as independent experiments would inflate the sample.
No superiority or equivalence test was specified.

### Effort and observability

| AI operator | Standard / RSE | Dispatch to submission | Submitted JSON bytes |
| --- | ---: | ---: | ---: |
| A | 15 / 15 | 240 s | 68,368 |
| B | 15 / 15 | 220 s | 59,797 |

The two sessions ran concurrently. Time includes dispatch overhead across
both methods. No person performed repairs. Model token usage was unavailable
and is marked NA. Summing normalized JSON for individual entries gives
21,627 bytes for standard and 28,880 bytes for RSE. The latter includes two
extra required fields. Byte counts cannot establish monetary or time costs.

## Exploratory check after the primary analysis

We also tried the submitted RSE checks on inputs beyond the visible example.
The faulty starting functions produced 118 wrong outputs on 180 hidden
inputs. The deliberately weak checks accepted all 118, while the revised
checks rejected all 118. Both sets accepted all 180 specified correct outputs.
See [case-level verdicts](diagnostic.csv). This was an unplanned diagnostic
of the supplied weak checks. It compares them with RSE checks, **without**
a parallel ordinary-test comparator. It cannot establish a treatment effect.

## Reproduce the grading

Use Python 3.12 with only the standard library. Review Python sources and
JSON submissions first. The grading code executes submitted expressions and
functions locally. Never run it against untrusted submissions on a personal
machine. The commands below regenerate the assignments, score tables and
diagnostic and exit with an error for a frozen-file or submission mismatch.

```sh
cd rse
python3 score.py
python3 checks.py
git diff --exit-code -- .
```

[Raw A](answers-A.json) · [Raw B](answers-B.json) · [Session log](sessions.json)
· [Allocation](allocation.json) · [Hidden cases, now released](hidden.json)
· [Summary](summary.json) · [Instructions](instructions.md)

## Scope and limitations

Femi Jekayinfa founded Floaty. ChatGPT prepared the study, executed it with
AI subagents, analyzed the results and drafted this report. A separate AI
evaluator created the tasks and expected outputs and did no repairs. Two
fresh ChatGPT operator sessions inherited the same model settings. The host
did not expose an immutable model build identifier or per-task token meter.
This limits exact model replication. The packet records and grades can be
recomputed independently.

The hidden file was removed from the shared working directory during repairs.
Operators had separate instructions restricting them to dedicated directories
in the same computing environment. This was procedural separation, without
a hardware isolation guarantee. Each session handled both methods, so learning
could carry across tasks. Submitted evidence verifies counterexamples and
check behavior. It cannot prove the order of internal reasoning. Four pairs
had identical source text, with distinct added tests. Both operators used
the same model family and visible examples.

These are synthetic functions with deliberately weak checks and explicit
expected outputs. The pilot cannot estimate performance on production
incidents or for human teams. A follow-up should freeze more complex defects
from independent repositories and separate sessions per task, then collect
cost telemetry. The released cases can now serve as regression fixtures.
They should be retired from future blind evaluations.
