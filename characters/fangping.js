// characters/fangping.js  方平《全球高武》气血：血量和攻击一直在涨，匀速，不停
registerSkill('qixue', {
  ai:'chase', beamColor:'255,110,110',
  init:(s)=>s.cd*0.5,
  state:()=>({base:0}),
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('血量攻击持续涨','HP and damage keep rising'), `${L('伤害','Dmg')} ${T(s.dmg)}`],
  tick(f, dt, s){
    const k=f.sk;
    if(!k.base){ k.base=f.maxHp; k.c0=f.contact; }
    if(k.beam){ k.beam.t-=dt; if(k.beam.t<=0) k.beam=null; }
    const add=k.base*s.hpRate*dt; f.maxHp+=add; f.hp+=add;           // 气血：上限涨多少，当前血也跟着涨多少
    f.dmgMult+=s.dmgRate*dt; f.contact=k.c0*f.dmgMult;
    k.t-=dt;
    if(k.t<=0){
      const tg=f.nearestEnemy();
      if(tg && Math.hypot(tg.x-f.x,tg.y-f.y) < tier('range',s.range)+tg.r && okCast(f)){
        if(f.player) f.castQueued=false;
        hitSingle(tg, tier('dmg',s.dmg)*f.dmgMult, f); k.beam={x:tg.x,y:tg.y,t:0.18}; k.t=s.cd;
      } else if(!f.player){ k.t=0.12; }
    }
  },
  draw(f, ctx, s){
    const k=f.sk; if(!k.base) return;
    ctx.font='bold 11px sans-serif'; ctx.textAlign='center'; ctx.fillStyle='rgba(255,130,130,.95)';
    ctx.fillText(L('气血 ','Vitality ')+Math.round(f.maxHp/k.base*100)+'%', f.x, f.y-f.r-18);
  }
});
registerHero({ id:'fangping', pack:2, color:'#ef6f6c', emblem:'blood', name:'方平', src:'全球高武',
  size:'中', hpRaw:185, speed:'中', contact:'中',
  skill:{type:'qixue', dmg:'中', range:'小', cd:1.05, hpRate:0.026, dmgRate:0.024},
  desc:'气血：血量上限每秒涨2.6%，攻击每秒涨2.4%，从头涨到尾，不看运气也没有上限。开局只是个普通近战，打到半分钟血量和伤害都比开局多七成。速战速决能赢他，拖下去不行。',
  i18n:{name:'Fang Ping', src:'Global Martial Arts',
    desc:'Vitality: max HP rises 2.6% and damage 2.4% every second, from start to finish, with no luck involved and no cap. He opens as an ordinary brawler; half a minute in his health and damage are both up by about 70%. Beat him quickly or not at all.'} });
