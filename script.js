/* Step 2: airports and flights now come from the database (api.js) */
const CITIES={};
const FL=[];
const toFL=r=>({id:r.flightno,fid:r.flightid,f:r.fromairportcode,t:r.toairportcode,d:r.dep,a:r.arr,dur:r.duration,p:Number(r.fare),left:r.seatsleft,ac:r.aircraft_model,st:r.status,gate:r.gate||'-'});
const BK=[]; /* filled from the database (api.js) by loadBK() */
const CREW=[]; /* [name,role,flightno,aircraft,status,crewid,licenseno,flighthours] from the database */
const loadFlights=async()=>{FL.splice(0,FL.length,...(await API.getAllFlights()).map(toFL))};
const loadCrew=async()=>{CREW.splice(0,CREW.length,...(await API.getCrewRoster()).map(c=>[c.name,c.role,c.flightno||'-',c.aircraft_model||'-',c.status,c.crewid,c.licenseno||'-',c.flighthours!=null?c.flighthours+' h':'-']))};
const CMP=[];const cmpMap=c=>{const m=/PNR\s+(\w+)/i.exec(c.subject||'')||/\b(PK[A-Z0-9]{3,6})\b/.exec(c.message||'');return{id:'CMP-'+c.complaintid,cid:c.complaintid,n:c.fullname||'-',pnr:m?m[1]:'-',cat:String(c.subject||'').replace(/\s*-\s*PNR.*$/i,''),d:c.message,st:c.status}};
const loadCMP=async()=>{CMP.splice(0,CMP.length,...(await API.getComplaints()).map(cmpMap))};
const DEST=[['KHI','LHE','linear-gradient(160deg,#00573F,#0b3b52)'],['LHE','LHR','linear-gradient(160deg,#0b3b52,#1d2b53)'],['KHI','DXB','linear-gradient(160deg,#8a6a1f,#00573F)'],['ISB','DXB','linear-gradient(160deg,#00382A,#2F80ED)']];
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const money=n=>'PKR '+n.toLocaleString('en-US');
const S={trip:'Round trip',from:'KHI',to:'LHE',dep:'',cls:'Economy',flight:null,seat:null,pnr:null,pax:null};
const stCls={Scheduled:'p-i',Boarding:'p-ok',Departed:'p-ok',Delayed:'p-w',Cancelled:'p-b',Paid:'p-ok',Confirmed:'p-ok',Pending:'p-w',Refunded:'p-b',Cancelled:'p-b','On duty':'p-ok',Rest:'p-w'};
const pill=t=>`<span class="pill ${stCls[t]||'p-i'}">${t}</span>`;
const iso=d=>d.toISOString().slice(0,10);

/* search form */
const opt=(sel,v)=>{sel.innerHTML=Object.entries(CITIES).map(([k,n])=>`<option value="${k}">${n} (${k})</option>`).join('');sel.value=v};
const today=new Date(),d1=new Date(today.getTime()+864e5*3),d2=new Date(today.getTime()+864e5*10);
S.dep=iso(d1);$('#dep').value=S.dep;$('#ret').value=iso(d2);$('#dep').min=iso(today);
$$('input[name=trip]').forEach(r=>r.onchange=()=>{S.trip=r.value;$('#ret').disabled=r.value==='One way'});
$$('.tabs button').forEach(b=>b.onclick=()=>{$$('.tabs button').forEach(x=>x.classList.toggle('on',x===b));$$('.pn').forEach(f=>f.classList.toggle('on',f.dataset.p===b.dataset.p))});
const syncRet=()=>{$('#ret').min=$('#dep').value;if($('#ret').value&&$('#ret').value<$('#dep').value)$('#ret').value=$('#dep').value};$('#dep').onchange=syncRet;syncRet();
const msg=(f,t)=>{f.querySelector('.msg').textContent=t};
$$('.pn[data-p=checkin]')[0].onsubmit=async e=>{e.preventDefault();const f=e.target,b=await findBk($('#ci1').value,$('#ci2').value);msg(f,!b?'No booking found. Check the reference and last name.':isCan(b)?'This booking is cancelled.':`Check-in open for ${b[1]} on ${b[2]} (${b[3]}), seat ${b[6]}.`)};
$$('.pn[data-p=booking]')[0].onsubmit=async e=>{e.preventDefault();const f=e.target,b=await findBk($('#mb1').value,$('#mb2').value);if(!b){msg(f,'No booking found. Check the reference and last name (try PK8F2A9 / Khan).');return}msg(f,'');addMy(b);go('mybookings')};
$$('.pn[data-p=status]')[0].onsubmit=async e=>{e.preventDefault();const f=e.target,id=$('#fs1').value.trim().toUpperCase().replace(/^PK(?!-)/,'PK-');
  try{const x=(await API.getFlightStatus(id)).map(toFL)[0];msg(f,x?`${x.id}: ${CITIES[x.f]} to ${CITIES[x.t]}, ${x.ac}, departs ${x.d}, gate ${x.gate}, status ${x.st}.`:'Flight not found. Try PK-301 or PK-785.')}catch(err){msg(f,'Could not check status. Try again.')}};
