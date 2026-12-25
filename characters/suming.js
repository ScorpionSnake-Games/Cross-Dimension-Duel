// characters/suming.js  苏铭《求魔》厄众苍生：把对手的命化成一支烛火，烛火亮着的时候受到的所有伤害放大
registerSkill('mark', {
  ai:'kite', beamColor:'255,150,90',
  init:(s)=>s.cd,
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('烛火增伤','Candle amp')+' ×'+s.mul, `${L('伤害','Dmg')} ${T(s.dmg)}`],
  tick(f, dt, s){
    f.sk.t-=dt;
    if(f.sk.beam){ f.sk.beam.t-=dt; if(f.sk.beam.t<=0) f.sk.beam=null; }
    if(f.sk.t<=0){
      const tg=f.nearestEnemy();
      if(tg && Math.hypot(tg.x-f.x,tg.y-f.y) < tier('range',s.range)+tg.r && okCast(f)){
        if(f.player) f.castQueued=false;
        tg.markT=s.dur; tg.markMul=s.mul;                  // 点上烛火
        hitSingle(tg, tier('dmg',s.dmg)*f.dmgMult, f);
        f.sk.beam={x:tg.x,y:tg.y,t:0.22}; f.sk.t=s.cd;
      } else if(!f.player){ f.sk.t=0.15; }
    }
  },
  drawOver(f, ctx, s){          // 被点上的人头顶一支蜡烛，越烧越短，烧完就灭
    for(const u of fighters){ if(!u.alive() || u.team===f.team || !(u.markT>0) || u.markMul!==s.mul) continue;
      const k=Math.min(1,u.markT/s.dur), x=u.x, y=u.y-u.r-20, h=6+13*k, fl=Math.sin(battleT*17+u.x)*1.6;
      ctx.save(); ctx.fillStyle='rgba(245,232,205,.96)'; ctx.fillRect(x-4,y-h,8,h); ctx.fillStyle='rgba(200,60,60,.9)'; ctx.fillRect(x-6,y-2,12,3);
      const g=ctx.createRadialGradient(x,y-h-7,1,x,y-h-7,20); g.addColorStop(0,'rgba(255,180,90,.55)'); g.addColorStop(1,'rgba(255,120,60,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y-h-7,20,0,6.283); ctx.fill();
      for(const [w,c] of [[5,'rgba(255,120,50,.95)'],[2.6,'rgba(255,240,190,.98)']]){ ctx.fillStyle=c; ctx.beginPath(); ctx.moveTo(x-w,y-h-2); ctx.quadraticCurveTo(x-w,y-h-9,x+fl,y-h-4-w*3); ctx.quadraticCurveTo(x+w,y-h-9,x+w,y-h-2); ctx.closePath(); ctx.fill(); }
      ctx.restore(); }
  }
});
registerHero({ id:'suming', color:'#b5179e', emblem:'candle', name:'苏铭', src:'求魔',
  size:'中', hp:'中', speed:'中', contact:'中', kiteDist:130,
  skill:{type:'mark', dmg:'高', range:'大', cd:2.0, dur:3.0, mul:1.5},
  desc:'厄众苍生：把最近敌人的命化成一支烛火，烧3秒。烛火亮着的时候，它受到的【所有来源】伤害放大50%，自己打算，队友打也算。混搭队里的伤害放大器。',
  i18n:{name:'Su Ming', src:'Beseech the Devil',
    desc:'Bane of All Beings: turns the life of the nearest enemy into a candle that burns for 3s. While it is lit, ALL damage that enemy takes rises by 50%, from him and from teammates alike. A damage amplifier built for mixed teams.'} });
