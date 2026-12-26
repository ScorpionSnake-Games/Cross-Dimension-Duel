// Harry portable: sigmaman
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
