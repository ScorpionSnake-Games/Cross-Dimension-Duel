// characters/huaishi.js  槐诗《天启预报》深渊烈日：一轮烈日升起，焚尽场上的一切敌人
registerSkill('abyssSun', {
  rewind:['age'],            // 被春秋蝉回溯时，这些状态一起倒流
  ai:'chase', beamColor:'255,170,80',
  init:(s)=>s.cd*0.5,
  state:()=>({age:0}),
  cd:(f,s)=>({t:Math.max(0,s.rise-f.sk.age), total:s.rise}),
  badges:(s,L,T)=>[L('全场灼烧','Burns the field'), L('越烧越疼','Ramps up')],
  // 烈日升起之后放在 tickAlways：他被封印或石化时太阳照样烧。他一倒下太阳就落
  tickAlways(f, dt, s){
    const k=f.sk; if(!f.alive()) { k.age=0; return; }
    k.age+=dt;
    if(k.age>s.rise){ const dps=Math.min(s.maxDps, s.base+s.ramp*(k.age-s.rise))*f.dmgMult;
      for(const e of f.enemies()) hurt(e, dps*(e.isSummon? 0.5 : 1)*dt); }
  },
  tick(f, dt, s){
    const k=f.sk;
    if(k.beam){ k.beam.t-=dt; if(k.beam.t<=0) k.beam=null; }
    k.t-=dt;
    if(k.t<=0){
      const tg=f.nearestEnemy();
      if(tg && Math.hypot(tg.x-f.x,tg.y-f.y) < tier('range',s.range)+tg.r && okCast(f)){
        if(f.player) f.castQueued=false;
        hitSingle(tg, tier('dmg',s.dmg)*f.dmgMult, f); k.beam={x:tg.x,y:tg.y,t:0.18}; k.t=s.cd;
      } else if(!f.player){ k.t=0.12; }
    }
  },
  drawOver(f, ctx, s){
    const k=f.sk; if(k.age<=s.rise*0.4) return;
    const up=Math.min(1,(k.age-s.rise*0.4)/(s.rise*0.6)), heat=Math.min(1,(k.age-s.rise)/18);
    const sx=f.team==='L'? W*0.22 : f.team==='R'? W*0.78 : W*(0.15+0.07*Number(f.team)), sy=38+(1-up)*30, R=17+heat*9;
    ctx.save();
    if(k.age>s.rise){ ctx.fillStyle=`rgba(255,120,40,${0.03+0.08*Math.max(0,heat)})`; ctx.fillRect(0,0,W,H); }
    ctx.globalAlpha=up;
    for(let i=0;i<12;i++){ const a=i*0.5236+battleT*0.5; ctx.beginPath(); ctx.moveTo(sx+Math.cos(a)*(R+3),sy+Math.sin(a)*(R+3));
      ctx.lineTo(sx+Math.cos(a)*(R+10+heat*8),sy+Math.sin(a)*(R+10+heat*8)); ctx.strokeStyle='rgba(255,150,60,.85)'; ctx.lineWidth=2.5; ctx.stroke(); }
    ctx.beginPath(); ctx.arc(sx,sy,R,0,6.283); ctx.fillStyle='rgba(20,8,4,.95)'; ctx.fill();
    ctx.strokeStyle='rgba(255,170,70,.98)'; ctx.lineWidth=3.5; ctx.stroke();
    ctx.restore();
  }
});
registerHero({ id:'huaishi', pack:2, color:'#ff9f45', emblem:'sun', name:'槐诗', src:'天启预报',
  size:'中', hp:'高', speed:'中', contact:'中',
  skill:{type:'abyssSun', dmg:'中', range:'小', cd:1.2, rise:4, base:3, ramp:0.9, maxDps:26},
  desc:'深渊烈日：开打4秒后，一轮黑色的烈日升起，场上所有敌人不管躲在哪都持续掉血，而且越烧越疼。躲不掉也挡不住，召唤物只吃一半。他本人只是普通近战，但对面必须在被烧干之前解决他。',
  i18n:{name:'Huai Shi', src:'Apocalypse Forecast',
    desc:'Abyssal Sun: four seconds in, a black sun rises and every enemy on the field burns wherever it hides, harder the longer it lasts. It cannot be dodged or blocked; summons take half. He is an ordinary brawler himself, but the other side has to finish him before it burns out.'} });
