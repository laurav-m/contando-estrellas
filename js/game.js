
const $=id=>document.getElementById(id),C=$('c'),g=C.getContext('2d'),W=960,H=540,rnd=Math.random,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let S='menu',L=0,lives=3,stars=0,s0=0,paused=0,T=0,cx=0,cy=0,tt=0,msg='',msgT=0,tr=null,P=[],ST=[],CP=[],GO=null,pa=[],SS=[],pl,rs,wy=0,spT=0,inv=0,jb=0,coy=0,bottom=800,finT=0,beat=0;
const K={},SF=[...Array(140)].map(()=>[rnd()*W,rnd()*H,rnd()*1.6+.5]);
const LV=[
{n:'ROTO',col:'#d6212b',d:'Roto nos ha dejado que no pasarás de nivel',m:[196,233,262,294,175]},
{n:'RAYITO DE LUZ',col:'#fff',d:'Ahora nuestros ojos están rojos desde que no estás tú',m:[330,392,440,523,587]},
{n:'SI FUERA POR MÍ',col:'#fff',d:'Si fuera x mí no terminaría tu partida aquí',m:[262,311,349,392,466]},
{n:'FUGAZ',col:'#ff4a55',d:'Lo sentimos comunicarte que tu fugaz aventura acaba aquí',m:[220,247,294,330,392]},
{n:'CONTANDO ESTRELLAS',col:'#ffe27a',d:'Las estrellas siguen esperándote',m:[262,330,392,494,523]}];
const rgb=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)),mix=(a,b,t)=>{const A=rgb(a),B=rgb(b);return 'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join()+')'};
function grad(a,b){const q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(0,0,W,H)}
function sp(c,x,y,r,ir,rot=-Math.PI/2){c.beginPath();for(let i=0;i<10;i++){const a=rot+i*Math.PI/5,q=i%2?ir:r;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}c.closePath()}
function burst(x,y,c,n){for(let i=0;i<n;i++)pa.push({x,y,vx:(rnd()-.5)*320,vy:-rnd()*320,l:.9,c})}
/* audio */
let AC;function au(){if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state=='suspended')AC.resume()}
function tn(f,d,ty='sine',v=.08,f2){if(!AC)return;const t=AC.currentTime,o=AC.createOscillator(),a=AC.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a);a.connect(AC.destination);o.start();o.stop(t+d)}
const sfx=n=>({jmp:()=>tn(300,.15,'square',.04,620),star:()=>{tn(880,.1,'triangle',.08);setTimeout(()=>tn(1320,.15,'triangle',.08),90)},brk:()=>tn(1000,.3,'sawtooth',.05,90),die:()=>tn(420,.5,'sawtooth',.06,60),cp:()=>tn(520,.25,'sine',.08,780),win:()=>[523,659,784,1047].forEach((f,i)=>setTimeout(()=>tn(f,.35,'triangle',.08),i*140))}[n]());
setInterval(()=>{if(!AC)return;const s=LV[S=='menu'?1:L].m;beat++;tn(s[(beat*3+(beat>>2))%s.length],1.3,'sine',.03);if(beat%4==0)tn(s[0]/2,1.8,'triangle',.035)},520);
/* personaje */
function ch(c,x,y,sc,o={}){const s=o.sil,k=a=>s?'#000':a,w=o.w||0,sw=o.air?0:Math.sin(w)*6,m=o.m||'n',a=o.air?4:0;
c.save();c.translate(x,y);c.scale(sc*(o.d||1),sc);
const R=(x1,y1,w1,h1,f)=>{c.fillStyle=k(f);c.fillRect(x1,y1,w1,h1)},B=(x1,y1,r,f)=>{c.fillStyle=k(f);c.beginPath();c.arc(x1,y1,r,0,7);c.fill()};
R(-9+sw-a,-20,8,18,'#3b3a52');R(1-sw+a,-20,8,18,'#3b3a52');R(-10+sw-a,-3,11,4,'#f4f4f4');R(sw*-1+a,-3,11,4,'#f4f4f4');
if(s){R(-11,-20,22,6,'#000')}
R(-12,-46,24,28,'#e9dcc0');R(-4,-46,8,14,'#fff');R(-6,-48,12,4,'#4a2c1a');
if(o.up){R(-17,-72,5,26,'#e9dcc0');R(12,-72,5,26,'#e9dcc0');R(-17,-74,5,4,'#4a2c1a');R(12,-74,5,4,'#4a2c1a')}
else{R(-16,-46,5,24,'#e9dcc0');R(11,-46,5,24,'#e9dcc0');R(-16,-26,5,4,'#4a2c1a');R(11,-26,5,4,'#4a2c1a');R(-12,-20,24,2,'#4a2c1a')}
R(5,-40,5,5,'#c8242c');R(-1,-34,2,2,'#fff6e0');R(-1,-28,2,2,'#fff6e0');R(-1,-44,2,3,'#cfd3da');
B(0,-56,10,'#f0cfae');
[[-8,-63,6],[0,-68,7],[8,-63,6],[-11,-57,4],[11,-57,4],[4,-63,5],[-4,-63,5]].forEach(q=>B(q[0],q[1],q[2],'#3a2216'));
if(!s){c.strokeStyle='#2a1a10';c.lineWidth=2;const e=o.re?'#d22':'#2a1a10',sd=m=='sad'?1:0;
c.beginPath();c.moveTo(-8,-61+sd);c.lineTo(-2,-60-sd);c.moveTo(2,-60-sd);c.lineTo(8,-61+sd);c.stroke();
B(-4,-56,1.8,e);B(4,-56,1.8,e);c.strokeStyle='#c9a98a';c.lineWidth=1;c.beginPath();c.moveTo(-6,-53);c.lineTo(-2,-53);c.moveTo(2,-53);c.lineTo(6,-53);c.stroke();
c.strokeStyle='#7a4a3a';c.lineWidth=1.5;c.beginPath();if(m=='happy'){c.arc(0,-52,4,.1,3)}else if(m=='sad'){c.arc(0,-48,3,3.3,6.1)}else if(m=='hurt'){c.arc(0,-49,2,0,7)}else{c.moveTo(-3,-49);c.lineTo(3,-49)}c.stroke();
if(m=='sad'){B(-5,-51,1.2,'#7ec8ff');B(5,-50,1.2,'#7ec8ff')}}
c.restore()}
/* niveles */
function add(o){const p=Object.assign({h:14,ox:o.x,oy:o.y},o);P.push(p);return p}
function load(i){L=i;P=[];ST=[];CP=[];pa=[];SS=[];GO=null;finT=0;tt=0;s0=stars;msgT=0;let lx=0,ly=0;
if(i<2){add({x:-200,y:420,w:500,k:i?'bush':'chain'});let x=300;const n=i?30:32,sw=rnd()<.5;
for(let j=1;j<=n;j++){const w=i?150:(j%3==1?110:130);let y=420+Math.sin(j*.8)*(i?55:70);const k=i?'bush':(j%3==1?'glass':'chain');x+=95;
if(i&&j>=13&&j<=15)y=420;
if(i&&j==14){add({x,y:330,w,k:'bush',lab:sw?['☀ Rayito de luz']:['Esas noches contigo'],fake:!sw});add({x,y:420,w,k:'bush',lab:sw?['Esas noches contigo']:['☀ Rayito de luz','ft. Paula Koops'],fake:sw,low:1});}
else add({x,y,w,k});
if(j%2==0)ST.push({x:x+w/2,y:y-55});
if(j%9==0)CP.push({x:x+w/2,y});
lx=x+w/2;ly=y;x+=w}
GO={x:lx+(i?60:0),y:ly};if(i)add({x:lx+40,y:ly,w:140,k:'bush'});
bottom=800;pl={x:60,y:420,vx:0,vy:0,d:1,on:null,w:0};}
else{add({x:0,y:0,w:960,k:i==2?'sand':'cloud'});bottom=120;
if(i<4){const c=i==2?{n:22,dy:85,w:140,k:'bar',cp:[7,14],st:.9}:{n:24,dy:85,w:120,k:'rbar',cp:[8,16],st:.95};
for(let j=1;j<=c.n;j++){const x=480+Math.sin(j*c.st)*250-c.w/2,y=-j*c.dy;add({x,y,w:c.w,k:c.k});
if(j%3==2)ST.push({x:x+c.w/2,y:y-45});if(c.cp.includes(j))CP.push({x:x+c.w/2,y});lx=x+c.w/2;ly=y}
if(i==2){add({x:420,y:-2155,w:120,h:12,k:'plane',my:325,per:8,ph:0});add({x:380,y:-2440,w:200,k:'bar'});GO={x:480,y:-2440};wy=160}
else GO={x:lx,y:ly-45};}
else{const nm=['ROTO','RAYITO DE LUZ ft. Paula Koops','LUNES X MARTES','HASTA LOS HUESOS','MIL NOCHES','SOY FAN','FONDO DE PANTALLA','SI FUERA POR MÍ','CONTACTO CERO','FUGAZ','CONTANDO ESTRELLAS'];
for(let j=1;j<=11;j++){const w=j==11?210:130,x=480+Math.sin(j*1.1)*220-w/2;add({x,y:-j*95,w,k:'star',lab:[nm[j-1]],mx:j%2&&j<11?70:0,per:4,ph:j,last:j==11})}}
pl={x:480,y:0,vx:0,vy:0,d:1,on:null,w:0}}
rs={x:pl.x,y:pl.y};inv=0;cx=i<2?-60:0;cy=i<2?0:-420}
function die(){if(inv>0||S!='play'||finT>0)return;lives--;sfx('die');if(lives<=0){S='over';$('op').textContent='«'+LV[L].d+'»';$('ob').textContent=L?'REINICIAR NIVEL':'REINICIAR PARTIDA';show('over');return}
pl.x=rs.x;pl.y=rs.y-2;pl.vx=pl.vy=0;pl.on=null;inv=1.4;P.forEach(p=>{p.gone=0;p.tm=null});if(L==2)wy=rs.y+260;SS=[]}
function again(){au();lives=3;stars=L?s0:0;load(L);S='play';show(null)}
function play(){au();stars=0;lives=3;load(0);S='play';show(null)}
function show(id){document.querySelectorAll('.scr').forEach(e=>e.classList.remove('on'));if(id)$(id).classList.add('on');$('tc').style.display=(S=='play'&&matchMedia('(pointer:coarse)').matches)?'flex':'none'}
function go(cb){tr={t:0,cb,d:0}}
function landed(p){if(p.k=='glass'&&p.tm==null){p.tm=5}
if(p.fake&&p.tm==null)p.tm=.35;
if(p.k=='star'&&!p.got){p.got=1;stars++;sfx('star');burst(p.x+p.w/2,p.y,'#ffe27a',12);if(p.last){finT=2.6;sfx('win');for(let i=0;i<60;i++)burst(p.x+p.w/2,p.y-20,'#ffe27a',1)}}}
function complete(){if(finT>0||tr)return;sfx('win');go(()=>load(L+1))}
function showWin(){S='win';$('wp').textContent='Lograste '+stars+' contar estrellas';show('win')}
/* actualización */
function upd(d){tt+=d;inv-=d;msgT-=d;
P.forEach(p=>{p.dx=p.dy=0;if(p.mx||p.my){const s=Math.sin(T*6.283/p.per+p.ph),nx=p.ox+s*(p.mx||0),ny=p.oy+s*(p.my||0);p.dx=nx-p.x;p.dy=ny-p.y;p.x=nx;p.y=ny}
if(p.tm!=null&&!p.gone){p.tm-=d;if(p.tm<=0){p.gone=1;if(p.k=='glass'){sfx('brk');burst(p.x+p.w/2,p.y,'#9fd8ff',16)}}}});
if(pl.on&&!pl.on.gone){pl.x+=pl.on.dx;pl.y+=pl.on.dy}
const ax=(K.r?1:0)-(K.l?1:0);pl.vx+=(ax*250-pl.vx)*Math.min(1,d*14);if(ax)pl.d=ax;pl.x+=pl.vx*d;
pl.x=L<2?Math.max(-190,pl.x):clamp(pl.x,12,948);
coy=pl.on?.1:coy-d;jb-=d;if(jb>0&&coy>0){pl.vy=-640;coy=0;jb=0;pl.on=null;sfx('jmp')}
pl.vy=Math.min(900,pl.vy+1800*d);const oy=pl.y;pl.y+=pl.vy*d;pl.on=null;
if(pl.vy>=0)for(const p of P){if(!p.gone&&pl.x+9>p.x&&pl.x-9<p.x+p.w&&oy<=p.y+6&&pl.y>=p.y){pl.y=p.y;pl.vy=0;pl.on=p;landed(p);break}}
pl.w+=pl.on?Math.abs(pl.vx)*d*.06:0;
if(pl.y>bottom)die();
if(L==2){wy-=26*d;if(pl.y-18>wy)die()}
if(L==3){spT-=d;if(spT<=0){spT=1.2+rnd()*.6;SS.push({x:W+40,y:cy+rnd()*H,vx:-(260+rnd()*320),vy:60+rnd()*110})}
SS.forEach(s=>{s.x+=s.vx*d;s.y+=s.vy*d;if(Math.hypot(pl.x-s.x,pl.y-22-s.y)<20)die()});SS=SS.filter(s=>s.x>-80&&s.y<cy+H+100)}
ST.forEach(s=>{if(!s.got&&Math.hypot(pl.x-s.x,pl.y-22-s.y)<26){s.got=1;stars++;sfx('star');burst(s.x,s.y,'#ffe27a',10)}});
CP.forEach(c=>{if(!c.on&&Math.abs(pl.x-c.x)<28&&Math.abs(pl.y-c.y)<70){CP.forEach(o=>o.on=0);c.on=1;rs={x:c.x,y:c.y};msg='¡Checkpoint!';msgT=1.5;sfx('cp')}});
if(GO&&L<4&&Math.abs(pl.x-GO.x)<(L>=2?50:28)&&Math.abs(pl.y-GO.y)<(L==3?70:60))complete();
if(L<2)cx=Math.max(-60,pl.x-380);else cy+=(Math.min(pl.y-360,-420)-cy)*Math.min(1,d*6)}
function pu(d){pa.forEach(p=>{p.x+=p.vx*d;p.y+=p.vy*d;p.vy+=700*d;p.l-=d});pa=pa.filter(p=>p.l>0)}
/* dibujo */
function bg(){
if(L==0){grad('#0b0306','#2e0b12');g.fillStyle='#17171c';g.strokeStyle='#4a4a52';g.lineWidth=3;g.setLineDash([10,6]);for(let i=0;i<14;i++){const x=((i*170-cx*.3)%2380+2380)%2380-200;g.fillRect(x,0,24,H);g.beginPath();g.moveTo(x+90,0);g.lineTo(x+90,200+(i%3)*60);g.stroke()}g.setLineDash([])}
else if(L==1){grad('#8fd6ff','#fff3c4');g.fillStyle='#fff6a8';g.beginPath();g.arc(780,110,50,0,7);g.fill();
[['#7cc47a',.2,320,50],['#4fa95a',.4,380,40]].forEach(q=>{g.fillStyle=q[0];g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=20)g.lineTo(x,q[2]+Math.sin((x+cx*q[1])*.01)*q[3]);g.lineTo(W,H);g.fill()});
for(let i=0;i<8;i++){const x=((i*260-cx*.5)%2080+2080)%2080-100;g.fillStyle='#6b4a2b';g.fillRect(x,390,10,50);g.fillStyle='#2f8a44';g.beginPath();g.arc(x+5,380,30,0,7);g.fill()}}
else if(L==2){const t=clamp(-cy/1800,0,1);grad(mix('#ff8a5c','#02030d',t),mix('#ffc2a1','#0b1230',t));
SF.forEach(s=>{g.fillStyle='rgba(255,255,255,'+(t*.9)+')';g.fillRect(s[0],s[1],s[2],s[2])});
if(t<.8){g.fillStyle='rgba(255,240,200,'+(1-t)+')';g.beginPath();g.arc(480,360-cy*.3,60,0,7);g.fill()}
const hy=-60-cy;if(hy<H){g.fillStyle='#2c6fa8';g.fillRect(0,hy,W,H);g.strokeStyle='#bfe4ff';g.lineWidth=2;for(let i=0;i<6;i++){g.beginPath();for(let x=0;x<=W;x+=16)g.lineTo(x,hy+14+i*18+Math.sin(x*.03+T*2+i)*4);g.stroke()}}}
else{grad(L==3?'#03061a':'#02030d',L==3?'#0b1640':'#0a1440');SF.forEach((s,i)=>{const x=((s[0]-cx*.2)%W+W)%W,y=((s[1]-cy*.25)%H+H)%H;g.fillStyle='rgba(255,255,255,'+(.5+.5*Math.sin(T*2+i))+')';g.fillRect(x,y,s[2],s[2])});
if(L==3){g.fillStyle='rgba(20,26,60,.8)';for(let i=0;i<6;i++){const x=(i*190+T*8)%1100-100,y=((i*97-cy*.5)%700+700)%700-80;g.beginPath();g.ellipse(x,y,90,24,0,0,7);g.fill()}}}}
function drawP(p){if(p.gone)return;const sh=p.fake&&p.tm!=null?(rnd()-.5)*3:0;g.save();g.translate(sh,0);const x=p.x,y=p.y,w=p.w;
if(p.k=='chain'){g.fillStyle='#3a3a40';g.fillRect(x,y,w,8);g.strokeStyle='#9a9aa4';g.lineWidth=2;for(let a=x+2;a<x+w-12;a+=16)g.strokeRect(a,y-3,14,12)}
else if(p.k=='glass'){const r=p.tm!=null;g.fillStyle=r&&p.tm<2?'rgba(255,120,120,.6)':'rgba(170,220,255,.55)';g.fillRect(x,y,w,12);g.strokeStyle='#fff';g.lineWidth=2;g.strokeRect(x,y,w,12);
if(r){g.beginPath();for(let i=0;i<(5-p.tm)*2;i++){g.moveTo(x+10+i*10,y);g.lineTo(x+16+i*10,y+12)}g.stroke();g.fillStyle='#fff';g.font='bold 14px sans-serif';g.textAlign='center';g.fillText(Math.ceil(p.tm),x+w/2,y-8)}}
else if(p.k=='bush'){g.fillStyle='#3f9b4a';g.fillRect(x,y+4,w,10);g.fillStyle='#55bd5e';for(let a=x+14;a<x+w;a+=26){g.beginPath();g.arc(a,y+4,14,Math.PI,0);g.fill()}g.fillStyle='#ffd36b';g.fillRect(x+30,y-2,3,3);g.fillStyle='#ff9ec4';g.fillRect(x+w-40,y-3,3,3)}
else if(p.k=='bar'||p.k=='rbar'){g.shadowBlur=12;g.shadowColor=p.k=='bar'?'#fff':'#f22';g.fillStyle=p.k=='bar'?'#fff':'#e0242f';g.fillRect(x,y,w,8);g.shadowBlur=0}
else if(p.k=='sand'||p.k=='cloud'){g.fillStyle=p.k=='sand'?'#e7c48e':'#1a2350';g.fillRect(x,y,w,200)}
else if(p.k=='plane'){g.fillStyle='#fff';g.beginPath();g.ellipse(x+w/2,y-4,w/2,9,0,0,7);g.fill();g.fillStyle='#ff8a5c';g.fillRect(x+10,y-2,w-20,3);g.beginPath();g.moveTo(x+w/2-10,y-6);g.lineTo(x+w/2+16,y-30);g.lineTo(x+w/2+24,y-6);g.fill();g.fillStyle='#9fd8ff';g.fillRect(x+w-28,y-10,10,5)}
else if(p.k=='star'){const r=p.w*.5,cxx=x+w/2;g.shadowBlur=p.got?18:6;g.shadowColor='#ffe27a';g.fillStyle=p.got?'#ffd36b':'#c9b37a';sp(g,cxx,y+r*.22+(p.last?0:0),r*(p.last?1:.8),r*.4,-Math.PI/2+p.ph*.05);g.fill();g.shadowBlur=0}
if(p.lab){g.textAlign='center';g.lineWidth=3;g.strokeStyle='#000';g.fillStyle='#fff';g.font='bold '+(p.k=='star'?11:13)+'px sans-serif';p.lab.forEach((t,i)=>{const yy=p.k=='star'?y+4+i*12:(p.low?y+30+i*14:y-12-(p.lab.length-1-i)*14);g.strokeText(t,x+w/2,yy);g.fillText(t,x+w/2,yy)})}
g.restore()}
function drawCP(c){const x=c.x,y=c.y,a=c.on?1:.55;g.globalAlpha=a;if(c.on){g.shadowBlur=14;g.shadowColor='#fff'}
if(L==0){g.fillStyle='#d6212b';g.beginPath();g.moveTo(x,y-14);g.bezierCurveTo(x-24,y-40,x-10,y-60,x,y-44);g.bezierCurveTo(x+10,y-60,x+24,y-40,x,y-14);g.fill();g.strokeStyle='#000';g.lineWidth=2;g.beginPath();g.moveTo(x,y-44);g.lineTo(x-4,y-34);g.lineTo(x+4,y-28);g.lineTo(x-2,y-20);g.stroke()}
else if(L==1){g.fillStyle='#6b4a2b';g.beginPath();g.ellipse(x,y-8,9,7,0,0,7);g.fill();[[-10,-20],[-3,-26],[5,-26],[12,-20]].forEach(q=>{g.beginPath();g.arc(x+q[0],y+q[1],3.5,0,7);g.fill()})}
else if(L==3){g.fillStyle='#fff';g.beginPath();g.roundRect(x-18,y-42,36,24,6);g.fill();g.fillStyle='#4a90e2';g.fillRect(x-12,y-36,24,3);g.fillRect(x-12,y-30,16,3);g.fillStyle='#fff';g.beginPath();g.moveTo(x-6,y-18);g.lineTo(x-10,y-12);g.lineTo(x,y-18);g.fill()}
else{g.fillStyle='#ffd36b';g.fillRect(x-1,y-36,3,36);g.fillStyle='#ff6a4a';g.fillRect(x+2,y-36,16,10)}
g.globalAlpha=1;g.shadowBlur=0}
function drawGO(){if(!GO)return;const x=GO.x,y=GO.y;
if(L==0){g.fillStyle='#e8f4ff';g.fillRect(x-24,y-86,48,72);g.fillStyle='#4aa8ff';g.fillRect(x-20,y-82,40,64);g.fillStyle='#fff';g.fillRect(x-1,y-82,2,64);g.fillRect(x-20,y-52,40,2);g.shadowBlur=20;g.shadowColor='#4aa8ff';g.strokeStyle='#4aa8ff';g.strokeRect(x-24,y-86,48,72);g.shadowBlur=0}
else if(L==1){g.fillStyle='#6b4a2b';g.fillRect(x-30,y-80,8,80);g.fillRect(x+22,y-80,8,80);g.fillRect(x-34,y-86,68,10);g.fillStyle='#fff';g.font='bold 12px sans-serif';g.textAlign='center';g.fillText('SALIDA',x,y-60)}
else if(L==2){g.fillStyle='rgba(255,226,122,'+(.5+.3*Math.sin(T*4))+')';g.beginPath();g.arc(x,y-60,34,0,7);g.fill();g.fillStyle='#fff';g.font='bold 12px sans-serif';g.textAlign='center';g.fillText('SUBE',x,y-56)}
else if(L==3){g.shadowBlur=30;g.shadowColor='#fff8c0';g.fillStyle='#fff6c8';g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=(i%2?10:30)*(1+.1*Math.sin(i*3+T*3))*(1+.06*Math.sin(T*5));g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath();g.fill();g.shadowBlur=0}}
function drawPlay(){bg();g.save();g.translate(-cx,-cy);
if(L==0&&tt<3){const o=clamp(tt/1.4,0,1);g.fillStyle='#000';g.fillRect(10,330,80,90);g.fillStyle='#a31a22';g.fillRect(10,330,80*(1-o),90);g.fillStyle='#ffd36b';g.font='bold 20px sans-serif';g.textAlign='center';g.fillText('OT',10+40*(1-o),380)}
P.forEach(drawP);drawGO();CP.forEach(drawCP);
ST.forEach(s=>{if(s.got)return;g.shadowBlur=10;g.shadowColor='#ffe27a';g.fillStyle='#ffd84d';sp(g,s.x,s.y+Math.sin(T*3+s.x)*4,11,5,T+s.x);g.fill();g.shadowBlur=0});
if(L==2){g.fillStyle='rgba(36,110,170,.78)';g.beginPath();g.moveTo(-10,wy+900);for(let x=-10;x<=W+10;x+=20)g.lineTo(x,wy+Math.sin(x*.03+T*2)*7);g.lineTo(W+10,wy+900);g.fill();g.strokeStyle='#e8f6ff';g.lineWidth=3;g.beginPath();for(let x=-10;x<=W+10;x+=20)g.lineTo(x,wy+Math.sin(x*.03+T*2)*7);g.stroke()}
SS.forEach(s=>{g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=3;g.beginPath();g.moveTo(s.x,s.y);g.lineTo(s.x-s.vx*.18,s.y-s.vy*.18);g.stroke();g.fillStyle='#ffe27a';sp(g,s.x,s.y,10,4,T*5);g.fill()});
if(!(inv>0&&Math.floor(T*20)%2)&&!(L==0&&tt<.8))ch(g,pl.x,pl.y,.62,{w:pl.w,d:pl.d,air:!pl.on,m:inv>.9?'hurt':finT>0?'happy':'n',up:finT>0});
pa.forEach(p=>{g.globalAlpha=clamp(p.l,0,1);g.fillStyle=p.c;g.fillRect(p.x,p.y,4,4)});g.globalAlpha=1;g.restore();
if(finT>0){g.fillStyle='rgba(255,250,210,'+(.35*Math.pow(Math.sin(T*8),2))+')';g.fillRect(0,0,W,H)}
g.textAlign='right';g.fillStyle='#ffd84d';g.font='bold 26px sans-serif';g.shadowColor='#000';g.shadowBlur=4;g.fillText('★ '+stars,W-18,36);
g.textAlign='left';g.fillStyle='#ff4a55';g.font='26px sans-serif';g.fillText('♥'.repeat(lives)+'♡'.repeat(3-lives),18,36);
g.textAlign='center';g.fillStyle='#fffc';g.font='bold 14px sans-serif';g.fillText(LV[L].n,W/2,26);
if(msgT>0){g.fillStyle='rgba(255,255,255,'+clamp(msgT,0,1)+')';g.font='bold 20px sans-serif';g.fillText(msg,W/2,70)}
const al=tt<.4?tt/.4:tt<2.2?1:Math.max(0,(2.6-tt)/.4);if(al>0){g.globalAlpha=al;g.fillStyle=LV[L].col;g.font='bold 60px "Arial Narrow",Arial,sans-serif';g.shadowBlur=14;g.fillText(LV[L].n,W/2,250);g.globalAlpha=1}
g.shadowBlur=0;
if(paused){g.fillStyle='#000a';g.fillRect(0,0,W,H);g.fillStyle='#fff';g.font='bold 54px sans-serif';g.fillText('PAUSA',W/2,H/2);g.font='18px sans-serif';g.fillText('ESC para continuar',W/2,H/2+36)}}
function drawMenu(){grad('#0a1440','#ff8a3d');const q=g.createLinearGradient(0,150,0,H);q.addColorStop(0,'rgba(168,50,90,0)');q.addColorStop(.6,'rgba(214,70,60,.7)');q.addColorStop(1,'rgba(255,140,60,.9)');g.fillStyle=q;g.fillRect(0,150,W,H);
g.fillStyle='#000';g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=20)g.lineTo(x,450+Math.sin(x*.012)*14);g.lineTo(W,H);g.fill();
const pts=[[300,190],[390,260],[330,350],[480,160],[600,250],[650,370],[740,200],[560,330]];g.strokeStyle='#fff';g.lineWidth=1.5;g.setLineDash([4,7]);g.beginPath();[0,1,2,1,3,4,5,4,6,4,7].forEach(i=>g.lineTo(pts[i][0],pts[i][1]));g.stroke();g.setLineDash([]);
pts.forEach((p,i)=>{g.strokeStyle='#fff';g.lineWidth=2;sp(g,p[0],p[1]+Math.sin(T*2+i)*3,12,5,i);g.stroke()});
ch(g,480,452,2.7,{sil:1,w:T*6,d:1});
g.textAlign='center';g.save();g.translate(W/2,92);g.rotate(-.04);g.fillStyle='#fff';g.font='italic 46px "Segoe Script","Bradley Hand","Brush Script MT",cursive';g.fillText('javicrespo',0,0);g.restore();
g.fillStyle='#fff';g.font='bold 52px "Arial Narrow","Roboto Condensed",Arial,sans-serif';g.shadowColor='#0008';g.shadowBlur=8;g.fillText('CONTANDO ESTRELLAS',W/2,148);g.shadowBlur=0}
function drawOver(){const b=['#14060a','#1f3a2a','#2a1a40','#050818','#050818'][L];g.fillStyle=b;g.fillRect(0,0,W,H);
if(L==2){g.fillStyle='rgba(36,110,170,.7)';g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=20)g.lineTo(x,430+Math.sin(x*.03+T*2)*8);g.lineTo(W,H);g.fill()}
if(L==3){g.strokeStyle='#fff6';g.lineWidth=3;for(let i=0;i<4;i++){const x=(T*200+i*300)%1200-100;g.beginPath();g.moveTo(x,60+i*40);g.lineTo(x-120,30+i*40);g.stroke()}}
if(L==0){g.strokeStyle='#d6212b55';g.lineWidth=2;g.beginPath();g.moveTo(0,0);g.lineTo(300,260);g.lineTo(420,540);g.moveTo(960,0);g.lineTo(700,300);g.lineTo(780,540);g.stroke()}
ch(g,480,495,3.3,{m:'sad',re:L==1,w:0})}
function drawWin(){grad('#02030d','#0a1440');SF.forEach((s,i)=>{g.fillStyle=i%3?'#fff':'#ffe27a';g.globalAlpha=.5+.5*Math.sin(T*3+i);g.fillRect(s[0],s[1],s[2]+1,s[2]+1)});g.globalAlpha=1;
for(let i=0;i<20;i++){g.fillStyle='#ffe27a88';g.fillRect((i*97+T*30)%W,(i*53+T*40)%H,3,3)}
ch(g,480,500-Math.abs(Math.sin(T*5))*50,3.3,{m:'happy',up:1,w:T*8,air:1})}
let last=0;function loop(ts){const d=Math.min(.033,(ts-last)/1000||0);last=ts;T+=d;g.setLineDash([]);g.shadowBlur=0;
if(S=='menu')drawMenu();
else if(S=='play'){if(finT>0){finT-=d;pu(d);if(finT<=0)showWin()}else if(!paused&&!tr){upd(d);pu(d)}drawPlay()}
else if(S=='over')drawOver();else if(S=='win')drawWin();
if(tr){tr.t+=d;if(!tr.d&&tr.t>.5){tr.d=1;tr.cb()}g.fillStyle='rgba(0,0,0,'+(tr.t<.5?tr.t/.5:Math.max(0,(1-tr.t)/.5))+')';g.fillRect(0,0,W,H);if(tr.t>1)tr=null}
requestAnimationFrame(loop)}
requestAnimationFrame(loop);
/* entrada */
const kd=(e,v)=>{const k=e.key;if(k=='a'||k=='A'||k=='ArrowLeft')K.l=v;if(k=='d'||k=='D'||k=='ArrowRight')K.r=v;if(k==' '||k=='w'||k=='ArrowUp'){K.j=v;if(v&&!e.repeat)jb=.12;e.preventDefault()}if(v&&k=='Escape'&&S=='play')paused=!paused};
addEventListener('keydown',e=>kd(e,1));addEventListener('keyup',e=>kd(e,0));
document.querySelectorAll('#tc button').forEach(b=>{const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();K[k]=1;if(k=='j')jb=.12});['pointerup','pointerleave','pointercancel'].forEach(n=>b.addEventListener(n,()=>K[k]=0))});
addEventListener('contextmenu',e=>e.preventDefault());
const fit=()=>{$('wrap').style.fontSize=($('wrap').clientWidth/960*20)+'px'};addEventListener('resize',fit);fit();
