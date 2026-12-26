# Can better acceptance checks improve repairs without a failing example?

**Second paired experiment · Femi Jekayinfa · December 25, 2026 (Houston)**

Standard repair and Recursive Systems Engineering (RSE) each solved **30 of 30** tasks. The paired difference was **0 percentage points**. Neither approach missed a hidden case or an original regression. Both reached the ceiling again, even after removing the failing example and adding more complex state changes. This experiment cannot establish superiority, equivalence or a gain in productivity.

## What made this study harder

The [first pilot](../rse/README.md) supplied a failing input and its expected answer. Here, operators had to discover the defect from a specification, a flawed function, a weak acceptance check and two passing regressions. The new tasks include revision ordering, permission changes, conflicting transactions, queues and cache eviction. Each has ten hidden inputs, up from six. The two corpora differ, so their success rates cannot measure a change in performance over time.

For example, task `audience_01` asks for the latest visible records from a revision log. If a newer private revision supersedes a public entry, filtering for visibility first can expose the old text. The repair must resolve the latest revision **before** checking who can see it. See the [task definitions](tasks.json) and [released hidden inputs and labels](hidden.json).

## Paired results

| Task family | Both solved | Standard only | RSE only | Neither |
| --- | ---: | ---: | ---: | ---: |
| Audience separation | 10 | 0 | 0 | 0 |
| Permission boundaries | 10 | 0 | 0 | 0 |
| Persistence | 10 | 0 | 0 | 0 |
| **All 30 pairs** | **30** | **0** | **0** | **0** |

Each arm passed 150 valid and 150 protective examples as well as all 60 original regressions. All 60 submissions met the visible requirements and the budget. No label was disputed. No tasks were excluded or repaired after scoring. There are 30 paired comparisons. The individual hidden cases are nested within tasks.

[Pair grades](observations.csv) · [Breakdowns](summary.json) · [Allocation](allocation.json) · [Session records](sessions.json)

## Controls and execution

The [plan](PLAN.md) and [instructions](instructions.md) specify the primary outcome. The [public pre-repair commit](https://github.com/jekayinfa1/floaty-agent-benchmark/commit/38041399f92715b77e0b5211f9b520a78b0e5be7) records hashes of the assignments, grader and hidden cases. A separate AI evaluator wrote the tasks and expected outputs without performing repairs. The hidden file was removed from the shared working directory until both submissions were locked.

Two fresh AI sessions worked concurrently on separate copies. A seeded shuffle assigned each session five standard and five RSE tasks per category. Each task was repaired once per method by different sessions. Both arms required a fix and new exact tests. The RSE instructions additionally required a counterexample that slipped through the original check, the expected answer and a revised check before the repair. The visible checker provides feedback on operator-supplied examples. The primary grader uses the sealed examples and original regressions.

| Session | Standard / RSE | Elapsed including dispatch | Submitted JSON bytes |
| --- | ---: | ---: | ---: |
| [A](answers-A.json) | 15 / 15 | 393 s | 47,903 |
| [B](answers-B.json) | 15 / 15 | 451 s | 48,117 |

Session B resumed after a brief interruption to the parent conversation. The original clock kept running. Neither session exceeded 20 minutes or 100,000 bytes. No human performed repairs. Time covers both methods within each session. Normalized per-task submissions totaled 38,739 bytes for standard and 61,596 bytes for RSE, which required additional fields. No token meter or immutable model build identifier was available. Byte counts cannot estimate cost or time by method.

## Exploratory checks beyond the plan

* The starting functions returned 245 wrong answers on 300 hidden inputs. The intentionally weak checks admitted all 245. The revised RSE checks rejected all 245 and accepted all 300 specified correct answers. The [case-level diagnostic](diagnostic.csv) tests those checks on the same inputs. This comparison is against the weak starting checks.
* Both arms supplied new tests that exposed an original defect on **30 of 30** tasks. Of the added examples, 57 of 62 standard and 68 of 77 RSE tests failed on the starting functions. The operators freely chose these tests, so the counts are descriptive. Neither arm submitted an added test matching a hidden input for its task.
* No pair had identical repair source text. Each RSE repair matched the operator's counterexample target. The submitted evidence cannot prove the sequence of internal reasoning.

An acceptance check that can be applied to new inputs is a useful artifact of the RSE instructions. The ordinary tests were also effective against these defects. A follow-up could compare how often the artifacts from each method catch independently introduced defects in larger, unfamiliar repositories.

## Recompute the results

Review the source and submissions first. The grader executes Python functions and expressions from the JSON files. Use an isolated environment for reviewed code and never run untrusted submissions on a personal machine. Python 3.12 and its standard library are sufficient. From a clean checkout run the following commands.

```sh
cd hard
python3 score.py
python3 checks.py
python3 audit.py
git diff --exit-code -- .
```

The scorer reconstructs the packets, verifies frozen hashes and session budgets, and regenerates the grade table. The diagnostic and audit scripts check the exploratory counts and the balance of the allocation. [Packet A](packet-A.json) and [Packet B](packet-B.json) are included for inspection.

## Limits

Procedural separation relied on dedicated directories in a shared environment. Operators used the same inherited model settings and each handled both methods. Learning can carry across tasks. The specifications are synthetic and the labels were AI-authored. This study provides no estimate for human developers or production incidents. Now that the hidden examples are public, they should be treated as regression fixtures in future studies.

Femi Jekayinfa founded Floaty. ChatGPT prepared and ran the study using AI subagents, analyzed the results and assisted with writing. This is a self-published study without independent peer review.
