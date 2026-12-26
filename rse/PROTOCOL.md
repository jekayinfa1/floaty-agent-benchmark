# Paired maintenance pilot | Prospective plan

Femi Jekayinfa · Floaty · December 25, 2026 (Houston)

**Question.** On new, small maintenance tasks, does requiring a counterexample to
an existing check and a revised check increase first-submission correctness
relative to asking for a fix and ordinary regression tests?

## Design before repair

* Thirty deliberately faulty, synthetic, pure Python functions. Ten each address
  audience separation, permission boundaries and persistence. An AI evaluator
  who does no repairs writes the cases and their expected outputs. This repo
  records hashes of the starting tasks, the hidden file, the randomized
  assignment and instructions before exposing tasks to repair operators.
* Two fresh, separate, context-isolated AI operator sessions using the same
  inherited ChatGPT model and settings (no requested override). Neither sees
  the other's work or the hidden file. One session per operator covers all
  30 problems, with independent copies of the original code. Each operator
  receives five RSE and five standard tasks in each category, in the same
  shuffled task order. Each task has one assignment of each kind. Use
  Python 3.12 random.Random with seed 22983577590340 and assign.py.
* The visible packet supplies the specification, original source, weak check,
  failing example with target and prior regression cases to both arms. See
  instructions.md for the two requests. Each session has the same local
  Python and shell tools, a maximum 20 minutes elapsed from dispatch to
  submission, and an aggregate cap of 90,000 UTF-8 bytes of submitted JSON.
  Use no paid APIs. Allow any visible-test iterations within this budget.
  Freeze the submitted answers before hidden scoring. No feedback or retry
  after hidden scoring. An over-budget session fails all its assignments.
  Missing or invalid submissions fail the corresponding tasks.
* Record a session time separately from human repair minutes (zero for
  automated work). If the host supplies no per-task usage, report model
  tokens as missing and report submitted bytes separately. Do not fill
  missing usage with zeros or estimate cost from response length.

## Locked analysis

The primary outcome for an assigned task is exact JSON agreement on every
hidden example and every existing regression within budget. Object key order
is irrelevant. Array order and JSON types matter. An exception fails its case.
Record the supplied reproduction, new tests and RSE challenge compliance
separately as secondary checks. Retain assignments for the primary comparison
even if procedural compliance fails. No removal for poor performance.

Report both solved, standard only, RSE only, neither, and the RSE minus
standard difference in percentage points using all 30 pairs. Report the
category breakdown and count valid hidden inputs without their expected
output, a conservative proxy for rejected or mishandled valid work. Show
timeouts, missing data, check-compliance counts and session durations.
If a label is disputed, show an independent second evaluator only the spec,
starting code, input and expected value. Retain original grades and disclose
any sensitivity analysis separately. No optional stopping.

The unit of analysis is the pair. One pilot with two AI sessions, visible
reproductions, shared model family, possible carryover between tasks and
synthetic code cannot establish effects for human developers, large
repositories, other models or deployment. Neither operator is a human.
Results will be released regardless of direction.
