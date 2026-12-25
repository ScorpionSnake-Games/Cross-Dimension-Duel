// characters/fanxian.js  范闲《庆余年》狙击：瞄准一秒多，一枪打穿，但枪线上第一个人替后面的人挡
registerSkill('snipe', {
  ai:'kite', beamColor:'255,120,120', init:(s)=>s.cd*0.5, state:()=>({aim:0, who:null, shot:null}),
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('瞄准'+s.aim+'秒','Aims '+s.aim+'s'), L('会被挡枪','Can be body-blocked')],
  tick(f, dt, s){
    const k=f.sk; if(k.shot){ k.shot.t-=dt; if(k.shot.t<=0) k.shot=null; }
    if(k.who && !k.who.alive()){ k.who=null; k.aim=0; }
    if(!k.who){ k.t-=dt; if(k.t<=0){ const tg=f.nearestEnemy(); if(tg && okCast(f)){ if(f.player) f.castQueued=false; k.who=tg; k.aim=s.aim; } else if(!f.player) k.t=0.15; } return; }
    k.aim-=dt; if(k.aim>0) return;
    // 开枪：从他到目标连一条线，线上离他最近的敌人中枪（召唤物可以替主人挡），障碍物也能挡
    const tx=k.who.x, ty=k.who.y, dx=tx-f.x, dy=ty-f.y, L2=dx*dx+dy*dy||1; let hit=k.who, best=1;
    for(const e of f.enemies()){ const u=((e.x-f.x)*dx+(e.y-f.y)*dy)/L2; if(u>0 && u<best && Math.hypot(e.x-(f.x+dx*u), e.y-(f.y+dy*u)) < e.r){ best=u; hit=e; } }
    let blocked=false; for(let u=0.05;u<best;u+=0.03) if(obstacleAt(f.x+dx*u, f.y+dy*u, 2)){ blocked=true; best=u; break; }
    if(!blocked) hitSingle(hit, tier('dmg',s.dmg)*s.mul*f.dmgMult, f);
    k.shot={x:f.x+dx*best, y:f.y+dy*best, t:0.22}; k.who=null; k.t=s.cd;
  },
  drawOver(f, ctx, s){ const k=f.sk; if(k.who && k.who.alive()){ const p=1-k.aim/s.aim, e=k.who, q=e.r+26-16*p; ctx.strokeStyle=`rgba(255,80,80,${0.25+0.6*p})`; ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(f.x,f.y); ctx.lineTo(e.x,e.y); ctx.stroke();
    ctx.lineWidth=2; ctx.beginPath(); ctx.arc(e.x,e.y,q,0,6.283); for(let i=0;i<4;i++){ const g=i*1.571; ctx.moveTo(e.x+Math.cos(g)*(q-6),e.y+Math.sin(g)*(q-6)); ctx.lineTo(e.x+Math.cos(g)*(q+6),e.y+Math.sin(g)*(q+6)); } ctx.stroke(); } }
});
registerHero({ id:'fanxian', pack:3, color:'#e57373', emblem:'scope', name:'范闲', src:'庆余年',
  size:'中', hp:'中', speed:'中', contact:'低', kiteDist:230,
  skill:{type:'snipe', dmg:'高', mul:2.6, cd:1.5, aim:1.2},
  desc:'狙击：不看距离。红色瞄准线锁住目标1.2秒后开一枪，伤害是全场普攻里最重的一档。但子弹走直线：枪线上离他最近的敌人替后面的人挨这一枪，柱子也能挡。带召唤物的、会躲到障碍后面的，能让他一枪都打不到正主。',
  i18n:{name:'Fan Xian', src:'Joy of Life',
    desc:'Sniper: range does not matter. A red line locks the target for 1.2s, then he fires one of the heaviest single shots in the game. But the bullet flies straight: the nearest enemy on the line takes it for those behind, and pillars stop it. Summoners and heroes who use cover may never let him hit the real target.'} });
