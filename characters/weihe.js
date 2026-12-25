// characters/weihe.js  魏合《十方武圣》破境珠：珠子攒满就破一次境，属性整体跳一截
registerSkill('breakBead', {
  rewind:['charge','breaks'],            // 被春秋蝉回溯时，这些状态一起倒流
  ai:'chase', beamColor:'255,190,110',
  init:(s)=>s.cd*0.5,
  state:()=>({charge:0, breaks:0, flash:0}),
  cd:(f,s)=>({t:Math.max(0,s.fill-f.sk.charge), total:s.fill}),
  badges:(s,L,T)=>[L('破境'+s.max+'次','Breaks x'+s.max), `${L('伤害','Dmg')} ${T(s.dmg)}`],
  tick(f, dt, s){
    const k=f.sk;
    if(k.beam){ k.beam.t-=dt; if(k.beam.t<=0) k.beam=null; }
    if(k.flash>0) k.flash-=dt;
    if(k.breaks<s.max){ k.charge+=dt;
      if(k.charge>=s.fill){ k.charge=0; k.breaks++; k.flash=0.6;       // 破境：伤害、血量上限、速度一起涨
        f.dmgMult*=1+s.dmgUp; const add=f.maxHp*s.hpUp; f.maxHp+=add; f.hp+=add; f.speed*=1+s.spdUp; f.contact*=1+s.dmgUp; } }
    k.t-=dt;
    if(k.t<=0){
      const tg=f.nearestEnemy();
      if(tg && Math.hypot(tg.x-f.x,tg.y-f.y) < tier('range',s.range)+tg.r && okCast(f)){
        if(f.player) f.castQueued=false;
        hitSingle(tg, tier('dmg',s.dmg)*f.dmgMult, f); k.beam={x:tg.x,y:tg.y,t:0.18}; k.t=s.cd;
      } else if(!f.player){ k.t=0.12; }
    }
  },
  draw(f, ctx, s){
    const k=f.sk;
    for(let i=0;i<s.max;i++){ ctx.beginPath(); ctx.arc(f.x-(s.max-1)*4+i*8, f.y-f.r-19, 2.6, 0, 6.283);
      ctx.fillStyle = i<k.breaks ? 'rgba(255,190,110,.98)' : 'rgba(255,190,110,.25)'; ctx.fill(); }
    if(k.flash>0){ ctx.beginPath(); ctx.arc(f.x,f.y,f.r+6+(0.6-k.flash)*40,0,6.283);
      ctx.strokeStyle=`rgba(255,200,120,${k.flash/0.6})`; ctx.lineWidth=3; ctx.stroke(); }
  }
});
registerHero({ id:'weihe', pack:2, color:'#f2a65a', emblem:'bead', name:'魏合', src:'十方武圣',
  size:'中', hpRaw:185, speed:'中', contact:'中',
  skill:{type:'breakBead', dmg:'中', range:'小', cd:1.05, fill:3.5, max:4, dmgUp:0.17, hpUp:0.12, spdUp:0.05},
  desc:'破境珠：珠子每3.5秒攒满一次，攒满就破境，伤害、血量上限和速度一起涨一截，最多破4次。头顶的小圆点是已经破了几次。不是慢慢变强，是一档一档地跳。',
  i18n:{name:'Wei He', src:'Martial Saint of the Ten Directions',
    desc:'Breakthrough bead: the bead fills every 3.5s, and each time it does he breaks through, raising damage, max HP and speed together, up to 4 times. The dots over his head show how many breaks he has. He does not grow gradually; he jumps a tier at a time.'} });
