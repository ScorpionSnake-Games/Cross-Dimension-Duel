// characters/zhongyue.js —— 钟岳《人道至尊》伏羲神眼：锁定光束，照同一个目标越久越痛
registerSkill('thirdEye', {
  ai:'kite',
  init:(s)=>0,
  state:()=>({on:null, heat:0}),
  badges:(s,L,T)=>[L('锁定光束','Locked beam'), L('越照越痛','Ramps up')],
  tick(f, dt, s){
    const k=f.sk, tg=f.nearestEnemy();
    if(!tg || Math.hypot(tg.x-f.x,tg.y-f.y) > s.reach+tg.r || tg.dodgeT>0){ k.on=null; k.heat=0; return; }
    if(k.on!==tg){ k.on=tg; k.heat=0; }                         // 换目标：从头照起
    k.heat=Math.min(s.maxHeat, k.heat+dt);
    hurt(tg, (s.base + s.ramp*k.heat)*f.dmgMult*dt);
  },
  draw(f, ctx, s){
    const k=f.sk; if(!k.on || !k.on.alive()) return;
    const h=k.heat/s.maxHeat;
    FX.beam(ctx, f.x, f.y-f.r*0.7, k.on.x, k.on.y, `255,${Math.round(230-120*h)},${Math.round(150-110*h)}`, 0.6+0.4*h, 3+6*h+Math.sin(battleT*40)*0.8);
    FX.star(ctx, k.on.x, k.on.y, 10+14*h, '255,225,150', 0.5+0.4*h, battleT*6, 6);
  }
});
registerHero({ id:'zhongyue', pack:2, color:'#ffe08a', emblem:'eye3', name:'钟岳', src:'人道至尊',
  size:'中', hp:'中', speed:'中', contact:'低', kiteDist:140,
  skill:{type:'thirdEye', range:'大', reach:180, base:9, ramp:9, maxHeat:4.5},
  desc:'伏羲神眼：眉心第三只神眼射出一道光束，锁定最近的敌人持续灼烧。照在同一个目标身上越久伤害越高，换目标或者目标跑出射程就从头照起。贴着他不动最疼。',
  i18n:{name:'Zhong Yue', src:'Ren Dao Zhi Zun',
    desc:'Fuxi\'s third eye: the eye in his brow fires a beam that locks on to the nearest enemy and burns it. The longer it stays on the same target the harder it burns; switching target or leaving range resets it. Standing still next to him hurts the most.'} });
