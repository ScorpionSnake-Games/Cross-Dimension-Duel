// characters/chufeng.js —— 楚风《圣墟》断枷锁：50道枷锁，每次挣断10道
registerSkill('shackles', {
  rewind:['broken'],            // 被春秋蝉回溯时，这些状态一起倒流
  ai:'chase', beamColor:'255,205,120',
  init:(s)=>s.cd,
  state:()=>({broken:0, base:null, labelT:0}),
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('50道枷锁','50 shackles'), L('每断10道变强','Stronger per 10 broken')],
  tick(f, dt, s){
    const k=f.sk;
    if(k.base===null) k.base={speed:f.speed};
    if(k.labelT>0) k.labelT-=dt;
    if(k.beam){ k.beam.t-=dt; if(k.beam.t<=0) k.beam=null; }
    // 血量每掉过一档（共5档）挣断10道：变强、清掉身上的负面状态
    const want=Math.min(s.stages, Math.floor((1-f.hp/f.maxHp)*(s.stages+1)));
    while(k.broken<want){
      k.broken++; k.labelT=1.1;
      f.hp=Math.min(f.maxHp, f.hp+f.maxHp*s.heal);
      f.slowT=0; f.dotT=0; f.stunT=0; f.silT=0; f.markT=0; f.cdSlowT=0; f.sap=0; f.entTag=false;
    }
    const g=1+k.broken*s.gain;
    f.dmgMult=g*(f.giftDmg||1); f.contact=f.baseContact*f.dmgMult; f.speed=k.base.speed*(1+k.broken*s.haste);
    k.t-=dt;
    if(k.t<=0){
      const tg=f.nearestEnemy();
      if(tg && Math.hypot(tg.x-f.x,tg.y-f.y) < tier('range',s.range)+tg.r && okCast(f)){
        if(f.player) f.castQueued=false;
        hitSingle(tg, tier('dmg',s.dmg)*f.dmgMult, f);
        k.beam={x:tg.x,y:tg.y,t:0.2}; k.t=s.cd;
      } else if(!f.player){ k.t=0.15; }
    }
  },
  draw(f, ctx, s){
    const k=f.sk, left=(s.stages-k.broken)*10;
    for(let i=0;i<s.stages-k.broken;i++){                    // 还没断的枷锁：身周的短弧
      const a0=-1.57+i*(6.283/s.stages);
      ctx.beginPath(); ctx.arc(f.x,f.y,f.r+5,a0+0.12,a0+6.283/s.stages-0.12);
      ctx.strokeStyle='rgba(190,190,205,.75)'; ctx.lineWidth=3; ctx.stroke(); }
    if(k.labelT>0){
      const a=Math.min(1,k.labelT/0.3), y=f.y-f.r-22-(1.1-k.labelT)*10;
      const txt=L('断枷锁 '+(k.broken*10)+'/50','Shackles '+(k.broken*10)+'/50');
      ctx.font='bold 13px sans-serif'; ctx.textAlign='center';
      ctx.lineWidth=3; ctx.strokeStyle=`rgba(6,8,12,${a*.85})`; ctx.strokeText(txt, f.x, y);
      ctx.fillStyle=`rgba(255,205,120,${a})`; ctx.fillText(txt, f.x, y);
    }
  }
});
registerHero({ id:'chufeng', pack:2, color:'#f6bd60', emblem:'chain', name:'楚风', src:'圣墟',
  size:'中', hp:'高', speed:'中', contact:'中',
  skill:{type:'shackles', dmg:'中', range:'中', cd:1.6, stages:5, gain:0.04, haste:0.04, heal:0.0},
  desc:'断枷锁：身上50道枷锁，血量每掉过一档就挣断10道，一共5次。每断一次伤害和速度涨一截，并清掉身上的减速、灼烧、封印等负面状态。越打越凶。',
  i18n:{name:'Chu Feng', src:'The Sacred Ruins',
    desc:'Breaking shackles: he carries 50 shackles and snaps 10 each time his HP drops past another tier, five times in all. Every break raises his damage and speed and cleanses slows, burns, seals and other debuffs. He gets nastier as the fight goes on.'} });
