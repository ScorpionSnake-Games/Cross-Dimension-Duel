// js/fx.js  战斗特效：只管画，不碰任何胜负。
// 三条规矩：1. 不改角色、子弹、场地的任何数值；2. 不用 Math.random（联机靠它的顺序对得上两边），这里有自己的随机数；
// 3. 时间跟着 battleT 走，所以暂停、倍速、极速录制里特效的快慢都和战斗一致。
// 按机制（skill.type）取特效，自制角色用哪个模板就有哪个模板的特效。
const FX=(function(){
  const TAU=6.283185, PI=Math.PI, cos=Math.cos, sin=Math.sin, min=Math.min, max=Math.max;
  let last=-1, parts=[], strikes=[], seen=new WeakMap(), exSeen=new WeakMap(), seed=1;
  const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; };
  const hs=(a,b)=>{ const v=sin(a*127.1+b*311.7)*43758.5453; return v-Math.floor(v); };   // 固定的伪随机：同一道特效每一帧形状一致
  const T=()=>battleT+tailT;          // tailT：对局结束后定格那一会儿，特效接着走（engine.js）
  const rgba=(c,a)=>'rgba('+c+','+max(0,min(1,a)).toFixed(3)+')';
  const hexRgb=h=>{ const n=parseInt(String(h||'#c8c8ff').slice(1),16); return ((n>>16)&255)+','+((n>>8)&255)+','+(n&255); };
  const PMAX=260;

  // 亮色主题下白刃会融进背景，换成深一点的钢色和深色描边
  const lit=()=>curTheme==='light', steel=()=>lit()?'196,208,226':'240,247,255', edge=col=>lit()?'52,62,86':col;
  /* ---------- 基本图形 ---------- */
  const line=(c,x0,y0,x1,y1,col,w)=>{ c.strokeStyle=col; c.lineWidth=w; c.beginPath(); c.moveTo(x0,y0); c.lineTo(x1,y1); c.stroke(); };
  const ring=(c,x,y,r,col,w,a0,a1)=>{ if(r<=0) return; c.strokeStyle=col; c.lineWidth=w; c.beginPath(); c.arc(x,y,r,a0===undefined?0:a0,a1===undefined?TAU:a1); c.stroke(); };
  const disc=(c,x,y,r,col)=>{ if(r<=0) return; c.fillStyle=col; c.beginPath(); c.arc(x,y,r,0,TAU); c.fill(); };
  const poly=(c,pts,fill,stroke,w)=>{ c.beginPath(); pts.forEach((p,i)=> i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])); c.closePath(); if(fill){ c.fillStyle=fill; c.fill(); } if(stroke){ c.strokeStyle=stroke; c.lineWidth=w||1.5; c.stroke(); } };
  const at=(c,x,y,a,fn)=>{ c.save(); c.translate(x,y); c.rotate(a); fn(); c.restore(); };
  // 剑：剑尖朝 a 方向，(x,y) 是剑身中点
  function sword(c,x,y,a,len,col,al,blade){ al=al===undefined?1:al; at(c,x,y,a,()=>{ const h=len/2, w=max(1.6,len*0.075);
    poly(c,[[h,0],[h-w*2,-w],[-h*0.55,-w],[-h*0.55,w],[h-w*2,w]],rgba(blade||steel(),al),rgba(edge(col),al),1.2);
    line(c,-h*0.55,-w*2.4,-h*0.55,w*2.4,rgba(col,al),2.2); line(c,-h*0.55,0,-h,0,rgba('120,90,60',al),2.4); }); }
  function spear(c,x,y,a,len,col,al){ al=al===undefined?1:al; at(c,x,y,a,()=>{ const h=len/2; line(c,-h,0,h-8,0,rgba('150,130,110',al),2.4); poly(c,[[h+4,0],[h-8,-4],[h-5,0],[h-8,4]],rgba(steel(),al),rgba(edge(col),al),1.2); line(c,h-10,0,h-13,5,rgba(col,al),2); }); }
  // 月牙刀光
  function crescent(c,x,y,a,r,spread,thick,col,al){ if(r<=0||al<=0) return; at(c,x,y,a,()=>{
    c.beginPath(); c.arc(0,0,r,-spread/2,spread/2); c.arc(-thick,0,max(1,r-thick*0.35),spread/2*0.96,-spread/2*0.96,true); c.closePath(); c.fillStyle=rgba(col,al*0.75); c.fill();
    c.strokeStyle=rgba('255,255,255',al); c.lineWidth=1.8; c.beginPath(); c.arc(0,0,r,-spread/2*0.92,spread/2*0.92); c.stroke(); }); }
  // 闪电折线
  function bolt(c,x0,y0,x1,y1,col,al,sd,w){ const dx=x1-x0, dy=y1-y0, d=Math.hypot(dx,dy)||1, n=max(3,Math.round(d/22)), nx=-dy/d, ny=dx/d, fr=Math.floor(T()*30), P=[];
    for(let i=0;i<=n;i++){ const u=i/n, j=(i===0||i===n)?0:(hs(sd+fr,i)-0.5)*min(26,d*0.2); P.push([x0+dx*u+nx*j,y0+dy*u+ny*j]); }
    const go=(cc,ww)=>{ c.strokeStyle=cc; c.lineWidth=ww; c.lineJoin='round'; c.beginPath(); P.forEach((p,i)=> i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])); c.stroke(); };
    go(rgba(col,al*0.35),w*3); go(rgba(col,al),w*1.4); go(rgba('255,255,255',al),w*0.55);
    for(let i=1;i<n;i+=2){ const p=P[i], g=hs(sd+fr,i+50)*TAU; line(c,p[0],p[1],p[0]+cos(g)*11,p[1]+sin(g)*11,rgba(col,al*0.8),1.3); } }
  // 光束：外晕、主体、白芯三层
  function beam(c,x0,y0,x1,y1,col,al,w){ c.lineCap='round'; line(c,x0,y0,x1,y1,rgba(col,al*0.22),w*3); line(c,x0,y0,x1,y1,rgba(col,al*0.8),w*1.25); line(c,x0,y0,x1,y1,rgba('255,255,255',al*0.95),max(1,w*0.42)); c.lineCap='butt'; }
  // 铁链：一环横一环竖
  function chain(c,x0,y0,x1,y1,col,al,sag){ const dx=x1-x0, dy=y1-y0, d=Math.hypot(dx,dy)||1, n=max(2,Math.round(d/9)), a=Math.atan2(dy,dx);
    for(let i=0;i<n;i++){ const u=(i+0.5)/n, s=(sag||0)*sin(u*PI); at(c,x0+dx*u-dy/d*s,y0+dy*u+dx/d*s,a,()=>{ c.strokeStyle=rgba(col,al); c.lineWidth=2; c.beginPath(); if(i%2) { c.moveTo(-5,0); c.lineTo(5,0); } else c.ellipse(0,0,5.5,3.2,0,0,TAU); c.stroke(); }); } }
  // 火苗：底在 (x,y)，朝 a 方向窜
  function flame(c,x,y,a,h,w,col,al){ at(c,x,y,a,()=>{ const f=(cc,k)=>{ c.fillStyle=cc; c.beginPath(); c.moveTo(0,-w*k); c.quadraticCurveTo(h*0.45*k,-w*k,h*k,0); c.quadraticCurveTo(h*0.45*k,w*k,0,w*k); c.closePath(); c.fill(); }; f(rgba(col,al*0.7),1); f(rgba('255,245,205',al*0.7),0.5); }); }
  function star(c,x,y,r,col,al,rot,n){ n=n||4; const P=[]; for(let i=0;i<n*2;i++){ const a=(rot||0)+i*PI/n, q=i%2?r*0.32:r; P.push([x+cos(a)*q,y+sin(a)*q]); } poly(c,P,rgba(col,al)); }
  // 法阵
  function rune(c,x,y,r,col,al,rot,k){ ring(c,x,y,r,rgba(col,al),2); ring(c,x,y,r*0.72,rgba(col,al*0.7),1.2); k=k||6; const P=[]; for(let i=0;i<k;i++){ const a=rot+i*TAU/k; P.push([x+cos(a)*r*0.72,y+sin(a)*r*0.72]); }
    c.strokeStyle=rgba(col,al*0.85); c.lineWidth=1.3; c.beginPath(); const st=k>4?2:1; for(let i=0;i<k;i++){ c.moveTo(P[i][0],P[i][1]); c.lineTo(P[(i+st)%k][0],P[(i+st)%k][1]); } c.stroke();
    for(let i=0;i<k*2;i++){ const a=-rot*0.7+i*PI/k; line(c,x+cos(a)*r*0.88,y+sin(a)*r*0.88,x+cos(a)*r,y+sin(a)*r,rgba(col,al*0.8),1.3); } }
  function tentacle(c,x0,y0,x1,y1,col,al,sd,w){ const dx=x1-x0, dy=y1-y0, d=Math.hypot(dx,dy)||1, n=14; c.lineCap='round';
    let px=x0, py=y0; for(let i=1;i<=n;i++){ const u=i/n, j=sin(u*7+T()*14+sd)*min(12,d*0.12)*sin(u*PI); const x=x0+dx*u-dy/d*j, y=y0+dy*u+dx/d*j; line(c,px,py,x,y,rgba(col,al),max(1.2,w*(1-u*0.75))); px=x; py=y; } c.lineCap='butt'; }
  function snow(c,x,y,r,col,al,rot){ c.strokeStyle=rgba(col,al); c.lineWidth=1.3; c.beginPath(); for(let i=0;i<3;i++){ const a=rot+i*PI/3; c.moveTo(x-cos(a)*r,y-sin(a)*r); c.lineTo(x+cos(a)*r,y+sin(a)*r); } c.stroke(); }
  function slip(c,x,y,a,w,h,al,col){ at(c,x,y,a,()=>{ c.fillStyle=rgba('250,240,205',al); c.fillRect(-w/2,-h/2,w,h); c.strokeStyle=rgba(col||'200,60,40',al); c.lineWidth=1; c.beginPath(); c.moveTo(0,-h*0.34); c.lineTo(0,h*0.34); c.moveTo(-w*0.25,-h*0.12); c.lineTo(w*0.25,-h*0.12); c.moveTo(-w*0.25,h*0.14); c.lineTo(w*0.25,h*0.14); c.stroke(); }); }
  /* 地火水风（林雷）。orb：一小团元素；element：一道从 1 打到 2 的元素冲击，前三分之一时间冲过去，之后在落点散开 */
  const ELC=['196,142,84','255,104,46','70,160,255','150,240,205'];
  function orb(c,k,x,y,r,al){ const col=ELC[k], t=T();
    if(k===0){ at(c,x,y,t*1.5,()=>poly(c,[[r,0],[r*0.35,r*0.85],[-r*0.7,r*0.6],[-r,-r*0.2],[-r*0.2,-r*0.95],[r*0.7,-r*0.6]],rgba(col,al),rgba('92,62,34',al),1.2)); }
    else if(k===1){ flame(c,x,y+r*0.7,-PI/2+sin(t*9)*0.2,r*2.5,r*0.85,col,al); }
    else if(k===2){ disc(c,x,y,r*0.95,rgba(col,al*0.85)); disc(c,x-r*0.3,y-r*0.3,r*0.32,rgba('255,255,255',al*0.9)); ring(c,x,y,r*(1.15+0.15*sin(t*8)),rgba(col,al*0.5),1.2); }
    else for(let i=0;i<3;i++) ring(c,x,y,r*(0.45+i*0.33),rgba(col,al*(1-i*0.22)),1.7,t*9+i*1.9,t*9+i*1.9+3.6); }
  function element(c,b){ const p=1-b.t/b.d, q=min(1,p*3), al=p<0.4?1:1-(p-0.4)/0.6, k=b.el, col=ELC[k], dx=b.x2-b.x1, dy=b.y2-b.y1, d=Math.hypot(dx,dy)||1, a=Math.atan2(dy,dx), nx=-dy/d, ny=dx/d, sd=(b.x2+b.y2)|0, hx=b.x1+dx*q, hy=b.y1+dy*q, n=max(3,Math.round(d/15));
    if(k===0){                                             // 地：一排石刺顺着地面顶过去
      for(let i=0;i<=n;i++){ const u=i/n; if(u>q) break; const s=(i%2?1:-1), h=15+hs(sd,i)*14, w=5.5+hs(sd,i+9)*3, x=b.x1+dx*u+nx*s*4, y=b.y1+dy*u+ny*s*4, g=a+s*(0.9+hs(sd,i+20)*0.5); at(c,x,y,g,()=>poly(c,[[h,0],[-2,-w],[-2,w]],rgba(col,al),rgba('92,62,34',al),1.2)); } }
    else if(k===1){                                        // 火：一条火龙卷过去
      c.lineCap='round'; line(c,b.x1,b.y1,hx,hy,rgba(col,al*0.28),13); line(c,b.x1,b.y1,hx,hy,rgba('255,190,90',al*0.75),4.5); c.lineCap='butt';
      for(let i=0;i<=n;i++){ const u=i/n; if(u>q) break; const s=(i%2?1:-1); flame(c,b.x1+dx*u,b.y1+dy*u,a+s*(0.7+0.3*sin(T()*20+i)),15+hs(sd,i)*10,4.5,col,al); } }
    else if(k===2){                                        // 水：两股水流绞在一起
      for(const s of [1,-1]){ c.strokeStyle=rgba(s>0?col:'165,220,255',al); c.lineWidth=s>0?5:2.6; c.lineCap='round'; c.beginPath(); for(let i=0;i<=n*2;i++){ const u=i/(n*2)*q, w=sin(u*d*0.075-T()*18)*8*s*sin(min(1,u*1.0)*PI*0.94+0.1); const x=b.x1+dx*u+nx*w, y=b.y1+dy*u+ny*w; i?c.lineTo(x,y):c.moveTo(x,y); } c.stroke(); c.lineCap='butt'; } }
    else for(let i=0;i<3;i++){                             // 风：三道风刃一前一后切过去
      const u=max(0,min(1,q-i*0.13)); crescent(c,b.x1+dx*u,b.y1+dy*u,a,17-i*2.5,2.1,8,col,al*(1-i*0.24)); line(c,b.x1+nx*(i-1)*6,b.y1+ny*(i-1)*6,hx+nx*(i-1)*6,hy+ny*(i-1)*6,rgba(col,al*0.4),1.2); }
    if(q>=1){ const u=(p-0.333)/0.667, r=30+24*u;            // 落点散开（从球边开始，不被球挡住）
      ring(c,b.x2,b.y2,r,rgba(col,(1-u)*0.9),4*(1-u)+0.6); for(let i=0;i<5;i++){ const g=hs(sd,i+40)*TAU; orb(c,k,b.x2+cos(g)*r,b.y2+sin(g)*r,7*(1-u)+1,1-u); }
      if(b.all){ ring(c,b.x2,b.y2,34+46*u,rgba('176,120,255',1-u),6*(1-u)+1); for(let i=0;i<4;i++){ const g=i*PI/2+u*2; orb(c,i,b.x2+cos(g)*(34+40*u),b.y2+sin(g)*(34+40*u),11*(1-u)+1,1-u); } } } }      // 四系齐了：鸿蒙紫气
  function lotus(c,x,y,r,rot,al){ for(let k=0;k<2;k++) for(let i=0;i<8;i++) flame(c,x,y,rot*(k?-1:1)+i*TAU/8+k*0.39,r*(k?0.75:1.15),r*0.26,k?'255,205,90':'255,90,45',al); disc(c,x,y,r*0.28,rgba('255,250,215',al)); }

  /* ---------- 粒子 ---------- */
  function puff(x,y,vx,vy,life,size,col,kind){ if(parts.length>=PMAX) parts.shift(); parts.push({x,y,vx,vy,t:0,life,size,col,kind:kind||0}); }
  function burst(x,y,n,sp,col,size,life,kind){ for(let i=0;i<n;i++){ const a=rnd()*TAU, v=sp*(0.35+rnd()*0.65); puff(x,y,cos(a)*v,sin(a)*v,(life||0.4)*(0.6+rnd()*0.5),size||2.4,col,kind); } }
  function drawPart(c,p){ const u=p.t/p.life, al=1-u;
    if(p.kind===1){ const m=Math.hypot(p.vx,p.vy)||1; line(c,p.x,p.y,p.x-p.vx/m*p.size*3*al,p.y-p.vy/m*p.size*3*al,rgba(p.col,al),max(1,p.size*0.6)); }     // 火星：带拖尾
    else if(p.kind===2) disc(c,p.x,p.y,p.size*(1+u*1.6),rgba(p.col,al*0.28));                                                               // 烟
    else if(p.kind===3){ c.fillStyle=rgba(p.col,al); c.fillRect(p.x-p.size*0.3,p.y-p.size,p.size*0.6,p.size*2); c.fillRect(p.x-p.size,p.y-p.size*0.3,p.size*2,p.size*0.6); }   // 加号
    else if(p.kind===4) at(c,p.x,p.y,p.t*9+p.life*30,()=>{ c.fillStyle=rgba(p.col,al); c.fillRect(-p.size,-p.size*0.6,p.size*2,p.size*1.2); });    // 碎片
    else if(p.kind===5) ring(c,p.x,p.y,p.size*(0.6+u*0.7),rgba(p.col,al),1.3);                                                                // 泡
    else disc(c,p.x,p.y,p.size*(1-u*0.6),rgba(p.col,al)); }

  /* ---------- 出手特效：k 是样式，p 从 0 走到 1 ---------- */
  const DUR={ muzzle:0.12, nuke:0.55, rift:0.42, rune:0.42, drain:0.4, chain:0.3, sky:0.45, dash:0.35, bigslash:0.38, deathMark:0.36, ququSplit:0.34, sixtySeven:0.5, verityGift:0.4, trueMichael:0.36, sigmaMan:0.36, shapeshift:0.42, splitImp:0.4 };
  const ease=p=>1-(1-p)*(1-p);
  const STRIKE={
    muzzle(c,s,p,al){ for(let i=-1;i<=1;i++) flame(c,s.x0,s.y0,s.a+i*0.55,(i?9:16)*(1-p),3.5*(1-p),'255,190,90',al); },
    slash(c,s,p,al){ const q=ease(p); crescent(c,s.x1-cos(s.a)*20,s.y1-sin(s.a)*20,s.a+(s.flip?-1:1)*(0.55-q*1.1),30+q*6,2.1,13*(1-p*0.6),s.col,al); line(c,s.x1-cos(s.a+1.2)*26*q,s.y1-sin(s.a+1.2)*26*q,s.x1+cos(s.a+1.2)*26*q,s.y1+sin(s.a+1.2)*26*q,rgba('255,255,255',al*0.8),1.6); },
    bigslash(c,s,p,al){ const q=ease(p), m=0.25+q*0.75, x=s.x0+(s.x1-s.x0)*m, y=s.y0+(s.y1-s.y0)*m; beam(c,s.x0,s.y0,x,y,s.col,al*0.45,7); crescent(c,x-cos(s.a)*34,y-sin(s.a)*34,s.a,48,2.3,24*(1-p*0.4),s.col,al); crescent(c,x-cos(s.a)*50,y-sin(s.a)*50,s.a,42,1.8,14,s.col,al*0.5); },
    knife(c,s,p,al){ const q=ease(min(1,p*1.8)); for(const g of [0.75,-0.75]){ const L=24*q; line(c,s.x1-cos(s.a+g)*L,s.y1-sin(s.a+g)*L,s.x1+cos(s.a+g)*L,s.y1+sin(s.a+g)*L,rgba(s.col,al*0.45),6); line(c,s.x1-cos(s.a+g)*L,s.y1-sin(s.a+g)*L,s.x1+cos(s.a+g)*L,s.y1+sin(s.a+g)*L,rgba('255,255,255',al),2); } },
    deathline(c,s,p,al){ const q=ease(min(1,p*2)), a=s.a+0.9; line(c,s.x0,s.y0,s.x1,s.y1,rgba(s.col,al*0.35),1.5); for(let i=0;i<3;i++){ const g=a+(i-1)*0.5, L=(34-i*5)*q; line(c,s.x1-cos(g)*L,s.y1-sin(g)*L,s.x1+cos(g)*L,s.y1+sin(g)*L,rgba(s.col,al),2.6-i*0.6); } },
    claw(c,s,p,al){ const q=ease(min(1,p*1.6)); for(let i=-1;i<=1;i++){ const nx=-sin(s.a)*i*9, ny=cos(s.a)*i*9, x=s.x1+nx, y=s.y1+ny, L=25-Math.abs(i)*5, ex=x-cos(s.a+0.6)*L+cos(s.a+0.6)*L*2*q, ey=y-sin(s.a+0.6)*L+sin(s.a+0.6)*L*2*q;
      c.lineCap='round'; line(c,x-cos(s.a+0.6)*L,y-sin(s.a+0.6)*L,ex,ey,rgba(s.col,al*0.8),6*(1-p)+1); line(c,x-cos(s.a+0.6)*L,y-sin(s.a+0.6)*L,ex,ey,rgba('255,255,255',al*0.8),1.6); c.lineCap='butt'; } },
    punch(c,s,p,al){ const q=ease(p); for(let i=0;i<4;i++){ const u=0.35+i*0.17; disc(c,s.x0+(s.x1-s.x0)*u,s.y0+(s.y1-s.y0)*u,3+i*2,rgba(s.col,al*0.28)); } ring(c,s.x1,s.y1,8+q*24,rgba(s.col,al),5*(1-p)+1); star(c,s.x1,s.y1,24*(1-p*0.4),s.col,al*0.9,s.sd,6); star(c,s.x1,s.y1,12*(1-p),'255,255,255',al,s.sd,6); },
    spear(c,s,p,al){ const q=ease(min(1,p*2)), nx=-sin(s.a), ny=cos(s.a), ex=s.x0+(s.x1-s.x0)*q+cos(s.a)*16*q, ey=s.y0+(s.y1-s.y0)*q+sin(s.a)*16*q; poly(c,[[s.x0+nx*3,s.y0+ny*3],[ex,ey],[s.x0-nx*3,s.y0-ny*3]],rgba(s.col,al*0.45)); spear(c,ex-cos(s.a)*26,ey-sin(s.a)*26,s.a,54,s.col,al); if(q>0.8) at(c,s.x1,s.y1,s.a,()=>{ c.strokeStyle=rgba(s.col,al); c.lineWidth=2.5; c.beginPath(); c.ellipse(0,0,6+p*10,14+p*18,0,0,TAU); c.stroke(); }); },
    beam(c,s,p,al){ beam(c,s.x0,s.y0,s.x1,s.y1,s.col,al,6*(1-p*0.6)); star(c,s.x1,s.y1,20*(1-p*0.5),s.col,al*0.8,p*2,4); disc(c,s.x0,s.y0,6*(1-p),rgba('255,255,255',al)); },
    nuke(c,s,p,al){ beam(c,s.x0,s.y0,s.x1,s.y1,s.col,al,18*(1-p*0.7)); const q=ease(p); ring(c,s.x1,s.y1,q*80,rgba(s.col,al),8*(1-p)+1); ring(c,s.x1,s.y1,q*48,rgba('255,255,255',al*0.8),4*(1-p)+1); star(c,s.x1,s.y1,70*(1-p),s.col,al*0.8,0.4+p,8); star(c,s.x0,s.y0,26*(1-p),'255,255,255',al,p*3,4); },
    bolt(c,s,p,al){ bolt(c,s.x0,s.y0,s.x1,s.y1,s.col,al,s.sd,3.2); star(c,s.x1,s.y1,18*(1-p*0.5),s.col,al*0.7,s.sd,5); },
    flame(c,s,p,al){ const d=Math.hypot(s.x1-s.x0,s.y1-s.y0), n=max(4,Math.round(d/15)), h=min(1,p*2.4); for(let i=0;i<n;i++){ const u=(i+0.5)/n; if(u>h) break; const j=(hs(s.sd,i)-0.5)*14; flame(c,s.x0+(s.x1-s.x0)*u-sin(s.a)*j,s.y0+(s.y1-s.y0)*u+cos(s.a)*j,s.a+(hs(s.sd,i+9)-0.5),15+u*10,4+u*3,s.col,al); }
      if(h>=1) for(let i=0;i<7;i++) flame(c,s.x1,s.y1,i*0.9+s.sd,12+p*16,5,s.col,al); },
    ice(c,s,p,al){ const q=ease(min(1,p*2)); for(let i=0;i<5;i++){ const u=q*(0.5+i*0.125), j=(hs(s.sd,i)-0.5)*16; star(c,s.x0+(s.x1-s.x0)*u-sin(s.a)*j,s.y0+(s.y1-s.y0)*u+cos(s.a)*j,8,s.col,al,s.a,2); } if(q>=1) for(let i=0;i<7;i++){ const g=i*0.9+s.sd, L=13+hs(s.sd,i)*14; poly(c,[[s.x1+cos(g+0.35)*5,s.y1+sin(g+0.35)*5],[s.x1+cos(g)*L,s.y1+sin(g)*L],[s.x1+cos(g-0.35)*5,s.y1+sin(g-0.35)*5]],rgba(s.col,al*0.85),rgba('255,255,255',al*0.8),1); } },
    chain(c,s,p,al){ const q=ease(min(1,p*2.5)); chain(c,s.x0,s.y0,s.x0+(s.x1-s.x0)*q,s.y0+(s.y1-s.y0)*q,s.col,al,16*(1-q)+6*sin(p*20)*(1-p)); if(q>=1) star(c,s.x1,s.y1,18*(1-p*0.5),'255,255,255',al*0.8,s.sd,5); },
    rune(c,s,p,al){ const q=ease(min(1,p*2.2)); line(c,s.x0,s.y0,s.x1,s.y1,rgba(s.col,al*0.35),2); rune(c,s.x1,s.y1,44-q*18,s.col,al,p*3,6); if(q>=1) ring(c,s.x1,s.y1,26+p*22,rgba(s.col,al*0.7),2); },
    drain(c,s,p,al){ const nx=-sin(s.a), ny=cos(s.a); for(let k=-1;k<=1;k++){ c.strokeStyle=rgba(s.col,al*(k?0.5:0.85)); c.lineWidth=k?2:3.4; c.beginPath(); for(let i=0;i<=12;i++){ const u=i/12, j=sin(u*PI)*(k*14)+sin(u*9+p*12+k)*3, x=s.x1+(s.x0-s.x1)*u+nx*j, y=s.y1+(s.y0-s.y1)*u+ny*j; i?c.lineTo(x,y):c.moveTo(x,y); } c.stroke(); }
      for(let i=0;i<5;i++){ const u=min(1,p*1.5+i*0.09); disc(c,s.x1+(s.x0-s.x1)*u,s.y1+(s.y0-s.y1)*u,4.5*(1-u*0.5),rgba(s.col,al)); } },
    ghost(c,s,p,al){ for(let i=0;i<5;i++){ const u=min(1,p*2.2+i*0.06), j=sin(u*PI)*(i-2)*13, x=s.x0+(s.x1-s.x0)*u-sin(s.a)*j, y=s.y0+(s.y1-s.y0)*u+cos(s.a)*j; flame(c,x,y,s.a+PI,18,4.5,s.col,al); disc(c,x,y,4,rgba('255,255,255',al*0.7)); } },
    star(c,s,p,al){ for(let i=0;i<4;i++){ const u=min(1,p*2.2)-i*0.09; if(u<0) continue; star(c,s.x0+(s.x1-s.x0)*u,s.y0+(s.y1-s.y0)*u,10-i*2,s.col,al*(1-i*0.2),p*6+i,5); } if(p>0.4) for(let i=0;i<5;i++){ const g=i*1.257+s.sd, d=(p-0.4)*46; star(c,s.x1+cos(g)*d,s.y1+sin(g)*d,6*(1-p)+2,s.col,al,p*5,5); } },
    paper(c,s,p,al){ for(let i=0;i<4;i++){ const u=min(1,p*2+i*0.08), j=sin(u*PI)*(i-1.5)*12; slip(c,s.x0+(s.x1-s.x0)*u-sin(s.a)*j,s.y0+(s.y1-s.y0)*u+cos(s.a)*j,s.a+PI/2+p*2*(i-1.5),8,17,al,s.col); } if(p>0.45) ring(c,s.x1,s.y1,p*30,rgba(s.col,al),3); },
    dart(c,s,p,al){ const u=min(1,p*2.4); for(let i=-1;i<=1;i++){ const x=s.x0+(s.x1-s.x0)*u-sin(s.a)*i*7, y=s.y0+(s.y1-s.y0)*u+cos(s.a)*i*7; line(c,x-cos(s.a)*20,y-sin(s.a)*20,x,y,rgba(s.col,al*0.5),2); star(c,x,y,7,'235,245,235',al,p*14,4); } },
    stick(c,s,p,al){ const q=ease(p), g=s.a-1.1+2.2*q, L=min(70,Math.hypot(s.x1-s.x0,s.y1-s.y0)); crescent(c,s.x0,s.y0,s.a-1.1+1.1*q,L,2.2*q,16,s.col,al*0.7); line(c,s.x0,s.y0,s.x0+cos(g)*L,s.y0+sin(g)*L,rgba('50,35,40',al),5); disc(c,s.x0+cos(g)*L,s.y0+sin(g)*L,5,rgba(s.col,al)); },
    rift(c,s,p,al){ const q=sin(min(1,p*1.4)*PI/2)*(p>0.7?(1-p)/0.3:1); for(const [x,y] of [[s.x0+cos(s.a)*24,s.y0+sin(s.a)*24],[s.x1,s.y1]]) at(c,x,y,s.a,()=>{ c.fillStyle=rgba('10,14,30',al*0.9); c.strokeStyle=rgba(s.col,al); c.lineWidth=2.5; c.beginPath(); c.ellipse(0,0,7*q,25*q,0,0,TAU); c.fill(); c.stroke(); }); for(let i=0;i<12;i++){ const g=i*TAU/12; line(c,s.x1+cos(g)*26,s.y1+sin(g)*26,s.x1+cos(g)*(i%3?30:35),s.y1+sin(g)*(i%3?30:35),rgba(s.col,al),2); } const g=-PI/2+p*5; line(c,s.x1,s.y1,s.x1+cos(g)*22,s.y1+sin(g)*22,rgba('255,255,255',al),2); },
    ripple(c,s,p,al){ for(let i=0;i<3;i++){ const u=min(1,p*1.8-i*0.16); if(u<=0) continue; at(c,s.x0+(s.x1-s.x0)*u,s.y0+(s.y1-s.y0)*u,s.a,()=>{ c.strokeStyle=rgba(s.col,al*(1-i*0.25)); c.lineWidth=3-i*0.6; c.beginPath(); c.arc(-14,0,20+i*3,-0.85,0.85); c.stroke(); }); } if(p>0.5) ring(c,s.x1,s.y1,p*34,rgba(s.col,al),2.5); },
    tentacle(c,s,p,al){ const q=p<0.35?ease(p/0.35):1-(p-0.35)/0.65*0.8; for(let i=-1;i<=1;i++) tentacle(c,s.x0,s.y0,s.x0+(s.x1-s.x0)*q-sin(s.a)*i*9,s.y0+(s.y1-s.y0)*q+cos(s.a)*i*9,s.col,al,i*2+s.sd,7-Math.abs(i)*2); if(p<0.5) star(c,s.x1,s.y1,20*(1-p),'255,255,255',al*0.7,s.sd,5); },
    dash(c,s,p,al){ for(let i=0;i<5;i++){ const u=i/5; disc(c,s.x0+(s.x1-s.x0)*u,s.y0+(s.y1-s.y0)*u,17*(0.6+u*0.4),rgba(s.col,al*(0.12+u*0.25))); } ring(c,s.x0,s.y0,20+p*18,rgba(s.col,al*0.8),2.5); crescent(c,s.x1,s.y1,s.a,34,2,14,s.col,al); },
    tracer(c,s,p,al){ line(c,s.x0,s.y0,s.x1,s.y1,rgba('255,190,120',al*0.35),7*(1-p)); line(c,s.x0,s.y0,s.x1,s.y1,rgba('255,250,230',al),2.4); const mx=s.x0+cos(s.a)*34, my=s.y0+sin(s.a)*34; for(let i=-1;i<=1;i++) flame(c,mx,my,s.a+i*0.5,22*(1-p),6*(1-p),'255,170,70',al); star(c,s.x1,s.y1,24*(1-p*0.5),'255,210,140',al,s.sd,7); },
    cannon(c,s,p,al){ const nx=-sin(s.a)*13, ny=cos(s.a)*13; for(const k of [-1,1]){ beam(c,s.x0+nx*k+cos(s.a)*22,s.y0+ny*k+sin(s.a)*22,s.x1,s.y1,s.col,al,4.5*(1-p*0.5)); flame(c,s.x0+nx*k+cos(s.a)*22,s.y0+ny*k+sin(s.a)*22,s.a,20*(1-p),6*(1-p),'255,190,90',al); } ring(c,s.x1,s.y1,8+ease(p)*20,rgba(s.col,al),4*(1-p)+1); star(c,s.x1,s.y1,20*(1-p),'255,235,190',al,s.sd,6); },
    // 一剑贯穿全场：先是一道极亮的剑光，然后剑痕两侧裂开
    sky(c,s,p,al){ const w=s.w||30, q=ease(min(1,p*2.6)), ex=s.x0+(s.x1-s.x0)*q, ey=s.y0+(s.y1-s.y0)*q, nx=-sin(s.a), ny=cos(s.a), h=w*(1-p*0.75);
      poly(c,[[s.x0,s.y0],[s.x0+cos(s.a)*60+nx*h,s.y0+sin(s.a)*60+ny*h],[ex+nx*h,ey+ny*h],[ex-nx*h,ey-ny*h],[s.x0+cos(s.a)*60-nx*h,s.y0+sin(s.a)*60-ny*h]],rgba(s.col,al*0.4));
      line(c,s.x0,s.y0,ex,ey,rgba('255,245,205',al*0.9),h*0.55); line(c,s.x0,s.y0,ex,ey,rgba('255,255,255',al),max(2,h*0.2));
      for(let i=1;i<9;i++){ const d=i*85+p*60, x=s.x0+cos(s.a)*d, y=s.y0+sin(s.a)*d; for(const k of [-1,1]) line(c,x+nx*h*k,y+ny*h*k,x+nx*(h+22*(1-p))*k-cos(s.a)*20,y+ny*(h+22*(1-p))*k-sin(s.a)*20,rgba(s.col,al*0.75),2); }
      crescent(c,s.x0,s.y0,s.a-1.4+2.2*ease(min(1,p*2)),56,2.4,24,s.col,al); },
    // 新·易辰：四道墨线 + 死印斩（不是原来 execute 的 deathline）
    deathMark(c,s,p,al){ const q=ease(p), a=s.a, nx=-sin(a), ny=cos(a), u=ease(min(1,p*2));
      for(let i=0;i<4;i++){ const o=(i-1.5)*10*(1-q*0.45); line(c,s.x0+nx*o,s.y0+ny*o,s.x0+nx*o+cos(a)*46*ease(min(1,p*2.6)),s.y0+ny*o+sin(a)*46*ease(min(1,p*2.6)),rgba('26,31,42',al*0.65),1.5); }
      disc(c,s.x1,s.y1,7+u*13,rgba('20,24,32',al*0.24)); ring(c,s.x1,s.y1,8+u*20,rgba(s.col,al),2);
      for(let i=0;i<4;i++){ const g=i*PI/2+a; line(c,s.x1+cos(g)*9,s.y1+sin(g)*9,s.x1+cos(g)*(19+u*8),s.y1+sin(g)*(19+u*8),rgba('20,24,32',al),2.4); } },
    // 区区：一串一分为二的分裂泡，不是通用拳击
    ququSplit(c,s,p,al){ const q=ease(p), a=s.a;
      for(let i=0;i<4;i++){ const g=a+(i-1.5)*0.5, d=8+q*30; disc(c,s.x0+(s.x1-s.x0)*q*0.72+cos(g)*d*0.25,s.y0+(s.y1-s.y0)*q*0.72+sin(g)*d*0.25,3+i*1.8,rgba(s.col,al*(1-p*0.25))); }
      for(const k of [-1,1]){ at(c,s.x1+cos(a+k*1.15)*16*q,s.y1+sin(a+k*1.15)*16*q,a+k*1.15,()=>{ ring(c,0,0,13*(1-p*0.45),rgba(s.col,al),2.4); disc(c,0,0,4*(1-p),rgba('255,250,190',al)); }); }
      ring(c,s.x1,s.y1,22*q,rgba(s.col,al*0.7),2); },
    // 67男孩：七颗金色算子 + 沿光束飞过的 67，不是陈平安的剑光
    sixtySeven(c,s,p,al){ const q=ease(min(1,p*2.3)), a=s.a, nx=-sin(a), ny=cos(a), w=s.w||18, ex=s.x0+(s.x1-s.x0)*q, ey=s.y0+(s.y1-s.y0)*q;
      line(c,s.x0+nx*w,s.y0+ny*w,ex+nx*w,ey+ny*w,rgba('255,200,50',al*0.32),2); line(c,s.x0-nx*w,s.y0-ny*w,ex-nx*w,ey-ny*w,rgba('255,200,50',al*0.32),2);
      line(c,s.x0,s.y0,ex,ey,rgba('255,244,190',al*0.65),Math.max(2,w*0.25));
      for(let i=0;i<7;i++){ const u=q*(i+0.67)/7.4, x=s.x0+(s.x1-s.x0)*u, y=s.y0+(s.y1-s.y0)*u;
        at(c,x,y,a,()=>{ const r=(4.8+1.5*sin(T()*9+i))*(i===6?1.25:1); poly(c,[[0,-r],[r*1.3,0],[0,r],[-r*1.3,0]],rgba('255,205,55',al*0.9),rgba('255,255,255',al),1.1); disc(c,0,0,r*0.3,rgba('255,250,215',al)); }); }
      c.save(); c.textAlign='center'; c.textBaseline='middle'; c.font='bold '+(11+5*sin(p*PI))+'px sans-serif'; c.fillStyle=rgba('255,235,170',al); c.globalAlpha=al;
      for(let i=0;i<3;i++){ const u=(p*2.6+i*0.29)%1; if(u>q) continue; at(c,s.x0+(s.x1-s.x0)*u,s.y0+(s.y1-s.y0)*u,a,()=>{ c.fillText('67',0,0); }); }
      c.restore();
      if(q>=1){ for(let i=0;i<7;i++){ const g=i*TAU/7+s.sd; star(c,s.x1+cos(g)*(16+p*18),s.y1+sin(g)*(16+p*18),9*(1-p)+2,s.col,al*(1-p*0.5),g,4); } ring(c,s.x1,s.y1,14+p*30,rgba('255,220,90',1),al*(1-p*0.6),3); } },
    // Verity：金色礼带与礼盒，不是通用星星
    verityGift(c,s,p,al){ const q=ease(p), a=s.a;
      for(let i=0;i<8;i++){ const u=q*(i+0.5)/8, j=sin(u*PI*3+i)*6*sin(u*PI), x=s.x0+(s.x1-s.x0)*u-sin(a)*j, y=s.y0+(s.y1-s.y0)*u+cos(a)*j; star(c,x,y,6-i*0.35,s.col,al*(1-i*0.07),p*4+i,4); }
      at(c,s.x1,s.y1,0,()=>{ const w=15+3*q; c.strokeStyle=rgba(s.col,al); c.lineWidth=2.2; c.strokeRect(-w,-w*0.82,w*2,w*1.64); line(c,-w,0,w,0,rgba(s.col,al),2); line(c,0,-w*0.82,0,w*0.82,rgba(s.col,al),2);
        c.beginPath(); c.moveTo(0,-w*0.82); c.bezierCurveTo(-w*1.3,-w*1.65,-w*1.4,-w*0.4,0,-w*0.82); c.bezierCurveTo(w*1.3,-w*1.65,w*1.4,-w*0.4,0,-w*0.82); c.stroke(); });
      ring(c,s.x1,s.y1,22*q,rgba(s.col,al*0.7),2); },
    // Michael：一把横在目标上的厚斩肉刀，不是通用小刀
    trueMichael(c,s,p,al){ const q=ease(min(1,p*1.8)), a=s.a;
      at(c,s.x1,s.y1,a,()=>{ const L=56*q; poly(c,[[20,0],[-L*0.15,-11],[-L,-23],[-L+8,0],[-L,23],[-L*0.15,11]],rgba('225,232,245',al*0.78),rgba('255,255,255',al),2); line(c,-L*0.86,0,12,0,rgba('88,99,121',al*0.85),3.4); disc(c,-L*0.86,0,4.8,rgba('190,200,215',al)); });
      for(let i=0;i<4;i++){ const u=(i+1)/5, x=s.x0+(s.x1-s.x0)*u, y=s.y0+(s.y1-s.y0)*u; star(c,x,y,11*(1-p*0.6),s.col,al*0.45,i+p,s.sd%2?4:5); }
      star(c,s.x1,s.y1,25*(1-p*0.5),s.col,al*0.75,s.sd,6); },
    // 西格玛男人：两道眼睛射线中间的 Σ 符与准星
    sigmaMan(c,s,p,al){ const q=ease(min(1,p*2.2)), a=s.a, nx=-sin(a), ny=cos(a), ex=s.x0+(s.x1-s.x0)*q, ey=s.y0+(s.y1-s.y0)*q;
      for(const k of [-1,1]) line(c,s.x0+nx*k*7,s.y0+ny*k*7,ex+nx*k*7,ey+ny*k*7,rgba('255,65,95',al*0.4),3);
      line(c,s.x0,s.y0,ex,ey,rgba('255,190,200',al*0.8),1.5);
      const mx=s.x0+(s.x1-s.x0)*0.62, my=s.y0+(s.y1-s.y0)*0.62;
      at(c,mx,my,a+PI/2,()=>{ c.strokeStyle=rgba('255,80,110',al); c.lineWidth=3.5; c.lineJoin='round'; c.beginPath(); c.moveTo(9,-12); c.lineTo(-7,-12); c.lineTo(4,0); c.lineTo(-7,12); c.lineTo(9,12); c.stroke(); });
      star(c,s.x1,s.y1,24*(1-p*0.5),s.col,al*0.8,s.sd,4); ring(c,s.x1,s.y1,20*(1-p*0.4),rgba('255,90,120',al),2.4); },
    // 百变怪：五色折光梭
    shapeshift(c,s,p,al){ const a=s.a, C=['255,110,160','255,220,90','110,235,160','100,180,255','190,140,255'];
      for(let i=0;i<5;i++){ const o=(i-2)*7*(1-p*0.25); line(c,s.x0-sin(a)*o,s.y0+cos(a)*o,s.x0-sin(a)*o+cos(a)*(s.x1-s.x0)*ease(p),s.y0+cos(a)*o+sin(a)*(s.y1-s.y0)*ease(p),rgba(C[i],al*0.62),2.2); }
      for(let i=0;i<5;i++){ const g=i*TAU/5+p*2; ring(c,s.x1+cos(g)*18*ease(p),s.y1+sin(g)*18*ease(p),7+3*sin(p*PI+i),rgba(C[i],al),1.8); }
      star(c,s.x1,s.y1,16*(1-p),s.col,al*0.8,s.sd,5); },
    // 分裂小鬼：四个小紫鬼点向四方退开，再在终点炸开
    splitImp(c,s,p,al){ const a=s.a, q=ease(p);
      for(let i=0;i<4;i++){ const g=a+i*PI/2+s.sd*0.1, x=s.x1+cos(g)*(8+q*30), y=s.y1+sin(g)*(8+q*30); disc(c,x,y,3.4*(1-p*0.5),rgba(s.col,al)); ring(c,x,y,8+q*12,rgba(s.col,al*0.7),1.8); }
      star(c,s.x1,s.y1,22*(1-p*0.5),s.col,al*0.8,s.sd,4); }
  };
  function strike(k,x0,y0,x1,y1,col,ex){ if(!STRIKE[k]) k='beam'; if(strikes.length>60) strikes.shift(); if(window.SFX) SFX.strike(k,x0/W); strikes.push(Object.assign({k,x0,y0,x1,y1,col,a:Math.atan2(y1-y0,x1-x0),t:0,dur:DUR[k]||0.3,sd:Math.floor(rnd()*1000),flip:rnd()<0.5},ex||{})); }

  /* ---------- 每个机制用哪种出手特效（颜色默认取它的 beamColor）---------- */
  const HIT={ skyChain:'chain', shackles:'punch', spiritFire:'flame', execute:'deathline', qixue:'punch', chronoCicada:'slash', enshrine:'paper', prison:'tentacle', mecha:'cannon', devourHeaven:'drain', abyssSun:'flame', spiritShock:'ripple',
    chipScan:'beam', paperman:'dart', painPower:'claw', spearThrust:'spear', crystalArmor:'ice', rewind:'rift', defiant:'flame', berserk:'claw', chargeNuke:'nuke', deepBlue:'punch', grudge:'stick', seal:'rune', gale:'ripple', goldenBody:'punch',
    slasher:'knife', astralGuard:'star', meteorTear:'star', palace:'slash', groupChat:'slash', mark:'flame', hiddenForce:'punch', deduce:'ripple', blink:'dash', breakBead:'punch', williamCells:'tentacle', wushiBell:'punch', heartDomain:'spear',
    fortune:'slash', lingeringPoison:'ghost', ghostRealm:'claw', painChain:'slash', prophet:'beam', originWill:'ripple', spacetime:'rift', soulDevour:'stick', counter:'ripple', drain:'drain', geneLock:'claw' };
  const HCOL={ chargeNuke:'190,120,255' };
  Object.assign(HIT,{ deathMark:'deathMark', ququSplit:'ququSplit', sixtySeven:'sixtySeven', verityGift:'verityGift', trueMichael:'trueMichael', sigmaMan:'sigmaMan', shapeshift:'shapeshift', splitImp:'splitImp' });   // 我们的原创机制用专用出手特效

  /* ---------- 身上的装束。back 画在球后面，front 画在球前面。t 时间，a 朝向，r 半径，o 这个角色的记录 ---------- */
  const orbit=(f,n,R,sp,fn,ph)=>{ for(let i=0;i<n;i++){ const g=T()*sp+(ph||0)+i*TAU/n; fn(f.x+cos(g)*R,f.y+sin(g)*R,g,i); } };
  // 握在手边的兵器：手在球边上，剑尖斜指对手；出手的那一下收起来，换成出手特效
  const hand=(f,a,len,fn)=>{ if(f.sk.beam) return; const g=a+0.95, x=f.x+cos(g)*(f.r+1), y=f.y+sin(g)*(f.r+1), d=a+0.28+0.07*sin(T()*3); fn(x+cos(d)*len*0.32,y+sin(d)*len*0.32,d,len); };
  const upflame=(c,f,n,h,col,al)=>{ for(let i=0;i<n;i++){ const u=(i+0.5)/n*2-1, k=0.7+0.4*sin(T()*10+i*1.9); flame(c,f.x+u*f.r*0.95,f.y-Math.sqrt(max(0,1-u*u))*f.r*0.75,-PI/2+u*0.5,h*k*1.45,f.r*0.3,col,al); } };
  const wing=(c,f,col,al,span,flap)=>{ for(const k of [-1,1]) at(c,f.x+k*f.r*0.6,f.y-2,0,()=>{ for(let i=0;i<4;i++){ const g=(k>0?0:PI)+k*(-0.75+i*0.36+flap), L=span*(1-i*0.16); c.fillStyle=rgba(col,al*(1-i*0.12)); c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(cos(g-k*0.3)*L*0.6,sin(g-k*0.3)*L*0.6,cos(g)*L,sin(g)*L); c.quadraticCurveTo(cos(g+k*0.25)*L*0.5,sin(g+k*0.25)*L*0.5,0,0); c.fill(); } }); };
  const horns=(c,f,col,al,L)=>{ for(const k of [-1,1]){ c.fillStyle=rgba(col,al); c.beginPath(); c.moveTo(f.x+k*f.r*0.35,f.y-f.r*0.88); c.quadraticCurveTo(f.x+k*(f.r*0.95),f.y-f.r-L*0.3,f.x+k*f.r*0.75,f.y-f.r-L); c.quadraticCurveTo(f.x+k*f.r*1.25,f.y-f.r-L*0.1,f.x+k*f.r*0.78,f.y-f.r*0.6); c.closePath(); c.fill(); } };
  const ears=(c,f,col)=>{ for(const k of [-1,1]) poly(c,[[f.x+k*f.r*0.25,f.y-f.r*0.92],[f.x+k*f.r*0.8,f.y-f.r*1.5],[f.x+k*f.r*0.92,f.y-f.r*0.4]],col,'rgba(15,18,26,.7)',1.2); };
  const held=(f,a,d)=>[f.x+cos(a)*(f.r+d),f.y+sin(a)*(f.r+d)];
  const eye=(c,x,y,r,col,al)=>{ c.fillStyle=rgba('255,255,255',al); c.beginPath(); c.moveTo(x-r,y); c.quadraticCurveTo(x,y-r*0.95,x+r,y); c.quadraticCurveTo(x,y+r*0.95,x-r,y); c.fill(); c.strokeStyle=rgba(col,al); c.lineWidth=1.3; c.stroke(); disc(c,x,y,r*0.42,rgba(col,al)); };
  const ghosts=(f,o,fn)=>{ for(let i=0;i<o.trail.length;i++) fn(o.trail[i][0],o.trail[i][1],(i+1)/o.trail.length); };

  // 机甲：两条腿、两条胳膊（左拳右炮）、肩甲、驾驶舱框、背后喷口。蓝图模式只画线
  function mech(c,f,a,o,al,wire,hp){ const r=f.r, st=sin(T()*9)*min(1,Math.hypot(f.vx,f.vy)/90)*4, L='70,78,96', H='120,130,150', G='255,190,95';
    const F=(p,col)=> wire ? poly(c,p,null,rgba('120,220,255',al),1.3) : poly(c,p,rgba(col,al),rgba('16,18,26',al),1.5);
    c.save(); c.translate(f.x,f.y);
    for(const k of [-1,1]){ const s=st*k; F([[k*r*0.3,r*0.75],[k*r*0.95,r*0.75],[k*r*1.0,r*1.35+s],[k*r*0.4,r*1.35+s]],H); F([[k*r*0.22,r*1.35+s],[k*r*1.18,r*1.35+s],[k*r*1.3,r*1.62+s],[k*r*0.2,r*1.62+s]],L); }
    if(!wire) for(const k of [-1,1]) flame(c,k*r*0.75,-r*0.2,PI/2+k*0.25,r*(0.9+0.3*sin(T()*30+k)),r*0.2,'255,150,60',al*0.8);
    F([[-r*1.05,-r*0.75],[-r*0.55,-r*1.2],[r*0.55,-r*1.2],[r*1.05,-r*0.75],[r*1.15,r*0.55],[r*0.6,r*1.0],[-r*0.6,r*1.0],[-r*1.15,r*0.55]],L);
    c.restore();
    return ()=>{ c.save(); c.translate(f.x,f.y);
      for(const k of [-1,1]){ F([[k*r*0.8,-r*1.1],[k*r*1.55,-r*0.95],[k*r*1.7,-r*0.3],[k*r*1.0,-r*0.15]],H); if(!wire) line(c,k*r*1.0,-r*0.82,k*r*1.5,-r*0.72,rgba(G,al),2.5);
        c.save(); c.translate(k*r*1.38,-r*0.25); c.rotate(a); if(k>0){ F([[-r*0.1,-r*0.24],[r*0.95,-r*0.24],[r*0.95,r*0.24],[-r*0.1,r*0.24]],L); F([[r*0.95,-r*0.32],[r*1.2,-r*0.32],[r*1.2,r*0.32],[r*0.95,r*0.32]],H); if(!wire) disc(c,r*1.2,0,r*0.14,rgba(G,al*(0.6+0.4*sin(T()*8)))); }
        else { F([[-r*0.1,-r*0.2],[r*0.65,-r*0.2],[r*0.65,r*0.2],[-r*0.1,r*0.2]],L); F([[r*0.6,-r*0.36],[r*1.08,-r*0.36],[r*1.18,0],[r*1.08,r*0.36],[r*0.6,r*0.36]],H); } c.restore(); }
      F([[-r*0.42,-r*1.16],[-r*0.3,-r*1.5],[r*0.3,-r*1.5],[r*0.42,-r*1.16]],H); if(!wire){ line(c,-r*0.26,-r*1.32,r*0.26,-r*1.32,rgba('120,235,255',al),3.2); line(c,r*0.24,-r*1.5,r*0.42,-r*1.85,rgba(H,al),1.6); }
      F([[-r*0.72,r*0.42],[r*0.72,r*0.42],[r*0.5,r*0.98],[-r*0.5,r*0.98]],H);
      if(!wire && hp<0.6){ const n=hp<0.3?3:2; for(let i=0;i<n;i++){ const x=(hs(3,i)-0.5)*r*1.6, y=(hs(5,i)-0.5)*r*1.4; c.strokeStyle=rgba('15,15,20',al); c.lineWidth=1.8; c.beginPath(); c.moveTo(x,y); c.lineTo(x+6,y+5); c.lineTo(x+3,y+10); c.lineTo(x+9,y+15); c.stroke(); } }
      c.restore(); }; }

  const G='255,215,120';
  const BACK={
    alchemy(c,f,s){ orbit(f,3,f.r+9,1.6,(x,y,g,i)=>{ disc(c,x,y,4,rgba(['130,230,150','120,210,255','255,110,90'][i],.95)); disc(c,x-1.2,y-1.2,1.2,'rgba(255,255,255,.8)'); }); if(f.sk.buffT>0) upflame(c,f,5,20,f.dmgMult>1?'255,90,70':'110,210,255',.75); },
    swordArray(c,f){ for(const k of [-1,1]) sword(c,f.x,f.y-3,-PI/2+k*0.7,f.r*4.3,'205,140,20',.97,'255,214,92'); },
    skyChain(c,f){ orbit(f,10,f.r+5,-0.9,(x,y,g,i)=>at(c,x,y,g+PI/2,()=>{ c.strokeStyle='rgba(205,208,222,.85)'; c.lineWidth=1.8; c.beginPath(); if(i%2){ c.moveTo(-4,0); c.lineTo(4,0); } else c.ellipse(0,0,4.5,2.6,0,0,TAU); c.stroke(); })); },
    shackles(c,f,s){ const b=f.sk.broken||0; if(b>0) upflame(c,f,3+b,10+b*5,'255,190,90',.35+b*0.09); },
    cellRanged(c,f){ c.strokeStyle='rgba(120,160,255,.75)'; c.lineWidth=2; for(let i=0;i<14;i++){ const g=i*TAU/14+0.12*sin(T()*4+i), q=f.r+7+2*sin(T()*6+i*1.7); c.beginPath(); c.moveTo(f.x+cos(g)*f.r,f.y+sin(g)*f.r); c.lineTo(f.x+cos(g+0.12)*q,f.y+sin(g+0.12)*q); c.stroke(); } },
    spiritFire(c,f){ upflame(c,f,6,22,'80,235,150',.75); },
    rapidCast(c,f,s){ rune(c,f.x,f.y,f.r+11+(f.sk.n||0)*2,'190,150,255',.35+0.18*(f.sk.n||0),T()*1.2,6); },
    eternal(c,f){ const g=min(1,T()*0.03); for(let k=0;k<3;k++) at(c,f.x,f.y,T()*0.5+k*PI/3,()=>{ c.strokeStyle=rgba('150,240,200',.35+0.35*g); c.lineWidth=1.8; c.beginPath(); c.ellipse(0,0,f.r+10+g*6,f.r*0.55,0,0,TAU); c.stroke(); }); },
    execute(c,f){ for(let i=0;i<5;i++){ const g=i*1.257+0.3, q=f.r+9+3*sin(T()*3+i); line(c,f.x+cos(g)*f.r,f.y+sin(g)*f.r,f.x+cos(g+0.25)*q,f.y+sin(g+0.25)*q,'rgba(255,70,90,.8)',1.6); } },
    qixue(c,f){ const k=min(1,f.maxHp/((f.sk.base||f.maxHp)*2)); upflame(c,f,6,10+k*18,'255,80,75',.6); },
    chronoCicada(c,f){ wing(c,f,'175,255,195',.5,f.r*2.1,0.16*sin(T()*22)); },
    homestead(c,f){ at(c,f.x,f.y,T()*0.5,()=>{ c.fillStyle='rgba(190,150,60,.85)'; for(let i=0;i<8;i++){ c.rotate(TAU/8); c.fillRect(f.r-1,-4,7,8); } }); },
    enshrine(c,f){ const n=min(8,3+(f.sk.stacks||0)); orbit(f,n,f.r+12,1.1,(x,y,g)=>slip(c,x,y,g+PI/2,7,14,.95)); },
    prison(c,f){ for(let i=0;i<6;i++){ const g=i*TAU/6+T()*0.25; tentacle(c,f.x+cos(g)*f.r*0.8,f.y+sin(g)*f.r*0.8,f.x+cos(g+0.3)*(f.r+15),f.y+sin(g+0.3)*(f.r+15),'120,135,165',.9,i*1.7,5); } },
    meleeSwing(c,f){ if(f.fleeing) ghosts(f,rec(f),(x,y,u)=>disc(c,x,y,f.r*0.9,rgba('110,200,95',.16*u))); },
    devourHeaven(c,f,s){ const k=(f.sk.eaten||0)/s.cap; for(let i=0;i<5;i++){ const u=(T()*0.8+i*0.2)%1, g=i*1.257+u*2.4, q=f.r+34*(1-u); disc(c,f.x+cos(g)*q,f.y+sin(g)*q,3.2*u+1,rgba('185,110,255',.3+0.6*u)); } if(k>0) ring(c,f.x,f.y,f.r+7,rgba('150,80,230',.25+0.3*k),6); },
    abyssSun(c,f,s){ const up=min(1,(f.sk.age||0)/s.rise); for(let i=0;i<10;i++){ const g=i*TAU/10+T()*0.6; flame(c,f.x+cos(g)*f.r,f.y+sin(g)*f.r,g,6+12*up,4,i%2?'255,130,40':'60,20,10',.85); } },
    spiritShock(c,f){ for(let i=0;i<2;i++){ const u=(T()*0.7+i*0.5)%1; ring(c,f.x,f.y,f.r+2+u*18,rgba('150,210,255',.6*(1-u)),2); } },
    aura(c,f,s){ rune(c,f.x,f.y,s.radius,'110,200,255',.2,T()*0.25,8); ring(c,f.x,f.y,f.r+7,'rgba(130,215,255,.7)',2); const u=(T()*0.45)%1; ring(c,f.x,f.y,f.r+u*(s.radius-f.r),rgba('130,215,255',.35*(1-u)),2.5); },
    none(c,f){ ghosts(f,rec(f),(x,y,u)=>disc(c,x,y,f.r*(0.5+0.4*u),rgba('141,153,174',.17*u))); for(let i=0;i<7;i++){ const g=i*TAU/7, q=f.r+1; at(c,f.x+cos(g)*q,f.y+sin(g)*q,g,()=>poly(c,[[-5,-8],[5,-5],[6,5],[-5,8]],'rgba(105,115,134,.98)','rgba(30,34,44,.9)',1.3)); } },
    revolver(c,f){ orbit(f,4,f.r+13,0.8,(x,y,g,i)=>at(c,x,y,g+PI/2,()=>{ c.fillStyle='rgba(60,45,95,.95)'; c.fillRect(-4.5,-7,9,14); c.strokeStyle='rgba(225,200,255,.9)'; c.lineWidth=1.2; c.strokeRect(-4.5,-7,9,14); star(c,0,0,3,'235,215,255',.95,0,4); })); },
    chipScan(c,f){ const g=T()*2.2; ring(c,f.x,f.y,f.r+9,'rgba(110,255,190,.35)',1.2); ring(c,f.x,f.y,f.r+9,'rgba(120,255,200,.95)',2.5,g,g+0.9); for(let i=0;i<8;i++){ const q=i*PI/4; line(c,f.x+cos(q)*(f.r+5),f.y+sin(q)*(f.r+5),f.x+cos(q)*(f.r+8),f.y+sin(q)*(f.r+8),'rgba(110,255,190,.7)',1.6); } },
    paperman(c,f){ orbit(f,3,f.r+11,-0.9,(x,y,g)=>slip(c,x,y,g,7,13,.95,'70,130,60')); },
    painPower(c,f){ const k=1-f.hp/f.maxHp; for(let i=0;i<9;i++){ const g=i*TAU/9+0.2, L=6+k*15+2*sin(T()*8+i); poly(c,[[f.x+cos(g-0.16)*f.r,f.y+sin(g-0.16)*f.r],[f.x+cos(g)*(f.r+L),f.y+sin(g)*(f.r+L)],[f.x+cos(g+0.16)*f.r,f.y+sin(g+0.16)*f.r]],rgba('190,20,35',.6+0.35*k)); } },
    devour(c,f){ for(let k=0;k<3;k++){ c.strokeStyle='rgba(140,125,255,.75)'; c.lineWidth=2.4; c.beginPath(); for(let i=0;i<=10;i++){ const g=-T()*3+k*2.094+i*0.16, q=f.r+15-i*1.5; i?c.lineTo(f.x+cos(g)*q,f.y+sin(g)*q):c.moveTo(f.x+cos(g)*q,f.y+sin(g)*q); } c.stroke(); } },
    nineDragons(c,f){ for(let k=0;k<3;k++){ const g=T()*1.3+k*2.094; dragon(c,Array.from({length:7},(_,i)=>[f.x+cos(g-0.7+i*0.12)*(f.r+9+2*sin(i+T()*5)),f.y+sin(g-0.7+i*0.12)*(f.r+9+2*sin(i+T()*5))]),5,.85); } },
    chain(c,f){ for(let i=0;i<4;i++){ const g=T()*1.8+i*PI/2, R=f.r+12, on=(f.sk.el||0)===i, x=f.x+cos(g)*R, y=f.y+sin(g)*R; orb(c,i,x,y,on?7.5:5,on?1:0.72); } },      // 四系分身绕身，亮的那个是下一发
    spearThrust(c,f,s,a){  },
    pierce(c,f){ for(let i=0;i<7;i++){ const u=(T()*0.4+i/7)%1; disc(c,f.x+sin(i*2.1+T())*f.r,f.y+f.r-u*(f.r*2+20),5*(1-u)+2,rgba('60,60,78',.55*(1-u))); } ring(c,f.x,f.y,f.r+5,'rgba(235,220,160,.4)',1.6); },
    rewind(c,f){ ring(c,f.x,f.y,f.r+9,'rgba(110,245,255,.55)',1.6); for(let i=0;i<12;i++){ const g=i*TAU/12; line(c,f.x+cos(g)*(f.r+6),f.y+sin(g)*(f.r+6),f.x+cos(g)*(f.r+9),f.y+sin(g)*(f.r+9),'rgba(150,250,255,.9)',i%3?1.2:2.4); } for(const [v,L] of [[-3,8],[-0.5,5]]){ const g=T()*v; disc(c,f.x+cos(g)*(f.r+9),f.y+sin(g)*(f.r+9),L*0.45,'rgba(200,255,255,.95)'); } },
    defiant(c,f){ const n=f.sk.rises||0; wing(c,f,n>2?'255,120,50':'255,175,80',min(.9,.4+n*0.13),f.r*(1.5+min(1.1,n*0.25)),0.2*sin(T()*6)); },
    berserk(c,f){ const k=1-f.hp/f.maxHp; if(k>0.15) upflame(c,f,6,8+k*22,k>0.6?'255,120,60':'205,220,245',.3+0.5*k); horns(c,f,'225,232,245',.95,f.r*0.65); },
    chargeNuke(c,f,s){ const p=max(0,1-f.sk.t/s.chargeTime); for(let i=0;i<Math.round(5+p*13);i++){ const u=(T()*(0.7+p)+hs(i,2))%1, g=hs(i,7)*TAU+u*1.2, q=f.r+(26+44*p)*(1-u); star(c,f.x+cos(g)*q,f.y+sin(g)*q,1.5+2.6*u,'205,150,255',u,g,4); } disc(c,f.x,f.y,f.r+4+p*9,rgba('165,90,255',.12+0.25*p)); },
    deepBlue(c,f){ for(let i=0;i<5;i++){ const u=(T()*0.9+i*0.2)%1, x=f.x+(hs(i,4)-0.5)*f.r*2.8, y=f.y+f.r-u*f.r*3; c.fillStyle=rgba('110,170,255',.9*(1-u)); c.fillRect(x-4,y-1.2,8,2.4); c.fillRect(x-1.2,y-4,2.4,8); } },
    grudge(c,f){ orbit(f,6,f.r+8,0.7,(x,y,g,i)=>{ if(i%2) at(c,x,y,g,()=>{ c.fillStyle='rgba(120,205,120,.95)'; c.beginPath(); c.ellipse(0,0,6,3,0,0,TAU); c.fill(); }); else { disc(c,x,y,3.8,'rgba(255,120,160,.98)'); disc(c,x-1,y-1,1.1,'rgba(255,255,255,.85)'); } }); },
    thunderDash(c,f){ ghosts(f,rec(f),(x,y,u)=>disc(c,x,y,f.r*0.85*u,rgba('185,166,245',.2*u))); for(let i=0;i<2;i++){ const g=Math.floor(T()*14)*2.3+i*3; bolt(c,f.x+cos(g)*f.r,f.y+sin(g)*f.r,f.x+cos(g+0.6)*(f.r+17),f.y+sin(g+0.6)*(f.r+17),'190,170,255',.9,i+4,1.4); } },
    seal(c,f){ at(c,f.x,f.y,T()*0.4,()=>{ for(let i=0;i<4;i++){ c.rotate(PI/2); c.fillStyle='rgba(225,75,60,.9)'; c.fillRect(f.r+4,-5,10,10); c.strokeStyle='rgba(255,225,150,.95)'; c.lineWidth=1.3; c.strokeRect(f.r+6,-3,6,6); } }); },
    demonBuddha(c,f){ if(f.sk.demon){ upflame(c,f,7,24,'150,20,50',.8); horns(c,f,'70,10,25',.98,f.r*0.8); } else { ring(c,f.x,f.y-3,f.r+10,rgba(G,.75),3); for(let i=0;i<14;i++){ const g=i*TAU/14+T()*0.2; line(c,f.x+cos(g)*(f.r+13),f.y-3+sin(g)*(f.r+13),f.x+cos(g)*(f.r+(i%2?18:22)),f.y-3+sin(g)*(f.r+(i%2?18:22)),rgba(G,.7),2); } } },
    elements(c,f){ orbit(f,3,f.r+12,2,(x,y,g,i)=>{ const on=(f.sk.n||0)%3===i, z=on?1.35:0.8; if(i===0) flame(c,x,y+4,-PI/2,14*z,4*z,'255,110,50',.95); else if(i===1) bolt(c,x-5*z,y-6*z,x+5*z,y+6*z,'255,235,110',.95,3,1.2*z); else { disc(c,x,y,5*z,'rgba(75,35,140,.95)'); ring(c,x,y,5*z,'rgba(190,140,255,.95)',1.3); } }); },
    gale(c,f){ const k=min(1,f.speed/420); ghosts(f,rec(f),(x,y,u)=>disc(c,x,y,f.r*(0.4+0.5*u),rgba('190,235,245',.2*u*k))); for(let i=0;i<3;i++){ const g=T()*(4+k*10)+i*2.094; ring(c,f.x,f.y,f.r+6+i*4,rgba('200,240,250',.4+0.4*k),2,g,g+1.2+k); } },
    goldenBody(c,f){ if(f.sk.form>0){ for(let i=0;i<16;i++){ const g=i*TAU/16+T()*0.35; poly(c,[[f.x+cos(g-0.07)*f.r,f.y+sin(g-0.07)*f.r],[f.x+cos(g)*(f.r+(i%2?14:24)),f.y+sin(g)*(f.r+(i%2?14:24))],[f.x+cos(g+0.07)*f.r,f.y+sin(g+0.07)*f.r]],rgba('255,220,110',.8)); } } else ring(c,f.x,f.y,f.r+7,'rgba(245,208,107,.35)',2,T(),T()+4.2); },
    slasher(c,f){ ghosts(f,rec(f),(x,y,u)=>disc(c,x,y,f.r*0.8*u,rgba('30,32,44',.22*u))); if(f.revived) upflame(c,f,5,14,'170,20,30',.6); },
    shield(c,f){ orbit(f,6,f.r+13,0.45,(x,y,g,i)=>at(c,x,y,g+T()*0.4,()=>poly(c,[[-6,-3],[-1,-7],[6,-3],[5,5],[-3,6]],'rgba(140,100,55,.97)','rgba(50,34,16,.9)',1.3))); },
    summon(c,f){ rune(c,f.x,f.y,f.r+13,'70,225,200',.65,T()*0.7,5); },
    astralGuard(c,f){ orbit(f,7,f.r+18,0.3,(x,y,g,i)=>star(c,x,y,2+hs(i,1)*1.6,'190,205,255',.45+0.4*sin(T()*4+i),g,4)); },
    meteorTear(c,f){ for(let i=0;i<4;i++){ const u=(T()*0.55+i*0.25)%1, g=i*1.6, x=f.x+cos(g)*(f.r+12)+18*(1-u)-9, y=f.y+sin(g)*(f.r+12)-22*(1-u)+11, al=sin(u*PI); line(c,x+9,y-11,x,y,rgba('155,235,205',.7*al),1.8); disc(c,x,y,2.4,rgba('235,255,245',al)); } },
    palace(c,f){ const y=f.y-f.r*0.55, r=f.r; c.fillStyle='rgba(180,130,55,.9)'; c.beginPath(); c.moveTo(f.x-r*1.6,y+3); c.quadraticCurveTo(f.x-r*0.8,y-r*0.3,f.x,y-r*1.0); c.quadraticCurveTo(f.x+r*0.8,y-r*0.3,f.x+r*1.6,y+3); c.closePath(); c.fill(); for(const k of [-1,1]){ c.fillRect(f.x+k*r*1.2-2.5,y+2,5,r*1.5); } },
    otherSelf(c,f){ for(let i=0;i<3;i++) ring(c,f.x,f.y,f.r+4+i*4+2*sin(T()*6+i),rgba('255,225,140',.75-i*0.22),1.6,T()*(i%2?-3:3)+i,T()*(i%2?-3:3)+i+4.2); },
    selfDharma(c,f){ for(let i=0;i<12;i++){ const g=i*TAU/12+T()*0.5; flame(c,f.x+cos(g)*(f.r-1),f.y+sin(g)*(f.r-1),g,9+4*sin(T()*6+i*2),4.5,'255,190,60',.8); } },
    petEvolve(c,f){ const p=f.sk.pet; if(p&&p.alive()&&f.sk.cmdT>0) rune(c,p.x,p.y,p.r+12,'255,120,90',.7,T()*3,5); ring(c,f.x,f.y,f.r+6,'rgba(158,224,77,.55)',2,T()*1.5,T()*1.5+4); },
    mark(c,f){ rune(c,f.x,f.y,f.r+10,'190,70,230',.4,-T()*0.9,6); orbit(f,3,f.r+11,0.8,(x,y)=>{ c.fillStyle='rgba(245,232,205,.95)'; c.fillRect(x-2,y-2,4,8); flame(c,x,y-2,-PI/2+0.15*sin(T()*9+x),11,3.2,'255,130,55',.95); }); },
    entangle(c,f){ for(let i=0;i<6;i++){ const g=i*TAU/6+0.2*sin(T()*2+i); vine(c,f.x+cos(g)*f.r*0.8,f.y+sin(g)*f.r*0.8,f.x+cos(g+0.5)*(f.r+14),f.y+sin(g+0.5)*(f.r+14),.9,i); } },
    hiddenForce(c,f){ for(let i=0;i<3;i++){ const g=T()*1.8+i*2.094; ring(c,f.x,f.y,f.r+5+i*3,'rgba(230,195,150,.6)',2.2,g,g+1.3); } },
    deduce(c,f){ at(c,f.x,f.y,T()*0.35,()=>{ for(let i=0;i<8;i++){ c.rotate(TAU/8); for(let k=0;k<3;k++){ const y=f.r+5+k*3.6; c.strokeStyle='rgba(205,222,250,.85)'; c.lineWidth=1.7; c.beginPath(); if((i>>k)&1){ c.moveTo(-5,y); c.lineTo(5,y); } else { c.moveTo(-5,y); c.lineTo(-1.4,y); c.moveTo(1.4,y); c.lineTo(5,y); } c.stroke(); } } }); },
    blink(c,f){ ghosts(f,rec(f),(x,y,u)=>disc(c,x,y,f.r*0.9*u,rgba('150,100,225',.2*u))); for(let i=0;i<4;i++){ const g=i*1.571+T()*0.8; flame(c,f.x+cos(g)*f.r,f.y+sin(g)*f.r,g+0.8,15,4,'140,90,220',.65); } },
    breakBead(c,f,s){ const n=f.sk.breaks||0; if(n) upflame(c,f,3+n,8+n*5,'255,165,80',.35+n*0.1); const g=T()*2.4, x=f.x+cos(g)*(f.r+11), y=f.y+sin(g)*(f.r+11), q=min(1,(f.sk.charge||0)/s.fill); disc(c,x,y,4+q*3.5,rgba('255,150,60',.35)); disc(c,x,y,4,'rgba(255,215,150,.98)'); },
    williamCells(c,f){ for(let i=0;i<9;i++){ const g=i*TAU/9+T()*0.2, q=5+2*sin(T()*3+i*1.8); disc(c,f.x+cos(g)*(f.r+1),f.y+sin(g)*(f.r+1),q,'rgba(235,135,155,.95)'); disc(c,f.x+cos(g)*(f.r+2),f.y+sin(g)*(f.r+2),q*0.4,'rgba(150,45,75,.9)'); } },
    wushiBell(c,f){ const r=f.r, sw=(f.sk.ring>0?sin(T()*40)*0.12:0); at(c,f.x,f.y,sw,()=>{ c.fillStyle='rgba(200,155,60,.5)'; c.strokeStyle='rgba(255,215,120,.9)'; c.lineWidth=2.4; c.beginPath(); c.moveTo(-r*1.45,r*1.15); c.quadraticCurveTo(-r*1.15,r*0.4,-r*1.1,-r*0.45); c.quadraticCurveTo(-r*0.9,-r*1.5,0,-r*1.5); c.quadraticCurveTo(r*0.9,-r*1.5,r*1.1,-r*0.45); c.quadraticCurveTo(r*1.15,r*0.4,r*1.45,r*1.15); c.closePath(); c.fill(); c.stroke(); }); },
    projectileAoe(c,f){ upflame(c,f,7,24,'255,95,45',.85); },
    heartDomain(c,f,s,a){ const R=tier('range',s.domain); for(let i=0;i<12;i++){ const u=(T()*0.16+hs(i,3))%1, g=hs(i,8)*TAU+T()*0.25; snow(c,f.x+cos(g)*R*u,f.y+sin(g)*R*u,4,'200,228,255',.75*sin(u*PI),T()+i); } },
    fortune(c,f){ for(let i=0;i<6;i++){ const u=(T()*0.45+i/6)%1, x=f.x+sin(i*2.4+T()*1.5)*(f.r+6), y=f.y+f.r-u*(f.r*2+18); at(c,x,y,0,()=>{ c.fillStyle=rgba('255,210,90',.9*sin(u*PI)); c.beginPath(); c.ellipse(0,0,3.6*Math.abs(cos(T()*4+i))+0.6,3.8,0,0,TAU); c.fill(); }); } },
    lingeringPoison(c,f){ for(let i=0;i<6;i++){ const u=(T()*0.5+i/6)%1, x=f.x+sin(i*1.9+T())*(f.r+4), y=f.y+f.r*0.7-u*(f.r*2+12); ring(c,x,y,2+3.4*u,rgba('150,225,90',.9*sin(u*PI)),1.4); } },
    ghostRealm(c,f){ upflame(c,f,6,19,'150,15,20',.75); const d=f.sk.dom; if(d) for(let i=0;i<9;i++){ const g=hs(i,3)*TAU, q=hs(i,6)*78, bl=hs(i+Math.floor(T()*1.5),9)<0.75; if(bl) eye(c,d.x+cos(g)*q,d.y+sin(g)*q,6+hs(i,5)*4,'205,20,30',.55); } },
    nova(c,f,s){ const k=max(0,min(1,f.dmgMult-1)), p=max(0,1-f.sk.t/s.cd); upflame(c,f,7,12+k*20,'255,190,95',.45+0.35*k); ring(c,f.x,f.y,f.r+4+(1-p)*24,rgba('235,165,90',.7*p),2.4); },
    painChain(c,f){ const k=(f.sk.pain||0)/100; orbit(f,3,f.r+7,-1.3,(x,y,g)=>chain(c,x,y,x+cos(g+0.7)*20,y+sin(g+0.7)*20,k>=1?'255,90,90':'195,200,212',.9)); },
    prophet(c,f){ rune(c,f.x,f.y,f.r+12,'150,235,255',f.blocks>0?.75:.3,T()*0.5,3); },
    lieyuan(c,f,s,a){ const n=f.sk.n||2; for(let i=0;i<n;i++){ const o=(i-(n-1)/2)*8; const x=f.x-cos(a)*(f.r+8)-sin(a)*o, y=f.y-sin(a)*(f.r+8)+cos(a)*o; line(c,x-cos(a)*9,y-sin(a)*9,x+cos(a)*7,y+sin(a)*7,'rgba(165,200,255,.95)',3); } },
    originWill(c,f){ for(let k=0;k<3;k++){ const R=f.r+9+k*6, tl=0.5+k*1.05; at(c,f.x,f.y,tl,()=>{ c.strokeStyle='rgba(255,225,150,.45)'; c.lineWidth=1.3; c.beginPath(); c.ellipse(0,0,R,R*0.5,0,0,TAU); c.stroke(); const g=T()*(1.8-k*0.4)+k; disc(c,cos(g)*R,sin(g)*R*0.5,3.6-k*0.5,['rgba(255,200,110,.98)','rgba(150,200,255,.98)','rgba(255,150,140,.98)'][k]); }); } },
    spacetime(c,f){ for(let k=0;k<2;k++) at(c,f.x,f.y,(k?-1:1)*T()*0.9+k,()=>{ c.strokeStyle='rgba(125,235,235,.7)'; c.lineWidth=1.8; c.beginPath(); c.ellipse(0,0,f.r+12,f.r*0.7,0,0,TAU); c.stroke(); }); for(let i=0;i<5;i++){ const u=(T()*0.6+i*0.2)%1; disc(c,f.x+sin(i*3)*4*(1-u),f.y-f.r-16+u*14,1.6,rgba('220,255,255',.9*(1-u))); } },
    soulDevour(c,f){ if(f.sk.got>0.08) upflame(c,f,5,12+40*f.sk.got,'175,35,70',.55); },
    counter(c,f){ orbit(f,6,f.r+11,f.counterT>0?3:0.8,(x,y,g)=>at(c,x,y,g,()=>{ poly(c,[[-2.5,-8],[3,-5],[3,5],[-2.5,8]],rgba('190,255,232',f.counterT>0?.95:.55),'rgba(70,180,140,.95)',1.2); })); },
    drain(c,f){ wing(c,f,'120,15,45',.92,f.r*2,0.24*sin(T()*8)); },
    geneLock(c,f){ const n=f.sk.stage||0; if(n) upflame(c,f,3+n,6+n*5,'255,120,70',.3+n*0.12); for(let i=0;i<14;i++){ const u=i/13*2-1, g=T()*3+i*0.55, x=f.x+f.r+9; if(i/13>(0.2+n*0.2)) break; disc(c,x+cos(g)*5,f.y+f.r*1.1*-u,1.9,'rgba(255,140,90,.95)'); disc(c,x-cos(g)*5,f.y+f.r*1.1*-u,1.9,'rgba(130,200,255,.95)'); } },
    thirdEye(c,f){ const h=f.sk.on?min(1,(f.sk.heat||0)/4.5):0; for(let i=0;i<10;i++){ const g=i*TAU/10+T()*0.4; line(c,f.x+cos(g)*(f.r+4),f.y+sin(g)*(f.r+4),f.x+cos(g)*(f.r+9+h*9),f.y+sin(g)*(f.r+9+h*9),rgba('255,225,130',.5+0.45*h),2); } },
    turretShot(c,f){ for(let i=0;i<4;i++){ const g=PI/4+i*PI/2; line(c,f.x+cos(g)*f.r*0.6,f.y+sin(g)*f.r*0.6,f.x+cos(g)*(f.r+7),f.y+sin(g)*(f.r+7),'rgba(130,110,70,.95)',5); } }
  };
  const FRONT={
    skySplit(c,f,s,a){ if(!f.sk.wind) hand(f,a,f.r*2,(x,y,d,L)=>sword(c,x,y,d,L,'255,225,150',1)); },
    meleeSwing(c,f,s,a){ if(!f.sk.swinging) hand(f,a,f.r*2.3,(x,y,d,L)=>{ line(c,x-cos(d)*L*0.2,y-sin(d)*L*0.2,x+cos(d)*L*0.45,y+sin(d)*L*0.45,'rgba(90,185,80,.55)',9); sword(c,x,y,d,L,'90,185,80',1); }); },
    groupChat(c,f,s,a){ hand(f,a,f.r*1.9,(x,y,d,L)=>sword(c,x,y,d,L,'255,150,80',1)); },
    fortune(c,f,s,a){ hand(f,a,f.r*2,(x,y,d,L)=>sword(c,x,y,d,L,'255,205,90',1)); },
    spearThrust(c,f,s,a){ hand(f,a,f.r*2.8,(x,y,d,L)=>spear(c,x,y,d,L,'150,215,240',1)); },
    heartDomain(c,f,s,a){ hand(f,a,f.r*2.7,(x,y,d,L)=>spear(c,x,y,d,L,'170,210,255',1)); },
    soulDevour(c,f,s,a){ hand(f,a,f.r*2,(x,y,d,L)=>at(c,x,y,d,()=>{ line(c,-L*0.4,0,L*0.45,0,'rgba(20,14,18,.95)',6); line(c,-L*0.4,0,L*0.45,0,'rgba(105,72,82,1)',3.5); disc(c,L*0.5,0,5.5,'rgba(215,60,95,1)'); disc(c,L*0.5-1,-1,2,'rgba(255,205,215,1)'); })); },
    runeMines(c,f,s,a){ hand(f,a,f.r*2,(x,y,d,L)=>at(c,x,y,d,()=>{ line(c,-L*0.45,0,L*0.28,0,'rgba(150,98,56,1)',4); poly(c,[[L*0.28,-5],[L*0.6,0],[L*0.28,5]],'rgba(45,38,42,1)','rgba(255,195,110,1)',1.3); })); },
    rapidCast(c,f,s,a){ hand(f,a,f.r*1.5,(x,y,d,L)=>at(c,x,y,d,()=>{ line(c,-L*0.45,0,L*0.45,0,'rgba(120,85,150,1)',3); star(c,L*0.5,0,6,'225,195,255',1,T()*3,4); })); },
    snipe(c,f,s,a){ const p=held(f,a+0.5,-2); rifle(c,p[0],p[1],a,f.r/27); }, revolver(c,f,s,a){ const p=held(f,a+0.45,6); revolver(c,p[0],p[1],a,f.r/21); }, turretShot(c,f,s,a){ gun(c,f,a,f.r*0.9,'150,120,60'); },
    slasher(c,f,s,a){ const p=held(f,a+0.7,4); at(c,p[0],p[1],a,()=>{ line(c,-9,0,0,0,'rgba(60,44,36,.98)',4.5); poly(c,[[0,-3],[16,-2],[21,2],[0,3]],'rgba(232,238,246,.98)','rgba(60,66,80,.95)',1.1); }); },
    thirteenArrows(c,f,s,a){ const p=held(f,a,3); at(c,p[0],p[1],a,()=>{ c.strokeStyle='rgba(165,120,70,.98)'; c.lineWidth=3; c.beginPath(); c.arc(-9,0,19,-1.15,1.15); c.stroke(); const x=-9+19*cos(1.15), y=19*sin(1.15); c.strokeStyle='rgba(240,240,230,.9)'; c.lineWidth=1.2; c.beginPath(); c.moveTo(x,-y); c.lineTo(x-6,0); c.lineTo(x,y); c.stroke(); if(f.sk.left>0) line(c,x-6,0,15,0,'rgba(245,238,210,.95)',2); }); },
    painChain(c,f,s,a){ const p=held(f,a+0.75,3); at(c,p[0],p[1],a+0.4,()=>{ line(c,-11,0,11,0,'rgba(115,78,48,.98)',3.5); poly(c,[[5,-2],[3,-11],[14,-10],[13,-1]],'rgba(215,222,232,.98)','rgba(50,56,70,.95)',1.2); }); },
    crystalArmor(c,f){ if(f.shield>0) for(let i=0;i<6;i++){ const g=-PI/2+i*PI/3, q=f.r+5; at(c,f.x+cos(g)*q,f.y+sin(g)*q,g,()=>poly(c,[[-4,-8],[3,-5],[8,0],[3,5],[-4,8]],rgba('140,215,255',.45+0.45*f.shield/f.maxShield),'rgba(235,250,255,.9)',1.2)); } },
    thirdEye(c,f){ at(c,f.x,f.y-f.r*0.72,PI/2,()=>eye(c,0,0,6.5,'235,150,40',1)); }, execute(c,f){ disc(c,f.x,f.y,2.6+sin(T()*5),'rgba(255,60,90,.95)'); },
    ghostRealm(c,f){ at(c,f.x,f.y-f.r*0.72,PI/2,()=>eye(c,0,0,6,'210,20,30',1)); }, shield(c,f){ if(f.shield>0){ c.beginPath(); for(let i=0;i<6;i++){ const g=i*PI/3+PI/6; c[i?'lineTo':'moveTo'](f.x+cos(g)*(f.r+9),f.y+sin(g)*(f.r+9)); } c.closePath(); c.fillStyle=rgba('255,205,100',.14); c.fill(); } }
  };
  // 我们的原创 / 重做角色也使用同一套 FX 皮肤
  BACK.deathMark=(c,f,s)=>{ orbit(f,4,f.r+9,1.2,(x,y,g,i)=>{ disc(c,x,y,2.8+i*0.2,'rgba(175,185,200,.85)'); ring(c,x,y,4.2,'rgba(80,90,105,.65)',1); }); if(f.revived) upflame(c,f,4,10,'150,160,175',.4); };
  BACK.ququSplit=(c,f)=>{ ghosts(f,rec(f),(x,y,u)=>disc(c,x,y,f.r*0.8*u,rgba('235,225,150',.18*u))); for(let i=0;i<3;i++){ const g=T()*1.4+i*TAU/3; star(c,f.x+cos(g)*(f.r+7),f.y+sin(g)*(f.r+7),3.2,'235,225,150',.7,T()+i,4); } };
  BACK.sixtySeven=(c,f,s)=>{ const n=f.sk.count||0; for(let i=0;i<7;i++){ const g=-PI/2+i*TAU/7; disc(c,f.x+cos(g)*(f.r+8),f.y+sin(g)*(f.r+8),2.2,rgba(i<n?'255,220,90':'110,105,80',.75)); } if(n===6) ring(c,f.x,f.y,f.r+5,'rgba(160,225,255,.75)',2,T()*2,T()*2+4.3); if(n===7) for(let i=0;i<4;i++){ const g=i*PI/2+T(); flame(c,f.x+cos(g)*(f.r+3),f.y+sin(g)*(f.r+3),g,17,4.5,'255,225,120',.85); } };
  BACK.verityGift=(c,f)=>{ if(f.sk.horror){ wing(c,f,'175,35,45',.55,f.r*1.7,0.16*sin(T()*7)); upflame(c,f,6,22,'175,30,40',.6); } else orbit(f,3,f.r+9,0.75,(x,y,g,i)=>star(c,x,y,3.4,'255,220,110',.7,T()+i,4)); };
  BACK.trueMichael=(c,f)=>{ ghosts(f,rec(f),(x,y,u)=>disc(c,x,y,f.r*0.82*u,rgba('32,35,45',.2*u))); if(f.sk.reviveT>0) ring(c,f.x,f.y,f.r+9,'rgba(230,230,245,.5)',2,T()*3,T()*3+4.8); };
  FRONT.deathMark=(c,f,s,a)=>{ hand(f,a,f.r*2,(x,y,d,L)=>at(c,x,y,d,()=>{ line(c,-L*0.4,0,L*0.25,0,'rgba(46,50,60,.98)',4); poly(c,[[L*0.22,-5],[L*0.46,0],[L*0.22,5],[L*0.12,0]],'rgba(220,230,240,.98)','rgba(45,52,65,.95)',1.2); })); };
  FRONT.trueMichael=(c,f,s,a)=>{ const p=held(f,a+0.7,4); at(c,p[0],p[1],a,()=>{ line(c,-12,0,0,0,'rgba(60,44,36,.98)',5); poly(c,[[0,-4],[21,-2.5],[27,2],[0,4]],'rgba(232,238,246,.98)','rgba(60,66,80,.95)',1.2); }); };
  // 召唤物按角色 id 取
  const IDBACK={ pet(c,f){ ears(c,f,'rgba(110,180,50,.98)'); const g=T()*7; line(c,f.x-f.r*0.8,f.y+f.r*0.5,f.x-f.r*1.6,f.y+f.r*0.2+4*sin(g),'rgba(110,180,50,.95)',4); }, doudou(c,f){ ears(c,f,'rgba(240,235,225,.98)'); line(c,f.x-f.r*0.8,f.y+f.r*0.4,f.x-f.r*1.5,f.y-f.r*0.2+4*sin(T()*14),'rgba(240,235,225,.98)',5); },
    minion(c,f){ ring(c,f.x,f.y-f.r-4,f.r*0.6,'rgba(120,255,225,.85)',2); wing(c,f,'90,225,200',.5,f.r*1.6,0.15*sin(T()*9)); }, paperman(c,f){ slip(c,f.x,f.y,0.12*sin(T()*8),f.r*2.3,f.r*2.7,.9,'70,130,60'); } };

  function gun(c,f,a,L,col){ at(c,f.x,f.y,a,()=>{ poly(c,[[f.r*0.55,-3.6],[f.r+L,-2.6],[f.r+L,2.6],[f.r*0.55,3.6]],rgba(col,.98),'rgba(15,17,24,.95)',1.3); poly(c,[[f.r+L-5,-4.2],[f.r+L,-4.2],[f.r+L,4.2],[f.r+L-5,4.2]],rgba(col,.98),'rgba(15,17,24,.95)',1.2); }); }
  // 左轮：侧面画。枪口朝左时上下翻过来，握把永远朝下
  function revolver(c,x,y,a,k){ at(c,x,y,a,()=>{ c.scale(k,cos(a)<0?-k:k); const st='92,98,116', dk='rgba(18,20,28,.95)';
    poly(c,[[-6,0],[-1,1],[-3,12],[-10,11]],'rgba(122,78,46,1)',dk,1);                                   // 木握把
    c.strokeStyle=rgba(st,1); c.lineWidth=1.4; c.beginPath(); c.arc(1.5,3.2,2.8,0,PI); c.stroke();          // 扳机护圈
    poly(c,[[-7,-4],[8,-4],[8,1.5],[-6,1.5]],rgba(st,1),dk,1);                                             // 枪身
    poly(c,[[8,-4],[19,-4],[19,-1],[8,-1]],rgba('150,158,178',1),dk,1); line(c,17.5,-4,17.5,-5.8,rgba(st,1),1.4);     // 短枪管、准星
    c.fillStyle='rgba(168,176,196,1)'; c.strokeStyle=dk; c.lineWidth=1; c.beginPath(); c.ellipse(2.5,-1.2,4.2,3.9,0,0,TAU); c.fill(); c.stroke(); for(let i=-1;i<2;i++) line(c,-0.6,-1.2+i*2.2,5.6,-1.2+i*2.2,'rgba(60,64,80,.9)',0.9);    // 转轮
    line(c,-6,-4,-8.5,-7.5,rgba(st,1),2); }); }                                                          // 击锤
  // 狙击枪：枪托、瞄准镜、细长枪管
  function rifle(c,x,y,a,k){ at(c,x,y,a,()=>{ c.scale(k,cos(a)<0?-k:k); const dk='rgba(18,20,28,.95)', bd='rgba(74,82,70,1)';
    poly(c,[[-20,-2],[-8,-2.5],[-8,2],[-13,3],[-20,7]],bd,dk,1); poly(c,[[-8,-3],[14,-3],[16,1.5],[-8,2.5]],bd,dk,1); poly(c,[[-6,2],[-2,2],[-4,9],[-8,8]],bd,dk,1);
    poly(c,[[2,2],[6,2],[5.5,7.5],[2,7.5]],'rgba(45,48,58,1)',dk,0.9); line(c,14,-1.4,42,-1.4,'rgba(120,128,146,1)',2); line(c,40,-1.4,45,-1.4,'rgba(60,66,82,1)',3.4);
    poly(c,[[-4,-8],[9,-8],[9,-5],[-4,-5]],'rgba(38,42,54,1)',dk,1); disc(c,9,-6.5,1.8,'rgba(255,110,110,1)'); line(c,0,-5,0,-3,dk,1.4); line(c,6,-5,6,-3,dk,1.4); }); }
  function vine(c,x0,y0,x1,y1,al,sd){ const dx=x1-x0, dy=y1-y0, d=Math.hypot(dx,dy)||1, n=max(4,Math.round(d/9)); c.strokeStyle=rgba('70,135,225',al); c.lineWidth=3; c.beginPath(); const P=[]; for(let i=0;i<=n;i++){ const u=i/n, j=sin(u*8+T()*4+sd)*min(7,d*0.12)*sin(u*PI); P.push([x0+dx*u-dy/d*j,y0+dy*u+dx/d*j]); i?c.lineTo(P[i][0],P[i][1]):c.moveTo(P[i][0],P[i][1]); } c.stroke();
    const g=Math.atan2(dy,dx); for(let i=2;i<P.length;i+=3) at(c,P[i][0],P[i][1],g+(i%2?0.9:-0.9),()=>{ c.fillStyle=rgba('150,205,255',al); c.beginPath(); c.ellipse(5,0,5,2.3,0,0,TAU); c.fill(); }); }
  function dragon(c,P,w,al){ if(P.length<2) return; c.lineCap='round'; for(let i=1;i<P.length;i++){ const u=i/(P.length-1); line(c,P[i-1][0],P[i-1][1],P[i][0],P[i][1],rgba('70,25,110',al),w*(0.35+u*0.9)); line(c,P[i-1][0],P[i-1][1],P[i][0],P[i][1],rgba('185,110,240',al*0.8),w*(0.12+u*0.35)); } c.lineCap='butt';
    const h=P[P.length-1], b=P[P.length-2], a=Math.atan2(h[1]-b[1],h[0]-b[0]); at(c,h[0],h[1],a,()=>{ poly(c,[[w*1.7,0],[0,-w],[-w*0.6,0],[0,w]],rgba('60,20,95',al),rgba('205,140,255',al),1.1); for(const k of [-1,1]) line(c,0,k*w*0.7,-w*1.7,k*w*1.5,rgba('215,165,255',al),1.6); disc(c,w*0.35,-w*0.3,1.3,rgba('255,90,90',al)); }); }

  /* ---------- 每帧开头：对比上一帧，找出新发生的事 ---------- */
  const rec=f=>{ let o=seen.get(f); if(!o){ o={hp:f.hp+f.shield, alive:true, trail:[], a:f.team==='L'?0:PI, tt:0}; seen.set(f,o); } return o; };
  function reset(){ parts=[]; strikes=[]; seen=new WeakMap(); exSeen=new WeakMap(); seed=1; }
  const colOf=f=>HCOL[f.c.skill.type] || (SKILLS[f.c.skill.type]||{}).beamColor || hexRgb(f.c.color);
  function hitFx(f,o){ const k=f.sk, ty=f.c.skill.type, s=f.c.skill;
    if(k.beam && k.beam!==o.beam){ const b=k.beam; let kind=HIT[ty]||'beam', col=colOf(f), ex=null;
      if(ty==='elements'){ kind=['flame','bolt','ghost'][b.el||0]; col=['255,120,60','255,235,110','170,120,255'][b.el||0]; }
      else if(ty==='demonBuddha'){ kind=k.demon?'claw':'punch'; col=k.demon?'220,50,70':'255,220,130'; }
      else if(ty==='fortune' && k.slash>0) kind='bigslash';
      else if(ty==='mecha' && !k.had) kind='punch';
      else if(ty==='verityGift' && f.sk.horror){ kind='claw'; col='255,120,90'; }
      if(ty==='blink') strike(kind,b.x,b.y,f.x,f.y,col); else strike(kind,f.x,f.y,b.x,b.y,col,ex); }
    o.beam=k.beam;
    if(k.ray && k.ray!==o.ray){ if(ty==='sixtySeven'){ const a=k.ray.a||0, L=k.ray.len||Math.max(W,H)*4; strike('sixtySeven',f.x,f.y,f.x+cos(a)*L,f.y+sin(a)*L,'255,225,130',{w:(s.beamW||8)*3}); } else strike(ty==='groupChat'?'bigslash':'beam',f.x,f.y,k.ray.x,k.ray.y,ty==='groupChat'?'255,150,80':'255,235,170'); o.ray=k.ray; }
    if(ty==='revolver'){ if(o.kt!==undefined && k.t>o.kt+0.1){ const g=o.a+0.45, q=f.r/21, x=f.x+cos(g)*(f.r+5)+cos(o.a)*20*q, y=f.y+sin(g)*(f.r+5)+sin(o.a)*20*q; strike('muzzle',x,y,x+cos(o.a)*9,y+sin(o.a)*9,'255,190,90'); } o.kt=k.t; }
    if(ty==='snipe'){ if(k.shot && k.shot!==o.shot){ strike('tracer',f.x,f.y,k.shot.x,k.shot.y,'255,235,200'); } o.shot=k.shot; }
    if(ty==='prophet'){ if(k.ctr && k.ctr!==o.ctr) strike('knife',f.x,f.y,k.ctr.x,k.ctr.y,'150,235,255'); o.ctr=k.ctr; }
    if(ty==='skySplit'){ if(k.flash && k.flash!==o.flash){ strike('sky',k.flash.x,k.flash.y,k.flash.x+cos(Math.atan2(k.flash.ey-k.flash.y,k.flash.ex-k.flash.x))*1100,k.flash.y+sin(Math.atan2(k.flash.ey-k.flash.y,k.flash.ex-k.flash.x))*1100,'255,228,150',{w:s.width}); } o.flash=k.flash; }
    if(ty==='mecha'){ if(o.had && !k.had) burst(f.x,f.y,16,190,'150,160,180',4,0.7,4); o.had=k.had; } }
  function sync(){
    const now=T(); let dt=now-last; if(last<0 || dt<0 || dt>1.5){ reset(); dt=0; } last=now; if(dt<=0) return;
    for(const p of parts){ p.t+=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; const q=Math.pow(0.06,dt); p.vx*=q; p.vy*=q; } parts=parts.filter(p=>p.t<p.life);
    for(const s of strikes) s.t+=dt; strikes=strikes.filter(s=>s.t<s.dur);
    for(const f of fighters){ const o=rec(f), al=f.alive();
      if(o.alive && !al){ o.fell=now; if(window.SFX && !f.isSummon) SFX.play('down',0.8,f.x/W); burst(f.x,f.y,14,170,hexRgb(f.c.color),4,0.6,4); burst(f.x,f.y,8,60,'150,155,170',7,0.7,2); }
      if(!o.alive && al) burst(f.x,f.y,14,130,G,2.6,0.6,1);
      o.alive=al; if(!al){ o.hp=f.hp+f.shield; continue; }
      let e=null, bd=1e9; for(const u of fighters) if(u.team!==f.team && u.alive()){ const d=(u.x-f.x)*(u.x-f.x)+(u.y-f.y)*(u.y-f.y); if(d<bd){ bd=d; e=u; } }
      if(e){ let d=Math.atan2(e.y-f.y,e.x-f.x)-o.a; while(d>PI) d-=TAU; while(d<-PI) d+=TAU; o.a+=d*min(1,dt*12); }       // 武器慢慢转向最近的敌人
      const h=f.hp+f.shield, lost=o.hp-h; o.hp=h;
      if(lost>0 && window.SFX){ o.hurt=(o.hurt||0)+lost; if(o.hurt>=Math.max(3,f.maxHp*0.015)){ SFX.hit(o.hurt/f.maxHp, f.shield>0, f.x/W); o.hurt=0; } }      // 灼烧这种一点点掉的，攒够一下再响
      if(lost>=3){ const n=min(9,3+Math.round(lost/7)), g=e?Math.atan2(f.y-e.y,f.x-e.x):0, col=f.shield>0?'255,215,130':'255,150,110'; for(let i=0;i<n;i++){ const q=g+(rnd()-0.5)*1.9, v=90+rnd()*150; puff(f.x+cos(q)*f.r*0.7,f.y+sin(q)*f.r*0.7,cos(q)*v,sin(q)*v,0.22+rnd()*0.22,2.4+min(2,lost/30),col,1); } }
      else if(lost<=-f.maxHp*0.05) for(let i=0;i<5;i++) puff(f.x+(rnd()-0.5)*f.r*1.8,f.y+(rnd()-0.3)*f.r,0,-45-rnd()*30,0.7,3,'120,235,150',3);
      o.tt+=dt; if(o.tt>0.035){ o.tt=0; o.trail.push([f.x,f.y]); if(o.trail.length>7) o.trail.shift(); }
      hitFx(f,o); }
    for(const ex of explosions) if(!exSeen.has(ex)){ let col='255,150,70', lo=false; for(const f of fighters) if(Math.hypot(f.x-ex.x,f.y-ex.y)<5 && ['nova','eternal','alchemy','aura','mecha','enshrine'].includes(f.c.skill.type)) col=f.c.skill.type==='mecha'?'255,160,70':hexRgb(f.c.color);
      if(col==='255,150,70') lo=fighters.some(f=>f.c.skill.type==='projectileAoe'); exSeen.set(ex,{col,lo,sd:rnd()*100}); if(window.SFX) SFX.play('boom',min(1,0.35+ex.r/160),ex.x/W); burst(ex.x,ex.y,12,ex.r*3.2,col,3,0.45,1); burst(ex.x,ex.y,4,ex.r,'120,110,110',8,0.6,2); }
  }
  /* ---------- 给引擎调用的几个入口 ---------- */
  function back(c,f){ const ty=f.c.skill.type, o=rec(f), s=f.c.skill; if(f.downT>0) return; c.save();
    if(ty==='mecha' && f.sk.on!==undefined){ if(f.sk.had && f.shield>0) o.front=mech(c,f,o.a,o,1,false,f.shield/f.maxShield); else if(f.sk.on && !f.sk.had){ const p=1-max(0,f.sk.build)/s.rebuild; o.front=mech(c,f,o.a,o,0.12+0.5*p,true,1); } else o.front=null; }
    const fn=IDBACK[f.c.id]||BACK[ty]; if(fn) fn(c,f,s,o.a); c.restore(); }
  function front(c,f){ const o=rec(f); if(f.downT>0) return; c.save(); if(o.front){ o.front(); o.front=null; } const fn=FRONT[f.c.skill.type]; if(fn) fn(c,f,f.c.skill,o.a); c.restore(); }
  function over(c){ c.save(); for(const s of strikes){ const p=s.t/s.dur; STRIKE[s.k](c,s,p,p<0.35?1:1-(p-0.35)/0.65); } for(const p of parts) drawPart(c,p); c.restore(); }
  function explosion(c,ex){ const p=ex.t/ex.max, i=exSeen.get(ex)||{col:'255,150,70',sd:1}, q=ease(p), al=1-p; c.save(); disc(c,ex.x,ex.y,ex.r*q,rgba(i.col,.3*al)); ring(c,ex.x,ex.y,ex.r*q,rgba(i.col,.95*al),6*al+1); ring(c,ex.x,ex.y,ex.r*q*0.7,rgba('255,245,215',.8*al),3*al+0.5);
    if(i.lo) lotus(c,ex.x,ex.y,ex.r*0.62*q,i.sd+p,al); else for(let k=0;k<9;k++){ const g=i.sd+k*0.698; flame(c,ex.x+cos(g)*ex.r*q*0.35,ex.y+sin(g)*ex.r*q*0.35,g,ex.r*0.55*q,ex.r*0.09,i.col,al*0.9); } c.restore(); }
  function meteor(c,m){ if(m.warn>0){ const p=1-m.warn/0.9; ring(c,m.x,m.y,m.range,rgba('255,170,80',.35+0.4*p),2.4); ring(c,m.x,m.y,m.range*p,rgba('255,120,60',.5),2); disc(c,m.x,m.y,m.range*p,rgba('255,120,60',.07)); const x=m.x+(1-p)*90, y=m.y-(1-p)*260; for(let i=0;i<4;i++) flame(c,x+(i-1.5)*7,y,-PI/2+0.33,40+hs(i,Math.floor(T()*20))*18,8,'255,130,50',.8); at(c,x,y,T()*3,()=>poly(c,[[-17,-7],[-6,-18],[11,-15],[19,-1],[10,16],[-9,17],[-19,6]],'rgba(115,72,46,1)','rgba(255,180,100,.95)',2)); }
    else { const p=max(0,m.flash/0.3); disc(c,m.x,m.y,m.range*(1-0.12*p),rgba('255,150,70',.35*p)); ring(c,m.x,m.y,m.range*(1-0.12*p),rgba('255,225,140',p),5); for(let i=0;i<10;i++){ const g=i*TAU/10+0.2, L=m.range*(0.5+hs(i,1)*0.45); c.strokeStyle=rgba('70,40,25',p); c.lineWidth=3; c.beginPath(); c.moveTo(m.x,m.y); c.lineTo(m.x+cos(g+0.15)*L*0.5,m.y+sin(g+0.15)*L*0.5); c.lineTo(m.x+cos(g)*L,m.y+sin(g)*L); c.stroke(); } } }
  function bullet(c,b){ const m=Math.hypot(b.vx,b.vy)||1, ux=b.vx/m, uy=b.vy/m, own=fighters.find(f=>f.team===b.team && (f.c.skill.type==='cellRanged'||f.c.skill.type==='rapidCast'||f.c.skill.type==='revolver'||f.c.skill.type==='turretShot')), ty=own?own.c.skill.type:'';
    if(ty==='cellRanged'){ disc(c,b.x,b.y,6,'rgba(95,130,240,.75)'); ring(c,b.x,b.y,6,'rgba(180,200,255,.95)',1.3); disc(c,b.x+1,b.y,2.2,'rgba(30,40,110,.95)'); return; }
    if(ty==='rapidCast'){ line(c,b.x-ux*22,b.y-uy*22,b.x,b.y,'rgba(190,140,255,.45)',6); star(c,b.x,b.y,8,'215,185,255',1,T()*9,4); disc(c,b.x,b.y,3,'#fff'); return; }
    const col=ty==='turretShot'?'120,225,255':'255,205,90'; line(c,b.x-ux*18,b.y-uy*18,b.x,b.y,rgba(col,.4),4.5); line(c,b.x-ux*9,b.y-uy*9,b.x,b.y,rgba(col,.95),3); disc(c,b.x,b.y,2.8,'rgba(255,250,225,1)'); }
  // 从角度 a 往 b 转，k 是转了多少（0 到 1）
  function turn(a,b,k){ let d=b-a; while(d>PI) d-=TAU; while(d<-PI) d+=TAU; return a+d*k*k*(3-2*k); }
  // 飞剑：从环绕的位置出发并进真正的路线，剑尖一直对着敌人。身后拖着剑光，剑尖劈开两道气流
  function flyingSword(c,s){ const va=Math.atan2(s.vy,s.vx), age=1.8-s.life, k=s.ox===undefined?0:max(0,1-age/s.oT), e=k*k*(3-2*k), x=s.x+s.ox*e, y=s.y+s.oy*e;
    const tg=k>0?nearestEnemyPoint(s.x,s.y,s.team):null, a=tg?turn(va,Math.atan2(tg.y-y,tg.x-x),min(1,k*3)):va, L=min(1,age/0.1), T0=T();
    at(c,x,y,a,()=>{
      const g=c.createLinearGradient(-78*L-10,0,12,0); g.addColorStop(0,'rgba(95,180,240,0)'); g.addColorStop(0.65,'rgba(130,210,255,.38)'); g.addColorStop(1,'rgba(235,250,255,.9)');
      c.fillStyle=g; c.beginPath(); c.moveTo(14,-3.4); c.lineTo(-78*L-10,0); c.lineTo(14,3.4); c.closePath(); c.fill();                    // 剑光
      c.lineCap='round'; for(const d of [-1,1]){ c.strokeStyle='rgba(215,240,255,'+(0.75*L)+')'; c.lineWidth=1.7; c.beginPath(); c.moveTo(23,0); c.quadraticCurveTo(8,d*4,-14*L,d*11); c.stroke();      // 剑尖劈开的气流
        for(let i=0;i<2;i++){ const u=(T0*7+i*0.5+(d>0?0.25:0)+s.life)%1; c.strokeStyle='rgba(200,232,255,'+(0.55*(1-u)*L)+')'; c.lineWidth=1.2; c.beginPath(); c.moveTo(-10-u*46,d*(8+u*5)); c.lineTo(-26-u*46,d*(9+u*6)); c.stroke(); } }      // 往后飘的风丝
      c.lineCap='butt'; });
    sword(c,x,y,a,34,'95,180,240',1); }
  function swing(c,f,s){ const R=f.r+s.reach, a0=f.sk.aim-s.arc/2, p=f.sk.swingProg, cur=a0+s.arc*p, al=p<0.6?1:1-(p-0.6)/0.4*0.6; c.save(); c.fillStyle=rgba('140,225,120',.3*al); c.beginPath(); c.arc(f.x,f.y,R,a0,cur); c.arc(f.x,f.y,R*0.55,cur,a0,true); c.closePath(); c.fill(); ring(c,f.x,f.y,R,rgba('220,255,205',al),3,max(a0,cur-0.9),cur); sword(c,f.x+cos(cur)*(R*0.58),f.y+sin(cur)*(R*0.58),cur,R*0.95,'120,210,100',1); c.restore(); }
  return { element, sync, back, front, over, explosion, meteor, bullet, turn, flyingSword, swing, sword, chain, vine, bolt, beam, dragon, lotus, rune, star, spear, tentacle, reset, HIT, BACK, FRONT, fell:f=>{ const o=seen.get(f); return !o || o.alive ? 1e9 : (o.fell||0); }, count:()=>[strikes.length,parts.length] };
})();
