// characters/duncan.js  邓肯《深海余烬》灵体之火：烧着的召唤物会倒戈，烧着的人持续掉血
registerSkill('spiritFire', {
  ai:'kite', beamColor:'120,255,170', init:(s)=>s.cd*0.5, state:()=>({lit:new Map()}),
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('召唤物倒戈','Turns summons'), L('灵火灼烧','Spirit fire')],
  // 已经烧起来的火放在 tickAlways：他被封印或石化时火照样烧。他一倒下火就灭
  tickAlways(f, dt, s){
    const k=f.sk; if(!f.alive()){ k.lit.clear(); return; }
    for(const [e,t] of k.lit){ if(!e.alive() || t<=0 || e.team===f.team){ k.lit.delete(e); continue; } k.lit.set(e,t-dt); hurt(e, s.burn*f.dmgMult*dt); }
  },
  tick(f, dt, s){
    const tg=basicAttack(f, dt, s); if(!tg) return;
    if(tg.isSummon && !tg.c.speedMul){ tg.team=f.team; tg.color=f.color; tg.owner=f; tg.realm=f.realm||0; tg.turned=true; }     // 召唤物被灵火侵染：归他了（定在原地的炮台除外，只烧）
    else f.sk.lit.set(tg, s.dur);
  },
  drawOver(f, ctx, s){
    for(const [e,t] of f.sk.lit){ if(!e.alive()) continue; for(let i=0;i<3;i++){ const a=battleT*5+i*2.1; ctx.save(); ctx.translate(e.x+Math.cos(a)*(e.r+1), e.y+Math.sin(a)*(e.r+1)); ctx.beginPath(); ctx.moveTo(-5,3); ctx.quadraticCurveTo(-5,-5,0,-15-3*Math.sin(a*3)); ctx.quadraticCurveTo(5,-5,5,3); ctx.closePath(); ctx.fillStyle='rgba(90,240,155,.85)'; ctx.fill(); ctx.restore(); } }
    for(const u of fighters) if(u.alive() && u.turned && u.owner===f){ ctx.beginPath(); ctx.arc(u.x,u.y,u.r+3,0,6.283); ctx.strokeStyle='rgba(120,255,170,.9)'; ctx.lineWidth=2; ctx.stroke(); }
  }
});
registerHero({ id:'duncan', pack:3, color:'#7ee6a8', emblem:'lantern', name:'邓肯·艾布诺马尔', short:'邓肯', src:'深海余烬',
  size:'中', hp:'中', speed:'中', contact:'低', kiteDist:155,
  skill:{type:'spiritFire', dmg:'高', range:'大', cd:1.15, burn:12, dur:3},
  desc:'灵体之火：幽绿色的火打中人，目标燃烧3秒持续掉血。打中的如果是召唤物，那只召唤物立刻归他所有，调头去打原来的主人。对面带的小弟越多他越强，对没有召唤物的人就只是个普通远程。',
  i18n:{name:'Duncan Abnomar', short:'Duncan', src:'Deep Sea Embers',
    desc:'Spirit fire: his green flame sets a target burning for 3s. If it strikes a summon, that summon is his from then on and turns on its old master. The more minions the other side brings the stronger he is; against a hero with none he is an ordinary ranged attacker.'} });
