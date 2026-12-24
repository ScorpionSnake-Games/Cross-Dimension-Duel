// characters/baixiaochun.js —— 白小纯《一念永恒》炼丹：每隔几秒吃一颗随机丹药（运气型）
registerSkill('alchemy', {
  ai:'chase',
  init:(s)=>s.cd*0.6,
  state:()=>({buffT:0, base:null, label:null, labelT:0}),
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('随机丹药','Random pills'), L('可能炸炉','May backfire')],
  tick(f, dt, s){
    const k=f.sk;
    if(k.base===null) k.base=f.speed;
    if(k.labelT>0) k.labelT-=dt;
    if(k.buffT>0){ k.buffT-=dt;
      if(k.buffT<=0){ f.speed=k.base; f.dmgMult=(f.giftDmg||1); f.contact=f.baseContact*f.dmgMult; } }
    k.t-=dt;
    if(k.t<=0 && f.enemies().length>0 && okCast(f)){
      if(f.player) f.castQueued=false;
      // 先清掉上一颗药的效果，再吃新的
      f.speed=k.base; f.dmgMult=(f.giftDmg||1); f.contact=f.baseContact*f.dmgMult; k.buffT=0;
      const r=Math.random();
      if(r<s.pHeal){
        f.hp=Math.min(f.maxHp, f.hp+f.maxHp*s.heal); k.label=['回春丹','Heal pill'];
      } else if(r<s.pHeal+s.pHaste){
        f.speed=k.base*s.haste; k.buffT=s.buffDur; k.label=['疾风丹','Haste pill'];
      } else if(r<s.pHeal+s.pHaste+s.pPower){
        f.dmgMult=s.power*(f.giftDmg||1); f.contact=f.baseContact*f.dmgMult; k.buffT=s.buffDur; k.label=['暴血丹','Power pill'];
      } else {
        // 炸炉：周围敌人吃一发范围伤害，自己也掉血（不会炸死自己）
        explode(f.x, f.y, tier('range',s.range), tier('dmg',s.dmg), f.team);
        f.hp=Math.max(1, f.hp-f.maxHp*s.backfire); k.label=['炸炉！','Backfire!'];
      }
      k.labelT=1.0; k.t=s.cd;
    }
  },
  draw(f, ctx, s){
    const k=f.sk;
    if(k.buffT>0){ ctx.beginPath(); ctx.arc(f.x,f.y,f.r+4,0,6.283);
      ctx.strokeStyle = f.dmgMult>1 ? 'rgba(255,110,90,.85)' : 'rgba(120,220,255,.85)';
      ctx.lineWidth=3; ctx.stroke(); }
    if(k.labelT>0 && k.label){
      const a=Math.min(1,k.labelT/0.3), y=f.y-f.r-20-(1-k.labelT)*10;
      ctx.font='bold 13px sans-serif'; ctx.textAlign='center';
      ctx.lineWidth=3; ctx.strokeStyle=`rgba(6,8,12,${a*.85})`; ctx.strokeText(L(k.label[0],k.label[1]), f.x, y);
      ctx.fillStyle=`rgba(255,214,165,${a})`; ctx.fillText(L(k.label[0],k.label[1]), f.x, y);
    }
  }
});
registerHero({ id:'baixiaochun', color:'#ffd6a5', emblem:'cauldron', name:'白小纯', src:'一念永恒',
  size:'中', hp:'高', speed:'中', contact:'中', contactCD:0.6,
  skill:{type:'alchemy', cd:2.0, pHeal:0.30, pHaste:0.25, pPower:0.25,
         heal:0.20, haste:1.5, power:2.0, buffDur:3.0, range:'中', dmg:'高', backfire:0.08},
  desc:'炼丹：每2秒吃一颗随机丹药：回春丹(回20%血) / 疾风丹(3秒加速50%) / 暴血丹(3秒伤害翻倍) / 炸炉(炸伤周围敌人，自己也掉8%血)。同一场对局，手气好坏差很多。',
  i18n:{name:'Bai Xiaochun', src:'A Will Eternal',
    desc:'Alchemy: every 2s he eats a random pill: Heal (+20% HP) / Haste (+50% speed for 3s) / Power (double damage for 3s) / Backfire (the furnace explodes: AoE damage around him, and he loses 8% HP). The same matchup swings a lot on luck.'} });
