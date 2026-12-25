// characters/chenchangsheng.js —— 陈长生《择天记》剑阵：在地上布一片持续伤害的剑阵
registerSkill('swordArray', {
  ai:'kite',
  init:(s)=>s.cd*0.4,
  state:()=>({zones:[]}),
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('剑阵'+s.dur+'秒','Array '+s.dur+'s'), L('最多'+s.max+'片','Up to '+s.max)],
  // 已经布下的剑阵放在 tickAlways：他被封印或石化时剑阵照常伤人。他一倒下剑阵就散
  tickAlways(f, dt, s){
    const k=f.sk; if(!k.zones.length) return;
    if(!f.alive()){ k.zones=[]; return; }
    for(const z of k.zones){ z.t-=dt;
      for(const e of f.enemies()) if(Math.hypot(e.x-z.x,e.y-z.y) < s.radius+e.r) hurt(e, s.dps*f.dmgMult*dt); }
    k.zones=k.zones.filter(z=>z.t>0);
  },
  tick(f, dt, s){
    const k=f.sk;
    k.t-=dt;
    if(k.t<=0){
      const tg=f.nearestEnemy();
      if(tg && Math.hypot(tg.x-f.x,tg.y-f.y) < s.castRange && okCast(f)){
        if(f.player) f.castQueued=false;
        if(k.zones.length>=s.max) k.zones.shift();
        k.zones.push({x:tg.x+(f.x-tg.x)*s.lead, y:tg.y+(f.y-tg.y)*s.lead, t:s.dur}); k.t=s.cd;   // 布在敌人冲过来的路上
      } else if(!f.player){ k.t=0.15; }
    }
  },
  draw(f, ctx, s){
    for(const z of f.sk.zones){
      const a=Math.min(1, z.t/0.4);
      ctx.beginPath(); ctx.arc(z.x,z.y,s.radius,0,6.283);
      ctx.fillStyle=`rgba(150,210,255,${0.10*a})`; ctx.fill();
      ctx.strokeStyle=`rgba(170,220,255,${0.7*a})`; ctx.lineWidth=2; ctx.stroke();
      for(let i=0;i<7;i++){ const ang=i*0.897+z.t*1.6, rr=s.radius*(0.25+0.6*((i*37%10)/10));   // 阵中的剑
        const x=z.x+Math.cos(ang)*rr, y=z.y+Math.sin(ang)*rr;
        FX.sword(ctx, x, y-3*Math.sin(z.t*5+i), Math.PI/2, 26, '120,190,255', 0.95*a); }
      FX.rune(ctx, z.x, z.y, s.radius*0.9, '170,220,255', 0.3*a, z.t*0.6, 8);
    }
  }
});
registerHero({ id:'chenchangsheng', pack:2, color:'#bfe0ff', emblem:'swords3', name:'陈长生', src:'择天记',
  size:'中', hp:'中', speed:'中', contact:'低', kiteDist:170,
  skill:{type:'swordArray', castRange:280, radius:78, dur:3.6, dps:46, max:2, cd:2.3, lead:0.35},
  desc:'剑阵：在敌人脚下布一片剑阵，持续3.6秒，站在里面的敌人持续掉血，最多同时两片。范围伤害躲不掉，只能走出去。',
  i18n:{name:'Chen Changsheng', src:'Way of Choices',
    desc:'Sword array: lays a field of swords under the enemy for 3.6s; anyone standing in it takes damage over time, and two arrays can be up at once. It is area damage and cannot be dodged, only walked out of.'} });
