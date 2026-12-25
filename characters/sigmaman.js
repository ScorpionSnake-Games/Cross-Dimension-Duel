// characters/sigmaman.js  西格玛男人：全场随机分男女，对女性 +500% 伤害；每局挡一次致命伤并把凶手变成女性。
function sigmaEnsureGenders(){
  for(const u of fighters){
    if(u.gender) continue;
    u.gender = u.c.id==='sigmaman' ? 'm' : (Math.random()<0.5 ? 'm' : 'f');
  }
}
function sigmaSpeechText(type){
  if(type==='guard') return L('老子的西格玛滚木镭射眼检测到了她居然是个女人','My Sigma rolling-log laser eyes detected that she is actually a woman!');
  if(type==='kill') return L('因为老子是西格玛男人，老子不会掉入女人的陷阱','Because I am a Sigma Man, I will never fall into a woman\'s trap!');
  return '';
}
function sigmaSpeechBubble(f,ctx,k){
  if(!(k.sayT>0) || !k.sayType) return;
  const text=sigmaSpeechText(k.sayType); if(!text) return;
  ctx.save(); ctx.font='bold 12px sans-serif'; ctx.textAlign='left'; ctx.textBaseline='alphabetic';
  const maxW=Math.min(250,W-20), lines=wrapLines(ctx,text,maxW-12,3);
  let tw=0; for(const l of lines) tw=Math.max(tw,ctx.measureText(l).width);
  const w=Math.ceil(Math.min(maxW,tw+14)), lh=15, h=lines.length*lh+12;
  let x=Math.max(4,Math.min(W-w-4,f.x-w/2)), y=f.y-f.r-28-h;
  if(y<4) y=f.y+f.r+28;
  ctx.fillStyle='rgba(18,12,24,.9)'; ctx.fillRect(x,y,w,h);
  ctx.strokeStyle='rgba(255,100,120,.85)'; ctx.lineWidth=1.5; ctx.strokeRect(x,y,w,h);
  ctx.fillStyle='#ffe3e8'; lines.forEach((l,i)=>ctx.fillText(l,x+7,y+16+i*lh));
  ctx.restore();
}
function sigmaGenderMarks(f,ctx){
  ctx.save(); ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font='bold 14px sans-serif';
  for(const u of fighters){
    if(!u.alive() || !u.gender) continue;
    const g=u.gender==='f' ? '♀' : '♂';
    const x=u.x+u.r+11, y=u.y-2;
    ctx.lineWidth=3; ctx.strokeStyle='rgba(0,0,0,.85)'; ctx.strokeText(g,x,y);
    ctx.fillStyle=u.gender==='f' ? '#ff9fc4' : '#9bd7ff'; ctx.fillText(g,x,y);
  }
  ctx.restore();
}
registerSkill('sigmaMan', {
  ai:'chase', beamColor:'255,75,95',
  init:(s)=>s.cd,
  state:()=>({guardUsed:false, sayType:'', sayT:0}),
  cd:(f,s)=>({t:f.sk.t,total:s.cd}),
  badges:(s,L,T)=>[L('全场随机分男女','Random genders'), L('对女性+500%伤害','+500% vs women'), L('挡一次致命伤','Blocks one lethal hit')],
  tick(f,dt,s){
    sigmaEnsureGenders();
    basicAttack(f,dt,s);                       // 镭射眼普攻；伤害在 hitSingle/damage 里按目标性别放大
  },
  tickAlways(f,dt,s){
    sigmaEnsureGenders();                      // 后召唤的随从也会被分到男/女
    if(f.sk.sayT>0) f.sk.sayT-=dt;
  },
  afterHurt(f,s){
    const k=f.sk;
    if(k.guardUsed || f.hp>0) return;
    k.guardUsed=true; f.hp=1;                  // 挡下这一次致命伤，留 1 血
    let killer=f._lastHurtBy;
    if(!killer || killer===f) killer=f.nearestEnemy();
    if(killer) killer.gender='f';              // 造成致命伤的人被强制改成女性
    k.sayType='guard'; k.sayT=3.2;
  },
  onKill(f,victim,s){
    if(f===victim) return;
    f.sk.sayType='kill'; f.sk.sayT=3.2;
  },
  drawOver(f,ctx,s){
    if(!s.guardUsed){                          // 还没用掉的那一次抵挡
      ctx.save(); ctx.beginPath(); ctx.arc(f.x,f.y,f.r+6,0,6.283);
      ctx.strokeStyle='rgba(255,80,105,.65)'; ctx.lineWidth=2.5; ctx.stroke(); ctx.restore();
    }
    sigmaGenderMarks(f,ctx);                   // 每个人的性别标记（只在本局有西格玛男人时出现）
    sigmaSpeechBubble(f,ctx,f.sk);
  }
});
registerHero({ id:'sigmaman', pack:3, color:'#b9c4d4', emblem:'sigma', name:'西格玛男人', short:'西格玛', src:'Sigma male meme',
  size:'中', hp:'中', speed:'中', contact:'低',
  skill:{type:'sigmaMan', dmg:'低', range:'中', cd:1.2, femaleBonus:5},
  desc:'西格玛男人：每局开场时，除他固定为男性外，场上所有角色都会被随机强制分配成男或女。他的伤害不高，但镭射眼对被分到女性的敌人额外造成 +500% 伤害（共 6 倍）。每局可以抵挡一次致命伤：挡下时，造成致命伤的人会被强制改成女性，并说“老子的西格玛滚木镭射眼检测到了她居然是个女人”。每杀一个人，他还会说“因为老子是西格玛男人，老子不会掉入女人的陷阱”。',
  i18n:{name:'Sigma Man', short:'Sigma', src:'Sigma male meme',
    desc:'Sigma Man: every match he forcibly assigns a random gender to every other fighter (he is always male). His damage is low, but his laser eyes deal an extra +500% damage (6x total) to targets assigned female. Once per match he blocks a lethal hit: the attacker is forcibly turned female and he says “My Sigma rolling-log laser eyes detected that she is actually a woman!” Every kill makes him say “Because I am a Sigma Man, I will never fall into a woman’s trap!”'} });
