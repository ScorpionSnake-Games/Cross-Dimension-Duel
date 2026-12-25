// characters/linfeng.js —— 林枫《绝世武神》九龙天噬：九条龙扑出去，每咬一口吞掉对方一点血量上限
registerSkill('nineDragons', {
  ai:'kite',
  init:(s)=>s.cd*0.4,
  state:()=>({dr:[], left:0, gap:0}),
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('九龙齐出','Nine dragons'), L('吞血量上限','Devours max HP')],
  tick(f, dt, s){
    const k=f.sk;
    if(k.left>0){ k.gap-=dt;
      if(k.gap<=0){ const t0=f.nearestEnemy(); const a=(t0? Math.atan2(t0.y-f.y,t0.x-f.x) : 0)+(Math.random()-0.5)*1.6;
        k.dr.push({x:f.x,y:f.y,vx:Math.cos(a)*s.speed,vy:Math.sin(a)*s.speed,life:2.6,trail:[]}); k.left--; k.gap=s.gap; } }
    k.t-=dt;
    if(k.t<=0 && k.left===0 && f.enemies().length>0 && okCast(f)){
      if(f.player) f.castQueued=false;
      k.left=9; k.gap=0; k.t=s.cd;
    }
  },
  // 已经放出去的龙放在 tickAlways：他被封印或石化时龙照样追人，不会停在半空。他一倒下龙就散
  tickAlways(f, dt, s){
    const k=f.sk; if(!k.dr.length) return;
    if(!f.alive()){ k.dr=[]; return; }
    for(const d of k.dr){
      const tg=nearestEnemyPoint(d.x,d.y,f.team);
      if(tg){ const [vx,vy]=steer(d.vx,d.vy,tg.x-d.x,tg.y-d.y,s.speed,6,dt); d.vx=vx; d.vy=vy; }
      d.trail.push([d.x,d.y]); if(d.trail.length>7) d.trail.shift();
      d.x+=d.vx*dt; d.y+=d.vy*dt; d.life-=dt;
      if(d.life<=0){ d.dead=true; continue; }
      d.x=Math.max(4,Math.min(W-4,d.x)); d.y=Math.max(4,Math.min(H-4,d.y));      // 贴着边界游走，不会飞出场外
      for(const e of f.enemies()){
        if(Math.hypot(e.x-d.x,e.y-d.y) < e.r+6){
          if(hitSingle(e, s.bite*f.dmgMult, f) && !e.isSummon){
            const eat=Math.min(e.maxHp*s.devour, Math.max(0,e.maxHp-20));      // 天噬：吞掉一截血量上限，补到自己身上
            e.maxHp-=eat; e.hp=Math.min(e.hp, e.maxHp);
            f.maxHp+=eat*0.5; f.hp=Math.min(f.maxHp, f.hp+eat*0.5);
          }
          d.dead=true; break;
        }
      }
    }
    k.dr=k.dr.filter(d=>!d.dead);
  },
  draw(f, ctx, s){ for(const d of f.sk.dr) FX.dragon(ctx, d.trail.concat([[d.x,d.y]]), 7, 1); }
});
registerHero({ id:'linfeng', pack:2, color:'#b388eb', emblem:'serpent', name:'林枫', src:'绝世武神',
  size:'中', hp:'中', speed:'中', contact:'低', kiteDist:170,
  skill:{type:'nineDragons', cd:3.6, gap:0.16, speed:330, bite:8, devour:0.03},
  desc:'九龙天噬：武魂放出九条黑龙依次扑向敌人，会追踪。每咬中一口除了伤害，还吞掉对方3%的血量上限，其中一半补到自己身上。血越厚的对手被吞得越多。',
  i18n:{name:'Lin Feng', src:'Peerless Martial God',
    desc:'Nine Dragons Devouring: his martial soul sends nine black dragons at the enemy one after another, and they home in. Each bite deals damage and also devours 3% of the target\'s max HP, half of which is added to his own. The tankier the opponent, the more there is to eat.'} });
