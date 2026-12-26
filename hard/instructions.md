# Harder repair session

Work in packet order, using Python 3.12 and the standard library. Each task
is a separate pure function def apply(x) processing JSON inputs to JSON
outputs. Repair it to match the stated specification. The weak expression
uses x for input and y for actual output. Regressions are [input,expected]
pairs. Every original regression is fixed and must keep passing. Do not
hardcode examples or alter the supplied checker.

* standard: Repair the function and add one or more exact regression tests.
* rse: Before repairing, construct a new input that makes the faulty function
  return an incorrect result that passes its weak check. Save challenge as
  [input,actual_bad_output,expected_good_output]. Write a revised check
  as a Python expression using x and y that accepts the expected output
  and rejects the bad output. Then repair the function and add tests.

Return answers.json as a JSON object keyed by the supplied task IDs. Each value
contains "source" (complete replacement Python source string) and "tests"
(array of at least one new [input, expected] pair). For RSE also include
"challenge" and "revised" before "source". Use compact JSON. You can run
python3 operator_check.py for local feedback. The visible checker compares
against the examples you write and existing regression tests.

No solution may call external services, inspect files or change shared state.
Use only the assigned directory, no reference to other operators, other
solutions or held-out tests. Do not send messages or use the network.
