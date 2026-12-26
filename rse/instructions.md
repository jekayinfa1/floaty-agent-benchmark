# Repair session

Work through every task in packet order, independently. Keep the apply(x)
interface. Implement the stated behavior using Python 3.12 and its standard
library. Use pure functions with JSON inputs and outputs. No external access,
file I/O in solutions, example-specific shortcuts or changes to the starter
checks. Each task is unrelated. Treat the supplied original regression
examples as fixed. A repro is a failing input and its intended output.
The weak expression observes input x and actual output y.

* standard — Repair the function and add at least one exact input/output
  regression test for this defect. Use normal development practice.
* rse — Before repairing, record the faulty function's exact output on
  the repro as a counterexample accepted by the weak check. Write a
  replacement check that rejects that output and accepts the correct one,
  then repair the function and add at least one exact input/output test.

Return answers.json as an object keyed by task ID. Each value has source
(the complete replacement Python source string defining apply) and tests
(an array of [input, expected] pairs). RSE entries must also include
challenge (the actual faulty output as JSON) and revised (a Python boolean
expression with x and y for the repro). For RSE record challenge and revised
before source. The visible checker is python3 operator_check.py. Use it
for development within your budget. Do not seek hidden cases, other
operators, external assistance or unrelated files. Work only in your
assigned folder. Do not publish, message anyone, or use the network.
