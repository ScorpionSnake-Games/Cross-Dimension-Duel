// characters/mengqi.js —— 孟奇《一世之尊》魔佛：血多入魔，血少转佛
registerSkill('demonBuddha', {
  ai:'chase',
  init:(s)=>s.cd,
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('血多入魔','Demon when healthy'), L('血少转佛','Buddha when hurt')],
  tick(f, dt, s){
    const k=f.sk, demon = f.hp > f.maxHp*s.turn;
    k.demon=demon;
    if(demon){ f.dmgMult=s.demonDmg*(f.giftDmg||1); f.takeMul=s.demonTake; }                 // 魔：打得狠，挨打也疼
    else { f.dmgMult=s.buddhaDmg*(f.giftDmg||1); f.takeMul=s.buddhaTake; f.hp=Math.min(f.maxHp*s.turn, f.hp+f.maxHp*s.regen*dt); }   // 佛：减伤 + 回血（回不过分界线）
    f.contact=f.baseContact*f.dmgMult;
    if(k.beam){ k.beam.t-=dt; if(k.beam.t<=0) k.beam=null; }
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
    const d=f.sk.demon;
    ctx.beginPath(); ctx.arc(f.x,f.y,f.r+5,0,6.283);
    ctx.strokeStyle = d ? 'rgba(190,40,60,.85)' : 'rgba(255,215,120,.9)'; ctx.lineWidth=3; ctx.stroke();
    const b=f.sk.beam; if(!b) return;
    ctx.strokeStyle = d ? `rgba(220,50,70,${b.t/0.2})` : `rgba(255,220,130,${b.t/0.2})`; ctx.lineWidth=4;
    ctx.beginPath(); ctx.moveTo(f.x,f.y); ctx.lineTo(b.x,b.y); ctx.stroke();
  }
});
registerHero({ id:'mengqi', pack:2, color:'#e0aaff', emblem:'halves', name:'孟奇', src:'一世之尊',
  size:'中', hp:'高', speed:'中', contact:'中',
  skill:{type:'demonBuddha', dmg:'中', range:'中', cd:1.2, turn:0.5, demonDmg:1.15, demonTake:1.3, buddhaDmg:0.9, buddhaTake:0.9, regen:0.008},
  desc:'魔佛：血量在一半以上时入魔，伤害加15%，但挨打也多疼三成。掉到一半以下转佛，伤害降一点，受到的伤害减10%，还会慢慢回血。前半管血打得凶，后半管血特别难啃。',
  i18n:{name:'Meng Qi', src:'Yi Shi Zhi Zun',
    desc:'Demon-Buddha: above half HP he is in demon form, dealing 15% more damage but also taking 30% more. Below half he turns Buddha: slightly less damage, 10% damage reduction and slow regeneration. The first half of his health bar hits hard; the second half is a slog to chew through.'} });
