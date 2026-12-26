// Harry portable: michael
hero({
  name: 'Michael Myers', src: 'Halloween', color: '#d9e2ec', emblem: 'mask',
  size: '中', speed: '中', hp: 127.5, contact: '低', ai: 'chase',
  tags: ['印记加伤', '低血蓄力', '复活后叠印记'],
  desc: '真正的Michael Myers：直线追印记最多的猎物。1层印记不加伤害，2层2倍、3层3倍……从第2层起每层+100%。距离85以上瞬移到85。血量100以下蓄力，活着蓄满则满血复活并清空状态；开局和每次复活后的第一次命中各叠1层印记。重刀每10秒一次。'
});
let marksE=[];
let marksN=[];
let reviveN=0;
let reviveT=0;
let credit=1;
let first=10;
let prey=null;
function markOf(e){ for(let i=0;i<marksE.length;i++){ if(marksE[i]===e) return marksN[i]; } return 0; }
function addMark(e){ for(let i=0;i<marksE.length;i++){ if(marksE[i]===e){ marksN[i]++; return; } } marksE.push(e); marksN.push(1); }
function blink(e){
  const base=Math.atan2(me.y-e.y,me.x-e.x);
  for(let i=0;i<16;i++){
    const a=base+(i%2?1:-1)*Math.ceil(i/2)*0.4;
    const x=e.x+Math.cos(a)*85, y=e.y+Math.sin(a)*85;
    if(x>me.r && x<W-me.r && y>me.r && y<H-me.r){ moveTo(x,y); fx('ring',x,y,24,'#ebebf5'); return; }
  }
}
function tick(dt){
  if(reviveT>0){
    reviveT-=dt;
    if(reviveT<=0){
      reviveT=0;
      if(me.hp>0){
        heal(me,me.maxHp-me.hp);
        reviveN++; credit=1;
        cleanse(); me.taken=1; fx('ring',me.x,me.y,36,'#ebebf5');
      }
    }
  }
  let e=null, bestM=-1, bestD=1000000000;
  for(const u of enemies()){
    const n=markOf(u), d=dist(me,u);
    if(n>bestM || (n===bestM && d<bestD)){ bestM=n; bestD=d; e=u; }
  }
  prey=e;
  if(!e) return;
  walk(Math.atan2(e.y-me.y,e.x-me.x));
  if(dist(me,e)>85) blink(e);
  if(first>0){ first-=dt; return; }
  if(dist(me,e)<45+e.r && cast(10)){
    const stacks=markOf(e);
    if(hit(e,29*(1+(stacks>0?stacks-1:0)))){
      fx('slash',e.x,e.y,Math.atan2(e.y-me.y,e.x-me.x),38,'#ebebf5');
      if(credit>0){ addMark(e); credit=0; }
    }
  }
}
function hurt(amount){
  if(me.hp>0 && me.hp<=100 && reviveT<=0) reviveT=0.1+0.2*reviveN;
}
function draw(){
  if(prey && prey.alive) ring(prey.x,prey.y,prey.r+7,'#ff554b',2.5,0.95);
  for(const e of enemies()){
    const n=markOf(e);
    if(n>0){ const lim=n<8?n:8; for(let k=0;k<lim;k++) circle(e.x+(k-(lim-1)/2)*8,e.y-e.r-28,2.8,'#ff8c80',0.95); }
  }
}
