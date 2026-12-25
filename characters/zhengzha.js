// characters/zhengzha.js  郑吒《无限恐怖》基因锁：生死关头一阶一阶解开，血越少人越强
registerSkill('geneLock', {
  ai:'chase', beamColor:'255,120,90', init:(s)=>s.cd*0.5, state:()=>({stage:0, flash:0}),
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('基因锁四阶','Gene lock x4'), L('血越少越强','Stronger when hurt')],
  tick(f, dt, s){
    const k=f.sk;
    const want=Math.min(4, Math.floor((1-f.hp/f.maxHp)/s.step+1e-6));           // 每掉一档血解开一阶，解开了就不会再锁上
    while(want>k.stage){ k.stage++; k.flash=0.7; f.speed*=1+s.spd; f.hp=Math.min(f.maxHp, f.hp+f.maxHp*s.surge); }
    if(k.flash>0) k.flash-=dt;
    f.dodgeP=k.stage*s.dodge;                                                   // 预判危险：几率闪开单体攻击（引擎的 luckOrBlock 读这个）
    basicAttack(f, dt, s, {dmg:tier('dmg',s.dmg)*(1+k.stage*s.pow), cd:s.cd/(1+k.stage*s.haste)});
  },
  draw(f, ctx, s){
    const k=f.sk;
    for(let i=0;i<4;i++){ const a=3.1416+(1.5-i)*0.42, x=f.x+Math.cos(a)*(f.r+10), y=f.y+Math.sin(a)*(f.r+10);                // 身体左侧四个点（从下往上）：解开几阶亮几个
      ctx.beginPath(); ctx.arc(x,y,3.2,0,6.283); ctx.fillStyle=i<k.stage?'rgba(255,110,80,.95)':'rgba(120,130,150,.45)'; ctx.fill(); }
    if(k.flash>0){ ctx.beginPath(); ctx.arc(f.x,f.y,f.r+6+26*(1-k.flash/0.7),0,6.283); ctx.strokeStyle='rgba(255,120,90,'+(k.flash/0.7)+')'; ctx.lineWidth=3; ctx.stroke(); }
  }
});
registerHero({ id:'zhengzha', pack:3, color:'#f0a070', emblem:'genelock', name:'郑吒', src:'无限恐怖',
  size:'中', hp:'中', speed:'中', contact:'中',
  skill:{type:'geneLock', dmg:'中', range:'小', cd:1.0, step:0.2, pow:0.16, haste:0.1, spd:0.07, dodge:0.07, surge:0.05},
  desc:'基因锁：血每掉两成就解开一阶，一共四阶（身边四个点），解开了就不会再锁上。每解一阶：伤害多16%，出手快一成，跑得快7%，还多7%的几率预判并闪开单体攻击，解锁那一下回5%血。开局只是个普通近战，打到残血时是全场最凶的一个；想赢他要么一口气秒掉，要么别把他打残了又放跑。',
  i18n:{name:'Zheng Zha', src:'Terror Infinity',
    desc:'Gene lock: every 20% of HP he loses unlocks one stage, four in all (the dots beside him), and a stage never locks again. Each stage: 16% more damage, 10% faster attacks, 7% more speed and a further 7% chance to read and dodge single-target attacks, plus a 5% heal at the moment of unlocking. He starts as an ordinary brawler and ends as the fiercest unit on the field; burst him down in one go, or do not leave him wounded and alive.'} });
