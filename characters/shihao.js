// characters/shihao.js  石昊《完美世界》他化自在大法：隔一阵化出另一个自己一起撞，时间到了合而为一
// 化身：长得和他一样、撞得一样疼，只有一部分血。没有自己的技能，不计入胜负
registerSkill('otherSelf', { ai:'chase' });
registerSkill('selfDharma', {
  ai:'chase', beamColor:'255,210,110',
  init:(s)=>s.cd*0.5, state:()=>({mine:[], back:[]}),
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('化出他我','Other self')+' '+s.life+'s', L('合一回血','Merge heals')],
  // 化身到时间了还站着：回到他身上，剩下的血按比例还给他。放在 tickAlways：他被定住时化身照样回来
  tickAlways(f, dt, s){
    const k=f.sk; for(const b of k.back) b.t-=dt; if(k.back.length) k.back=k.back.filter(b=>b.t>0);
    if(!k.mine.length) return;
    k.mine=k.mine.filter(u=>{ if(!u.alive()) return false; if(u.summonLife>0.05) return true;
      if(f.alive() && u.team===f.team){ f.hp=Math.min(f.maxHp, f.hp+u.hp*s.back); k.back.push({x:u.x,y:u.y,t:0.4}); } u.hp=0; return false; });
  },
  tick(f, dt, s){
    const k=f.sk; k.t-=dt; if(k.t>0 || !f.enemies().length || !okCast(f)) return;
    if(f.player) f.castQueued=false; k.t=s.cd;
    if(!k.self) k.self={ id:'otherself', name:'他我', src:'', size:f.c.size, hpRaw:1, speed:f.c.speed, speedMul:f.c.speedMul, contactRaw:1, contactCD:f.c.contactCD, color:f.c.color, emblem:f.c.emblem, skill:{type:'otherSelf'}, desc:'', i18n:{name:'Other Self', src:'', desc:''} };
    const a=Math.atan2(f.vy,f.vx)+Math.PI/2*f.strafe, d=f.r*2+6, u=new Fighter(k.self, f.team, Math.max(f.r+2,Math.min(W-f.r-2,f.x+Math.cos(a)*d)), Math.max(f.r+2,Math.min(H-f.r-2,f.y+Math.sin(a)*d)));
    u.maxHp=f.maxHp*s.share; u.hp=u.maxHp; u.contact=u.baseContact=f.baseContact; u.dmgMult=f.dmgMult; u.critChance=f.critChance; u.critMult=f.critMult; u.speed=f.speed; u.ud=f.ud; u.tb=f.tb; u.realm=f.realm; u.vx=f.vx; u.vy=f.vy;
    u.isSummon=true; u.summonLife=s.life; u.owner=f; fighters.push(u); k.mine.push(u);
  },
  draw(f, ctx, s){
    for(const b of f.sk.back){ const u=b.t/0.4; ctx.strokeStyle=`rgba(255,220,130,${u})`; ctx.lineWidth=7*u+1; ctx.beginPath(); ctx.moveTo(b.x,b.y); ctx.lineTo(f.x,f.y); ctx.stroke(); ctx.lineWidth=3; ctx.beginPath(); ctx.arc(f.x,f.y,f.r+26*u,0,6.283); ctx.stroke(); }
  }
});

registerHero({ id:'shihao', color:'#ffc14d', emblem:'twin', name:'石昊', src:'完美世界',
    size:'小', hp:'中', speed:'快', contact:'高', contactCD:0.95,
    skill:{type:'selfDharma', cd:5, life:4, share:0.4, back:0.8},
    desc:'他化自在大法：每5秒化出另一个自己，跟他一样快、撞得一样疼，存在4秒。时间到了化身还站着，就合而为一，把剩下的血还给他。',
    i18n:{name:'Shi Hao', src:'Perfect World',
    desc:'The Great Free Dharma: every 5s he manifests another self, just as fast and hitting just as hard, for 4s. If that self is still standing when time runs out, the two become one again and its remaining health returns to him.'} });
