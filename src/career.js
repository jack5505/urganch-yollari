// ---------------- career: driver level, order types, daily tasks ----------------
// XP comes from finished trips and daily tasks. Each level adds +2% to every fare and unlocks
// order types and cars. Daily tasks are rolled from the local date, so everyone gets the same 3
// tasks per day and they reset at midnight.
if(S.xp==null)S.xp=(S.trips||0)*30; // players from before levels existed get credit for past trips
S.km=S.km||0;S.earned=S.earned||0;S.best=S.best||0;S.jobStats=S.jobStats||{};
const LVL_MAX=20;
const xpFor=l=>l<=1?0:Math.round(60*(l-1)+40*(l-1)*(l-1)); // total XP needed to reach level l
function lvlOf(xp){let l=1;while(l<LVL_MAX&&xp>=xpFor(l+1))l++;return l}
const lvl=()=>lvlOf(S.xp);
const fareBonus=()=>1+0.02*(lvl()-1);

// order types: mul = fare multiplier, xp = XP multiplier, lvl = level needed
const JT={
  std:  {name:'Обычный',   tag:'',          mul:1,   xp:1,   lvl:1, w:5},
  urgent:{name:'Срочный',  tag:'⏱ Срочно',  mul:1.5, xp:1.3, lvl:2, w:2, note:'Нужно успеть вовремя. Опоздание: −40% к оплате'},
  bag:  {name:'С багажом', tag:'🧳 Багаж',   mul:1.25,xp:1.15,lvl:3, w:2, note:'Погрузка и выгрузка вещей. Удары злят пассажира вдвое сильнее'},
  care: {name:'Бережно',   tag:'🤲 Бережно', mul:1.4, xp:1.25,lvl:4, w:2, note:'Пожилой пассажир или с ребёнком: не быстрее 50 км/ч, без резких поворотов и ручника'},
  night:{name:'Ночной',    tag:'🌙 Ночной',  mul:1.3, xp:1.2, lvl:1, w:3, night:true, note:'Бывает только ночью. Повышенный ночной тариф'},
  vip:  {name:'VIP',       tag:'★ VIP',     mul:2.2, xp:1.6, lvl:6, w:1, note:'Только на машине с тарифом от ×1.2. Любое замечание снимает вдвое больше звёзд'},
};
const UNLOCKS={2:['Срочные заказы','Хэтчбек Uchqun'],3:['Заказы с багажом','Седан Lazur'],4:['Бережные заказы','Внедорожник Tuya'],5:['Бизнес-седан Sardor'],6:['VIP-заказы','Купе Bars GT']};
const CAR_LVL={mitti:1,uchqun:2,lazur:3,tuya:4,sardor:5,bars:6};
function pickJobType(){
  const L=lvl(),pool=[];
  for(const k in JT){const t=JT[k];if(t.lvl>L)continue;if(t.night&&!night)continue;if(k==='night')continue;
    if(k==='vip'&&(spec().mult<1.2||(S.ratingN>=3&&S.ratingSum/S.ratingN<4.5)))continue;pool.push([k,t.w])}
  if(night&&rnd()<0.45)return 'night';
  let s=pool.reduce((a,p)=>a+p[1],0)*rnd();for(const [k,w] of pool){if((s-=w)<=0)return k}return 'std';
}
function urgentLimit(dist,toPick){return Math.round(30+(dist+toPick)/9.5)} // seconds, ~34 km/h average incl. pickup

