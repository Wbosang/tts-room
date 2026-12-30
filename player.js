// 받은 음성에 음높이와 효과를 입혀 재생하고, 효과음을 만든다
(function(){
'use strict';
var ctx,out,noise,irs={},playing=[];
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
function hall(sec){if(irs[sec])return irs[sec];var n=ctx.sampleRate*sec|0,b=ctx.createBuffer(2,n,ctx.sampleRate);for(var c=0;c<2;c++)for(var d=b.getChannelData(c),i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.6);return irs[sec]=b}
function drive(k){var w=ctx.createWaveShaper(),a=new Float32Array(1025);for(var i=0;i<1025;i++){var x=i/512-1;a[i]=Math.tanh(x*k)/Math.tanh(k)}w.curve=a;return w}
// 각 효과는 src를 to에 잇고 여운 길이(초)를 돌려준다
var FX={
  '':(s,to)=>{s.connect(to);return 0},
  메아리(s,to){var d=ctx.createDelay(1),f=G(.45),w=G(.6);d.delayTime.value=.27;s.connect(to);link(s,d,w,to);link(d,f,d);return 1.3},
  동굴(s,to){var c=ctx.createConvolver(),w=G(1.8),d=G(1);c.buffer=hall(2.4);link(s,d,to);link(s,c,w,to);return 1.6},
  전화(s,to){link(s,F('highpass',480,.8),F('lowpass',2900,.8),drive(4),G(.32),to);return 0},
  확성기(s,to){var a=link(s,F('highpass',650),F('peaking',1700,1),drive(9),F('lowpass',4200),G(.24)),d=ctx.createDelay(1),w=G(.3);a.connect(to);d.delayTime.value=.12;link(a,d,w,to);return .2},
  로봇(s,to,live){var r=G(0),o=osc('square',55),k=G(.55),dry=G(.45),d=ctx.createDelay(1),f=G(.5);link(o,k,r.gain);s.connect(r);r.connect(to);link(s,dry,to);d.delayTime.value=.011;link(s,d,f,to);link(f,d);live.push(o);return .1},
  물속(s,to,live){var l=F('lowpass',650,3),o=osc('sine',2.6),k=G(260);link(o,k,l.frequency);link(s,l,G(.95),to);live.push(o);return .1},
  떨림(s,to,live,src){var g=G(.7),o=osc('sine',7),k=G(.3),p=G(.035);link(o,k,g.gain);if(src)link(o,p,src.playbackRate);link(s,g,to);live.push(o);return 0}
};
var decode=b=>new Promise((ok,no)=>{var c=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),p=ctx.decodeAudioData(c,ok,no);if(p&&p.catch)p.catch(no)});
var has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function hold(sec,stoppers){return new Promise(ok=>{
  var e={stop(){clearTimeout(t);stoppers.forEach(x=>{try{x.stop()}catch(_){}});playing=playing.filter(x=>x!==e);ok()}},t=setTimeout(()=>e.stop(),sec*1000);playing.push(e)})}
async function play(bytes,o){
  if(!unlock())throw 0;var buf=await decode(bytes);
  var s=ctx.createBufferSource(),live=[],bus=G(1);s.buffer=buf;s.playbackRate.value=o.rate;bus.connect(out);
  var tail=(has(FX,o.fx)?FX[o.fx]:FX[''])(s,bus,live,s);live.forEach(x=>x.start());s.start();
  await hold(buf.duration/o.rate+tail+.05,[s].concat(live,{stop(){bus.disconnect()}}));
}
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
  if(name==='쉼')len=.7;
  await hold(len,all.concat({stop(){bus.disconnect()}}));
}
function stop(){playing.slice().forEach(p=>p.stop())}
window.Player={unlock,play,sound,stop,volume(v){if(ctx)out.gain.value=v}};
})();
