// characters/ququ.js  “区区”：血很少，每 1.5 秒按下一次分裂，分裂不扣血，每个新个体都和母体一样多血。只会近战。
registerSkill('ququSplit', {
  ai:'chase', beamColor:'235,225,150',
  init:(s)=>s.cd,
  state:()=>({splitT:1.5}),
  rewind:['splitT'],                     // 春秋蝉回溯时，分裂倒计时也一起倒流
  badges:(s,L,T)=>[L('每'+s.splitEvery+'秒分裂','Splits every '+s.splitEvery+'s'), L('最多'+s.cap+'个','Up to '+s.cap), L('分裂不扣血','Split keeps HP')],
  tickAlways(f, dt, s){
    if(!f.alive()) return;
    const k=f.sk;
    k.splitT -= dt;
    if(k.splitT > 0) return;
    k.splitT = s.splitEvery;
    if(!f.lineage) f.lineage = f;                        // 每个初始个体各是一条血脉；分身继承同一条
    let n=0;
    for(const u of fighters) if(u.alive() && u.lineage===f.lineage) n++;
    for(const u of pendingSpawns) if(u.lineage===f.lineage) n++;
    if(n >= s.cap) return;
    const u = new Fighter(f.c, f.team, f.x, f.y);
    u.lineage = f.lineage;
    u.hp = f.hp;                                         // 和分裂前的母体一样多血（不砍半）
    u.sk.splitT = s.splitEvery;
    const a = Math.random()*6.283, v = f.curSpeed();
    u.x += Math.cos(a)*(f.r+1); u.y += Math.sin(a)*(f.r+1); confine(u);
    u.vx = Math.cos(a)*v; u.vy = Math.sin(a)*v;
    f.vx = -Math.cos(a)*v; f.vy = -Math.sin(a)*v;
    spawnUnit(u);
  },
  tick(f, dt, s){
    basicAttack(f, dt, s);                               // 贴身近战，不用远程技能
  },
  draw(f, ctx, s){
    const k=f.sk; if(k.splitT===undefined) return;
    const p=Math.max(0, Math.min(1, 1-k.splitT/s.splitEvery));
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r+3, -1.571, -1.571+6.283*p);
    ctx.strokeStyle='rgba(235,225,150,.75)'; ctx.lineWidth=2; ctx.stroke();
  }
});
registerHero({ id:'ququ', pack:3, color:'#d8e26a', emblem:'split', name:'区区', src:'原创·哈利',
  size:'小', hpRaw:60, speed:'中', contact:'中',
  skill:{type:'ququSplit', dmg:'中', range:'小', cd:1.1, splitEvery:1.5, cap:8},
  desc:'区区：血量很低，每1.5秒分裂一次，每个个体都会分出一个和自己当前血量一样多的分身（分裂不扣血），最多同时8个。它只会近战，单只伤害不算高，靠数量围殴。',
  i18n:{name:'Ququ', src:'Original by Harry',
    desc:'Ququ: very low HP, but every 1.5s every copy splits into another copy with the same current HP (splitting costs no HP), up to 8 at once. It only fights in melee; its damage is modest, but the swarm adds up.'} });
