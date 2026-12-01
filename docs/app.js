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
 chart.timeScale().setVisibleLogicalRange({from:Math.max(0,bars.length-100),to:bars.length+40});ui()}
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
const LEV=400;let cur=null,cr=null,act=null,down=null,grab=false,rev=0,tool=null,pend=null,hit=[],dz=[],D=[],last='';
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
// screen geometry of a drawing: handles + hit test
const isPos=k=>k==='long'||k==='short';
const FIB=[0,.236,.382,.5,.618,.786,1];
function geo(o,w,h){const ax=X(o.a.t),ay=Y(o.a.p);if(ax==null||ay==null)return null;
 const k=o.k,R=14,near=(v,u)=>Math.abs(v-u)<R,inR=(x,y,x1,y1,x2,y2)=>x>=Math.min(x1,x2)-6&&x<=Math.max(x1,x2)+6&&y>=Math.min(y1,y2)-6&&y<=Math.max(y1,y2)+6;
 if(k==='h')return{ax,ay,H:[['a',w/2,ay]],in:(x,y)=>near(y,ay)};
 if(k==='r')return{ax,ay,H:[['a',ax,ay]],in:(x,y)=>near(y,ay)&&x>=ax-R};
 if(k==='v')return{ax,ay,H:[['a',ax,h/2]],in:(x,y)=>near(x,ax)};
 if(isPos(k)){const bx=X(o.t2),ty=Y(o.tp),sy=Y(o.sl);if(bx==null||ty==null||sy==null)return null;
  return{ax,ay,bx,ty,sy,H:[['tp',ax,ty],['sl',ax,sy],['a',ax,ay],['w',bx,ay]],in:(x,y)=>inR(x,y,ax,ty,bx,sy)}}
 const bx=X(o.b.t),by=Y(o.b.p);if(bx==null||by==null)return null;
 const seg=(x,y)=>{const dx=bx-ax,dy=by-ay,u=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-ax-u*dx,y-ay-u*dy)<R};
 const hit=k==='tl'?seg:k==='rect'?(x,y)=>inR(x,y,ax,ay,bx,by):(x,y)=>x>=Math.min(ax,bx)-R&&FIB.some(v=>near(y,Y(o.b.p+(o.a.p-o.b.p)*v)));
 const mx=(ax+bx)/2,my=(ay+by)/2;
 return{ax,ay,bx,by,H:k==='rect'?[['aa',ax,ay],['bb',bx,by],['ab',ax,by],['ba',bx,ay],['-a',mx,ay],['-b',mx,by],['a-',ax,my],['b-',bx,my]]:[['a',ax,ay],['b',bx,by]],in:hit}}
function tag(text,cx,y,bg){g.font='11px sans-serif';const wd=g.measureText(text).width+12;g.fillStyle=bg;g.fillRect(cx-wd/2,y-9,wd,18);T(text,cx-wd/2+6,y+4,'#fff')}
function shape(o,w,h){const q=geo(o,w,h);if(!q)return;const A=TH[TN[ti]],col=o.c||A.ln,{ax,ay,bx,by}=q,k=o.k;
 g.strokeStyle=col;g.lineWidth=o.w||1.5;g.font='12px sans-serif';g.setLineDash([[],[8,5],[2,4]][o.s||0]);
 if(k==='h'){L(0,ay,w,ay);T(o.a.p.toFixed(2),4,ay-4,col)}else if(k==='r')L(ax,ay,w,ay);else if(k==='v')L(ax,0,ax,h);
 else if(k==='tl')L(ax,ay,bx,by);
 else if(k==='rect'){if(o.f!=='none'){g.fillStyle=(o.f||col)+'33';g.fillRect(ax,ay,bx-ax,by-ay)}g.strokeRect(ax,ay,bx-ax,by-ay)}
 else if(k==='fib')FIB.forEach(v=>{const p=o.b.p+(o.a.p-o.b.p)*v,y=Y(p),x0=Math.min(ax,bx);L(x0,y,w,y);T(v+' ('+p.toFixed(2)+')',x0+4,y-3,col)});
 else{const{ty,sy}=q,e=o.a.p,rw=Math.abs(o.tp-e),rk=Math.abs(e-o.sl),pc=v=>v.toFixed(2)+' ('+(v/e*100).toFixed(3)+'%)',mx=(ax+bx)/2;
  g.fillStyle='#26a69a45';g.fillRect(ax,Math.min(ay,ty),bx-ax,Math.abs(ty-ay));g.fillStyle='#ef535045';g.fillRect(ax,Math.min(ay,sy),bx-ax,Math.abs(sy-ay));
  g.strokeStyle='#777';g.lineWidth=1;L(ax,ay,bx,ay);
  if(o===cur){const up=k==='long'?-1:1;tag('Target: '+pc(rw),mx,ty+up*12,'#0f7a53');tag('Stop: '+pc(rk),mx,sy-up*12,'#8c2f39')}
  tag((k==='long'?'Long':'Short')+'  R:R '+(rk?(rw/rk).toFixed(2):'-'),mx,ay,'#444a55')}
 g.setLineDash([]);
 if(o.tx){g.font='bold 13px sans-serif';T(o.tx,k==='h'?w*.45:k==='v'?ax+6:Math.min(ax,bx??ax)+4,k==='v'?70:Math.min(ay,by??ay)-8,col)}
 if(o===cur&&!o.lk){g.lineWidth=2;for(const[,x,y]of q.H){g.fillStyle=A.bg;g.strokeStyle='#2962ff';g.beginPath();g.arc(x,y,7,0,7);g.fill();g.stroke()}}}
