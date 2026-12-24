'use strict';
const $=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)];
const can=$('screen'),ctx=can.getContext('2d',{alpha:false}), assets=JSON.parse($('files').textContent);
const defaults={count:10,hold:.37,gap:.1,duration:11.6,lead:3.7,pace:'soft',year:2027,mode:'seconds',face:'gold',date:true,customMark:true,title:true,wish:'新年快乐',scale:100,music:100,ticks:100,fx:100,ending:'stay'};
let cfg={...defaults},loaded=false,running=false,pos=0,anchor=0,scheduled=0,modePreview=true,mute=false,rec=null,request=0,ac,buf={},gainNodes={},voices=[],bus,recordBus,wake=null;
const baseName=()=>cfg.year+'跨年烟花',clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),sm=x=>{let a=clamp(x,0,1);return a*a*(3-2*a)},pad=n=>String(n).padStart(2,'0');
function timecode(t){let k=Math.round(t*10);return pad(Math.floor(k/600))+':'+pad(Math.floor(k/10)%60)+'.'+k%10}
const numberMode=()=>cfg.mode==='seconds';
const transitionAt=()=>numberMode()?cfg.count-1:cfg.count;
const clockOff=()=>cfg.count+(numberMode()?0:cfg.hold),fireAt=()=>clockOff()+(numberMode()?0:cfg.gap),total=()=>fireAt()+cfg.duration,titleAt=()=>total()-cfg.lead;
const ms=()=>performance.now()/1000;
function inform(s){$('msg').textContent=s;$('msg').hidden=false;clearTimeout(inform.t);inform.t=setTimeout(()=>$('msg').hidden=true,4200)}
function status(s){$('status').textContent=s}
function note(){status('全片 '+total().toFixed(2)+' 秒　·　'+(numberMode()?'「1」淡出后立即放烟花。':'归零后 '+(cfg.gap+cfg.hold).toFixed(2)+' 秒放烟花。')+(cfg.title?'':' 已隐藏片尾文字。'))}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),90000)}
function bytes(name){const b=atob(assets[name]),v=new Uint8Array(b.length);for(let i=0;i<b.length;i++)v[i]=b.charCodeAt(i);return v}
function media(name,mime){return URL.createObjectURL(new Blob([bytes(name)],{type:mime}))}
function movie(){const v=document.createElement('video');v.playsInline=true;v.muted=true;v.preload='auto';v.disablePictureInPicture=true;return v}
const bg=movie(),fw=movie(),digits=new Image(),hero=new Image(),greeting=new Image(),markImage=new Image();
const wishChoices=all('#wishList optgroup option').map(el=>el.value);
let draftWish=null;
bg.loop=true;
async function initMedia(){
 const font=async(name,src,weight)=>{let f=new FontFace(name,bytes(src),{weight});document.fonts.add(await f.load())};
 let open=(v,file)=>new Promise((ok,no)=>{v.onloadeddata=()=>ok();v.onerror=()=>no(new Error('无法播放 H.264 视频'));v.src=media(file,'video/mp4');v.load()});
 markImage.src=media('markImage','image/png');greeting.src=media('greeting','image/png');digits.src=media('digits','image/png');hero.src=media('hero','image/jpeg');
 await Promise.all([font('Clock','mont','100 900'),font('Brush','brush','400'),open(bg,'night'),open(fw,'show'),digits.decode(),hero.decode(),greeting.decode(),markImage.decode()]);
 bg.onseeked=fw.onseeked=()=>{if(!running&&loaded&&!scheduled)draw(pos)};
 loaded=true;volume();resetUI();$('loading').hidden=true;
}
const newCanvas=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c};
const pages=new Map();
function page(s,zero){
 const key=s+(zero?'z':'');if(pages.has(key))return pages.get(key);
 const c=newCanvas(440,384),q=c.getContext('2d');
 q.drawImage(digits,+s[0]*220,0,220,384,32,0,220,384);q.drawImage(digits,+s[1]*220,0,220,384,220,0,220,384);
 q.globalCompositeOperation='source-in';q.fillStyle=zero?'#ffe3a5':'#eeeff4';q.fillRect(0,0,440,384);
 q.globalCompositeOperation='destination-over';const g=q.createLinearGradient(0,0,0,384);g.addColorStop(0,'#242935');g.addColorStop(.495,'#202533');g.addColorStop(.5,'#151a27');g.addColorStop(1,'#191e2c');q.fillStyle=g;q.fillRect(0,0,440,384);
 q.globalCompositeOperation='source-over';q.fillStyle='#0b0c1422';q.fillRect(0,193,440,191);
 pages.set(key,c);return c
}
function plaque(x,prev,next,u,z){
 const flip=prev!==next&&u<1;let a=page(prev,z),b=page(next,z);
 ctx.save();ctx.translate(x,423);ctx.beginPath();ctx.roundRect(-220,-192,440,384,32);ctx.clip();
 if(!flip)ctx.drawImage(b,-220,-192);
 else{
  ctx.drawImage(b,0,0,440,192,-220,-192,440,192);ctx.drawImage(a,0,192,440,192,-220,0,440,192);
  const k=Math.cos(Math.PI*u),d=Math.sin(Math.PI*u),h=Math.abs(k)*192;
  ctx.fillStyle='rgba(0,0,0,'+(.27*d)+')';ctx.fillRect(-220,0,440,192);
  if(h>1){ctx.drawImage(k>0?a:b,0,k>0?0:192,440,192,-220,k>0?-h:0,440,h);ctx.fillStyle='rgba(0,0,0,'+(.46*(1-Math.abs(k)))+')';ctx.fillRect(-220,k>0?-h:0,440,h)}
 }
 ctx.fillStyle='#070a12';ctx.fillRect(-220,-2,440,4);ctx.fillStyle='#535764';ctx.fillRect(-217,-11,6,22);ctx.fillRect(211,-11,6,22);ctx.restore();
}
function parts(n){
 const sec=cfg.mode==='wall'?(86400-n%86400)%86400:n;
 return [pad(Math.floor(sec/3600)),pad(Math.floor(sec/60)%60),pad(sec%60)]
}
function track(q,s,x,y,space,maxW){
 const chars=[...s];if(!chars.length)return;
 let w=chars.reduce((a,c)=>a+q.measureText(c).width,0)+space*(chars.length-1);
 q.save();q.translate(x,y);q.scale(Math.min(1,maxW/w),1);q.textAlign='left';let x0=-w/2;
 for(let c of chars){q.fillText(c,x0,0);x0+=q.measureText(c).width+space}q.restore();
}
// Tabular alignment keeps the unchanging digits still, including narrow 1s.
function goldenClock(t){
 const left=Math.max(0,cfg.count-t),n=Math.ceil(left),zero=n===0;
 const alpha=1-sm((t-clockOff()+.1333)/.1333);
 if(alpha<=0)return;
 const base=cfg.date?421:365,day=zero?cfg.year+'   ·   01   ·   01':(cfg.year-1)+'   ·   12   ·   31';
 ctx.save();ctx.globalAlpha=alpha;
 if(cfg.date){
  ctx.font='500 55px Clock';ctx.fillStyle='#ffe6b2';ctx.textBaseline='middle';
  track(ctx,day,960,170,5,550);
  for(const side of [-1,1]){
   ctx.save();ctx.translate(960,168);ctx.scale(side,1);
   const g=ctx.createLinearGradient(324,0,632,0);
   g.addColorStop(0,'#f9ce87');g.addColorStop(1,'#ebac4600');
   ctx.fillStyle=g;ctx.fillRect(338,-1,294,2);
   ctx.translate(324,0);ctx.rotate(Math.PI/4);ctx.fillRect(-5,-5,10,10);ctx.restore()
  }
 }
 // Change the digits and date together on the beat. Only one glyph per slot.
 const a=parts(n).join(''),past=parts(n+1).join('');
 const settle=t>=1&&!zero?1-sm((t-Math.floor(t))/.145):0;
 const brush=ctx.createLinearGradient(0,base-122,0,base+122);
 brush.addColorStop(0,'#fff7de');brush.addColorStop(.42,'#ffeabb');brush.addColorStop(.73,'#f3c77f');brush.addColorStop(1,'#e5a556');
 ctx.fillStyle=brush;ctx.font='480 335px Clock';ctx.textBaseline='alphabetic';ctx.textAlign='center';
 const slots=[304,540,842,1078,1380,1616];
 for(let i=0;i<6;i++){
  const motion=a[i]===past[i]?0:settle;
  ctx.fillText(a[i],slots[i],base+117+8*motion)
 }
 ctx.globalAlpha=alpha*(zero?1:.83+.15*Math.cos(Math.PI*2*t));
 for(let x of [691,1229])for(let y of [base-53,base+53]){
  ctx.beginPath();ctx.arc(x,y,16,0,2*Math.PI);ctx.fill()
 }
 ctx.restore()
}

