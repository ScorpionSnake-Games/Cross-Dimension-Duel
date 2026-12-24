// characters/lvshu.js —— 吕树《大王饶命》负面情绪值：打人和挨打都攒，攒够换果实
registerSkill('grudge', {
  rewind:['pts','fruit'],            // 被春秋蝉回溯时，这些状态一起倒流
  ai:'chase', beamColor:'255,170,200',
  init:(s)=>s.cd,
  state:()=>({pts:0, last:null, fruit:{dmg:0,spd:0}, base:null, labelT:0, label:null, pop:[]}),
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('负面情绪值','Grudge points'), L('攒够换果实','Buys fruit')],
  tick(f, dt, s){
    const k=f.sk;
    if(k.base===null) k.base={speed:f.speed};
    const gain=(v)=>{ v=Math.round(v); if(v<=0) return; k.pts+=v; k.pop.push({v:v, t:0.8, x:f.x+(Math.random()*30-15), y:f.y-f.r-24}); };
    if(k.last!==null && f.hp<k.last) gain((k.last-f.hp)*s.perHurt);      // 挨打也攒
    k.last=f.hp;
    for(const p of k.pop){ p.t-=dt; p.y-=22*dt; } k.pop=k.pop.filter(p=>p.t>0);
    if(k.labelT>0) k.labelT-=dt;
    // 攒够就自动换一颗果实，永久加一项属性
    while(k.pts>=s.price){
      k.pts-=s.price; const r=Math.random();
      if(r<0.4){ k.fruit.dmg+=s.dmgUp; k.label=['力量果实','Power fruit']; }
      else if(r<0.7){ k.fruit.spd+=s.spdUp; k.label=['速度果实','Speed fruit']; }
      else { const add=f.maxHp*s.hpUp; f.maxHp+=add; f.hp+=add; k.label=['洗髓果实','Vitality fruit']; }
      k.labelT=1.0; k.last=f.hp;
    }
    f.dmgMult=(1+k.fruit.dmg)*(f.giftDmg||1); f.contact=f.baseContact*f.dmgMult; f.speed=k.base.speed*(1+k.fruit.spd);
    if(k.beam){ k.beam.t-=dt; if(k.beam.t<=0) k.beam=null; }
    k.t-=dt;
    if(k.t<=0){
      const tg=f.nearestEnemy();
      if(tg && Math.hypot(tg.x-f.x,tg.y-f.y) < tier('range',s.range)+tg.r && okCast(f)){
        if(f.player) f.castQueued=false;
        const base=tier('dmg',s.dmg)*f.dmgMult;
        if(hitSingle(tg, base, f)) gain(base*s.perHit);                  // 打人也攒
        k.beam={x:tg.x,y:tg.y,t:0.2}; k.t=s.cd;
      } else if(!f.player){ k.t=0.15; }
    }
  },
  draw(f, ctx, s){
    const k=f.sk;
    ctx.textAlign='center';
    for(const p of k.pop){ const a=Math.min(1,p.t/0.3);
      ctx.font='bold 11px sans-serif'; ctx.fillStyle=`rgba(255,170,200,${a})`; ctx.fillText('+'+p.v, p.x, p.y); }
    if(k.labelT>0 && k.label){ const a=Math.min(1,k.labelT/0.3), y=f.y-f.r-34;
      ctx.font='bold 13px sans-serif'; ctx.lineWidth=3; ctx.strokeStyle=`rgba(6,8,12,${a*.85})`;
      ctx.strokeText(L(k.label[0],k.label[1]), f.x, y); ctx.fillStyle=`rgba(180,255,170,${a})`; ctx.fillText(L(k.label[0],k.label[1]), f.x, y); }
  }
});
registerHero({ id:'lvshu', pack:2, color:'#ffafcc', emblem:'tree', name:'吕树', src:'大王饶命',
  size:'中', hp:'中', speed:'中', contact:'中',
  skill:{type:'grudge', dmg:'中', range:'中', cd:1.1, perHit:1.0, perHurt:1.0, price:40, dmgUp:0.16, spdUp:0.10, hpUp:0.10},
  desc:'负面情绪值：打人和挨打都会攒情绪值，头上会飘数字。每攒够40点自动换一颗果实，随机永久加伤害、速度或血量上限。开局普通，仗打得越久果实吃得越多。',
  i18n:{name:'Lü Shu', src:'Spare Me, Great Lord!',
    desc:'Grudge points: he earns points both for hitting and for being hit, and the numbers float above his head. Every 40 points buys a fruit that permanently raises damage, speed or max HP at random. Ordinary at the start; the longer the fight, the more fruit he eats.'} });
