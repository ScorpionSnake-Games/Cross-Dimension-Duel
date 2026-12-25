// characters/chennan.js —— 辰南《神墓》困天索：用锁链拴住目标，对方离不开他
registerSkill('skyChain', {
  ai:'chase', beamColor:'220,220,235',
  init:(s)=>s.cd*0.3,
  state:()=>({link:null, atk:0}),
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('锁链'+s.dur+'秒','Chain '+s.dur+'s'), `${L('伤害','Dmg')} ${T(s.dmg)}`],
  // 已经拴上的锁链放在 tickAlways：他被封印或石化时链子照样拴着。他一倒下链子就断
  tickAlways(f, dt, s){
    const k=f.sk, c=k.link; if(!c) return;
    if(!f.alive()){ k.link=null; return; }
    c.t-=dt; const e=c.who;
    if(e.alive()){                                   // 被拴住：离他超过链长就被拽回来
      const dx=e.x-f.x, dy=e.y-f.y, d=Math.hypot(dx,dy);
      if(d>s.len){ e.x=f.x+dx/d*s.len; e.y=f.y+dy/d*s.len; }
    }
    if(c.t<=0 || !e.alive()) k.link=null;
  },
  tick(f, dt, s){
    const k=f.sk;
    if(k.beam){ k.beam.t-=dt; if(k.beam.t<=0) k.beam=null; }
    k.atk-=dt;
    if(k.atk<=0){
      const tg=f.nearestEnemy();
      if(tg && Math.hypot(tg.x-f.x,tg.y-f.y) < tier('range',s.range)+tg.r){
        const bonus=(k.link && k.link.who===tg) ? s.bonus : 1;
        hitSingle(tg, tier('dmg',s.dmg)*bonus*f.dmgMult, f); k.beam={x:tg.x,y:tg.y,t:0.2}; }
      k.atk=s.atkCD;
    }
    k.t-=dt;
    if(k.t<=0){
      const tg=f.nearestEnemy();
      if(tg && Math.hypot(tg.x-f.x,tg.y-f.y) < s.castRange && okCast(f)){
        if(f.player) f.castQueued=false;
        k.link={who:tg, t:s.dur}; k.t=s.cd;
      } else if(!f.player){ k.t=0.15; }
    }
  },
  draw(f, ctx, s){ const c=f.sk.link; if(c && c.who.alive()) FX.chain(ctx, f.x, f.y, c.who.x, c.who.y, '215,218,232', 0.95, 6*Math.sin(battleT*7)); }
});
registerHero({ id:'chennan', pack:2, color:'#b7b9c9', emblem:'tomb', name:'辰南', src:'神墓',
  size:'中', hp:'高', speed:'中', contact:'中',
  skill:{type:'skyChain', dmg:'中', range:'中', atkCD:1.4, castRange:210, len:92, dur:3.0, bonus:1.1, cd:5.0},
  desc:'困天索：甩出锁链拴住最近的敌人3秒，对方离他不能超过一段链长，想放风筝也跑不掉。他打被拴住的目标伤害多一成。',
  i18n:{name:'Chen Nan', src:'Shen Mu (Tomb of God)',
    desc:'Sky-binding chain: chains the nearest enemy for 3s; it cannot get farther from him than the chain is long, so kiting away does not work. His strikes hit a chained target 10% harder.'} });
