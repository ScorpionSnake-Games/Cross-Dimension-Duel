// Harry portable: shapeshifter
hero({
  name: '百变怪', src: 'harry原创', color: '#9b7bff', emblem: 'mirror',
  size: '中', speed: '中', hp: 150, contact: '低', ai: 'chase',
  tags: ['随机变身', '借技能', '每5秒更换'],
  desc: '百变怪：开局立刻随机变成一名官方角色，借来他的技能与外观（copySkill/look）；之后每5秒再变成另一名。血量比例保持。'
});
let forms=[];
let formName='';
let nextT=0;
function getForms(){
  if(forms.length) return;
  forms=heroes().filter(function(n){
    return n!=='区区' && n!=='67男孩' && n!=='Verity' && n!=='迈克尔·迈尔斯' && n!=='西格玛男人' && n!=='新·易辰' && n!=='百变怪' && n!=='分裂小鬼';
  });
}
function morph(){
  getForms(); if(!forms.length) return;
  let idx=Math.floor(rand(0,forms.length));
  let nm=forms[idx];
  for(let t=0;t<4 && nm===formName;t++){
    idx=Math.floor(rand(0,forms.length)); nm=forms[idx];
  }
  formName=nm;
  dropSkill();
  copySkill(nm,{power:1});
  look(nm);
  nextT=time+5;
  fx('ring',me.x,me.y,42,'#9b7bff');
}
function start(){ morph(); }
function tick(dt){ if(time>=nextT) morph(); }
function draw(){
  if(formName) text(me.x,me.y-me.r-24,'变 '+formName,'#d8ccff',11,0.95);
  else ring(me.x,me.y,me.r+3,'#9b7bff',2,0.7);
}
