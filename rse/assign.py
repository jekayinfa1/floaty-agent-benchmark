"""Balanced randomization. Run in an empty directory with tasks.json."""
import json, pathlib, random, sys
p = pathlib.Path
tasks = json.loads(p('tasks.json').read_text())
index = {t['id']:t for t in tasks}
r = random.Random(int(sys.argv[1]))
allocation = []
for cat in ('audience','permission','persistence'):
    ids = [f'{cat}_{i:02}' for i in range(1,11)]
    r.shuffle(ids)
    for i, key in enumerate(ids):
        allocation.append(dict(id=key, A='rse' if i<5 else 'standard',
                               B='standard' if i<5 else 'rse'))
r.shuffle(allocation)
assert len(index)==len(tasks)==len(allocation)==30
p('allocation.json').write_text(json.dumps(allocation,indent=2)+'\n')
for code in ('A','B'):
    with p('packet-'+code+'.json').open('w') as f:
        print('[', file=f)
        print(',\n'.join(json.dumps(dict(index[q['id']],arm=q[code]),ensure_ascii=False,
             separators=(',',':')) for q in allocation),file=f)
        print(']',file=f)
