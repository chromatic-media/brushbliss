/* Brush Bliss: depth, texture and movement for the inner pages. One clock and one scroll position drive everything. */
(function(){
var D=document,ns='http://www.w3.org/2000/svg',$=function(s,r){return (r||D).querySelector(s)},$$=function(s,r){return [].slice.call((r||D).querySelectorAll(s))};
function rng(s){return function(){s|=0;s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function clamp(x,a,b){return x<a?a:x>b?b:x} function ease(t){t=clamp(t,0,1);return 1-Math.pow(1-t,3)} function smooth(t){t=clamp(t,0,1);return t*t*(3-2*t)}
var mood=D.body.getAttribute('data-mood')||'night',still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var S={t:0,y:0,vw:innerWidth,vh:innerHeight,tx:0,ty:0},t0=performance.now(),dpr=Math.min(window.devicePixelRatio||1,2),skyEl=$('.sky');

/* wordmark */
var mk=$('.mark img'),markObj,markShine;
if(mk){markObj=D.createElement('span');mk.parentNode.insertBefore(markObj,mk);markObj.appendChild(mk);markShine=D.createElement('i');var u='url('+mk.getAttribute('src')+')';markShine.style.webkitMaskImage=u;markShine.style.maskImage=u;markObj.appendChild(markShine)}

/* grain + gold dust */
var gr=D.createElement('div');gr.id='fxgrain';D.body.appendChild(gr);
var dust=D.createElement('canvas');dust.id='fxdust';D.body.appendChild(dust);var dc=dust.getContext('2d'),parts=[],lastNow=0;
function puff(x,y,n,sp){if(still)return;for(var i=0;i<n;i++){var a=Math.random()*6.283,v=(sp||40)*(.3+Math.random());parts.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-22,l:0,m:.55+Math.random()*.8,s:.8+Math.random()*1.9,c:Math.random()>.3?(mood=='day'?'#c9993f':'#f3dc9f'):(mood=='day'?'#e0b765':'#fff7e0')})}if(parts.length>280)parts.splice(0,parts.length-280)}
function drawDust(dt){dc.clearRect(0,0,dust.width,dust.height);for(var i=parts.length-1;i>=0;i--){var q=parts[i];q.l+=dt;if(q.l>q.m){parts.splice(i,1);continue}q.vy+=70*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;var k=1-q.l/q.m,X=q.x*dpr,Y=q.y*dpr,r=q.s*dpr*k*2;
  dc.globalAlpha=k*(.65+.35*Math.sin(q.l*28));dc.fillStyle=q.c;dc.beginPath();dc.moveTo(X,Y-r);dc.quadraticCurveTo(X,Y,X+r,Y);dc.quadraticCurveTo(X,Y,X,Y+r);dc.quadraticCurveTo(X,Y,X-r,Y);dc.quadraticCurveTo(X,Y,X,Y-r);dc.fill()}dc.globalAlpha=1}
window.addEventListener('pointermove',function(e){puff(e.clientX,e.clientY,1,26);S.tx=(e.clientX/S.vw-.5)*.6;S.ty=(e.clientY/S.vh-.5)*.6});
window.addEventListener('touchmove',function(e){for(var i=0;i<e.touches.length;i++)puff(e.touches[i].clientX,e.touches[i].clientY,2,30)},{passive:true});
window.addEventListener('deviceorientation',function(e){if(e.gamma==null)return;S.tx=clamp(e.gamma/45,-1,1)*.6;S.ty=clamp((e.beta-45)/45,-1,1)*.5});

/* sky: twinkling stars, shooting stars and northern lights, drawn over the page's own colours */
var sky,sx,stars=[],aur=[];
if(mood!='day'&&skyEl){sky=D.createElement('canvas');sky.id='fxsky';skyEl.insertBefore(sky,skyEl.firstChild);sx=sky.getContext('2d');
  aur=[150,178,286].map(function(h){var c=D.createElement('canvas');c.width=2;c.height=256;var x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'hsla('+h+',95%,62%,0)');g.addColorStop(.18,'hsla('+h+',95%,64%,.9)');g.addColorStop(.5,'hsla('+(h+24)+',90%,58%,.38)');g.addColorStop(1,'hsla('+(h+40)+',90%,50%,0)');x.fillStyle=g;x.fillRect(0,0,2,256);return c})}
function sizeAll(){S.vw=innerWidth;S.vh=innerHeight;dust.width=S.vw*dpr;dust.height=S.vh*dpr;if(sky){sky.width=S.vw*dpr;sky.height=S.vh*dpr;var r=rng(7);stars=[];var n=Math.round(S.vw*S.vh/2600);for(var i=0;i<n;i++)stars.push({x:r(),y:r()*2.2,z:r(),s:r(),p:r()*6.28,f:.6+r()*2.2})}}
function drawSky(fade){var w=sky.width,h=sky.height,t=still?3:S.t;sx.clearRect(0,0,w,h);if(fade<.01)return;
  var ak=fade*(mood=='night'?.8:.45);sx.save();sx.globalCompositeOperation='lighter';var step=Math.max(4,Math.round(w/90));
  for(var b=0;b<3;b++){var base=h*(.10+.11*b),amp=h*.07;for(var x=0;x<w;x+=step){var u=x/w,y1=base+amp*Math.sin(u*5.2+t*.22+b*2.1)+amp*.45*Math.sin(u*12.5-t*.17+b),fl=.5+.5*Math.sin(u*38+t*(.7+b*.2)+b*4)*Math.sin(u*7-t*.3);sx.globalAlpha=ak*(.10+.20*fl)*(1-.22*b);sx.drawImage(aur[b],x,y1,step+1,h*(.30+.10*fl))}}
  sx.restore();
  for(var i=0;i<stars.length;i++){var s=stars[i],par=.04+s.z*.16,yy=((s.y*S.vh-S.y*par)%(S.vh*2.2)+S.vh*2.2)%(S.vh*2.2);if(yy>S.vh)continue;var tw=still?.8:.55+.45*Math.sin(S.t*s.f+s.p),rad=(s.s<.9?.5+s.z*.7:1.2+s.z*.9)*dpr;
    sx.globalAlpha=fade*tw*(.35+s.z*.65);sx.fillStyle=s.s>.93?'#f3dc9f':'#dfe6ff';sx.beginPath();sx.arc(s.x*w,yy*dpr,rad,0,6.283);sx.fill()}
  if(!still){var c=S.t%7;if(c<.9){var q=c/.9,r=rng(100+Math.floor(S.t/7)),x0=(.15+r()*.5)*w,y0=(.05+r()*.25)*h,len=.42*w,ex=x0+len*q,ey=y0+len*.45*q,gg=sx.createLinearGradient(ex-len*.28,ey-len*.126,ex,ey);
    gg.addColorStop(0,'rgba(243,220,159,0)');gg.addColorStop(1,'rgba(255,250,230,'+(Math.sin(q*3.1416)*fade).toFixed(3)+')');sx.globalAlpha=1;sx.strokeStyle=gg;sx.lineWidth=1.6*dpr;sx.lineCap='round';sx.beginPath();sx.moveTo(ex-len*.28,ey-len*.126);sx.lineTo(ex,ey);sx.stroke()}}
  sx.globalAlpha=1}

/* paintings -> 3D sheets */
var objs=[];
$$('.piece').forEach(function(f,i){var img=$('img',f);if(!img)return;var o=D.createElement('div');o.className='o3';o.innerHTML='<div class="cast"></div><div class="sheet"></div>';img.parentNode.insertBefore(o,img);var sh=o.lastChild;sh.appendChild(img);var sn=D.createElement('i');sn.className='sheen';sh.appendChild(sn);
  var big=!!f.closest('.show');if(big){o.insertAdjacentHTML('afterbegin','<div class="orbit b" data-sp="-5" data-tilt="70"><i></i></div><div class="orbit" data-sp="9" data-tilt="76"><i></i></div>')}
  var ob={f:f,el:o,sh:sh,cs:o.querySelector('.cast'),sn:sn,ph:i*1.7+.4,ry0:(i%2?-1:1)*(big?7:9),seen:-1,big:big,ry:0,rx:0,hold:0,spin:-9};objs.push(ob);
  var x0,y0,dr=false;sh.addEventListener('pointerdown',function(e){dr=true;x0=e.clientX;y0=e.clientY;ob.hold=1;f._dragged=0});
  sh.addEventListener('pointermove',function(e){if(!dr)return;var dx=e.clientX-x0,dy=e.clientY-y0;if(Math.abs(dx)>8)f._dragged=1;ob.ry=clamp(dx*.5,-64,64);ob.rx=clamp(-dy*.22,-26,26)});
  ['pointerup','pointercancel','pointerleave'].forEach(function(n){sh.addEventListener(n,function(){dr=false;ob.hold=0})})});
var orbits=$$('.orbit');
if(mood!='day')$$('.sky h1,.sky h2').forEach(function(h){h.classList.add('foil')});
var foils=$$('.foil'),goBtn=$('.go');

/* one painting: switch the mat */
$$('.pick div').forEach(function(d){d.addEventListener('click',function(){$$('.pick div').forEach(function(x){x.classList.remove('chosen')});d.classList.add('chosen');var o=objs[0];if(o){o.spin=S.t;setTimeout(function(){o.sh.style.setProperty('--matc',d.classList.contains('w')?'#f4f1ea':'#101014')},260)}var b=d.getBoundingClientRect();puff(b.left+b.width/2,b.top+b.height/2,22,90)})});
/* what we know about each painting (names, prices and facts are from her own listings; the one-line descriptions are plain words for the preview) */
var ART={
 'starry-night':{n:'Starry Night Landscape',m:'Acrylic, painted by hand',d:'A starry sky meeting a sunset over the mountains.',s:1,g:'rgba(240,163,92,.32)'},
 'blue-moon':{n:'Blue Celestial Moon',m:'Acrylic, painted by hand',d:'A full moon in a deep blue sky scattered with stars.',s:1,g:'rgba(90,130,255,.36)'},
 'nebula-city':{n:'Starry Nebula and City Lights',m:'',d:'A glowing nebula over a line of city lights.',s:1,g:'rgba(250,200,150,.24)'},
 'snowy-forest':{n:'Snowy Mountain Forest',m:'Acrylic, painted by hand',d:'Snow-dusted pines under a dark winter sky.',s:1,g:'rgba(120,170,160,.26)'},
 'crescent-forest':{n:'Celestial Forest Crescent Moon',m:'Acrylic, painted by hand',d:'A forest at sunset held inside a crescent moon.',s:1,g:'rgba(255,235,220,.22)'},
 'thunder-cloud':{n:'Moody Grey Thunder Cloud',m:'Watercolor, painted by hand',d:'A pale storm cloud rolling through a dark sky.',s:1,g:'rgba(110,160,190,.3)'},
 'dandelion':{n:'Multicolor Dandelion',m:'',d:'A dandelion head bursting into soft pink, yellow and blue.',s:0,g:'rgba(255,220,180,.26)'}};
var ROOM={dandelion:'Flowers'};
function keyOf(f){var im=$('img',f);return im?((im.getAttribute('src').match(/img\/([a-z0-9-]+)\.jpg/)||[])[1]||''):''}

/* one painting: show the painting that was clicked */
var showEl=$('.show');
if(showEl){var pk=(location.search.match(/[?&]p=([a-z0-9-]+)/)||[])[1],pa=ART[pk];if(!pa){pk='starry-night';pa=ART[pk]}
  $$('.show img,.pick img').forEach(function(im){im.src='img/'+pk+'.jpg';im.alt=pa.n});
  var th=$('.what h1');if(th)th.textContent=pa.n;D.title=pa.n+' — Brush Bliss';
  var on=$('.only');if(on)on.textContent=pa.d+' Painted by hand, signed, and the only one there is.';
  var fs=$('.line span');if(fs)fs.style.display=pa.s?'':'none';
  var rows=$$('.facts div');if(rows[0]){if(pa.m)$('dd',rows[0]).textContent=pa.m;else rows[0].style.display='none'}if(rows[3])rows[3].style.display=pa.s?'':'none';
  var sp=$('.show .piece');if(sp)sp.style.setProperty('--glow',pa.g);
  var others=Object.keys(ART).filter(function(x){return x!=pk&&(ROOM[x]||'Night skies')==(ROOM[pk]||'Night skies')});if(others.length<3)others=Object.keys(ART).filter(function(x){return x!=pk});
  $$('.trio .piece').forEach(function(f,i){var o=ART[others[i]];if(!o){f.style.display='none';return}var im=$('img',f);im.src='img/'+others[i]+'.jpg';im.alt=o.n;$('b',f).textContent=o.n;f.style.setProperty('--glow',o.g)});
  var h2=$('.also h2');if(h2&&ROOM[pk])h2.textContent='More paintings'}

/* paintings list: rooms really sort. An empty room says so and points to Etsy. */
function setRoom(name){var lis=$$('.rooms li'),hit=0,names=lis.map(function(x){return x.textContent.trim()});if(names.indexOf(name)<0)name=names[0];
  lis.forEach(function(x){x.classList.toggle('on',x.textContent.trim()==name)});
  objs.forEach(function(o,i){if(!o.f.closest('.cols'))return;var show=(ROOM[keyOf(o.f)]||'Night skies')==name;o.f.classList.toggle('out',!show);if(show){hit++;o.seen=-1;o.spin=-9}});
  var note=$('.roomnote');if(note)note.classList.toggle('on',!hit);var more=$('.more');if(more)more.style.display=hit?'':'none';
  var nx=$('.next');if(nx){var n=names[(names.indexOf(name)+1)%names.length];nx.setAttribute('data-room',n);nx.setAttribute('href','paintings.html?room='+encodeURIComponent(n));nx.lastChild.nodeValue=n}}
if($('.rooms')){
  $$('.rooms li').forEach(function(li){li.style.cursor='pointer';li.addEventListener('click',function(){setRoom(li.textContent.trim());var r=li.getBoundingClientRect();puff(r.left+10,r.top+r.height/2,18,80)})});
  var nx0=$('.next');if(nx0)nx0.addEventListener('click',function(e){e.preventDefault();setRoom(nx0.getAttribute('data-room'));window.scrollTo({top:0,behavior:'smooth'})});
  setRoom(decodeURIComponent((location.search.match(/[?&]room=([^&]+)/)||[])[1]||'Night skies'))}

/* yoga mats: unroll, sway, come forward on tap; hills and a rising sun at the foot of the page */
var mats=[];
$$('.stand img').forEach(function(img,i){var m=D.createElement('div');m.className='mat3';img.parentNode.insertBefore(m,img);var c=D.createElement('div');c.className='cloth';m.appendChild(c);c.appendChild(img);var r=D.createElement('div');r.className='roll';m.appendChild(r);
  var mo={el:m,cl:c,ro:r,i:i,up:0,k:0};mats.push(mo);m.addEventListener('click',function(){mats.forEach(function(x){if(x!==mo)x.up=0});mo.up=mo.up?0:1;var b=m.getBoundingClientRect();puff(b.left+b.width/2,b.top+30,20,90)})});
function ridge(seed,base,amp,pines,W,H){var r=rng(seed),a=[r()*6,r()*6,r()*6],d='M0 '+H,pts=[];for(var x=0;x<=W;x+=6){var y=base-amp*(.55*Math.sin(x*.012+a[0])+.3*Math.sin(x*.031+a[1])+.15*Math.sin(x*.07+a[2]));pts.push([x,y])}
  pts.forEach(function(p){d+=' L'+p[0]+' '+p[1].toFixed(1)});d+=' L'+W+' '+H+'Z';if(pines){for(var i=3;i<pts.length-3;i+=1+Math.floor(r()*4)){var p=pts[i],h=10+r()*20,w=h*.34;d+=' M'+(p[0]-w)+' '+(p[1]+2)+' L'+p[0]+' '+(p[1]-h)+' L'+(p[0]+w)+' '+(p[1]+2)+'Z'}}return d}
var hillL=[],sun,rays,hillBox;
if(mats.length&&skyEl){hillBox=D.createElement('div');hillBox.className='fxhills';hillBox.innerHTML='<div class="fxrays"></div><div class="fxsun"></div>';skyEl.appendChild(hillBox);sun=$('.fxsun',hillBox);rays=$('.fxrays',hillBox);
  [[21,130,44,false,'#b9566a','#7a3b6e'],[27,180,32,true,'#6b2f5e','#45224f'],[33,236,18,true,'#f6c58c','#f6c58c']].forEach(function(c,i){var s=D.createElementNS(ns,'svg');s.setAttribute('viewBox','0 0 600 270');s.setAttribute('preserveAspectRatio','none');
    s.innerHTML='<defs><linearGradient id="fh'+i+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+c[4]+'"/><stop offset="1" stop-color="'+c[5]+'"/></linearGradient></defs><path d="'+ridge(c[0],c[1],c[2],c[3]&&i<2,600,270)+'" fill="url(#fh'+i+')"/>';hillBox.appendChild(s);hillL.push(s)})}

/* the painter: her picture turns, the sun turns behind the title, seeds drift across */
var photo=$('.photo'),ph={ry:0,rx:0,hold:0},pagesun,seeds,sc,seedList=[];
if(photo){var psn=D.createElement('i');psn.className='sheen';photo.appendChild(psn);var px0,py0,pdr=false;
  photo.addEventListener('pointerdown',function(e){pdr=true;px0=e.clientX;py0=e.clientY;ph.hold=1});
  photo.addEventListener('pointermove',function(e){if(!pdr)return;ph.ry=clamp((e.clientX-px0)*.5,-64,64);ph.rx=clamp(-(e.clientY-py0)*.22,-26,26)});
  ['pointerup','pointercancel','pointerleave'].forEach(function(n){photo.addEventListener(n,function(){pdr=false;ph.hold=0})});
  if(skyEl){pagesun=D.createElement('div');pagesun.className='pagesun';skyEl.insertBefore(pagesun,skyEl.firstChild);seeds=D.createElement('canvas');seeds.id='fxseeds';skyEl.appendChild(seeds);sc=seeds.getContext('2d');
    var q=rng(31);for(var i=0;i<22;i++)seedList.push({per:7+q()*7,off:q()*14,x0:q()*.5-.2,y0:.35+q()*.6,vx:.10+q()*.10,vy:.03+q()*.05,w:6+q()*12,ph:q()*6.28,sc:1.1+q()*1.1})}}
function drawSeeds(){var w=seeds.width,h=seeds.height;sc.clearRect(0,0,w,h);for(var i=0;i<seedList.length;i++){var s=seedList[i],tt=still?s.off%s.per:(S.t+s.off)%s.per,q=tt/s.per,x=(s.x0+s.vx*tt)*w+Math.sin(tt*1.3+s.ph)*s.w*dpr,y=(s.y0-s.vy*tt)*h+Math.sin(tt*.9+s.ph)*s.w*dpr;
  sc.save();sc.translate(x,y);sc.rotate(Math.sin(tt*1.1+s.ph)*.5+.3);sc.scale(s.sc*dpr,s.sc*dpr);sc.globalAlpha=Math.sin(q*3.1416)*.8;sc.strokeStyle='#3b2a3f';sc.lineWidth=.8;sc.lineCap='round';sc.beginPath();sc.moveTo(0,10);sc.lineTo(0,0);for(var k=-3;k<=3;k++){sc.moveTo(0,0);sc.lineTo(k*2.6,-7+Math.abs(k)*.9)}sc.stroke();sc.fillStyle='#3b2a3f';sc.beginPath();sc.ellipse(0,11,1,2,0,0,6.283);sc.fill();sc.restore()}}

function render(){var vh=S.vh,vw=S.vw,y=S.y,t=S.t,H=D.documentElement.scrollHeight-vh,pg=H>0?clamp(y/H,0,1):0;
  if(sky)drawSky(mood=='night'?1-smooth((pg-.72)/.25):Math.pow(1-smooth(pg/.75),1.5));
  if(markObj){var m=ease((t-.1)/1.2);markObj.style.transform='rotateY('+((1-m)*-70+S.tx*22+(still?0:Math.sin(t*.7)*7))+'deg) rotateX('+(S.ty*-14+(still?0:Math.cos(t*.5)*4))+'deg)';markObj.style.opacity=m;markShine.style.backgroundPosition=(still?140:140-((t%5)/1.6)*180)+'% 0'}
  if(goBtn)goBtn.style.setProperty('--shine',(still?-60:-60+((t%4.5)/1.1)*230)+'%');
  objs.forEach(function(o){var b=o.el.getBoundingClientRect();if(b.bottom<-200||b.top>vh+200)return;if(o.seen<0&&b.top<vh*.92)o.seen=t;var k=o.seen<0?0:ease((t-o.seen)/.95),fl=still?0:1,pr=clamp((b.top+b.height/2-vh/2)/vh,-1,1);
    if(!o.hold){o.ry*=.9;o.rx*=.9}var sp=ease((t-o.spin)/1.1),spin=(t-o.spin)<1.1?(1-sp)*-360:0;
    var ry=o.ry0*(.55+.45*Math.cos(pr*1.6))+fl*Math.sin(t*.55+o.ph)*2.4+S.tx*7+(1-k)*(o.ry0>0?55:-55)+o.ry+spin,rx=pr*(o.big?-5:-11)+fl*Math.cos(t*.45+o.ph)*1.4+S.ty*-6+o.rx,bob=fl*Math.sin(t*.8+o.ph)*5;
    o.sh.style.transform='translate3d(0,'+(bob+(1-k)*46)+'px,'+((1-k)*-160+(1-Math.abs(pr))*(o.big?24:44))+'px) rotateX('+rx.toFixed(2)+'deg) rotateY('+ry.toFixed(2)+'deg)';o.sh.style.opacity=k;
    o.sn.style.backgroundPosition=(50+pr*120+Math.sin(t*.4+o.ph)*14)+'% 50%';o.cs.style.transform='translate('+(ry*-.9)+'px,'+(22+pr*10-bob*.6)+'px)';o.cs.style.opacity=k});
  orbits.forEach(function(o){var k=ease((t-.9)/1.6);o.style.opacity=k;o.style.transform='rotateX('+(+o.getAttribute('data-tilt'))+'deg) rotateY('+(S.tx*10-8)+'deg) rotateZ('+((still?20:t*(+o.getAttribute('data-sp')))+y*.05)+'deg) scale('+(.7+.3*k)+')'});
  foils.forEach(function(f){var b=f.getBoundingClientRect();f.style.backgroundPosition=(50-((b.top/vh)-.5)*150+(still?0:Math.sin(t*.6)*12)).toFixed(1)+'% 0'});
  mats.forEach(function(m){var g=m.el.parentNode.getBoundingClientRect(),pu=clamp((vh*.94-g.top)/(vh*.5),0,1)*clamp((t-.3)/.2,0,1),j=m.i%3,u=still?1:ease(clamp(pu*1.5-j*.2,0,1)),Hh=m.cl.offsetHeight,rh=6+14*(1-u);
    m.k+=(m.up-m.k)*.16;m.cl.style.clipPath='inset(0 0 '+((1-u)*100).toFixed(2)+'% 0 round 9px 9px 4px 4px)';m.ro.style.height=rh+'px';m.ro.style.transform='translateY('+(u*Hh-rh*.5)+'px)';m.ro.style.opacity=u>.985?0:1;
    m.el.style.zIndex=m.k>.05?9:1;m.el.style.transform='translateY('+(m.k*-30)+'px) scale('+(1+m.k*.55)+') rotateY('+((j-1)*-7*(1-.6*u)*(1-m.k)+S.tx*5).toFixed(2)+'deg) rotateX('+(still?0:Math.sin(t*1.1+m.i*1.3)*2.6*u*(1-m.k)).toFixed(2)+'deg)'});
  if(hillBox){var hb=hillBox.getBoundingClientRect(),ps=smooth((vh*1.05-hb.top)/(vh*.7));sun.style.transform='translateY('+(190-ps*150)+'px) scale('+(.8+ps*.45)+')';sun.style.opacity=ps;rays.style.transform='translateY('+(190-ps*150)+'px) rotate('+(still?0:t*4)+'deg)';rays.style.opacity=(ps*.95).toFixed(3);
    hillL.forEach(function(s,i){s.style.transform='translate3d('+((i-1)*8+S.tx*(i+1)*3)+'px,'+((1-ps)*(30-i*14))+'px,0)'})}
  if(photo){if(!ph.hold){ph.ry*=.9;ph.rx*=.9}var pb=photo.getBoundingClientRect(),pp=clamp((pb.top+pb.height/2-vh/2)/vh,-1,1),pk=ease((t-.4)/1.2);
    photo.style.transform='perspective(900px) translateY('+((1-pk)*40+(still?0:Math.sin(t*.8)*4))+'px) rotateX('+(pp*-9+ph.rx+S.ty*-6).toFixed(2)+'deg) rotateY('+(-7+(1-pk)*-50+ph.ry+S.tx*8+(still?0:Math.sin(t*.55)*2.5)).toFixed(2)+'deg) rotate(1.4deg)';photo.style.opacity=pk;
    $('.sheen',photo).style.backgroundPosition=(50+pp*120+Math.sin(t*.4)*14)+'% 50%';if(pagesun)pagesun.style.transform='translateY('+(y*.25)+'px) rotate('+(still?0:t*3)+'deg)';if(seeds)drawSeeds()}
}
function setup(){sizeAll();if(seeds){var r=seeds.getBoundingClientRect();seeds.width=r.width*dpr;seeds.height=r.height*dpr}render()}
function frame(now){if(window.__T==null){var dt=Math.min(.05,(now-(lastNow||now))/1000);lastNow=now;S.t=(now-t0)/1000;S.y=window.scrollY;render();drawDust(dt);requestAnimationFrame(frame)}}
window.__render=function(T,Y){S.t=T;S.y=Y;render()};
window.addEventListener('resize',setup);
window.addEventListener('load',function(){(D.fonts&&D.fonts.ready?D.fonts.ready:Promise.resolve()).then(function(){setup();window.__ready=true;requestAnimationFrame(frame)})});
})();
