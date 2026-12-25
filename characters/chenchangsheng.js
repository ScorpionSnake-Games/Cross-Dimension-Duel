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
  // 画面：剑一把把从天上落下来插进地里，插一会儿淡掉，换个位置再落一把。只是画面，伤害还是整片剑阵持续算
  swordsIn(z, s, fn){
    const age=s.dur-z.t, N=9, P=1.5, FALL=0.2;
    for(let i=0;i<N;i++){ const u=age-i*0.085; if(u<0) continue; const n=Math.floor(u/P), p=u-n*P, h=(a,b)=>{ const v=Math.sin(a*127.1+b*311.7+z.x*0.37+z.y*0.19)*43758.5; return v-Math.floor(v); };
      const g=(i+h(i,n)*0.8)*2.399, r=s.radius*0.9*Math.sqrt((i+0.35+h(n+3,i)*0.5)/N); fn(z.x+Math.cos(g)*r, z.y+Math.sin(g)*r, p/FALL, p-FALL, P-FALL, (h(i,n+7)-0.5)*0.36); } },
  draw(f, ctx, s){
    for(const z of f.sk.zones){
      const a=Math.min(1, z.t/0.4);
      ctx.beginPath(); ctx.arc(z.x,z.y,s.radius,0,6.283);
      ctx.fillStyle=`rgba(255,205,90,${0.10*a})`; ctx.fill();
      ctx.strokeStyle=`rgba(245,190,60,${0.75*a})`; ctx.lineWidth=2; ctx.stroke();
      FX.rune(ctx, z.x, z.y, s.radius*0.9, '240,185,60', 0.35*a, z.t*0.6, 8);
      SKILLS.swordArray.swordsIn(z, s, (x,y,q,t,T,lean)=>{
        if(q<1){ ctx.fillStyle=`rgba(40,28,8,${0.45*q*a})`; ctx.beginPath(); ctx.ellipse(x,y,9*q,3.5*q,0,0,6.283); ctx.fill(); return; }      // 影子先到
        const al=a*Math.min(1,(T-t)/0.35), k=Math.max(0,1-t/0.28);
        if(k>0){ ctx.strokeStyle=`rgba(255,226,130,${0.9*k*a})`; ctx.lineWidth=3*k+0.5; ctx.beginPath(); ctx.ellipse(x,y,6+24*(1-k),(6+24*(1-k))*0.45,0,0,6.283); ctx.stroke();       // 落地一震
          for(let i=0;i<5;i++){ const g=-0.4-i*0.58, d=8+20*(1-k); ctx.fillStyle=`rgba(255,215,120,${k*a})`; ctx.fillRect(x+Math.cos(g)*d-1.5,y+Math.sin(g)*d*0.8-1.5,3,3); } }
        const sh=k*Math.sin(t*70)*0.06; ctx.save(); ctx.beginPath(); ctx.rect(x-40,y-80,80,80); ctx.clip();                                     // 剑尖埋在地里
        FX.sword(ctx, x-Math.sin(lean+sh)*13, y-13, Math.PI/2+lean+sh, 42, '205,140,20', 0.95*al, '255,214,92'); ctx.restore();
        ctx.fillStyle=`rgba(190,130,30,${0.5*al})`; ctx.beginPath(); ctx.ellipse(x,y,6,2.4,0,0,6.283); ctx.fill(); });
    }
  },
  drawOver(f, ctx, s){       // 正在往下掉的剑盖在最上面
    for(const z of f.sk.zones) SKILLS.swordArray.swordsIn(z, s, (x,y,q,t,T,lean)=>{ if(q>=1) return; const h=190*(1-q*q);
      const g=ctx.createLinearGradient(x,y-h-110,x,y-h-20); g.addColorStop(0,'rgba(255,205,90,0)'); g.addColorStop(1,'rgba(255,228,140,.65)'); ctx.strokeStyle=g; ctx.lineWidth=5; ctx.beginPath(); ctx.moveTo(x,y-h-110); ctx.lineTo(x,y-h-20); ctx.stroke();
      FX.sword(ctx, x, y-h-18, Math.PI/2+lean*0.3, 42, '205,140,20', Math.min(1,q*3), '255,214,92'); });
  }
});
registerHero({ id:'chenchangsheng', pack:2, color:'#bfe0ff', emblem:'swords3', name:'陈长生', src:'择天记',
  size:'中', hp:'中', speed:'中', contact:'低', kiteDist:170,
  skill:{type:'swordArray', castRange:280, radius:78, dur:3.6, dps:46, max:2, cd:2.3, lead:0.35},
  desc:'剑阵：在敌人脚下布一片剑阵，持续3.6秒，站在里面的敌人持续掉血，最多同时两片。范围伤害躲不掉，只能走出去。',
  i18n:{name:'Chen Changsheng', src:'Way of Choices',
    desc:'Sword array: lays a field of swords under the enemy for 3.6s; anyone standing in it takes damage over time, and two arrays can be up at once. It is area damage and cannot be dodged, only walked out of.'} });