$$('.pn[data-p=sched]')[0].onsubmit=e=>{e.preventDefault();S.from=$('#sf1').value;S.to=$('#sf2').value;go('results')};
const AN=['Share the freedom with your loved ones. Fly with PIA gift cards, <a href="#deals">please click here</a>.','New direct flights between Karachi, Lahore and Dubai. <a href="#results" data-f="KHI" data-t="DXB">View schedule</a>.','Web check-in opens 24 hours before departure. <a href="#home" data-tab="checkin">Check in now</a>.','Business class fares from Lahore to London now on offer. <a href="#results" data-f="LHE" data-t="LHR" data-cls="Business">Book today</a>.','Flight PK-371 is delayed. <a href="#home" data-tab="status" data-fn="PK-371">Check flight status</a>.'];$('#atrack').innerHTML=[0,1].map(()=>AN.map(t=>`<span class="ai">${t}</span>`).join('')).join('');
$('#apause').onclick=e=>{const t=$('#atrack').classList.toggle('paused');e.currentTarget.innerHTML=t?'&#9654;':'&#10074;&#10074;';e.currentTarget.setAttribute('aria-label',t?'Play announcements':'Pause announcements')};
$('#annx').onclick=()=>$('#ann').remove();
$('#atrack').addEventListener('click',e=>{
  const a=e.target.closest('a');if(!a)return;const d=a.dataset;
  if(d.tab){e.preventDefault();location.hash='home';$(`.tabs button[data-p="${d.tab}"]`).click();if(d.fn)$('#fs1').value=d.fn;jump('.search2')}
  else if(d.f){e.preventDefault();S.from=d.f;S.to=d.t;S.cls=d.cls||'Economy';go('results');results();window.scrollTo(0,0)}
  else if(d.soon){e.preventDefault();toast(d.soon+' page is coming soon')}
});
{const n=$$('#strk .slide').length;let si=0,st;const dots=$('#dots');
dots.innerHTML=Array.from({length:n},(_,i)=>`<button type="button" aria-label="Go to banner ${i+1}"></button>`).join('');
const gos=i=>{si=(i+n)%n;$('#strk').style.transform=`translateX(-${si*100}%)`;[...dots.children].forEach((d,k)=>d.classList.toggle('on',k===si))};
const play=()=>{clearInterval(st);st=setInterval(()=>gos(si+1),5000)};
$('#sprev').onclick=()=>{gos(si-1);play()};$('#snext').onclick=()=>{gos(si+1);play()};
[...dots.children].forEach((d,k)=>d.onclick=()=>{gos(k);play()});
$('#slider').onmouseenter=()=>clearInterval(st);$('#slider').onmouseleave=play;
gos(0);play();}
$('#sf').onsubmit=e=>{e.preventDefault();if($('#from').value===$('#to').value){toast('Please choose different cities');return}S.from=$('#from').value;S.to=$('#to').value;S.dep=$('#dep').value;S.cls=$('#cls').value;go('results')};
const PGR=['linear-gradient(160deg,#00573F,#0b3b52)','linear-gradient(160deg,#0b3b52,#1d2b53)','linear-gradient(160deg,#8a6a1f,#00573F)','linear-gradient(160deg,#00382A,#2F80ED)'];
const PR=[['KHI','LHE'],['KHI','ISB'],['KHI','DXB'],['ISB','DXB'],['LHE','LHR'],['ISB','LHR'],['LHE','ISB'],['KHI','JED']];
const EXT="const e=['jpg','jpeg','png','webp'];let i=+(this.dataset.i||0)+1;if(i<e.length){this.dataset.i=i;this.src=this.src.slice(0,this.src.lastIndexOf('.')+1)+e[i]}else this.remove()";
function buildDests(){$('#dests').innerHTML=PR.map(([f,t],i)=>{const m=FL.find(x=>x.f===f&&x.t===t);return `<a class="pr" href="#results" data-f="${f}" data-t="${t}" style="--g:${PGR[i%4]}"><svg class="ph" width="120" height="120" viewBox="0 0 24 24" fill="currentColor"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg><img src="images/${f.toLowerCase()}-${t.toLowerCase()}.jpg" alt="" loading="lazy" onerror="${EXT}"><span class="chip2">${m.dur}</span><i class="arr">&rarr;</i><div class="pt"><small>${CITIES[f]} to</small><b>${CITIES[t]}</b><span>From <em>${money(m.p)}</em></span></div></a>`}).join('');
$$('#dests .pr').forEach(el=>el.onclick=e=>{e.preventDefault();S.from=el.dataset.f;S.to=el.dataset.t;go('results')})}
/* results */
async function results(){
  $('#rt').textContent=`${CITIES[S.from]} to ${CITIES[S.to]}`;
  $('#rl').innerHTML='<div class="panel" style="text-align:center;padding:40px"><p class="sub">Loading flights...</p></div>';
  let list=[];
  try{list=(await API.getFlights({from:S.from,to:S.to})).map(toFL)}catch(err){toast('Could not load flights')}
  $('#rc').textContent=`${list.length} flight${list.length===1?'':'s'} · ${S.cls}`;
  const base=new Date(S.dep||iso(d1));
  $('#dates').innerHTML=[-2,-1,0,1,2,3].map(o=>{const d=new Date(base.getTime()+864e5*o);const lo=list.length?Math.min(...list.map(x=>x.p)):0;const pr=lo?Math.round(lo*(1+((o*7+10)%5-2)/40)/100)*100:0;
    return `<button class="${o===0?'on':''}"><small>${d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})}</small><b>${pr?money(pr):'No flights'}</b></button>`}).join('');
  $$('#dates button').forEach(b=>b.onclick=()=>{$$('#dates button').forEach(x=>x.classList.remove('on'));b.classList.add('on')});
  $('#rl').innerHTML=list.length?list.map(f=>{const p=S.cls==='Business'?f.p*2.4:f.p;return `
   <div class="flight">
    <div class="fn">${f.id}<small>${f.ac} · ${f.st}</small></div>
    <div class="path"><div><div class="t">${f.d}</div><small>${f.f}</small></div><div class="line">${f.dur}<div></div>Non-stop</div><div><div class="t">${f.a}</div><small>${f.t}</small></div></div>
    <div class="price"><b>${money(Math.round(p))}</b><small>per passenger</small>${f.left<10?`<span class="left">Only ${f.left} seats left</span>`:''}<button class="btn sm" style="margin-top:8px" data-id="${f.id}" ${f.st==='Cancelled'||f.st==='Departed'?'disabled':''}>Select</button></div>
   </div>`}).join(''):`<div class="panel" style="text-align:center;padding:40px"><h3>No flights on this route yet</h3><p class="sub">Try Karachi to Lahore, Lahore to London or Karachi to Dubai.</p><a class="btn" href="#home">Change search</a></div>`;
  $$('#rl .btn[data-id]').forEach(b=>b.onclick=()=>{S.flight=list.find(x=>x.id===b.dataset.id);S.seat=null;S.pnr=null;go('booking')});
}

/* booking */
const COLS='ABCDEF';let taken=new Set();
async function loadTaken(){
  const f=S.flight;if(!f)return;taken=new Set();cabin();sum();
  try{(await API.getTakenSeats(f.fid)).forEach(x=>taken.add(String(x).replace(/^0+/,'')))}catch(err){}
  BK.forEach(b=>{if(b[2]===f.id&&!isCan(b)&&b[6])taken.add(String(b[6]))});
  if(S.seat&&taken.has(S.seat))S.seat=null;cabin();sum()}
function cabin(){
  let h='';
  for(let r=1;r<=14;r++){h+='<div class="row">';
    COLS.split('').forEach((c,i)=>{const id=r+c;if(i===3)h+=`<i>${r}</i>`;
      const cls=['seat'];if(r<=3)cls.push('biz');if(taken.has(id))cls.push('taken');if(S.seat===id)cls.push('sel');
      h+=`<button type="button" class="${cls.join(' ')}" data-s="${id}" aria-label="Seat ${id}" ${taken.has(id)?'disabled':''}>${c}</button>`});
    h+='</div>'}
  $('#cabin').innerHTML=h;
  $$('.seat:not(.taken)').forEach(b=>b.onclick=()=>{S.seat=b.dataset.s;cabin();sum()});
}
function fare(){const f=S.flight;const biz=S.seat&&parseInt(S.seat)<=3;return Math.round(f.p*(biz?2.4:1))}
function promoOff(base){const p=PROMO[S.promo];if(!p||!S.flight)return 0;
  if(p.biz&&!(S.seat&&parseInt(S.seat)<=3))return 0;
  if(p.to&&!p.to.includes(S.flight.t))return 0;
  if(p.pct)return Math.round(base*p.pct/100);
  if(p.amt)return Math.min(p.amt,base);return 0}
