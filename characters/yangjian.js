// characters/yangjian.js  杨戬《人间如狱》鬼域：把自己和一个敌人拉进鬼域单挑，域外的人插不上手
let _realmSeq=0;
registerSkill('ghostRealm', {
  ai:'chase', beamColor:'255,80,80',
  init:(s)=>s.cd*0.35,
  state:()=>({dom:null, atk:0}),
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('鬼域'+s.dur+'秒','Realm '+s.dur+'s'), L('域内单挑','Duel inside')],
  close(f){ const d=f.sk.dom; if(!d) return; if(f.realm===d.id) f.realm=0; if(d.who.realm===d.id) d.who.realm=0; f.sk.dom=null; },
  // 已经展开的鬼域放在 tickAlways：他被封印或石化时鬼域照样关着。任何一方倒下或到时间就散
  tickAlways(f, dt, s){
    const k=f.sk, d=k.dom; if(!d) return;
    d.t-=dt;
    if(!f.alive() || !d.who.alive() || d.t<=0){ this.close(f); return; }
    for(const u of [f, d.who]){                                 // 域里的两个人都出不去
      const dx=u.x-d.x, dy=u.y-d.y, q=Math.hypot(dx,dy), lim=Math.max(4, s.radius-u.r);
      if(q>lim){ u.x=d.x+dx/q*lim; u.y=d.y+dy/q*lim; }
    }
  },
  tick(f, dt, s){
    const k=f.sk;
    if(k.beam){ k.beam.t-=dt; if(k.beam.t<=0) k.beam=null; }
    k.atk-=dt;
    if(k.atk<=0){
      const tg=f.nearestEnemy();
      if(tg && (k.dom || Math.hypot(tg.x-f.x,tg.y-f.y) < tier('range',s.range)+tg.r)){     // 鬼域里他无处不在：不看距离
        hitSingle(tg, tier('dmg',s.dmg)*(k.dom? s.bonus : 1)*f.dmgMult, f); k.beam={x:tg.x,y:tg.y,t:0.18}; k.atk=s.atkCD;
      } else k.atk=0.12;
    }
    k.t-=dt;
    if(k.t<=0 && !k.dom){
      const tg=f.nearestEnemy();
      if(tg && !tg.realm && Math.hypot(tg.x-f.x,tg.y-f.y) < s.castRange && okCast(f)){
        if(f.player) f.castQueued=false;
        const id=++_realmSeq, cx=Math.max(s.radius,Math.min(W-s.radius,(f.x+tg.x)/2)), cy=Math.max(s.radius,Math.min(H-s.radius,(f.y+tg.y)/2));
        k.dom={id, x:cx, y:cy, t:s.dur, who:tg}; f.realm=id; tg.realm=id; k.t=s.cd;
      } else if(!f.player){ k.t=0.15; }
    }
  },
  draw(f, ctx, s){
    const d=f.sk.dom; if(!d) return;
    ctx.beginPath(); ctx.arc(d.x,d.y,s.radius,0,6.283);
    ctx.fillStyle='rgba(60,0,0,.42)'; ctx.fill();
    ctx.strokeStyle=`rgba(200,30,30,${(d.t<0.6 && Math.floor(d.t*12)%2)? 0.35 : 0.9})`; ctx.lineWidth=3; ctx.stroke();
  }
});
registerHero({ id:'yangjian', pack:2, color:'#c0392b', emblem:'ghosteye', name:'杨戬', src:'人间如狱',
  size:'中', hpRaw:180, speed:'中', contact:'低',
  skill:{type:'ghostRealm', dmg:'高', range:'中', atkCD:1.1, castRange:200, radius:92, dur:4, bonus:1.45, cd:7.5},
  desc:'鬼域：把自己和最近的一个敌人拉进一片暗红的鬼域，持续4秒。域里的两个人出不去，域外的人选不中他们、也撞不到他们。在鬼域里他出手不看距离，伤害多四成五。专门把对面最要紧的人单独拎出来打；大范围的伤害还是会波及进来。',
  i18n:{name:'Yang Jian', src:'Hell on Earth',
    desc:'Ghost realm: drags himself and the nearest enemy into a dark red realm for 4s. Neither can leave, and those outside can neither target nor bump into them. Inside, his strikes ignore distance and deal 45% more. Built to pull the other side\'s key unit out and fight it alone; wide area damage still spills in.'} });
