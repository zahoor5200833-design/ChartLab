const $=id=>document.getElementById(id);
let base=[],ci=0,tf=60,tmr=null,bars=[],trades=[],bal=10000;
let ema=[],sma=[],ag=[],al=[],rsi=[];const on={ema:true,sma:false,rsi:false};
const TF={'1m':60,'5m':300,'15m':900,'1h':3600,'4h':14400,'1D':86400};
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
