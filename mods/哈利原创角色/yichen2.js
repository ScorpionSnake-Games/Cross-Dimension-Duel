// Harry portable: new-yichen
hero({
  name: '新·易辰', src: '终末的绅士', color: '#b9c982', emblem: 'tophat',
  size: '中', speed: '中', hp: 165, contact: '中', ai: 'hitrun', revive: true,
  tags: ['死质四层', '斩首处决', '复活一次'],
  desc: '不死杀人魔：每次命中叠一层死质，4层斩首：目标30%血以下直接抹掉，否则吃1.5倍重击；5秒不续上就散。倒下后40%血复活一次。'
});
let marksE=[];
let marksN=[];
let marksT=[];
let first=1.15;
function findMark(e){ for(let i=0;i<marksE.length;i++){ if(marksE[i]===e && marksN[i]>0) return i; } return -1; }
function tick(dt){
  for(let i=0;i<marksE.length;i++){
    if(marksN[i]>0){ marksT[i]-=dt; if(marksT[i]<=0 || !marksE[i].alive) marksN[i]=0; }
  }
  if(first>0){ first-=dt; return; }
  const e=nearest(); if(!e) return;
  if(dist(me,e)>=85+e.r) return;
  if(!cast(1.15)) return;
  if(!hit(e,17)) return;
  if(!e.alive) return;
  const ang=Math.atan2(e.y-me.y,e.x-me.x);
  fx('slash',e.x,e.y,ang,26,'#cbd5e0');
  let i=findMark(e);
  if(i<0){ i=marksE.length; marksE.push(e); marksN.push(0); marksT.push(5); }
  marksN[i]++;
  marksT[i]=5;
  if(marksN[i]<4) return;
  marksN[i]=0;
  if(e.hp<=e.maxHp*0.3){
    const p=me.power; me.power=8;
    for(let k=0;k<3 && e.alive;k++) area(e.x,e.y,e.r+0.5,99999);
    me.power=p;
    fx('boom',e.x,e.y,55,'#aab8c8');
  } else { hit(e,25.5); fx('slash',e.x,e.y,ang,34,'#cbd5e0'); }
}
function draw(){
  for(const e of enemies()){
    const i=findMark(e); if(i<0) continue;
    for(let k=0;k<4;k++) circle(e.x+(k-1.5)*8,e.y-e.r-22,2.6,k<marksN[i]?'#28282d':'#55555f',k<marksN[i]?0.95:0.22);
  }
}
