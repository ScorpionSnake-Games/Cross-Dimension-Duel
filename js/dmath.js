// js/dmath.js  联机专用的数学函数。
// 浏览器自带的 sin / cos / atan2 / hypot 最后一两位小数各家不一样（Chrome、Safari、Firefox 各有各的算法），
// 单机看不出来，联机时两边各算各的，差一点点滚几百步就变成两场不同的对局。
// 这里只用加减乘除和开方（这几样所有浏览器必须算得一模一样）重写一遍，联机模拟时换上，算完换回去。
const DMATH=(function(){
  const N={}; for(const k of ['sin','cos','atan2','hypot','pow']) N[k]=Math[k];
  const PIO2_HI=1.57079632673412561417, PIO2_LO=6.07710050650619224932e-11, PI=Math.PI;
  const kSin=x=>{ const z=x*x; return x+x*z*(-1.66666666666666324348e-1+z*(8.33333333332248946124e-3+z*(-1.98412698298579493134e-4+z*(2.75573137070700676789e-6+z*(-2.50507602534068634195e-8+z*1.58969099521155010221e-10))))); };
  const kCos=x=>{ const z=x*x; return 1-0.5*z+z*z*(4.16666666666666019037e-2+z*(-1.38888888888741095749e-3+z*(2.48015872894767294178e-5+z*(-2.75573143513906633035e-7+z*(2.08757232129817482790e-9+z*-1.13596475577881948265e-11))))); };
  const red=x=>{ const k=Math.floor(x/(PI/2)+0.5); return [((k%4)+4)%4, x-k*PIO2_HI-k*PIO2_LO]; };
  const sin=x=>{ const [q,r]=red(x); return q===0?kSin(r):q===1?kCos(r):q===2?-kSin(r):-kCos(r); };
  const cos=x=>{ const [q,r]=red(x); return q===0?kCos(r):q===1?-kSin(r):q===2?-kCos(r):kSin(r); };
  const atan=x=>{ if(x<0) return -atan(-x); if(x>1) return PI/2-atan(1/x);              // 先缩到 0..1，再折半两次，剩下的用级数
    let y=x; y=y/(1+Math.sqrt(1+y*y)); y=y/(1+Math.sqrt(1+y*y)); const z=y*y; let s=0; for(let n=27;n>=1;n-=2) s=((n%4===1)?1:-1)/n+z*s; return 4*y*s; };
  const atan2=(y,x)=>{ if(x===0) return y>0?PI/2:y<0?-PI/2:0; const a=atan(y/x); return x>0?a:(y<0?a-PI:a+PI); };
  const hypot=(...v)=>{ let s=0; for(const a of v) s+=a*a; return Math.sqrt(s); };
  const pow=(b,e)=>{ if(e!==Math.floor(e) || Math.abs(e)>1e6) return N.pow(b,e); let r=1, n=Math.abs(e); while(n>0){ if(n%2) r*=b; b*=b; n=Math.floor(n/2); } return e<0?1/r:r; };
  return { on(){ Math.sin=sin; Math.cos=cos; Math.atan2=atan2; Math.hypot=hypot; Math.pow=pow; }, off(){ for(const k in N) Math[k]=N[k]; }, sin, cos, atan2, hypot, pow };
})();
