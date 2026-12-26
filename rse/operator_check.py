"""Visible material only. Work on trusted, local patches in one session."""
import copy, json, pathlib, sys
root = pathlib.Path(__file__).resolve().parent

def canonical(v):
    return json.dumps(v, sort_keys=True, allow_nan=False, ensure_ascii=False)

def execute(source, x):
    ns = {}
    exec(source, ns)
    return ns['apply'](copy.deepcopy(x))

def visible(task, answer):
    # Each added regression is an exact input / expected-output pair.
    # A challenge is a bad output admitted by the old check on the given input.
    original, replacement = task['source'], answer['source']
    x, target = task['repro']
    errors = []
    if task['arm'] == 'rse':
        z = answer['challenge']
        y = execute(original, x)
        if canonical(y) != canonical(z) or canonical(z) == canonical(target):
            errors.append('wrong counterexample')
        if not eval(task['weak'], dict(x=copy.deepcopy(x), y=copy.deepcopy(z))):
            errors.append('old check did not admit proposed counterexample')
        # The revised acceptance check must reject the observed bad result, accept
        # the known good result, and also accept the result of the actual repair.
        for out, verdict in [(z, False), (target, True), (execute(replacement, x), True)]:
            if bool(eval(answer['revised'],dict(x=copy.deepcopy(x), y=copy.deepcopy(out)))) != verdict:
                errors.append('revised verdict incorrect')
    if not answer['tests']:
        errors.append('missing new regression')
    for arg, want in [*task['regression'], task['repro'], *answer['tests']]:
        if canonical(execute(replacement, arg)) != canonical(want):
            errors.append(['example failed', arg])
    return errors

if __name__ == '__main__':
    answers = json.loads((root/'answers.json').read_text())
    packet = json.loads((root/'packet.json').read_text())
    failures = 0
    for task in packet:
        try:
            errors = visible(task, answers[task['id']])
        except Exception as exc:
            errors = [str(exc)]
        if errors:
            failures += 1
            print(task['id'],errors)
    print(len(packet)-failures,'passed of',len(packet))
    sys.exit(int(failures > 0))
