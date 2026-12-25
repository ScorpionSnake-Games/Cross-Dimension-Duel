// js/portable.js  “能传给正版”的代码角色版：新·易辰、Michael Myers
// 它们用官方 js/script.js 的代码角色 API 写成，因此和正版联机时 CUSTOM.defsFor 会把定义随队伍发过去。
// 官方客户端收到后按自定义角色登记（名字会带“（自制）”），但技能可以正常跑。
// 内部仍是自定义角色，不影响已有的同名内置版。
const PORTABLE_HERO_DEFS=[
  { code: `// Harry portable: new-yichen
hero({
  name: '新·易辰', src: '终末的绅士', color: '#b9c982', emblem: 'tophat',
  size: '中', speed: '中', hp: 165, contact: '中', ai: 'hitrun', revive: true,
  tags: ['死质四层', '斩首处决', '复活一次'],
  desc: '不死杀人魔：每次命中叠一层死质，4层斩首：目标30%血以下直接抹掉，否则吃1.5倍重击；5秒不续上就散。倒下后40%血复活一次。'
});
let marksE=[];
let marksN=[];
let marksT=[];
let first=1.15;
function findMark(e){ for(let i=0;i<marksE.length;i++){ if(marksE[i]===e && marksN[i]>0) return i; } return -1; }
function tick(dt){
  for(let i=0;i<marksE.length;i++){
    if(marksN[i]>0){ marksT[i]-=dt; if(marksT[i]<=0 || !marksE[i].alive) marksN[i]=0; }
  }
  if(first>0){ first-=dt; return; }
  const e=nearest(); if(!e) return;
  if(dist(me,e)>=85+e.r) return;
  if(!cast(1.15)) return;
  if(!hit(e,17)) return;
  if(!e.alive) return;
  const ang=Math.atan2(e.y-me.y,e.x-me.x);
  fx('slash',e.x,e.y,ang,26,'#cbd5e0');
  let i=findMark(e);
  if(i<0){ i=marksE.length; marksE.push(e); marksN.push(0); marksT.push(5); }
  marksN[i]++;
  marksT[i]=5;
  if(marksN[i]<4) return;
  marksN[i]=0;
  if(e.hp<=e.maxHp*0.3){
    const p=me.power; me.power=8;
    for(let k=0;k<3 && e.alive;k++) area(e.x,e.y,e.r+0.5,99999);
    me.power=p;
    fx('boom',e.x,e.y,55,'#aab8c8');
  } else { hit(e,25.5); fx('slash',e.x,e.y,ang,34,'#cbd5e0'); }
}
function draw(){
  for(const e of enemies()){
    const i=findMark(e); if(i<0) continue;
    for(let k=0;k<4;k++) circle(e.x+(k-1.5)*8,e.y-e.r-22,2.6,k<marksN[i]?'#28282d':'#55555f',k<marksN[i]?0.95:0.22);
  }
}
`, balance: 1 },
  { code: `// Harry portable: michael
hero({
  name: 'Michael Myers', src: 'Halloween', color: '#d9e2ec', emblem: 'mask',
  size: '中', speed: '中', hp: 127.5, contact: '低', ai: 'chase',
  tags: ['印记加伤', '低血蓄力', '复活后叠印记'],
  desc: '真正的Michael Myers：直线追印记最多的猎物。1层印记不加伤害，2层2倍、3层3倍……从第2层起每层+100%。距离85以上瞬移到85。血量100以下蓄力，活着蓄满则满血复活并清空状态；开局和每次复活后的第一次命中各叠1层印记。重刀每10秒一次。'
});
let marksE=[];
let marksN=[];
let reviveN=0;
let reviveT=0;
let credit=1;
let first=10;
let prey=null;
function markOf(e){ for(let i=0;i<marksE.length;i++){ if(marksE[i]===e) return marksN[i]; } return 0; }
function addMark(e){ for(let i=0;i<marksE.length;i++){ if(marksE[i]===e){ marksN[i]++; return; } } marksE.push(e); marksN.push(1); }
function blink(e){
  const base=Math.atan2(me.y-e.y,me.x-e.x);
  for(let i=0;i<16;i++){
    const a=base+(i%2?1:-1)*Math.ceil(i/2)*0.4;
    const x=e.x+Math.cos(a)*85, y=e.y+Math.sin(a)*85;
    if(x>me.r && x<W-me.r && y>me.r && y<H-me.r){ moveTo(x,y); fx('ring',x,y,24,'#ebebf5'); return; }
  }
}
function tick(dt){
  if(reviveT>0){
    reviveT-=dt;
    if(reviveT<=0){
      reviveT=0;
      if(me.hp>0){
        heal(me,me.maxHp-me.hp);
        reviveN++; credit=1;
        cleanse(); me.taken=1; fx('ring',me.x,me.y,36,'#ebebf5');
      }
    }
  }
  let e=null, bestM=-1, bestD=1000000000;
  for(const u of enemies()){
    const n=markOf(u), d=dist(me,u);
    if(n>bestM || (n===bestM && d<bestD)){ bestM=n; bestD=d; e=u; }
  }
  prey=e;
  if(!e) return;
  walk(Math.atan2(e.y-me.y,e.x-me.x));
  if(dist(me,e)>85) blink(e);
  if(first>0){ first-=dt; return; }
  if(dist(me,e)<45+e.r && cast(10)){
    const stacks=markOf(e);
    if(hit(e,29*(1+(stacks>0?stacks-1:0)))){
      fx('slash',e.x,e.y,Math.atan2(e.y-me.y,e.x-me.x),38,'#ebebf5');
      if(credit>0){ addMark(e); credit=0; }
    }
  }
}
function hurt(amount){
  if(me.hp>0 && me.hp<=100 && reviveT<=0) reviveT=0.1+0.2*reviveN;
}
function draw(){
  if(prey && prey.alive) ring(prey.x,prey.y,prey.r+7,'#ff554b',2.5,0.95);
  for(const e of enemies()){
    const n=markOf(e);
    if(n>0){ const lim=n<8?n:8; for(let k=0;k<lim;k++) circle(e.x+(k-(lim-1)/2)*8,e.y-e.r-28,2.8,'#ff8c80',0.95); }
  }
}
`, balance: 1 }
];
(function(){
  const _boot=boot;
  boot=function(){
    _boot();
    if(typeof CUSTOM==='undefined' || typeof SCRIPT==='undefined') return;
    for(const d of CUSTOM.list()){
      const old = d.code && (d.code.indexOf('Harry portable:')>=0 || ((d.name==='新·易辰'||d.name==='Michael Myers') && d.code.indexOf('let marksE=[]')>=0));
      if(old) CUSTOM.remove(d.id);                           // 清掉旧版，免得列表里留下两个同名联机版
    }
    for(const def of PORTABLE_HERO_DEFS) CUSTOM.upsert(def);   // 本地保存并登记，在线时 CUSTOM.defsFor 会发送
  };
})();
