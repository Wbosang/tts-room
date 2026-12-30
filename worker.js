// 고급 목소리 워커: 모델을 받아 저장하고, 문장을 MP3로 만든다
'use strict';
var conf={ort:'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/',lame:'https://cdn.jsdelivr.net/npm/@breezystack/lamejs@1.2.7/dist/lamejs.iife.js',
  int8:'https://huggingface.co/csukuangfj2/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/resolve/cca5a0e6c96e1d2c720986bf7e75fcc81dee3ae4/',
  base:'https://huggingface.co/Supertone/supertonic-3/resolve/3cadd1ee6394adea1bd021217a0e650ede09a323/'};
var SIZE={'duration_predictor.onnx':3700147,'text_encoder.onnx':36416150,'vector_estimator.onnx':78400833,'vocoder.onnx':25991073},TOTAL=144.8e6;
var first=[],later=[],engine,styles={},got=0,chain=Promise.resolve();
var url=n=>/\.onnx$/.test(n)?conf.int8+n.replace('.onnx','.int8.onnx'):/^[FM]\d/.test(n)?conf.base+'voice_styles/'+n:conf.base+'onnx/'+n;
async function read(n){
  var u=url(n),c=null,r=null;
  try{c=await caches.open('voice-1');r=await c.match(u)}catch(e){}
  if(r){var b=await r.arrayBuffer();if(!SIZE[n]||b.byteLength===SIZE[n]){got+=b.byteLength;step(n);return b}}
  r=await fetch(u);if(!r.ok)throw new Error('받기 실패 '+r.status);
  var buf;
  if(SIZE[n]&&r.body){
    buf=new Uint8Array(SIZE[n]);var rd=r.body.getReader(),at=0,x;
    while(!(x=await rd.read()).done){buf.set(x.value,at);at+=x.value.length;got+=x.value.length;step(n)}
    if(at!==SIZE[n])throw new Error('받다가 끊겼어요');buf=buf.buffer;
  }else buf=await r.arrayBuffer();
  try{if(c)await c.put(u,new Response(buf.slice(0)))}catch(e){}
  return buf;
}
var last=0;function step(n){if(!SIZE[n])return;var now=Date.now();if(now-last>200||got>=TOTAL*.99){last=now;postMessage({k:'load',p:Math.min(1,got/TOTAL)})}}
async function voice(mix){
  var parts=[];for(var id in mix){if(!styles[id])styles[id]=Synth.style(JSON.parse(new TextDecoder().decode(await read(id+'.json'))));parts.push([styles[id],mix[id]])}
  return Synth.blend(parts);
}
function mp3(w,rate){
  // 목소리마다 다른 크기를 고르게 맞춘다
  var sum=0,n=0,i,peak=0;for(i=0;i<w.length;i++){var a=Math.abs(w[i]);if(a>peak)peak=a;if(a>.01){sum+=a*a;n++}}
  var g=Math.min(.95/(peak||1),.14/(Math.sqrt(sum/(n||1))||1)),pcm=new Int16Array(w.length);for(i=0;i<w.length;i++)pcm[i]=w[i]*g*32767;
  var e=new lamejs.Mp3Encoder(1,rate,64),out=[],len=0,b;for(i=0;i<pcm.length;i+=1152){b=e.encodeBuffer(pcm.subarray(i,i+1152));if(b.length){out.push(new Uint8Array(b));len+=b.length}}
  b=e.flush();if(b.length){out.push(new Uint8Array(b));len+=b.length}
  var r=new Uint8Array(len),at=0;out.forEach(x=>{r.set(x,at);at+=x.length});return r;
}
onmessage=function(ev){
  var m=ev.data;
  if(m.k==='init'){
    Object.assign(conf,m.conf||{});
    chain=(async()=>{
      importScripts('script.js?v='+m.v,'synth.js?v='+m.v,conf.ort+'ort.wasm.min.js',conf.lame);
      ort.env.wasm.wasmPaths=conf.ort;ort.env.wasm.numThreads=1;
      engine=await Synth.create({ort,read});
      await engine.speak('네',await voice({F1:1}),1.1,2,'ko');
      postMessage({k:'ready'});
    })();
    chain.catch(e=>postMessage({k:'dead',e:String(e&&e.message||e)}));
  }
  if(m.k==='make'){(m.demo?later:first).push(m);chain=chain.then(async()=>{
    // 실제 메시지를 미리 듣기보다 먼저 만든다
    var m=first.shift()||later.shift();if(!m)return;
    try{
      var t0=Date.now(),v=Script.VOICES[m.part.s],n=Script.normalize(m.part.text),t=Script.tune(m.part);
      var w=await engine.speak(n.text,await voice(v.mix),t.speed,8,n.lang),b=mp3(w,engine.rate);
      postMessage({k:'made',job:m.job,b,ms:Date.now()-t0,sec:w.length/engine.rate},[b.buffer]);
    }catch(e){postMessage({k:'made',job:m.job,e:String(e&&e.message||e)})}
  }).catch(()=>{})}
};