function box(x,y,parts,col){let cx=x;g.font='bold 12px sans-serif';
 parts.forEach(([s,bg,fn])=>{const wd=g.measureText(s).width+14;g.fillStyle=bg;g.fillRect(cx,y-11,wd,22);g.fillStyle='#fff';g.fillText(s,cx+7,y+4);if(fn)hit.push({x:cx,y:y-11,w:wd,h:22,fn});cx+=wd});
 g.strokeStyle=col;g.lineWidth=1;g.strokeRect(x,y-11,cx-x,22)}
function orders(w){const x0=Math.max(84,Math.round(w*.2)),ch=cw.clientHeight;
 for(const t of trades){if(!t.open)continue;
  const row=(p,c,parts,k)=>{const y=Y(p);if(y==null)return;g.strokeStyle=c;g.lineWidth=k?1.5:1;
   if(k)g.setLineDash([6,4]);L(0,y,w,y);g.setLineDash([]);box(x0,y,parts,c);if(k)dz.push({y,t,k})};
  const f=pl(t,px(t));
  row(t.e,'#1e90ff',[[String(t.lot),'#1e90ff'],[(f>=0?'+':'')+f.toFixed(2)+' USD',f>=0?'#0f7a53':'#8c2f39'],['x','#23303f',()=>closeT(t)]]);
  if(t.tp)row(t.tp,'#26a69a',[[String(t.lot),'#26a69a'],['+'+pl(t,t.tp).toFixed(2)+' USD','#0f7a53'],['x','#23303f',()=>{t.tp=0;dirty()}]],'tp');
  if(t.sl)row(t.sl,'#f5a623',[[String(t.lot),'#f5a623'],[pl(t,t.sl).toFixed(2)+' USD','#8c2f39'],['x','#23303f',()=>{t.sl=0;dirty()}]],'sl');
  const ye=Y(t.e);
  if(ye!=null)[['tp','TP','#26a69a'],['sl','SL','#f5a623']].forEach(([k,s,c],i)=>{if(t[k])return;
   const x=6+i*42,wd=36,fn=()=>{const d=Math.max(30,ch*.1)*t.side,p=cs.coordinateToPrice(ye-(k==='tp'?d:-d));if(p!=null){t[k]=+p.toFixed(2);dirty()}};
   g.fillStyle='#0e1117cc';g.fillRect(x,ye-11,wd,22);g.setLineDash([2,3]);g.strokeStyle=c;g.lineWidth=1.5;g.strokeRect(x,ye-11,wd,22);g.setLineDash([]);
   g.font='bold 12px sans-serif';T(s,x+9,ye+4,c);hit.push({x,y:ye-11,w:wd,h:22,fn})})}}
function frame(){requestAnimationFrame(frame);if(!bars.length)return;const w=cw.clientWidth,h=cw.clientHeight,vr=ts.getVisibleLogicalRange();
 const sig=[w,h,vr&&vr.from,vr&&vr.to,Y(1000),Y(3000),D.length,trades.length,trades.reduce((a,t)=>a+(t.open?1:0)+t.sl+t.tp,0),bars.length,ci,ti,tf,rev].join();
 if(sig===last)return;last=sig;const d=devicePixelRatio||1;
 if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
 g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);hit=[];dz=[];
 g.save();g.beginPath();g.rect(0,0,w-cs.priceScale().width(),h-ts.height());g.clip();
 if(!hidden)D.forEach(o=>shape(o,w,h));orders(w);g.restore();
 if(tool&&cr){if(pend)shape(make(pend,P(cr.x,cr.y)),w,h);
  g.strokeStyle='#2962ff';g.lineWidth=1;g.setLineDash([4,4]);L(0,cr.y,w,cr.y);L(cr.x,0,cr.x,h);g.setLineDash([]);
  g.fillStyle='#2962ff';g.beginPath();g.arc(cr.x,cr.y,4,0,7);g.fill();
  const p=cs.coordinateToPrice(cr.y);if(p!=null)tag(p.toFixed(2),w-90,cr.y,'#111')}}
