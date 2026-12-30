// 기기 안에서 도는 한국어 음성 합성 (Supertonic 3). 브라우저에서는 워커 안에서, 시험에서는 Node에서 쓴다.
// opts: {ort, read(이름)->ArrayBuffer}
(function(root){
'use strict';
var LANGS=['en','ko','ja'];
function clean(t){
  t=t.normalize('NFKD').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]+/gu,'')
    .replace(/[–‑—]/g,'-').replace(/[“”]/g,'"').replace(/[‘’´`]/g,"'").replace(/[\[\]|/#→←_*^~♥☆♡©\\]/g,' ')
    .replace(/ ([,.!?;:'])/g,'$1').replace(/\s+/g,' ').trim();
  return /[.!?;:,'")\]}…]$/.test(t)?t:t+'.';
}
async function create(o){
  var ort=o.ort,json=async n=>JSON.parse(new TextDecoder().decode(await o.read(n)));
  var cfg=await json('tts.json'),index=await json('unicode_indexer.json'),s={},opt={executionProviders:['wasm'],graphOptimizationLevel:'all'};
  for(var n of['duration_predictor','text_encoder','vector_estimator','vocoder'])s[n]=await ort.InferenceSession.create(new Uint8Array(await o.read(n+'.onnx')),opt);
  var F=(d,dims)=>new ort.Tensor('float32',d,dims),chunk=cfg.ae.base_chunk_size*cfg.ttl.chunk_compress_factor,dim=cfg.ttl.latent_dim*cfg.ttl.chunk_compress_factor;
  // style: {ttl:Float32Array(1*50*256), dp:Float32Array(1*8*16)}
  async function speak(text,style,speed,steps,lang){
    lang=LANGS.includes(lang)?lang:'ko';
    var t='<'+lang+'>'+clean(text)+'</'+lang+'>',L=t.length,ids=new BigInt64Array(L);
    for(var i=0;i<L;i++){var c=t.charCodeAt(i);ids[i]=BigInt(c<index.length?index[c]:-1)}
    var tid=new ort.Tensor('int64',ids,[1,L]),tm=F(new Float32Array(L).fill(1),[1,1,L]),ttl=F(style.ttl,style.ttlDims),dp=F(style.dp,style.dpDims);
    var sec=(await s.duration_predictor.run({text_ids:tid,style_dp:dp,text_mask:tm})).duration.data[0]/speed;
    var emb=(await s.text_encoder.run({text_ids:tid,style_ttl:ttl,text_mask:tm})).text_emb;
    var len=Math.floor(sec*cfg.ae.sample_rate),T=Math.max(1,Math.ceil(len/chunk)),x=new Float32Array(dim*T);
    for(var k=0;k<x.length;k++)x[k]=Math.sqrt(-2*Math.log(Math.max(1e-4,Math.random())))*Math.cos(2*Math.PI*Math.random());
    var lm=F(new Float32Array(T).fill(1),[1,1,T]),lat=F(x,[1,dim,T]),total=F(new Float32Array([steps]),[1]);
    for(var q=0;q<steps;q++)lat=(await s.vector_estimator.run({noisy_latent:lat,text_emb:emb,style_ttl:ttl,latent_mask:lm,text_mask:tm,current_step:F(new Float32Array([q]),[1]),total_step:total})).denoised_latent;
    var wav=(await s.vocoder.run({latent:lat})).wav_tts.data;
    return wav.slice(0,Math.min(wav.length,len));
  }
  return{speak,rate:cfg.ae.sample_rate};
}
// 기본 목소리를 섞어 새 목소리를 만든다. parts: [[스타일, 비율], ...]
function blend(parts){
  var mix=k=>{var r=new Float32Array(parts[0][0][k].length);parts.forEach(p=>{for(var i=0;i<r.length;i++)r[i]+=p[0][k][i]*p[1]});return r},a=parts[0][0];
  return{ttl:mix('ttl'),dp:mix('dp'),ttlDims:a.ttlDims,dpDims:a.dpDims};
}
function style(j){return{ttl:Float32Array.from(j.style_ttl.data.flat(9)),dp:Float32Array.from(j.style_dp.data.flat(9)),ttlDims:j.style_ttl.dims,dpDims:j.style_dp.dims}}
root.Synth={create,blend,style,clean};
})(typeof self!=='undefined'?self:globalThis);