// ---- daily tasks ----
const dayKey=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const TASKS={
  trips:  {lvl:1,make:r=>({goal:3+Math.floor(r()*3)}),text:t=>'Выполните '+t.goal+' '+plural(t.goal,'поездку','поездки','поездок')},
  perfect:{lvl:1,make:r=>({goal:2+Math.floor(r()*2)}),text:t=>t.goal+' '+plural(t.goal,'поездка','поездки','поездок')+' с оценкой 5★'},
  km:     {lvl:1,make:r=>({goal:5+Math.floor(r()*6)}),text:t=>'Проедьте '+t.goal+' км'},
  clean:  {lvl:1,make:r=>({goal:3+Math.floor(r()*3)}),text:t=>'Проедьте '+t.goal+' км подряд без штрафов'},
  earn:   {lvl:1,make:r=>({goal:(15+Math.floor(r()*16))*10000}),text:t=>'Заработайте '+fmt(t.goal)+' на заказах'},
  urgent: {lvl:2,make:r=>({goal:2}),text:t=>'Довезите 2 срочных заказа вовремя'},
  bag:    {lvl:3,make:r=>({goal:2}),text:t=>'Отвезите 2 пассажиров с багажом'},
  care:   {lvl:4,make:r=>({goal:2}),text:t=>'Выполните 2 бережных заказа с оценкой от 4.5★'},
};
function plural(n,a,b,c){const m=n%10,h=n%100;return m===1&&h!==11?a:m>=2&&m<=4&&(h<12||h>14)?b:c}
function seeded(str){let h=2166136261;for(const ch of str)h=Math.imul(h^ch.charCodeAt(0),16777619);return()=>{h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);h^=h>>>16;return (h>>>0)/4294967296}}
function rollDaily(){
  const key=dayKey();if(S.daily&&S.daily.day===key)return;
  const r=seeded('uy'+key),L=lvl(),ids=Object.keys(TASKS).filter(k=>TASKS[k].lvl<=L),list=[];
  while(list.length<3&&ids.length){const k=ids.splice(Math.floor(r()*ids.length),1)[0];if((k==='km'&&list.some(t=>t.id==='clean'))||(k==='clean'&&list.some(t=>t.id==='km')))continue;const t=Object.assign({id:k,prog:0,done:false},TASKS[k].make(r));
    t.money=Math.round((40000+r()*50000)*(1+L*0.08)/5000)*5000;t.xp=40+Math.round(L*6);list.push(t)}
  S.daily={day:key,tasks:list,bonus:false};save();
}
function taskProg(id,v,set){
  rollDaily();let changed=false;
  for(const t of S.daily.tasks){if(t.id!==id||t.done)continue;t.prog=set?v:t.prog+v;changed=true;
    if(t.prog>=t.goal){t.prog=t.goal;t.done=true;S.money+=t.money;gainXp(t.xp,true);sfx('cash');
      toast('Задание выполнено: '+TASKS[t.id].text(t)+' · +'+fmt(t.money)+', +'+t.xp+' опыта',false,true)}}
  if(changed){
    if(!S.daily.bonus&&S.daily.tasks.every(t=>t.done)){S.daily.bonus=true;const b=Math.round(100000*(1+lvl()*0.1)/5000)*5000;S.money+=b;gainXp(80,true);
      setTimeout(()=>toast('Все задания дня выполнены! Бонус '+fmt(b)+' и +80 опыта',false,true),900)}
    save();if(!$('careerOv').hidden)renderCareer()}
}

function gainXp(n,quiet){
  const a=lvl();S.xp+=Math.round(n);const b=lvl();
  if(b>a){sfx('order');const u=[];for(let l=a+1;l<=b;l++)if(UNLOCKS[l])u.push(...UNLOCKS[l]);
    showLevelUp(b,u)}
  updLvlHud();
}
function showLevelUp(l,unl){
  const el=$('lvlUp');el.innerHTML='<div class="eyebrow">Новый уровень</div><b>'+l+'</b><span>Тариф +'+Math.round((fareBonus()-1)*100)+'% ко всем заказам</span>'+(unl.length?'<span>Открыто: '+unl.map(esc).join(', ')+'</span>':'');
  el.hidden=false;el.classList.remove('show');void el.offsetWidth;el.classList.add('show');clearTimeout(showLevelUp.t);showLevelUp.t=setTimeout(()=>el.hidden=true,4200);
}
function updLvlHud(){
  const l=lvl(),a=xpFor(l),b=xpFor(l+1),k=l>=LVL_MAX?1:(S.xp-a)/(b-a);
  $('lvlN').textContent='Ур. '+l;$('lvlBar').style.width=(k*100).toFixed(1)+'%';
}

// called from stepTaxi when a ride ends
function careerTrip(j,r,pay){
  const km_=j.dist/1000,t=JT[j.type];
  const xp=(20+km_*6)*t.xp*(0.4+0.6*r/5)*(j.late?0.6:1);
  gainXp(xp);S.earned+=pay;S.best=Math.max(S.best,pay);S.jobStats[j.type]=(S.jobStats[j.type]||0)+1;
  taskProg('trips',1);taskProg('earn',pay);
  if(r>=4.95)taskProg('perfect',1);
  if(j.type==='urgent'&&!j.late)taskProg('urgent',1);
  if(j.type==='bag')taskProg('bag',1);
  if(j.type==='care'&&r>=4.5)taskProg('care',1);
  return Math.round(xp);
}
// distance driven, called every frame while playing
let kmAcc=0,cleanKm=0;
function careerDrive(dt,kmh){
  const d=kmh/3.6*dt/1000;if(d<=0)return;S.km+=d;kmAcc+=d;cleanKm+=d;
  if(kmAcc>=0.1){const v=kmAcc;kmAcc=0;taskProg('km',v);taskProg('clean',Math.floor(cleanKm*10)/10,true)}
}
function careerFine(){cleanKm=0;if(S.daily)for(const t of S.daily.tasks)if(t.id==='clean'&&!t.done)t.prog=0}