chart.subscribeClick(p=>{if(!p.point)return;for(const r of hit)if(p.point.x>=r.x&&p.point.x<=r.x+r.w&&p.point.y>=r.y&&p.point.y<=r.y+r.h){r.fn();return}});
// drawing input (TradingView style: move cursor, tap to place; tap a drawing to edit)
const ONE=['h','r','v','long','short'],COL=['#2962ff','#111111','#ef5350','#26a69a','#f5a623','#ffffff'];
function el(tag_,css,parent){const e=document.createElement(tag_);e.style.cssText=css;parent.appendChild(e);return e}
const barCss='position:absolute;z-index:5;left:50%;transform:translateX(-50%);display:none;gap:6px;align-items:center;white-space:nowrap;background:#1e222d;color:#d1d4dc;border-radius:8px;padding:5px 8px;box-shadow:0 2px 8px #0008';
const hint=el('div',barCss+';top:6px',cw),edit=el('div',barCss+';bottom:34px',cw),htx=el('span','',hint);
let locked=false,hidden=false,nt=0;const tip=el('div',barCss+';bottom:70px;pointer-events:none',cw);
function note_(s){tip.textContent=s;tip.style.display='flex';clearTimeout(nt);nt=setTimeout(()=>tip.style.display='none',1200)}
const btn=(bar,n,fn)=>{const b=el('button','',bar);b.textContent=n;b.onclick=fn;return b};
btn(hint,'Cancel',()=>{tool=null;sel()});
edit.style.top='6px';edit.style.bottom='auto';edit.style.gap='1px';edit.style.padding='3px';edit.style.maxWidth='98%';
const sub_=el('div',barCss+';top:54px;flex-wrap:wrap;white-space:normal;justify-content:center;width:240px',cw);
const SW=['#2962ff','#111111','#ffffff','#787b86','#ef5350','#f5a623','#ffeb3b','#26a69a','#00bcd4','#9c27b0'];
function swatches(key){const open_=sub_.style.display==='flex'&&sub_.dataset.k===key;sub_.innerHTML='';if(open_){sub_.style.display='none';return}
 sub_.dataset.k=key;sub_.style.display='flex';
 SW.forEach(c=>{const b=btn(sub_,'',()=>{cur[key]=c;sub_.style.display='none';paint();dirty()});b.style.cssText='width:36px;height:30px;background:'+c});
 if(key==='f')btn(sub_,'No fill',()=>{cur.f='none';sub_.style.display='none';paint();dirty()})}
function textBox(){sub_.innerHTML='';sub_.dataset.k='tx';sub_.style.display='flex';
 const i=el('input','width:170px',sub_);i.value=cur.tx||'';i.placeholder='Analysis likhein';
 i.oninput=()=>{cur.tx=i.value;dirty()};btn(sub_,'OK',()=>sub_.style.display='none');i.focus()}
const eb={};
[['c','Line color','<path d="M4 17L15 6l3 3L7 20H4z"/>',()=>swatches('c')],
['f','Fill color','<path d="M5 12l7-7 6 6-7 7zM20 15v2"/>',()=>swatches('f')],
['tx','Text','<path d="M5 6V4h14v2M12 4v14M9 18h6"/>',textBox],
['w','Width','',()=>{cur.w=(Math.floor(cur.w||1)%4)+1;paint();dirty()}],
['s','Line style','',()=>{cur.s=((cur.s||0)+1)%3;paint();dirty()}],
['cp','Clone','<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M5 15V6a1 1 0 011-1h9"/>',()=>{const o=JSON.parse(JSON.stringify(cur));o.lk=false;
  [o.a,o.b].forEach(q=>{if(q){const y=Y(q.p);q.p=cs.coordinateToPrice(y+24)}});if(isPos(o.k)){const d=o.a.p-cur.a.p;o.tp+=d;o.sl+=d}D.push(o);pick(o)}],
['fr','Front / back','<path d="M12 3l9 5-9 5-9-5zM3 14l9 5 9-5"/>',()=>{const i=D.indexOf(cur),top=i===D.length-1;D.splice(i,1);top?D.unshift(cur):D.push(cur);note_(top?'Peeche':'Aage');dirty()}],
['lk','Lock','<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',()=>{cur.lk=!cur.lk;paint();dirty()}],
['del','Delete','<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',()=>{D.splice(D.indexOf(cur),1);pick(null)}],
['ok','Done','<path d="M5 12l5 5 9-10"/>',()=>pick(null)]].forEach(([k,n,svg,fn])=>{const b=btn(edit,'',fn);b.title=n;b.setAttribute('aria-label',n);b.dataset.e=k;
 b.style.cssText='width:34px;height:34px;padding:5px;border:0';b.innerHTML=svg?`<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">${svg}</svg>`:'';eb[k]=b});
