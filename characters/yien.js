// characters/yien.js  伊恩《高天之上》先知：提前看见下一次攻击，闪开并反击
registerSkill('prophet', {
  ai:'kite', beamColor:'150,235,255',
  init:(s)=>s.cd*0.4,
  state:()=>({see:0, had:0, ctr:null}),
  cd:(f,s)=>({t:f.blocks>0?0:Math.max(0,s.foresee-f.sk.see), total:s.foresee}),
  badges:(s,L,T)=>[L('预知闪避','Foresight dodge'), L('闪开后反击','Counter')],
  tick(f, dt, s){
    const k=f.sk;
    if(k.beam){ k.beam.t-=dt; if(k.beam.t<=0) k.beam=null; }
    if(k.ctr){ k.ctr.t-=dt; if(k.ctr.t<=0) k.ctr=null; }
    if(k.had>0 && f.blocks<k.had){                       // 预知刚被用掉：对最近的敌人反击一下
      const tg=f.nearestEnemy();
      if(tg){ hurt(tg, tier('dmg',s.dmg)*s.counter*f.dmgMult); k.ctr={x:tg.x,y:tg.y,t:0.25}; } }
    if(f.blocks<=0){ k.see+=dt; if(k.see>=s.foresee){ k.see=0; f.blocks=1; } }
    k.had=f.blocks;
    k.t-=dt;
    if(k.t<=0){
      const tg=f.nearestEnemy();
      if(tg && Math.hypot(tg.x-f.x,tg.y-f.y) < tier('range',s.range)+tg.r && okCast(f)){
        if(f.player) f.castQueued=false;
        hitSingle(tg, tier('dmg',s.dmg)*f.dmgMult, f); k.beam={x:tg.x,y:tg.y,t:0.2}; k.t=s.cd;
      } else if(!f.player){ k.t=0.15; }
    }
  },
  draw(f, ctx, s){
    const k=f.sk;
    if(f.blocks>0){ ctx.beginPath(); ctx.arc(f.x,f.y,f.r+7,0,6.283); ctx.setLineDash([4,5]);
      ctx.strokeStyle='rgba(150,235,255,.8)'; ctx.lineWidth=2; ctx.stroke(); ctx.setLineDash([]); }
  }
});
registerHero({ id:'yien', pack:2, color:'#9be7f5', emblem:'seer', name:'伊恩', src:'高天之上',
  size:'中', hp:'中', speed:'中', contact:'低', kiteDist:150,
  skill:{type:'prophet', dmg:'中', range:'大', cd:1.0, foresee:2.5, counter:1.6},
  desc:'先知：每2.5秒预知一次。身上有虚线圈的时候，下一次打向他的单体攻击必定落空，并且他立刻反击一下，反击躲不掉。专门克制出手慢、一下很重的对手；范围伤害和持续伤害预知不了。',
  i18n:{name:'Ian', src:'Above the High Heavens',
    desc:'Prophet: he foresees once every 2.5s. While the dashed ring is on him, the next single-target attack aimed at him misses and he strikes back at once; the counter cannot be dodged. Built to beat slow, heavy hitters; area and damage-over-time effects cannot be foreseen.'} });
