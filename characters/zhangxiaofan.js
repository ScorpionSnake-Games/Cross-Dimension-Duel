// characters/zhangxiaofan.js —— 张小凡《诛仙》噬魂：每次命中偷走对方一点伤害
registerSkill('soulDevour', {
  rewind:['got'],            // 被春秋蝉回溯时，这些状态一起倒流
  ai:'chase', beamColor:'200,60,90',
  init:(s)=>s.cd,
  state:()=>({got:0}),
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('偷伤害','Steals damage'), `${L('伤害','Dmg')} ${T(s.dmg)}`],
  tick(f, dt, s){
    const k=f.sk;
    f.dmgMult=(1+k.got)*(f.giftDmg||1); f.contact=f.baseContact*f.dmgMult;
    if(k.beam){ k.beam.t-=dt; if(k.beam.t<=0) k.beam=null; }
    k.t-=dt;
    if(k.t<=0){
      const tg=f.nearestEnemy();
      if(tg && Math.hypot(tg.x-f.x,tg.y-f.y) < tier('range',s.range)+tg.r && okCast(f)){
        if(f.player) f.castQueued=false;
        if(hitSingle(tg, tier('dmg',s.dmg)*f.dmgMult, f)){
          tg.sap=Math.min(s.capSap, (tg.sap||0)+s.steal);      // 对方变弱
          k.got=Math.min(s.capGain, k.got+s.steal);            // 自己变强
        }
        k.beam={x:tg.x,y:tg.y,t:0.22}; k.t=s.cd;
      } else if(!f.player){ k.t=0.15; }
    }
  },
  draw(f, ctx, s){
    if(f.sk.got>0){ ctx.beginPath(); ctx.arc(f.x,f.y,f.r+4,-1.57,-1.57+6.283*(f.sk.got/s.capGain));
      ctx.strokeStyle='rgba(200,60,90,.85)'; ctx.lineWidth=3; ctx.stroke(); }
  }
});
registerHero({ id:'zhangxiaofan', pack:2, color:'#c98ea0', emblem:'stick', name:'张小凡', src:'诛仙',
  size:'中', hp:'高', speed:'中', contact:'低',
  skill:{type:'soulDevour', dmg:'中', range:'中', cd:1.3, steal:0.04, capSap:0.30, capGain:0.30},
  desc:'噬魂：每次命中偷走对方4%的伤害，对方越打越软（最多少30%），自己越打越硬（最多加30%）。拖得越久差距越大，速战速决才是对付他的办法。',
  i18n:{name:'Zhang Xiaofan', src:'Zhu Xian',
    desc:'Soul devour: every hit steals 4% of the target\'s damage; the target keeps getting weaker (down to 30% less) while he keeps getting stronger (up to +30%). The longer it drags on the wider the gap, so ending it fast is the answer.'} });
