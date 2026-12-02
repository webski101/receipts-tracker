#!/usr/bin/env python3
"""Validate data/data.json, sort it, and regenerate data/data.csv."""
import json,csv,os,sys
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
p=f'{root}/data/data.json';db=json.load(open(p));E=db['entries']
ok=set(db['meta']['status_definitions']);err=0
for e in E:
    for k in ('id','date','headline','status','category','source'):
        if not e.get(k): print('missing',k,e.get('id'));err+=1
    if e['status'] not in ok: print('bad status',e['id']);err+=1
    if not e['source'].get('url','').startswith('http'): print('bad url',e['id']);err+=1
    if e['date']<db['meta']['coverage_start']: print('before coverage',e['id']);err+=1
ids=[e['id'] for e in E]
if len(ids)!=len(set(ids)): print('duplicate ids');err+=1
E.sort(key=lambda e:(e['date'],e['id']));json.dump(db,open(p,'w'),indent=1,ensure_ascii=False)
with open(f'{root}/data/data.csv','w',newline='') as f:
    w=csv.writer(f);w.writerow(['id','date','headline','status','category','entities','amount_usd','excerpt','publisher','source_title','url','link_checked','http'])
    for e in E:
        s=e['source'];w.writerow([e['id'],e['date'],e['headline'],e['status'],e['category'],'; '.join(e['entities']),e.get('amount_usd') or '',e.get('excerpt',''),s['publisher'],s['title'],s['url'],s['checked'],s['http']])
print(len(E),'entries,',err,'problems');sys.exit(1 if err else 0)
