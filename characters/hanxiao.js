// characters/hanxiao.js  韩萧《超神机械师》机甲：坐在机甲里打，机甲被打爆会炸，过一会儿再造一台
registerSkill('mecha', {
  ai:'chase', beamColor:'255,200,120', init:(s)=>s.cd*0.5, state:()=>({on:false, build:0, boom:0}),
  cd:(f,s)=>({t:f.shield>0?0:f.sk.build, total:s.rebuild}),
  badges:(s,L,T)=>[L('机甲'+s.armor,'Mech '+s.armor), L('爆了会炸','Explodes when destroyed')],
  tick(f, dt, s){
    const k=f.sk; if(k.boom>0) k.boom-=dt;
    if(!k.on){ k.on=true; k.had=true; f.maxShield=s.armor; f.shield=s.armor; k.sp0=f.speed; }
    if(k.had && f.shield<=0){ k.had=false; k.build=s.rebuild; k.boom=0.4;          // 机甲被打爆：原地自爆，他弹出来变小变快
      explode(f.x, f.y, tier('range',s.blast), tier('dmg',s.blastDmg)*f.dmgMult, f.team); f.speed=k.sp0*s.eject; }
    if(!k.had){ k.build-=dt; if(k.build<=0){ k.had=true; f.shield=f.maxShield; f.speed=k.sp0; } }   // 到时间就造好下一台，不管在不在挨打
    basicAttack(f, dt, s, {dmg:tier('dmg',s.dmg)*(k.had? 1 : s.foot)});
  },
  draw(f, ctx, s){
    if(f.sk.had && f.shield>0) return;            // 机甲本体、造到一半的蓝图都在 js/fx.js 里
    if(f.sk.on && f.sk.build>0){ ctx.font='bold 10px sans-serif'; ctx.textAlign='center'; ctx.fillStyle='rgba(120,220,255,.95)'; ctx.fillText(L('建造 ','Building ')+Math.round((1-f.sk.build/s.rebuild)*100)+'%', f.x, f.y-f.r-18); }
  }
});
registerHero({ id:'hanxiao', pack:3, color:'#e9b872', emblem:'mech', name:'韩萧', src:'超神机械师',
  size:'中', hpRaw:120, speed:'中', contact:'中',
  skill:{type:'mecha', dmg:'高', range:'中', cd:1.1, armor:100, rebuild:7, blast:'大', blastDmg:'高', eject:1.35, foot:0.5},
  desc:'机甲：开局坐在一台100点的机甲里（金色护盾条就是机甲的血）。机甲被打爆的瞬间原地自爆，炸伤周围所有敌人，他弹出来，本体血少、伤害减半但跑得快。7秒后不管在不在挨打，下一台机甲都会造好。打爆机甲的时候别站在旁边。',
  i18n:{name:'Han Xiao', src:'The Legendary Mechanic',
    desc:'Mech: he starts inside a 100-point mech (the gold shield bar is the mech). The moment it is destroyed it explodes, hitting every enemy nearby, and he ejects: fragile, half damage, but fast. Seven seconds later, under fire or not, the next mech is ready. Do not stand next to it when it breaks.'} });
