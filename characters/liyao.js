// characters/liyao.js  李耀《修真四万年》晶铠：开局一身厚铠，碎了脱战几秒就能当场重铸
registerSkill('crystalArmor', {
  ai:'chase', beamColor:'150,220,255',
  init:(s)=>s.cd*0.5,
  state:()=>({on:false, calm:0, last:0, forge:0}),
  cd:(f,s)=>({t:f.shield>0?0:Math.max(0,s.reforge-f.sk.calm), total:s.reforge}),
  badges:(s,L,T)=>[L('晶铠'+s.armor,'Armor '+s.armor), L('脱战重铸','Reforges out of combat')],
  tick(f, dt, s){
    const k=f.sk;
    if(!k.on){ k.on=true; f.maxShield=s.armor; f.shield=s.armor; k.last=f.hp+f.shield; }
    if(k.beam){ k.beam.t-=dt; if(k.beam.t<=0) k.beam=null; }
    if(k.forge>0) k.forge-=dt;
    const now=f.hp+f.shield;
    if(now<k.last-0.01) k.calm=0; else k.calm+=dt;                   // 这一帧挨打了就重新计时
    k.last=now;
    if(f.shield<=0 && k.calm>=s.reforge){ f.shield=f.maxShield*s.back; k.forge=0.5; k.calm=0; k.last=f.hp+f.shield; }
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
    if(f.shield>0){ ctx.beginPath(); for(let i=0;i<6;i++){ const a=-1.571+i*1.0472; ctx[i?'lineTo':'moveTo'](f.x+Math.cos(a)*(f.r+6), f.y+Math.sin(a)*(f.r+6)); }
      ctx.closePath(); ctx.strokeStyle=`rgba(150,220,255,${0.35+0.6*f.shield/f.maxShield})`; ctx.lineWidth=3; ctx.stroke(); }
    if(k.forge>0){ ctx.beginPath(); ctx.arc(f.x,f.y,f.r+8+(0.5-k.forge)*30,0,6.283); ctx.strokeStyle=`rgba(180,235,255,${k.forge/0.5})`; ctx.lineWidth=3; ctx.stroke(); }
  }
});
registerHero({ id:'liyao', pack:2, color:'#7cc6e8', emblem:'hexarmor', name:'李耀', src:'修真四万年',
  size:'中', hp:'中', speed:'中', contact:'中',
  skill:{type:'crystalArmor', dmg:'中', range:'中', cd:1.15, armor:90, reforge:3.5, back:0.6},
  desc:'晶铠：开局穿着一身90点的晶铠（金色护盾条），先掉铠再掉血。铠被打碎以后，只要连续3.5秒没挨打，他就当场重铸出六成的铠。一直压着他打就没事，放他喘口气就白打了。',
  i18n:{name:'Li Yao', src:'Forty Millenniums of Cultivation',
    desc:'Crystal armor: he starts in 90 points of crystal armor (the gold shield bar), which is lost before HP. Once it breaks, 3.5s without taking a hit lets him reforge 60% of it on the spot. Keep the pressure on and it stays broken; let him breathe and the work is undone.'} });