function paint(){if(!cur)return;eb.w.textContent=Math.floor(cur.w||1)+'px';eb.w.style.fontSize='11px';eb.w.style.padding='0';
 eb.s.textContent=['\u2014','- -','\u00b7\u00b7\u00b7'][cur.s||0];
 eb.c.style.borderBottom='3px solid '+(cur.c||TH[TN[ti]].ln);eb.f.style.borderBottom='3px solid '+(cur.f&&cur.f!=='none'?cur.f:'transparent');
 eb.lk.style.background=cur.lk?'#2962ff':''}
function bars_(){hint.style.display=tool?'flex':'none';htx.textContent=pend?'2/2: cursor move karein, phir tap':'Cursor move karein, phir tap';
 edit.style.display=cur&&!tool?'flex':'none';sub_.style.display='none';paint();rev++;last=''}
function pick(o){cur=o;bars_();ui()}
function sel(){pend=null;cur=null;cr=tool?{x:cw.clientWidth*.5,y:cw.clientHeight*.5}:null;[...$('tools').children].forEach(b=>b.classList.toggle('on',b.dataset.k===tool));bars_()}
function dirty(){rev++;last='';ui()}
function make(a,b){return{k:tool,a,b}}
function place(){const pt=P(cr.x,cr.y);if(pt.p==null||pt.t==null||isNaN(pt.t))return;let o;
 if(!ONE.includes(tool)){if(!pend){pend=pt;bars_();return}o=make(pend,pt)}
 else if(isPos(tool)){const u=tool==='long'?-1:1,l=ts.coordinateToLogical(cr.x),dy=Math.max(30,cw.clientHeight*.12);
  const vr=ts.getVisibleLogicalRange(),len=Math.max(5,Math.round((vr.to-vr.from)*.25));
  o={k:tool,a:pt,t2:l2t(l+len),tp:cs.coordinateToPrice(cr.y+u*dy),sl:cs.coordinateToPrice(cr.y-u*dy)}}
 else o={k:tool,a:pt};
 D.push(o);tool=null;sel();pick(o)}
// move a stored point by screen pixels
const shift=(pt,dx,dy)=>P(X(pt.t)+dx,Y(pt.p)+dy);
function drag(dx,dy){const{o,id,s}=act;
 if(id==='all'){o.a=shift(s.a,dx,dy);if(s.b)o.b=shift(s.b,dx,dy);
  if(isPos(o.k)){const d=o.a.p-s.a.p;o.tp=s.tp+d;o.sl=s.sl+d;o.t2=o.a.t+(s.t2-s.a.t)}}
 else if(id==='tp'||id==='sl'){const p=cs.coordinateToPrice(Y(s[id])+dy),up=(o.k==='long')===(id==='tp');o[id]=up?Math.max(p,o.a.p):Math.min(p,o.a.p)}
 else if(id==='w'){const t=l2t(ts.coordinateToLogical(X(s.t2)+dx));if(t>o.a.t)o.t2=t}
 else if(isPos(o.k)){act.id='all';drag(dx,dy);act.id=id;return}
 else if(o.k==='rect'){const[i,j]=id;
  if(i!=='-')o[i].t=l2t(ts.coordinateToLogical(X(s[i].t)+dx));if(j!=='-')o[j].p=cs.coordinateToPrice(Y(s[j].p)+dy)}
 else o[id]=shift(s[id],dx,dy);
 dirty()}
