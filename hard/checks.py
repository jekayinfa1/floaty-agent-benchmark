"""Exploratory replication of the first pilot diagnostic. Outside the primary plan."""
import copy, csv, json
from collections import Counter
from score import load, root
from operator_check import canonical, execute

def verdict(expr,x,y):
    try:
        return 'accept' if bool(eval(expr,{'x':copy.deepcopy(x),'y':copy.deepcopy(y)})) else 'reject'
    except Exception:
        return 'error'

def diagnostic():
    answers={c:load('answers-'+c+'.json') for c in 'AB'}
    hidden=load('hidden.json')
    owners={a['id']:('A' if a['A']=='rse' else 'B') for a in load('allocation.json')}
    data=[]
    for t in load('tasks.json'):
        key=t['id']
        old=t['weak']
        revised=answers[owners[key]][key]['revised']
        for i,h in enumerate(hidden[key]):
            x,expected=h['x'],h['expected']
            try:
                baseline=execute(t['source'],x)
                bad=canonical(baseline)!=canonical(expected)
            except Exception:
                baseline=None
                bad=None
            data.append(dict(task=key,index=i,valid=int(h['valid']),
                starter=('exception' if bad is None else 'wrong' if bad else 'right'),
                original_on_target=verdict(old,x,expected),revised_on_target=verdict(revised,x,expected),
                original_on_wrong=verdict(old,x,baseline) if bad else '',
                revised_on_wrong=verdict(revised,x,baseline) if bad else ''))
    with (root/'diagnostic.csv').open('w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=list(data[0]),lineterminator='\n')
        w.writeheader(); w.writerows(data)
    for k in list(data[0])[3:]:
        print(k,Counter(row[k] for row in data if row[k]))
    for row in data:
        if row['revised_on_target']!='accept' or row['revised_on_wrong'] in ('error','accept'):
            print(row)

if __name__=='__main__':
    diagnostic()
