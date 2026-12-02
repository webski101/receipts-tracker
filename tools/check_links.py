#!/usr/bin/env python3
"""Re-check every source link in data/data.json. Writes reports/link-report.json. Exit 1 if >20% fail."""
import json,sys,urllib.request,concurrent.futures as cf,datetime,os
UA='Mozilla/5.0 (X11; Linux x86_64) Chrome/120 Safari/537.36'
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
db=json.load(open(f'{root}/data/data.json'))
def chk(e):
    u=e['source']['url']
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':UA}),timeout=20); return e['id'],u,r.status
    except Exception as ex:
        return e['id'],u,getattr(ex,'code',str(ex)[:60])
with cf.ThreadPoolExecutor(16) as ex: res=list(ex.map(chk,db['entries']))
bad=[r for r in res if r[2] not in (200,202)]
os.makedirs(f'{root}/reports',exist_ok=True)
json.dump(dict(checked=datetime.date.today().isoformat(),total=len(res),failing=[dict(id=i,url=u,result=c) for i,u,c in bad]),open(f'{root}/reports/link-report.json','w'),indent=1)
print(f'{len(res)-len(bad)}/{len(res)} links OK; {len(bad)} need a look (many sites block bots with 403)')
sys.exit(1 if len(bad)>0.2*len(res) else 0)
