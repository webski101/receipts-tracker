(async function(){
const COL={'Documented fact':'#2a6f4f','Official finding':'#1d4e89','Court ruling':'#6b3fa0','Ongoing investigation':'#b8620a','Allegation':'#b3261e'};
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const res=await fetch('data/data.json'); const DB=await res.json(); const E=DB.entries, M=DB.meta;
const fmtMoney=n=>n>=1e9?'$'+(n/1e9).toFixed(n%1e9?2:0).replace(/\.?0+$/,'')+'B':'$'+(n/1e6).toFixed(0)+'M';
const fmtDate=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'});
const state={q:'',cat:'',from:'',to:'',st:new Set(),ent:'',sort:'new'};
const cats=[...new Set(E.map(e=>e.category))].sort();
$('#cat').innerHTML='<option value="">All categories</option>'+cats.map(c=>`<option>${esc(c)}</option>`).join('');
$('#chips').innerHTML=Object.keys(COL).map(s=>`<button class="chip" data-s="${s}" aria-pressed="false"><i style="background:${COL[s]}"></i>${s} <span data-n="${s}"></span></button>`).join('');
// stats
const pubs=new Set(E.map(e=>e.source.publisher));
const ents=new Map();E.forEach(e=>e.entities.forEach(n=>ents.set(n,(ents.get(n)||0)+1)));
$('#stats').innerHTML=[[E.length,'sourced entries'],[pubs.size,'outlets & records'],[ents.size,'people & organizations'],[E.filter(e=>e.status==='Allegation').length,'labeled allegations'],[E.filter(e=>e.status==='Court ruling').length,'court rulings'],[fmtDate(M.links_checked),'links last checked']].map(([a,b])=>`<div class="stat"><b>${a}</b><span>${b}</span></div>`).join('');
function match(e,skipSt){
 if(!skipSt&&state.st.size&&!state.st.has(e.status))return false;
 if(state.cat&&e.category!==state.cat)return false;
 if(state.from&&e.date<state.from)return false; if(state.to&&e.date>state.to)return false;
 if(state.ent&&!e.entities.includes(state.ent))return false;
 if(state.q){const h=(e.headline+' '+e.excerpt+' '+e.entities.join(' ')+' '+e.source.publisher+' '+e.category+' '+e.status+' '+(e.amount_usd?fmtMoney(e.amount_usd):'')).toLowerCase();
  return state.q.toLowerCase().split(/\s+/).every(w=>h.includes(w));}
 return true;}
const filtered=()=>{let r=E.filter(e=>match(e));
 if(state.sort==='new')r.sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
 else if(state.sort==='old')r.sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
 else r=r.filter(e=>e.amount_usd).sort((a,b)=>b.amount_usd-a.amount_usd);return r;};
function card(e){const c=COL[e.status];
 return `<article class="card" id="${e.id}" style="--c:${c}"><div class="meta"><span class="badge">${e.status}</span><span>${fmtDate(e.date)}</span><span>· ${esc(e.category)}</span>${e.amount_usd?`<span class="money">${fmtMoney(e.amount_usd)} cited</span>`:''}</div>
<h3>${esc(e.headline)}</h3>
${e.excerpt?`<div class="ex">“${esc(e.excerpt)}”<small>${esc(e.source.publisher)}'s own description</small></div>`:`<div class="ex">Primary document: ${esc(e.source.title)}</div>`}
<a class="src" href="${esc(e.source.url)}" target="_blank" rel="noopener noreferrer">Read the original at ${esc(e.source.publisher)} ↗</a>
<div class="tags">${e.entities.map(n=>`<span class="tag" data-ent="${esc(n)}">${esc(n)}</span>`).join('')}</div>
<div class="cardfoot"><button class="linkbtn" data-copy="${e.id}">Copy link</button><span style="font-size:12px;color:var(--mut)">link checked ${fmtDate(e.source.checked)} · ${e.id}</span></div></article>`;}
function renderList(){const r=filtered();
 $('#count').innerHTML=`Showing <b>${r.length}</b> of ${E.length} entries`+(state.ent?` · about <b>${esc(state.ent)}</b> <button class="linkbtn" id="clrEnt">clear</button>`:'');
 const base=E.filter(e=>match(e,true));
 document.querySelectorAll('[data-n]').forEach(s=>s.textContent=base.filter(e=>e.status===s.dataset.n).length);
 if(!r.length){$('#list').innerHTML='<div class="empty">Nothing matches. Try fewer filters.</div>';return;}
 let h='',cur='';
 for(const e of r){const m=state.sort==='amt'?'':new Date(e.date+'T12:00:00').toLocaleDateString('en-US',{month:'long',year:'numeric'});
  if(m!==cur){if(cur!==''||h)h+='</div>';cur=m;h+=(m?`<div class="month">${m}</div>`:'')+'<div class="tl">';}
  h+=card(e);}
 $('#list').innerHTML=h+'</div>';}
function renderBars(){const r=E.filter(e=>e.amount_usd&&match(e)).sort((a,b)=>b.amount_usd-a.amount_usd);const mx=Math.max(1,...r.map(e=>e.amount_usd));
 $('#bars').innerHTML=r.length?r.map(e=>`<div class="bar" style="--c:${COL[e.status]}"><button data-go="${e.id}" class="t" title="${esc(e.headline)}">${esc(e.headline)}</button><div><div class="f" style="width:${Math.max(1,e.amount_usd/mx*100)}%"></div></div><b>${fmtMoney(e.amount_usd)}</b></div>`).join('')+'<div class="legend" style="margin-top:14px">'+Object.entries(COL).map(([k,v])=>`<span><i style="background:${v}"></i>${k}</span>`).join('')+'</div>':'<div class="empty">No dollar figures in the current selection.</div>';}
function renderPeople(){const m=new Map();
 E.filter(e=>match(e)).forEach(e=>e.entities.forEach(n=>{if(!m.has(n))m.set(n,[]);m.get(n).push(e)}));
 const a=[...m].sort((x,y)=>y[1].length-x[1].length||x[0].localeCompare(y[0]));
 $('#ppl').innerHTML=a.map(([n,l])=>{const c={};l.forEach(e=>c[e.status]=(c[e.status]||0)+1);
  return `<button class="person" data-ent="${esc(n)}"><b>${esc(n)}</b><span>${l.length} ${l.length>1?'entries':'entry'} · ${fmtDate(l.map(e=>e.date).sort()[0])} to ${fmtDate(l.map(e=>e.date).sort().pop())}</span><div class="spark">${Object.keys(COL).map(s=>c[s]?`<i style="flex:${c[s]};background:${COL[s]}" title="${s}: ${c[s]}"></i>`:'').join('')}</div></button>`}).join('')||'<div class="empty">Nobody matches.</div>';}
function renderSources(){const m=new Map();E.forEach(e=>{const p=e.source.publisher;if(!m.has(p))m.set(p,[]);m.get(p).push(e)});
 const a=[...m].sort((x,y)=>y[1].length-x[1].length||x[0].localeCompare(y[0]));
 $('#srctable').innerHTML='<tr><th>Outlet or record</th><th>Entries</th><th>Stories we point to</th></tr>'+a.map(([p,l])=>`<tr><td><b>${esc(p)}</b></td><td>${l.length}</td><td>${l.map(e=>`<a href="${esc(e.source.url)}" target="_blank" rel="noopener noreferrer">${esc(e.source.title.slice(0,70))}</a>`).join('<br>')}</td></tr>`).join('');}
function renderMethod(){
 $('#method').innerHTML=`<div class="panel"><h2 style="margin-top:0">How the labels work</h2><dl class="defs">${Object.entries(M.status_definitions).map(([k,v])=>`<dt><span class="badge" style="--c:${COL[k]}">${k}</span></dt><dd>${esc(v)}</dd>`).join('')}</dl></div>
<div class="panel"><h2 style="margin-top:0">Download the data</h2><p>Free to use. One row per entry, with the original link.</p><p><a class="src" href="data/data.json" download>data.json</a> <a class="src" href="data/data.csv" download>data.csv</a></p><p style="font-size:13px;color:var(--mut)">${esc(M.license)}</p></div>
<div class="panel"><h2 style="margin-top:0">Method</h2>
<ol><li><b>Find leads.</b> Candidate stories came from public timelines, other open trackers, court and government pages, and the reporting of the outlets on the Sources tab.</li>
<li><b>Open every link.</b> A script fetches each source page. An entry is kept only if the page loads and its own title and description support the headline. Dollar figures are kept only if the same figure appears in the page text.</li>
<li><b>Label by what the source says.</b> A claim stays an <i>allegation</i> until a court, inspector general or other body says otherwise. Indictments are listed as documented events, not guilt.</li>
<li><b>Quote little, link a lot.</b> Excerpts are each publisher's own short description. The full story lives at the original site.</li>
<li><b>Keep it fresh.</b> The repo has a weekly link checker (GitHub Actions) and an <code>add_entry.py</code> helper that reads a URL and drafts an entry for human review.</li></ol>
<pre>python tools/add_entry.py https://example.org/story --status Allegation --category "Donors &amp; access" --date 2026-12-01 --who "Name;Org"
python tools/check_links.py      # re-checks every source, writes reports/link-report.json
python tools/build.py            # validates, sorts, regenerates data.csv</pre></div>
<div class="panel"><h2 style="margin-top:0">Limits</h2><p>This is a starting index, not the whole record. It leans on stories that were reachable and verifiable by a script, so paywalled and bot-blocked coverage is under-represented. It covers one side of the aisle by design, as the bounty asks. It is not a legal finding and does not imply any publisher's endorsement.</p></div>`;}
// network
function renderNet(){const svg=$('#net');const W=svg.clientWidth||900,H=600;svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
 const hide=$('#hideTrump').checked?new Set(['Donald Trump']):new Set();const rows=E.filter(e=>match(e));
 const cnt=new Map(),edge=new Map();
 rows.forEach(e=>{const L=e.entities.filter(n=>!hide.has(n));L.forEach(n=>cnt.set(n,(cnt.get(n)||0)+1));
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const k=[L[i],L[j]].sort().join('||');edge.set(k,(edge.get(k)||0)+1)}});
 const minc=$('#singles').checked?1:2;const nodes=[...cnt].filter(([n,c])=>c>=minc).map(([n,c],i)=>({n,c,x:W/2+Math.cos(i)*200*Math.random(),y:H/2+Math.sin(i)*200*Math.random(),vx:0,vy:0}));
 const idx=new Map(nodes.map((o,i)=>[o.n,i]));const links=[...edge].map(([k,w])=>{const[a,b]=k.split('||');return {s:idx.get(a),t:idx.get(b),w}}).filter(l=>l.s!=null&&l.t!=null);
 if(!nodes.length){svg.innerHTML='<text x="20" y="40" fill="#777">No connections in the current selection.</text>';return;}
 svg.innerHTML='<g id="gl"></g><g id="gn"></g>';
 const gl=svg.querySelector('#gl'),gn=svg.querySelector('#gn');
 gl.innerHTML=links.map(()=>'<line stroke="#bbb"/>').join('');
 gn.innerHTML=nodes.map(o=>`<g style="cursor:pointer" data-n="${esc(o.n)}"><circle r="${5+Math.sqrt(o.c)*4}" fill="${o.c>3?'#c1272d':o.c>1?'#111':'#7a7f87'}" stroke="#fff" stroke-width="2"/><text y="${-8-Math.sqrt(o.c)*4}" text-anchor="middle" font-size="11" fill="#222" paint-order="stroke" stroke="#fff" stroke-width="3">${esc(o.n)}</text></g>`).join('');
 const L=gl.children,N=gn.children;let it=0,drag=null;
 function tick(){for(const a of nodes){a.vx*=.85;a.vy*=.85;a.vx+=(W/2-a.x)*.012;a.vy+=(H/2-a.y)*.02}
  for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){const a=nodes[i],b=nodes[j];let dx=a.x-b.x,dy=a.y-b.y,d=dx*dx+dy*dy+.1;if(d<40000){const f=260/d;a.vx+=dx*f;a.vy+=dy*f;b.vx-=dx*f;b.vy-=dy*f}}
  for(const l of links){const a=nodes[l.s],b=nodes[l.t];const dx=b.x-a.x,dy=b.y-a.y,d=Math.sqrt(dx*dx+dy*dy)||1,f=(d-70)*.02;a.vx+=dx/d*f;a.vy+=dy/d*f;b.vx-=dx/d*f;b.vy-=dy/d*f}
  for(const a of nodes){if(a===drag)continue;const sp=Math.hypot(a.vx,a.vy);if(sp>8){a.vx*=8/sp;a.vy*=8/sp}a.x=Math.max(30,Math.min(W-30,a.x+a.vx));a.y=Math.max(30,Math.min(H-20,a.y+a.vy))}
  links.forEach((l,i)=>{const a=nodes[l.s],b=nodes[l.t];L[i].setAttribute('x1',a.x);L[i].setAttribute('y1',a.y);L[i].setAttribute('x2',b.x);L[i].setAttribute('y2',b.y);L[i].setAttribute('stroke-width',Math.min(5,l.w))});
  nodes.forEach((o,i)=>N[i].setAttribute('transform',`translate(${o.x},${o.y})`));
  if(it++<500||drag)requestAnimationFrame(tick)}
 tick();window.__netStop=()=>{it=1e9};
 let moved=false;
 svg.onpointerdown=ev=>{const g=ev.target.closest('g[data-n]');if(!g)return;drag=nodes[idx.get(g.dataset.n)];moved=false;svg.setPointerCapture(ev.pointerId);it=0;tick()};
 svg.onpointermove=ev=>{if(!drag)return;moved=true;const r=svg.getBoundingClientRect();drag.x=(ev.clientX-r.left)*W/r.width;drag.y=(ev.clientY-r.top)*H/r.height};
 svg.onpointerup=()=>{if(drag&&!moved){state.ent=drag.n;show('timeline');sync()}drag=null};}
// events
function sync(){const h=[];if(state.q)h.push('q='+encodeURIComponent(state.q));if(state.ent)h.push('who='+encodeURIComponent(state.ent));
 renderAll();}
function renderAll(){renderList();renderBars();renderPeople();if(cur==='network')renderNet();}
let cur='timeline';
function show(v){cur=v;document.querySelectorAll('.view').forEach(x=>x.classList.toggle('on',x.id==='v-'+v));document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.v===v));
 $('#filters').style.display=['sources','method'].includes(v)?'none':'';$('#sort').parentElement.style.display=v==='timeline'?'':'none';if(v==='network')renderNet();}
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(b)show(b.dataset.v)};
$('#q').oninput=e=>{state.q=e.target.value.trim();sync()};
$('#cat').onchange=e=>{state.cat=e.target.value;sync()};$('#from').onchange=e=>{state.from=e.target.value;sync()};$('#to').onchange=e=>{state.to=e.target.value;sync()};
$('#sort').onchange=e=>{state.sort=e.target.value;sync()};
$('#hideTrump').onchange=renderNet;$('#singles').onchange=renderNet;
$('#chips').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;const s=b.dataset.s;state.st.has(s)?state.st.delete(s):state.st.add(s);b.setAttribute('aria-pressed',state.st.has(s));sync()};
$('#reset').onclick=()=>{Object.assign(state,{q:'',cat:'',from:'',to:'',ent:'',sort:'new'});state.st.clear();$('#q').value='';$('#cat').value='';$('#from').value='';$('#to').value='';$('#sort').value='new';document.querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed','false'));sync()};
document.body.addEventListener('click',e=>{
 const t=e.target.closest('[data-ent]');if(t){state.ent=t.dataset.ent;show('timeline');sync();window.scrollTo({top:document.querySelector('nav.tabs').offsetTop,behavior:'smooth'});return}
 if(e.target.id==='clrEnt'){state.ent='';sync();return}
 const c=e.target.closest('[data-copy]');if(c){const u=location.origin+location.pathname+'#'+c.dataset.copy;navigator.clipboard?.writeText(u);c.textContent='Copied';setTimeout(()=>c.textContent='Copy link',1200);return}
 const g=e.target.closest('[data-go]');if(g){location.hash=g.dataset.go;goHash();}});
function goHash(){const id=location.hash.slice(1);if(!id)return;const e=E.find(x=>x.id===id);if(!e)return;
 Object.assign(state,{q:'',cat:'',from:'',to:'',ent:''});state.st.clear();show('timeline');renderAll();
 const el=document.getElementById(id);if(el){el.classList.add('hl');el.scrollIntoView({block:'center'})}}
renderMethod();renderSources();show('timeline');renderAll();if(location.hash)goHash();window.addEventListener('hashchange',goHash);
})();
