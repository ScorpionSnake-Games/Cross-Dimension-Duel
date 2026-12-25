// characters/splitimp.js  “分裂小鬼”：开局给己方和对面各添两个随机角色（都是真角色，不是召唤物）
function splitImpOpen(f){
  const pool=activeRoster().filter(c=>c.id!=='splitimp');    // 不选自己，避免无限开局分裂
  if(!pool.length) return;
  for(const side of ['L','R']){
    const cur=fighters.filter(u=>u.team===side && !u.isSummon && u.hp>0);
    if(!cur.length) continue;
    const picks=[];
    for(let i=0;i<2;i++) picks.push(pool[Math.floor(Math.random()*pool.length)]);
    const maxR=Math.max(...cur.map(u=>u.r), ...picks.map(c=>tier('size',c.size)));
    const spots=spawnSpots(cur.length+2, side, maxR);
    for(let i=0;i<2;i++){
      const u=new Fighter(picks[i],side,spots[cur.length+i][0],spots[cur.length+i][1]);
      spawnUnit(u);
    }
  }
}
registerSkill('splitImp', {
  ai:'chase', beamColor:'175,125,255',
  state:()=>({opened:false}),
  badges:(s,L,T)=>[L('开局双方各+2随机角色','Opens +2 random heroes per side'), L('随机角色是真单位','Real extra fighters')],
  tick(f,dt,s){
    if(!f.sk.opened){ f.sk.opened=true; splitImpOpen(f); }
    basicAttack(f,dt,s);
  }
});
registerHero({ id:'splitimp', pack:3, color:'#7755cc', emblem:'halves', name:'分裂小鬼', short:'分裂小鬼', src:'harry原创',
  size:'小', hp:'中', speed:'中', contact:'低',
  skill:{type:'splitImp', dmg:'中', range:'中', cd:1.2},
  desc:'分裂小鬼：开局给双方队伍各添2个随机角色（都是能正常战斗的角色，不是召唤物），于是场上变成3对3。不会随机出自己，避免无限分裂。',
  i18n:{name:'Split Imp', short:'Split Imp', src:'Harry Original',
    desc:'Split Imp: at the start it adds 2 random heroes to each side, ally and enemy alike (real fighters, not summons), making the fight 3v3. It never picks itself, so the extra spawns cannot chain forever.'} });