function totals(){const base=fare(),disc=promoOff(base),tax=Math.round((base-disc)*.12);return{base,disc,tax,tot:base-disc+tax}}
function sum(){
  const f=S.flight;if(!f)return;
  const {base,disc,tax,tot}=totals();
  let pm='';if(S.promoBad)pm='Invalid promo code';else if(S.promo)pm=disc>0?S.promo+' applied':(PROMO[S.promo].miles?'500 bonus miles will be added after the flight':'This code does not apply to this booking');
  $('#sum').innerHTML=`<h3>Trip summary</h3>
   <dl><dt>Flight</dt><dd>${f.id}</dd></dl><dl><dt>Route</dt><dd>${f.f} → ${f.t}</dd></dl><dl><dt>Departure</dt><dd>${f.d}</dd></dl>
   <dl><dt>Seat</dt><dd>${S.seat||'Not selected'}</dd></dl><dl><dt>Fare</dt><dd>${money(base)}</dd></dl>${disc?`<dl><dt>Discount</dt><dd>- ${money(disc)}</dd></dl>`:''}<dl><dt>Taxes &amp; fees</dt><dd>${money(tax)}</dd></dl>
   <div class="promo"><input id="pcode" placeholder="Promo code" value="${S.promo||''}"><button class="btn ghost sm" id="papply" type="button">Apply</button></div><p class="msg">${pm}</p>
   <dl style="border:0;margin-top:6px"><dt>Total</dt><dd class="tot">${money(tot)}</dd></dl>
   <button class="btn gold" style="width:100%;margin-top:10px" id="pay">Pay and confirm</button>
   <p style="font-size:12px;color:var(--muted);margin-top:10px;text-align:center">Demo payment. No card is charged.</p>`;
  $('#pay').onclick=confirmBooking;
  $('#papply').onclick=async()=>{const c=$('#pcode').value.trim().toUpperCase();
    if(c&&!PROMO[c]){try{const d=await API.checkPromo(c);PROMO[c]=Object.assign({pct:Number(d.discountpct)},/international/i.test(d.title)?{to:['DXB','JED','LHR']}:{})}catch(err){}}
    S.promoBad=!!c&&!PROMO[c];S.promo=PROMO[c]?c:null;sum()};
}
async function confirmBooking(){
  const chk=[['pn',v=>v.trim().length>2],['pc',v=>v.trim().length>5],['pp',v=>v.trim().length>6],['pe',v=>/^\S+@\S+\.\S+$/.test(v)]];
  let ok=true;chk.forEach(([id,fn])=>{const el=$('#'+id);const g=el.parentElement;const good=fn(el.value);g.classList.toggle('bad',!good);if(!good)ok=false});
    if(!ok){$('#pn').scrollIntoView({behavior:'smooth',block:'center'});return}
  if(!S.seat){$('#cabin').scrollIntoView({behavior:'smooth',block:'center'});$('#pay').textContent='Select a seat first';return}
  const btn=$('#pay');btn.disabled=true;btn.textContent='Processing...';
  try{
    const t=totals(),biz=parseInt(S.seat)<=3;
    const row=await API.createBooking({flightid:S.flight.fid,passenger:{name:$('#pn').value.trim(),email:$('#pe').value.trim(),phone:$('#pp').value.trim()},cabinclass:biz?'Business':'Economy',seatno:S.seat,dealcode:S.promo,totalamount:t.tot,method:'Credit Card'});
    S.pnr=row.pnr;S.pax=$('#pn').value.trim();TD[S.pnr]=S.dep;saveTD();
    await loadBK();addMy(BK.find(x=>x[0]===S.pnr));S.tk=S.pnr;await admin();go('ticket');
  }catch(err){toast(err.message||'Booking failed');await loadTaken()}
}
function ticket(){
  const b=BK.find(x=>x[0]===S.tk);if(!b){go('mybookings');return}
  const f=FL.find(x=>x.id===b[2])||FL[0],seat=b[6]||'-',can=isCan(b),fresh=S.tk===S.pnr&&!can;
  $('#tkh').textContent=can?'Booking cancelled':fresh?'Booking confirmed':'Your e-ticket';
  $('#tkp').textContent=can?'This booking was cancelled and refunded.':fresh?'Your e-ticket is ready. Keep your PNR for check-in.':'Show this ticket and your PNR at check-in.';
  $('#tk').innerHTML=`<div class="tl"><div class="thead"><div class="logo" style="color:var(--green)"><i style="background:var(--green);color:#fff"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg></i>PIA</div><span class="pill ${can?'p-b':'p-ok'}">${can?'Cancelled':'Confirmed'}</span></div>
   <div class="big"><div><div class="c">${f.f}</div><small>${CITIES[f.f]}</small></div><svg width="60" height="20" viewBox="0 0 60 20" fill="none" stroke="var(--gold)" stroke-width="2"><path d="M0 10h52M44 3l8 7-8 7"/></svg><div><div class="c">${f.t}</div><small>${CITIES[f.t]}</small></div></div>
   <div class="meta"><div><small>Passenger</small><b>${esc(b[1])}</b></div><div><small>Flight</small><b>${f.id}</b></div><div><small>Date</small><b>${fmtDate(b[7])}</b></div><div><small>Departs</small><b>${f.d}</b></div><div><small>Seat</small><b>${seat}</b></div><div><small>Gate</small><b>${f.gate}</b></div><div><small>Class</small><b>${parseInt(seat)<=3?'Business':'Economy'}</b></div><div><small>Total paid</small><b>PKR ${b[5]}</b></div></div></div>
   <div class="stub"><div><small>Booking reference</small><div class="pnr">${b[0]}</div></div><div class="bars" aria-hidden="true"></div><small>Boarding closes 40 minutes before departure</small></div>`;
}

