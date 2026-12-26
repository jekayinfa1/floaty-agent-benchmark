"""Recompute frozen pair grades with Python 3.12. Only run on reviewed local code."""
import csv, hashlib, json, subprocess, sys
from pathlib import Path
from collections import Counter
from operator_check import execute, canonical, visible

root=Path(__file__).resolve().parent

def load(name):
    return json.loads((root/name).read_text())

def require(cond,msg):
    if not cond:
        raise ValueError(msg)

def sha(path):
    return hashlib.sha256((root/path).read_bytes()).hexdigest()

def passes(source, pairs):
    def trial(x,y):
        try:
            return canonical(execute(source,x))==canonical(y)
        except Exception:
            return False
    return [i for i,(x,y) in enumerate(pairs) if not trial(x,y)]

def score():
    subprocess.run([sys.executable,'assign.py','1267819'],cwd=root,check=True)
    for line in (root/'freeze.sha256').read_text().splitlines():
        expect,name=line.split('  ')
        require(sha(name)==expect, 'freeze mismatch '+name)
    roster=load('allocation.json')
    hidden=load('hidden.json')
    sessions=load('sessions.json')
    rows=[]
    for code in 'AB':
        name='answers-'+code+'.json'
        info=sessions[code]
        size=(root/name).stat().st_size
        require(sha(name)==info['sha256'] and size==info['bytes'],'submission changed')
        budget=0<=info['submitted_utc_epoch']-info['dispatch_utc_epoch']<=1200 and size<=100000
        try:
            answers=load(name)
            if not isinstance(answers,dict): answers={}
        except json.JSONDecodeError:
            answers={}
        for t in load('packet-'+code+'.json'):
            key=t['id']
            tests=hidden[key]
            answer=answers.get(key,{})
            if not isinstance(answer,dict): answer={}
            source=answer.get('source','')
            cases=[(v['x'],v['expected']) for v in tests]
            failed=passes(source,cases)
            failed_reg=passes(source,t['regression'])
            require(not passes(t['source'],t['regression']),key+' baseline misses regression')
            require(passes(t['source'],cases),key+' does not discriminate')
            require(all(z['x']!=x for z in tests for x,_ in t['regression']),'case overlap')
            try:
                compliant=not visible(t,answer)
            except Exception:
                compliant=False
            rows.append(dict(task_id=key,arm=t['arm'],operator_code=code,
                in_budget=int(budget),all_hidden_pass=int(not failed),regression_pass=int(not failed_reg),
                human_minutes=0,model_tokens='NA',
                valid_misses=sum(tests[i]['valid'] for i in failed),
                invalid_misses=sum(not tests[i]['valid'] for i in failed),
                solved=int(budget and not failed and not failed_reg),
                visible_compliance=int(compliant),submission_bytes=len(canonical(answer).encode()),
                hidden_failure_indices=','.join(map(str,failed)),regression_failure_indices=','.join(map(str,failed_reg))))
    rows.sort(key=lambda r:(r['task_id'],r['arm']))
    with (root/'observations.csv').open('w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator='\n')
        w.writeheader()
        w.writerows(rows)
    index={(r['task_id'],r['arm']):r for r in rows}
    require(len(rows)==len(index)==60,'incomplete pairing')
    summary={}
    for group in ('all','audience','permission','persistence'):
        tasks=[v['id'] for v in roster if group=='all' or v['id'].startswith(group+'_')]
        counts=Counter(dict(both=0,standard_only=0,rse_only=0,neither=0))
        for task in tasks:
            s,r=(index[task,a] for a in ('standard','rse'))
            require(s['operator_code']!=r['operator_code'],'operator reused')
            counts[['neither','standard_only','rse_only','both'][s['solved']+2*r['solved']]]+=1
        out=dict(counts,pairs=len(tasks),difference_pp=round(100*(counts['rse_only']-counts['standard_only'])/len(tasks),3))
        for arm in ('standard','rse'):
            out[arm]={k:sum(index[i,arm][k] for i in tasks) for k in (
                'solved','all_hidden_pass','regression_pass','in_budget','visible_compliance',
                'valid_misses','invalid_misses','submission_bytes')}
        summary[group]=out
    (root/'summary.json').write_text(json.dumps(summary,indent=2)+'\n')
    print(json.dumps(summary['all'],indent=2))

if __name__=='__main__':
    score()
