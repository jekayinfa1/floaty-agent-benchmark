"""Additional checks for the released harder pilot, using the standard library."""
import json, csv, hashlib
from collections import Counter
from score import load, root, require
from operator_check import canonical, execute

def main():
    frozen = (root / 'freeze.sha256').read_text().splitlines()
    for line in frozen:
        digest, name = line.split('  ')
        require(hashlib.sha256((root/name).read_bytes()).hexdigest() == digest, name)
    tasks = {t['id']:t for t in load('tasks.json')}
    hidden = load('hidden.json')
    alloc = {entry['id']:entry for entry in load('allocation.json')}
    require(len(tasks)==30 and set(tasks)==set(alloc)==set(hidden), 'task list')
    answers = {c: load('answers-'+c+'.json') for c in 'AB'}
    with (root/'observations.csv').open() as f:
        by_key = {(r['task_id'],r['operator_code']):r for r in csv.DictReader(f)}
    require(len(by_key)==60,'row count')
    for code, entries in answers.items():
        require(set(entries)==set(tasks), 'incomplete packet')
        for group in ('permission','persistence','audience'):
            counts = Counter(a[code] for k,a in alloc.items() if k.startswith(group+'_'))
            require(counts=={'standard':5,'rse':5}, 'balance')
    counts = Counter()
    for k,t in tasks.items():
        require({alloc[k]['A'],alloc[k]['B']}=={'rse','standard'}, 'pair')
        cases = hidden[k]
        require(len(cases)==len({canonical(h['x']) for h in cases})==10, 'unique within task')
        require(sum(h['valid'] for h in cases)==5, 'valid/protective')
        counts['existing regressions per arm']+=len(t['regression'])
        counts['hidden cases per arm']+=len(cases)
        counts['identical source across pair']+=answers['A'][k]['source']==answers['B'][k]['source']
        for code in 'AB':
            a = answers[code][k]
            r = by_key[k,code]
            require(r['arm']==alloc[k][code], 'wrong arm')
            require(('challenge' in a)==(r['arm']=='rse'), 'fields')
            counts[r['arm']+' added tests']+=len(a['tests'])
            counts[r['arm']+' tests matching a hidden input']+=sum(
                any(canonical(x)==canonical(h['x']) for h in cases) for x,_ in a['tests'])
            caught=0
            for x,expected in a['tests']:
                try:
                    caught+=canonical(execute(t['source'],x))!=canonical(expected)
                except Exception:
                    caught+=1
            counts[r['arm']+' added tests failing on original']+=caught
            counts[r['arm']+' tasks with a test failing on original']+=int(caught>0)
            if 'challenge' in a:
                x,wrong,want=a['challenge']
                require(canonical(execute(t['source'],x))==canonical(wrong)!=canonical(want),'challenge')
                counts['repairs matching their challenge target']+=canonical(execute(a['source'],x))==canonical(want)
            failures=[]
            for idx,h in enumerate(cases):
                try:
                    match=canonical(execute(a['source'],h['x']))==canonical(h['expected'])
                except Exception:
                    match=False
                if not match:
                    failures.append(str(idx))
            require(','.join(failures)==r['hidden_failure_indices'], 'case result')
            counts[r['arm']+' hidden misses']+=len(failures)
    print(json.dumps(counts,indent=2,sort_keys=True))

if __name__=='__main__':
    main()
