#!/usr/bin/env python3
"""Draft a new entry from a URL. It fetches the page, takes the title and the publisher's own description,
and appends a record to data/data.json for a human to review. Never invents text.
usage: add_entry.py URL --status Allegation --category "Donors & access" --date 2026-12-01 --who "A;B" --headline "Short factual headline" [--amount 1000000]"""
import argparse,json,re,html,urllib.request,urllib.parse,os,sys
STAT=['Documented fact','Official finding','Court ruling','Ongoing investigation','Allegation']
ap=argparse.ArgumentParser();ap.add_argument('url');ap.add_argument('--status',required=True,choices=STAT)
ap.add_argument('--category',required=True);ap.add_argument('--date',required=True);ap.add_argument('--who',default='')
ap.add_argument('--headline',required=True);ap.add_argument('--amount',type=int)
a=ap.parse_args()
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
b=urllib.request.urlopen(urllib.request.Request(a.url,headers={'User-Agent':'Mozilla/5.0 Chrome/120'}),timeout=25).read(500000).decode('utf8','ignore')
t=re.search(r'<title[^>]*>(.*?)</title>',b,re.S|re.I);d=re.search(r'<meta[^>]+(?:name|property)=["\'](?:og:)?description["\'][^>]+content=["\'](.*?)["\']',b,re.S|re.I)
title=html.unescape(t.group(1).strip()) if t else '';desc=html.unescape(d.group(1)).strip() if d else ''
text=html.unescape(re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',re.sub(r'<(script|style)[^>]*>.*?</\1>','',b,flags=re.S)))).lower()
amt_ok=None
if a.amount:
    v=a.amount/1e9 if a.amount>=1e9 else a.amount/1e6; w='billion' if a.amount>=1e9 else 'million'
    amt_ok=f'{v:g} {w}' in text or f'${v:g}{w[0]}' in text
    if not amt_ok: print('WARNING: amount not found in page text; dropping it');a.amount=None
p=f'{root}/data/data.json';db=json.load(open(p))
n=len(db['entries'])+1
host=urllib.parse.urlparse(a.url).netloc.replace('www.','')
db['entries'].append(dict(id=f'ev-{n:03d}',date=a.date,headline=a.headline,status=a.status,category=a.category,entities=[x.strip() for x in a.who.split(';') if x.strip()],amount_usd=a.amount,amount_in_source=amt_ok if a.amount else None,excerpt=desc[:300],source=dict(publisher=host,title=title,url=a.url,checked=__import__('datetime').date.today().isoformat(),http=200)))
json.dump(db,open(p,'w'),indent=1,ensure_ascii=False);print('added',f'ev-{n:03d}','- edit the publisher name and check the label, then run tools/build.py')
