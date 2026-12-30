// 목소리 목록과, 채팅 말투를 읽을 수 있는 한국어로 바꾸는 규칙
(function(root){
'use strict';
// m: Supertonic 3 기본 목소리, p: 음높이, r: 빠르기, fx: 기본 효과
var VOICES={
  하늘:{g:'여성',d:'높은 톤',m:'F2'}, 보라:{g:'여성',d:'조금 높은 톤',m:'F4'}, 세라:{g:'여성',d:'중간 톤',m:'F1'},
  다은:{g:'여성',d:'조금 낮은 톤',m:'F3'}, 지수:{g:'여성',d:'낮은 톤',m:'F5'},
  민준:{g:'남성',d:'높은 톤',m:'M1'}, 도윤:{g:'남성',d:'중간 톤',m:'M4'}, 태오:{g:'남성',d:'조금 낮은 톤',m:'M3'},
  건우:{g:'남성',d:'낮은 톤',m:'M2'}, 범수:{g:'남성',d:'아주 낮은 톤',m:'M5'},
  꼬마:{g:'캐릭터',d:'어린 목소리',m:'F4',p:1.22}, 다람쥐:{g:'캐릭터',d:'아주 높고 귀엽게',m:'F2',p:1.38},
  할머니:{g:'캐릭터',d:'느리고 낮게',m:'F5',p:.9,r:.86}, 할아버지:{g:'캐릭터',d:'느리고 낮게',m:'M2',p:.9,r:.86},
  괴물:{g:'캐릭터',d:'굵고 무섭게',m:'M5',p:.78}, 거인:{g:'캐릭터',d:'굵고 울리게',m:'M3',p:.82,fx:'동굴'},
  로봇:{g:'캐릭터',d:'기계음',m:'M4',fx:'로봇'}, 외계인:{g:'캐릭터',d:'높은 기계음',m:'F3',p:1.2,fx:'로봇'}
};
var EFFECTS=['메아리','동굴','전화','확성기','로봇','물속','떨림'];
var SOUNDS=['박수','띵동','두구두구','빰빠밤','뿅','땡','삐','심장','사이렌'];
var has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);

// 문장 단위로 나눠 첫 소리가 빨리 나오게 한다
function sentences(t){
  var out=[];
  (t.match(/[^.!?。…\n]*[.!?。…\n]+|[^.!?。…\n]+$/g)||[t]).forEach(s=>{
    while(s.length>90){var k=s.lastIndexOf(' ',90);if(k<30)k=90;out.push(s.slice(0,k));s=s.slice(k)}
    if(out.length&&(out[out.length-1].trim().length<9||s.trim().length<5||/\d\.$/.test(out[out.length-1])&&/^\d/.test(s))&&out[out.length-1].length+s.length<=90)out[out.length-1]+=s;else out.push(s);
  });
  return out.filter(s=>/[\p{L}\p{N}]/u.test(s));
}
var D=['','일','이','삼','사','오','육','칠','팔','구'],ZERO='공일이삼사오육칠팔구';
function sino(n){
  n=String(n).replace(/^0+(?=\d)/,'');if(n==='0')return'영';if(n.length>16)return digits(n);
  var out='',big=['','만','억','조'];
  for(var g=Math.ceil(n.length/4)-1;g>=0;g--){
    var c=n.slice(Math.max(0,n.length-(g+1)*4),n.length-g*4).padStart(4,'0'),s='';
    for(var i=0;i<4;i++){var d=+c[i];if(d)s+=(d===1&&i<3?'':D[d])+['천','백','십',''][i]}
    if(s)out+=(s==='일'&&g===1&&!out?'':s)+big[g]+(g?' ':'');
  }
  return out.trim();
}
var digits=s=>s.replace(/\D/g,'').split('').map(c=>ZERO[c]).join('');
function native(n){
  n=+n;var one=['','한','두','세','네','다섯','여섯','일곱','여덟','아홉'],ten=['','열','스물','서른','마흔','쉰','예순','일흔','여든','아흔'];
  return n===20?'스무':ten[n/10|0]+one[n%10];
}
var SLANG={ㄹㅇ:'리얼',ㅇㅇ:'응응',ㄴㄴ:'노노',ㄱㄱ:'고고',ㅇㅋ:'오케이',ㅈㅅ:'죄송',ㄱㅅ:'감사',ㅊㅋ:'축하',ㅎㅇ:'하이',ㅂㅂ:'바이바이',ㅂㅇ:'바이',ㄷㄷ:'덜덜',ㅁㄹ:'몰라',ㄲㅂ:'까비',ㅅㄱ:'수고',ㅇㅈ:'인정',ㄱㄷ:'기다려',ㅇㄷ:'어디',ㅁㅊ:'미친',ㄱㅊ:'괜찮',ㅇㄴ:'아니',ㄱㅇㄷ:'개이득',ㅈㅂ:'제발',ㅇㅎ:'아하',ㅋㅌ:'컷'};
var JAMO={ㄱ:'기역',ㄴ:'니은',ㄷ:'디귿',ㄹ:'리을',ㅁ:'미음',ㅂ:'비읍',ㅅ:'시옷',ㅇ:'이응',ㅈ:'지읒',ㅊ:'치읓',ㅋ:'키읔',ㅌ:'티읕',ㅍ:'피읖',ㅎ:'히읗',ㅏ:'아',ㅑ:'야',ㅓ:'어',ㅕ:'여',ㅗ:'오',ㅛ:'요',ㅜ:'우',ㅠ:'유',ㅡ:'으',ㅣ:'이'};
var ABC={A:'에이',B:'비',C:'씨',D:'디',E:'이',F:'에프',G:'지',H:'에이치',I:'아이',J:'제이',K:'케이',L:'엘',M:'엠',N:'엔',O:'오',P:'피',Q:'큐',R:'알',S:'에스',T:'티',U:'유',V:'브이',W:'더블유',X:'엑스',Y:'와이',Z:'지'};
var WORDS={lol:'롤',gg:'지지',ok:'오케이',okay:'오케이',tts:'티티에스',wifi:'와이파이',youtube:'유튜브',twitch:'트위치',hi:'하이',hello:'헬로',bye:'바이',no:'노',yes:'예스',love:'러브',you:'유',good:'굿',nice:'나이스',game:'게임'};
function normalize(t){
  if(!/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(t)&&/[a-z]/i.test(t))return{text:t,lang:'en'};
  var N='시간|시|개|명|마리|살|번|잔|병|장|판|대|권|벌|켤레|그릇|가지|달';
  t=t.replace(/https?:\/\/\S+/g,'링크').replace(/(\d),(?=\d{3})/g,'$1')
    .replace(/\d{2,4}-\d{3,4}(-\d{4})?/g,s=>s.split('-').map(digits).join(', '))
    .replace(/(\d{1,2}):(\d{2})(?!\d)/g,(_,h,m)=>(+h>=1&&+h<=12?native(h):sino(h))+' 시'+(+m?' '+sino(m)+' 분':''))
    .replace(/[₩]\s?(\d+)/g,'$1원').replace(/\$\s?(\d+)/g,'$1달러')
    .replace(new RegExp('(\\d{1,2})(\\s?)('+N+')(?![0-9]|시|장)','g'),(s,n,_,u)=>+n>0&&!(u==='시'&&+n>12)?native(n)+' '+u:s)
    .replace(/(\d+)\.(\d+)/g,(_,a,b)=>sino(a)+' 점 '+b.split('').map(c=>c==='0'?'영':D[c]).join(''))
    .replace(/\b0\d+/g,digits).replace(/(\d+)(?:\s?(원|분|초|년|월|일|층|등|회|호|배|도))?/g,(_,n,u)=>u==='월'&&n==='6'?'유월':u==='월'&&n==='10'?'시월':sino(n)+(u||' '))
    .replace(/%/g,' 퍼센트').replace(/&/g,' 앤드 ').replace(/\+/g,' 플러스 ').replace(/=/g,' 는 ').replace(/@/g,' 골뱅이 ')
    .replace(/[ㅋㅌ]*ㅋ[ㅋㅌ]*/g,s=>s==='ㅋㅌ'?s:' '+'크'.repeat(Math.min(5,Math.max(2,s.length)))+', ')
    .replace(/ㅎ{2,}/g,s=>' '+'흐'.repeat(Math.min(4,s.length))+', ').replace(/[ㅠㅜ]{1,}/g,s=>' '+(s.length>1?'흑흑':'흑')+', ')
    .replace(/[ㄱ-ㅎ]{2,3}/g,s=>SLANG[s]?' '+SLANG[s]+' ':s).replace(/[ㄱ-ㅎㅏ-ㅣ]/g,c=>(JAMO[c]||'')+' ')
    .replace(/[A-Za-z]+/g,w=>{var l=w.toLowerCase();return has(WORDS,l)?WORDS[l]:w.length<=5&&w===w.toUpperCase()?w.split('').map(c=>ABC[c]).join(''):w})
    .replace(/([!?])[!?]+/g,(s,a)=>s.includes('?')?'?':a).replace(/\s+/g,' ').replace(/ ([,.!?])/g,'$1').replace(/,\s*(?=[,.!?])/g,'').replace(/^[\s,]+/,'').replace(/,\s*$/,'').trim();
  return{text:t,lang:'ko'};
}
// rate: 음높이 배율, tempo: 빠르기 배율. 둘 다 재생하는 기기가 입힌다
function tune(v){
  var k=VOICES[v.s]||{};
  return{rate:Math.min(1.55,Math.max(.65,(k.p||1)*v.p)),tempo:Math.min(1.5,Math.max(.65,(k.r||1)*v.r)),fx:v.fx||k.fx||''};
}
root.Script={VOICES,EFFECTS,SOUNDS,sentences:t=>sentences(t).slice(0,24).map(x=>x.trim()),normalize,tune};
})(typeof self!=='undefined'?self:globalThis);
