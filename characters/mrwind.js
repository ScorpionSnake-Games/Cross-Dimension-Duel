// characters/mrwind.js  风先生 Mr. Wind（原创·哈利）越跑越快，撞进去多深就多疼
registerSkill('gale', {
  ai:'chase', init:(s)=>0, state:()=>({v0:0, idle:0}),
  badges:(s,L,T)=>[L('每秒加速','Speeds up every second'), L('撞多深疼多少','Damage by depth')],
  tick(f, dt, s){
    // 由人操控时：一直绕着跑不撞人就能白攒速度，所以 4 秒没碰到敌人就先不加速，撞上了再接着加。电脑操控的不受影响
    if(f.player){ const e=f.nearestEnemy(); if(e && Math.hypot(e.x-f.x,e.y-f.y) < e.r+f.r+3) f.sk.idle=0; else f.sk.idle+=dt; if(f.sk.idle>s.idleStop) return; }
    f.speed+=s.accel*dt; },
  draw(f, ctx, s){
    const sp=Math.hypot(f.vx,f.vy)||1, n=Math.min(5, Math.floor(f.speed/90));
    ctx.strokeStyle='rgba(190,235,245,.55)'; ctx.lineWidth=2;
    for(let i=1;i<=n;i++){ const o=(i%2? 1 : -1)*(4+i*3); ctx.beginPath(); ctx.moveTo(f.x-f.vx/sp*(f.r+4)+(-f.vy/sp)*o, f.y-f.vy/sp*(f.r+4)+(f.vx/sp)*o);
      ctx.lineTo(f.x-f.vx/sp*(f.r+10+i*6)+(-f.vy/sp)*o, f.y-f.vy/sp*(f.r+10+i*6)+(f.vx/sp)*o); ctx.stroke(); }
  }
});
registerHero({ id:'mrwind', pack:3, color:'#bfe9f2', emblem:'gust', name:'风先生', src:'原创·哈利',
  size:'小', hp:'高', speed:'中', contact:'低', windRam:2.4, contactCD:0.5,
  skill:{type:'gale', accel:32, idleStop:4},
  desc:'疾风：没有技能，撞击也很轻，但他每秒都在变快，没有上限。撞人的时候，身体撞进对方多少像素，就额外造成2.4倍于此的伤害，所以越快一下撞得越深、越疼。前几秒像挠痒，半分钟后是一颗炮弹。由人操控时，4秒没撞到人就暂停加速。',
  i18n:{name:'Mr. Wind', src:'Original by Harry',
    desc:'Gale: no skill and a light ram, but he gets faster every second with no cap. When he rams, every pixel his body sinks into the target deals 2.4 extra points of damage, so the faster he goes the deeper and harder he hits. A tickle at first, a cannonball half a minute in. Under player control he stops accelerating after 4s without touching an enemy.'} });
