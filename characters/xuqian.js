// characters/xuqian.js —— 许七安《大奉打更人》气运 + 天地一刀斩
registerSkill('fortune', {
  ai:'chase', beamColor:'255,215,90',
  init:(s)=>s.cd,
  state:(s)=>({big:s.bigCD*0.6}),
  cd:(f,s)=>({t:f.sk.big, total:s.bigCD}),
  badges:(s,L,T)=>[L('气运加身','Lucky'), L('天地一刀斩','One-blade finisher')],
  tick(f, dt, s){
    const k=f.sk;
    if(k.beam){ k.beam.t-=dt; if(k.beam.t<=0) k.beam=null; }
    if(k.slash>0) k.slash-=dt;
    k.t-=dt; k.big-=dt;
    const tg=f.nearestEnemy(); if(!tg) return;
    const d=Math.hypot(tg.x-f.x,tg.y-f.y);
    // 天地一刀斩：全身气机压进一刀，斩完脱力
    if(k.big<=0 && d < tier('range',s.range)+tg.r+18 && okCast(f)){
      if(f.player) f.castQueued=false;
      hitSingle(tg, tier('dmg',s.bigDmg)*s.bigMul*f.dmgMult, f);
      k.beam={x:tg.x,y:tg.y,t:0.3}; k.slash=0.3; k.big=s.bigCD; k.t=s.cd;
      f.stunT=Math.max(f.stunT, s.exhaust);
      return;
    }
    if(k.t<=0){
      if(d < tier('range',s.range)+tg.r){ hitSingle(tg, tier('dmg',s.dmg)*f.dmgMult, f); k.beam={x:tg.x,y:tg.y,t:0.2}; k.t=s.cd; }
      else k.t=0.15;
    }
  },
  draw(f, ctx, s){ }
});
registerHero({ id:'xuqian', pack:2, color:'#ffd166', emblem:'coin', name:'许七安', src:'大奉打更人',
  size:'中', hp:'中', speed:'中', contact:'低', critChance:0.40, critMult:2.0, luckDodge:0.20,
  skill:{type:'fortune', dmg:'中', range:'中', cd:1.1, bigDmg:'高', bigMul:1.9, bigCD:5.0, exhaust:0.8},
  desc:'气运加身：暴击率40%，敌人打向他的单体攻击有20%的概率落空。每5秒一记天地一刀斩，把全身气机压进一刀，斩完自己脱力0.8秒动不了。同一场对局，运气好坏差很多。',
  i18n:{name:'Xu Qi\'an', src:'Guardians of the Dafeng',
    desc:'Fortune: 40% crit chance, and single-target attacks aimed at him miss 20% of the time. Every 5s he pours everything into one finishing blade, then stands exhausted for 0.8s. The same matchup swings a lot on luck.'} });
