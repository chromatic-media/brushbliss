/* Gold stardust that follows the pointer (Tim 2026-12-01: "the little stars that come out of where the mouse pointer is ... implement that on the new site").
   Same look as the night-sky preview (site/index.html puff/drawDust); runs only while there is dust to draw. */
(function(){var D=document,still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;if(still)return;
var c=D.createElement('canvas');c.id='dust';c.setAttribute('aria-hidden','true');c.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:55;pointer-events:none';
var x=c.getContext('2d'),parts=[],dpr=1,on=false,last=0;
function size(){dpr=Math.min(2,window.devicePixelRatio||1);c.width=innerWidth*dpr;c.height=innerHeight*dpr}
function puff(px,py,n,sp){for(var i=0;i<n;i++){var a=Math.random()*6.283,v=(sp||40)*(.3+Math.random());parts.push({x:px,y:py,vx:Math.cos(a)*v,vy:Math.sin(a)*v-22,l:0,m:.55+Math.random()*.8,s:.8+Math.random()*1.9,c:Math.random()>.3?'#f3dc9f':'#fff7e0'})}
  if(parts.length>280)parts.splice(0,parts.length-280);if(!on){on=true;last=0;requestAnimationFrame(draw)}}
function draw(now){var dt=Math.min(.05,(now-(last||now))/1000);last=now;x.clearRect(0,0,c.width,c.height);
  for(var i=parts.length-1;i>=0;i--){var q=parts[i];q.l+=dt;if(q.l>q.m){parts.splice(i,1);continue}q.vy+=70*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;
    var k=1-q.l/q.m,X=q.x*dpr,Y=q.y*dpr,r=q.s*dpr*k*2;x.globalAlpha=k*(.65+.35*Math.sin(q.l*28));x.fillStyle=q.c;x.beginPath();x.moveTo(X,Y-r);x.quadraticCurveTo(X,Y,X+r,Y);x.quadraticCurveTo(X,Y,X,Y+r);x.quadraticCurveTo(X,Y,X-r,Y);x.quadraticCurveTo(X,Y,X,Y-r);x.fill()}
  x.globalAlpha=1;if(parts.length)requestAnimationFrame(draw);else{on=false;x.clearRect(0,0,c.width,c.height)}}
function start(){D.body.appendChild(c);size();window.addEventListener('resize',size);
  window.addEventListener('pointermove',function(e){if(e.pointerType!=='touch')puff(e.clientX,e.clientY,1,26)});
  window.addEventListener('pointerdown',function(e){puff(e.clientX,e.clientY,8,70)});
  window.addEventListener('touchmove',function(e){for(var i=0;i<e.touches.length;i++)puff(e.touches[i].clientX,e.touches[i].clientY,2,30)},{passive:true})}
if(D.body)start();else D.addEventListener('DOMContentLoaded',start)})();
