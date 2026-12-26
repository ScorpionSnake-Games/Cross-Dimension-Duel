// Harry portable: verity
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
