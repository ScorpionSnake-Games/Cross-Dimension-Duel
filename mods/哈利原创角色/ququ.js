// Harry portable: ququ
hero({
  name: '区区', src: '原创·哈利', color: '#d8e26a', emblem: 'split',
  size: '小', speed: '中', hp: 60, contact: '中', ai: 'chase',
  tags: ['每1.5秒分裂', '最多8个', '分裂不扣血'],
  desc: '区区：每1.5秒每个个体分裂一次，新个体和母体当前血一样多（分裂不扣血），最多同时8个。只会近战，单只伤害不高，靠数量围殴。'
});
let splitT=1.5;
function tick(dt){
  splitT-=dt;
  if(splitT<=0){
    splitT=1.5;
    const pm=me.maxHp;
    const c=split({hp:0.5,max:8});
    if(c){
      grow(pm-me.maxHp,me);
      grow(pm-c.maxHp,c);
      fx('ring',me.x,me.y,40,'#d8e26a');
    }
  }
  const e=nearest();
  if(e && dist(me,e)<45+e.r && cast(1.1)){
    hit(e,17);
    fx('slash',e.x,e.y,angle(me,e),24,'#e4ef71');
  }
}
function draw(){
  const n=clones().length+1;
  text(me.x,me.y+me.r+24,n+'/8','#d8e26a',11,0.8);
}