// Anchor every glyph by the centre of its ink, including the narrow numeral 1.
function secondsClock(t){
 if(t>=cfg.count)return;
 const n=cfg.count-Math.floor(t);
 const alpha=1-sm((t-clockOff()+.1333333)/.1333333);
 if(alpha<=0)return;
 const mono=cfg.face==='flip',frac=t-Math.floor(t),cy=cfg.date?468:414;
 const pulse=1-sm(frac/.26),word=String(n);
 ctx.save();ctx.globalAlpha=alpha;
 if(cfg.date){
  const day=(cfg.year-1)+'   ·   12   ·   31';
  ctx.font='520 51px Clock';ctx.fillStyle=mono?'#eeeeff':'#ffe6b2';ctx.textBaseline='middle';
  track(ctx,day,960,114,5,520);
  if(!mono)for(const side of [-1,1]){
   ctx.save();ctx.translate(960,112);ctx.scale(side,1);
   const g=ctx.createLinearGradient(304,0,561,0);
   g.addColorStop(0,'#f9ce87');g.addColorStop(1,'#ebac4600');
   ctx.fillStyle=g;ctx.fillRect(318,-1,243,2);
   ctx.translate(304,0);ctx.rotate(Math.PI/4);ctx.fillRect(-5,-5,10,10);ctx.restore()
  }
 }
 ctx.translate(960,cy);
 if(mono){
  const len=word.length,cell=len>2?245:302,span=len*cell-14;
  for(let i=0;i<len;i++){
   const x=i*cell-span/2;
   ctx.save();ctx.translate(x+cell/2-7,0);
   const prev=String(n+1),u=t===0||prev.length!==len||prev[i]===word[i]?1:sm(frac/.18);
   ctx.scale(1,1-.08*Math.sin(u*Math.PI));
   ctx.fillStyle='#242935';ctx.beginPath();ctx.roundRect(7-cell/2,-195,cell-14,390,25);ctx.fill();ctx.clip();
   ctx.fillStyle='#191e2c';ctx.fillRect(-cell/2,0,cell,195);
   ctx.fillStyle='#eeeff4';ctx.font='600 '+(len>2?293:366)+'px Clock';ctx.textBaseline='alphabetic';ctx.textAlign='center';ctx.fillText(word[i],0,len>2?103:128);
   ctx.fillStyle='#070a12';ctx.fillRect(-cell/2,-2,cell,4);ctx.restore()
  }
  ctx.restore();return
 }
 const tau=2*Math.PI,origin=-Math.PI/2,tip=origin+tau*Math.min(1,t/cfg.count),r=274;
 ctx.lineCap='round';ctx.lineWidth=2;ctx.strokeStyle='rgba(255,222,155,.26)';
 ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.stroke();
 for(let i=0;i<60;i++){
  const a=origin+tau*i/60,x=Math.cos(a),y=Math.sin(a),major=i%5===0;
  ctx.lineWidth=major?2.6:1.6;ctx.strokeStyle=major?'#f6cd86cd':'#ead39a73';
  ctx.beginPath();ctx.moveTo(x*261,y*261);ctx.lineTo(x*(major?248:256),y*(major?248:256));ctx.stroke()
 }
 {
  const line=ctx.createLinearGradient(-r,-r,r,r);
  line.addColorStop(0,'#d79a4f');line.addColorStop(.4,'#fff1c3');line.addColorStop(1,'#efb466');
  ctx.strokeStyle=line;ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,r,tip,origin+tau-.00001);ctx.stroke();
  const x=r*Math.cos(tip),y=r*Math.sin(tip),glow=ctx.createRadialGradient(x,y,1,x,y,32);
  glow.addColorStop(0,'#fff1b3');glow.addColorStop(.23,'#ffd37599');glow.addColorStop(1,'#ffc66900');
  ctx.fillStyle=glow;ctx.fillRect(x-33,y-33,66,66);
  ctx.fillStyle='#fff5cf';ctx.beginPath();ctx.arc(x,y,6,0,tau);ctx.fill()
 }
 ctx.font='550 400px Clock';ctx.textBaseline='alphabetic';ctx.textAlign='left';
 const box=ctx.measureText(word),w=box.actualBoundingBoxLeft+box.actualBoundingBoxRight,h=box.actualBoundingBoxAscent+box.actualBoundingBoxDescent;
 const size=Math.min(290/h,(n<10?368:406)/w)*(1+.035*pulse);
 ctx.scale(size,size);ctx.translate((box.actualBoundingBoxLeft-box.actualBoundingBoxRight)/2,(box.actualBoundingBoxAscent-box.actualBoundingBoxDescent)/2);
 const brush=ctx.createLinearGradient(0,-box.actualBoundingBoxAscent,0,box.actualBoundingBoxDescent);
 brush.addColorStop(0,'#fff7da');brush.addColorStop(.38,'#ffe8ae');brush.addColorStop(.7,'#f6ce84');brush.addColorStop(1,'#e3a250');
 ctx.fillStyle=brush;ctx.shadowColor='rgba(255,184,74,'+(.09+.11*pulse)+')';ctx.shadowBlur=22;
 ctx.fillText(word,0,0);ctx.restore()
}