const pos=e=>{const r=cw.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
function find(x,y){if(locked||hidden)return null;const w=cw.clientWidth,h=cw.clientHeight;
 if(cur){const q=geo(cur,w,h);if(q)for(const[id,hx,hy]of q.H)if(Math.hypot(x-hx,y-hy)<22)return{o:cur,id}}
 for(let i=D.length-1;i>=0;i--){const q=geo(D[i],w,h);if(q&&q.in(x,y))return{o:D[i],id:'all'}}return null}
cw.addEventListener('pointerdown',e=>{grab=false;down=null;if(!bars.length||e.target.closest('button'))return;const m=pos(e);down=m;
 if(tool){grab=true;act={c:{...cr}}}
 else{if(hit.some(r=>m.x>=r.x&&m.x<=r.x+r.w&&m.y>=r.y&&m.y<=r.y+r.h))return;
  const z=dz.find(z=>Math.abs(m.y-z.y)<16);
  if(z){grab=true;act={ord:z.t,k:z.k,s:z.t[z.k]}}
  else{const f=find(m.x,m.y);if(!f)return;if(f.o.lk){pick(f.o);return}
   grab=true;act={o:f.o,id:f.id,s:JSON.parse(JSON.stringify(f.o))};pick(f.o)}}
 chart.applyOptions({handleScroll:false,handleScale:false});cw.setPointerCapture(e.pointerId)},true);
cw.addEventListener('pointermove',e=>{if(!grab||!down)return;const m=pos(e),dx=m.x-down.x,dy=m.y-down.y;
 if(tool){cr={x:Math.max(0,Math.min(cw.clientWidth,act.c.x+dx)),y:Math.max(0,Math.min(cw.clientHeight,act.c.y+dy))};rev++}
 else if(Math.hypot(dx,dy)>4){act.ord?dragOrd(dy):drag(dx,dy)}},true);
function up(e){if(!down)return;const m=pos(e),tap=Math.hypot(m.x-down.x,m.y-down.y)<8;
 if(grab){chart.applyOptions({handleScroll:true,handleScale:true});if(tool&&tap&&e.type==='pointerup')place()}else if(tap&&cur)pick(null);
 down=null;act=null}
cw.addEventListener('pointerup',up,true);cw.addEventListener('pointercancel',up,true);
// keep the chart from panning while a drawing is being handled
['touchstart','mousedown'].forEach(n=>cw.addEventListener(n,e=>{if(grab&&!e.target.closest('button'))e.stopPropagation()},true));
const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="2"/>`,ic=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const ICON={
tl:'<path d="M6.5 17.5l11-11"/>'+dot(5,19)+dot(19,5),
h:'<path d="M2 12h8M14 12h8"/>'+dot(12,12),
r:'<path d="M7 12h15"/>'+dot(5,12),
v:'<path d="M12 2v8M12 14v8"/>'+dot(12,12),
fib:'<path d="M3 4h18M3 9.5h18M3 14.5h18M3 20h18"/>',
long:'<path d="M3 20h18M3 13h18M12 10V3M8.5 6.5L12 3l3.5 3.5"/>',
short:'<path d="M3 4h18M3 11h18M12 14v7M8.5 17.5L12 21l3.5-3.5"/>',
rect:'<rect x="4" y="6" width="16" height="12"/>',
lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
eye:'<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/>',
undo:'<path d="M9 7L4 12l5 5M4 12h10a6 6 0 016 6"/>',
clr:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'};
[['Trend line','tl'],['Horizontal line','h'],['Ray','r'],['Vertical line','v'],['Fibonacci','fib'],['Long position','long'],['Short position','short'],['Box','rect'],['Lock drawings','lock'],['Hide drawings','eye'],['Undo','undo'],['Clear all','clr']].forEach(([n,k])=>{
 const b=document.createElement('button');b.innerHTML=ic(ICON[k]);b.dataset.k=k;b.title=n;b.setAttribute('aria-label',n);
 b.onclick=()=>{
  if(k==='lock'){locked=!locked;b.classList.toggle('act',locked);pick(null);note_(locked?'Drawings lock':'Drawings unlock');return}
  if(k==='eye'){hidden=!hidden;b.classList.toggle('act',hidden);pick(null);note_(hidden?'Drawings chhup gayin':'Drawings wapas');return}
  if(k==='undo'){D.pop();pick(null);note_(n);return}if(k==='clr'){D=[];pick(null);note_(n);return}
  tool=tool===k?null:k;if(tool&&hidden)$('tools').querySelector('[data-k=eye]').click();
  note_(n);sel()};$('tools').appendChild(b)});
$('tt').onclick=()=>{const off=$('tools').classList.toggle('off');$('tt').className=off?'':'on';if(off){tool=null;sel()}rev++};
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
// ===== v4: auto save (CSV in IndexedDB, drawings/trades/settings in localStorage) =====
let ready=false,fname='',saved='';
const idb=(mode,fn)=>new Promise((ok,no)=>{const o=indexedDB.open('chartlab',1);
 o.onupgradeneeded=()=>o.result.createObjectStore('kv');o.onerror=()=>no(o.error);
 o.onsuccess=()=>{const db=o.result,x=db.transaction('kv',mode),q=fn(x.objectStore('kv'));
  x.oncomplete=()=>{db.close();ok(q.result)};x.onerror=x.onabort=()=>{db.close();no(x.error)}}});
function save(){if(!ready||!base.length)return;
 const s=JSON.stringify({name:fname,D,trades,bal,t:base[ci].t,tf,on,lot:$('lot').value,sl:$('sl').value,tp:$('tp').value,spr:$('spr').value});
 if(s!==saved)try{localStorage.st=s;saved=s}catch(e){}}
const note=()=>{const d=x=>new Date(x*1000).toISOString().slice(0,10);
 $('info').textContent=`${fname}: ${base.length} bars, ${d(base[0].t)} to ${d(base[base.length-1].t)}`};
const load0=load;
load=function(txt,name){const keep=name===fname?D:[];load0(txt,name);if(!base.length)return;
 ready=true;fname=name;D=keep;pick(null);dirty();save();
 idb('readwrite',s=>s.put({name,base},'data')).catch(()=>{$('info').textContent='CSV save nahi hui'})};
async function restore(){try{const d=await idb('readonly',s=>s.get('data'));if(!d||base.length)return;
 let st={};try{st=JSON.parse(localStorage.st||'{}')}catch(e){}
 if(st.name!==d.name)st={};
 [...$('tfs').children].forEach((b,i)=>{const k=Object.keys(TF);if(i<k.length){if(TF[k[i]]===st.tf)b.click()}
  else{const n=['ema','sma','rsi'][i-k.length];if(st.on&&st.on[n]!==on[n])b.click()}});
 ['lot','sl','tp','spr'].forEach(k=>{if(st[k]!=null)$(k).value=st[k]});
 base=d.base;fname=d.name;D=st.D||[];trades=st.trades||[];bal=st.bal??10000;
 ci=Math.min(base.length-1,2000);
 if(st.t){let i=base.findIndex(b=>b.t>st.t);ci=Math.max(1,(i<0?base.length:i)-1)}
 build();note();dirty()}catch(e){}finally{ready=true}}
restore();setInterval(save,1000);
addEventListener('pagehide',save);document.addEventListener('visibilitychange',save);
// ===== v5: draggable TP/SL, full screen, Home (analytics + streak) =====
function dragOrd(dy){const{ord:t,k,s}=act;let p=cs.coordinateToPrice(Y(s)+dy);if(p==null)return;
 const m=Math.max(.01,t.e*1e-5),up=(t.side>0)===(k==='tp');p=up?Math.max(p,t.e+m):Math.min(p,t.e-m);t[k]=+p.toFixed(2);dirty()}
// journal of closed trades (kept even when a new CSV is loaded)
const START=10000;let jrnl=null;
try{jrnl=JSON.parse(localStorage.jr||'null')}catch(e){}
if(!Array.isArray(jrnl)){jrnl=[];try{const s0=JSON.parse(localStorage.st||'{}');(s0.trades||[]).forEach(t=>{if(!t.open&&typeof t.pnl==='number')jrnl.push({p:t.pnl,s:t.side,at:Date.now()})});localStorage.jr=JSON.stringify(jrnl)}catch(e){}}
function jSave(){try{localStorage.jr=JSON.stringify(jrnl)}catch(e){}}
const cl5=cl;cl=function(t,p,w){const was=t.open;cl5(t,p,w);
 if(was&&!t.open){jrnl.push({p:t.pnl,s:t.side,at:Date.now()});if(jrnl.length>2000)jrnl=jrnl.slice(-2000);jSave()}};
function jStats(){const n=jrnl.length,w=jrnl.filter(x=>x.p>0),l=jrnl.filter(x=>x.p<0);
 const gw=w.reduce((a,x)=>a+x.p,0),gl=-l.reduce((a,x)=>a+x.p,0),tot=gw-gl;
 const r=jrnl.map(x=>x.p/START),m=n?r.reduce((a,b)=>a+b,0)/n:0,sd=n>1?Math.sqrt(r.reduce((a,b)=>a+(b-m)*(b-m),0)/(n-1)):0;
 return{n,w:w.length,l:l.length,be:n-w.length-l.length,tot,bal:START+tot,wr:n?w.length/n*100:0,pf:gl?gw/gl:(gw?Infinity:0),avg:n?tot/n:0,sh:sd?m/sd:0}}
// streak (consecutive days the app was opened)
const dk=d=>{const z=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate())};
let sk={cur:0,best:0,last:''};try{sk=Object.assign(sk,JSON.parse(localStorage.sk||'{}'))}catch(e){}
(function(){const now=new Date(),td=dk(now),y=new Date(now);y.setDate(y.getDate()-1);
 if(sk.last!==td){sk.cur=sk.last===dk(y)?sk.cur+1:1;sk.last=td;sk.best=Math.max(sk.best,sk.cur);try{localStorage.sk=JSON.stringify(sk)}catch(e){}}})();
const FL=[['Spark',1,'#ffb74d'],['Flame',3,'#ff9800'],['Blaze',7,'#ff5722'],['Inferno',14,'#ec407a'],['Blue flame',30,'#29b6f6'],['Golden flame',100,'#ffd54f']];
const flame=(c,s)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24"><path fill="${c}" d="M12 2c.6 3.2 5 5.4 5 10.5a5 5 0 01-10 0c0-2.2 1-3.6 2.2-4.8.2 1.6.9 2.6 2 3C10.6 7.6 10.8 4.6 12 2z"/></svg>`;
const flameNow=()=>FL.filter(a=>sk.cur>=a[1]).pop()||FL[0];
const money=v=>(v<0?'-':'')+'$'+Math.abs(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
// home screen
const HM=$('home');let pm='d';
const HI={b:'<path d="M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>',w:'<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2"/><circle cx="17" cy="17" r="2"/>',
 s:'<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',p:'<path d="M12 3v18M16 7.5C15 6 13.5 5.5 12 5.5c-2 0-3.5 1-3.5 2.5 0 4 7 2 7 6 0 1.5-1.5 2.5-3.5 2.5-1.5 0-3-.5-4-2"/>',
 h:'<path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/>'};
const card=(cls,lab,val,sub,icon)=>`<div class="card ${cls}"><div class="ibox">${ic(icon)}</div><small>${lab}</small><div class="v">${val}</div>${sub}</div>`;
const bd=(t,neg)=>`<span class="badge${neg?' n':''}">${t}</span>`;
function homeR(){const s=jStats(),n=s.n,pc=s.tot/START*100,fl=flameNow();
 const pf=!n?'-':s.pf===Infinity?'&infin;':s.pf.toFixed(2),sh=n>1?s.sh.toFixed(2):'-',rt=s.sh<0?'Poor':s.sh<1?'Okay':s.sh<2?'Good':'Great';
 $('stk').innerHTML=flame('#fff',18)+'<span>'+sk.cur+' day streak</span>';$('stk').style.background='linear-gradient(135deg,'+fl[2]+',#c2185b)';
 $('cards').innerHTML=
  card('w2','Account Balance (Demo)',money(s.bal),bd((s.tot>=0?'+':'')+money(s.tot),s.tot<0)+' '+bd((pc>=0?'+':'')+pc.toFixed(2)+'%',pc<0),HI.b)+
  card('','Win Rate',n?s.wr.toFixed(2)+'%':'-',n?`${s.w}W / ${s.l}L / ${s.be}BE`:'<small>Koi trade nahi</small>',HI.w)+
  card('','Sharpe Ratio',sh,n>1?bd(rt,s.sh<0):'<small>2+ trades chahiye</small>',HI.s)+
  card('w2','Profit Factor',pf,'<small>Avg. P/L:</small> '+bd(money(s.avg),s.avg<0),HI.p);
 $('m1').className=pm==='t'?'on':'';$('m2').className=pm==='d'?'on':''}
function pnlPts(){const o=[{y:0,l:'Start'}];
 if(pm==='t'){let c=0;jrnl.forEach((x,i)=>o.push({y:(c+=x.p),l:'#'+(i+1)}))}
 else{const by={};jrnl.forEach(x=>{const k=dk(new Date(x.at));by[k]=(by[k]||0)+x.p});let c=0;Object.keys(by).sort().forEach(k=>o.push({y:(c+=by[k]),l:k.slice(5)}))}
 return o}
function drawPnl(){const c=$('pc'),d=devicePixelRatio||1,w=c.clientWidth,h=c.clientHeight;if(!w)return;
 c.width=Math.round(w*d);c.height=Math.round(h*d);const q=c.getContext('2d');q.setTransform(d,0,0,d,0,0);q.clearRect(0,0,w,h);q.font='11px sans-serif';
 const pp=pnlPts();if(pp.length<2){q.fillStyle='#888';q.textAlign='center';q.fillText('Abhi koi closed trade nahi. Chart par trade karein.',w/2,h/2);return}
 const ys=pp.map(a=>a.y),mx=Math.max(0,...ys),mn=Math.min(0,...ys),pad=(mx-mn)*.12||1,hi=mx+pad,lo=mn-pad,L0=46,R0=10,T0=8,B0=22;
 const xx=i=>L0+(w-L0-R0)*i/(pp.length-1),yy=v=>T0+(h-T0-B0)*(hi-v)/(hi-lo);
 q.strokeStyle='#ffffff14';q.fillStyle='#8a8f9a';q.lineWidth=1;
 for(let k=0;k<=4;k++){const v=lo+(hi-lo)*k/4,y=yy(v);q.beginPath();q.moveTo(L0,y);q.lineTo(w-R0,y);q.stroke();q.textAlign='right';q.fillText((v<0?'-':'')+'$'+Math.abs(Math.round(v)),L0-6,y+4)}
 q.beginPath();q.moveTo(xx(0),yy(0));pp.forEach((a,i)=>q.lineTo(xx(i),yy(a.y)));q.lineTo(xx(pp.length-1),yy(0));q.closePath();q.fillStyle='rgba(34,195,214,.18)';q.fill();
 q.strokeStyle='#ffffff40';q.setLineDash([4,4]);q.beginPath();q.moveTo(L0,yy(0));q.lineTo(w-R0,yy(0));q.stroke();q.setLineDash([]);
 q.strokeStyle='#22c3d6';q.lineWidth=2;q.beginPath();pp.forEach((a,i)=>i?q.lineTo(xx(i),yy(a.y)):q.moveTo(xx(i),yy(a.y)));q.stroke();
 q.fillStyle='#8a8f9a';q.textAlign='center';[0,Math.floor((pp.length-1)/2),pp.length-1].filter((v,i,a)=>a.indexOf(v)===i).forEach(i=>q.fillText(pp[i].l,Math.min(w-R0-14,Math.max(L0+14,xx(i))),h-6))}
function homeShow(){stop();homeR();HM.classList.add('show');setTimeout(drawPnl,30)}
$('hm').innerHTML=ic(HI.h);$('hm').onclick=homeShow;
$('hgo').onclick=()=>{HM.classList.remove('show');rev++;last=''};
$('m1').onclick=()=>{pm='t';homeR();drawPnl()};$('m2').onclick=()=>{pm='d';homeR();drawPnl()};
let rt_=0;$('rst').onclick=()=>{const b=$('rst');if(!rt_){b.textContent='Pakka? Dobara tap karein';rt_=setTimeout(()=>{rt_=0;b.textContent='Reset analytics'},3000);return}
 clearTimeout(rt_);rt_=0;b.textContent='Reset analytics';jrnl=[];jSave();homeR();drawPnl()};
addEventListener('resize',()=>{if(HM.classList.contains('show'))drawPnl()});
// streak achievements
const ACH=$('ach');
$('stk').onclick=()=>{const un=FL.filter(a=>sk.best>=a[1]).length,now=flameNow();
 ACH.innerHTML=`<div class="am"><b style="font-size:18px">Flame achievements</b><div style="opacity:.7;margin:4px 0">${un} of ${FL.length} unlocked</div>
 <div style="opacity:.6;font-size:12px;margin-bottom:6px">Roz app kholne se streak badhti hai. Unlock hui flames streak toot'ne par bhi aap ki rehti hain.</div>
 ${FL.map(a=>{const ok=sk.best>=a[1];return`<div class="ar"><span style="opacity:${ok?1:.35}">${flame(a[2],38)}</span><div style="flex:1"><b>${a[0]}</b><div style="opacity:.65;font-size:12px">${a[1]}-day streak${a===now?' &middot; Current flame':''}</div></div><span style="opacity:.7">${ok?'&#10003; Unlocked':'Locked'}</span></div>`}).join('')}
 <div style="text-align:center;opacity:.7;margin:10px 0">Longest streak: <b>${sk.best} days</b></div><button data-x="1" style="width:100%;padding:10px">Close</button></div>`;
 ACH.classList.add('show')};
ACH.onclick=e=>{if(e.target===ACH||e.target.dataset.x)ACH.classList.remove('show')};
// full screen (chart ko poori screen par)
const fsb=el('button','position:absolute;z-index:4;left:6px;top:6px;width:34px;height:34px;padding:6px;background:#1e222dd9;border:1px solid var(--b)',cw);
fsb.setAttribute('aria-label','Full screen');
const FSI={on:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',off:'<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'};
function fsSet(){fsb.innerHTML=ic(document.body.classList.contains('fs')?FSI.off:FSI.on)}
fsb.onclick=()=>{document.body.classList.toggle('fs');fsSet();rev++;last='';setTimeout(()=>{rev++;last=''},120)};fsSet();
homeR();setTimeout(drawPnl,60);
