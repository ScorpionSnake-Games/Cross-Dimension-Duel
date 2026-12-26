// js/bgm.js  对战背景音乐：用 Web Audio 现场合成，不带任何音频文件
// 150 BPM，A 小调。结构：4 小节前奏 → A 段 8 小节（琶音 + 主题）→ B 段 8 小节（高八度旋律）→ 回到 A 段循环
// 主界面和实时对战都播放（第一次点击或按键之后才能出声）；强度测试不出声；极速录制时不播，录完再把同一首离线合成进视频。开关记在 localStorage。
(function(){
  const KEY='ctdz_music';
  let on=(()=>{ try{ return localStorage.getItem(KEY)!=='0'; }catch(e){ return true; } })();
  let ac=null, master=null, noiseBuf=null, bus=null, tap=null, timer=null, nextT=0, step=0;
  const BPM=150, S16=60/BPM/4;
  const hz=m=>440*Math.pow(2,(m-69)/12);

  // 和弦：[低音根音, 和弦音...]（MIDI 音高）
  const Am=[45,57,60,64], F=[41,57,60,65], C=[48,55,60,64], G=[43,55,59,62], Dm=[50,57,62,65], E=[40,56,59,64];
  const INTRO=[Am,Am,F,G], A=[Am,F,C,G,Am,F,C,G], B=[Dm,F,G,E,Dm,F,G,E];
  // 旋律：每小节 8 个八分音符，0 = 不发新音
  const MEL_A=[
    [69,0,0,72,76,0,74,0],[72,0,0,69,0,0,0,0],[67,0,0,72,76,0,79,0],[74,0,0,71,0,0,0,0],
    [81,0,0,79,76,0,72,0],[69,0,72,0,77,0,76,0],[76,0,0,79,84,0,83,0],[83,0,81,0,79,0,74,0]];
  const MEL_B=[
    [74,0,77,76,74,0,69,0],[72,0,69,0,77,0,76,74],[74,0,71,74,79,0,77,0],[76,0,80,0,83,0,0,0],
    [81,0,77,0,74,77,81,0],[84,0,81,0,77,0,81,0],[83,0,79,0,74,79,83,0],[80,0,83,0,88,0,0,0]];
  const TOTAL=(4+8+8)*16, LOOP_FROM=4*16;

  function env(g, t, a, peak, d){ g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(peak,t+a); g.gain.exponentialRampToValueAtTime(0.0001,t+a+d); }
  function tone(type, f, t, dur, peak, cutoff, detune){
    const o=ac.createOscillator(), g=ac.createGain(), lp=ac.createBiquadFilter();
    o.type=type; o.frequency.setValueAtTime(f,t); if(detune) o.detune.setValueAtTime(detune,t);
    lp.type='lowpass'; lp.frequency.setValueAtTime(cutoff,t); lp.frequency.exponentialRampToValueAtTime(Math.max(200,cutoff*0.35),t+dur);
    env(g,t,0.006,peak,dur); o.connect(lp); lp.connect(g); g.connect(master); o.start(t); o.stop(t+dur+0.05);
  }
  function kick(t){
    const o=ac.createOscillator(), g=ac.createGain();
    o.frequency.setValueAtTime(150,t); o.frequency.exponentialRampToValueAtTime(42,t+0.11);
    env(g,t,0.003,0.9,0.16); o.connect(g); g.connect(master); o.start(t); o.stop(t+0.22);
  }
  function noise(t, dur, peak, type, freq){
    const s=ac.createBufferSource(), f=ac.createBiquadFilter(), g=ac.createGain();
    s.buffer=noiseBuf; f.type=type; f.frequency.value=freq; env(g,t,0.002,peak,dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t+dur+0.05);
  }
  function playStep(n, t){
    const bar=Math.floor(n/16), s=n%16, e=s/2;
    let sec, ch, mel=null, bi;
    if(bar<4){ sec='I'; bi=bar; ch=INTRO[bi]; }
    else if(bar<12){ sec='A'; bi=bar-4; ch=A[bi]; mel=MEL_A[bi]; }
    else { sec='B'; bi=bar-12; ch=B[bi]; mel=MEL_B[bi]; }
    const last=(bi%4===3);
    // 鼓：四拍底鼓，二四拍军鼓，反拍踩镲；每四小节最后半拍军鼓滚奏
    if(s%4===0 && !(sec==='I' && bar===0 && s>0 && s<8)) kick(t);
    if(sec!=='I' || bar>=2){ if(s===4||s===12) noise(t,0.13,0.42,'bandpass',1900); }
    if(sec!=='I' || bar>=1){ if(s%4===2) noise(t,0.04,0.10,'highpass',7000); else if(sec==='B' && s%2===1) noise(t,0.02,0.035,'highpass',8000); }
    if(last && s>=12) noise(t,0.07,0.2+0.07*(s-12),'bandpass',2300);
    // 贝斯：八分音符推进，带八度跳
    if(s%2===0){ const pat=[0,0,12,0,0,12,0,7][e]; tone('sawtooth', hz(ch[0]+pat), t, S16*1.7, 0.30, 620); }
    // 琶音：三角波，压在后面当铺垫。A 段只走八分音符，B 段才加密到十六分；音色太亮太密会变成一串"滴滴"
    if((sec!=='I' || bar>=2) && (sec==='B' || s%2===0)){
      const seq=[1,2,3,2,1,2,3,2, 3,2,1,2,3,2,1,3];
      tone('triangle', hz(ch[seq[s]]+12), t, S16*(sec==='B'?1.1:1.8), sec==='B'?0.05:0.06, 1500);
    }
    // 铺底：每小节一个长和弦（B 段更亮）
    if(s===0 && sec!=='I'){ for(let i=1;i<4;i++) tone('sawtooth', hz(ch[i]), t, S16*15.5, 0.035, sec==='B'?1700:1100, i*4-6); }
    // 主旋律：两个错开音高的锯齿波叠在一起
    if(mel && s%2===0 && mel[e]){
      let len=1; while(e+len<8 && !mel[e+len]) len++;
      const d=S16*2*len*0.92, m=mel[e];
      tone('sawtooth', hz(m), t, d, 0.10, 2300, -7); tone('sawtooth', hz(m), t, d, 0.10, 2300, 7);
      tone('triangle', hz(m-12), t, d, 0.05, 1200);
    }
  }
  function tick(){
    if(!ac) return;
    if((typeof turbo!=='undefined' && turbo) || (typeof headless!=='undefined' && headless)){ stop(); return; }
    while(nextT < ac.currentTime+0.14){
      playStep(step, nextT); nextT+=S16;
      step++; if(step>=TOTAL) step=LOOP_FROM;
    }
  }
  const hiss=c=>{ const b=c.createBuffer(1, c.sampleRate, c.sampleRate), d=b.getChannelData(0); let q=1; for(let i=0;i<d.length;i++){ q=(q*16807)%2147483647; d[i]=q/1073741823.5-1; } return b; };
  // 音乐和音效共用一个声音出口，实时录像时才能一起录进去
  function shared(){ if(!ac){ const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return null; ac=new AC(); bus=ac.createGain(); bus.connect(ac.destination); } if(ac.state==='suspended') ac.resume(); return {ac, bus}; }
  function track(){ if(!shared() || !ac.createMediaStreamDestination) return null; if(!tap){ tap=ac.createMediaStreamDestination(); bus.connect(tap); } return tap.stream.getAudioTracks()[0].clone(); }
  // 极速录制用：前奏 + 循环段放两遍，离线合成一次；长视频就反复放第二遍那段（第一遍的尾音已经叠在里面，接得上）
  const LOOP0=TOTAL*S16, LOOP1=(TOTAL+TOTAL-LOOP_FROM)*S16;
  async function render(rate){ const c=new OfflineAudioContext(2, Math.round(LOOP1*rate), rate), g=c.createGain(), k=c.createDynamicsCompressor(), keep=[ac,master,noiseBuf]; k.threshold.value=-16; k.ratio.value=5; k.attack.value=0.004; k.release.value=0.16; g.gain.value=0.6; g.connect(k); k.connect(c.destination);
    try{ ac=c; master=g; noiseBuf=hiss(c); for(let i=0;i*S16<LOOP1-0.001;i++) playStep(i<TOTAL ? i : LOOP_FROM+(i-TOTAL), i*S16); } finally { [ac,master,noiseBuf]=keep; }
    return c.startRendering(); }
  function put(c, dst, buf, from){ const s=c.createBufferSource(); s.buffer=buf; s.loop=true; s.loopStart=LOOP0; s.loopEnd=LOOP1; s.connect(dst); s.start(0, from<LOOP1 ? from : LOOP0+(from-LOOP0)%(LOOP1-LOOP0)); }
  function start(){
    if(!on || timer) return;
    if((typeof turbo!=='undefined' && turbo) || (typeof headless!=='undefined' && headless)) return;
    try{
      if(!master){
        if(!shared()) return;
        const comp=ac.createDynamicsCompressor(); comp.threshold.value=-16; comp.ratio.value=5; comp.attack.value=0.004; comp.release.value=0.16;
        master=ac.createGain(); master.gain.value=0.0001; master.connect(comp); comp.connect(bus);
        noiseBuf=hiss(ac);     // 不用 Math.random：开局时它是联机两边对好的，音乐不能去动它的顺序
      }
      if(ac.state==='suspended') ac.resume();
      master.gain.cancelScheduledValues(ac.currentTime);
      master.gain.setValueAtTime(0.0001, ac.currentTime); master.gain.exponentialRampToValueAtTime(0.6, ac.currentTime+0.25);
      step=0; nextT=ac.currentTime+0.08; timer=setInterval(tick, 25); tick();
    }catch(e){ timer=null; }
  }
  function stop(){
    if(timer){ clearInterval(timer); timer=null; }
    if(ac && master){ try{ master.gain.cancelScheduledValues(ac.currentTime); master.gain.setValueAtTime(Math.max(0.0001,master.gain.value), ac.currentTime);
      master.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime+0.3); }catch(e){} }
  }
  function toggle(){
    on=!on; try{ localStorage.setItem(KEY, on?'1':'0'); }catch(e){}
    if(!on) stop(); else start();
  }
  window.BGM={ start, stop, toggle, isOn:()=>on, shared, track, render, put, isPlaying:()=>!!timer, node:()=>master };

  // 主界面也播：浏览器不允许没有用户操作就出声，所以等第一次点击或按键再开始
  const first=()=>{ start(); if(timer || !on){ removeEventListener('pointerdown',first,true); removeEventListener('keydown',first,true); } };
  addEventListener('pointerdown',first,true); addEventListener('keydown',first,true);
})();
