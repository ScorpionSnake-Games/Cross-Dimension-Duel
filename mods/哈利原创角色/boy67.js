// Harry portable: boy67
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
