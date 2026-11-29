const $=id=>document.getElementById(id);
let base=[],ci=0,tf=60,tmr=null,bars=[],trades=[],bal=10000;
let ema=[],sma=[],ag=[],al=[],rsi=[];const on={ema:true,sma:false,rsi:false};
const TF={'1m':60,'5m':300,'15m':900,'30m':1800,'1h':3600,'4h':14400,'1D':86400};
//P1
function tp(a,b){let s=b?a+' '+b:a;s=String(s).replace(/"/g,'').trim();
 if(/^\d+(\.\d+)?$/.test(s)){let n=+s;if(n>1e11)n/=1000;return n}
 s=s.replace(/^(\d{4})[.\/](\d\d)[.\/](\d\d)/,'$1-$2-$3').replace(/^(\d\d)\.(\d\d)\.(\d{4})/,'$3-$2-$1').replace(' ','T');
 if(!/Z|[+-]\d\d:?\d\d$/.test(s))s+='Z';return Date.parse(s)/1000}
function parse(txt){const L=txt.split(/\r?\n/);const f=L[0]||'';
 const sep=[',',';','\t'].sort((a,b)=>f.split(b).length-f.split(a).length)[0];
 const hd=/open|close|high|low/i.test(f);let di=0,ti=-1,o=1,h=2,l=3,c=4,s=hd?1:0;
 if(hd){const H=f.split(sep).map(x=>x.replace(/["<>]/g,'').trim().toLowerCase());
  const g=k=>H.findIndex(x=>x.startsWith(k));o=g('open');h=g('high');l=g('low');c=g('close');
  const d=H.findIndex(x=>x.includes('date')),t=H.findIndex(x=>x.includes('time'));
  if(d>=0&&t>=0&&d!==t){di=d;ti=t}else di=d>=0?d:t}
 else{const q=f.split(sep);if(q.length>=7&&/^\d{4}[.\-\/]\d\d[.\-\/]\d\d$/.test(q[0])&&/^\d\d:\d\d/.test(q[1])){ti=1;o=2;h=3;l=4;c=5}}
 const R=[];
 for(let i=s;i<L.length;i++){const x=L[i];if(!x)continue;const q=x.replace(/"/g,'').split(sep);
  const t=tp(q[di],ti>=0?q[ti]:null),O=+q[o],H=+q[h],Lw=+q[l],C=+q[c];
  if(!(t>0)||isNaN(C)||isNaN(O))continue;R.push({t,o:O,h:H,l:Lw,c:C})}
 R.sort((a,b)=>a.t-b.t);return R.filter((r,i)=>i===0||r.t!==R[i-1].t)}
//P2
const chart=LightweightCharts.createChart($('chart'),{autoSize:true,
 layout:{background:{color:'#0e1117'},textColor:'#d6dbe3'},
 grid:{vertLines:{color:'#1c222b'},horzLines:{color:'#1c222b'}},
 timeScale:{timeVisible:true,secondsVisible:false,borderColor:'#2a313c'},rightPriceScale:{borderColor:'#2a313c'}});
const cs=chart.addCandlestickSeries({upColor:'#26a69a',downColor:'#ef5350',wickUpColor:'#26a69a',wickDownColor:'#ef5350',borderVisible:false});
const ln=(c,x={})=>chart.addLineSeries(Object.assign({color:c,lineWidth:1,priceLineVisible:false,lastValueVisible:false},x));
const lEma=ln('#f5a623'),lSma=ln('#4aa3ff'),lRsi=ln('#b57bff',{priceScaleId:'rsi'});
chart.priceScale('rsi').applyOptions({scaleMargins:{top:0.8,bottom:0}});
const E=20,S=50;
function calc(i){const c=bars[i].close;
 ema[i]=i?ema[i-1]+(c-ema[i-1])*2/(E+1):c;
 if(i>=S-1){let t=0;for(let j=i-S+1;j<=i;j++)t+=bars[j].close;sma[i]=t/S}else sma[i]=null;
 let g=0,l=0;if(i){const d=c-bars[i-1].close;g=d>0?d:0;l=d<0?-d:0}
 ag[i]=i?(i<14?(ag[i-1]*(i-1)+g)/i:(ag[i-1]*13+g)/14):0;
 al[i]=i?(i<14?(al[i-1]*(i-1)+l)/i:(al[i-1]*13+l)/14):0;
 rsi[i]=i>=14?(al[i]===0?100:100-100/(1+ag[i]/al[i])):null}
const pts=a=>bars.map((b,i)=>a[i]==null?null:{time:b.time,value:a[i]}).filter(Boolean);
function setInd(){lEma.setData(on.ema?pts(ema):[]);lSma.setData(on.sma?pts(sma):[]);lRsi.setData(on.rsi?pts(rsi):[]);
 cs.priceScale().applyOptions({scaleMargins:{top:0.05,bottom:on.rsi?0.25:0.05}})}
function updInd(){const i=bars.length-1,t=bars[i].time;
 if(on.ema)lEma.update({time:t,value:ema[i]});if(on.sma&&sma[i]!=null)lSma.update({time:t,value:sma[i]});if(on.rsi&&rsi[i]!=null)lRsi.update({time:t,value:rsi[i]})}
function build(){const s=Math.max(0,ci-Math.ceil(20000*tf/60));bars=[];let cur=null;
 for(let i=s;i<=ci;i++){const b=base[i],k=Math.floor(b.t/tf)*tf;
  if(!cur||cur.time!==k){cur={time:k,open:b.o,high:b.h,low:b.l,close:b.c};bars.push(cur)}
  else{if(b.h>cur.high)cur.high=b.h;if(b.l<cur.low)cur.low=b.l;cur.close=b.c}}
 ema=[];sma=[];ag=[];al=[];rsi=[];for(let i=0;i<bars.length;i++)calc(i);
 cs.setData(bars);setInd();marks();
 chart.timeScale().setVisibleLogicalRange({from:Math.max(0,bars.length-100),to:bars.length+8});ui()}
function step(n){for(let j=0;j<n&&ci<base.length-1;j++){ci++;const b=base[ci],k=Math.floor(b.t/tf)*tf;let l=bars[bars.length-1];
  if(l.time===k){if(b.h>l.high)l.high=b.h;if(b.l<l.low)l.low=b.l;l.close=b.c}
  else{l={time:k,open:b.o,high:b.h,low:b.l,close:b.c};bars.push(l)}
  calc(bars.length-1);cs.update(l);updInd();
  if(chk(b))marks()}
 ui();if(ci>=base.length-1)stop()}
function chk(b){let ch=false;for(const t of trades){if(!t.open)continue;
  if(t.side>0){if(t.sl&&b.l<=t.sl){cl(t,t.sl,'SL');ch=true}else if(t.tp&&b.h>=t.tp){cl(t,t.tp,'TP');ch=true}}
  else{if(t.sl&&b.h>=t.sl){cl(t,t.sl,'SL');ch=true}else if(t.tp&&b.l<=t.tp){cl(t,t.tp,'TP');ch=true}}}return ch}
function cl(t,p,w){t.open=false;t.x=p;t.xt=base[ci].t;t.pnl=(p-t.e)*t.side*t.lot*100;t.why=w;bal+=t.pnl}
function trade(side){if(!base.length)return;const p=base[ci].c,sl=+$('sl').value,tpv=+$('tp').value;
 trades.push({id:trades.length+1,side,lot:+$('lot').value||0.1,e:p,t:base[ci].t,sl:sl?p-side*sl:0,tp:tpv?p+side*tpv:0,open:true,pnl:0});marks();ui()}
function marks(){const m=[];for(const t of trades){const k=x=>Math.floor(x/tf)*tf;
  m.push({time:k(t.t),position:t.side>0?'belowBar':'aboveBar',color:t.side>0?'#26a69a':'#ef5350',shape:t.side>0?'arrowUp':'arrowDown',text:'#'+t.id});
  if(!t.open)m.push({time:k(t.xt),position:t.side>0?'aboveBar':'belowBar',color:'#ffd54f',shape:'circle',text:t.why})}
 m.sort((a,b)=>a.time-b.time);try{cs.setMarkers(m)}catch(e){}}
function ui(){if(!base.length)return;const b=base[ci];let fl=0;for(const t of trades)if(t.open)fl+=(b.c-t.e)*t.side*t.lot*100;
 const c=trades.filter(t=>!t.open),w=c.filter(t=>t.pnl>0).length;
 $('stats').innerHTML=`${new Date(b.t*1000).toISOString().slice(0,16).replace('T',' ')} UTC | Price <b>${b.c.toFixed(2)}</b><br>Balance <b>${bal.toFixed(2)}</b> | Equity <b class="${fl>=0?'pos':'neg'}">${(bal+fl).toFixed(2)}</b> | Closed ${c.length} | Win ${c.length?Math.round(w/c.length*100):0}%`;
 $('tr').innerHTML='<tr><th>#</th><th>Side</th><th>Lot</th><th>Entry</th><th>Exit</th><th>P&amp;L</th><th></th></tr>'+
 trades.slice().reverse().slice(0,40).map(t=>{const p=t.open?(b.c-t.e)*t.side*t.lot*100:t.pnl;
  return `<tr><td>${t.id}</td><td>${t.side>0?'BUY':'SELL'}</td><td>${t.lot}</td><td>${t.e.toFixed(2)}</td><td>${t.open?'open':t.x.toFixed(2)+' '+t.why}</td><td class="${p>=0?'pos':'neg'}">${p.toFixed(2)}</td><td>${t.open?`<button data-c="${t.id}">x</button>`:''}</td></tr>`}).join('')}
function stop(){clearInterval(tmr);tmr=null;$('play').textContent='Play'}
function play(){if(tmr){stop();return}$('play').textContent='Pause';tmr=setInterval(()=>step(1),+$('spd').value)}
function load(txt,name){base=parse(txt);if(!base.length){$('info').textContent='Could not read this CSV';return}
 stop();trades=[];bal=10000;ci=Math.min(base.length-1,2000);build();
 const d=x=>new Date(x*1000).toISOString().slice(0,10);
 $('info').textContent=`${name}: ${base.length} bars, ${d(base[0].t)} to ${d(base[base.length-1].t)}`}
$('load').onclick=()=>$('file').click();
$('file').onchange=e=>{const f=e.target.files[0];if(!f)return;$('info').textContent='Reading...';
 const r=new FileReader();r.onload=()=>setTimeout(()=>load(r.result,f.name),50);r.readAsText(f)};
Object.keys(TF).forEach(k=>{const b=document.createElement('button');b.textContent=k;if(TF[k]===tf)b.className='on';
 b.onclick=()=>{tf=TF[k];[...$('tfs').querySelectorAll('button[data-t]')].forEach(x=>x.className='');b.className='on';if(base.length)build()};
 b.dataset.t=1;$('tfs').appendChild(b)});
[['EMA20','ema'],['SMA50','sma'],['RSI','rsi']].forEach(([n,k])=>{const b=document.createElement('button');b.textContent=n;if(on[k])b.className='on';
 b.onclick=()=>{on[k]=!on[k];b.className=on[k]?'on':'';if(base.length)setInd()};$('tfs').appendChild(b)});
$('play').onclick=()=>base.length&&play();$('s1').onclick=()=>step(1);$('s10').onclick=()=>step(10);
$('spd').onchange=()=>{if(tmr){stop();play()}};
$('go').onclick=()=>{if(!base.length||!$('dt').value)return;const t=Date.parse($('dt').value+'T00:00:00Z')/1000;
 let i=base.findIndex(b=>b.t>=t);if(i<0)i=base.length-1;ci=Math.max(i,1);build()};
$('end').onclick=()=>{if(base.length){ci=base.length-1;build()}};
$('buy').onclick=()=>trade(1);$('sell').onclick=()=>trade(-1);
$('cls').onclick=()=>{for(const t of trades)if(t.open)cl(t,base[ci].c,'MAN');marks();ui()};
$('tr').onclick=e=>{const id=e.target.dataset&&e.target.dataset.c;if(!id)return;const t=trades[id-1];if(t&&t.open){cl(t,base[ci].c,'MAN');marks();ui()}};
// ===== v2: spread, broker-style orders, drawing tools, themes =====
const LEV=400;let tool=null,pend=null,hit=[],D=[],last='';
const cw=$('cw'),cv=$('ov'),g=cv.getContext('2d'),ts=chart.timeScale();
const TH={
'TV Dark':{bg:'#131722',p:'#1e222d',k:'#2a2e39',t:'#d1d4dc',ct:'#d1d4dc',grid:'#2a2e39',up:'#26a69a',dn:'#ef5350',ln:'#4aa3ff',bd:0},
'TV Light':{bg:'#ffffff',p:'#f0f3fa',k:'#e0e3eb',t:'#131722',ct:'#131722',grid:'#e0e3eb',up:'#26a69a',dn:'#ef5350',ln:'#2962ff',bd:0},
'Broker':{bg:'#241f24',p:'#171d24',k:'#232b35',t:'#d6dbe3',ct:'#d6dbe3',grid:'#3a3238',up:'#1e90ff',dn:'#ef4444',ln:'#f5a623',bd:0},
'Classic':{bg:'#b4b6ba',p:'#26282c',k:'#33363c',t:'#d6dbe3',ct:'#111111',grid:'#a6a8ac',up:'#ffffff',dn:'#222222',ln:'#2962ff',bd:1}};
const TN=Object.keys(TH);let ti=0;try{ti=Math.max(0,TN.indexOf(localStorage.th))}catch(e){}
function theme(){const h=TH[TN[ti]];
 chart.applyOptions({layout:{background:{color:h.bg},textColor:h.ct},grid:{vertLines:{color:h.grid},horzLines:{color:h.grid}},timeScale:{borderColor:h.grid},rightPriceScale:{borderColor:h.grid}});
 cs.applyOptions({upColor:h.up,downColor:h.dn,borderVisible:!!h.bd,borderUpColor:'#222',borderDownColor:'#222',wickUpColor:h.bd?'#222':h.up,wickDownColor:h.bd?'#222':h.dn});
 ['bg','p','k','t'].forEach(k=>document.documentElement.style.setProperty('--'+k,h[k]));
 $('theme').textContent=TN[ti];try{localStorage.th=TN[ti]}catch(e){}last=''}
$('theme').onclick=()=>{ti=(ti+1)%TN.length;theme()};
// time <-> logical index (works for future points too)
function t2l(t){const n=bars.length;if(t>=bars[n-1].time)return n-1+(t-bars[n-1].time)/tf;if(t<bars[0].time)return(t-bars[0].time)/tf;
 let lo=0,hi=n-1;while(lo<hi){const m=(lo+hi+1)>>1;if(bars[m].time<=t)lo=m;else hi=m-1}return lo+(t-bars[lo].time)/(bars[lo+1].time-bars[lo].time)}
function l2t(l){const n=bars.length;if(l>=n-1)return bars[n-1].time+(l-(n-1))*tf;if(l<0)return bars[0].time+l*tf;const i=Math.floor(l);return bars[i].time+(l-i)*(bars[i+1].time-bars[i].time)}
const X=t=>ts.logicalToCoordinate(t2l(t)),Y=p=>cs.priceToCoordinate(p);
const P=(x,y)=>({t:l2t(ts.coordinateToLogical(x)),p:cs.coordinateToPrice(y)});
const L=(a,b,c,d)=>{g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()};
const T=(s,x,y,c)=>{g.fillStyle=c;g.fillText(s,x,y)};
function shape(o,w,h){const A=TH[TN[ti]],ax=X(o.a.t),ay=Y(o.a.p);if(ax==null||ay==null)return;
 g.strokeStyle=A.ln;g.lineWidth=1.5;g.font='12px sans-serif';const k=o.k;
 if(k==='h'){L(0,ay,w,ay);T(o.a.p.toFixed(2),4,ay-3,A.ln)}else if(k==='r')L(ax,ay,w,ay);else if(k==='v')L(ax,0,ax,h);
 else{const bx=X(o.b.t),by=Y(o.b.p);if(bx==null||by==null)return;
  if(k==='tl')L(ax,ay,bx,by);
  else if(k==='rect'){g.fillStyle=A.ln+'33';g.fillRect(ax,ay,bx-ax,by-ay);g.strokeRect(ax,ay,bx-ax,by-ay)}
  else if(k==='fib')[0,.236,.382,.5,.618,.786,1].forEach(v=>{const p=o.b.p+(o.a.p-o.b.p)*v,y=Y(p),x0=Math.min(ax,bx);L(x0,y,w,y);T(v+' ('+p.toFixed(2)+')',x0+4,y-3,A.ln)});
  else{const e=o.a.p,tpP=o.b.p,sl=e-(tpP-e)/2,sy=Y(sl),x2=ax+Math.max(80,w*.25);
   g.fillStyle='#26a69a45';g.fillRect(ax,Math.min(ay,by),x2-ax,Math.abs(by-ay));g.fillStyle='#ef535045';g.fillRect(ax,Math.min(ay,sy),x2-ax,Math.abs(sy-ay));
   g.strokeStyle='#888';L(ax,ay,x2,ay);T((k==='long'?'Long':'Short')+'  TP '+tpP.toFixed(2)+'  SL '+sl.toFixed(2)+'  R:R 2',ax+4,Math.min(ay,by,sy)-4,A.ct)}}}
function box(x,y,parts,col){let cx=x;g.font='bold 12px sans-serif';
 parts.forEach(([s,bg,fn])=>{const wd=g.measureText(s).width+14;g.fillStyle=bg;g.fillRect(cx,y-11,wd,22);g.fillStyle='#fff';g.fillText(s,cx+7,y+4);if(fn)hit.push({x:cx,y:y-11,w:wd,h:22,fn});cx+=wd});
 g.strokeStyle=col;g.lineWidth=1;g.strokeRect(x,y-11,cx-x,22)}
function orders(w){const x0=Math.round(w*.2);
 for(const t of trades){if(!t.open)continue;
  const row=(p,c,parts)=>{const y=Y(p);if(y==null)return;g.strokeStyle=c;g.lineWidth=1;L(0,y,w,y);box(x0,y,parts,c)};
  const f=pl(t,px(t));
  row(t.e,'#1e90ff',[[String(t.lot),'#1e90ff'],[(f>=0?'+':'')+f.toFixed(2)+' USD',f>=0?'#0f7a53':'#8c2f39'],['x','#23303f',()=>closeT(t)]]);
  if(t.tp)row(t.tp,'#26a69a',[[String(t.lot),'#26a69a'],['+'+pl(t,t.tp).toFixed(2)+' USD','#0f7a53'],['x','#23303f',()=>{t.tp=0;dirty()}]]);
  if(t.sl)row(t.sl,'#f5a623',[[String(t.lot),'#f5a623'],[pl(t,t.sl).toFixed(2)+' USD','#8c2f39'],['x','#23303f',()=>{t.sl=0;dirty()}]])}}
function frame(){requestAnimationFrame(frame);if(!bars.length)return;const w=cw.clientWidth,h=cw.clientHeight,vr=ts.getVisibleLogicalRange();
 const sig=[w,h,vr&&vr.from,vr&&vr.to,Y(1000),Y(3000),D.length,trades.length,trades.reduce((a,t)=>a+(t.open?1:0)+t.sl+t.tp,0),bars.length,ci,pend&&pend.b.t,pend&&pend.b.p,ti,tf].join();
 if(sig===last)return;last=sig;const d=devicePixelRatio||1;
 if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
 g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);hit=[];
 (pend?D.concat([{k:tool,a:pend.a,b:pend.b}]):D).forEach(o=>shape(o,w,h));orders(w)}
chart.subscribeClick(p=>{if(!p.point)return;for(const r of hit)if(p.point.x>=r.x&&p.point.x<=r.x+r.w&&p.point.y>=r.y&&p.point.y<=r.y+r.h){r.fn();return}});
// drawing input
const ONE=['h','r','v'];
function sel(){cv.style.pointerEvents=tool?'auto':'none';[...$('tools').children].forEach(b=>b.className=b.dataset.k===tool?'on':'');last=''}
function dirty(){last='';ui()}
cv.onpointerdown=e=>{if(!tool||!bars.length)return;const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,pt=P(x,y);
 if(ONE.includes(tool)){D.push({k:tool,a:pt});tool=null;sel();return}
 if(pend){D.push({k:tool,a:pend.a,b:pt});pend=null;tool=null;sel();return}
 pend={a:pt,b:pt,x0:x,y0:y};cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(!pend)return;const r=cv.getBoundingClientRect();pend.b=P(e.clientX-r.left,e.clientY-r.top)};
cv.onpointerup=e=>{if(!pend)return;const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 if(Math.hypot(x-pend.x0,y-pend.y0)>15){D.push({k:tool,a:pend.a,b:P(x,y)});pend=null;tool=null;sel()}};
[['H','h'],['Ray','r'],['V','v'],['Line','tl'],['Fib','fib'],['Long','long'],['Short','short'],['Box','rect'],['Undo','undo'],['Clear','clr']].forEach(([n,k])=>{
 const b=document.createElement('button');b.textContent=n;b.dataset.k=k;
 b.onclick=()=>{if(k==='undo'){D.pop();dirty();return}if(k==='clr'){D=[];dirty();return}tool=tool===k?null:k;pend=null;sel()};$('tools').appendChild(b)});
// trading with spread (Buy = ask, Sell = bid)
const sp=()=>+$('spr').value||0,px=t=>t.side>0?base[ci].c:base[ci].c+sp(),pl=(t,p)=>(p-t.e)*t.side*t.lot*100;
function trade(side){if(!base.length)return;const bid=base[ci].c,e=side>0?bid+sp():bid,sl=+$('sl').value,tv=+$('tp').value;
 trades.push({id:trades.length+1,side,lot:+$('lot').value||0.01,e,t:base[ci].t,sl:sl?e-side*sl:0,tp:tv?e+side*tv:0,open:true,pnl:0});marks();dirty()}
function cl(t,p,w){t.open=false;t.x=p;t.xt=base[ci].t;t.pnl=pl(t,p);t.why=w;bal+=t.pnl}
function closeT(t){cl(t,px(t),'MAN');marks();dirty()}
function chk(b){let ch=false,s=sp();for(const t of trades){if(!t.open)continue;const long=t.side>0,hi=long?b.h:b.h+s,lo=long?b.l:b.l+s;
  if(t.sl&&(long?lo<=t.sl:hi>=t.sl)){cl(t,t.sl,'SL');ch=true}else if(t.tp&&(long?hi>=t.tp:lo<=t.tp)){cl(t,t.tp,'TP');ch=true}}return ch}
function ui(){if(!base.length)return;const b=base[ci];let fl=0,n=0,m=0;
 for(const t of trades)if(t.open){fl+=pl(t,px(t));n++;m+=t.lot*100*b.c/LEV}
 $('sp').textContent=b.c.toFixed(2);$('bp').textContent=(b.c+sp()).toFixed(2);
 $('bal').textContent=(bal+fl).toFixed(2)+' USD';$('opn').innerHTML=`Open ${n} <b class="${fl>=0?'pos':'neg'}">${fl.toFixed(2)}</b>`;
 const c=trades.filter(t=>!t.open),w=c.filter(t=>t.pnl>0).length;
 $('stats').innerHTML=`${new Date(b.t*1000).toISOString().slice(0,16).replace('T',' ')} UTC | Balance ${bal.toFixed(2)} | Margin ${m.toFixed(2)} (1:${LEV}) | Closed ${c.length} | Win ${c.length?Math.round(w/c.length*100):0}%`;
 $('tr').innerHTML='<tr><th>#</th><th>Side</th><th>Lot</th><th>Entry</th><th>Exit</th><th>P&amp;L</th><th></th></tr>'+
 trades.slice().reverse().slice(0,40).map(t=>{const p=t.open?pl(t,px(t)):t.pnl;
  return `<tr><td>${t.id}</td><td>${t.side>0?'BUY':'SELL'}</td><td>${t.lot}</td><td>${t.e.toFixed(2)}</td><td>${t.open?'open':t.x.toFixed(2)+' '+t.why}</td><td class="${p>=0?'pos':'neg'}">${p.toFixed(2)}</td><td>${t.open?`<button data-c="${t.id}">x</button>`:''}</td></tr>`}).join('')}
$('cls').onclick=()=>{for(const t of trades)if(t.open)cl(t,px(t),'MAN');marks();dirty()};
$('tr').onclick=e=>{const id=e.target.dataset&&e.target.dataset.c,t=id&&trades[id-1];if(t&&t.open)closeT(t)};
$('lm').onclick=()=>$('lot').value=Math.max(.01,+(+$('lot').value-.01).toFixed(2));
$('lp').onclick=()=>$('lot').value=+(+$('lot').value+.01).toFixed(2);
theme();sel();frame();
