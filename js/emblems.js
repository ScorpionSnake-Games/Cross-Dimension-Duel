// js/emblems.js —— 角色图腾：每个主角一个独有符号，视频里一眼认出谁是谁
// 每个函数在球心 (0,0) 绘制，半径参数 r 已缩放好；调用方负责 translate 和描边色
const EMBLEMS = {
  // 基石：方岩
  rock(c,r){ c.beginPath(); c.rect(-r*.55,-r*.5,r*1.1,r); c.fill(); },
  // 苏铭：烛火
  candle(c,r){ c.fillRect(-r*.24,-r*.05,r*.48,r*.95); c.fillRect(-r*.6,r*.78,r*1.2,r*.18);
    c.beginPath(); c.moveTo(0,-r); c.quadraticCurveTo(r*.42,-r*.38,0,-r*.14); c.quadraticCurveTo(-r*.42,-r*.38,0,-r); c.fill(); },
  // 石昊：他我（两个交叠的圆，一虚一实）
  twin(c,r){ c.beginPath(); c.arc(-r*.28,0,r*.52,0,6.283); c.fill(); c.beginPath(); c.arc(r*.36,0,r*.55,0,6.283); c.stroke(); },
  // 林雷：地火水风四系（方块、三角、水滴、风旋）
  elements(c,r){ const k=r*.52, q=r*.36;
    c.fillRect(-k-q,-k-q,q*2,q*2);
    c.beginPath(); c.moveTo(k,-k-q*1.2); c.lineTo(k+q*1.15,-k+q); c.lineTo(k-q*1.15,-k+q); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-k,k-q*1.4); c.quadraticCurveTo(-k+q*1.7,k+q*1.1,-k,k+q*1.1); c.quadraticCurveTo(-k-q*1.7,k+q*1.1,-k,k-q*1.4); c.fill();
    c.beginPath(); c.arc(k,k,q,0.4,5.2); c.stroke(); c.beginPath(); c.arc(k,k,q*.4,0,6.283); c.fill(); },
  // 纪宁：六剑环
  sword(c,r){ for(let i=0;i<6;i++){ const a=i*Math.PI/3;
    c.beginPath(); c.moveTo(Math.cos(a)*r*.3,Math.sin(a)*r*.3);
    c.lineTo(Math.cos(a)*r,Math.sin(a)*r); c.stroke(); } },
  // 萧炎：火焰
  flame(c,r){ c.beginPath(); c.moveTo(0,-r);
    c.quadraticCurveTo(r*.75,-r*.1, 0,r*.85);
    c.quadraticCurveTo(-r*.75,-r*.1, 0,-r); c.fill(); },
  // 韩立：重剑
  blade(c,r){ c.beginPath(); c.moveTo(0,-r); c.lineTo(r*.3,-r*.2);
    c.lineTo(r*.16,r*.9); c.lineTo(-r*.16,r*.9); c.lineTo(-r*.3,-r*.2); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-r*.6,-r*.15); c.lineTo(r*.6,-r*.15); c.stroke(); },
  // 石昊：太阳
  sun(c,r){ c.beginPath(); c.arc(0,0,r*.45,0,6.283); c.fill();
    for(let i=0;i<8;i++){ const a=i*Math.PI/4; c.beginPath();
      c.moveTo(Math.cos(a)*r*.62,Math.sin(a)*r*.62);
      c.lineTo(Math.cos(a)*r,Math.sin(a)*r); c.stroke(); } },
  // 唐三：蓝银草（缠绕藤蔓）
  silk(c,r){ for(const s of [-1,1]){ c.beginPath(); c.moveTo(0,-r);
    c.bezierCurveTo(s*r,-r*.4, -s*r,r*.4, 0,r); c.stroke(); } },
  // 罗峰：爆星
  starburst(c,r){ c.beginPath();
    for(let i=0;i<10;i++){ const a=i*Math.PI/5, rr=i%2? r*.36:r;
      i? c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr) : c.moveTo(Math.cos(a)*rr,Math.sin(a)*rr); }
    c.closePath(); c.fill(); },
  // 克莱恩：左轮弹巢
  gun(c,r){ c.beginPath(); c.arc(0,0,r*.85,0,6.283); c.stroke();
    for(let i=0;i<6;i++){ const a=i*Math.PI/3; c.beginPath();
      c.arc(Math.cos(a)*r*.5,Math.sin(a)*r*.5,r*.2,0,6.283); c.fill(); } },
  // 磐岳：岩盾（六边形）
  shield(c,r){ c.beginPath();
    for(let i=0;i<6;i++){ const a=i*Math.PI/3-Math.PI/2;
      i? c.lineTo(Math.cos(a)*r,Math.sin(a)*r) : c.moveTo(Math.cos(a)*r,Math.sin(a)*r); }
    c.closePath(); c.fill(); },
  // 赵千夜：獠牙
  fang(c,r){ for(const s of [-1,1]){ c.beginPath();
    c.moveTo(s*r*.5,-r*.6); c.lineTo(s*r*.2,r*.9); c.lineTo(s*r*.75,-r*.1); c.closePath(); c.fill(); } },
  // 林雷：闪电
  bolt(c,r){ c.beginPath(); c.moveTo(r*.25,-r); c.lineTo(-r*.4,r*.1);
    c.lineTo(r*.05,r*.1); c.lineTo(-r*.25,r); c.lineTo(r*.45,-r*.15);
    c.lineTo(0,-r*.15); c.closePath(); c.fill(); },
  // 方里：直死魔眼
  eye(c,r){ c.beginPath(); c.moveTo(-r,0); c.quadraticCurveTo(0,-r*.85,r,0);
    c.quadraticCurveTo(0,r*.85,-r,0); c.stroke();
    c.beginPath(); c.arc(0,0,r*.32,0,6.283); c.fill(); },
  // 叶凡：圣体（同心环）
  orb(c,r){ c.beginPath(); c.arc(0,0,r*.4,0,6.283); c.fill();
    c.beginPath(); c.arc(0,0,r*.75,0,6.283); c.stroke(); },
  // 秦牧：牧灵（叶）
  leaf(c,r){ c.beginPath(); c.moveTo(0,-r);
    c.quadraticCurveTo(r*.8,0, 0,r); c.quadraticCurveTo(-r*.8,0, 0,-r); c.fill();
    c.beginPath(); c.moveTo(0,-r); c.lineTo(0,r); c.stroke(); },
  // 王林：逆天箭
  arrow(c,r){ c.beginPath(); c.moveTo(0,-r); c.lineTo(r*.55,-r*.15);
    c.lineTo(r*.2,-r*.15); c.lineTo(r*.2,r); c.lineTo(-r*.2,r);
    c.lineTo(-r*.2,-r*.15); c.lineTo(-r*.55,-r*.15); c.closePath(); c.fill(); },
  // 古尘沙：符诏
  talisman(c,r){ c.beginPath(); c.rect(-r*.5,-r,r,r*2); c.stroke();
    c.beginPath(); c.moveTo(-r*.25,-r*.45); c.lineTo(r*.25,-r*.45);
    c.moveTo(0,-r*.45); c.lineTo(0,r*.5);
    c.moveTo(-r*.3,r*.5); c.lineTo(r*.3,r*.5); c.stroke(); },
  // 陆离：龙鳞
  dragon(c,r){ for(let i=0;i<3;i++){ c.beginPath();
    c.arc(0,r*.5-i*r*.5, r*.55, Math.PI, 0); c.stroke(); } },
  // 李七夜：不死（骷冠）
  skull(c,r){ c.beginPath(); c.arc(0,-r*.15,r*.62,Math.PI,0); c.fill();
    c.beginPath(); c.rect(-r*.45,-r*.15,r*.9,r*.55); c.fill();
    c.fillStyle='rgba(0,0,0,.75)';
    c.beginPath(); c.arc(-r*.22,-r*.2,r*.15,0,6.283); c.fill();
    c.beginPath(); c.arc(r*.22,-r*.2,r*.15,0,6.283); c.fill(); },
  // 时宇：兽爪
  paw(c,r){ c.beginPath(); c.arc(0,r*.3,r*.45,0,6.283); c.fill();
    for(let i=0;i<3;i++){ const a=-Math.PI/2+(i-1)*0.6;
      c.beginPath(); c.arc(Math.cos(a)*r*.6,Math.sin(a)*r*.6,r*.2,0,6.283); c.fill(); } },
  // 张衍：反震（对镜三角）
  mirror(c,r){ c.beginPath(); c.moveTo(0,-r); c.lineTo(r*.8,r*.1); c.lineTo(-r*.8,r*.1); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(0,r); c.lineTo(r*.8,-r*.1); c.lineTo(-r*.8,-r*.1); c.closePath(); c.stroke(); },
  // 苏铭：魔印
  rune(c,r){ c.beginPath(); c.arc(0,0,r*.8,0,6.283); c.stroke();
    c.beginPath(); c.moveTo(-r*.45,-r*.45); c.lineTo(r*.45,r*.45);
    c.moveTo(r*.45,-r*.45); c.lineTo(-r*.45,r*.45); c.stroke();
    c.beginPath(); c.arc(0,0,r*.22,0,6.283); c.fill(); },
  // 江南：教主冠
  crown(c,r){ c.beginPath(); c.moveTo(-r,r*.5); c.lineTo(-r*.7,-r*.6);
    c.lineTo(-r*.3,r*.05); c.lineTo(0,-r*.85); c.lineTo(r*.3,r*.05);
    c.lineTo(r*.7,-r*.6); c.lineTo(r,r*.5); c.closePath(); c.fill(); },
  // 方寒：永生（无限符）
  infinity(c,r){ c.beginPath(); c.arc(-r*.42,0,r*.42,0,6.283); c.stroke();
    c.beginPath(); c.arc(r*.42,0,r*.42,0,6.283); c.stroke(); },
  // 李越：时钟
  clock(c,r){ c.beginPath(); c.arc(0,0,r*.85,0,6.283); c.stroke();
    c.beginPath(); c.moveTo(0,0); c.lineTo(0,-r*.6);
    c.moveTo(0,0); c.lineTo(r*.45,r*.2); c.stroke(); },
  // 古月方源：春秋蝉
  cicada(c,r){ c.beginPath(); c.ellipse(0,r*.1,r*.32,r*.75,0,0,6.283); c.fill();
    for(const s of [-1,1]){ c.beginPath();
      c.ellipse(s*r*.5,-r*.05,r*.25,r*.6,s*0.5,0,6.283); c.stroke(); }
    c.beginPath(); c.arc(0,-r*.7,r*.22,0,6.283); c.fill(); },
  // 细胞博士：有丝分裂——两个正在分开的细胞，各带细胞核
  cell(c,r){ for(const s of [-1,1]){
    c.beginPath(); c.arc(s*r*.42,0,r*.55,0,6.283); c.stroke();   // 细胞膜
    c.beginPath(); c.arc(s*r*.42,0,r*.2,0,6.283); c.fill(); } }, // 细胞核
  // 孟浩：封印符——方框里一个叉
  seal(c,r){ c.beginPath(); c.rect(-r*.75,-r*.75,r*1.5,r*1.5); c.stroke();
    c.beginPath(); c.moveTo(-r*.45,-r*.45); c.lineTo(r*.45,r*.45);
    c.moveTo(r*.45,-r*.45); c.lineTo(-r*.45,r*.45); c.stroke(); },
  // 宁缺：弓与箭
  bow(c,r){ c.beginPath(); c.arc(-r*.25,0,r*.9,-Math.PI/2.6,Math.PI/2.6); c.stroke();
    c.beginPath(); c.moveTo(-r*.85,0); c.lineTo(r*.95,0); c.stroke();
    c.beginPath(); c.moveTo(r*.95,0); c.lineTo(r*.55,-r*.28); c.lineTo(r*.55,r*.28); c.closePath(); c.fill(); },
  // 林动：吞噬漩涡
  vortex(c,r){ for(let k=0;k<3;k++){ const a0=k*2.094; c.beginPath();
      for(let i=0;i<=10;i++){ const t=i/10, a=a0+t*2.6, rr=r*(0.15+0.85*t);
        i? c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr) : c.moveTo(Math.cos(a)*rr,Math.sin(a)*rr); }
      c.stroke(); } },
  // 白小纯：丹炉
  cauldron(c,r){ c.beginPath(); c.arc(0,r*.05,r*.68,0,Math.PI); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-r*.9,r*.05); c.lineTo(r*.9,r*.05); c.stroke();
    c.beginPath(); c.moveTo(-r*.4,r*.6); c.lineTo(-r*.55,r*.95); c.moveTo(r*.4,r*.6); c.lineTo(r*.55,r*.95); c.stroke();
    c.beginPath(); c.arc(0,-r*.5,r*.22,0,6.283); c.fill(); },
  // 李火旺：三道伤痕
  scar(c,r){ for(const k of [-1,0,1]){ c.beginPath();
      c.moveTo(k*r*.5-r*.25,-r*.85); c.lineTo(k*r*.5+r*.25,r*.85); c.stroke(); } },
  // 陈平安：养剑葫
  gourd(c,r){ c.beginPath(); c.arc(0,r*.38,r*.56,0,6.283); c.fill();
    c.beginPath(); c.arc(0,-r*.38,r*.36,0,6.283); c.fill();
    c.beginPath(); c.moveTo(0,-r*.7); c.lineTo(0,-r); c.stroke(); },
  /* ---------- 第二弹 ---------- */
  // 韩东：牢笼栅栏
  bars(c,r){ c.beginPath(); c.rect(-r*.8,-r*.8,r*1.6,r*1.6); c.stroke();
    for(const k of [-.4,0,.4]){ c.beginPath(); c.moveTo(k*r,-r*.8); c.lineTo(k*r,r*.8); c.stroke(); } },
  // 高文：炮台
  tower(c,r){ c.beginPath(); c.rect(-r*.5,-r*.1,r,r*.9); c.fill();
    c.beginPath(); c.moveTo(-r*.75,-r*.1); c.lineTo(0,-r*.95); c.lineTo(r*.75,-r*.1); c.closePath(); c.fill(); },
  // 陈长生：三把下落的剑
  swords3(c,r){ for(const k of [-.55,0,.55]){ c.beginPath(); c.moveTo(k*r,-r*.9); c.lineTo(k*r,r*.75); c.stroke();
      c.beginPath(); c.moveTo(k*r-r*.18,-r*.45); c.lineTo(k*r+r*.18,-r*.45); c.stroke(); } },
  // 楚风：断开的锁链
  chain(c,r){ c.beginPath(); c.ellipse(-r*.42,0,r*.42,r*.26,0,0,6.283); c.stroke();
    c.beginPath(); c.ellipse(r*.42,0,r*.42,r*.26,0,0.9,5.4); c.stroke(); },
  // 张若尘：沙漏
  hourglass(c,r){ c.beginPath(); c.moveTo(-r*.6,-r*.85); c.lineTo(r*.6,-r*.85); c.lineTo(-r*.6,r*.85); c.lineTo(r*.6,r*.85); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(-r*.3,r*.85); c.lineTo(0,r*.3); c.lineTo(r*.3,r*.85); c.closePath(); c.fill(); },
  // 莫凡：三系三点
  tri(c,r){ for(let i=0;i<3;i++){ const a=-1.571+i*2.094; c.beginPath(); c.arc(Math.cos(a)*r*.6,Math.sin(a)*r*.6,r*.3,0,6.283); c.fill(); } },
  // 秦羽：流星泪
  tear(c,r){ c.beginPath(); c.moveTo(0,-r); c.quadraticCurveTo(r*.8,r*.2,0,r*.85); c.quadraticCurveTo(-r*.8,r*.2,0,-r); c.stroke();
    c.beginPath(); c.arc(0,r*.3,r*.22,0,6.283); c.fill(); },
  // 滕青山：拳劲（三道同心弧）
  fist(c,r){ for(const k of [.35,.65,.95]){ c.beginPath(); c.arc(-r*.5,0,r*k,-0.9,0.9); c.stroke(); } },
  // 东伯雪鹰：雪花
  snow(c,r){ for(let i=0;i<3;i++){ const a=i*1.047; c.beginPath();
      c.moveTo(-Math.cos(a)*r,-Math.sin(a)*r); c.lineTo(Math.cos(a)*r,Math.sin(a)*r); c.stroke(); } },
  // 辰南：墓碑
  tomb(c,r){ c.beginPath(); c.moveTo(-r*.55,r*.85); c.lineTo(-r*.55,-r*.3); c.arc(0,-r*.3,r*.55,Math.PI,0); c.lineTo(r*.55,r*.85); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(0,-r*.35); c.lineTo(0,r*.35); c.moveTo(-r*.25,-r*.1); c.lineTo(r*.25,-r*.1); c.stroke(); },
  // 张小凡：烧火棍
  stick(c,r){ c.beginPath(); c.moveTo(-r*.55,r*.85); c.lineTo(r*.4,-r*.6); c.stroke();
    c.beginPath(); c.arc(r*.52,-r*.72,r*.24,0,6.283); c.fill(); },
  // 许七安：铜钱
  coin(c,r){ c.beginPath(); c.arc(0,0,r*.85,0,6.283); c.stroke(); c.beginPath(); c.rect(-r*.28,-r*.28,r*.56,r*.56); c.stroke(); },
  // 周元：天元笔
  brush(c,r){ c.beginPath(); c.moveTo(r*.65,-r*.85); c.lineTo(-r*.2,r*.25); c.stroke();
    c.beginPath(); c.moveTo(-r*.2,r*.25); c.lineTo(-r*.7,r*.9); c.lineTo(-r*.02,r*.48); c.closePath(); c.fill(); },
  // 林铭：长枪
  spear(c,r){ c.beginPath(); c.moveTo(0,r*.95); c.lineTo(0,-r*.35); c.stroke();
    c.beginPath(); c.moveTo(0,-r); c.lineTo(r*.3,-r*.3); c.lineTo(-r*.3,-r*.3); c.closePath(); c.fill(); },
  // 杜维：郁金香
  tulip(c,r){ c.beginPath(); c.moveTo(-r*.5,-r*.75); c.quadraticCurveTo(-r*.6,r*.2,0,r*.2); c.quadraticCurveTo(r*.6,r*.2,r*.5,-r*.75);
    c.lineTo(r*.2,-r*.35); c.lineTo(0,-r*.8); c.lineTo(-r*.2,-r*.35); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(0,r*.2); c.lineTo(0,r*.95); c.stroke(); },
  // 吕树：小树
  tree(c,r){ c.beginPath(); c.arc(0,-r*.3,r*.6,0,6.283); c.fill(); c.beginPath(); c.moveTo(0,r*.2); c.lineTo(0,r*.95); c.stroke(); },
  // 李长寿：纸人
  paperman(c,r){ c.beginPath(); c.arc(0,-r*.62,r*.26,0,6.283); c.fill();
    c.beginPath(); c.moveTo(0,-r*.35); c.lineTo(0,r*.35); c.moveTo(-r*.6,-r*.1); c.lineTo(r*.6,-r*.1);
    c.moveTo(0,r*.35); c.lineTo(-r*.45,r*.95); c.moveTo(0,r*.35); c.lineTo(r*.45,r*.95); c.stroke(); },
  // 宋书航：聊天气泡
  chat(c,r){ c.beginPath(); c.moveTo(-r*.85,-r*.6); c.lineTo(r*.85,-r*.6); c.lineTo(r*.85,r*.3); c.lineTo(-r*.1,r*.3); c.lineTo(-r*.55,r*.85); c.lineTo(-r*.45,r*.3); c.lineTo(-r*.85,r*.3); c.closePath(); c.stroke();
    for(const k of [-.4,0,.4]){ c.beginPath(); c.arc(k*r,-r*.15,r*.1,0,6.283); c.fill(); } },
  // 秦问天：三颗星魂
  stars3(c,r){ for(let k=0;k<3;k++){ const a0=-1.571+k*2.094, cx=Math.cos(a0)*r*.55, cy=Math.sin(a0)*r*.55; c.beginPath();
      for(let i=0;i<8;i++){ const a=i*0.785, rr=i%2? r*.14:r*.36; i? c.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr) : c.moveTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr); }
      c.closePath(); c.fill(); } },
  // 林枫：盘龙
  serpent(c,r){ c.beginPath(); c.moveTo(-r*.7,-r*.75); c.bezierCurveTo(r*1.1,-r*.9, -r*1.1,r*.3, r*.6,r*.75); c.stroke();
    c.beginPath(); c.arc(-r*.7,-r*.75,r*.2,0,6.283); c.fill(); },
  // 钟岳：眉心竖眼
  eye3(c,r){ c.beginPath(); c.moveTo(0,-r); c.quadraticCurveTo(r*.8,0,0,r); c.quadraticCurveTo(-r*.8,0,0,-r); c.stroke();
    c.beginPath(); c.arc(0,0,r*.26,0,6.283); c.fill(); },
  // 孟奇：一半魔一半佛
  halves(c,r){ c.beginPath(); c.arc(0,0,r*.85,0,6.283); c.stroke(); c.beginPath(); c.arc(0,0,r*.85,-1.571,1.571); c.closePath(); c.fill(); },
  // ---- 第二弹追加 ----
  plus(c,r){ c.lineWidth=Math.max(2.5,r*.26); c.beginPath(); c.moveTo(-r*.7,0); c.lineTo(r*.7,0); c.moveTo(0,-r*.7); c.lineTo(0,r*.7); c.stroke(); },
  bead(c,r){ c.beginPath(); c.arc(0,0,r*.8,0,6.283); c.stroke(); c.beginPath(); c.arc(0,0,r*.32,0,6.283); c.fill(); },
  seer(c,r){ c.beginPath(); c.moveTo(-r*.9,0); c.quadraticCurveTo(0,-r*.8,r*.9,0); c.quadraticCurveTo(0,r*.8,-r*.9,0); c.stroke(); c.beginPath(); c.arc(0,0,r*.28,0,6.283); c.fill(); },
  sun(c,r){ c.beginPath(); c.arc(0,0,r*.42,0,6.283); c.fill(); for(let k=0;k<8;k++){ const a=k*.7854; c.beginPath(); c.moveTo(Math.cos(a)*r*.6,Math.sin(a)*r*.6); c.lineTo(Math.cos(a)*r*.95,Math.sin(a)*r*.95); c.stroke(); } },
  blood(c,r){ c.beginPath(); c.moveTo(0,-r*.9); c.quadraticCurveTo(r*.85,r*.15,0,r*.85); c.quadraticCurveTo(-r*.85,r*.15,0,-r*.9); c.fill(); },
  hexarmor(c,r){ c.beginPath(); for(let k=0;k<6;k++){ const a=-1.571+k*1.0472; c[k?'lineTo':'moveTo'](Math.cos(a)*r*.85,Math.sin(a)*r*.85); } c.closePath(); c.stroke(); c.beginPath(); c.moveTo(0,-r*.4); c.lineTo(0,r*.4); c.moveTo(-r*.35,0); c.lineTo(r*.35,0); c.stroke(); },
  palace(c,r){ c.beginPath(); c.moveTo(-r*.9,-r*.2); c.lineTo(0,-r*.85); c.lineTo(r*.9,-r*.2); c.closePath(); c.fill(); for(const x of [-r*.55,0,r*.55]){ c.beginPath(); c.moveTo(x,-r*.1); c.lineTo(x,r*.6); c.stroke(); } c.beginPath(); c.moveTo(-r*.85,r*.75); c.lineTo(r*.85,r*.75); c.stroke(); },
  chip(c,r){ c.strokeRect(-r*.5,-r*.5,r,r); c.fillRect(-r*.18,-r*.18,r*.36,r*.36); for(const t of [-r*.25,r*.25]){ c.beginPath(); c.moveTo(t,-r*.5); c.lineTo(t,-r*.85); c.moveTo(t,r*.5); c.lineTo(t,r*.85); c.moveTo(-r*.5,t); c.lineTo(-r*.85,t); c.moveTo(r*.5,t); c.lineTo(r*.85,t); c.stroke(); } },
  ghosteye(c,r){ c.beginPath(); c.moveTo(0,-r*.9); c.quadraticCurveTo(r*.75,0,0,r*.9); c.quadraticCurveTo(-r*.75,0,0,-r*.9); c.stroke(); c.beginPath(); c.ellipse(0,0,r*.14,r*.42,0,0,6.283); c.fill(); },
  // ---- 第三弹 ----
  tophat(c,r){ c.fillRect(-r*.42,-r*.75,r*.84,r*.95); c.beginPath(); c.moveTo(-r*.85,r*.25); c.lineTo(r*.85,r*.25); c.stroke(); c.beginPath(); c.arc(0,r*.6,r*.14,0,6.283); c.fill(); },
  cells(c,r){ for(const [x,y,q] of [[-.35,-.25,.42],[.4,-.1,.34],[-.05,.45,.36]]){ c.beginPath(); c.arc(x*r,y*r,q*r,0,6.283); c.stroke(); c.beginPath(); c.arc(x*r,y*r,q*r*.3,0,6.283); c.fill(); } },
  knife(c,r){ c.beginPath(); c.moveTo(-r*.15,-r*.9); c.lineTo(r*.3,r*.2); c.lineTo(-r*.15,r*.2); c.closePath(); c.fill(); c.fillRect(-r*.35,r*.2,r*.75,r*.14); c.fillRect(-r*.12,r*.34,r*.3,r*.5); },
  cosmos(c,r){ c.beginPath(); c.arc(0,0,r*.8,0,6.283); c.stroke(); c.beginPath(); c.ellipse(0,0,r*.8,r*.3,-0.5,0,6.283); c.stroke(); c.beginPath(); c.arc(0,0,r*.2,0,6.283); c.fill(); },
  rows(c,r){ for(const y of [-.5,0,.5]){ c.beginPath(); c.moveTo(-r*.75,y*r); c.lineTo(r*.75,y*r); c.stroke(); } c.beginPath(); c.moveTo(r*.45,-r*.8); c.lineTo(r*.85,-r*.5); c.lineTo(r*.45,-r*.2); c.stroke(); },
  phoenix(c,r){ c.beginPath(); c.moveTo(0,r*.8); c.quadraticCurveTo(-r*.9,r*.2,-r*.5,-r*.7); c.quadraticCurveTo(-r*.2,-r*.1,0,-r*.9); c.quadraticCurveTo(r*.2,-r*.1,r*.5,-r*.7); c.quadraticCurveTo(r*.9,r*.2,0,r*.8); c.fill(); },
  bell(c,r){ c.beginPath(); c.moveTo(-r*.7,r*.45); c.quadraticCurveTo(-r*.6,-r*.8,0,-r*.8); c.quadraticCurveTo(r*.6,-r*.8,r*.7,r*.45); c.closePath(); c.stroke(); c.beginPath(); c.arc(0,r*.65,r*.16,0,6.283); c.fill(); },
  jar(c,r){ c.beginPath(); c.moveTo(-r*.35,-r*.8); c.lineTo(r*.35,-r*.8); c.moveTo(-r*.3,-r*.8); c.quadraticCurveTo(-r*1.0,r*.1,-r*.4,r*.8); c.lineTo(r*.4,r*.8); c.quadraticCurveTo(r*1.0,r*.1,r*.3,-r*.8); c.stroke(); c.beginPath(); c.arc(0,r*.15,r*.22,0,6.283); c.fill(); },
  mindeye(c,r){ c.beginPath(); c.moveTo(-r*.9,0); c.quadraticCurveTo(0,-r*.75,r*.9,0); c.quadraticCurveTo(0,r*.75,-r*.9,0); c.stroke(); c.beginPath(); c.arc(0,0,r*.3,0,6.283); c.stroke(); for(let k=0;k<3;k++){ const a=-1.571+(k-1)*.6; c.beginPath(); c.moveTo(Math.cos(a)*r*.6,Math.sin(a)*r*.6-r*.1); c.lineTo(Math.cos(a)*r*.95,Math.sin(a)*r*.95-r*.1); c.stroke(); } },
  grid9(c,r){ for(const t of [-.3,.3]){ c.beginPath(); c.moveTo(t*r,-r*.8); c.lineTo(t*r,r*.8); c.moveTo(-r*.8,t*r); c.lineTo(r*.8,t*r); c.stroke(); } c.beginPath(); c.arc(0,0,r*.16,0,6.283); c.fill(); },
  flysword(c,r){ c.save(); c.rotate(-Math.PI/4); c.beginPath(); c.moveTo(r*1.05,0); c.lineTo(r*.75,-r*.17); c.lineTo(-r*.35,-r*.17); c.lineTo(-r*.35,r*.17); c.lineTo(r*.75,r*.17); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-r*.4,-r*.5); c.lineTo(-r*.4,r*.5); c.moveTo(-r*.4,0); c.lineTo(-r*.95,0); c.stroke(); c.restore(); },
  gust(c,r){ for(const [y,w] of [[-.45,.8],[0,1],[.45,.6]]){ c.beginPath(); c.moveTo(-r*.85,y*r); c.quadraticCurveTo(0,y*r-r*.25,r*.85*w,y*r); c.stroke(); } },
  bolt(c,r){ c.beginPath(); c.moveTo(r*.2,-r*.9); c.lineTo(-r*.45,r*.1); c.lineTo(0,r*.1); c.lineTo(-r*.2,r*.9); c.lineTo(r*.5,-r*.15); c.lineTo(r*.05,-r*.15); c.closePath(); c.fill(); },
  lantern(c,r){ c.strokeRect(-r*.4,-r*.45,r*.8,r*1.0); c.beginPath(); c.moveTo(-r*.25,-r*.45); c.lineTo(0,-r*.9); c.lineTo(r*.25,-r*.45); c.stroke(); c.beginPath(); c.moveTo(0,r*.35); c.quadraticCurveTo(r*.3,0,0,-r*.25); c.quadraticCurveTo(-r*.3,0,0,r*.35); c.fill(); },
  scope(c,r){ c.beginPath(); c.arc(0,0,r*.7,0,6.283); c.stroke(); c.beginPath(); c.moveTo(-r*.95,0); c.lineTo(-r*.3,0); c.moveTo(r*.3,0); c.lineTo(r*.95,0); c.moveTo(0,-r*.95); c.lineTo(0,-r*.3); c.moveTo(0,r*.3); c.lineTo(0,r*.95); c.stroke(); },
  mech(c,r){ c.strokeRect(-r*.5,-r*.35,r,r*.85); c.fillRect(-r*.3,-r*.8,r*.6,r*.4); c.beginPath(); c.moveTo(-r*.5,0); c.lineTo(-r*.9,r*.35); c.moveTo(r*.5,0); c.lineTo(r*.9,r*.35); c.stroke(); },
  pagoda(c,r){ for(const [y,w] of [[-.55,.35],[-.1,.6],[.35,.85]]){ c.beginPath(); c.moveTo(-w*r,y*r+r*.3); c.lineTo(0,y*r-r*.1); c.lineTo(w*r,y*r+r*.3); c.closePath(); c.fill(); } },
  vial(c,r){ c.beginPath(); c.moveTo(-r*.25,-r*.85); c.lineTo(r*.25,-r*.85); c.moveTo(-r*.18,-r*.85); c.lineTo(-r*.18,-r*.25); c.lineTo(-r*.65,r*.6); c.quadraticCurveTo(0,r*1.0,r*.65,r*.6); c.lineTo(r*.18,-r*.25); c.lineTo(r*.18,-r*.85); c.stroke(); c.beginPath(); c.moveTo(-r*.45,r*.25); c.lineTo(-r*.65,r*.6); c.quadraticCurveTo(0,r*1.0,r*.65,r*.6); c.lineTo(r*.45,r*.25); c.closePath(); c.fill(); },
  genelock(c,r){ c.beginPath(); c.arc(0,-r*.2,r*.38,3.1416,0); c.stroke(); c.fillRect(-r*.6,-r*.2,r*1.2,r*.95); },
  // 区区：一粒分成两瓣
  split(c,r){ for(const s of [-1,1]){ c.beginPath(); c.arc(s*r*.36,0,r*.3,0,6.283); c.stroke(); c.beginPath(); c.arc(s*r*.36,0,r*.1,0,6.283); c.fill(); } },
  // 67男孩：6、7
  sixtyseven(c,r){ c.textAlign='center'; c.textBaseline='middle'; c.font='bold '+(r*1.05)+'px sans-serif'; c.fillText('67',0,r*.05); },
  // Verity：简单黄色笑脸
  verity(c,r){ c.beginPath(); c.arc(0,0,r*.92,0,6.283); c.fill(); c.fillStyle='rgba(15,18,26,.85)'; for(const s of [-1,1]){ c.beginPath(); c.ellipse(s*r*.27,-r*.12,r*.11,r*.17,0,0,6.283); c.fill(); } c.strokeStyle='rgba(15,18,26,.85)'; c.lineWidth=r*.14; c.lineCap='round'; c.beginPath(); c.moveTo(-r*.47,r*.16); c.quadraticCurveTo(0,r*.62,r*.47,r*.16); c.stroke(); },
  // 真正的 Michael Myers：白色面具的轮廓与眼洞
  mask(c,r){ c.beginPath(); c.ellipse(0,0,r*.68,r*.88,0,0,6.283); c.stroke(); c.beginPath(); c.ellipse(-r*.25,-r*.12,r*.11,r*.17,0,0,6.283); c.fill(); c.beginPath(); c.ellipse(r*.25,-r*.12,r*.11,r*.17,0,0,6.283); c.fill(); c.beginPath(); c.moveTo(-r*.22,r*.38); c.lineTo(r*.22,r*.38); c.stroke(); },
  // 西格玛男人：Σ
  sigma(c,r){ c.beginPath(); c.moveTo(r*.62,-r*.7); c.lineTo(-r*.62,-r*.7); c.lineTo(-r*.08,0); c.lineTo(-r*.62,r*.7); c.lineTo(r*.62,r*.7); c.stroke(); },
  // 召唤物通用：小圆点
  dot(c,r){ c.beginPath(); c.arc(0,0,r*.5,0,6.283); c.fill(); },
};
function drawEmblem(ctx, name, x, y, r, color){
  const fn = EMBLEMS[name]; if(!fn) return;
  ctx.save(); ctx.translate(x,y);
  ctx.fillStyle = color; ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, r*0.16); ctx.lineCap='round';
  fn(ctx, r); ctx.restore();
}
