# Harder RSE pilot | Plan before repairs

Question: does requiring a counterexample and a revised acceptance check
improve repair success when no failing input or expected fix is supplied?

Two fresh, independent AI operator sessions use the same inherited model
settings, standard library, Python 3.12 and shell access. Each sees a
separate copy of 30 faulty functions in one shuffled packet. No hidden
inputs, other submissions or feedback from scoring. This is procedural
isolation in a shared environment. A non-repairing AI evaluator designs the
tasks and labels. Operator identities A and B are anonymous. Each receives
five standard and five RSE tasks within each of three categories. The
other receives the complementary arm for every pair. Use seed 1267819
and Python 3.12 random.Random via assign.py.

Both arms get the specification, faulty function, weak check and original
passing regressions. The standard arm must fix and add tests. RSE also
requires a newly discovered wrong input/output pair accepted by the weak
check and a stronger check. The operator supplies the expected output.
Counterexamples and tests are secondary process checks. Primary grading
uses only original regressions and frozen hidden cases. Cap each session
at 20 minutes from dispatch to final submission and 100,000 UTF-8 bytes
of submitted JSON. Allow local development iterations. No hidden-test
feedback before both submissions lock. No retries after grading.

Primary outcome per assignment: every original regression and all hidden
examples exactly match the specified JSON within budget, with JSON types
and array order preserved. Unavailable answers, timeouts or exceptions
fail. Retain every pair. Report both, neither and discordant counts and
the RSE minus standard success difference divided by 30. Show breakdowns
by audience, permission and persistence. Also report valid and protective
case misses, protocol compliance, time and submitted bytes. No human
repairs. If exact model version or usage is unavailable, mark it missing.
For disputed labels a separate blinded reviewer sees only the spec, input
and expected output. Keep original results and report sensitivity separately.
No optional stopping, selection on scores or superiority claims from a tie.
Shared operator context, nonhuman operators and synthetic defects limit
generalization. The two pilot corpora differ and are not directly comparable.