// comfort rules for care / vip rides
let comfT=0;
function rideComfort(dt,kmh,I){
  const ty=T.job&&T.job.type;if(ty!=='care'&&ty!=='vip')return;
  const latA=Math.abs(P.fwd*(P.yaw||0));
  let bad=null;
  if(ty==='care'&&kmh>53)bad='Пассажир просит ехать медленнее (до 50 км/ч)';
  else if(latA>4.2&&kmh>15)bad='Слишком резкий поворот';
  else if(I.hb&&kmh>10)bad='Пассажира бросило вперёд: ручник';
  if(bad){comfT+=dt;if(comfT>0.8){comfT=-2.5;penal(0.4,bad)}}else comfT=Math.max(0,comfT-dt*0.5);
}

// ---- career panel ----
function toggleCareer(){const o=$('careerOv');if(o.hidden){if(!$('mapOv').hidden)toggleMap();$('garage').hidden=true;$('finesOv').hidden=true;$('setOv').hidden=true;finesOpen=false;renderCareer();o.hidden=false;paused=true}else{o.hidden=true;paused=false}}
function renderCareer(){
  rollDaily();
  const l=lvl(),a=xpFor(l),b=xpFor(l+1),max=l>=LVL_MAX;
  let h='<div class="clvl"><div class="cbadge">'+l+'</div><div><div class="eyebrow">Уровень таксиста</div>'+
    '<div class="cbar"><i style="width:'+(max?100:((S.xp-a)/(b-a)*100).toFixed(1))+'%"></i></div>'+
    '<small>'+(max?'Максимальный уровень':'Опыт '+(S.xp-a)+' / '+(b-a)+' до уровня '+(l+1))+' · тариф +'+Math.round((fareBonus()-1)*100)+'%</small></div></div>';
  h+='<div class="eyebrow">Задания на сегодня</div><div class="ctasks">';
  for(const t of S.daily.tasks){const p=Math.min(1,t.prog/t.goal),val=t.id==='earn'?fmt(t.prog)+' / '+fmt(t.goal):(t.id==='km'||t.id==='clean'?t.prog.toFixed(1)+' / '+t.goal+' км':t.prog+' / '+t.goal);
    h+='<div class="ctask'+(t.done?' done':'')+'"><div class="ctop"><b>'+esc(TASKS[t.id].text(t))+'</b><span>'+(t.done?'✓ Готово':'+'+fmt(t.money))+'</span></div><div class="cbar sm"><i style="width:'+(p*100).toFixed(1)+'%"></i></div><small>'+val+' · +'+t.xp+' опыта</small></div>'}
  h+='</div><small class="cnote">'+(S.daily.bonus?'Бонус дня получен. Новые задания завтра':'Выполните все три задания, чтобы получить бонус дня')+'</small>';
  h+='<div class="eyebrow">Типы заказов</div><div class="ctypes">';
  for(const k in JT){if(k==='std')continue;const t=JT[k],open=t.lvl<=l;
    h+='<div class="ctype'+(open?'':' lock')+'"><b>'+t.tag+'</b><span>×'+t.mul+(open?'':' · с уровня '+t.lvl)+'</span><small>'+esc(t.note)+'</small></div>'}
  h+='</div><div class="eyebrow">Статистика</div><div class="cstats">'+
    '<div><b>'+S.trips+'</b><small>поездок</small></div>'+
    '<div><b>'+(S.ratingN?(S.ratingSum/S.ratingN).toFixed(2):'—')+'</b><small>средняя оценка</small></div>'+
    '<div><b>'+S.km.toFixed(1)+'</b><small>км проехано</small></div>'+
    '<div><b>'+fmt(S.earned)+'</b><small>заработано</small></div>'+
    '<div><b>'+fmt(S.best)+'</b><small>лучший заказ</small></div>'+
    '<div><b>'+S.fines+'</b><small>штрафов</small></div></div>';
  $('careerBody').innerHTML=h;
}
$('bCareer').onclick=toggleCareer;$('cClose').onclick=toggleCareer;
rollDaily();updLvlHud();
