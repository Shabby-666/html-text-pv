const $ = id => document.getElementById(id);
const PV = window.PV || {};
const {sin,cos,PI,abs,max,min,pow,floor} = Math, TAU=PI*2, beat=60/(Number(PV.bpm)||108);
const clamp=x=>min(1,max(0,x)), fract=x=>x-floor(x), out=x=>1-(1-clamp(x))**3;
const pop=x=>{x=clamp(x)-1;return 1+2.2*x*x*x+1.2*x*x};
const ink='#191b37', red='#ed214e', cream='#fff6e3', pink='#ff94ab', gold='#ffdf88';
const palette={
 vanilla:[cream,ink,red,'#ff9a99'], soda:['#a9e2ec',ink,'#db194b',cream],milk:['#ffdee0',ink,'#cb1044',cream], ruby:[red,cream,gold,'#ff7594'],
 navy:[ink,cream,'#ff738e','#454e85'], midnight:['#202555',cream,gold,'#4758a1'], rain:['#202d50','#fff8eb','#98dbed','#5e86a2'], frost:['#c3d2ed',ink,'#b8154a','#f8f5ef'], plum:['#481e42','#ffecd1','#ff8aab','#88507b']
};
// 画面预设：色板、构图、主字中心和排字宽度、镜头运动。
const cuts={
 seed:['vanilla','tick',800,450,1100],call:['ruby','halo',800,452,1180],cover:['vanilla','poster',414,450,650],credit:['vanilla','fruit',490,443,750],credit2:['navy','singer',1098,455,755],
 a:['milk','portrait',438,459,755],b:['vanilla','fruit',492,454,814],stars:['navy','orbit',800,455,1110],eye:['vanilla','detail',423,456,730],
 flora:['milk','garden',800,440,990],reverse:['soda','mirror',1168,451,742],vow:['navy','vow',800,444,1080],rush:['vanilla','jump',446,456,750],nova:['midnight','orbit',800,448,1090],pop:['milk','two',801,447,1120],red:['ruby','rays',800,448,1210],rush2:['ruby','mirror',1164,454,748],petal:['soda','garden',800,447,1090],
 letter:['vanilla','note',800,453,1120],sky:['midnight','moon',511,460,838],night:['navy','orbit',800,450,1130],sweet:['milk','fruit',486,450,815],quiet:['vanilla','still',452,467,730],clock:['frost','clock',800,448,1040],blue:['frost','mirror',1174,446,743],rain:['rain','moon',479,446,806],storm:['rain','rainfall',800,443,1090],rain2:['rain','garden',800,442,1080],vow2:['vanilla','vow',800,450,1080],
 final:['ruby','jump',445,454,725],nova2:['navy','orbit',800,448,1080],flush:['vanilla','two',800,447,1110],flowers:['milk','garden',800,448,1080],call2:['ruby','halo',800,454,1180],road:['soda','portrait',432,457,746],dance:['vanilla','two',800,448,1070],road2:['vanilla','mirror',1166,451,734],last:['navy','orbit',800,449,1210],fin:['vanilla','halo',800,456,1200],stop:['vanilla','seal',800,450,1000]
};
const art=$('art'),film=$('film'),words=$('lettering'),frame=$('frame'),audio=$('audio'),controls=$('controls'),openPV=$('open'),cut=$('irisCut');
const use=(name,x=0,y=0,size=1,r=0,fill='currentColor',attrs='')=>`<use href="#${name}" transform="translate(${x} ${y}) rotate(${r}) scale(${size})" fill="${fill}" color="${fill}" ${attrs}/>`;
const circle=(x,y,r,fill,stroke='none',w=1,a=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" opacity="${a}"/>`;
const ring=(x,y,r,color,w=2,a=1)=>circle(x,y,r,'none',color,w,a);
const ellipse=(x,y,rx,ry,rot,color,a=1,w=2)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${x} ${y})" fill="none" stroke="${color}" stroke-width="${w}" opacity="${a}"/>`;
const path=(d,color,w,a=1)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" opacity="${a}" stroke-linecap="round"/>`;
const group=(id,content)=>`<g id="${id}">${content}</g>`;
const rnd=i=>fract(sin(i*133.73+10)*7291.91);
const rep=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const rotate=(x,y,a)=>`rotate(${a} ${x} ${y})`;
const zoom=(x,y,s)=>`translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})`;
let shot='',composition='',start=0,index=-2,stamp=0,currentMode='',paletteNow,geometry,parts={},motes=[],lights=[],textNodes=[],block,sub,rows,angle=0,ghosts=[],pulses=[],titleBits=[];
let idle=true,finished=false,run=0,hideTimer=0,noteTimer=0,active=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function girl(){
 return group('girl',use('body')+group('scarf',use('ribbon'))+use('head')+group('pupil',use('eyeArt'))+group('closed',use('shut'))+group('hairMove',use('mane'))+group('drop',`<path d="M243 415Q225 441 240 446Q257 448 243 415" fill="#a2edff" stroke="#409ebd" stroke-width="2"/><ellipse cx="240" cy="437" rx="3.5" ry="5" fill="white"/>`)+group('earring',use('jewel')));
}
function field(fc,count){return rep(count,i=>{let x=rnd(i+14)*1600,y=rnd(i+200)*900;return circle(x,y,1+rnd(i)*2.4,fc,'none',0,.17+.6*rnd(i+90))})}
function rays(x,y,col){return group('burst',rep(42,i=>{let a=i*TAU/42,b=a+.053;return `<path d="M${x} ${y}L${x+cos(a)*1470} ${y+sin(a)*1470}L${x+cos(b)*1470} ${y+sin(b)*1470}Z" fill="${col}" opacity=".26"/>`}))}
function flora(ac,fc,mute){return rep(14,i=>{const x=i<7?rnd(i)*256:1344+rnd(i)*256,y=(i%7)*161-43;let r=1.2+rnd(i+50)*2.3;return `<g transform="translate(${x} ${y})">`+group('bloom'+i,use('flower',0,0,r,i*51,[ac,mute,fc,mute][i%4]))+'</g>'})}
function clock(fc,ac,mute,bg){return `<g transform="translate(800 450)">`+circle(0,0,422,mute)+ring(0,0,422,fc,2)+ring(0,0,409,fc,1)+rep(60,i=>`<path d="M0 -396V${i%5?-378:-356}" transform="rotate(${i*6})" stroke="${i%5?fc:ac}" stroke-width="${i%5?2:6}"/>`)+ring(0,0,345,fc,1,.3)+group('minute',path('M0 -360V60',ac,5))+group('hour',path('M0 -261V54',fc,8))+circle(0,0,12,fc)+circle(0,0,319,mute,'none',1,.85)+'</g>'}
function makeScene(id){
 shot=id;geometry=cuts[id];let [pal,k]=geometry;composition=k;paletteNow=palette[pal];const [bg,fc,ac,mute]=paletteNow;
 const dark=['navy','midnight','rain','plum'].includes(pal),rain=pal==='rain',hot=pal==='ruby';
 const theme=hot?cream:red;
 const center=geometry[2]===800;
 film.style.backgroundColor=bg;
 for(const [key,value] of Object.entries({fc,ac,rim:bg,sh:dark||hot?'#81254b':'#ff9baa'}))film.style.setProperty('--'+key,value);
 let under='',main='',front='',floating='',sparkles='',portrait=['poster','portrait','mirror','singer','jump','detail','still','moon'].includes(k);
 if(dark)under+=field(cream,185);
 if(portrait){
  const rev=k==='mirror'||k==='singer';
  const close=k==='detail'||k==='still';
  let shade=hot?'#ffafa2':dark?'#8799e2':pal==='soda'?cream:red;
  if(k==='moon')shade=rain?'#add3e7':'#ffdfb1';
  if(k==='poster'||k==='portrait'||k==='jump')under+=path('M-25 615Q177 468 56 239Q-3 125 64 49T220 -23',ac,2.5,.64)+path('M-50 650Q200 501 67 241Q0 80 122 -5',ac,1,.35);
  let plate=circle(1282,401,463,shade)+`<g opacity=".11">${circle(1282,401,458,'url(#dots)')}</g>`+ring(1282,401,480,shade,2,.65)+ring(1282,401,499,shade,1,.42)+ellipse(1251,429,718,266,-57,fc,.56)+ellipse(1360,414,635,214,-50,cream,.94,3);
  if(k==='poster')plate+=use('shine',813,256,1.26,8,ink)+use('shine',862,187,.55,8,red)+use('shine',794,708,.65,12,red)+use('star',1490,64,.65,12,cream);
  if(k==='jump')plate=rays(1250,430,mute)+plate;
  if(close)plate=`<rect x="810" y="0" width="790" height="900" fill="${k==='still'?mute:ac}"/>`;
  const place=close?'translate(564 -345) scale(1.81)':k==='poster'?'translate(757 1) scale(1.018)':k==='moon'?'translate(831 43) scale(.988)':'translate(775 -18) scale(1.054)';
  let person=`<g transform="${place}">${girl()}</g>`;
  if(close)person=`<clipPath id="panel"><path d="M865 0H1600V900H750Z"/></clipPath><g clip-path="url(#panel)">${person}</g>`;
  let deco=use('shine',1422,318,1.06,12,cream)+use('shine',1459,294,.45,12,gold)+use('shine',924,657,.79,-14,cream);
  deco+=path('M807 934C811 728 1126 723 1068 843C1028 919 959 856 1095 804C1195 766 1520 799 1650 637',hot?cream:red,3);
  if(!close)deco+=use('flower',1533,728,.78,22,cream)+use('shine',1503,655,.65,13,gold);
  main+=`<g${rev?' transform="translate(1600 0) scale(-1 1)"':''}>${plate}${person}${close?'':deco}</g>`;
 }else if(k==='fruit'){
  under+=circle(1179,441,330,mute)+ring(1179,441,350,red,3)+ring(1179,441,362,red,1)+ellipse(1179,441,511,174,-36,fc,.9)+ellipse(1179,441,512,184,-36,fc,.5,1);
  main+=`<g transform="translate(1179 486)">${group('fruit',use('berry',0,0,4.45,15))}</g>`+use('shine',993,405,2.45,5,cream)+use('shine',1340,672,1.75,12,ink);
 }else if(k==='orbit'||k==='rainfall'){
  under+=ellipse(800,450,984,332,-21,mute,1)+ellipse(800,450,1014,344,-21,mute,.55)+ring(800,450,554,mute,3,.9)+ring(800,450,582,mute,1)+ring(800,450,1060,ac);
  main+=group('orbit',use('star',800,32,1.1,0,gold)+use('shine',800,851,1.35,0,cream)+use('shine',186,450,1.35,0,ac)+use('star',1414,450,1.1,0,cream));
  front+=path('M-30 731L425 550M1210 229L1664 42',ac,3,.9)+use('shine',423,550,1.3,29,cream)+use('shine',1206,232,1.1,23,ac);
 }else if(k==='garden'){
  under+=ring(800,450,515,fc,2,.34)+ellipse(800,450,752,398,-8,fc,.34);
  if(id==='flowers')under+=rays(800,450,cream);
  main+=flora(rain?mute:red,rain?'#405978':cream,rain?'#aac7d9':'#ffa2ad');
 }else if(k==='clock'){
  under+=ellipse(800,445,1000,219,-22,ink,.35)+ellipse(800,445,1000,238,-22,ink,.3);
  main+=clock(fc,ac,mute,bg);front+=use('berry',363,619,1.12,31)+use('flower',1200,285,.72,17,cream);
 }else if(k==='note'){
  under+=`<rect width="1600" height="900" fill="#ffc3c2"/><g transform="rotate(-3 800 450)"><rect x="140" y="72" width="1340" height="784" fill="#e68d89"/><rect x="130" y="59" width="1340" height="784" fill="${bg}"/>`+rep(11,i=>path(`M219 ${153+i*60}H1386`,'#8f9ac6',1.3,.38))+path('M292 68V828','#ee5474',1.6,.34)+`<text x="193" y="235" font-family="Georgia" font-size="142" font-style="italic" fill="${ac}">“</text>`+use('berry',1330,722,1.12,22)+'</g>';
  front+=path('M-26 749Q112 811 137 691T148 636Q103 706 245 659',red,2.5);
 }else if(k==='halo'||k==='vow'||k==='rays'||k==='two'){
  if(k==='rays'||k==='two')under+=rays(800,450,mute);
  if(k==='two')under+=circle(800,450,590,bg)+ring(800,450,590,ac,2.5);
  if(k==='halo')under+=ring(800,450,605,fc,2,.55)+ring(800,450,633,fc,1,.7)+ellipse(800,450,925,337,-17,fc,.5);
  if(k==='vow')under+=ring(800,450,361,fc,1,.2)+ring(800,450,382,fc,1,.14);
  main+=group('lineArt',path('M-30 432C130 471 178 350 199 435Q214 506 174 467Q136 426 252 449M1348 450C1464 473 1426 432 1426 432Q1386 393 1401 464C1422 549 1470 428 1630 467',k==='vow'?ac:fc,2.8));
  if(k==='two')main+=group('orbit',use('berry',190,343,2.22,-27)+use('berry',1410,557,2.22,31));
 }else if(k==='tick'||k==='seal'){
  main+=group('fruit',use('berry',800,457,k==='seal'?.96:1.46,-11));
  if(k==='tick')main+=group('tickRing',ring(800,450,115,ac,3)+ring(800,450,135,fc,1.5)+use('shine',800,304,.6,0,ac));
 }
 // Three depth planes; objects stay outside the reading area.
 let specks=(k==='vow'||k==='seal'||k==='tick'||k==='still')?0:k==='poster'?10:dark?42:19;
 lights=[];motes=[];
 for(let i=0;i<specks;i++){
  let x=24+1550*rnd(i+173),y=23+854*rnd(i+289);
  if(k==='poster'){[x,y]=[[101,143],[182,221],[694,83],[757,581],[113,737],[631,811],[316,844],[81,347],[707,182],[708,739]][i]}
  else if(abs(x-geometry[2])<geometry[4]*.58&&abs(y-450)<290)y=y<450?y*.31:900-(900-y)*.31;
  if(portrait&&abs(x-((k==='mirror'||k==='singer')?547:1040))<219&&abs(y-422)<196)continue;
  const rr=.18+rnd(i+910)*(dark?.57:.68);
  sparkles+=`<g transform="translate(${x} ${y})">${group('glint'+i,use(i%5?'shine':'star',0,0,rr,i*7%42-21,[fc,ac,ac,dark?cream:fc][i%4]))}</g>`;lights.push(i);
 }
 if(k==='poster')front+=use('berry',74,75,.79,-33)+use('berry',743,682,.67,32)+use('flower',105,631,.5,0,'#ff99a9')+use('flower',668,127,.37,0,red)+use('shine',652,63,.35,23,red);
 if(k==='garden'||k==='jump'||k==='portrait'||k==='mirror'||rain||k==='two'||k==='orbit'||k==='halo'){
  const n=rain?100:k==='garden'?30:k==='orbit'?10:13;
  for(let i=0;i<n;i++){
   const x=rnd(i+20)*1850,y=rnd(i+199)*1100,v=rain?830+rnd(i+30)*480:54+rnd(i+39)*122,r=rnd(i+8);
   const fig=rain?path('M0 0L-12 53',cream,r*1.5+.6,.16+r*.27):use(k==='orbit'?'shine':i%9?'pet':'flower',0,0,.18+r*.56,0,(hot||dark)?[cream,pink,gold][i%3]:[cream,red,'#fa7b93'][i%3]);
   floating+=group('fl'+i,fig);motes.push({i,x,y,r,v,rain});
  }
 }
 art.innerHTML=`<svg class="cast" viewBox="0 0 1600 900" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><g>${under}</g>${main}${sparkles}${floating}${front}</svg>`;
 parts={};art.querySelectorAll('[id]').forEach(el=>parts[el.id]=el);
}
function tr(which,v){if(parts[which])parts[which].setAttribute('transform',v)}
function moveArt(t,d,pulse){
 const k=composition,e=out(d/.42),b=t/beat,drift=sin(t*1.71),flow=sin(t*2.33),intro=idle||k==='poster',close=k==='detail'||k==='still';
 if(parts.girl){
  const z=idle?1:1+.015*sin(d*.8)+(1-e)*(k==='jump'?.15:.05)+(k==='jump'?pulse*.028:0);
  tr('girl',`translate(${(1-e)*(intro?0:57)} ${4*drift}) ${zoom(397,410,z)}`);
  tr('hairMove',rotate(278,204,flow*.49));tr('scarf',rotate(239,778,2.8*sin(2.12*t)+2.2*flow));tr('earring',rotate(465,466,6*sin(t*2.65)+4*drift));
  let wink=min(abs((t+.4)%4.71-3.72),abs(t%8.71-6.84));
  let blink=(k==='still'&&d<2.58)||(shot==='blue'&&d>5.7)||(shot==='rain'&&d<1.03)?0:clamp((wink-.026)*14);
  tr('pupil',`translate(0 ${395*(1-blink)}) scale(1 ${max(.001,blink)})`);
  parts.closed.style.opacity=blink<.36?'1':'0';
  let tear=shot==='rain'||(k==='detail'&&d>1.1)||(shot==='blue'&&d>5.6);let u=fract((d+(k==='detail'?-1.1:0))/2.55);
  parts.drop.style.opacity=tear?String(clamp(5*u)*clamp(5-5*u)):0;tr('drop',`translate(${8*u} ${146*u*u})`);
 }
 if(parts.fruit){if(k==='tick')tr('fruit',zoom(800,450,.7+pulse*.45));else if(k!=='seal')tr('fruit',`translate(0 ${flow*14}) rotate(${drift*9}) scale(${.91+.09*e+pulse*.022})`)}
 tr('tickRing',zoom(800,450,.8+fract(b)*1.68));if(parts.tickRing)parts.tickRing.style.opacity=1-fract(b);
 tr('burst',rotate(k==='jump'?1250:800,k==='jump'?430:450,t*3));tr('orbit',rotate(800,450,k==='two'?11*sin(t*2.1):d*17));
 tr('minute',`rotate(${floor(b)*6})`);tr('hour',`rotate(${b*.5+50})`);
 if(k==='garden')for(let i=0;i<14;i++)tr('bloom'+i,`rotate(${(i%2?1:-1)*8*t}) scale(${.95+.05*flow+.027*pulse})`);
 for(let i of lights)tr('glint'+i,`scale(${.79+.3*sin(t*3.6+i*1.51)+.13*pulse})`);
 for(let m of motes){let {i,x,y,r,v,rain}=m; y=(y+t*v)%1100-85;x=(x+1990+t*32+sin(t+i*3)*52-(rain?.225*y+32*t:0))%1850-80;let dim=abs(x-geometry[2])<geometry[4]*.57&&abs(y-450)<302;parts['fl'+i].style.opacity=dim?(rain?.28:.085):.91;tr('fl'+i,`translate(${x} ${y})${rain?'':` rotate(${i*46+t*80}) scale(${.8+.18*cos(t*2+i)} 1)`}`)}
}
