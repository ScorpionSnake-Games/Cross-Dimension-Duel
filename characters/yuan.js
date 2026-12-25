// characters/yuan.js  元《雪鹰领主》列元术：一道攻击列成好几道，打得越久列得越多
registerSkill('lieyuan', {
  ai:'kite', beamColor:'170,200,255', init:(s)=>s.cd*0.5, state:()=>({n:2, grow:0, shots:[]}),
  rewind:['n','grow'],            // 被春秋蝉回溯时，这些状态一起倒流
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('最多'+s.max+'列','Up to '+s.max+' rows'), `${L('伤害','Dmg')} ${T(s.dmg)}`],
  tick(f, dt, s){
    const k=f.sk;
    if(k.n<s.max){ k.grow+=dt; if(k.grow>=s.every){ k.grow=0; k.n++; } }
    for(const b of k.shots){ b.t-=dt; }
    k.shots=k.shots.filter(b=>b.t>0);
    k.t-=dt; if(k.t>0) return;
    const tg=f.nearestEnemy();
    if(tg && Math.hypot(tg.x-f.x,tg.y-f.y) < tier('range',s.range)+tg.r && okCast(f)){
      if(f.player) f.castQueued=false;
      const a=Math.atan2(tg.y-f.y,tg.x-f.x), px=-Math.sin(a), py=Math.cos(a);
      for(let i=0;i<k.n;i++){ const off=(i-(k.n-1)/2)*9;                      // 每一列各算一次命中，可以分别被闪避或格挡
        hitSingle(tg, tier('dmg',s.dmg)*s.each*f.dmgMult, f); k.shots.push({x0:f.x+px*off,y0:f.y+py*off,x1:tg.x+px*off*0.3,y1:tg.y+py*off*0.3,t:0.18}); }
      k.t=s.cd;
    } else if(!f.player) k.t=0.12;
  },
  draw(f, ctx, s){ for(const b of f.sk.shots) FX.beam(ctx, b.x0, b.y0, b.x1, b.y1, '150,190,255', b.t/0.18, 3.2); }
});
registerHero({ id:'yuan', pack:3, color:'#a9c4f5', emblem:'rows', name:'元', src:'雪鹰领主',
  size:'中', hp:'中', speed:'中', contact:'低', kiteDist:150,
  skill:{type:'lieyuan', dmg:'中', range:'大', cd:1.15, each:0.8, max:6, every:2.5},
  desc:'列元术：他的一次出手会列成并排的几道，每道伤害不高，但各算一次命中。开局2道，每2.5秒多列1道，最多6道。挡单次攻击的护体和闪避对他很有效，拖久了挡不过来。',
  i18n:{name:'Yuan', src:'Lord Xue Ying',
    desc:'Array technique: each attack is drawn up into several parallel bolts, weak individually but each a separate hit. He starts with 2 and adds one every 2.5s, up to 6. Blocks and dodges that stop single hits work well early; later there are too many to stop.'} });
