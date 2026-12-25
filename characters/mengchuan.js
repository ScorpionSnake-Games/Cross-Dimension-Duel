// characters/mengchuan.js  孟川《沧元图》雷霆：不走过去，直接一道雷光穿过目标，落在它身后
registerSkill('thunderDash', {
  ai:'kite', beamColor:'190,170,255', init:(s)=>s.cd*0.4, state:()=>({trail:null}),
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('穿身而过','Dashes through'), `${L('伤害','Dmg')} ${T(s.dmg)}`],
  tick(f, dt, s){
    const k=f.sk; if(k.trail){ k.trail.t-=dt; if(k.trail.t<=0) k.trail=null; }
    k.t-=dt; if(k.t>0) return;
    const tg=f.nearestEnemy();
    if(tg && Math.hypot(tg.x-f.x,tg.y-f.y) < s.reach && okCast(f)){
      if(f.player) f.castQueued=false;
      const a=Math.atan2(tg.y-f.y,tg.x-f.x), x0=f.x, y0=f.y;
      f.x=Math.max(f.r,Math.min(W-f.r, tg.x+Math.cos(a)*(tg.r+f.r+s.past))); f.y=Math.max(f.r,Math.min(H-f.r, tg.y+Math.sin(a)*(tg.r+f.r+s.past)));
      resolveObstacles(f); f.dodgeT=Math.max(f.dodgeT, s.blur);                 // 雷光里的那一瞬间打不中他
      for(const e of f.enemies()){ const dx=f.x-x0, dy=f.y-y0, L2=dx*dx+dy*dy||1; let u=((e.x-x0)*dx+(e.y-y0)*dy)/L2; u=Math.max(0,Math.min(1,u));
        if(Math.hypot(e.x-(x0+dx*u), e.y-(y0+dy*u)) < e.r+10) hitSingle(e, tier('dmg',s.dmg)*f.dmgMult, f); }   // 路上的人都吃一下
      k.trail={x0,y0,x1:f.x,y1:f.y,t:0.25}; k.t=s.cd;
    } else if(!f.player) k.t=0.12;
  },
  draw(f, ctx, s){ const b=f.sk.trail; if(b) FX.bolt(ctx, b.x0, b.y0, b.x1, b.y1, '185,160,255', b.t/0.25, 7, 4.5); }
});
registerHero({ id:'mengchuan', pack:3, color:'#b9a6f5', emblem:'bolt', name:'孟川', src:'沧元图',
  size:'中', hp:'中', speed:'快', contact:'低', kiteDist:150,
  skill:{type:'thunderDash', dmg:'高', cd:1.45, reach:260, past:40, blur:0.3},
  desc:'雷霆：每1.45秒化成一道雷光，从目标身上穿过去，落在它身后，路上碰到的敌人都吃一下。穿的那一瞬间单体攻击打不中他。他总是出现在你背后，追他的人永远在掉头。',
  i18n:{name:'Meng Chuan', src:'Cang Yuan Tu',
    desc:'Thunder: every 1.45s he becomes a bolt of lightning that passes through his target and lands behind it, hitting every enemy on the way. He cannot be hit by single-target attacks during the dash. He is always behind you; whoever chases him is forever turning around.'} });
