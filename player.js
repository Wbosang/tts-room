// 효과음을 그 자리에서 만들어 재생한다
(function(){
'use strict';
var ctx,out,noise,playing=[];
function unlock(){
  if(!ctx){
    var C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
    // 아이폰·아이패드에서 무음 스위치가 켜져 있어도 들리게 한다(지원 기기만)
    try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
    ctx=new C();var c=ctx.createDynamicsCompressor();c.threshold.value=-10;c.ratio.value=6;out=ctx.createGain();out.connect(c);c.connect(ctx.destination);
    var s=ctx.createBufferSource();s.buffer=ctx.createBuffer(1,1,22050);s.connect(out);s.start(0);
  }
  if(ctx.state!=='running')ctx.resume();
  return ctx;
}
var G=v=>{var g=ctx.createGain();g.gain.value=v;return g};
var F=(type,f,q)=>{var b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;if(q)b.Q.value=q;return b};
var link=(...n)=>{for(var i=1;i<n.length;i++)n[i-1].connect(n[i]);return n[n.length-1]};
function osc(type,f){var o=ctx.createOscillator();o.type=type;o.frequency.value=f;return o}
function hold(sec,stoppers){return new Promise(ok=>{
  var e={stop(){clearTimeout(t);stoppers.forEach(x=>{try{x.stop()}catch(_){}});playing=playing.filter(x=>x!==e);ok()}},t=setTimeout(()=>e.stop(),sec*1000);playing.push(e)})}
function hiss(){if(!noise){noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);for(var d=noise.getChannelData(0),i=0;i<d.length;i++)d[i]=Math.random()*2-1}var s=ctx.createBufferSource();s.buffer=noise;s.loop=true;return s}
async function sound(name){
  if(!unlock())return;var t=ctx.currentTime+.03,all=[],bus=G(.8);bus.connect(out);
  var env=(at,peak,len)=>{var g=G(0);g.gain.setValueAtTime(0.0001,at);g.gain.exponentialRampToValueAtTime(peak,at+.006);g.gain.exponentialRampToValueAtTime(.0001,at+len);g.connect(bus);return g};
  var tone=(at,f,len,type,peak,to)=>{var o=osc(type||'sine',f);if(to)o.frequency.exponentialRampToValueAtTime?(o.frequency.setValueAtTime(f,at),o.frequency.exponentialRampToValueAtTime(to,at+len)):0;o.connect(env(at,peak||.4,len));o.start(at);o.stop(at+len+.02);all.push(o)};
  var burst=(at,f,len,peak,q)=>{var h=hiss();link(h,F('bandpass',f,q||1),env(at,peak,len));h.start(at,Math.random());h.stop(at+len+.02);all.push(h)};
  var len=1,i;
  if(name==='박수'){for(i=0;i<70;i++)burst(t+Math.random()*2,900+Math.random()*1500,.05+Math.random()*.03,.6+Math.random()*.6,1.4);len=2.2}
  if(name==='띵동'){tone(t,1319,.9,'sine',.5);tone(t+.38,1047,1.2,'sine',.5);len=1.5}
  if(name==='두구두구'){for(i=0;i<36;i++){burst(t+i*.045,240,.07,.22+i*.014,.8);tone(t+i*.045,130,.06,'sine',.25+i*.01,80)}burst(t+1.72,3500,1,.7,.5);tone(t+1.72,120,.3,'sine',.8,50);len=2.6}
  if(name==='빰빠밤'){[[0,523,.14],[.16,523,.14],[.32,523,.14],[.48,698,.9]].forEach(n=>[1,1.26,1.5].forEach(k=>tone(t+n[0],n[1]*k,n[2],'sawtooth',.24)));len=1.5}
  if(name==='뿅'){tone(t,320,.22,'sine',.6,1700);len=.35}
  if(name==='땡'){tone(t,196,.8,'sawtooth',.5);tone(t,207,.8,'square',.2);len=.9}
  if(name==='삐'){var o=osc('sine',1000),g=G(.35);link(o,g,bus);o.start(t);o.stop(t+.7);all.push(o);len=.8}
  if(name==='심장'){for(i=0;i<3;i++){tone(t+i*.85,75,.16,'sine',1,45);tone(t+i*.85+.24,62,.2,'sine',.8,40)}len=2.6}
  if(name==='사이렌'){for(i=0;i<3;i++){tone(t+i*.8,620,.4,'triangle',.4,1150);tone(t+i*.8+.4,1150,.4,'triangle',.4,620)}len=2.5}
  await hold(len,all.concat({stop(){bus.disconnect()}}));
}
function stop(){playing.slice().forEach(p=>p.stop())}
window.Player={unlock,sound,stop,names:['박수','띵동','두구두구','빰빠밤','뿅','땡','삐','심장','사이렌']};
})();
