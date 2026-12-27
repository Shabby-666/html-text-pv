// 第二行跟着换气或重音进入。这里的数值是音频中的绝对秒数。
// 用法：{ cue入点: 第二行实际起唱秒 }；只有确实晚进的句子才加。
const pickups={};
function cover(){
 const P=window.PV||{};
 const ja=P.titleJa||'タイトル', en=P.titleEn||'Title', zh=P.titleZh||'标题';
 const music=P.music||'Music', vocal=P.vocal||'Vocal';
 words.innerHTML=`<div id="poster"><div id="brand"><b>${en}</b><i lang="zh-CN">${zh}</i></div><div id="logo" aria-label="${ja}">${Array.from(ja).map(l=>`<span class="kana">${l}</span>`).join('')}<svg id="logoberry" viewBox="-64 -78 128 145">${use('berry',0,0,.96,21)+use('shine',39,-34,.79,7,cream)+use('shine',-41,17,.73,0,cream)}</svg></div><div id="byline"><span><em>Music</em>${music}</span><svg viewBox="-25 -30 50 60"><use href="#shine"/></svg><span><em>Vocal</em>${vocal}</span></div></div>`;
 titleBits=[...words.querySelectorAll('.kana')];
}
function typeset(c){
 let [t,id,mode,lyrics='',cn='']=c;currentMode=mode;textNodes=[];block=sub=null;ghosts=[];rows=[];words.replaceChildren();
 if(mode==='title'){cover();return}
 let cap='';
 if(mode==='credits'){const P=window.PV||{},first=id==='credit';lyrics=first?(P.music||'Music'):(P.vocal||'Vocal');cn=first?(P.musicRoman||P.music||''):(P.vocalRoman||P.vocal||'');cap=first?'Music & Lyrics':'Vocal'}
 if(!lyrics)return;
 $('live').textContent=lyrics.replace(/[*/]/g,'');
 let [,kind,x,y,width]=geometry,vertical=mode==='vertical',punch=['bounce','cut','loop','spark'].includes(mode), lines=lyrics.split('/');
 let family=punch?'Drop':mode==='pen'||mode==='whisper'?'Klee':'Min';
 let longest=max(...lines.map(l=>l.replace(/\*/g,'').length));
 let height=vertical?min(583,kind==='clock'?500:565):kind==='clock'?388:493;
 let size=vertical?min(115,height/(longest*1.12+.4)):min(punch?174:mode==='pen'?111:mode==='whisper'?112:139,width/(longest*(mode==='whisper'?1.16:1.035)),height/(lines.length*1.35));
 angle=({whisper:0,cut:-3,bounce:-6,spark:-4,sway:-3.3,brush:-3.5,pen:-3,loop:-4,ink:0,float:0,vertical:0,credits:-5})[mode]||0;
 if(kind==='mirror'&&mode!=='vertical')angle*=-.75;
 if(kind==='vow')size=78;
 let inner=lines.map((s,line)=>{let highlight=false,content='';for(let ch of s){if(ch==='*'){highlight=!highlight;continue}content+=`<span class="${highlight?'ac':''}" data-row="${line}">${ch}</span>`}return `<div class="ln">${content}</div>`}).join('');
 const ornament=mode==='loop'?`<div class="ghost" style="top:-113%">${inner}</div><div class="ghost" style="top:113%">${inner}</div>`:'';
 words.innerHTML=`<div class="block ${mode}" style="left:${x}px;top:${y}px;font-family:${family};font-size:${size}px" lang="ja">${cap?`<div class="smallmark">${cap}</div>`:''}<div class="words">${inner}${ornament}</div><div lang="zh-CN" class="zh">${cn}</div></div>`;
 block=words.firstElementChild;sub=block.querySelector('.zh');rows=[...block.querySelectorAll('.words>.ln')];textNodes=rows.flatMap(l=>[...l.children]);ghosts=[...block.querySelectorAll('.ghost')];
 if(mode==='loop'){sub.style.marginTop=`${size*1.58}px`;block.style.top=`${y+size*.65}px`}
 if(mode==='vertical'&&kind==='clock'){sub.style.marginTop='48px';block.style.top='435px'}
 const box=block.querySelector('.words');let measured=box.getBoundingClientRect().width/(frame.clientWidth/1600);
 if(!vertical&&measured>width*1.036){size*=width/measured;block.style.fontSize=size+'px'}
 if(sub.offsetWidth>width)sub.style.fontSize=(28*width/sub.offsetWidth)+'px';
}
function animateWords(t,d,len,pulse){
 const mode=currentMode;
 if(mode==='title'){
  const v=idle?5:d;titleBits.forEach((n,i)=>{const enter=pop((v-.06*i)/.32);n.style.transform=`translateY(${(1-enter)*54+(idle?0:sin(t*5+i)*3)}px) scale(${enter*(1+.018*pulse)})`;n.style.opacity=String(clamp(enter*2))});
  $('logoberry').style.transform=`rotate(${sin(t*2.5)*5}deg) scale(${pop((v-.18)/.32)})`;
  $('byline').style.opacity=clamp((v-.33)*4);$('brand').style.opacity=clamp(v*4);return;
 }
 if(!block)return;
 const m=textNodes.length,span=min(len*.32,mode==='pen'?.61:mode==='whisper'?.54:.33),tail=clamp((len-d)/.087),enter=out(d/.31),bounce=mode==='bounce'||mode==='spark';
 let overshoot=(bounce?.035:mode==='cut'?.021:0)*pulse;
 block.style.transform=`translate(-50%,-50%) rotate(${angle+(mode==='sway'?sin(d*3.9)*1.4:0)}deg) scale(${(1+overshoot)*(mode==='whisper'?.965+.035*clamp(d/len):1)})`;
 sub.style.opacity=clamp((d-.05)*6)*tail;sub.style.transform=`translateY(${(1-enter)*15}px)`;
 if(mode==='credits')block.firstElementChild.style.opacity=enter*tail;
 let base=cues[index]?.[0],pickup=pickups[base];
 textNodes.forEach((el,j)=>{
  let row=Number(el.dataset.row),n=row?j-rows[0].childElementCount:j;
  let delay=span*j/max(m-1,1);
  if(pickup){let first=rows[0].childElementCount;delay=row?pickup-base-.085+Math.min(.255,span)*n/max(1,m-first-1):min(.3,span)*j/max(1,first-1)}
  if(row===2)delay+=.68;
  let progress=reduced?1:clamp((d-delay)/min(.21,len*.21)),r=1-out(progress),x=0,y=0,rot=0,z=1,inkFlow=1;
  if(bounce){let q=pop(progress);z=.62+.38*q;y=61*(1-q)-6*sin(t*5.5+j);rot=(j%2?12:-12)*(1-q)+2*sin(t*3+j);if(mode==='spark')rot+=sin(t*5+j)*4}
  else if(mode==='vertical'){y=-27*r;x=8*r;rot=-8*r}
  else if(mode==='cut'){x=(el.dataset.row==='0'?-65:65)*r;z=1+.24*r}
  else if(mode==='pen'){inkFlow=out(progress);el.style.clipPath=`inset(0 ${(1-inkFlow)*100}% 0 0)`;y=6*r}
  else if(mode==='loop'){y=26*r+cos(t*5.65+j*.88)*7;z=.86+.14*pop(progress)}
  else if(mode==='float'||mode==='sway'){y=40*r+7*sin(t*3.7+j*.9);x=-16*r;rot=9*r+2*sin(t*2.4+j*.8)}
  else if(mode==='whisper'){y=(j%2?12:-12)*r;x=(j-(m-1)*.5)*12*r}
  else{y=30*r;x=mode==='ink'?0:-29*r;rot=mode==='brush'?-14*r:0;z=mode==='credits'?.8+.2*pop(progress):1}
  if(!reduced&&el.classList.contains('ac')&&mode!=='pen')z*=1+.018*pulse;
  el.style.opacity=String(clamp(progress*1.65)*tail);el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${z.toFixed(3)})`;
 });
 for(let i=0;i<ghosts.length;i++){ghosts[i].style.transform=`translateX(${(i?1:-1)*(34+28*sin(t*3)+50*(1-enter))}px)`;ghosts[i].style.opacity=.22*enter*tail}
}
function render(t){
 let i=idle?-1:cues.findLastIndex(c=>c[0]<=t);let c=i<0?[0,'cover','title']:cues[i];
 if(index!==i){
  if(shot!==c[1]||i===-1){let j=i;while(j>0&&cues[j-1][1]===c[1])j--;start=j<0?0:cues[j][0];makeScene(c[1])}
  index=i;typeset(c);
 }
 let d=idle?5:max(0,t-c[0]),sd=idle?5:max(0,t-start),len=i===-1?20:(cues[i+1]?.[0]||duration())-c[0],pulse=idle?0:pow(1-fract(t/beat+.003),4);
 let a=reduced?(idle?0:start+1):t;
 moveArt(a,reduced?1:sd,reduced?0:pulse);animateWords(a,reduced?len*.64:d,len,reduced?0:pulse);
 let wipe=!idle&&!reduced&&sd<.225&&['cover','credit','credit2','rush','rush2','final','nova','flowers','letter','clock','road2','rain','vow2','fin'].includes(shot);
 cut.style.display=wipe?'block':'none';
 if(wipe){let x=out(sd/.226);cut.style.background=paletteNow[0]===red?cream:red;cut.style.transform=`translateX(${x*102}%) skewX(-11deg) scaleX(1.12)`}
 if(!idle){$('seek').value=t;$('seek').style.setProperty('--pct',t/duration()*100+'%');let label=format(t)+' / '+format(duration());if($('time').value!==label)$('time').value=label}
}
function fit(){const w=min(player.clientWidth,player.clientHeight*16/9);frame.style.width=w+'px';frame.style.height=w*9/16+'px';film.style.transform=`scale(${w/1600})`}
const player=$('player');const duration=()=>isFinite(audio.duration)?audio.duration:(Number((window.PV||{}).duration)||0);
const format=v=>[floor(v/60),floor(v%60)].map(a=>String(a).padStart(2,'0')).join(':');
const icon=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
function drawControls(){
 $('toggle').innerHTML=icon(audio.paused?'M5 2L22 12L5 22Z':'M5 3H10V21H5ZM14 3H19V21H14Z');
 $('mute').innerHTML=icon('M2 9H6L12 4V20L6 15H2Z'+(audio.muted?'M15 8L18.5 11L22 8L23 9L20 12L23 15L22 16L18.5 13L15 16L14 15L17 12L14 9Z':'M15 8Q20 12 15 16L14 14.5Q17 12 14 9.5ZM18 4Q27 12 18 20L17 18.4Q24 12 17 5.6Z'));
 $('mute').setAttribute('aria-pressed',audio.muted);$('toggle').setAttribute('aria-label',audio.paused?'播放':'暂停');
}
function hint(s){$('notice').textContent=s;$('notice').classList.add('up');clearTimeout(noteTimer);noteTimer=setTimeout(()=>$('notice').classList.remove('up'),2200)}
function wake(ms=1800){if(idle)return;controls.classList.add('show');frame.classList.remove('vanish');clearTimeout(hideTimer);if(!audio.paused)hideTimer=setTimeout(()=>{if(!controls.matches(':focus-visible')&&!controls.querySelector(':focus-visible')){controls.classList.remove('show');frame.classList.add('vanish')}},ms)}
function loop(now){
 if(!active)return;
 const interval=idle?1000/25:1000/60;
 if(now-stamp>=interval-.9){render(idle?now/1000:audio.currentTime);stamp=now}
 if((idle&&!reduced)||!audio.paused)run=requestAnimationFrame(loop);else active=false;
}
function startLoop(){cancelAnimationFrame(run);stamp=0;active=true;run=requestAnimationFrame(loop)}
function showCover(end=false){idle=true;finished=end;index=-2;openPV.classList.add('on');controls.hidden=true;frame.classList.remove('vanish');$('goLabel').textContent=finished?'重播 PV':'播放 PV';render(performance.now()/1000);startLoop()}
function watch(){if(!idle)return;idle=false;openPV.classList.remove('on');controls.hidden=false;index=-2;shot='';render(audio.currentTime)}
async function play(){if(audio.error)audio.load();if(finished||audio.ended)audio.currentTime=0;finished=false;watch();try{await audio.play()}catch(err){if(err.name!=='AbortError'){showCover();hint('音频无法播放，请检查声音输出或用新版浏览器打开。')}}}
function toggle(){if(audio.paused)play();else audio.pause()}
function seek(t){if(!Number.isFinite(t))return;finished=false;watch();audio.currentTime=max(0,min(t,duration()-.008));render(audio.currentTime);wake()}
async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else if(player.requestFullscreen)await player.requestFullscreen();else if(player.webkitRequestFullscreen)player.webkitRequestFullscreen();else hint('此浏览器不支持页面全屏，可横屏观看')}catch{hint('全屏不可用，可尝试在浏览器中按 F11')}}
function subtitles(){const hide=film.classList.toggle('nocn');$('cn').setAttribute('aria-pressed',String(!hide));hint(hide?'已隐藏中文意译':'已显示中文意译')}
function wiring(){
 openPV.onclick=play;$('toggle').onclick=toggle;$('full').onclick=fullscreen;$('cn').onclick=subtitles;$('mute').onclick=()=>audio.muted=!audio.muted;
 audio.addEventListener('play',()=>{drawControls();wake(1200);startLoop()});audio.addEventListener('pause',()=>{drawControls();if(!idle){render(audio.currentTime);wake()}});
 audio.addEventListener('ended',()=>showCover(true));audio.addEventListener('volumechange',drawControls);audio.addEventListener('loadedmetadata',()=>{$('seek').max=duration()});
 audio.addEventListener('error',()=>{if(!idle){audio.pause();showCover();hint('音频播放中断，请检查声音输出后重试。')}});
 audio.addEventListener('seeked',()=>{if(!idle)render(audio.currentTime)});
 $('seek').oninput=e=>seek(+e.target.value);controls.addEventListener('pointerup',e=>{if(e.target.closest('button,input'))e.target.closest('button,input').blur()});
 frame.addEventListener('pointermove',()=>wake());frame.addEventListener('pointerleave',()=>wake(400));
 let clickTimer=0;
 film.addEventListener('click',e=>{if(e.target.closest('button')||idle)return;if(matchMedia('(pointer: coarse)').matches&&!controls.classList.contains('show')){wake();return}clearTimeout(clickTimer);if(e.detail<2)clickTimer=setTimeout(toggle,205)});
 film.addEventListener('dblclick',e=>{if(e.target.closest('button'))return;clearTimeout(clickTimer);fullscreen()});
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;const k=e.key.toLowerCase();
  if(k===' '&&e.target.matches('button:focus-visible'))return;
  if(k===' '||k==='k'){e.preventDefault();if(!e.repeat)toggle()}
  else if(k==='arrowright'||k==='arrowleft'){e.preventDefault();seek((idle?0:audio.currentTime)+(k==='arrowright'?5:-5))}
  else if(k==='f'&&!e.repeat)fullscreen();else if(k==='c'&&!e.repeat)subtitles();else if(k==='m'&&!e.repeat){audio.muted=!audio.muted;wake()}
  else if(k==='home'&&!idle){e.preventDefault();seek(0)}
 });
 window.addEventListener('resize',fit);document.addEventListener('fullscreenchange',fit);document.addEventListener('visibilitychange',()=>{if(!document.hidden){fit();if(!idle)render(audio.currentTime)}});
}
async function boot(){
 fit();wiring();drawControls();const encoded=$('sound');audio.src='data:audio/mpeg;base64,'+encoded.textContent.trim();encoded.remove();
 await Promise.allSettled(['Min','Drop','Klee'].map(f=>document.fonts.load('50px '+f,((window.PV||{}).titleJa)||'あ')));
 showCover();$('busy').hidden=true;
}
