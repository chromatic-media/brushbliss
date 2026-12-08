/* Brush Bliss Studio (a studio that looks like a palace): through the doors, along a short hall, into a round room under a dome of gilded stars.
   Her paintings hang around the curved wall; a gilded Brush Bliss centrepiece (brushes and a swept stroke of paint) stands on a marble star in the middle.
   The view only ever turns one way (to the left), painting to painting, then steps back to take in the room.
   A small WebGL scene (no library): photographed-looking surfaces, lit by chandeliers, with a polished floor that reflects the room.
   Scroll, click, tap or use the keys to walk. */
(function(){
'use strict';
var D=document,$=function(s){return D.querySelector(s)},$$=function(s){return [].slice.call(D.querySelectorAll(s))};
function clamp(x,a,b){return x<a?a:x>b?b:x} function lerp(a,b,t){return a+(b-a)*t} function smooth(t){t=clamp(t,0,1);return t*t*(3-2*t)} function ease(t){t=clamp(t,0,1);return 1-Math.pow(1-t,3)}
function rng(s){return function(){s|=0;s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var TRAVEL=21600,S={t:0,y:0,tx:0,ty:0,vw:innerWidth,vh:innerHeight},t0=performance.now(),PI=Math.PI,DEG=PI/180;
var stage=$('#stage'),glc=$('#gl'),walk=$('#walk');

var ART=[
 {k:'blue-moon',n:'Blue Celestial Moon',m:'acrylic, 5 × 7 in',r:.684},
 {k:'starry-night',n:'Starry Night Landscape',m:'acrylic, 5 × 7 in',r:.701},
 {k:'moonlight-ocean',n:'Moonlight Ocean',m:'watercolour, 5 × 7 in',r:.684},
 {k:'nebula-city',n:'Starry Nebula and City Lights',m:'original, 5 × 7 in',r:.608},
 {k:'crescent-forest',n:'Celestial Forest Crescent Moon',m:'acrylic, 5 × 7 in',r:.978},
 {k:'thunder-cloud',n:'Moody Grey Thunder Cloud',m:'watercolour, 5 × 7 in',r:.709}];

/* ---------------- engine ---------------- */
var gl=glc.getContext('webgl',{alpha:false,antialias:true})||glc.getContext('experimental-webgl');
var LATE=/^(p_|r_|m_)|^(brushes|studio|medal|chandelier|boss|frame_b|frame_l|win)$/,lateQ=[],ok=!!gl,prog,buf,aniso,TEX={},draw=[],VP=new Float32Array(16),U={},pending=0,NL=8,ZONE='i';
var cam={x:0,y:2.7,z:6.4,yaw:0,pitch:0};
/* room colours the visitor can pick (Tim 2026-11-30): Twilight is the default; the choice is remembered on this device */
var PALS=['twilight'],PALT=['bay','runner','win'],PAL='twilight';
function setPal(n){if(PALS.indexOf(n)<0)return;PAL=n;D.documentElement.setAttribute('data-pal',n);try{localStorage.setItem('bb-pal',n)}catch(e){}
  if(ok)PALT.forEach(function(t){tex(t,'tex/pal/'+n+'/'+t+'.webp'+(t=='win'?'?k=1':''),false,true)});
  D.querySelectorAll('#pal button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.p==n?'true':'false')})}
function persp(fovy,asp,n,f){var s=1/Math.tan(fovy/2);return [s/asp,0,0,0, 0,s,0,0, 0,0,(f+n)/(n-f),-1, 0,0,2*f*n/(n-f),0]}
function mul(a,b){var o=new Array(16);for(var c=0;c<4;c++)for(var r=0;r<4;r++){var v=0;for(var k=0;k<4;k++)v+=a[k*4+r]*b[c*4+k];o[c*4+r]=v}return o}
function view(c){var cy=Math.cos(c.yaw),sy=Math.sin(c.yaw),cp=Math.cos(c.pitch),sp=Math.sin(c.pitch),f=[-sy*cp,sp,-cy*cp],r=[cy,0,-sy],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],e=[c.x,c.y,c.z],d=function(a){return a[0]*e[0]+a[1]*e[1]+a[2]*e[2]};
  return [r[0],u[0],-f[0],0, r[1],u[1],-f[1],0, r[2],u[2],-f[2],0, -d(r),-d(u),d(f),1]}
function proj(p){var x=VP[0]*p[0]+VP[4]*p[1]+VP[8]*p[2]+VP[12],y=VP[1]*p[0]+VP[5]*p[1]+VP[9]*p[2]+VP[13],w=VP[3]*p[0]+VP[7]*p[1]+VP[11]*p[2]+VP[15];return {x:(x/w*.5+.5)*S.vw,y:(-y/w*.5+.5)*S.vh,w:w}}
function tex(name,src,rep,again){if(TEX[name]&&!again)return;var t=TEX[name];if(!t){t=gl.createTexture();TEX[name]=t;gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([60,66,100,255]))}
  function up(img){gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,rep?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,rep?gl.REPEAT:gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
    if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8)}
  if(typeof src==='string'&&!again&&!window.__ready&&LATE.test(name)){lateQ.push([name,src,rep]);return}
  if(typeof src==='string'){var im=new Image();pending++;im.onload=function(){up(im);pending--};im.onerror=function(){pending--};im.src=src}else up(src)}
function loadLate(){var q=lateQ;lateQ=[];q.forEach(function(a){tex(a[0],a[1],a[2],true)});
  (function done(){if(pending>0){setTimeout(done,120);return}window.__all=true;
    /* then, quietly, the close-up pictures, so a tap on a painting opens at once */
    var idle=window.requestIdleCallback||function(f){setTimeout(f,400)};idle(function(){ART.forEach(function(a){var i=new Image();i.src='img/'+a.k+'.webp'})})})()}
function cv(w,h,fn){var c=D.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c}
/* drawable: {tex, mode:'o' opaque | 'a' see-through | 'add' light, lit:0..1, gain, tint, refl, first (draw order for floor-level see-through pieces), pts(out) pushes x,y,z,u,v per vertex} */
function add(o){o.zone=o.zone||ZONE;o.mode=o.mode||'o';o.tint=o.tint||[1,1,1,1];o.lit=o.lit==null?1:o.lit;o.gain=o.gain||1;o.refl=o.refl==null?true:o.refl;draw.push(o);return o}
function quad(o){var uv=o.uv||[0,0,1,1];o.pts=function(out){var p=typeof o.p==='function'?o.p():o.p,a=p[0],b=p[1],c=p[2],d=p[3];
  out.push(a[0],a[1],a[2],uv[0],uv[1], b[0],b[1],b[2],uv[2],uv[1], c[0],c[1],c[2],uv[2],uv[3], a[0],a[1],a[2],uv[0],uv[1], c[0],c[1],c[2],uv[2],uv[3], d[0],d[1],d[2],uv[0],uv[3]);o.c=[(a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2]};return add(o)}
/* many fixed quads in one drawable: q = [[TL,TR,BR,BL,[u0,v0,u1,v1]], ...] */
function quads(o){var v=[];o.q.forEach(function(e){var a=e[0],b=e[1],c=e[2],d=e[3],uv=e[4];v.push(a[0],a[1],a[2],uv[0],uv[1], b[0],b[1],b[2],uv[2],uv[1], c[0],c[1],c[2],uv[2],uv[3], a[0],a[1],a[2],uv[0],uv[1], c[0],c[1],c[2],uv[2],uv[3], d[0],d[1],d[2],uv[0],uv[3])});
  o.v=v;return tris(o)}
function tris(o){var v=o.v;o.pts=function(out){for(var i=0;i<v.length;i++)out.push(v[i])};return add(o)}
/* an upright picture plane centred on c, w wide, h high, seen by someone looking along yaw */
function facing(c,w,h,yaw){var rx=Math.cos(yaw)*w/2,rz=-Math.sin(yaw)*w/2;return [[c[0]-rx,c[1]+h/2,c[2]-rz],[c[0]+rx,c[1]+h/2,c[2]+rz],[c[0]+rx,c[1]-h/2,c[2]+rz],[c[0]-rx,c[1]-h/2,c[2]-rz]]}

/* ---------------- the building ----------------
   anteroom (z 0..+13.8) | the doors at z=0 | hall (z 0..-6.9) | the rotunda: 8 bays round a centre at z=ZC.
   Bay 0 = the way in from the hall, bay 4 = the moon window straight ahead, the other six hold her paintings. */
var WH=6.6,RISE=1.7,BAY=6.9,ANTE=2,NBR=8,STEP=PI/4,R=WH*1.042/STEP,HW=R*Math.sin(PI/8),ZE=-BAY,ZC=ZE-R*Math.cos(PI/8),WR=8.8,DHT=R*.8,PT=80*DEG,
    DW=3.2,DH=5.9,VFOV=74,TILT=.065,DBASE=3.55,ER=.6,EP=.11,Z0=10.4,TH=.34,works=[],lights=[],doorOpen=0;
var BAYS=[5,6,7,1,2,3],A=[],PS=[.26,.36,.46,.6,.7,.8],PE=.15,HOLD=.016;
function layout(){var a=S.vw/S.vh;
  if(a>1.15){VFOV=50;DW=4.0;TILT=.015;DBASE=6.2;ER=.8;EP=.035}else if(a>.7){VFOV=62;DW=3.5;TILT=.04;DBASE=6.5;ER=.7;EP=.07}else{VFOV=74;DW=3.2;TILT=.065;DBASE=6.1;ER=.6;EP=.11}
  Z0=a>1.15?10.4:(a>.7?8.8:7.6);   /* start far enough back to see the whole doorway, its crest and the painted arch */
  TH=Math.tan(VFOV*DEG/2)*a}
function polar(a,r){return [r*Math.sin(a),ZC+r*Math.cos(a)]}
function wallPt(a,r,y){return [r*Math.sin(a),y,ZC+r*Math.cos(a)]}
function build(){
  draw=[];works=[];lights=[];
  for(var ri=0;ri<8;ri++)tex('r_'+ri,'tex/r_'+ri+'.webp',false);
  PALT.forEach(function(n){tex(n,'tex/pal/'+PAL+'/'+n+'.webp'+(n=='win'?'?k=1':''),false)   /* ?k=1: the window bay is the kiosk now, a new address so nobody is shown the old picture */});
  ['attic','vault','doorwall','door_l','door_r','chandelier','boss','overdoor','arch','lunette'].forEach(function(n){tex(n,'tex/'+n+'.webp',false)});
  tex('floor','tex/floor.webp',true);
  ['frame_b','frame_l','brushes','medal','studio'].forEach(function(n){tex(n,'tex/'+n+'.webp',false)});
  ART.forEach(function(a){tex('p_'+a.k,'tex/p_'+a.k+'.webp',false)});tex('m_mat-stars','tex/m_mat-stars.webp',false);tex('m_mat-night','tex/m_mat-night.webp',false);
  tex('glow',cv(128,128,function(x,w,h){var g=x.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(255,220,160,.8)');g.addColorStop(.45,'rgba(255,190,110,.2)');g.addColorStop(1,'rgba(255,180,100,0)');x.fillStyle=g;x.fillRect(0,0,w,h)}),false);
  tex('beam',cv(64,128,function(x,w,h){var im=x.createImageData(w,h),d=im.data;for(var j=0;j<h;j++)for(var i=0;i<w;i++){var v=j/(h-1),u=Math.abs(i/(w-1)-.5)*2,half=.34+.62*v,e=1-smooth((u-half*.45)/(half*.55)),al=e*Math.pow(1-v,1.25)*smooth(v/.05)*.5,o=(j*w+i)*4;d[o]=255;d[o+1]=232;d[o+2]=184;d[o+3]=Math.round(al*255)}x.putImageData(im,0,0)}),false);
  tex('brass',cv(64,16,function(x,w,h){var g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#fbe8ad');g.addColorStop(.5,'#c9972f');g.addColorStop(1,'#7a4d0c');x.fillStyle=g;x.fillRect(0,0,w,h)}),true);
  tex('shade',cv(64,64,function(x,w,h){var g=x.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(0,0,0,.55)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,w,h)}),false);

  var zA=ANTE*BAY,b,j,k,q,RM=3.3,rw=HW*.38;
  /* floor: polished parquet over the mirrored room (so it reflects); a carpet runner from the anteroom to the marble star */
  quad({tex:'floor',floor:1,refl:false,tint:[.66,.62,.6,.86],p:[[-R,0,ZC-R],[R,0,ZC-R],[R,0,zA],[-R,0,zA]],uv:[0,0,2*R/2.6,(zA-ZC+R)/2.6]});
  for(b=-ANTE;b<=0;b++){var zb=-b*BAY,ze=zb-BAY,fl=((b%2)+2)%2;ZONE=b<0?'a':'i';
    quad({tex:'runner',refl:false,p:[[-rw,.01,ze],[rw,.01,ze],[rw,.01,zb],[-rw,.01,zb]],uv:fl?[0,1,1,0]:[0,0,1,1]});
    quad({tex:'bay',p:[[-HW,WH,zb],[-HW,WH,ze],[-HW,0,ze],[-HW,0,zb]],uv:fl?[1,0,0,1]:[0,0,1,1]});
    quad({tex:'bay',p:[[HW,WH,ze],[HW,WH,zb],[HW,0,zb],[HW,0,ze]],uv:fl?[0,0,1,1]:[1,0,0,1]});
    q=[];for(j=0;j<8;j++){var c0=PI*(1-j/8),c1=PI*(1-(j+1)/8),x0=HW*Math.cos(c0),y0=WH+RISE*Math.sin(c0),x1=HW*Math.cos(c1),y1=WH+RISE*Math.sin(c1);
      q.push([[x0,y0,zb],[x1,y1,zb],[x1,y1,ze],[x0,y0,ze],fl?[j/8,1,(j+1)/8,0]:[j/8,0,(j+1)/8,1]])}
    quads({tex:'vault',gain:.92,q:q})}
  /* the anteroom's far wall (seen from the rotunda, back through the open doors), with a star lunette under its arch */
  /* Tim 2026-12-01: an Easter egg seen only looking back from the Rotunda: the far wall opens on her painting studio (easels, paints), not a blank wall */
  ZONE='a';var sw2=1.8,sh2=5.3,aw2=.24,bw=function(xa,xb,ya,yb){return {tex:'doorwall',p:[[xb,yb,zA],[xa,yb,zA],[xa,ya,zA],[xb,ya,zA]],uv:[(xa+HW)/(2*HW),1-yb/WH,(xb+HW)/(2*HW),1-ya/WH]}};
  quad(bw(-HW,-sw2,0,WH));quad(bw(sw2,HW,0,WH));quad(bw(-sw2,sw2,sh2,WH));
  quad({tex:'studio',lit:.25,gain:1.05,refl:false,p:facing([0,2.6,zA+1.1],4.3,8.6,PI)});
  quad({tex:'shade',mode:'a',lit:0,tint:[1,1,1,.5],p:[[sw2+.6,WH,zA-.012],[-sw2-.6,WH,zA-.012],[-sw2-.6,0,zA-.012],[sw2+.6,0,zA-.012]]});
  quad({tex:'overdoor',gain:1.05,p:[[sw2+aw2,sh2+.75,zA-.016],[-sw2-aw2,sh2+.75,zA-.016],[-sw2-aw2,sh2-.07,zA-.016],[sw2+aw2,sh2-.07,zA-.016]]});
  quad({tex:'arch',p:[[sw2+aw2,sh2,zA-.015],[sw2,sh2,zA-.015],[sw2,0,zA-.015],[sw2+aw2,0,zA-.015]],uv:[0,0,1,1]});quad({tex:'arch',p:[[-sw2,sh2,zA-.015],[-sw2-aw2,sh2,zA-.015],[-sw2-aw2,0,zA-.015],[-sw2,0,zA-.015]],uv:[1,0,0,1]});
  var lv=[];for(k=0;k<16;k++){var la=PI*k/16,lb=PI*(k+1)/16,lxa=HW*Math.cos(la),lxb=HW*Math.cos(lb),lya=WH+RISE*Math.sin(la),lyb=WH+RISE*Math.sin(lb);
    lv.push(0,WH,zA,.5,1, lxa,lya,zA,(HW-lxa)/(2*HW),1-(lya-WH)/RISE, lxb,lyb,zA,(HW-lxb)/(2*HW),1-(lyb-WH)/RISE)}
  tris({tex:'attic',gain:.95,v:lv});ZONE='i';
  ZONE='i';var L2=ZE-(ZC+RM-.05);quad({tex:'runner',refl:false,p:[[-rw,.01,ZE-L2],[rw,.01,ZE-L2],[rw,.01,ZE],[-rw,.01,ZE]],uv:[0,1-L2/BAY,1,1]});

  /* the doors and the anteroom wall they sit in */
  ZONE='d';var hd=DW/2,dwq=function(xa,xb,ya,yb){return {tex:'doorwall',p:[[xa,yb,0],[xb,yb,0],[xb,ya,0],[xa,ya,0]],uv:[(xa+HW)/(2*HW),1-yb/WH,(xb+HW)/(2*HW),1-ya/WH]}};
  quad(dwq(-HW,-hd,0,WH));quad(dwq(hd,HW,0,WH));quad(dwq(-hd,hd,DH,WH));
  quad({tex:'lunette',gain:1.05,p:[[-HW,WH+RISE,.002],[HW,WH+RISE,.002],[HW,WH,.002],[-HW,WH,.002]],uv:[0,0,1,1]});
  var BT=[.78,.74,.68,1];
  var AW=.24;quad({tex:'overdoor',gain:1.05,p:[[-hd-AW,WH,.016],[hd+AW,WH,.016],[hd+AW,DH-.07,.016],[-hd-AW,DH-.07,.016]]});
  quad({tex:'arch',gain:1.0,p:[[-hd-AW,DH,.015],[-hd,DH,.015],[-hd,0,.015],[-hd-AW,0,.015]],uv:[0,0,1,1]});quad({tex:'arch',gain:1.0,p:[[hd,DH,.015],[hd+AW,DH,.015],[hd+AW,0,.015],[hd,0,.015]],uv:[1,0,0,1]});
  /* soft shadow where the doorcase meets the wall, so it stands out instead of looking pasted on.
     Tim 2026-12-08: it used to lie across the open doorway too, a dark veil over everything seen through the doors, so the
     Rotunda jumped about a third brighter the moment you stepped through. Now the part over the opening lifts away as the
     doors swing open (closed doors look exactly as before); the seams hide behind the doorcase and the overdoor. */
  var SX=hd+AW+.35,su=function(x){return (x+SX)/(2*SX)},sv=function(y){return 1-y/WH},sq=function(xa,xb,ya,yb){return [[xa,yb,.012],[xb,yb,.012],[xb,ya,.012],[xa,ya,.012],[su(xa),sv(yb),su(xb),sv(ya)]]};
  quads({tex:'shade',mode:'a',lit:0,tint:[1,1,1,.55],q:[sq(-SX,-hd,0,WH),sq(hd,SX,0,WH),sq(-hd,hd,DH,WH)]});
  quad({tex:'shade',mode:'a',lit:0,tint:[1,1,1,.55],fade:function(){return 1-smooth(clamp((doorOpen-.07)/.3,0,1))},p:sq(-hd,hd,0,DH).slice(0,4),uv:sq(-hd,hd,0,DH)[4]});
  quad({tex:'door_l',gain:1.05,p:function(){var a=doorOpen*1.92,c=Math.cos(a)*hd,s=Math.sin(a)*hd;return [[-hd,DH,0],[-hd+c,DH,-s],[-hd+c,0,-s],[-hd,0,0]]}});
  quad({tex:'door_r',gain:1.05,p:function(){var a=doorOpen*1.92,c=Math.cos(a)*hd,s=Math.sin(a)*hd;var o=.018*(1-doorOpen);return [[hd-c-o,DH,-s+.004],[hd,DH,.004],[hd,0,.004],[hd-c-o,0,-s+.004]]}});ZONE='i';

  /* two of her yoga mats hang in the hall like tapestries */
  [[-1,'m_mat-stars'],[1,'m_mat-night']].forEach(function(m){var s=m[0],x=s*(HW-.05),yw=-s*PI/2,z=ZE/2;
    quad({tex:'shade',mode:'a',lit:0,refl:false,p:facing([x-s*.012,3.05,z],1.9,4.5,yw)});quad({tex:m[1],gain:1.15,refl:false,p:facing([x-s*.03,3.05,z],1.22,3.66,yw)});quad({tex:'brass',lit:0,refl:false,p:facing([x-s*.05,4.93,z],1.5,.09,yw)})});

  /* the rotunda: curved wall bays (someone facing a bay has its larger angle on their left), the band above, the dome */
  var SUB=8;
  for(j=1;j<NBR;j++){var a0=(j-.5)*STEP,a1=(j+.5)*STEP,mir=j%2==1,wq=[],aq=[];
    for(k=0;k<SUB;k++){var s0=a0+k*STEP/SUB,s1=s0+STEP/SUB,u0=(a1-s1)/STEP,u1=(a1-s0)/STEP;if(mir){u0=1-u0;u1=1-u1}
      wq.push([wallPt(s1,R,WH),wallPt(s0,R,WH),wallPt(s0,R,0),wallPt(s1,R,0),[u0,0,u1,1]]);
      aq.push([wallPt(s1,R,WR),wallPt(s0,R,WR),wallPt(s0,R,WH),wallPt(s1,R,WH),[u0,0,u1,1]])}
    quads({tex:j==4?'win':'bay',q:wq});quads({tex:'attic',gain:.95,q:aq})}
  /* above the way in: the wall between the hall's arched ceiling and the band line, with a gilded edge round the arch */
  var sv=[],av=[];for(k=0;k<16;k++){var ta=PI*k/16,tb=PI*(k+1)/16,xa=HW*Math.cos(ta),xb=HW*Math.cos(tb),ya=WH+RISE*Math.sin(ta),yb=WH+RISE*Math.sin(tb),ua=(HW-xa)/(2*HW),ub=(HW-xb)/(2*HW),va=(WR-ya)/(WR-WH),vb=(WR-yb)/(WR-WH);
    sv.push(xa,WR,ZE,ua,0, xb,WR,ZE,ub,0, xb,yb,ZE,ub,vb, xa,WR,ZE,ua,0, xb,yb,ZE,ub,vb, xa,ya,ZE,ua,va);
    var e=.16,xa2=(HW-e)*Math.cos(ta),xb2=(HW-e)*Math.cos(tb),ya2=WH+(RISE-e)*Math.sin(ta),yb2=WH+(RISE-e)*Math.sin(tb),z=ZE-.02;
    av.push(xa,ya,z,0,0, xb,yb,z,1,0, xb2,yb2,z,1,1, xa,ya,z,0,0, xb2,yb2,z,1,1, xa2,ya2,z,0,1)}
  tris({tex:'attic',gain:.95,v:sv});tris({tex:'brass',lit:.4,v:av});
  [-1,1].forEach(function(s){var x=s*HW;quad({tex:'arch',lit:.55,p:[[x-s*.22,WH,ZE-.02],[x,WH,ZE-.02],[x,0,ZE-.02],[x-s*.22,0,ZE-.02]],uv:s<0?[0,0,1,1]:[1,0,0,1]})});
  /* the dome: coffers that grow smaller towards the top (rows follow the narrowing circle), mirrored at every repeat so the seams meet */
  var ph=[],vv=[],NP=44,acc=0;for(k=0;k<=NP;k++){var f=PT*k/NP;if(k>0){var fm=f-PT/NP/2,ds=Math.hypot(R*Math.sin(fm),DHT*Math.cos(fm))*PT/NP;acc+=ds/(STEP*R*Math.cos(fm))}ph.push(f);vv.push(acc)}
  var rows=[];for(k=0;k<NP;k++){var va2=vv[k],vb2=vv[k+1],fa=ph[k],fb=ph[k+1],cuts=[[fa,va2]];for(var n=Math.floor(va2)+1;n<vb2;n++)cuts.push([lerp(fa,fb,(n-va2)/(vb2-va2)),n]);cuts.push([fb,vb2]);
    for(var c=0;c<cuts.length-1;c++){var band=Math.floor((cuts[c][1]+cuts[c+1][1])/2),x1a=cuts[c][1]-band,x1b=cuts[c+1][1]-band;if(band%2){x1a=1-x1a;x1b=1-x1b}rows.push([cuts[c][0],cuts[c+1][0],x1a,x1b])}}
  var dq=[];function dp(a,f){return [R*Math.cos(f)*Math.sin(a),WR+DHT*Math.sin(f),ZC+R*Math.cos(f)*Math.cos(a)]}
  for(j=0;j<NBR;j++){var b0=(j-.5)*STEP,b1=(j+.5)*STEP,mr=j%2==1;
    for(k=0;k<SUB;k++){var t0s=b0+k*STEP/SUB,t1s=t0s+STEP/SUB,w0=(b1-t1s)/STEP,w1=(b1-t0s)/STEP;if(mr){w0=1-w0;w1=1-w1}
      for(var rr=0;rr<rows.length;rr++){var row=rows[rr];dq.push([dp(t1s,row[1]),dp(t0s,row[1]),dp(t0s,row[0]),dp(t1s,row[0]),[w0,row[3],w1,row[2]]])}}}
  quads({tex:'vault',gain:.9,lit:.75,q:dq});
  var bv=[],tp=[0,WR+DHT,ZC];for(k=0;k<64;k++){var sa=k/64*2*PI,sb=(k+1)/64*2*PI,pa=dp(sa,PT),pb=dp(sb,PT);bv.push(tp[0],tp[1],tp[2],.5,.5, pa[0],pa[1],pa[2],.5+.49*Math.cos(sa),.5+.49*Math.sin(sa), pb[0],pb[1],pb[2],.5+.49*Math.cos(sb),.5+.49*Math.sin(sb))}
  tris({tex:'boss',gain:1.1,lit:.6,v:bv});

  /* lights: anteroom, hall, the great chandelier under the dome, and a ring of five round the room */
  lights.push([0,4,3.2],[0,5,ZE/2],[0,10,ZC]);for(k=0;k<5;k++)lights.push(wallPt((36+72*k)*DEG,R*.55,5.2));
  quad({tex:'brass',lit:0,tint:[.6,.5,.35,1],p:[[-.013,WH+RISE,ZE/2],[.013,WH+RISE,ZE/2],[.013,6.3,ZE/2],[-.013,6.3,ZE/2]]});
  quad({tex:'chandelier',mode:'add',lit:0,p:function(){var sw=still?0:Math.sin(S.t*.6)*.025;return facing([sw,5.25,ZE/2],2.9,2.9,cam.yaw)}});
  quad({tex:'brass',lit:0,tint:[.6,.5,.35,1],p:[[-.02,WR+DHT,ZC],[.02,WR+DHT,ZC],[.02,11.7,ZC],[-.02,11.7,ZC]]});
  quad({tex:'chandelier',mode:'add',lit:0,p:function(){var sw=still?0:Math.sin(S.t*.5+1)*.02;return facing([sw,10.1,ZC],3.8,3.8,cam.yaw)}});
  quad({tex:'glow',mode:'add',lit:0,refl:false,tint:[.9,.8,.62,1],p:[[-HW,.02,ZE/2-3.2],[HW,.02,ZE/2-3.2],[HW,.02,ZE/2+3.2],[-HW,.02,ZE/2+3.2]]});

  /* in the middle: the marble star in the floor and the gilded orrery standing on it */
  quad({tex:'medal',mode:'a',first:2,refl:false,lit:.85,tint:[.92,.92,.92,.92],p:[[-RM,.012,ZC-RM],[RM,.012,ZC-RM],[RM,.012,ZC+RM],[-RM,.012,ZC+RM]]});
  quad({tex:'shade',mode:'a',first:1,refl:false,lit:0,p:[[-1.5,.016,ZC-1.5],[1.5,.016,ZC-1.5],[1.5,.016,ZC+1.5],[-1.5,.016,ZC+1.5]]});
  var OH=3.7,OW=OH*.5;   /* Tim 2026-12-01: her brushes, not an orrery (gen6/bb_piece_2_11) */
  quad({tex:'brushes',mode:'a',lit:.55,gain:1.2,p:function(){return facing([0,OH/2,ZC],OW,OH,cam.yaw)}});
  quad({tex:'glow',mode:'add',lit:0,refl:false,tint:[.5,.42,.28,1],fade:function(){return still?.7:.6+.15*Math.sin(S.t*.9)},p:function(){return facing([0,OH*.72,ZC],3.4,3.4,cam.yaw)}});

  /* her paintings round the wall, each in a gilt frame under its own picture light */
  ART.forEach(function(a,i){var jb=BAYS[i],th=jb*STEP,yw=th+PI,rx=Math.cos(yw),rz=-Math.sin(yw),land=a.r>1.2,w=land?3.7:(a.r>.9?3.0:2.6),h=w/a.r,fr=land?'frame_l':'frame_b',hole=land?[.1821,.2217,.1726,.2217]:[.1598,.1258,.1626,.1268];
    var fw=w/(1-hole[0]-hole[2]),fh=h/(1-hole[1]-hole[3]);if(fh>4.3){var sc=4.3/fh;w*=sc;h*=sc;fw*=sc;fh*=sc}
    var cy=3.38,sag=fw*fw/(8*R),at=function(d,y){return wallPt(th,R-sag-d,y==null?cy:y)},c=at(.05);
    var dist=Math.max(DBASE,fw/(2*TH*.86));
    works.push({a:a,i:i,th:th,yw:yw,r:[rx,rz],c:c,fw:fw,fh:fh,land:land,rc:R-sag-.05-dist,bell:0});
    quad({tex:'shade',mode:'a',lit:0,p:facing(at(.012),fw*1.35,fh*1.3,yw)});
    var pc=at(.03),shf=(hole[0]-hole[2])*fw*.5;pc[0]+=rx*shf;pc[2]+=rz*shf;pc[1]+=(hole[3]-hole[1])*fh*.5;
    quad({tex:'p_'+a.k,gain:1.5,lit:.55,p:facing(pc,w*1.02,h*1.02,yw)});
    quad({tex:fr,mode:'a',gain:1.25,lit:.7,p:facing(c,fw,fh,yw)});
    quad({tex:'brass',lit:0,p:facing(at(.09,cy+fh*.5+.24),Math.min(.62,fw*.5),.055,yw)});
    quad({tex:'beam',mode:'add',lit:0,tint:[.22,.2,.16,1],p:facing(at(.07,cy+.02),fw*1.5,fh+.44,yw)})});
  for(j=0;j<NBR;j++){var tr=j*STEP,yr=tr+PI;quad({tex:'r_'+j,mode:'a',lit:.3,gain:1.12,p:facing(wallPt(tr,R-.06,7.5),1.4,1.4,yr)})}
  A=BAYS.map(function(jb){return (jb<4?jb+8:jb)*STEP});   // 225, 270, 315, 405, 450, 495 degrees: always increasing, so the view always turns left
}
function initGL(){
  aniso=gl.getExtension('EXT_texture_filter_anisotropic');
  function sh(type,src){var s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s}
  prog=gl.createProgram();
  gl.attachShader(prog,sh(gl.VERTEX_SHADER,'attribute vec3 p;attribute vec2 uv;uniform mat4 m;uniform float flip;varying vec2 v;varying float d;varying vec3 wp;void main(){wp=p;gl_Position=m*vec4(p.x,p.y*flip,p.z,1.);v=uv;d=gl_Position.w;}'));
  gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,'precision highp float;uniform sampler2D t;uniform vec4 tint;uniform vec3 fogc;uniform vec2 res;uniform float add,lit,gain;uniform vec3 lp['+NL+'];uniform float lw['+NL+'];varying vec2 v;varying float d;varying vec3 wp;'+
    'vec3 sh(vec3 x){vec3 k=vec3(.58);return mix(x,1.-(1.-k)*exp(-(x-k)/(1.-k)),step(k,x));}'+
    'void main(){vec4 c=texture2D(t,v)*tint;float f=clamp((d-16.)/82.,0.,1.);f=f*f*(3.-2.*f);'+
    'float l=0.;for(int i=0;i<'+NL+';i++){vec3 q=wp-lp[i];l+=lw[i]/(1.+.022*dot(q,q));}'+
    'vec3 light=mix(vec3(1.),vec3(.40,.36,.36)+vec3(.62,.56,.50)*min(l,1.2),lit)*gain;'+
    'vec2 sq=gl_FragCoord.xy/res-.5;float vg=1.-.08*smoothstep(.45,.9,length(sq));'+
    'if(add>.5){gl_FragColor=vec4(c.rgb*(1.-f)*vg,0.);}else{gl_FragColor=vec4(mix(sh(c.rgb*light),fogc*c.a,f)*vg,c.a);}}'));
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
  ['m','flip','tint','fogc','add','lit','gain','lp','lw','res'].forEach(function(n){U[n]=gl.getUniformLocation(prog,n)});
  buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);var ap=gl.getAttribLocation(prog,'p'),au=gl.getAttribLocation(prog,'uv');gl.enableVertexAttribArray(ap);gl.enableVertexAttribArray(au);
  gl.vertexAttribPointer(ap,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(au,2,gl.FLOAT,false,20,12);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
}
function render(){
  var dpr=Math.min(window.devicePixelRatio||1,2),w=Math.round(S.vw*dpr),h=Math.round(S.vh*dpr);if(glc.width!=w||glc.height!=h){glc.width=w;glc.height=h}
  gl.viewport(0,0,w,h);gl.clearColor(.03,.008,.016,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  var M=mul(persp(VFOV*DEG,S.vw/S.vh,.1,180),view(cam));for(var i=0;i<16;i++)VP[i]=M[i];
  gl.uniformMatrix4fv(U.m,false,VP);gl.uniform3f(U.fogc,.085,.028,.034);
  var lp=[];for(i=0;i<NL;i++){var q=lights[i]||[0,-99,999];lp.push(q[0],q[1],q[2])}gl.uniform3fv(U.lp,new Float32Array(lp));gl.uniform2f(U.res,w,h);
  var sp=.35*doorOpen,WA=new Float32Array([1.15,sp,0,0,0,0,0,0]),WI=new Float32Array([sp,1,1,1,1,1,1,1]),bl=clamp(cam.z/2,0,1),WD=new Float32Array(8);for(i=0;i<8;i++)WD[i]=lerp(WI[i],WA[i],bl);
  var WZ={a:WA,i:WI,d:WD},curZ=null;
  var out=[],rg=[];draw.forEach(function(o){var s=out.length/5;o.pts(out);rg.push([o,s,out.length/5-s])});
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(out),gl.DYNAMIC_DRAW);
  function dist(o){var c=o.c||[0,0,0],dx=c[0]-cam.x,dy=c[1]-cam.y,dz=c[2]-cam.z;return dx*dx+dy*dy+dz*dz}
  function pass(mode,dim,filter){var list=rg.filter(function(r){return r[0].mode==mode&&filter(r[0])});if(mode!='o')list.sort(function(a,b){return ((b[0].first||0)-(a[0].first||0))||(dist(b[0])-dist(a[0]))});
    list.forEach(function(r){var o=r[0],fd=o.fade?o.fade():1,k=fd*dim,t=o.tint;gl.bindTexture(gl.TEXTURE_2D,TEX[o.tex]);gl.uniform4f(U.tint,t[0]*k,t[1]*k,t[2]*k,t[3]*(mode=='add'?1:fd));
      if(o.zone!==curZ){curZ=o.zone;gl.uniform1fv(U.lw,WZ[curZ])}gl.uniform1f(U.add,mode=='add'?1:0);gl.uniform1f(U.lit,o.lit);gl.uniform1f(U.gain,o.gain);gl.drawArrays(gl.TRIANGLES,r[1],r[2])})}
  var isR=function(o){return o.refl&&!o.floor},notF=function(o){return !o.floor},isF=function(o){return !!o.floor};
  /* 1. the room upside down, for the polished floor to show */
  gl.uniform1f(U.flip,-1);gl.depthMask(true);pass('o',.62,isR);gl.depthMask(false);pass('a',.62,isR);pass('add',.5,isR);
  /* 2. the floor over it, 3. the room itself */
  gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform1f(U.flip,1);pass('o',1,isF);pass('o',1,notF);gl.depthMask(false);pass('a',1,notF);pass('add',1,notF);gl.depthMask(true);
}

/* ---------------- the walk: one path, and the view only ever turns one way ---------------- */
function seg(p,a,b){return smooth((p-a-HOLD)/(b-a-2*HOLD))}
function bez(a,b,c,t){var u=1-t;return [u*u*a[0]+2*u*t*b[0]+t*t*c[0],u*u*a[1]+2*u*t*b[1]+t*t*c[1]]}
function path(p){var E=[0,ZC+ER*R],PK=.03+TILT,t,k,q;if(!works.length)return [0,Z0,0,0];   /* no 3-D (nothing built): nothing is drawn, keep a resting camera (bug hunt 2026-12-01) */
  if(p<=PE){t=seg(p,0,PE);return [0,lerp(Z0,E[1],t),0,lerp(.03,EP,smooth((p-.03)/.1))]}
  if(p<=PS[0]){t=seg(p,PE,PS[0]);q=bez(E,[-.525*R,ZC+.175*R],polar(A[0],works[0].rc),t);return [q[0],q[1],lerp(0,A[0]-PI,t),lerp(EP,PK,t)]}
  for(k=0;k<5;k++)if(p<=PS[k+1]){t=seg(p,PS[k],PS[k+1]);var a=lerp(A[k],A[k+1],t);q=polar(a,lerp(works[k].rc,works[k+1].rc,t));return [q[0],q[1],a-PI,PK]}
  t=seg(p,PS[5],1);q=bez(polar(A[5],works[5].rc),[.525*R,ZC+.175*R],E,t);return [q[0],q[1],lerp(A[5]-PI,2*PI,t),lerp(PK,EP,t)]}

/* ---------------- words that ride on the scene ---------------- */
var plates=$('#plates'),pl=[],mh=[],rh=[],ph=null,pp=null,SHOP='https://brushbliss2.brushblissstudio.com/store/',going=0;
function makePlates(){plates.innerHTML='';
  /* Tim 2026-12-01: the yoga mats hanging in the hall are clickable too: they take you to the State Rooms (the mats) */
  /* Tim 2026-12-01: the round pictures of her work up in the band are clickable: a painting walks you to it, a mat to the State Rooms */
  rh=[0,1,2,3,4,5,6,7].map(function(k){var h=D.createElement('div');h.className='hit roundel';h.dataset.tip=k<6?'Walk to '+ART[k].n:'See her yoga mats';h.addEventListener('click',function(ev){ev.stopPropagation();if(k<6)goPainting(k);else leaveFor('state')});plates.appendChild(h);return {k:k,h:h}});
  mh=[-1,1].map(function(s){var h=D.createElement('div');h.className='hit hallmat';h.dataset.tip='See her yoga mats';h.addEventListener('click',function(ev){ev.stopPropagation();leaveFor('state')});plates.appendChild(h);return {s:s,h:h}});/* Melissa 2026-12-03: the moon window is now a doorway into the shop: the whole opening is clickable, with a nameplate at its foot */
  ph=D.createElement('div');ph.className='hit portal';ph.dataset.tip='Step up to the kiosk';ph.addEventListener('click',function(ev){ev.stopPropagation();enterShop()});plates.appendChild(ph);
  pp=D.createElement('div');pp.className='plate pplate';pp.innerHTML='<b>The Shop</b><span>Step up to the kiosk \u203a</span>';pp.addEventListener('click',function(ev){ev.stopPropagation();enterShop()});plates.appendChild(pp);
  pl=works.map(function(e){var h=D.createElement('div');h.className='hit';h._tip=function(){return e.bell<.05?'Walk to '+e.a.n:'Look closer at '+e.a.n};var d=D.createElement('div');d.className='plate';d.innerHTML='<b>'+e.a.n+'</b><span>'+e.a.m+' · $35</span>';plates.appendChild(h);plates.appendChild(d);
  [h,d].forEach(function(el){el.addEventListener('click',function(ev){ev.stopPropagation();if(el===h&&e.bell<.05){goPainting(works.indexOf(e));return}openLook(e)   /* nearby (even part-way): straight into the close-up; across the room: walk to it */})});return {e:e,d:d,h:h}})}
var look=$('#look'),lookOn=null;
function openLook(e){lookOn=e;$('#lookimg').src='img/'+e.a.k+'.webp';$('#lookimg').alt=e.a.n;$('#lookt').textContent=e.a.n;$('#lookp').textContent=e.a.m+' · $35 · the only one';$('#lookfr').className='fr'+(e.land?' l':'');look.classList.add('on');sizeLook();lookFrom=D.activeElement;try{$('#lookx').focus({preventScroll:true})}catch(x){}}
/* the close look: the painting itself fills most of the screen, a slim gilt frame, the name + price + Etsy below */
function sizeLook(){if(!lookOn)return;var r=lookOn.a.r,vw=innerWidth,vh=innerHeight,k=r<1?.15:.05,   /* portrait: the same chunky frame as on the wall (Tim 2026-12-01) */
  W=vw*.94,Hh=vh-(vw<600?205:225),m=Math.max(r,1),ih=Math.min(W/(r+2*k*m),Hh/(1+2*k*m)),b=k*ih*m;
  var fr=$('#lookfr');fr.style.setProperty('--fw',(ih*r+2*b).toFixed(1)+'px');fr.style.setProperty('--fb',b.toFixed(1)+'px')}
window.addEventListener('resize',sizeLook);
var lookFrom=null;function closeLook(){look.classList.remove('on');lookOn=null;if(lookFrom&&lookFrom.focus&&lookFrom!==D.body)try{lookFrom.focus({preventScroll:true})}catch(x){}lookFrom=null}
$('#lookx').addEventListener('click',closeLook);look.addEventListener('click',function(ev){if(ev.target===look)closeLook()});

var intro=$('#intro'),hint=$('#hint'),room=$('#room'),obs=$('#obs'),cur=null;
function bell(d){return 1-smooth((Math.abs(d)-.017)/.04)}
var fly=null;function wrapA(d){return ((d+PI)%(2*PI)+2*PI)%(2*PI)-PI}
function frameAt(live){
  var top=walk.offsetTop,p=clamp((S.y-top)/TRAVEL,0,1),t=S.t;
  var ek=still||!live?1:.045;S.sx=(S.sx||0)+(S.tx-(S.sx||0))*ek;S.sy=(S.sy||0)+(S.ty-(S.sy||0))*ek;   /* eased look-around: no jolt when a tap or a tilt lands (Tim 2026-12-01) */
  if(fly&&(!live||(!fly.lock&&Math.abs(S.y-fly.y)>6)))fly=null;   /* the visitor scrolled: hand back to the scroll (not while her shop is opening on the kiosk) */
  var g=path(p),tdoor=Math.max(smooth(p/.05),(p<.01?1:0)*(still?.05:.045+.012*Math.sin(t*1.3)));
  works.forEach(function(w,k){w.bell=bell(p-PS[k])});
  var tyaw=g[2]-S.sx*.08,tpitch=g[3]+S.sy*-.06;   /* yaw grows to the left, so minus = look the way the mouse goes (Tim 2026-12-01) */
  if(fly&&cur){var fk=clamp((performance.now()-fly.t0)/fly.dur,0,1),fe=.5-.5*Math.cos(PI*fk),fa=fly.a0+fly.da*fe,fr=lerp(fly.r0,fly.r1,fe);
    cur.x=fr*Math.sin(fa);cur.z=ZC+fr*Math.cos(fa);cur.yaw=lerp(fly.y0,fly.y1,fe)-S.sx*.08;cur.pitch=lerp(fly.p0,fly.p1,fe)+S.sy*-.06;cur.door=lerp(cur.door,tdoor,.12);
    if(fk>=1)fly=null}
  else if(!cur||!live)cur={x:g[0],z:g[1],yaw:tyaw,pitch:tpitch,door:tdoor};
  else{cur.yaw=tyaw+wrapA(cur.yaw-tyaw);cur.x=lerp(cur.x,g[0],.12);cur.z=lerp(cur.z,g[1],.12);cur.yaw=lerp(cur.yaw,tyaw,.1);cur.pitch=lerp(cur.pitch,tpitch,.08);cur.door=lerp(cur.door,tdoor,.12)}
  cam.x=cur.x;cam.z=cur.z;cam.yaw=cur.yaw;cam.pitch=cur.pitch;cam.y=2.7+(still?0:Math.sin((cur.z+cur.x)*1.9)*.025);doorOpen=cur.door;
  if(ok)render();
  intro.style.opacity=(1-smooth(p/.018)).toFixed(3);intro.style.transform='translateY('+(-p*900)+'px) scale('+(1+p*4)+')';
  hint.style.opacity=(1-smooth(p/.02)).toFixed(3);hint.style.visibility=p>.03?'hidden':'visible';controls(p);
  var ro=smooth((p-.115)/.02)*(1-smooth((p-.185)/.012));rfade+=((seq&&roomDone?0:1)-rfade)*(still?1:.08);ro*=rfade;if(going)ro=0;room.style.opacity=ro.toFixed(3);room.style.transform='translateY('+((1-ro)*20)+'px)';
  var oo=smooth((p-.93)/.05);obs.style.opacity=oo.toFixed(3);obs.style.transform='translateY('+((1-oo)*20)+'px)';
  rh.forEach(function(o){var c=wallPt(o.k*STEP,R-.06,7.5),q=proj(c),t=proj([c[0],c[1]+.62,c[2]]);
    if(!ok||fly||walking||!(p>PE-.03&&p<1.02)||q.w<=0||t.w<=0){o.h.style.display='none';return}var rr=Math.abs(q.y-t.y);if(rr<10||q.x<-rr||q.x>S.vw+rr){o.h.style.display='none';return}
    o.h.style.display='block';o.h.style.transform='translate('+(q.x-rr).toFixed(1)+'px,'+(q.y-rr).toFixed(1)+'px)';o.h.style.width=o.h.style.height=(2*rr).toFixed(1)+'px'});
  mh.forEach(function(m){var s=m.s,x=s*(HW-.08),z=ZE/2,a=proj([x,3.05+1.83,z-.61]),c=proj([x,3.05-1.83,z+.61]);
    if(!ok||fly||p<.02||p>1.02||a.w<=0||c.w<=0){m.h.style.display='none';return}var L=Math.min(a.x,c.x),T=Math.min(a.y,c.y),W=Math.abs(c.x-a.x),H=Math.abs(c.y-a.y);
    if(L>S.vw||L+W<0||W<8){m.h.style.display='none';return}m.h.style.display='block';m.h.style.transform='translate('+L.toFixed(1)+'px,'+T.toFixed(1)+'px)';m.h.style.width=W.toFixed(1)+'px';m.h.style.height=H.toFixed(1)+'px'});
  if(ph){var pa=proj(wallPt(4.155*STEP,R-.05,5.1)),pc=proj(wallPt(3.844*STEP,R-.05,.16)),pf=proj(wallPt(4*STEP,R-.05,.16));
    var pon=ok&&!fly&&!walking&&!going&&p>PE-.03&&p<1.02&&pa.w>0&&pc.w>0,pL=Math.min(pa.x,pc.x),pTp=Math.min(pa.y,pc.y),pW=Math.abs(pc.x-pa.x),pH=Math.abs(pc.y-pa.y);
    if(!pon||pL>S.vw||pL+pW<0||pW<12){ph.style.display='none';pp.style.opacity=0;pp.style.pointerEvents='none'}
    else{ph.style.display='block';ph.style.transform='translate('+pL.toFixed(1)+'px,'+pTp.toFixed(1)+'px)';ph.style.width=pW.toFixed(1)+'px';ph.style.height=pH.toFixed(1)+'px';
      var dOn=dir&&dir.classList.contains('on');pp.style.opacity=dOn?0:1;pp.style.pointerEvents=dOn?'none':'auto';pp.style.transform='translate('+(pf.x).toFixed(1)+'px,'+(pf.y+10).toFixed(1)+'px) translateX(-50%)'}}
  pl.forEach(function(o){var e=o.e,op=ok&&!fly?smooth((e.bell-.45)/.4):0;if(op<.02){o.d.style.opacity=0;o.d.style.pointerEvents='none';
      /* Tim 2026-12-01: a painting seen from across the room is clickable too: the click walks you to it */
      var far=ok&&!fly&&!walking&&p>PE-.03&&p<1.02,c0=far&&proj(e.c);if(far&&c0.w>0&&c0.x>-40&&c0.x<S.vw+40){var t0=proj([e.c[0]-e.r[0]*e.fw/2,e.c[1]+e.fh*.5,e.c[2]-e.r[1]*e.fw/2]),b0=proj([e.c[0]+e.r[0]*e.fw/2,e.c[1]-e.fh*.5,e.c[2]+e.r[1]*e.fw/2]);
        if(t0.w>0&&b0.w>0){o.h.style.display='block';o.h.style.transform='translate('+Math.min(t0.x,b0.x).toFixed(1)+'px,'+Math.min(t0.y,b0.y).toFixed(1)+'px)';o.h.style.width=Math.abs(b0.x-t0.x).toFixed(1)+'px';o.h.style.height=Math.abs(b0.y-t0.y).toFixed(1)+'px';return}}
      o.h.style.display='none';return}
    var rx=e.r[0],rz=e.r[1],b=proj([e.c[0],e.c[1]-e.fh*.5-.2,e.c[2]]),tl=proj([e.c[0]-rx*e.fw/2,e.c[1]+e.fh*.5,e.c[2]-rz*e.fw/2]),br=proj([e.c[0]+rx*e.fw/2,e.c[1]-e.fh*.5,e.c[2]+rz*e.fw/2]),wd=o.d.offsetWidth,sc=clamp(S.vw/470,.8,1.25);
    var x=clamp(b.x,wd*sc/2+6,S.vw-wd*sc/2-6),gt=guide.offsetHeight&&+guide.style.opacity>0?guide.offsetTop:S.vh-100,py=Math.min(b.y,gt-10-o.d.offsetHeight*(1+sc)/2);   /* bug hunt 2026-12-01: never under the guide line */
    o.d.style.opacity=op.toFixed(3);o.d.style.pointerEvents=op>.5?'auto':'none';o.d.style.transform='translate('+(x-wd/2).toFixed(1)+'px,'+py.toFixed(1)+'px) scale('+sc.toFixed(3)+')';
    o.h.style.display=(op>.5||(!walking&&p>PE-.03&&p<1.02&&tl.w>0&&br.w>0))?'block':'none';o.h.style.transform='translate('+Math.min(tl.x,br.x).toFixed(1)+'px,'+Math.min(tl.y,br.y).toFixed(1)+'px)';o.h.style.width=Math.abs(br.x-tl.x).toFixed(1)+'px';o.h.style.height=Math.abs(br.y-tl.y).toFixed(1)+'px'});
  /* the rooms after the walk */
  var mats=$$('.mat'),mb=$('#mats').getBoundingClientRect(),pu=clamp((S.vh*.9-mb.top)/(S.vh*.6),0,1);
  mats.forEach(function(m,i){var u=still?1:ease(clamp(pu*1.5-i*.16,0,1)),cl=m.querySelector('.cloth'),ro2=m.querySelector('.roll'),H=cl.offsetHeight,rh=6+12*(1-u);
    cl.style.clipPath='inset(0 0 '+((1-u)*100).toFixed(2)+'% 0)';ro2.style.height=rh+'px';ro2.style.transform='translateY('+(u*H-rh*.5)+'px)';ro2.style.opacity=u>.985?0:1;
    m.style.transform='rotateY('+((i-1.5)*-9*(1-.7*u)+S.sx*6).toFixed(2)+'deg) rotateX('+(still?0:Math.sin(t*1.1+i*1.3)*2.2*u).toFixed(2)+'deg)'});
  var cut=$('#cut'),cb=cut.getBoundingClientRect(),cp=clamp((cb.top+cb.height/2-S.vh/2)/S.vh,-1,1);cut.style.transform='rotateX('+(cp*26).toFixed(2)+'deg) rotateZ('+(-2.4+cp*5).toFixed(2)+'deg) translateY('+(cp*-20).toFixed(1)+'px)';
  var sv=$('#sv'),sb=sv.getBoundingClientRect(),sp=clamp((sb.top+sb.height/2-S.vh*.55)/S.vh,-1,1);sv.style.transform='rotateX('+(sp*58).toFixed(2)+'deg) rotateZ('+(sp*-10).toFixed(2)+'deg) scale('+(1-Math.abs(sp)*.18).toFixed(3)+')';
  $('#glint').style.backgroundPosition=(50+sp*160+(still?0:Math.sin(t*.8)*20)).toFixed(1)+'% 0';
}
/* ---------------- walking by click, tap or key: calm, one stop at a time ---------------- */
var walking=null,target=null;
function stops(){var top=walk.offsetTop,a=[0,PE].concat(PS,[1]);return a.map(function(q){return top+q*TRAVEL}).concat([$('#state').offsetTop])}
function goTo(y){var y0=window.scrollY,d=y-y0;if(Math.abs(d)<4)return;var dur=clamp(Math.abs(d)/.45,4500,13000),st=performance.now();walking=st;target=y;
  (function step(now){if(walking!==st)return;var k=clamp((now-st)/dur,0,1),e=k;window.scrollTo(0,y0+d*e);if(k<1)requestAnimationFrame(step);else{walking=null;target=null}})(st)}
function walkOn(dir){var a=stops(),y=walking&&target!=null?target:window.scrollY,i;if(dir>0){for(i=0;i<a.length;i++)if(a[i]>y+24){goTo(a[i]);return}}else{for(i=a.length-1;i>=0;i--)if(a[i]<y-24){goTo(a[i]);return}}}
['wheel','touchstart'].forEach(function(n){window.addEventListener(n,function(){walking=null;target=null},{passive:true})});
$('#fw').addEventListener('click',function(e){e.stopPropagation();walkOn(1)});$('#bk').addEventListener('click',function(e){e.stopPropagation();stepBack()});
$('#enter').addEventListener('click',function(e){e.stopPropagation();walkOn(1)});
/* a click or tap at the doors still walks you in; once inside, only Walk on / Back / keys / scrolling move you */
stage.addEventListener('click',function(e){if(e.target.closest('.plate,.hit,#ctl,.bar,#dir,#sr,#map,#pal,.edge'))return;var p=(window.scrollY-walk.offsetTop)/TRAVEL;if(p<.02){walkOn(1);return}
  /* Tim 2026-12-01: in the Rotunda a click on the left part of the room turns left, on the right part turns right */
  if(p>PE-.03&&p<1.02&&!fly){var fx=e.clientX/S.vw;if(fx<.36)turn(1);else if(fx>.64)turn(-1)}});
window.addEventListener('keydown',function(e){
  /* bug hunt 2026-12-01: leave browser shortcuts (Alt+← = Back, Ctrl/Cmd+…) alone */
  if(e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
  if(look.classList.contains('on')){if(e.key=='Escape')closeLook();else if(e.key=='Tab'){var f=[].slice.call(look.querySelectorAll('a,button'));var i=f.indexOf(D.activeElement);e.preventDefault();f[(i+(e.shiftKey?f.length-1:1))%f.length].focus()}return}
  /* a focused link or button keeps its own Enter and Space */
  if((e.key=='Enter'||e.key==' ')&&e.target&&e.target.closest&&e.target.closest('a,button,input,textarea,select'))return;
  /* below the walk the page scrolls with the keys like any page */
  if(window.scrollY>$('#state').offsetTop-40)return;
  var p=(window.scrollY-walk.offsetTop)/TRAVEL,inR=p>PE-.03&&p<1.02;
  /* bug hunt 2026-12-01: Enter in front of a painting opens its close-up (keyboard visitors had no way in) */
  if(e.key=='Enter'&&inR&&!fly){var wk=where().k;if(wk>=0){e.preventDefault();openLook(works[wk]);return}}
  if(e.key=='ArrowLeft'){e.preventDefault();inR?turn(1):walkOn(-1)}
  else if(e.key=='ArrowRight'){e.preventDefault();inR?turn(-1):walkOn(1)}
  else if(e.key=='ArrowUp'||e.key=='Escape'||e.key=='Backspace'){e.preventDefault();stepBack()}
  else if(e.key=='ArrowDown'||e.key==' '||e.key=='Enter'||e.key=='PageDown'){e.preventDefault();walkOn(1)}
  else if(e.key=='PageUp'){e.preventDefault();walkOn(-1)}});

/* ---------------- the rotunda: turn left or right to any painting, step back, or tap one on the little map ---------------- */
var RS=null;function rstops(){return [PE].concat(PS)}
function nearest(p){var a=[0,PE].concat(PS,[1]),b=0;for(var i=1;i<a.length;i++)if(Math.abs(a[i]-p)<Math.abs(a[b]-p))b=i;return {i:b,q:a[b]}}
function where(){var p=fly?fly.pT:(walking&&target!=null?(target-walk.offsetTop)/TRAVEL:(window.scrollY-walk.offsetTop)/TRAVEL),n=nearest(p);
  if(n.i==0||p<PE-.03)return {k:-2,p:p};if(n.i==1||n.i==8)return {k:-1,p:p};return {k:n.i-2,p:p}}   /* -2 doors/hall, -1 centre, 0..5 painting */
function flyTo(pT){var top=walk.offsetTop,g=path(pT),from=cur||{x:g[0],z:g[1],yaw:g[2],pitch:g[3]};
  var a0=Math.atan2(from.x,from.z-ZC),a1=Math.atan2(g[0],g[1]-ZC),da=((a1-a0+PI)%(2*PI)+2*PI)%(2*PI)-PI,r0=Math.hypot(from.x,from.z-ZC),r1=Math.hypot(g[0],g[1]-ZC);
  if(r0<.05)a0=a1-da*0;if(r1<.05){a1=a0;da=0}
  var y0=from.yaw+S.sx*.08,dy=((g[2]-y0+PI)%(2*PI)+2*PI)%(2*PI)-PI;
  var dur=clamp((2600+2200*Math.abs(dy)+700*Math.abs(r1-r0))*.67,2150,5400);
  walking=null;target=null;var y=top+pT*TRAVEL;window.scrollTo(0,y);
  fly={t0:performance.now(),dur:dur,a0:a0,da:da,r0:r0,r1:r1,y0:y0,y1:y0+dy,p0:from.pitch,p1:g[3],pT:pT,y:y};S.y=y}
function turn(dir){var w=where();if(w.k==-2){walkOn(1);return}var k=w.k==-1?(dir>0?0:5):((w.k+dir)%6+6)%6;flyTo(PS[k]);nudge()}
function stepBack(){var w=where();if(w.k>=0){flyTo(PE);nudge()}else if(w.k==-1){if(w.p>.5){fly=null;walking=null;window.scrollTo(0,walk.offsetTop+PE*TRAVEL);S.y=window.scrollY}goTo(walk.offsetTop)}else walkOn(-1)}
function goPainting(k){var w=where();if(w.k==-2){goTo(walk.offsetTop+PE*TRAVEL);setTimeout(function(){flyTo(PS[k])},200);return}flyTo(PS[k]);nudge()}
var shopRun=0;
function enterShop(){if(going)return;if(!ok||!works.length||still){location.href=SHOP;return}   /* no 3-D, or reduced motion: straight to her shop */
  going=1;walking=null;target=null;dirOpen=false;D.documentElement.classList.add('shopgo');
  /* Tim 2026-12-03: a kiosk, not a hallway. Walk round her brushes and step up to the kiosk. Her shop's phone page then lies
     exactly on the kiosk's screen (a live copy of the page, in an iframe), and grows out of it to fill the window; on a wide
     screen it becomes a tall phone-shaped page, then the shop's full-width page fades in. Then the shop's own address. */
  var DOOR=[0,ZC-R],kio=$('#kiosk'),kw=kio.querySelector('.kw'),k1=kio.querySelector('.k1'),k2=kio.querySelector('.k2'),
    cw=kio.clientWidth,ch=kio.clientHeight,wide=cw/ch>.52,hold=false,run=++shopRun,yS=window.scrollY,
    gone=function(){if(run!==shopRun)return true;if(hold||Math.abs(window.scrollY-yS)<=6)return false;shopRun++;going=0;D.documentElement.classList.remove('shopgo');return true};
  k1.onload=function(){k1._ok=1};k2.onload=function(){k2._ok=1};
  if(!k1.getAttribute('src'))k1.src=SHOP;if(wide&&!k2.getAttribute('src'))k2.src=SHOP;
  function yawAt(a,r){var x=r*Math.sin(a),z=ZC+r*Math.cos(a);return Math.atan2(DOOR[0]-x,DOOR[1]-z)-PI}
  function leg(a1,r1,p1,dur,then){var c=cur||{x:0,z:ZC,yaw:0,pitch:EP},a0=Math.atan2(c.x,c.z-ZC),r0=Math.hypot(c.x,c.z-ZC);if(r0<.05)a0=a1;
    fly={t0:performance.now(),dur:dur,a0:a0,da:wrapA(a1-a0),r0:r0,r1:r1,y0:c.yaw,y1:c.yaw+wrapA(yawAt(a1,r1)-c.yaw),p0:c.pitch,p1:p1,pT:PE,y:window.scrollY};S.y=window.scrollY;
    if(then)setTimeout(function(){if(!gone())then()},dur)}
  /* the screen in the kiosk texture: x 860..1187, y 760..1515 of 2048 (scripts/kiosk_tex.py prints it). It shows her shop's
     home page at phone size (412 x 915) without its 29 px "Back to the Rotunda" tab and 7.5 px off each side (kiosk_tex.py prints WIN). */
  var SX0=860/2048,SX1=1187/2048,SY0=6.6*(1-760/2048),SY1=6.6*(1-1515/2048),IW=412,IH=915,WIN=[7.5,29,396.5,886];
  var near=R-(SY0-SY1)/(.86*2*Math.tan(VFOV*DEG/2)),          /* close enough that the screen fills ~86 % of the view's height */
    PC=Math.atan2((SY0+SY1)/2-2.7,R-near);                     /* and look up a touch, so the screen sits in the middle of the view */
  /* the screen's four corners on the page (looking up at it, its top is narrower than its bottom) */
  function corners(){var a1=4.5*STEP,sr=stage.getBoundingClientRect(),kr=kio.getBoundingClientRect();
    return [[SX0,SY0],[SX1,SY0],[SX1,SY1],[SX0,SY1]].map(function(u){var o=proj(wallPt(a1-u[0]*STEP,R,u[1]));return [sr.left-kr.left+o.x,sr.top-kr.top+o.y]})}
  /* the page's window w=[x,y,w,h] (in the page's own 412 x 915 pixels) laid onto the four corners q: a perspective (matrix3d) fit */
  function lay(w,q){var sp=[[w[0],w[1]],[w[0]+w[2],w[1]],[w[0]+w[2],w[1]+w[3]],[w[0],w[1]+w[3]]],A=[],i,j,k;
    for(i=0;i<4;i++){var x=sp[i][0],y=sp[i][1],X=q[i][0],Y=q[i][1];A.push([x,y,1,0,0,0,-X*x,-X*y,X]);A.push([0,0,0,x,y,1,-Y*x,-Y*y,Y])}
    for(i=0;i<8;i++){var m=i;for(j=i+1;j<8;j++)if(Math.abs(A[j][i])>Math.abs(A[m][i]))m=j;var t=A[i];A[i]=A[m];A[m]=t;
      for(j=0;j<8;j++)if(j!=i){var f=A[j][i]/A[i][i];for(k=i;k<9;k++)A[j][k]-=f*A[i][k]}}
    var h=A.map(function(r,i){return r[8]/r[i]});h.push(1);
    kw.style.transform='matrix3d('+[h[0],h[3],0,h[6],h[1],h[4],0,h[7],0,0,1,0,h[2],h[5],0,h[8]].map(function(v){return +v.toFixed(9)}).join(',')+')';
    kw.style.clipPath='inset('+w[1].toFixed(2)+'px '+(IW-w[0]-w[2]).toFixed(2)+'px '+(IH-w[1]-w[3]).toFixed(2)+'px '+w[0].toFixed(2)+'px)'}
  function follow(){if(!hold)return;lay(WIN,corners());requestAnimationFrame(follow)}
  function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
  function fallback(){hold=true;$('#shopveil').classList.add('on');setTimeout(function(){location.href=SHOP},900)}
  function reveal(){leg(PI,near,PC,60000);   /* hold still while the page opens */
    var t0=performance.now();(function wait(){if(gone())return;if(!k1._ok&&performance.now()-t0<3000){setTimeout(wait,80);return}if(!k1._ok){fallback();return}
      hold=true;leg(PI,near,PC,60000);fly.lock=1;lay(WIN,corners());kio.classList.add('on');follow();
      setTimeout(function(){hold=false;cw=kio.clientWidth;ch=kio.clientHeight;
        var q0=corners(),q1,D=1050,ts=performance.now();
        if(wide){var s=ch/IH,x0=(cw-IW*s)/2;q1=[[x0,0],[x0+IW*s,0],[x0+IW*s,ch],[x0,ch]];kio.classList.add('fill')}
        else q1=[[0,0],[cw,0],[cw,ch],[0,ch]];
        kio.dataset.open='1';
        (function grow(){var t=Math.min(1,(performance.now()-ts)/D),e=ease(t),L=function(a,b){return a+(b-a)*e};
          lay([L(WIN[0],0),L(WIN[1],0),L(WIN[2],IW),L(WIN[3],IH)],q0.map(function(c,i){return [L(c[0],q1[i][0]),L(c[1],q1[i][1])]}));
          if(t<1){requestAnimationFrame(grow);return}
          var tw=0;if(wide&&k2._ok){kio.classList.add('wide');tw=450}
          setTimeout(function(){location.href=SHOP},tw+250)})()},550)})()}
  var c=cur||{x:0,z:ZC},a0=Math.atan2(c.x,c.z-ZC),off=wrapA(a0-PI),
    up=function(){leg(PI,near,PC,1500,reveal)},
    front=function(){leg(PI,R*.42,.03,1200,up)};   /* square in front of the kiosk, then step up to it */
  if(Math.abs(off)>.55*PI)leg(PI+(off<0?-1:1)*.5*PI,R*.5,.03,1300,front);else front()}
window.__enterShop=enterShop;window.addEventListener('pageshow',function(e){if(e.persisted){shopRun++;going=0;D.documentElement.classList.remove('shopgo');$('#shopveil').classList.remove('on');
  var k=$('#kiosk'),w=k.querySelector('.kw');k.classList.remove('on','fill','wide');delete k.dataset.open;w.style.transform='';w.style.clipPath='';fly=null}});
var tl=$('#tl'),tr=$('#tr'),bk=$('#bk'),fw=$('#fw'),guide=$('#guide'),map=$('#map'),used=0;
function nudge(){used++}
var coarse=window.matchMedia&&matchMedia('(pointer:coarse)').matches;
/* bug hunt 2026-12-01: fade a control out, then take it out of the Tab order */
function fade(el,on){el.style.opacity=on?1:0;el.style.pointerEvents=on?'auto':'none';if(on){if(el._h){clearTimeout(el._h);el._h=0}el.style.visibility='visible'}else if(el.style.visibility!=='hidden'&&!el._h)el._h=setTimeout(function(){el._h=0;if(el.style.opacity==='0')el.style.visibility='hidden'},900)}
/* bug hunt 2026-12-01: on phones, upright tablets and short screens the map sat on the Rotunda title and the
   side arrows sat under the map / More rooms. Place them from the real sizes; where the title and the map would
   overlap, the title has its moment first (2.2 s), then fades and the map comes in (seq). */
var seq=false,roomDone=false,cAt=0,rfade=1,hudR=null;
function placeHud(){var vw=S.vw,vh=S.vh,ph=vw<=440,short=vh<520,narrow=ph||vw/vh<1.15,sc=short?1:(ph?1.2:1.4),mt=80,mw=96*sc,lab=22*sc,
    srE=$('#sr'),srH=srE.offsetHeight||34,el=$('#el'),er=$('#er');
  map.style.top=mt+'px';map.style.transform='scale('+sc+')';
  var below;if(narrow&&!short){srE.style.right=(22+mw+10)+'px';srE.style.top=(mt+mw/2-srH/2).toFixed(1)+'px';below=mt+mw+lab}   /* upright phones/tablets: beside the map */
  else{srE.style.right='';srE.style.top=(mt+mw+lab+10)+'px';below=mt+mw+lab+10+srH}                                            /* computers, short screens: under it */
  var eh=el.offsetHeight||(ph?96:132),ew=el.offsetWidth||64,cy=Math.max(vh/2,below+10+eh/2);
  /* stay clear of the rooms board and the bottom buttons only where they reach the sides */
  var lim=vh-8-eh/2;[].slice.call(D.querySelectorAll('#dir>div,#dir small,#ctl button,#guide')).forEach(function(n){var r=n.getBoundingClientRect(),sr2=stage.getBoundingClientRect();if(r.width&&(r.left-sr2.left<ew+6||r.right-sr2.left>vw-ew-6))lim=Math.min(lim,r.top-sr2.top-8-eh/2)});
  if(cy>lim)cy=Math.max(below+6+eh/2,lim);cy=Math.min(cy,vh-8-eh/2);el.style.top=er.style.top=cy.toFixed(1)+'px';
  /* the title box (its frame reaches 16 px above and 7% to each side) against the map */
  var rT=room.offsetTop-16,rB=room.offsetTop+room.offsetHeight+8,rw=room.offsetWidth*1.14,rL=(vw-rw)/2,rR=rL+rw;
  var sR=stage.getBoundingClientRect(),dR=dir.getBoundingClientRect(),dT=dR.top-sR.top,dB=dR.bottom-sR.top,dL=dR.left-sR.left,dRt=dR.right-sR.left;
  seq=(rB>mt&&rT<mt+mw+lab&&rR>vw-22-mw-(narrow&&!short?srE.offsetWidth+10:0))||(dR.width>0&&rB>dT&&rT<dB&&rR>dL&&rL<dRt)}
function controls(p){var inside=p>.02,inR=p>PE-.03&&p<1.02,w=where();
  $('#ctl').style.display=inside?'':'none';
  tl.style.display=tr.style.display=inR?'':'none';fw.style.display=inR?'none':'';
  bk.textContent=inR?(w.k>=0?'STEP BACK':'TO THE DOORS'):'‹ BACK';
  if(dir){if(!inR||fly)dirOpen=false;var showDir=inR&&!fly&&(w.k==-1||dirOpen)&&(!seq||roomDone||w.k>=0),st=showDir&&w.k!=-1?'CLOSE ▴':'MORE ROOMS ▾';dir.classList.toggle('on',showDir);if(sr.textContent!=st){sr.textContent=st;sr.setAttribute('aria-expanded',showDir?'true':'false')}}
  $('#el').classList.toggle('on',inR&&ok);$('#er').classList.toggle('on',inR&&ok);stage.classList.toggle('rot',inR);
  var atC=inR&&w.k==-1&&!fly&&!walking;if(atC){if(!cAt)cAt=performance.now();if(performance.now()-cAt>2200)roomDone=true}else cAt=0;if(p<PE-.05)roomDone=false;
  if(inR!==hudR){hudR=inR;if(inR)placeHud()}
  var mapOn=inR&&(!seq||roomDone||w.k>=0);fade(map,mapOn);fade($('#sr'),mapOn);
  guide.style.opacity=inR?1:0;
  if(mapOn&&!map._called){map._called=1;map.classList.add('call')}
  guide.textContent=w.k==-1?(coarse?'Swipe, scroll or tap a painting':'Scroll, use ← →, or click a painting to walk round'):(coarse?'Swipe to turn · tap it to look closer':'Scroll or ← → to turn · click the painting to look closer');
  if(inR){var dots=map.querySelectorAll('.mp'),me=map.querySelector('.me'),k=w.k;dots.forEach(function(d){d.classList.toggle('on',+d.dataset.k===k)});
    var sc=34/R,mx=cam.x*sc,mz=(cam.z-ZC)*sc;me.style.transform='translate('+mx.toFixed(1)+'px,'+mz.toFixed(1)+'px) rotate('+(-cam.yaw*180/PI).toFixed(1)+'deg)'}}
function buildMap(){var h='<i class="ring"></i>';BAYS.forEach(function(jb,k){var a=jb*STEP,x=Math.sin(a)*34,z=Math.cos(a)*34;h+='<button class="mp" data-k="'+k+'" data-tip="Walk to '+ART[k].n+'" aria-label="'+ART[k].n+'" style="transform:translate('+x.toFixed(1)+'px,'+z.toFixed(1)+'px)"></button>'});
  h+='<i class="win" style="transform:translate('+(Math.sin(4*STEP)*34).toFixed(1)+'px,'+(Math.cos(4*STEP)*34).toFixed(1)+'px)"></i><i class="dr"></i><button class="mc" data-tip="Back to the middle of the room" aria-label="The centre of the room"></button><i class="me"></i>';
  map.innerHTML=h;map.querySelectorAll('.mp').forEach(function(b){b.addEventListener('click',function(e){e.stopPropagation();goPainting(+b.dataset.k)})});
  map.querySelector('.mc').addEventListener('click',function(e){e.stopPropagation();var w=where();if(w.k>=0)flyTo(PE)})}
buildMap();
window.__setPal=setPal;
window.__where=function(){return where().k};window.__flying=function(){return !!fly};window.__busy=function(){return !!(fly||walking)};
/* other rooms: the directory board (open by itself at the middle of the Rotunda), the top links and the footer links */
var dir=$('#dir'),sr=$('#sr'),dirOpen=false;
function leaveFor(id){var el=$('#'+id);if(!el)return;dirOpen=false;var p=(window.scrollY-walk.offsetTop)/TRAVEL;
  if(p>PE-.03&&p<.97){fly=null;window.scrollTo(0,walk.offsetTop+TRAVEL);S.y=window.scrollY}
  if(p<PE-.03){fly=null;walking=null;window.scrollTo(0,el.offsetTop);return}
  goTo(el.offsetTop)}
function toPaintings(){var top=walk.offsetTop,p=(window.scrollY-top)/TRAVEL;fly=null;
  if(p>1||p<0){walking=null;window.scrollTo(0,top+PE*TRAVEL);S.y=window.scrollY}else if(p<PE-.03)goTo(top+PE*TRAVEL)}
sr.addEventListener('click',function(e){e.stopPropagation();dirOpen=!dirOpen});
D.querySelectorAll('[data-shop]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();enterShop()})});
D.querySelectorAll('[data-go]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();var g=a.dataset.go;if(g=='paintings')toPaintings();else leaveFor(g)})});
tl.addEventListener('click',function(e){e.stopPropagation();turn(1)});$('#el').addEventListener('click',function(e){e.stopPropagation();turn(1)});$('#er').addEventListener('click',function(e){e.stopPropagation();turn(-1)});tr.addEventListener('click',function(e){e.stopPropagation();turn(-1)});
/* swipe sideways on a phone to turn: finger to the right = turn right, like the RIGHT button (Tim 2026-12-07); up and down still scroll */
var sw=null;stage.addEventListener('touchstart',function(e){var t=e.touches[0];sw={x:t.clientX,y:t.clientY,t:performance.now()}},{passive:true});
stage.addEventListener('touchend',function(e){if(!sw)return;var t=e.changedTouches[0],dx=t.clientX-sw.x,dy=t.clientY-sw.y,dt=performance.now()-sw.t;sw=null;
  if(Math.abs(dx)>55&&Math.abs(dx)>1.6*Math.abs(dy)&&dt<1400&&!e.target.closest('#ctl,#map,.plate,.bar,#dir,#sr,#pal')){var p=(window.scrollY-walk.offsetTop)/TRAVEL;if(p>PE-.03&&p<1.02)turn(dx>0?-1:1)}},{passive:true});

var builtFor='';
function setup(){S.vw=stage.clientWidth;S.vh=stage.clientHeight;layout();placeHud();var key=VFOV+'|'+(S.vw/S.vh).toFixed(2);if(ok&&builtFor!=key){builtFor=key;build();makePlates();cur=null}if(!ok){glc.style.display='none';stage.classList.add('live')}}   /* no 3-D: the doorway picture stays (bug hunt 2026-12-01) */
function loop(now){if(window.__T==null){S.t=(now-t0)/1000;S.y=window.scrollY;frameAt(true);requestAnimationFrame(loop)}}
window.__render=function(T,Y){S.t=T;S.y=Y;frameAt(false)};window.__travel=TRAVEL;window.__cam=function(){return {x:cam.x,z:cam.z,yaw:cam.yaw}};
window.addEventListener('resize',function(){var w=stage.clientWidth,h=stage.clientHeight;if(Math.abs(w-S.vw)>2||Math.abs(h-S.vh)>2)setup()});
window.addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;S.tx=(e.clientX/S.vw-.5)*.9;S.ty=(e.clientY/S.vh-.5)*.9});
window.addEventListener('deviceorientation',function(e){if(e.gamma==null)return;S.tx=clamp(e.gamma/40,-1,1)*.3;S.ty=clamp((e.beta-50)/40,-1,1)*.25});
window.addEventListener('load',function(){if(ok){try{initGL();stage.classList.add('live')}catch(err){ok=false;console.error(err)}}setup();
  var wait=function(){if(pending>0&&performance.now()-t0<12000){setTimeout(wait,80);return}window.__ready=true;if(location.hash=='#rotunda'){window.scrollTo(0,walk.offsetTop+PE*TRAVEL);S.y=window.scrollY}   /* the shop's "Back to the Rotunda" tab lands here */
    requestAnimationFrame(loop);requestAnimationFrame(function(){requestAnimationFrame(function(){D.documentElement.classList.remove('loading')})});loadLate()};(D.fonts&&D.fonts.ready?D.fonts.ready:Promise.resolve()).then(function(){placeHud();wait()})});
/* hover labels (Tim 2026-12-01: tell people a thing can be clicked, don't leave it to be discovered) */
var tip=D.createElement('div');tip.id='tip';D.body.appendChild(tip);
function tipText(el){for(;el&&el!==D.body;el=el.parentNode){if(el._tip)return el._tip();if(el.dataset&&el.dataset.tip)return el.dataset.tip}return ''}
D.addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;var t=tipText(e.target);if(!t){tip.classList.remove('on');return}
  if(tip.textContent!==t)tip.textContent=t;var w=tip.offsetWidth,x=Math.min(e.clientX+18,innerWidth-w-8),y=e.clientY+22;if(y>innerHeight-50)y=e.clientY-44;
  tip.style.transform='translate('+x+'px,'+y+'px)';tip.classList.add('on')});
D.addEventListener('pointerdown',function(){tip.classList.remove('on')});
})();
