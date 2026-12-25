// characters/shapeshifter.js  “百变怪”：每 5 秒随机变成另一个角色的技能和属性，保持当前血量比例
// 例：变身前 80/100，目标角色 150 血上限 → 变身后 120/150。
function shapeshifterMorph(f){
  const pool=activeRoster().filter(c=>c.id!=='shapeshifter' && c.id!==f.c.id);   // 永远变成别人，不变成自己/当前形态
  if(!pool.length) return;
  const c=pool[Math.floor(Math.random()*pool.length)];
  const old={x:f.x,y:f.y,vx:f.vx,vy:f.vy,player:f.player,pnum:f.pnum,castQueued:f.castQueued,aiOverride:f.aiOverride};
  const ratio=Math.max(0,Math.min(1,f.maxHp>0?f.hp/f.maxHp:0));
  const nf=new Fighter(c,f.team,f.x,f.y);       // 照目标角色现算：血量/速度/撞击/体型/被动/技能状态全都换
  Object.assign(f,nf);
  f.x=old.x; f.y=old.y;
  const od=Math.hypot(old.vx,old.vy)||1, sp=f.curSpeed();
  f.vx=old.vx/od*sp; f.vy=old.vy/od*sp;
  f.player=old.player; f.pnum=old.pnum; f.castQueued=old.castQueued; f.aiOverride=old.aiOverride;
  f.hp=Math.max(1,Math.min(f.maxHp,ratio*f.maxHp));      // 血量比例不变，不是回满
  f._isShifter=true; f._shapeT=5;
}
function shapeshifterStep(dt){
  for(const f of fighters){
    if(!f._isShifter){ if(f.c.id==='shapeshifter' && f.hp>0){ f._isShifter=true; f._shapeT=0; } else continue; }   // 开局当场变身
    if(f.hp<=0) continue;
    if(f._shapeT===undefined) f._shapeT=0;
    f._shapeT-=dt;
    if(f._shapeT<=0) shapeshifterMorph(f);
  }
}
registerSkill('shapeshift', {
  ai:'chase', beamColor:'155,125,255',
  state:()=>({}),
  tick(f,dt,s){ basicAttack(f,dt,s); },                 // 还没变身的头 5 秒就普通攻击
  badges:(s,L,T)=>[L('开局变身·每5秒再变','Morphs at start, then every 5s'), L('继承技能与属性','Copies skill + stats'), L('血量按比例换算','Keeps HP ratio')],
  draw(f,ctx,s){
    const t=f._shapeT;
    if(t===undefined) return;
    const p=Math.max(0,Math.min(1,1-t/5));
    ctx.beginPath(); ctx.arc(f.x,f.y,f.r+3,-1.571,-1.571+6.283*p);
    ctx.strokeStyle='rgba(155,125,255,.8)'; ctx.lineWidth=2; ctx.stroke();
  }
});
registerHero({ id:'shapeshifter', pack:3, color:'#9b7bff', emblem:'mirror', name:'百变怪', short:'百变怪', src:'harry原创',
  size:'中', hp:'中', speed:'中', contact:'低',
  skill:{type:'shapeshift', dmg:'中', range:'中', cd:1.2},
  desc:'百变怪：开局立刻随机变成另一个角色的技能和属性（血量、速度、体型、撞击和被动等），之后每5秒再变一次。变身时保持当前血量比例：例如变身前是80/100，新形态血量上限150，就会变成120/150。它不会变成自己。',
  i18n:{name:'Shapeshifter', short:'Shapeshifter', src:'Harry Original',
    desc:'Shapeshifter: it starts by becoming another random hero, then changes again every 5s, copying that hero\'s skill and stats (HP, speed, size, contact, passives and so on). Current HP percentage is preserved: 80/100 before a 150-max-HP form becomes 120/150. It never becomes itself.'} });
