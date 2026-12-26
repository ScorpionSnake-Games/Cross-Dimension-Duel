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
  desc: '真正的Michael Myers：直线追印记最多的猎物。1层印记不加伤害，2层2倍、3层3倍……从第2层起每层+100%。距离85以上瞬移到85。血量100以下蓄力，活着蓄满则满血复活并清空状态；开局和每次复活后的第一次命中各叠1层印记。重刀每8秒一次。'
});
let marksE=[];
let marksN=[];
let reviveN=0;
let reviveT=0;
let credit=1;
let first=8;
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
  if(dist(me,e)<45+e.r && cast(8)){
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
  , { code: `// Harry portable: ququ
hero({
  name: '区区', src: '原创·哈利', color: '#d8e26a', emblem: 'split',
  size: '小', speed: '中', hp: 60, contact: '中', ai: 'chase',
  tags: ['每1.5秒分裂', '最多8个', '分裂不扣血'],
  desc: '区区：每1.5秒每个个体分裂一次，新个体和母体当前血一样多（分裂不扣血），最多同时8个。只会近战，单只伤害不高，靠数量围殴。'
});
let splitT=1.5;
function tick(dt){
  splitT-=dt;
  if(splitT<=0){
    splitT=1.5;
    const pm=me.maxHp;
    const c=split({hp:0.5,max:8});
    if(c){
      grow(pm-me.maxHp,me);
      grow(pm-c.maxHp,c);
      fx('ring',me.x,me.y,40,'#d8e26a');
    }
  }
  const e=nearest();
  if(e && dist(me,e)<45+e.r && cast(1.1)){
    hit(e,17);
    fx('slash',e.x,e.y,angle(me,e),24,'#e4ef71');
  }
}
function draw(){
  const n=clones().length+1;
  text(me.x,me.y+me.r+24,n+'/8','#d8e26a',11,0.8);
}
`, balance: 0.58 }
  , { code: `// Harry portable: sigmaman
hero({
  name: '西格玛男人', src: 'Sigma male meme', color: '#b9c4d4', emblem: 'sigma',
  size: '中', speed: '中', hp: 150, contact: '低', ai: 'hitrun',
  tags: ['对女性六倍', '挡一次致命', '随机性别'],
  desc: '西格玛男人：每局开场时，除自己固定男性外，其他所有人独立随机为男或女。对女性伤害×6；每局挡一次致命伤，并把凶手变成女性；杀人时也触发台词。'
});
let guardUsed=false;
let lastWho=null;
let sayType='';
let sayT=0;
function female(e){ return e.data.gender==='f'; }
function ensureGenders(){
  me.data.gender='m';
  for(const e of enemies()) if(!e.data.gender) e.data.gender=rand(0,1)<0.5?'m':'f';
  for(const a of allies()) if(!a.data.gender) a.data.gender=rand(0,1)<0.5?'m':'f';
}
function start(){ ensureGenders(); }
function tick(dt){
  if(sayT>0){ sayT-=dt; if(sayT<=0) sayType=''; }
  ensureGenders();
  const e=nearest();
  if(e && dist(me,e)<85+e.r && cast(1.2)){
    hit(e,9*(female(e)?6:1));
    fx('beam',me.x,me.y,e.x,e.y,'#ff4b5f');
  }
}
function hurt(amount,who){ if(who) lastWho=who; }
function die(){
  if(guardUsed) return;
  guardUsed=true;
  let a=lastWho; if(!a) a=nearest();
  if(a) a.data.gender='f';
  heal(me,1-me.hp);
  sayType='guard'; sayT=3.2;
}
function kill(who){ if(who!==me){ sayType='kill'; sayT=3.2; } }
function draw(){
  const units=allies().concat(enemies());
  for(const u of units){
    const g=u.data.gender;
    if(g) text(u.x+u.r+9,u.y,g==='f'?'♀':'♂',g==='f'?'#ff9fc4':'#9bd7ff',14,0.95);
  }
  if(sayT>0){
    const a=sayT>0.4?1:sayT/0.4;
    const l1=sayType==='guard'?'老子的西格玛滚木镭射眼':'因为老子是西格玛男人';
    const l2=sayType==='guard'?'检测到了她居然是个女人':'老子不会掉入女人的陷阱';
    poly([[me.x-110,me.y-me.r-60],[me.x+110,me.y-me.r-60],[me.x+110,me.y-me.r-22],[me.x-110,me.y-me.r-22]],'#120c18',0.9*a);
    text(me.x,me.y-me.r-48,l1,'#ffe3e8',13,a);
    text(me.x,me.y-me.r-31,l2,'#ffe3e8',13,a);
  }
  if(!guardUsed) ring(me.x,me.y,me.r+6,'#ff5069',2.5,0.65);
}
`, balance: 1.3 }
  , { code: `// Harry portable: verity
hero({
  name: 'Verity', src: 'Something系列', color: '#f2cc05', emblem: 'verity',
  size: '中', speed: '中', hp: 60, contact: '低', ai: 'chase',
  tags: ['每5秒送礼', '三选一永久加成', '三礼后恐怖形态'],
  desc: 'Verity：低血量。开局立刻给最近的敌人送第1份礼物，之后每5秒再送1份。每份随机+20%伤害、+25%最大血量或+20%速度。每送礼自己得1次满血复活；3礼后第4次变恐怖形态：双倍血、速度+200%、近战伤害暴涨。'
});
let gifts=0;
let lives=0;
let ct=0;
let horror=false;
let giftTextT=0;
let lastGift=null;
let lastGiftType=0;
function gift(){
  const e=nearest(); if(!e) return false;
  const type=Math.floor(rand(0,3));
  lastGiftType=type;
  lastGift=e;
  giftTextT=2.4;
  if(type===0){ e.data.vPow=Math.min(2,(e.data.vPow||1)*1.2); }
  else if(type===1){ grow(e.maxHp*0.25,e); }
  else { e.data.vSpd=Math.min(2,(e.data.vSpd||1)*1.2); }
  if(type!==1) boost(e,{power:e.data.vPow||1,speed:e.data.vSpd||1},10);
  gifts++; lives++;
  fx('ring',e.x,e.y,38,'#f5d246');
  return true;
}
function becomeHorror(){
  horror=true;
  grow(me.maxHp,me);
  me.haste=3;
  me.ram=3;
  fx('boom',me.x,me.y,70,'#ff7168');
}
function tick(dt){
  if(giftTextT>0) giftTextT-=dt;
  if(!horror){
    ct-=dt;
    if(ct<=0){
      ct+=5;
      if(gifts<3){ if(!gift()) ct=0.2; }
      else becomeHorror();
    }
  }
  for(const e of enemies()){
    if(e.data.vPow || e.data.vSpd) boost(e,{power:e.data.vPow||1,speed:e.data.vSpd||1},1);
  }
  const e=nearest();
  if(e && dist(me,e)<45+e.r && cast(1.3)){
    hit(e,horror?100:9);
    fx('slash',e.x,e.y,angle(me,e),horror?48:20,horror?'#ff7168':'#f2cc05');
  }
}
function die(){
  if(lives>0){
    lives--;
    heal(me,me.maxHp-me.hp);
    dodge(0.8);
  }
}
function draw(){
  if(!horror){
    const p=1-ct/5; if(p>=0 && p<=1) arc(me.x,me.y,me.r+5,-1.5708,-1.5708+6.2832*p,'#f8d75f',2.5,0.75);
  }
  text(me.x,me.y-me.r-24,horror?'恐怖形态':'礼 '+gifts+'/3 · 命 '+lives,horror?'#ff7168':'#ffecaa',11,0.95);
  if(giftTextT>0 && lastGift && lastGift.alive){
    const kind=lastGiftType===0?'礼物：伤害 +20%':(lastGiftType===1?'礼物：生命上限 +25%':'礼物：速度 +20%');
    text(lastGift.x,lastGift.y-lastGift.r-32,kind,'#fff0b3',12,Math.min(1,giftTextT/0.4));
  }
}
`, balance: 1.53 }
  , { code: `// Harry portable: boy67
hero({
  name: '67男孩', src: '原创·哈利', color: '#f4c430', emblem: 'sixtyseven',
  size: '中', speed: '中', hp: 469, contact: '低', ai: 'chase',
  tags: ['受伤固定67', '每秒计数', '7层光束'],
  desc: '67男孩：469血。每次受伤固定67。计数器每秒+1，0到7循环。计数6完全免伤；计数7闪避单体并朝最近敌人射贯穿光束（99999）。'
});
let cnt=0;
let fired7=false;
let lastHp=469;
let pendingRescue=0;
let dying=false;
function fire(){
  const e=nearest(); if(!e) return;
  const a=angle(me,e);
  const old=me.power; me.power=8;
  for(let k=0;k<3;k++){
    line(me.x,me.y,me.x+Math.cos(a)*2000,me.y+Math.sin(a)*2000,18,99999);
    if(!e.alive) break;
  }
  me.power=old;
  fx('beam',me.x,me.y,me.x+Math.cos(a)*900,me.y+Math.sin(a)*900,'#ffe066');
}
function tick(dt){
  cnt=Math.floor(time)%8;
  if(cnt===7){
    dodge(0.05);
    if(!fired7){ fired7=true; fire(); }
  } else fired7=false;
  lastHp=me.hp;
}
function hurt(amount,who){
  if(dying) return;
  const after=me.hp;
  if(cnt===6){
    if(after>0) heal(me,amount);
    else pendingRescue=lastHp;
    lastHp=me.hp;
    return;
  }
  const pre=after>0 ? after+amount : lastHp;
  const want=pre-67;
  pendingRescue=want>0?want:0;
  if(after>0){
    if(want>after) heal(me,want-after);
    else if(want<after){
      if(want<=0){ dying=true; burn(me,300,0.2); }
      else pay(after-want);
    }
  }
  lastHp=me.hp;
}
function die(){
  if(pendingRescue>0){ const t=pendingRescue; pendingRescue=0; dying=false; heal(me,t); lastHp=me.hp; }
}
function draw(){
  text(me.x,me.y-me.r-23,cnt+'/7','#ffe066',12,0.95);
  if(cnt===6) ring(me.x,me.y,me.r+8,'#aae1ff',3,0.95);
}
`, balance: 1 }
  , { code: `// Harry portable: shapeshifter
hero({
  name: '百变怪', src: 'harry原创', color: '#9b7bff', emblem: 'mirror',
  size: '中', speed: '中', hp: 150, contact: '低', ai: 'chase',
  tags: ['随机变身', '借技能', '每5秒更换'],
  desc: '百变怪：开局立刻随机变成一名官方角色，借来他的技能与外观（copySkill/look）；之后每5秒再变成另一名。血量比例保持。'
});
let forms=[];
let formName='';
let nextT=0;
function getForms(){
  if(forms.length) return;
  forms=heroes().filter(function(n){
    return n!=='区区' && n!=='67男孩' && n!=='Verity' && n!=='迈克尔·迈尔斯' && n!=='西格玛男人' && n!=='新·易辰' && n!=='百变怪' && n!=='分裂小鬼';
  });
}
function morph(){
  getForms(); if(!forms.length) return;
  let idx=Math.floor(rand(0,forms.length));
  let nm=forms[idx];
  for(let t=0;t<4 && nm===formName;t++){
    idx=Math.floor(rand(0,forms.length)); nm=forms[idx];
  }
  formName=nm;
  dropSkill();
  copySkill(nm,{power:1});
  look(nm);
  nextT=time+5;
  fx('ring',me.x,me.y,42,'#9b7bff');
}
function start(){ morph(); }
function tick(dt){ if(time>=nextT) morph(); }
function draw(){
  if(formName) text(me.x,me.y-me.r-24,'变 '+formName,'#d8ccff',11,0.95);
  else ring(me.x,me.y,me.r+3,'#9b7bff',2,0.7);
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