function clock(t){
 if(cfg.mode==='seconds')return secondsClock(t);
 if(cfg.face==='gold')return goldenClock(t);
 let left=Math.max(0,cfg.count-t),prev=Math.ceil(left),q=clamp(1-(left-prev+1)*30/7,0,1);
 if(left===0||left===prev||prev===1)q=0;
 const u=(q*.68+q*q*.32)*(.72+.28*q**5),a=parts(prev),b=parts(q?prev-1:prev),z=left===0;
 const fade=1-sm((t-clockOff()+.1333)/.1333);if(!fade)return;
 // Fade the entire clock as one layer so the leaves never show through.
 if(fade<1)ctx.save();
 const target=ctx;
 if(fade<1){clock.saved??=newCanvas(1920,1080);clock.saved.getContext('2d').drawImage(can,0,0)}
 for(let i=0;i<3;i++)plaque(435+i*525,a[i],b[i],u,z);
 ctx.fillStyle='#f2d6a1';for(let x of [697,1223])for(let y of [377,469]){ctx.beginPath();ctx.arc(x,y,11,0,Math.PI*2);ctx.fill()}
 if(cfg.date){ctx.font='540 59px Clock';ctx.fillStyle='#ecd7ae';ctx.textBaseline='middle';track(ctx,z?cfg.year+'  ·  01  ·  01':(cfg.year-1)+'  ·  12  ·  31',960,143,4,780)}
 if(fade<1){target.globalAlpha=1-fade;target.drawImage(clock.saved,0,0);target.restore()}
}
let gold,shine,points=[];
function makeGold(){
 gold=newCanvas(1100,488);shine=newCanvas(1100,488);const g=gold.getContext('2d',{willReadFrequently:true});
 g.translate(550,244);g.rotate(-.084);g.font='400 475px Brush';g.textAlign='center';g.textBaseline='alphabetic';
 const word=String(cfg.year),b=g.measureText(word);g.scale(869/(b.actualBoundingBoxRight+b.actualBoundingBoxLeft),303/(b.actualBoundingBoxAscent+b.actualBoundingBoxDescent));
 g.fillStyle='white';g.lineJoin='round';g.lineWidth=6;
 const x=(b.actualBoundingBoxLeft-b.actualBoundingBoxRight)/2,y=(b.actualBoundingBoxAscent-b.actualBoundingBoxDescent)/2;
 g.fillText(word,x,y);g.strokeStyle='white';g.strokeText(word,x,y);
 let pic=g.getImageData(0,0,1100,488),d=pic.data,seed=19843;
 function rng(){return ((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
 points=[];
 for(let k=0;k<d.length;k+=4)if(d[k+3]){
  let px=(k/4)%1100-550,py=Math.floor(k/4400)-244,v=(py+px*.084+151)/302,gain=rng()*23-9+5*Math.sin(py*.32+px*.04)+22*Math.sin(6*v);
  d[k]=253+gain*.38;d[k+1]=223-51*v+gain;d[k+2]=141-75*v+gain;
  if(rng()<.035)points.push([px,py,rng()*.25,rng()*96-48,rng()*96-48,rng()*8])
 }
 g.resetTransform();g.putImageData(pic,0,0)
}
function drawWish(a,begin,span){
 const wish=cfg.wish.trim();
 if(!wish||a<=begin)return;
 const fade=sm((a-begin)/span);
 ctx.save();ctx.globalAlpha=fade;ctx.font='570 54px Clock,"PingFang SC","Microsoft YaHei",sans-serif';
 ctx.fillStyle='#ffebc1';ctx.textBaseline='middle';ctx.shadowBlur=8;ctx.shadowColor='#070b17';
 const y=566+Math.max(0,cfg.scale-100)*1.95+9*(1-fade);
 const presetIndex=wishChoices.indexOf(wish);
 if(presetIndex>=0){ctx.drawImage(greeting,0,208*presetIndex,1800,208,510,y-52,900,104);ctx.restore();return}
 const chars=Array.from(wish),width=s=>Array.from(s).reduce((v,c)=>v+ctx.measureText(c).width+8,0)-8;
 const w=width(wish);
 if(w<=1100){
  track(ctx,wish,960,y,Math.min(12,8+Math.max(0,1060-w)/chars.length),1080);
 }else{
  let lines=[],loss=Infinity;
  for(let j=1;j<chars.length;j++){
   const l=chars.slice(0,j).join('').trim(),r=chars.slice(j).join('').trim();
   if(!l||!r||/^[，。、：！？；）》」.,!?]/u.test(r))continue;
   const a=width(l),b=width(r);
   let score=Math.abs(a-b)+3*Math.max(0,a-1070,b-1070);
   if(/[，。、：！？；,.!?]$/u.test(l))score-=260;
   if(/[a-zA-Z0-9]/.test(chars[j-1])&&/[a-zA-Z0-9]/.test(chars[j]))score+=500;
   if(score<loss){loss=score;lines=[l,r]}
  }
  if(!lines.length)lines=[wish];
  ctx.font='570 49px Clock,"PingFang SC","Microsoft YaHei",sans-serif';
  for(let j=0;j<lines.length;j++)track(ctx,lines[j],960,y+66*j,7,1060)
 }
 ctx.restore()
}
function title(t){
 let a=t-titleAt();if(!cfg.title||a<=0)return;
 // Keep the last photo frame fully legible even with a short title window.
 const [first,solid,caption,finish]=cfg.pace==='original'?[.17,.62,.54,.95]:cfg.pace==='slow'?[.32,1.2,1,1.57]:[.25,.95,.78,1.31];
 const stretch=Math.min(1,cfg.lead/(finish+.05)),phase=a/stretch,particleTime=phase*.62/solid;
 const op=sm((phase-first)/(solid-first)),sc=cfg.scale*.01*(1-.035*(1-op));
 ctx.save();ctx.translate(960,339);ctx.scale(sc,sc);
 if(op>0){
  ctx.globalAlpha=op;ctx.drawImage(gold,-550,-244);
  const q=shine.getContext('2d');q.globalCompositeOperation='copy';q.drawImage(gold,0,0);
  q.globalCompositeOperation='source-in';let cx=(a%3.62)*535-345;
  let g=q.createLinearGradient(cx-130,0,cx+90,70);g.addColorStop(0,'#fff0');g.addColorStop(.5,'#fff9');g.addColorStop(1,'#fff0');q.fillStyle=g;q.fillRect(0,0,1100,488);ctx.drawImage(shine,-550,-244)
 }
 ctx.globalCompositeOperation='lighter';ctx.fillStyle='#fff0b6';
 for(let i=0;i<points.length;i+=(particleTime>1?10:1)){
  let [x,y,d,dx,dy,p]=points[i],age=particleTime-d,r=(1-sm(age*2.5))**2;
  let b=sm(age*7)*(1-sm((age-.25)*2.48))*.89+(i%10===0?.52:0)*op*Math.pow(Math.sin(p+t*3),8);
  if(b<.08)continue;ctx.globalAlpha=clamp(b,0,1);let X=x*(1-.125*r)+dx*r,Y=y*(1-.125*r)+dy*r;
  ctx.fillRect(X,Y,1.9,1.9);if(i%70===0){ctx.fillRect(X-7,Y,15,1);ctx.fillRect(X,Y-7,1,15)}
 }
 ctx.restore();drawWish(phase,caption,finish-caption)
}
function markOpacity(t){
 const left=total()-t;
 return cfg.customMark ? .235*sm((3.65-left)/.6)*sm((left-1.25)/.65):0
}
function drawContact(t){
 const opacity=markOpacity(t);if(!opacity)return;
 ctx.save();ctx.globalAlpha=opacity;
 ctx.shadowColor='#05091488';ctx.shadowBlur=3;ctx.shadowOffsetY=1;
 ctx.drawImage(markImage,1560,974,270,60);
 ctx.restore()
}
function draw(t,clean=false){
 const fire=t>=fireAt(),end=t>=total()-.0001;
 ctx.drawImage(end?hero:fire?fw:bg,0,0,1920,1080);
 if(t<clockOff())clock(t);
 if(fire){title(t);if(!clean)drawContact(t)}
 $('now').textContent=timecode(t);$('seek').value=t;$('seek').style.setProperty('--done',(100*t/total())+'%');
 const active=t<transitionAt()?0:t<fireAt()?1:t<titleAt()||!cfg.title?2:3;
 all('#steps button').forEach((b,i)=>b.classList.toggle('active',i===active));
}
function nightTime(t){
 const len=bg.duration;if(Math.abs(len-fireAt())<.01)return Math.min(t,len-.03334);
 return ((len-(fireAt()-t)%len)%len+len)%len
}
function showTime(t){return clamp((t-fireAt())*11.6/cfg.duration,0,11.5666)}
function seekStill(t){
 bg.pause();fw.pause();bg.currentTime=nightTime(t);fw.currentTime=showTime(t);
 draw(t);
}
function sync(t){
 const f=t>=fireAt(),v=f?fw:bg,other=f?bg:fw;
 if(!other.paused)other.pause();
 if(!f&&fw.currentTime>.001)fw.currentTime=0;
 let want=f?showTime(t):nightTime(t);
 if(!v.seeking&&Math.abs(v.currentTime-want)>.12)v.currentTime=want;
 v.playbackRate=f?11.6/cfg.duration:1;
 if(v.paused&&!v.ended)v.play().catch(()=>{});
}
async function audioReady(){
 if(!ac){
  ac=new (window.AudioContext||window.webkitAudioContext)();
  bus=ac.createGain();bus.connect(ac.destination);recordBus=ac.createMediaStreamDestination();bus.connect(recordBus);
  for(const k of ['music','ticks','fx']){gainNodes[k]=ac.createGain();gainNodes[k].connect(bus)}
  audioReady.pending=Promise.all(['score','tick','bloom'].map(async k=>{buf[k]=await ac.decodeAudioData(bytes(k).buffer)}));
 }
 await ac.resume();await audioReady.pending;volume();
}
function volume(){
 if(ac){bus.gain.value=mute?0:1;for(let k in gainNodes)gainNodes[k].gain.value=cfg[k]*.01}
 $('volicon').setAttribute('d',mute?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14')
}
function stopVoices(){for(let s of voices){try{s.stop()}catch{}}voices=[]}
function cue(t,wait=0){
 stopVoices();let zero=ac.currentTime+wait;
 function sound(k,b,start,offset,len,speed=1,level=1){
  let skip=Math.max(0,t-start);
  if(skip>=len-.00001)return;
  let v=ac.createBufferSource(),g=ac.createGain();v.buffer=buf[b];v.playbackRate.value=speed;v.connect(g);g.connect(gainNodes[k]);g.gain.value=level;
  const when=zero+Math.max(0,start-t);
  v.start(when,offset+skip*speed,(len-skip)*speed);voices.push(v)
 }
 let extra=Math.max(0,cfg.count-10),rate=11.6/cfg.duration;
 for(let i=Math.floor(t);i<extra;i++)sound('ticks','tick',i,i%2,.49,1,.87);
 sound('ticks','tick',extra,10-Math.min(10,cfg.count),Math.min(10,cfg.count));
 const lead=Math.min(10,fireAt());
 sound('music','score',fireAt()-lead,10-lead,lead);
 sound('music','score',fireAt(),10,cfg.duration,rate);
 sound('fx','bloom',fireAt(),10,cfg.duration,rate);
}
function controls(){
 const playing=running||scheduled;
 $('playlabel').textContent=scheduled?'取消':running?'暂停':modePreview||pos===0?'播放':pos>=total()?'重播':'继续';
 $('playicon').setAttribute('d',playing?'M6 4H10V20H6Z M14 4H18V20H14Z':'M6 4L20 12L6 20Z');
 $('arm').textContent=scheduled?'取消定时':'按本机时间跨年';
 const locked=!!rec||!!scheduled;
 all('aside input,aside select,#tryTitle,#reset,#steps button,.mini button,#seek,#replay,#present').forEach(v=>v.disabled=locked);
 $('export').disabled=!!scheduled;$('arm').disabled=!!rec;$('play').disabled=!!rec;
 $('mute').disabled=!!rec;
 if(!locked){$('lead').disabled=!cfg.title;$('scale').disabled=!cfg.title;$('wish').disabled=!cfg.title;$('wishList').disabled=!cfg.title;$('pace').disabled=!cfg.title;$('tryTitle').disabled=!cfg.title&&!cfg.customMark}
}
let awaitingStart=false;
function stop(){
 awaitingStart=false;
 clearTimeout(waitTimer);request++;running=false;scheduled=0;bg.pause();fw.pause();stopVoices();controls();
 if(wake){wake.release().catch(()=>{});wake=null}
}
async function lock(){if(wake&&!wake.released)return;if(navigator.wakeLock)try{let w=await navigator.wakeLock.request('screen');if(running||scheduled)wake=w;else await w.release()}catch{}}
let animation=0,waitTimer=0;
function animate(){
 cancelAnimationFrame(animation);
 if(scheduled){
  const dt=(scheduled-Date.now())/1000;
  if(dt>0){
   const q=Math.ceil(dt),m=pad(Math.floor(q/60)%60),h=pad(Math.floor(q/3600)),s=pad(q%60);
   status('已定时 · 距开始倒计时还有 '+h+':'+m+':'+s+'。请保持页面可见、设备唤醒。');
   draw(0);ctx.save();ctx.fillStyle='#ffdd9b';ctx.font='500 36px Clock, sans-serif';ctx.textAlign='center';ctx.fillText('等待开始   '+h+':'+m+':'+s,960,cfg.mode==='seconds'?799:715);ctx.restore();
   if(dt>.25)waitTimer=setTimeout(animate,Math.min(1000,(dt-.15)*1000));else animation=requestAnimationFrame(animate);return
  }
  scheduled=0;if(-dt>=total()){jump(total());status('跨年已结束，已保留最后一帧。')}else start(Math.max(0,-dt));return
 }
 if(!running)return;
 const t=ms()-anchor;
 if(t>=total()){
  pos=total();stop();draw(pos);
  if(rec)endRecord(false);else if(cfg.ending==='loop')start(0);else status('播放结束，已保留最后一帧。点击画面可重新播放。');
  return
 }
 pos=Math.max(0,t);sync(pos);draw(pos);
 if(rec)status('正在录制 '+timecode(pos)+' / '+timecode(total())+'　请保持页面可见。');
 animation=requestAnimationFrame(animate)
}
async function start(at=0,armed=false,record=false){
 if(!loaded||rec)return;hideBar();stop();const mark=request;
 modePreview=false;pos=clamp(at,0,total());if(pos>=total())pos=0;
 seekStill(pos);
 try{await audioReady()}catch(e){inform('声音未加载，请用新版 Chrome 打开网页。');return}
 if(mark!==request)return;
 if(armed){
  const target=new Date(cfg.year,0,1,0,0,0).getTime(),begin=target-cfg.count*1000;
  if(target<=Date.now()){inform('所选年份的零点已过，请在「画面」里修改年份。');return}
  scheduled=begin;lock();controls();animate();return
 }
 if(record&&!beginRecord())return;
 running=true;controls();note();lock();anchor=ms()-pos;cue(pos);animate()
}
function jump(t){if(!loaded||rec||scheduled)return;stop();modePreview=false;pos=clamp(t,0,total());seekStill(pos);controls();note()}
function toggle(){
 if(!loaded||rec)return;
 if(scheduled){stop();jump(0);return}
 if(running){stop();status('已暂停。');return}
 start(modePreview||pos>=total()?0:pos)
}
function showWishEditor(){
 $('wishEditor').hidden=$('wishList').value!=='custom'||!cfg.title;
 $('wishCount').textContent=$('wish').value.length+' / 32'
}
$('wishList').onchange=()=>{
 if(!loaded||scheduled||rec)return;
 const value=$('wishList').value;
 $('wish').value=value==='custom'?(draftWish??(cfg.wish||'')):value==='off'?'':value;
 change('wish');
 if(value==='custom'){$('wish').focus();$('wish').select()}
};
$('wish').addEventListener('input',()=>{draftWish=$('wish').value});
function resetUI(){
 const choice=wishChoices.includes(cfg.wish)?cfg.wish:cfg.wish?'custom':'off';
 $('wishList').value=choice;draftWish=choice==='custom'?cfg.wish:null;
 for(let k in defaults){let el=$(k);if(typeof defaults[k]==='boolean')el.checked=cfg[k];else el.value=cfg[k]}
 refresh();makeGold();modePreview=true;pos=0;seekStill(pos);controls();note()
}
function refresh(){
 showWishEditor();
 $('modeQuick').value=cfg.mode;
 $('timingZero').hidden=numberMode();
 $('timingHint').textContent=numberMode()?'倒数到 1，数字淡出后立即放烟花。':'显示 00:00:00，等时钟完全消失再放烟花。';
 const transition=document.querySelector('[data-step="1"]');
 transition.firstChild.nodeValue=numberMode()?'最后 1 秒':'归零';
 cfg.lead=Math.min(cfg.duration,cfg.lead);$('lead').max=cfg.duration;$('lead').value=cfg.lead;
 for(let k of ['music','ticks','fx','scale'])$(k+'out').textContent=cfg[k]+'%';
 $('length').textContent=timecode(total());$('seek').max=total();
 all('[data-count]').forEach(b=>b.classList.toggle('active',+b.dataset.count===cfg.count));
 all('[data-step]').forEach((b,i)=>{b.hidden=(i===3&&!cfg.title)||(i===1&&numberMode()&&cfg.count===1);b.querySelector('span').textContent=timecode([0,transitionAt(),fireAt(),titleAt()][i])});
 $('steps').style.gridTemplateColumns='repeat('+(all('#steps button:not([hidden])').length)+',1fr)';controls()
}
function change(k){
 if(!loaded||rec||scheduled)return;
 const el=$(k);
 if(el.type==='checkbox')cfg[k]=el.checked;
 else if(typeof defaults[k]==='number'){
  let n=el.value===''?defaults[k]:clamp(+el.value,+el.min,+el.max);
  cfg[k]=+n.toFixed(k==='count'||k==='year'?0:2);el.value=cfg[k]
 }else cfg[k]=el.value;
 refresh();
 if(['music','fx','ticks'].includes(k)){volume();return}
 if(k==='ending')return;
 if(k==='year')makeGold();
 let end=['year','customMark','title','wish','scale','lead','pace'].includes(k);
 jump(k==='customMark'?total()-2.45:end?total():k==='hold'||k==='gap'?Math.max(0,cfg.count-1):k==='duration'?fireAt():0);
 modePreview=true;controls()
}
for(let k in defaults){const el=$(k);el.addEventListener(['range','text'].includes(el.type)?'input':'change',()=>change(k))}
$('modeQuick').onchange=()=>{$('mode').value=$('modeQuick').value;change('mode')};
all('[data-count]').forEach(b=>b.onclick=()=>{$('count').value=b.dataset.count;change('count')});
all('[data-step]').forEach((b,i)=>b.onclick=()=>jump([0,transitionAt(),fireAt()+Math.min(.84,cfg.duration*.065),titleAt()+Math.min(cfg.pace==='original'?.95:cfg.pace==='slow'?1.57:1.31,cfg.lead*.97)][i]));
all('[data-tab]').forEach(b=>b.onclick=()=>{
 all('[data-tab]').forEach(v=>{v.classList.toggle('active',v===b);v.setAttribute('aria-pressed',String(v===b))});
 all('.panel').forEach(v=>v.hidden=v.id!==b.dataset.tab)
});
$('tryTitle').onclick=()=>{if(!loaded||rec||scheduled||(!cfg.title&&!cfg.customMark))return;start(Math.max(fireAt(),Math.min(titleAt(),cfg.customMark?total()-3.65:total())-.65))};
$('reset').onclick=()=>{if(!loaded)return;stop();cfg={...defaults};mute=false;volume();resetUI()};
$('play').onclick=()=>{
 const pausing=running;
 toggle();
 if(pausing)revealBar();else hideBar()
};
$('replay').onclick=()=>start(0);
$('mute').onclick=()=>{mute=!mute;volume()};
$('arm').onclick=()=>scheduled?toggle():start(0,true);
const seek=$('seek');
let drag=null;
function scrub(e){
 const box=seek.getBoundingClientRect();
 const fraction=clamp((e.clientX-box.left)/box.width,0,1);
 jump(total()*fraction)
}
seek.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0||seek.disabled||!loaded)return;
 e.preventDefault();
 seek.focus({preventScroll:true});
 seek.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,resume:running};
 scrub(e)
});
seek.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)scrub(e)});
function finishScrub(e){
 if(drag?.id!==e.pointerId)return;
 if(e.type==='pointerup')scrub(e);
 const resume=drag.resume;
 drag=null;
 if(resume&&pos<total())start(pos)
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])seek.addEventListener(type,finishScrub);
seek.oninput=()=>{if(!drag)jump(+seek.value)};
const editorFull=$('editorFull'), root=document.documentElement;
function syncEditor(){
 const editing=document.fullscreenElement===root;
 editorFull.classList.toggle('editing',editing);
 editorFull.textContent=editing?'退出全屏编辑':'全屏编辑';
 editorFull.setAttribute('aria-pressed',String(editing))
}
editorFull.hidden=!document.fullscreenEnabled||!root.requestFullscreen;
editorFull.onclick=async()=>{
 try{
  if(document.fullscreenElement===root)await document.exitFullscreen();
  else await root.requestFullscreen()
 }catch{inform('浏览器未允许全屏，请手动最大化窗口。')}
};
document.addEventListener('fullscreenchange',syncEditor);
const viewer=$('viewer'), bar=viewer.querySelector('.playbar'), full=$('fullscreen');
const fullIcon=full.querySelector('path'), enterPath=fullIcon.getAttribute('d');
let hideTimer, holdingBar=false;
function hideBar(){
 clearTimeout(hideTimer);
 holdingBar=false;
 viewer.classList.remove('show');
 if(viewer.classList.contains('wide')&&bar.contains(document.activeElement))viewer.focus({preventScroll:true})
}
function revealBar(){
 if(!viewer.classList.contains('wide'))return;
 clearTimeout(hideTimer);
 viewer.classList.add('show');
 if(!holdingBar)hideTimer=setTimeout(hideBar,2000)
}
function syncFullscreen(){
 const active=document.fullscreenElement===viewer||viewer.classList.contains('expanded');
 viewer.classList.toggle('wide',active);
 if(!active)awaitingStart=false;
 full.title=active?'退出全屏':'全屏';
 full.setAttribute('aria-label',full.title);
 fullIcon.setAttribute('d',active?'M9 3V9H3 M15 3V9H21 M21 15H15V21 M9 21V15H3':enterPath);
 hideBar();
 if(active)viewer.focus({preventScroll:true})
}
function wide(){
 if(document.fullscreenElement===viewer)return document.exitFullscreen();
 if(viewer.classList.contains('expanded')){
  viewer.classList.remove('expanded');syncFullscreen();return
 }
 const fallback=()=>{viewer.classList.add('expanded');syncFullscreen()};
 if(viewer.requestFullscreen)viewer.requestFullscreen().catch(fallback);else fallback()
}
document.addEventListener('fullscreenchange',syncFullscreen);
full.onclick=wide;
$('present').onclick=()=>{
 if(!loaded||rec||scheduled)return;
 jump(0);
 awaitingStart=true;
 wide()
};
bar.addEventListener('focusin',revealBar);
bar.addEventListener('pointerdown',()=>{
 if(viewer.classList.contains('wide')){holdingBar=true;revealBar()}
});
function releaseBar(){
 if(holdingBar){holdingBar=false;revealBar()}
}
window.addEventListener('pointerup',releaseBar);
window.addEventListener('pointercancel',releaseBar);
window.addEventListener('blur',releaseBar);
can.onclick=()=>{
 if(!viewer.classList.contains('wide')||awaitingStart){toggle();return}
 if(viewer.classList.contains('show'))hideBar();else revealBar()
};
window.addEventListener('keydown',e=>{
 const presenting=viewer.classList.contains('wide');
 if(e.code==='Escape'&&viewer.classList.contains('expanded')){wide();return}
 if(e.code==='Space'&&(presenting||!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))){
  e.preventDefault();
  if(!e.repeat&&!drag){hideBar();toggle()}
  return
 }
 if(presenting&&e.code==='Tab'&&!viewer.classList.contains('show')){
  e.preventDefault();revealBar();bar.querySelector('button:not(:disabled)')?.focus({preventScroll:true})
 }
});
$('snap').onclick=()=>{
 if(!loaded)return;
 const clean=markOpacity(pos)>0;
 if(clean)draw(pos,true);
 can.toBlob(b=>download(b,baseName()+'-画面.jpg'),'image/jpeg',.975);
 if(clean)draw(pos)
};
let chunks=[],cancelled=false;
function beginRecord(){
 if(!can.captureStream||!window.MediaRecorder){inform('当前浏览器无法录制，请使用桌面版 Chrome。');return false}
 const type=['video/mp4;codecs=avc1.42E028,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(k=>MediaRecorder.isTypeSupported(k));
 if(!type){inform('当前浏览器没有可用的视频编码器。');return false}
 const stream=can.captureStream(30);stream.addTrack(recordBus.stream.getAudioTracks()[0]);
 const ext=type.includes('mp4')?'mp4':'webm';chunks=[];cancelled=false;
 try{
 rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:15000000,audioBitsPerSecond:192000});
 rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
 rec.onstop=()=>{stream.getVideoTracks().forEach(v=>v.stop());rec=null;$('export').textContent='导出视频';controls();
  if(!cancelled&&chunks.length){
   download(new Blob(chunks,{type:'video/'+ext}),baseName()+(cfg.customMark?'-定制标识':'')+'-投屏.'+ext);status('已生成 '+ext.toUpperCase()+' 视频，请在浏览器下载记录中查看。')
  }else status('导出已取消或未完成。');
  chunks=[];
 };
 rec.onerror=()=>{cancelled=true;stop();inform('导出中断，请使用桌面版 Chrome。')};
 rec.start(1000);$('export').textContent='取消导出';inform('将实时录制 '+total().toFixed(1)+' 秒，格式为 '+ext.toUpperCase()+'。请勿切换标签页。');return true;
 }catch{rec=null;stream.getVideoTracks().forEach(v=>v.stop());inform('当前浏览器无法导出，请改用桌面版 Chrome。');return false}
}
function endRecord(cancel){if(!rec)return;cancelled=cancel;stop();if(rec.state!=='inactive')rec.stop()}
$('export').onclick=()=>rec?endRecord(true):start(0,false,true);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&rec){endRecord(true);inform('页面进入后台，已停止录制。')}else if(!document.hidden&&running){lock();cue(ms()-anchor)}else if(!document.hidden&&scheduled){clearTimeout(waitTimer);lock();animate()}});
initMedia().catch(e=>{$('loading').textContent='加载失败，请用桌面版 Chrome 打开完整的 HTML 文件。';console.error(e)});
