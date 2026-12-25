// characters/mofan.js —— 莫凡《全职法师》元素轮转：火 → 雷 → 影
registerSkill('elements', {
  ai:'kite',
  init:(s)=>s.cd,
  state:()=>({n:0}),
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('火·雷·影 轮转','Fire · Thunder · Shadow'), `${L('伤害','Dmg')} ${T(s.dmg)}`],
  tick(f, dt, s){
    const k=f.sk; k.t-=dt;
    if(k.beam){ k.beam.t-=dt; if(k.beam.t<=0) k.beam=null; }
    if(k.t<=0){
      const tg=f.nearestEnemy();
      if(tg && Math.hypot(tg.x-f.x,tg.y-f.y) < tier('range',s.range)+tg.r && okCast(f)){
        if(f.player) f.castQueued=false;
        const el=k.n%3; k.n++;
        if(el===0){ if(hitSingle(tg, tier('dmg',s.dmg)*f.dmgMult, f)){ tg.dotT=Math.max(tg.dotT,s.burnT); tg.dot=Math.max(tg.dot||0,s.burn); } }      // 火：灼烧
        else if(el===1){ if(hitSingle(tg, tier('dmg',s.dmg)*f.dmgMult, f)) tg.stunT=Math.max(tg.stunT,s.stun); }                                   // 雷：短麻痹
        else { hitSingle(tg, tier('dmg',s.dmg)*0.6*f.dmgMult, f); f.dodgeT=Math.max(f.dodgeT,s.shadow); }                                          // 影：遁影
        k.beam={x:tg.x,y:tg.y,t:0.22,el:el}; k.t=s.cd;
      } else if(!f.player){ k.t=0.15; }
    }
  },
  draw(f, ctx, s){
    const COL=['255,120,60','255,235,110','170,120,255'], next=f.sk.n%3;
    ctx.beginPath(); ctx.arc(f.x+f.r+7, f.y-f.r-2, 4.5, 0, 6.283);       // 小圆点 = 下一发是哪一系
    ctx.fillStyle=`rgba(${COL[next]},.95)`; ctx.fill();
  }
});
registerHero({ id:'mofan', pack:2, color:'#ff9f6b', emblem:'tri', name:'莫凡', src:'全职法师',
  size:'中', hp:'中', speed:'中', contact:'低', kiteDist:110,
  skill:{type:'elements', dmg:'高', range:'大', cd:1.3, burn:12, burnT:2.0, stun:0.35, shadow:0.9},
  desc:'元素轮转：每次出手换一系，按火、雷、影的顺序循环。火系让目标灼烧2秒，雷系麻痹一瞬，影系伤害低一些但自己遁入阴影，短时间躲开单体攻击。头顶的小圆点提示下一发是哪一系。',
  i18n:{name:'Mo Fan', src:'Versatile Mage',
    desc:'Element rotation: every cast switches element in the order Fire, Thunder, Shadow. Fire burns the target for 2s, Thunder stuns it for an instant, Shadow hits a bit softer but lets him slip into the shadows and dodge single-target attacks briefly. The dot above him shows which element is next.'} });