/* admin */
const isCan=b=>b[4]==='Refunded'||b[4]==='Cancelled';
const table=(h,rows)=>`<table><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const BARS=(vals,labels,mx)=>`<svg viewBox="0 0 520 220" width="100%" role="img" aria-label="Revenue by route">${[0,.25,.5,.75,1].map(k=>{const y=190-k*170;return `<line x1="34" x2="510" y1="${y}" y2="${y}" stroke="#E2E8F0"/><text x="28" y="${y+4}" font-size="11" fill="#64748B" text-anchor="end">${Math.round(k*mx)}</text>`}).join('')}${vals.map((v,i)=>{const w=Math.min(40,440/Math.max(vals.length,1)-10),st=476/Math.max(vals.length,1),x=40+i*st+(st-w)/2,h=mx?v/mx*170:0;return `<rect x="${x}" y="${190-h}" width="${w}" height="${h}" rx="6" fill="${i===0?'#C9A24B':'#00573F'}"/><text x="${x+w/2}" y="${184-h}" font-size="11" font-weight="700" fill="#0F1B2D" text-anchor="middle">${v}</text><text x="${x+w/2}" y="208" font-size="10" fill="#64748B" text-anchor="middle">${labels[i]}</text>`}).join('')}</svg>`;
async function dash(){
  try{
    const d=await API.getDashboard(),ks=$$('#t-dash .k'),set=(i,l,v,n)=>{if(!ks[i])return;ks[i].querySelector('small').textContent=l;ks[i].querySelector('b').textContent=v;const sp=ks[i].querySelectorAll(':scope > span');if(sp.length)sp[sp.length-1].textContent=n};
    const dl=new Date(d.day+'T00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'});
    set(0,'Flights per day',d.flightsperday,dl);set(1,'Revenue (PKR)',d.revenue.toLocaleString('en-PK'),d.bookings+' bookings');set(2,'Seat occupancy',d.occupancy+'%',dl);set(3,'Cancellations',d.cancellations,'refunded / cancelled');
    const r=d.routes.slice(0,7),h=$('#chart').previousElementSibling;if(h)h.textContent='Revenue by route (PKR thousands)';
    const vs=r.map(x=>Math.round(x.revenue/1000)),mx=Math.max(10,...vs);
    $('#chart').innerHTML=r.length?BARS(vs,r.map(x=>x.route),mx):'<p style="color:#64748B;padding:20px">No paid bookings yet.</p>';
    $('#occ').innerHTML=r.length?d.routes.slice(0,6).map(x=>`<div class="occ"><span>${x.route}</span><div><i style="width:${Math.min(100,x.occupancy)}%"></i></div><span>${x.occupancy}%</span></div>`).join(''):'<p style="color:#64748B">No bookings yet.</p>';
  }catch(err){}
}
function admin(){
  dash();
    $('#rb').innerHTML=table(['PNR','Passenger','Flight','Route','Status','Amount (PKR)'],BK.map(b=>[b[0],b[1],b[2],b[3],pill(b[4]),b[5]])); 
  $('#fl').innerHTML=table(['Flight','Route','Departs','Arrives','Aircraft','Gate','Price','Status','Action'],FL.map(f=>[f.id,`${f.f} → ${f.t}`,f.d,f.a,f.ac,f.gate,money(f.p),pill(f.st),`<button class="btn ghost sm" data-ef="${f.id}">Edit</button>`+(f.st==='Cancelled'?'':` <button class="btn ghost sm" data-cf="${f.id}">Cancel</button>`)]));
  $('#bk').innerHTML=table(['PNR','Passenger','Flight','Route','Status','Amount (PKR)','Action'],BK.map(b=>[b[0],b[1],b[2],b[3],pill(b[4]),b[5],isCan(b)?'—':`<button class="btn ghost sm" data-cb="${b[0]}">Cancel &amp; refund</button>`]));
    $('#cr').innerHTML=table(['Name','Role','Licence','Flight hours','Assigned flight','Aircraft','Status','Action'],CREW.map((c,i)=>[c[0],c[1],c[6],c[7],c[2],c[3],pill(c[4]),`<button class="btn ghost sm" data-ac="${i}">Assign</button>`]));
  }
/* router */
const views=['home','results','booking','ticket','admin','destinations','experience','deals','about','adminlogin','mybookings'];function go(v){location.hash=v}function route(){
  let v=location.hash.slice(1);if(!views.includes(v))v='home';
  if(v==='admin'&&!isAdmin()){location.hash='adminlogin';return}
if(v==='adminlogin'&&isAdmin()){location.hash='admin';return}
  if((v==='booking'&&!S.flight)){v='results'}
  if(v==='ticket'&&!BK.some(x=>x[0]===S.tk)){location.hash='mybookings';return}
  views.forEach(x=>$('#v-'+x).classList.toggle('on',x===v));
  document.body.classList.toggle('is-admin',v==='admin');
  $$('.nav nav a').forEach(a=>a.classList.toggle('on',a.dataset.n===v));
  if(v==='results')results();
  if(v==='destinations')dest();
  if(v==='deals')deals();
  if(v==='booking')loadTaken();
  if(v==='ticket')ticket();
  if(v==='mybookings')mb();
  window.scrollTo(0,0);
}
const REG={KHI:'dom',LHE:'dom',ISB:'dom',PEW:'dom'};
const GR=['linear-gradient(135deg,#00573F,#0b3b52)','linear-gradient(135deg,#0b3b52,#1d2b53)','linear-gradient(135deg,#8a6a1f,#00573F)','linear-gradient(135deg,#00382A,#2F80ED)'];
let dfil='all';
function dest(){
  const seen=new Map();FL.forEach(f=>{const k=f.f+f.t;if(!seen.has(k)||seen.get(k).p>f.p)seen.set(k,f)});
  const list=[...seen.values()].filter(f=>{const dom=REG[f.f]&&REG[f.t];return dfil==='all'||(dfil==='dom'?dom:!dom)});
    $('#dgrid').innerHTML=list.map((f,i)=>`<a class="pr" href="#results" data-f="${f.f}" data-t="${f.t}" style="--g:${GR[i%4]}"><svg class="ph" width="120" height="120" viewBox="0 0 24 24" fill="currentColor"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg><img src="images/${f.f.toLowerCase()}-${f.t.toLowerCase()}.jpg" alt="" loading="lazy" onerror="${EXT}"><span class="chip2">${f.dur}</span><i class="arr">&rarr;</i><div class="pt"><small>${CITIES[f.f]} to</small><b>${CITIES[f.t]}</b><span>From <em>${money(f.p)}</em></span></div></a>`).join('');
  $$('#dgrid .pr').forEach(el=>el.onclick=e=>{e.preventDefault();S.from=el.dataset.f;S.to=el.dataset.t;go('results')});
}
$$('#dfilters button').forEach(b=>b.onclick=()=>{dfil=b.dataset.f;$$('#dfilters button').forEach(x=>x.classList.toggle('on',x===b));dest()});
const IC={
 cal:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
 cap:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M17 5a3.5 3.5 0 0 1 0 7M21.5 20c-.3-2.6-1.5-4.4-3.5-5.4"/>',
 swap:'<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>',
 star:'<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.2l-5.5 3 1-6.2L3 9.6l6.2-.9z"/>',
 plane:'<path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/>'
};
const ico=(k,s)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
const DL=[
 {p:'15% off',n:'Early bird',d:'Book 30 days ahead on any route and save.',c:'EARLY15',g:'early',i:'cal',r:'New'},
 {p:'20% off',n:'Student offer',d:'Valid student ID required at check-in.',c:'STUDENT20',g:'fam',i:'cap'},
 {p:'10% off',n:'Family pack',d:'Four or more passengers on one booking.',c:'FAMILY10',g:'fam',i:'users'},
 {p:'25% off',n:'Business class',d:'Selected long-haul routes, limited seats.',c:'BIZ25',g:'prem',i:'plane',r:'Most popular',feat:1},
 {p:'PKR 5,000',n:'Round-trip saver',d:'Off round trips to Dubai and Jeddah.',c:'ROUND5K',g:'early',i:'swap',r:'Limited'},
 {p:'500 miles',n:'Bonus miles',d:'Earn extra Award+ miles on your next flight.',c:'MILES500',g:'miles',i:'star'}
];
const PROMO={EARLY15:{pct:15},STUDENT20:{pct:20},FAMILY10:{pct:10},BIZ25:{pct:25,biz:1},ROUND5K:{amt:5000,to:['DXB','JED']},MILES500:{miles:500}};
let dlf='all';
const codeBox=d=>`<div class="code"><span>${d.c}</span><button class="btn ghost sm" type="button" data-c="${d.c}">Copy</button></div>`;
const bookBtn=d=>`<button class="btn" type="button" data-b="${d.c}">Book now</button>`;
function deals(){
  const list=DL.filter(d=>dlf==='all'||d.g===dlf);
  const ft=list.find(d=>d.feat),rest=list.filter(d=>!d.feat);
  $('#dlfeat').innerHTML=ft?`<div class="dfeat"><div class="dl"><span class="tagp">${ft.r}</span><div class="big">${ft.p}</div><h3>${ft.n}</h3><p>${ft.d}</p>${codeBox(ft)}<div style="margin-top:12px">${bookBtn(ft)}</div></div><div class="dr drimg"></div></div>`:'';  $('#dealgrid').innerHTML=rest.map(d=>`<div class="cp">${d.r?`<span class="rib">${d.r}</span>`:''}<div class="ct"><span class="ci">${ico(d.i,22)}</span><div><div class="pct">${d.p}</div><div class="nm">${d.n}</div></div></div><div class="perf"></div><div class="cb"><p>${d.d}</p>${codeBox(d)}${bookBtn(d)}</div></div>`).join('');
  $$('#dlfilters button').forEach(b=>b.classList.toggle('on',b.dataset.g===dlf));
  const end=new Date(today.getFullYear(),today.getMonth()+1,0,23,59,59),ms=end-new Date();
  $('#cdtxt').textContent=`Offers end in ${Math.floor(ms/864e5)}d ${Math.floor(ms%864e5/36e5)}h`;
  $$('#v-deals [data-c]').forEach(b=>b.onclick=()=>{try{navigator.clipboard.writeText(b.dataset.c)}catch(e){};b.textContent='Copied';toast(b.dataset.c+' copied');setTimeout(()=>b.textContent='Copy',1500)});
  $$('#v-deals [data-b]').forEach(b=>b.onclick=()=>{S.promo=b.dataset.b;S.promoBad=false;toast(b.dataset.b+' saved. It will apply at payment');go('home')});
}
$$('#dlfilters button').forEach(b=>b.onclick=()=>{dlf=b.dataset.g;deals()});
$('#nl').onsubmit=e=>{e.preventDefault();const i=$('#nle'),ok=/^\S+@\S+\.\S+$/.test(i.value);e.target.querySelector('button').textContent=ok?'Subscribed':'Invalid email';setTimeout(()=>e.target.querySelector('button').textContent='Subscribe',1800);if(ok)i.value=''};
$$('.side a').forEach(a=>a.addEventListener('click',()=>{$('#atitle').textContent=a.textContent.trim()}));
$('#thm').onclick=()=>$('#v-admin').classList.toggle('adm-dark');
const NT=[['w','Flight PK-371 delayed','Karachi to Islamabad is delayed by 40 minutes','5 min ago'],['g','New booking PK9B64E','Sana Raza booked PK-757 to Dubai','12 min ago'],['b','Flight PK-651 cancelled','Peshawar to Dubai, 31 passengers to rebook','1 hour ago'],['i','Crew assigned','Capt. Farhan Malik assigned to PK-785','2 hours ago'],['g','Payment received','PKR 238,000 for booking PK3D71C','3 hours ago']];
let nread=new Set();
function ntf(){$('#nlist').innerHTML=NT.map((n,i)=>`<div class="ni ${n[0]} ${nread.has(i)?'read':''}" data-i="${i}"><span class="dt"></span><div><b>${n[1]}</b><small>${n[2]}</small><br><small>${n[3]}</small></div></div>`).join('');
  $('#nd').style.display=nread.size>=NT.length?'none':'block';
  $$('#nlist .ni').forEach(el=>el.onclick=()=>{nread.add(+el.dataset.i);ntf()})}
ntf();
$('#pbtn').onclick=e=>{e.stopPropagation();const m=$('#pm');m.hidden=!m.hidden;$('#np').hidden=true;$('#pbtn').setAttribute('aria-expanded',String(!m.hidden))};
$('#bell').addEventListener('click',()=>{$('#pm').hidden=true});
document.addEventListener('click',e=>{if(!e.target.closest('.nwrap'))$('#pm').hidden=true});
$('#bell').onclick=e=>{e.stopPropagation();const p=$('#np');p.hidden=!p.hidden;$('#bell').setAttribute('aria-expanded',String(!p.hidden))};
$('#nread').onclick=()=>{NT.forEach((_,i)=>nread.add(i));ntf()};
document.addEventListener('click',e=>{if(!e.target.closest('.nwrap')){$('#np').hidden=true}});
$('.asearch input').oninput=e=>{const q=e.target.value.trim().toLowerCase();$$('#v-admin tbody tr').forEach(tr=>{tr.style.display=(!q||tr.textContent.toLowerCase().includes(q))?'':'none'})};
const MD={
 profile:['My profile',()=>`<div class="mrow"><span>Name</span><b>Ayesha Khan</b></div><div class="mrow"><span>Email</span><b>admin@pia.com</b></div><div class="mrow"><span>Role</span><b>Operations Manager</b></div><div class="mrow"><span>Department</span><b>Flight Operations</b></div><div class="mrow"><span>Last login</span><b>Today, ${new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</b></div>`],
 settings:['Settings',()=>`<label class="mrow"><span>Dark mode</span><input type="checkbox" id="sdark" ${$('#v-admin').classList.contains('adm-dark')?'checked':''}></label><label class="mrow"><span>Email alerts</span><input type="checkbox" checked></label><label class="mrow"><span>Delay notifications</span><input type="checkbox" checked></label><label class="mrow"><span>Language</span><select><option>English</option><option>Urdu</option></select></label>`]
};
function mopen(k){$('#mt').textContent=MD[k][0];$('#mb').innerHTML=MD[k][1]();$('#mback').hidden=false;const d=$('#sdark');if(d)d.onchange=()=>$('#v-admin').classList.toggle('adm-dark',d.checked)}
$$('.pmenu a[data-m]').forEach(a=>a.onclick=e=>{e.preventDefault();$('#pm').hidden=true;mopen(a.dataset.m)});
$('#mx').onclick=()=>$('#mback').hidden=true;
$('#mback').onclick=e=>{if(e.target.id==='mback')$('#mback').hidden=true};
function toast(t){const d=document.createElement('div');d.textContent=t;d.style.cssText='position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#00382A;color:#fff;padding:12px 20px;border-radius:12px;z-index:90;font-weight:600';document.body.appendChild(d);setTimeout(()=>d.remove(),2200)}
$('#t-flights').addEventListener('click',e=>{const b=e.target.closest('[data-cf]');if(!b)return;const f=FL.find(x=>x.id===b.dataset.cf);if(f&&confirm('Cancel flight '+f.id+'?')){API.cancelFlight(f.fid).then(loadFlights).then(()=>{admin();toast('Flight '+f.id+' cancelled')}).catch(er=>toast(er.message))}});
$('#t-bookings').addEventListener('click',async e=>{const b=e.target.closest('[data-cb]');if(!b)return;const x=BK.find(y=>y[0]===b.dataset.cb);if(x&&confirm('Cancel booking '+x[0]+' and refund?')){try{await API.cancelBooking(x[0]);await loadBK();admin();toast('Booking '+x[0]+' cancelled')}catch(err){toast(err.message)}}});
$('#addf').onclick=()=>{
  const o=Object.entries(CITIES).map(([k,n])=>`<option value="${k}">${n} (${k})</option>`).join('');
  $('#mt').textContent='Add flight';
  $('#mb').innerHTML=`<form id="aff" style="padding-top:14px"><div class="fgrid"><div><label>Flight no.</label><input id="af1" placeholder="PK-311"></div><div><label>Aircraft</label><select id="af2"><option>A320</option><option>B777</option><option>ATR72</option></select></div><div><label>From</label><select id="af3">${o}</select></div><div><label>To</label><select id="af4">${o}</select></div><div><label>Departs</label><input type="time" id="af5"></div><div><label>Arrives</label><input type="time" id="af6"></div><div><label>Price (PKR)</label><input type="number" id="af7" min="1000" placeholder="25000"></div><div><label>Seats</label><input type="number" id="af8" value="120" min="1"></div></div><p class="err" id="afe"></p><button class="btn gold" style="width:100%;margin-top:14px" type="submit">Save flight</button></form>`;
  $('#af4').value='LHE';$('#mback').hidden=false;
  $('#aff').onsubmit=async ev=>{ev.preventDefault();
    const id=$('#af1').value.trim().toUpperCase().replace(/^PK(?!-)/,'PK-'),f=$('#af3').value,t=$('#af4').value,d=$('#af5').value,a=$('#af6').value,p=+$('#af7').value,l=+$('#af8').value;
    const er=m=>{$('#afe').textContent=m;$('#afe').style.display='block'};
    if(!/^PK-\d{2,4}$/.test(id))return er('Flight number like PK-311.');
    if(FL.some(x=>x.id===id))return er('This flight number already exists.');
    if(f===t)return er('From and To cannot be the same.');
    if(!d||!a)return er('Enter departure and arrival time.');
    if(!(p>0))return er('Enter a valid price.');
    let m=(+a.slice(0,2)*60+ +a.slice(3))-(+d.slice(0,2)*60+ +d.slice(3));if(m<=0)m+=1440;
    try{await API.addFlight({flightno:id,from:f,to:t,dep:d,arr:a,fare:p,gate:'A'+(1+Math.floor(Math.random()*8)),aircraftid:{A320:1,B777:2,ATR72:3}[$('#af2').value]});await loadFlights();admin();$('#mback').hidden=true;toast('Flight '+id+' added')}catch(err){er(err.message)}
  };
};
$('#t-flights').addEventListener('click',e=>{const b=e.target.closest('[data-ef]');if(!b)return;const f=FL.find(x=>x.id===b.dataset.ef);if(!f)return;
  $('#mt').textContent='Edit '+f.id;
  $('#mb').innerHTML=`<form id="eff" style="padding-top:14px"><div class="fgrid"><div><label>Departs</label><input type="time" id="ef1" value="${f.d}"></div><div><label>Arrives</label><input type="time" id="ef2" value="${f.a}"></div><div><label>Gate</label><input id="ef3" value="${f.gate}"></div><div><label>Price (PKR)</label><input type="number" id="ef4" value="${f.p}" min="1000"></div><div style="grid-column:1/-1"><label>Status</label><select id="ef5">${['Scheduled','Boarding','Delayed','Departed','Cancelled'].map(s=>`<option ${s===f.st?'selected':''}>${s}</option>`).join('')}</select></div></div><button class="btn gold" style="width:100%;margin-top:14px" type="submit">Save changes</button></form>`;
  $('#mback').hidden=false;
  $('#eff').onsubmit=async ev=>{ev.preventDefault();const d=$('#ef1').value,a=$('#ef2').value,p=+$('#ef4').value;if(!d||!a||!(p>0))return;
    let m=(+a.slice(0,2)*60+ +a.slice(3))-(+d.slice(0,2)*60+ +d.slice(3));if(m<=0)m+=1440;
    try{await API.updateFlight(f.fid,{dep:d,arr:a,fare:p,gate:$('#ef3').value.trim()||'-',status:$('#ef5').value});await loadFlights();admin();$('#mback').hidden=true;toast(f.id+' updated')}catch(err){toast(err.message)}};
});
$('#t-crew').addEventListener('click',e=>{const b=e.target.closest('[data-ac]');if(!b)return;const c=CREW[+b.dataset.ac];
  $('#mt').textContent='Assign '+c[0];
  $('#mb').innerHTML=`<form id="acf" style="padding-top:14px"><label>Flight</label><select id="ac1">${FL.filter(f=>f.st!=='Cancelled').map(f=>`<option value="${f.id}" ${f.id===c[2]?'selected':''}>${f.id} (${f.f} → ${f.t})</option>`).join('')}</select><label style="margin-top:12px">Status</label><select id="ac2">${['On duty','Scheduled','Rest'].map(s=>`<option ${s===c[4]?'selected':''}>${s}</option>`).join('')}</select><button class="btn gold" style="width:100%;margin-top:14px" type="submit">Save</button></form>`;
  $('#mback').hidden=false;
  $('#acf').onsubmit=async ev=>{ev.preventDefault();const f=FL.find(x=>x.id===$('#ac1').value);try{await API.assignCrew(c[5],f.fid,$('#ac2').value);await loadCrew();admin();$('#mback').hidden=true;toast(c[0]+' assigned to '+f.id)}catch(err){toast(err.message)}};
});
$$('#v-experience .sv').forEach(a=>{const h=a.querySelector('h3').textContent;if(h.startsWith('Baggage'))a.id='baggage';if(h.startsWith('Meals'))a.id='meals'});
$$('#v-experience .sv').forEach(a=>{const h=a.querySelector('h3').textContent;if(h.startsWith('Baggage'))a.id='baggage';if(h.startsWith('Meals'))a.id='meals'});
const jump=sel=>setTimeout(()=>{const el=document.querySelector(sel);if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),2000)}},150);$('footer.ft').addEventListener('click',e=>{
  const a=e.target.closest('a');if(!a)return;const d=a.dataset;
  if(d.tab){e.preventDefault();location.hash='home';$(`.tabs button[data-p="${d.tab}"]`).click();jump('.search2')}
  else if(d.f){e.preventDefault();S.from=d.f;S.to=d.t;go('results');results();window.scrollTo(0,0)}
  else if(d.df){e.preventDefault();dfil=d.df;$$('#dfilters button').forEach(x=>x.classList.toggle('on',x.dataset.f===dfil));go('destinations');dest();window.scrollTo(0,0)}
  else if(d.sc){e.preventDefault();location.hash='experience';jump(d.sc)}
  else if(d.soon){e.preventDefault();toast(d.soon+' page is coming soon')}
});
$$('.side a').forEach(a=>a.onclick=()=>{$$('.side a').forEach(x=>x.classList.remove('on'));a.classList.add('on');['dash','flights','bookings','crew','complaints'].forEach(t=>$('#t-'+t).style.display=t===a.dataset.tab?'block':'none');if(a.dataset.tab==='complaints')cmpRender()});
/* about page */
function abTab(s){
  $$('#abtabs button').forEach(b=>b.classList.toggle('on',b.dataset.s===s));
  $$('.abp').forEach(p=>p.classList.toggle('on',p.id==='ab-'+s));
}
$$('#abtabs button').forEach(b=>b.onclick=()=>abTab(b.dataset.s));
$('footer.ft').addEventListener('click',e=>{const a=e.target.closest('[data-ab]');if(a){setTimeout(()=>{abTab(a.dataset.ab);window.scrollTo(0,0)},0)}});
const em=v=>/^\S+@\S+\.\S+$/.test(v);
const bad=(id,m)=>{const el=$('#'+id);el.textContent=m;el.style.display='block'};
const okf=(id)=>{$('#'+id).style.display='none'};
$('#cf').onsubmit=e=>{e.preventDefault();
  if($('#ct1').value.trim().length<3)return bad('cte','Enter your name.');
  if(!em($('#ct2').value))return bad('cte','Enter a valid email.');
  if($('#ct3').value.trim().length<5)return bad('cte','Write a short message.');
  okf('cte');e.target.reset();toast('Message sent. We will reply soon.')};
$('#crf').onsubmit=e=>{e.preventDefault();
  if($('#cr1').value.trim().length<2)return bad('cre','Enter the company name.');
  if($('#cr2').value.trim().length<3)return bad('cre','Enter the contact person.');
  if(!em($('#cr3').value))return bad('cre','Enter a valid work email.');
  if(!(+$('#cr4').value>0))return bad('cre','Enter travellers per month.');
  okf('cre');e.target.reset();toast('Enquiry received. Our team will contact you.')};
$('#cmf').onsubmit=async e=>{e.preventDefault();
  if($('#cm1').value.trim().length<3)return bad('cme','Enter your name.');
  if(!em($('#cm2').value))return bad('cme','Enter a valid email.');
  if($('#cm3').value.trim().length<5)return bad('cme','Enter your booking reference.');
  if($('#cm5').value.trim().length<10)return bad('cme','Describe the problem (at least 10 characters).');
  let id;try{const c=await API.submitComplaint({name:$('#cm1').value.trim(),email:$('#cm2').value.trim(),pnr:$('#cm3').value.trim().toUpperCase(),category:$('#cm4').value,details:$('#cm5').value.trim()});id='CMP-'+c.complaintid;await loadCMP();cmpRender()}catch(err){return bad('cme',err.message)}
  okf('cme');e.target.reset();
  $('#tk1').value=id;$('#tkres').textContent='Complaint submitted. Your number is '+id+'. Keep it to track status.';
  toast('Complaint '+id+' submitted')};
$('#tkb').onclick=async()=>{const id=$('#tk1').value.trim();try{const r=await API.getComplaint(id),c=cmpMap(r);$('#tkres').textContent=`${c.id}: ${c.cat}, booking ${c.pnr}. Status: ${c.st}.`}catch(err){$('#tkres').textContent='No complaint found. Check the number and try again.'}};

/* admin complaints */
Object.assign(stCls,{'Open':'p-w','In progress':'p-i','Resolved':'p-ok'});
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function cmpRender(){
  $('#cmt').innerHTML=table(['No.','Passenger','PNR','Category','Details','Status','Action'],CMP.map(c=>[c.id,esc(c.n),esc(c.pnr),c.cat,`<span title="${esc(c.d)}">${esc(c.d.length>34?c.d.slice(0,34)+'…':c.d)}</span>`,pill(c.st),`<button class="btn ghost sm" data-cm="${c.id}">Update</button>`]));
}
$('#t-complaints').addEventListener('click',e=>{const b=e.target.closest('[data-cm]');if(!b)return;const c=CMP.find(x=>x.id===b.dataset.cm);if(!c)return;
  $('#mt').textContent='Complaint '+c.id;
  $('#mb').innerHTML=`<div class="mrow"><span>Passenger</span><b>${esc(c.n)}</b></div><div class="mrow"><span>Category</span><b>${c.cat}</b></div><p style="margin:12px 0;color:var(--muted);font-size:14px">${esc(c.d)}</p><form id="cmu"><label>Status</label><select id="cmus">${['Open','In progress','Resolved'].map(s=>`<option ${s===c.st?'selected':''}>${s}</option>`).join('')}</select><button class="btn gold" style="width:100%;margin-top:14px" type="submit">Save status</button></form>`;
  $('#mback').hidden=false;
  $('#cmu').onsubmit=async ev=>{ev.preventDefault();try{await API.updateComplaintStatus(c.cid,$('#cmus').value,ADM.id);await loadCMP();cmpRender();$('#mback').hidden=true;toast(c.id+' marked '+$('#cmus').value)}catch(err){toast(err.message)}};
});
/* admin login */
const ADM={id:null,name:'Admin'};try{ADM.id=+sessionStorage.getItem('piaAdminId')||null}catch(x){}
let adminOn=false,alFails=0,alLock=0;
const isAdmin=()=>{try{return adminOn||sessionStorage.getItem('piaAdmin')==='1'}catch(x){return adminOn}};
$('#alf').onsubmit=async e=>{e.preventDefault();
  if(Date.now()<alLock)return bad('ale','Too many attempts. Try again in '+Math.ceil((alLock-Date.now())/1000)+' seconds.');
  const m=$('#al1').value.trim().toLowerCase(),p=$('#al2').value;
  if(!em(m))return bad('ale','Enter a valid email.');
  if(!p)return bad('ale','Enter your password.');
  try{const a=await API.adminLogin(m,p);alFails=0;okf('ale');adminOn=true;ADM.id=a.adminid;ADM.name=a.name;try{sessionStorage.setItem('piaAdmin','1');sessionStorage.setItem('piaAdminId',a.adminid)}catch(x){}e.target.reset();toast('Welcome, '+a.name);location.hash='admin';return}catch(x){}
  alFails++;
  if(alFails>=5){alLock=Date.now()+30000;alFails=0;return bad('ale','Too many attempts. Locked for 30 seconds.')}
  bad('ale','Wrong email or password.')};
$('#alogout').onclick=e=>{e.preventDefault();adminOn=false;try{sessionStorage.removeItem('piaAdmin')}catch(x){}$('#pm').hidden=true;toast('Signed out');location.hash='home'};
/* my bookings (passenger) */
const MYK='piaMyBookings',TDK='piaTravelDates';
let MYP=[],TD={},MY=[];
try{MYP=JSON.parse(localStorage.getItem(MYK)||'[]').map(x=>Array.isArray(x)?x[0]:x)}catch(x){}
try{TD=JSON.parse(localStorage.getItem(TDK)||'{}')}catch(x){}
function saveMy(){MYP=MY.map(b=>b[0]);try{localStorage.setItem(MYK,JSON.stringify(MYP))}catch(x){}}
function saveTD(){try{localStorage.setItem(TDK,JSON.stringify(TD))}catch(x){}}
/* a database booking row -> the array the pages use: [pnr, passenger, flight, route, status, amount, seat, travel date] */
const toBK=r=>[r.pnr,r.passengername||r.fullname,r.flightno,r.fromairportcode+' → '+r.toairportcode,r.status,Number(r.totalamount).toLocaleString('en-US'),r.seatno,TD[r.pnr]||r.flightdate];
async function loadBK(){const rows=await API.getAllBookings();BK.splice(0,BK.length,...rows.map(toBK));MY=MYP.map(p=>BK.find(x=>x[0]===p)).filter(Boolean)}
const fmtDate=d=>d?new Date(d+'T00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'-';
async function findBk(pnr,ln){pnr=pnr.trim().toUpperCase();if(!pnr||!ln.trim())return null;try{const r=await API.getBooking(pnr,ln);return BK.find(x=>x[0]===r.pnr)||toBK(r)}catch(err){return null}}
function addMy(b){if(!MY.includes(b)){MY.unshift(b);saveMy()}$$('#mbf button').forEach(x=>x.classList.toggle('on',x.dataset.f==='all'))}
function mb(){
  const fl=$('#mbf .on').dataset.f;
  const L=MY.filter(b=>fl==='all'||(fl==='can'?isCan(b):!isCan(b)));
  $('#mblist').innerHTML=L.length?L.map(b=>{const f=FL.find(x=>x.id===b[2])||{},can=isCan(b);
    return `<div class="mbc"><div class="mbl"><div class="mbr"><b>${f.f}</b><span>&rarr;</span><b>${f.t}</b></div><small>${CITIES[f.f]} to ${CITIES[f.t]}</small></div>
     <div class="mbm"><div><small>Booking ref</small><b>${b[0]}</b></div><div><small>Flight</small><b>${b[2]}</b></div><div><small>Date</small><b>${fmtDate(b[7])}</b></div><div><small>Departs</small><b>${f.d}</b></div><div><small>Seat</small><b>${b[6]||'-'}</b></div><div><small>Total</small><b>PKR ${b[5]}</b></div></div>
     <div class="mba">${pill(b[4])}<button class="btn sm" data-v="${b[0]}">View e-ticket</button>${can||f.st==='Departed'?'':`<button class="btn ghost sm" data-x="${b[0]}">Cancel booking</button>`}</div></div>`}).join(''):
    `<div class="panel mbempty"><h3>${MY.length?'No bookings in this view':'No bookings yet'}</h3><p class="sub">${MY.length?'Try another filter.':'Book a flight, or find an existing booking with your PNR and last name.'}</p><a class="btn" href="#home">Book a flight</a></div>`;
}
$$('#mbf button').forEach(b=>b.onclick=()=>{$$('#mbf button').forEach(x=>x.classList.toggle('on',x===b));mb()});
$('#mblist').addEventListener('click',e=>{
  const v=e.target.closest('[data-v]'),x=e.target.closest('[data-x]');
  if(v){S.tk=v.dataset.v;go('ticket')}
  if(x){const b=BK.find(y=>y[0]===x.dataset.x);if(b&&confirm('Cancel booking '+b[0]+'? A refund will be issued if it was paid.')){API.cancelBooking(b[0]).then(()=>loadBK()).then(()=>{admin();mb();toast('Booking '+b[0]+' cancelled')}).catch(err=>toast(err.message))}}
});
$('#mbfind').onsubmit=async e=>{e.preventDefault();
  if($('#mf1').value.trim().length<5)return bad('mfe','Enter your booking reference.');
  if($('#mf2').value.trim().length<2)return bad('mfe','Enter the passenger last name.');
  const b=await findBk($('#mf1').value,$('#mf2').value);
  if(!b)return bad('mfe','No booking found. Check the reference and last name.');
  okf('mfe');if(MY.includes(b))toast('This booking is already in your list');else{addMy(b);toast('Booking '+b[0]+' added')}e.target.reset();mb()};
/* booking steps */
$$('.steps span').forEach((s,i)=>{s.tabIndex=0;s.setAttribute('role','button');const act=()=>{if(i===0)go('results');else if(i===2){if(S.pnr){S.tk=S.pnr;go('ticket')}else toast('Complete payment to get your e-ticket')}};s.onclick=act;s.onkeydown=e=>{if(e.key==='Enter')act()}});
async function boot(){
  try{
    const [ap,fl]=await Promise.all([API.getAirports(),API.getAllFlights()]);
    ap.forEach(a=>{CITIES[a.airportcode]=a.city});FL.splice(0,FL.length,...fl.map(toFL));
  }catch(err){toast('Could not load data. Is api.js added in index.html?')}
  opt($('#from'),'KHI');opt($('#to'),'LHE');opt($('#sf1'),'KHI');opt($('#sf2'),'LHE');
  try{await loadBK();await loadCrew();await loadCMP();cmpRender()}catch(err){toast('Could not load bookings')}
  buildDests();admin();window.addEventListener('hashchange',route);route();
}
boot();
/* header: show logged-in passenger */
function hdrUser(){const a=document.querySelector('a.btn.login');if(!a)return;let u=null;try{u=JSON.parse(localStorage.getItem('piaUser')||'null')}catch(x){}
 let lo=$('#plogout');
 if(u){a.textContent='Hi, '+u.name.split(' ')[0];a.href='#mybookings';a.title=u.email;
  if(!lo){lo=document.createElement('a');lo.id='plogout';lo.href='#';lo.className='btn sm ghost';lo.textContent='Logout';lo.style.marginLeft='8px';a.after(lo);
   lo.onclick=e=>{e.preventDefault();try{localStorage.removeItem('piaUser')}catch(x){}hdrUser();toast('Logged out')}}}
 else{a.textContent='Award +Plus Login';a.href='login.html';if(lo)lo.remove()}}
hdrUser();