/* Brush Bliss at the Palace: a picture gallery you walk through.
   A small WebGL scene built from photographed-looking surfaces (one wall bay, a coffered ceiling, a carpet, the end alcove),
   lit by its chandeliers, with a polished floor that reflects the room. Scroll, click, tap or use the keys to walk. */
(function(){
'use strict';
var D=document,$=function(s){return D.querySelector(s)},$$=function(s){return [].slice.call(D.querySelectorAll(s))};
function clamp(x,a,b){return x<a?a:x>b?b:x} function lerp(a,b,t){return a+(b-a)*t} function smooth(t){t=clamp(t,0,1);return t*t*(3-2*t)} function ease(t){t=clamp(t,0,1);return 1-Math.pow(1-t,3)}
function rng(s){return function(){s|=0;s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var TRAVEL=5400,S={t:0,y:0,tx:0,ty:0,vw:innerWidth,vh:innerHeight},t0=performance.now();
var stage=$('#stage'),glc=$('#gl'),walk=$('#walk');

var ART=[
 {k:'blue-moon',n:'Blue Celestial Moon',m:'acrylic, 5 × 7 in',r:.684},
 {k:'starry-night',n:'Starry Night Landscape',m:'acrylic, 5 × 7 in',r:.701},
 {k:'snowy-forest',n:'Snowy Mountain Forest',m:'acrylic, 5 × 7 in',r:1.908},
 {k:'nebula-city',n:'Starry Nebula and City Lights',m:'original, 5 × 7 in',r:.608},
 {k:'crescent-forest',n:'Celestial Forest Crescent Moon',m:'acrylic, 5 × 7 in',r:.978},
 {k:'thunder-cloud',n:'Moody Grey Thunder Cloud',m:'watercolour, 5 × 7 in',r:.709}];
var MATS=['mat-stars','mat-night','mat-roots','mat-willow','mat-pink','mat-blossom','mat-rain','mat-birds'];

/* ---------------- engine ---------------- */
var gl=glc.getContext('webgl',{alpha:false,antialias:true})||glc.getContext('experimental-webgl');
var ok=!!gl,prog,buf,aniso,TEX={},draw=[],VP=new Float32Array(16),U={},pending=0;
var cam={x:0,y:2.7,z:6.4,yaw:0,pitch:0};
function persp(fovy,asp,n,f){var s=1/Math.tan(fovy/2);return [s/asp,0,0,0, 0,s,0,0, 0,0,(f+n)/(n-f),-1, 0,0,2*f*n/(n-f),0]}
function mul(a,b){var o=new Array(16);for(var c=0;c<4;c++)for(var r=0;r<4;r++){var v=0;for(var k=0;k<4;k++)v+=a[k*4+r]*b[c*4+k];o[c*4+r]=v}return o}
function view(c){var cy=Math.cos(c.yaw),sy=Math.sin(c.yaw),cp=Math.cos(c.pitch),sp=Math.sin(c.pitch),f=[-sy*cp,sp,-cy*cp],r=[cy,0,-sy],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],e=[c.x,c.y,c.z],d=function(a){return a[0]*e[0]+a[1]*e[1]+a[2]*e[2]};
  return [r[0],u[0],-f[0],0, r[1],u[1],-f[1],0, r[2],u[2],-f[2],0, -d(r),-d(u),d(f),1]}
function proj(p){var x=VP[0]*p[0]+VP[4]*p[1]+VP[8]*p[2]+VP[12],y=VP[1]*p[0]+VP[5]*p[1]+VP[9]*p[2]+VP[13],w=VP[3]*p[0]+VP[7]*p[1]+VP[11]*p[2]+VP[15];return {x:(x/w*.5+.5)*S.vw,y:(-y/w*.5+.5)*S.vh,w:w}}
function tex(name,src,rep){if(TEX[name])return;var t=gl.createTexture();TEX[name]=t;gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([70,20,28,255]));
  function up(img){gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,rep?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,rep?gl.REPEAT:gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
    if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8)}
  if(typeof src==='string'){var im=new Image();pending++;im.onload=function(){up(im);pending--};im.onerror=function(){pending--};im.src=src}else up(src)}
function cv(w,h,fn){var c=D.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c}
/* drawable: {tex, mode:'o' opaque | 'a' see-through | 'add' light, lit:0..1, gain, tint, refl:true/false, pts:fn|array of [x,y,z,u,v] triangles} */
function add(o){o.mode=o.mode||'o';o.tint=o.tint||[1,1,1,1];o.lit=o.lit==null?1:o.lit;o.gain=o.gain||1;o.refl=o.refl==null?true:o.refl;draw.push(o);return o}
function quad(o){var uv=o.uv||[0,0,1,1];o.pts=function(out){var p=typeof o.p==='function'?o.p():o.p,a=p[0],b=p[1],c=p[2],d=p[3];
  out.push(a[0],a[1],a[2],uv[0],uv[1], b[0],b[1],b[2],uv[2],uv[1], c[0],c[1],c[2],uv[2],uv[3], a[0],a[1],a[2],uv[0],uv[1], c[0],c[1],c[2],uv[2],uv[3], d[0],d[1],d[2],uv[0],uv[3]);o.c=[(a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2]};return add(o)}
function facing(c,w,h,yaw){var rx=Math.cos(yaw)*w/2,rz=-Math.sin(yaw)*w/2;return [[c[0]-rx,c[1]+h/2,c[2]-rz],[c[0]+rx,c[1]+h/2,c[2]+rz],[c[0]+rx,c[1]-h/2,c[2]+rz],[c[0]-rx,c[1]-h/2,c[2]-rz]]}

/* ---------------- the room ---------------- */
var HW=2.5,WH=6.6,RISE=1.7,BAY=6.9,NB=8,ANTE=2,DW=3.2,DH=5.9,VFOV=74,STAND=.85,LOOK=1.34,TILT=.065,works=[],lights=[],doorOpen=0,ENDZ=0,Z0=6.4,Z1=0;
function layout(){var a=S.vw/S.vh;if(a>1.15){HW=4.3;VFOV=50;DW=4.0;STAND=-.6;LOOK=1.4;TILT=.012}else if(a>.7){HW=3.2;VFOV=62;DW=3.5;STAND=.3;LOOK=1.46;TILT=.04}else{HW=2.5;VFOV=74;DW=3.2;STAND=1.15;LOOK=1.555;TILT=.065}
  ENDZ=-NB*BAY;Z1=ENDZ+9.5}
function build(){
  draw=[];works=[];lights=[];
  tex('bay','tex/bay.jpg',false);tex('vault','tex/vault.jpg',false);tex('runner','tex/runner.jpg',false);tex('end','tex/end.jpg',false);tex('doorwall','tex/doorwall.jpg',false);
  tex('floor','tex/floor.jpg',true);tex('door_l','tex/door_l.jpg',false);tex('door_r','tex/door_r.jpg',false);tex('chandelier','tex/chandelier.jpg',false);
  tex('frame_b','tex/frame_b.webp',false);tex('frame_l','tex/frame_l.webp',false);
  ART.forEach(function(a){tex('p_'+a.k,'tex/p_'+a.k+'.jpg',false)});MATS.forEach(function(m){tex('m_'+m,'tex/m_'+m+'.jpg',false)});
  tex('glow',cv(128,128,function(x,w,h){var g=x.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(255,220,160,.8)');g.addColorStop(.45,'rgba(255,190,110,.2)');g.addColorStop(1,'rgba(255,180,100,0)');x.fillStyle=g;x.fillRect(0,0,w,h)}),false);
  tex('beam',cv(64,128,function(x,w,h){var im=x.createImageData(w,h),d=im.data;for(var j=0;j<h;j++)for(var i=0;i<w;i++){var v=j/(h-1),u=Math.abs(i/(w-1)-.5)*2,half=.34+.62*v,e=1-smooth((u-half*.45)/(half*.55)),a=e*Math.pow(1-v,1.25)*smooth(v/.05)*.5,o=(j*w+i)*4;d[o]=255;d[o+1]=232;d[o+2]=184;d[o+3]=Math.round(a*255)}x.putImageData(im,0,0)}),false);
  tex('brass',cv(64,16,function(x,w,h){var g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#fbe8ad');g.addColorStop(.5,'#c9972f');g.addColorStop(1,'#7a4d0c');x.fillStyle=g;x.fillRect(0,0,w,h)}),true);
  tex('shade',cv(64,64,function(x,w,h){var g=x.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(0,0,0,.55)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,w,h)}),false);

  var zA=ANTE*BAY, L=zA-ENDZ;
  /* floor: polished parquet (drawn see-through over the mirrored room so it reflects) and the carpet */
  quad({tex:'floor',floor:1,refl:false,tint:[.74,.74,.74,.74],p:[[-HW,0,ENDZ],[HW,0,ENDZ],[HW,0,zA],[-HW,0,zA]],uv:[0,0,2*HW/2.6,L/2.6]});
  for(var b=-ANTE;b<NB;b++){var zb=-b*BAY,ze=zb-BAY,fl=((b%2)+2)%2;
    quad({tex:'runner',refl:false,p:[[-HW*.42,.01,ze],[HW*.42,.01,ze],[HW*.42,.01,zb],[-HW*.42,.01,zb]],uv:fl?[0,1,1,0]:[0,0,1,1]});
    /* walls: one photographed bay, mirrored every other bay so the pilasters meet */
    quad({tex:'bay',p:[[-HW,WH,zb],[-HW,WH,ze],[-HW,0,ze],[-HW,0,zb]],uv:fl?[1,0,0,1]:[0,0,1,1]});
    quad({tex:'bay',p:[[HW,WH,ze],[HW,WH,zb],[HW,0,zb],[HW,0,ze]],uv:fl?[0,0,1,1]:[1,0,0,1]});
    /* barrel vault with star coffers */
    for(var j=0;j<8;j++){var a0=Math.PI*(1-j/8),a1=Math.PI*(1-(j+1)/8),x0=HW*Math.cos(a0),y0=WH+RISE*Math.sin(a0),x1=HW*Math.cos(a1),y1=WH+RISE*Math.sin(a1);
      quad({tex:'vault',gain:.92,p:[[x0,y0,zb],[x1,y1,zb],[x1,y1,ze],[x0,y0,ze]],uv:fl?[j/8,1,(j+1)/8,0]:[j/8,0,(j+1)/8,1]})}
  }
  /* chandeliers: light the room, hang as glowing fittings, and pool on the floor */
  [zA*.45,-BAY,-BAY*3,-BAY*5,-BAY*7].forEach(function(z,i){lights.push([0,5.0,z]);if(z>0||i==4)return;
    quad({tex:'brass',lit:0,tint:[.6,.5,.35,1],p:[[-.013,WH+RISE,z],[.013,WH+RISE,z],[.013,6.3,z],[-.013,6.3,z]]});
    quad({tex:'chandelier',mode:'add',lit:0,p:function(){var sw=still?0:Math.sin(S.t*.6+i)*.025;return facing([sw,5.25,z],2.9,2.9,cam.yaw)}});
    quad({tex:'glow',mode:'add',lit:0,refl:false,tint:[.9,.8,.62,1],p:[[-HW,.02,z-3.4],[HW,.02,z-3.4],[HW,.02,z+3.4],[-HW,.02,z+3.4]]})});
  /* the doors and the anteroom wall they sit in */
  var hd=DW/2,dwq=function(xa,xb,ya,yb){return {tex:'doorwall',p:[[xa,yb,0],[xb,yb,0],[xb,ya,0],[xa,ya,0]],uv:[(xa+HW)/(2*HW),1-yb/WH,(xb+HW)/(2*HW),1-ya/WH]}};
  quad(dwq(-HW,-hd,0,WH));quad(dwq(hd,HW,0,WH));quad(dwq(-hd,hd,DH,WH));
  quad({tex:'doorwall',p:[[-HW,WH+RISE,0],[HW,WH+RISE,0],[HW,WH,0],[-HW,WH,0]],uv:[0,0,1,.07]});
  quad({tex:'brass',p:[[-hd-.09,DH+.1,.015],[hd+.09,DH+.1,.015],[hd+.09,DH,.015],[-hd-.09,DH,.015]]});
  quad({tex:'brass',p:[[-hd-.09,DH,.015],[-hd,DH,.015],[-hd,0,.015],[-hd-.09,0,.015]]});quad({tex:'brass',p:[[hd,DH,.015],[hd+.09,DH,.015],[hd+.09,0,.015],[hd,0,.015]]});
  quad({tex:'door_l',gain:1.05,p:function(){var a=doorOpen*1.92,c=Math.cos(a)*hd,s=Math.sin(a)*hd;return [[-hd,DH,0],[-hd+c,DH,-s],[-hd+c,0,-s],[-hd,0,0]]}});
  quad({tex:'door_r',gain:1.05,p:function(){var a=doorOpen*1.92,c=Math.cos(a)*hd,s=Math.sin(a)*hd;return [[hd-c,DH,-s],[hd,DH,0],[hd,0,0],[hd-c,0,-s]]}});
  /* her paintings, hung on the walls in gilt frames, each under its own picture light; a mat hangs opposite as a tapestry */
  ART.forEach(function(a,i){var side=i%2?1:-1,z=-(i+.5)*BAY,land=a.r>1.2,w=land?Math.min(2.05,HW*.5):(a.r>.9?1.4:1.16),h=w/a.r,fr=land?'frame_l':'frame_b',hole=land?[.1821,.2217,.1726,.2217]:[.1598,.1258,.1626,.1268];
    var fw=w/(1-hole[0]-hole[2]),fh=h/(1-hole[1]-hole[3]);if(fh>2.3){var sc=2.3/fh;w*=sc;h*=sc;fw*=sc;fh*=sc}var cy=3.02,X=side*(HW-.05),yaw=-side*Math.PI/2,c=[X,cy,z],dn=function(d){return [X-side*d,cy,z]};
    works.push({a:a,i:i,side:side,z:z,c:c,fw:fw,fh:fh,land:land,p:0,bell:0});
    quad({tex:'shade',mode:'a',lit:0,p:facing(dn(.012),fw*1.35,fh*1.3,yaw)});
    var pc=dn(.03);pc[1]+=(hole[3]-hole[1])*fh*.5;pc[2]+=-Math.sin(yaw)*(hole[0]-hole[2])*fw*.5;
    quad({tex:'p_'+a.k,gain:1.5,lit:.55,p:facing(pc,w*1.02,h*1.02,yaw)});
    quad({tex:fr,mode:'a',gain:1.25,lit:.7,p:facing(dn(.05),fw,fh,yaw)});
    quad({tex:'brass',lit:0,p:facing([X-side*.09,cy+fh*.5+.24,z],Math.min(.62,fw*.5),.055,yaw)});
    quad({tex:'beam',mode:'add',lit:0,tint:[.55,.5,.4,1],p:facing([X-side*.07,cy+.02,z],fw*1.5,fh+.44,yaw)});
    var mk=MATS[i%MATS.length],mx=-side*(HW-.05),myaw=side*Math.PI/2;
    quad({tex:'shade',mode:'a',lit:0,p:facing([mx+side*.012,3.05,z],1.9,4.5,myaw)});
    quad({tex:'m_'+mk,gain:1.15,p:facing([mx+side*.03,3.05,z],1.22,3.66,myaw)});
    quad({tex:'brass',lit:0,p:facing([mx+side*.05,4.93,z],1.5,.09,myaw)})});
  for(var k=6;k<7;k++){[-1,1].forEach(function(side,j){var z=-(k+.5)*BAY,mk=MATS[(k+j)%MATS.length],mx=side*(HW-.05),myaw=-side*Math.PI/2;
    quad({tex:'shade',mode:'a',lit:0,p:facing([mx-side*.012,3.05,z],1.9,4.5,myaw)});quad({tex:'m_'+mk,gain:1.15,p:facing([mx-side*.03,3.05,z],1.22,3.66,myaw)});quad({tex:'brass',lit:0,p:facing([mx-side*.05,4.93,z],1.5,.09,myaw)})})}
  /* the far end: the alcove with the orrery and the window onto the night */
  var ew=WH*.992,u0=clamp(.5-HW/ew,0,.5),AD=1.3,zl=ENDZ;
  if(HW*2<=ew)quad({tex:'end',gain:1.1,p:[[-HW,WH,ENDZ],[HW,WH,ENDZ],[HW,0,ENDZ],[-HW,0,ENDZ]],uv:[u0,0,1-u0,1]});
  else{zl=ENDZ+AD;var hx=ew/2,su=(HW-hx)/BAY;
    quad({tex:'end',gain:1.1,p:[[-hx,WH,ENDZ],[hx,WH,ENDZ],[hx,0,ENDZ],[-hx,0,ENDZ]]});
    quad({tex:'doorwall',gain:.9,p:[[-hx,WH,zl],[-hx,WH,ENDZ],[-hx,0,ENDZ],[-hx,0,zl]],uv:[.1,0,.22,1]});quad({tex:'doorwall',gain:.9,p:[[hx,WH,ENDZ],[hx,WH,zl],[hx,0,zl],[hx,0,ENDZ]],uv:[.22,0,.1,1]});
    quad({tex:'bay',p:[[-HW,WH,zl],[-hx,WH,zl],[-hx,0,zl],[-HW,0,zl]],uv:[.5-su,0,.5,1]});quad({tex:'bay',p:[[hx,WH,zl],[HW,WH,zl],[HW,0,zl],[hx,0,zl]],uv:[.5,0,.5+su,1]});
    quad({tex:'vault',gain:.8,p:[[-hx,WH,ENDZ],[hx,WH,ENDZ],[hx,WH,zl],[-hx,WH,zl]],uv:[0,0,1,.2]})}
  quad({tex:'vault',gain:.85,p:[[-HW,WH+RISE,zl],[HW,WH+RISE,zl],[HW,WH,zl],[-HW,WH,zl]],uv:[0,0,1,RISE/(2*HW)]});
  quad({tex:'glow',mode:'add',lit:0,tint:[.5,.6,1,1],p:function(){var f=still?1:.9+.1*Math.sin(S.t*.8);return facing([0,3.3,ENDZ+.3],4.2*f,5.2*f,0)}});
  lights.push([0,4.2,ENDZ+3.5]);
  /* gold motes in the lamplight */
  var r=rng(77);for(var m=0;m<34;m++)(function(x,y,z,ph,sz){quad({tex:'glow',mode:'add',lit:0,refl:false,tint:[1,.9,.6,1],fade:function(){return still?.4:.25+.6*Math.abs(Math.sin(S.t*.8+ph))},p:function(){var t=still?0:S.t;return facing([x+Math.sin(t*.2+ph)*.3,y+Math.sin(t*.27+ph*2)*.25,z],sz,sz,cam.yaw)}})})((r()*2-1)*HW*.8,1.2+r()*4.6,-1-r()*(-ENDZ-4),r()*6.28,.05+r()*.06);
  /* where the walker stops: each painting, then the far end */
  works.forEach(function(w){w.p=(Z0-w.z)/(Z0-Z1)});
}
function initGL(){
  aniso=gl.getExtension('EXT_texture_filter_anisotropic');
  function sh(type,src){var s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s}
  prog=gl.createProgram();
  gl.attachShader(prog,sh(gl.VERTEX_SHADER,'attribute vec3 p;attribute vec2 uv;uniform mat4 m;uniform float flip;varying vec2 v;varying float d;varying vec3 wp;void main(){wp=p;gl_Position=m*vec4(p.x,p.y*flip,p.z,1.);v=uv;d=gl_Position.w;}'));
  gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,'precision highp float;uniform sampler2D t;uniform vec4 tint;uniform vec3 fogc;uniform float add,lit,gain;uniform vec3 lp[6];varying vec2 v;varying float d;varying vec3 wp;'+
    'void main(){vec4 c=texture2D(t,v)*tint;float f=clamp((d-16.)/82.,0.,1.);f=f*f*(3.-2.*f);'+
    'float l=0.;for(int i=0;i<6;i++){vec3 q=wp-lp[i];l+=1./(1.+.055*dot(q,q));}'+
    'vec3 light=mix(vec3(1.),vec3(.2,.17,.2)+vec3(1.12,.94,.72)*min(l,1.25),lit)*gain;'+
    'if(add>.5){gl_FragColor=vec4(c.rgb*(1.-f),0.);}else{gl_FragColor=vec4(mix(c.rgb*light,fogc*c.a,f),c.a);}}'));
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
  ['m','flip','tint','fogc','add','lit','gain','lp'].forEach(function(n){U[n]=gl.getUniformLocation(prog,n)});
  buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);var ap=gl.getAttribLocation(prog,'p'),au=gl.getAttribLocation(prog,'uv');gl.enableVertexAttribArray(ap);gl.enableVertexAttribArray(au);
  gl.vertexAttribPointer(ap,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(au,2,gl.FLOAT,false,20,12);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
}
function render(){
  var dpr=Math.min(window.devicePixelRatio||1,2),w=Math.round(S.vw*dpr),h=Math.round(S.vh*dpr);if(glc.width!=w||glc.height!=h){glc.width=w;glc.height=h}
  gl.viewport(0,0,w,h);gl.clearColor(.03,.008,.016,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  var M=mul(persp(VFOV*Math.PI/180,S.vw/S.vh,.1,180),view(cam));for(var i=0;i<16;i++)VP[i]=M[i];
  gl.uniformMatrix4fv(U.m,false,VP);gl.uniform3f(U.fogc,.085,.028,.034);
  var lp=[];for(i=0;i<6;i++){var q=lights[i]||[0,-99,999];lp.push(q[0],q[1],q[2])}gl.uniform3fv(U.lp,new Float32Array(lp));
  var out=[],rg=[];draw.forEach(function(o){var s=out.length/5;o.pts(out);rg.push([o,s,out.length/5-s])});
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(out),gl.DYNAMIC_DRAW);
  function dist(o){var c=o.c||[0,0,0],dx=c[0]-cam.x,dy=c[1]-cam.y,dz=c[2]-cam.z;return dx*dx+dy*dy+dz*dz}
  function pass(mode,flip,dim,filter){var list=rg.filter(function(r){return r[0].mode==mode&&filter(r[0])});if(mode!='o')list.sort(function(a,b){return dist(b[0])-dist(a[0])});
    list.forEach(function(r){var o=r[0],k=(o.fade?o.fade():1)*dim,t=o.tint;gl.bindTexture(gl.TEXTURE_2D,TEX[o.tex]);gl.uniform4f(U.tint,t[0]*k,t[1]*k,t[2]*k,t[3]*(mode=='add'?1:(o.fade?o.fade():1)));
      gl.uniform1f(U.add,mode=='add'?1:0);gl.uniform1f(U.lit,o.lit);gl.uniform1f(U.gain,o.gain);gl.drawArrays(gl.TRIANGLES,r[1],r[2])})}
  var isR=function(o){return o.refl&&!o.floor},notF=function(o){return !o.floor},isF=function(o){return !!o.floor};
  /* 1. the room upside down, for the polished floor to show */
  gl.uniform1f(U.flip,-1);gl.depthMask(true);pass('o',-1,.62,isR);gl.depthMask(false);pass('a',-1,.62,isR);pass('add',-1,.5,isR);
  /* 2. the floor over it, 3. the room itself */
  gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform1f(U.flip,1);pass('o',1,1,isF);pass('o',1,1,notF);gl.depthMask(false);pass('a',1,1,notF);pass('add',1,1,notF);gl.depthMask(true);
}

/* ---------------- words that ride on the scene ---------------- */
var plates=$('#plates'),pl=[];
function makePlates(){plates.innerHTML='';pl=works.map(function(e){var h=D.createElement('div');h.className='hit';var d=D.createElement('div');d.className='plate';d.innerHTML='<b>'+e.a.n+'</b><span>'+e.a.m+' · $35</span>';plates.appendChild(h);plates.appendChild(d);
  [h,d].forEach(function(el){el.addEventListener('click',function(ev){ev.stopPropagation();openLook(e)})});return {e:e,d:d,h:h}})}
var look=$('#look'),lookOn=null;
function openLook(e){lookOn=e;$('#lookimg').src='img/'+e.a.k+'.jpg';$('#lookimg').alt=e.a.n;$('#lookt').textContent=e.a.n;$('#lookp').textContent=e.a.m+' · $35 · the only one';$('#lookfr').className='fr'+(e.land?' l':'');look.classList.add('on')}
function closeLook(){look.classList.remove('on');lookOn=null}
$('#lookx').addEventListener('click',closeLook);look.addEventListener('click',function(ev){if(ev.target===look)closeLook()});

var intro=$('#intro'),hint=$('#hint'),room=$('#room'),obs=$('#obs'),cur={z:Z0,yaw:0,pitch:0,door:0,x:0};
function bell(d){return 1-smooth((Math.abs(d)-.017)/.04)}
function frameAt(live){
  var top=walk.offsetTop,p=clamp((S.y-top)/TRAVEL,0,1),t=S.t;
  var tz=lerp(Z0,Z1,p),tdoor=Math.max(smooth(p/.075),(p<.01?1:0)*(still?.05:.045+.012*Math.sin(t*1.3))),tyaw=0,tx=0;
  var bs=0;works.forEach(function(w){w.bell=bell(p-w.p);bs+=w.bell;tyaw+=-w.side*LOOK*w.bell;tx+=-w.side*STAND*w.bell});
  tyaw+=S.tx*.14;var tpitch=.03+.2*Math.sin(clamp((p-.05)/.11,0,1)*Math.PI)+S.ty*-.09+TILT*bs+.05*smooth((p-.9)/.06);
  var k=live?.13:1;cur.z=lerp(cur.z,tz,k);cur.yaw=lerp(cur.yaw,tyaw,live?.09:1);cur.pitch=lerp(cur.pitch,tpitch,live?.08:1);cur.door=lerp(cur.door,tdoor,live?.12:1);cur.x=lerp(cur.x,tx,live?.09:1);
  cam.z=cur.z;cam.yaw=cur.yaw;cam.pitch=cur.pitch;cam.x=cur.x+(still?0:Math.sin(cur.z*.95)*.025);cam.y=2.7+(still?0:Math.sin(cur.z*1.9)*.03);doorOpen=cur.door;
  if(ok)render();
  intro.style.opacity=(1-smooth(p/.045)).toFixed(3);intro.style.transform='translateY('+(-p*900)+'px) scale('+(1+p*4)+')';
  hint.style.opacity=(1-smooth(p/.02)).toFixed(3);hint.style.visibility=p>.03?'hidden':'visible';$('#bk').style.display=p>.02?'':'none';$('#fw').style.display=p>.02?'':'none';
  var ro=smooth((p-.08)/.03)*(1-smooth((p-.135)/.03));room.style.opacity=ro.toFixed(3);room.style.transform='translateY('+((1-ro)*20)+'px)';
  var oo=smooth((p-.93)/.05);obs.style.opacity=oo.toFixed(3);obs.style.transform='translateY('+((1-oo)*20)+'px)';
  pl.forEach(function(o){var e=o.e,op=ok?smooth((e.bell-.45)/.4):0;if(op<.02){o.d.style.opacity=0;o.d.style.pointerEvents='none';o.h.style.display='none';return}
    var b=proj([e.c[0],e.c[1]-e.fh*.5-.2,e.c[2]]),tl=proj([e.c[0],e.c[1]+e.fh*.5,e.c[2]+e.side*e.fw*.5]),br=proj([e.c[0],e.c[1]-e.fh*.5,e.c[2]-e.side*e.fw*.5]),wd=o.d.offsetWidth,sc=clamp(S.vw/470,.8,1.25);
    var x=clamp(b.x,wd*sc/2+6,S.vw-wd*sc/2-6),py=Math.min(b.y,S.vh-100-o.d.offsetHeight*sc);
    o.d.style.opacity=op.toFixed(3);o.d.style.pointerEvents=op>.5?'auto':'none';o.d.style.transform='translate('+(x-wd/2).toFixed(1)+'px,'+py.toFixed(1)+'px) scale('+sc.toFixed(3)+')';
    o.h.style.display=op>.5?'block':'none';o.h.style.transform='translate('+Math.min(tl.x,br.x).toFixed(1)+'px,'+Math.min(tl.y,br.y).toFixed(1)+'px)';o.h.style.width=Math.abs(br.x-tl.x).toFixed(1)+'px';o.h.style.height=Math.abs(br.y-tl.y).toFixed(1)+'px'});
  /* the rooms after the walk */
  var mats=$$('.mat'),mb=$('#mats').getBoundingClientRect(),pu=clamp((S.vh*.9-mb.top)/(S.vh*.6),0,1);
  mats.forEach(function(m,i){var u=still?1:ease(clamp(pu*1.5-i*.16,0,1)),cl=m.querySelector('.cloth'),ro2=m.querySelector('.roll'),H=cl.offsetHeight,rh=6+12*(1-u);
    cl.style.clipPath='inset(0 0 '+((1-u)*100).toFixed(2)+'% 0)';ro2.style.height=rh+'px';ro2.style.transform='translateY('+(u*H-rh*.5)+'px)';ro2.style.opacity=u>.985?0:1;
    m.style.transform='rotateY('+((i-1.5)*-9*(1-.7*u)+S.tx*6).toFixed(2)+'deg) rotateX('+(still?0:Math.sin(t*1.1+i*1.3)*2.2*u).toFixed(2)+'deg)'});
  var cut=$('#cut'),cb=cut.getBoundingClientRect(),cp=clamp((cb.top+cb.height/2-S.vh/2)/S.vh,-1,1);cut.style.transform='rotateX('+(cp*26).toFixed(2)+'deg) rotateZ('+(-2.4+cp*5).toFixed(2)+'deg) translateY('+(cp*-20).toFixed(1)+'px)';
  var sv=$('#sv'),sb=sv.getBoundingClientRect(),sp=clamp((sb.top+sb.height/2-S.vh*.55)/S.vh,-1,1);sv.style.transform='rotateX('+(sp*58).toFixed(2)+'deg) rotateZ('+(sp*-10).toFixed(2)+'deg) scale('+(1-Math.abs(sp)*.18).toFixed(3)+')';
  $('#glint').style.backgroundPosition=(50+sp*160+(still?0:Math.sin(t*.8)*20)).toFixed(1)+'% 0';
  if(lookOn)$('#lookfr').style.transform='rotateY('+(S.tx*26+(still?0:Math.sin(t*.7)*5)).toFixed(2)+'deg) rotateX('+(S.ty*-18+(still?0:Math.cos(t*.5)*3)).toFixed(2)+'deg)';
}
/* ---------------- walking by click, tap or key ---------------- */
var walking=null;
function stops(){var top=walk.offsetTop,a=[0];works.forEach(function(w){a.push(w.p)});a.push(1);return a.map(function(q){return top+q*TRAVEL}).concat([$('#state').offsetTop])}
function goTo(y){var y0=window.scrollY,d=y-y0;if(Math.abs(d)<4)return;var dur=clamp(Math.abs(d)/.9,1000,2800),st=performance.now();walking=st;
  (function step(now){if(walking!==st)return;var k=clamp((now-st)/dur,0,1),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;window.scrollTo(0,y0+d*e);if(k<1)requestAnimationFrame(step);else walking=null})(st)}
function walkOn(dir){var a=stops(),y=window.scrollY,i;if(dir>0){for(i=0;i<a.length;i++)if(a[i]>y+24){goTo(a[i]);return}}else{for(i=a.length-1;i>=0;i--)if(a[i]<y-24){goTo(a[i]);return}}}
['wheel','touchstart'].forEach(function(n){window.addEventListener(n,function(){walking=null},{passive:true})});
$('#fw').addEventListener('click',function(e){e.stopPropagation();walkOn(1)});$('#bk').addEventListener('click',function(e){e.stopPropagation();walkOn(-1)});
$('#enter').addEventListener('click',function(e){e.stopPropagation();walkOn(1)});
stage.addEventListener('click',function(e){if(e.target.closest('.plate,.hit,#ctl,.bar'))return;walkOn(1)});
window.addEventListener('keydown',function(e){if(look.classList.contains('on')){if(e.key=='Escape')closeLook();return}
  if(e.key=='ArrowDown'||e.key=='ArrowRight'||e.key==' '||e.key=='Enter'||e.key=='PageDown'){e.preventDefault();walkOn(1)}else if(e.key=='ArrowUp'||e.key=='ArrowLeft'||e.key=='PageUp'){e.preventDefault();walkOn(-1)}});

var builtFor=0;
function setup(){S.vw=stage.clientWidth;S.vh=stage.clientHeight;layout();if(ok&&builtFor!=HW){builtFor=HW;build();makePlates()}if(!ok)glc.style.display='none'}
function loop(now){if(window.__T==null){S.t=(now-t0)/1000;S.y=window.scrollY;frameAt(true);requestAnimationFrame(loop)}}
window.__render=function(T,Y){S.t=T;S.y=Y;frameAt(false);frameAt(false)};
window.addEventListener('resize',function(){var w=stage.clientWidth,h=stage.clientHeight;if(Math.abs(w-S.vw)>2||Math.abs(h-S.vh)>2)setup()});
window.addEventListener('pointermove',function(e){S.tx=(e.clientX/S.vw-.5)*.9;S.ty=(e.clientY/S.vh-.5)*.9});
window.addEventListener('deviceorientation',function(e){if(e.gamma==null)return;S.tx=clamp(e.gamma/40,-1,1)*.6;S.ty=clamp((e.beta-50)/40,-1,1)*.5});
window.addEventListener('load',function(){if(ok){try{initGL();stage.classList.add('live')}catch(err){ok=false;console.error(err)}}setup();
  var wait=function(){if(pending>0&&performance.now()-t0<12000){setTimeout(wait,80);return}window.__ready=true;requestAnimationFrame(loop)};(D.fonts&&D.fonts.ready?D.fonts.ready:Promise.resolve()).then(wait)});
})();
