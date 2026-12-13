// Ink contours, distant pines, a skiff and two shores. All strokes drawn locally.
const inkCache=new Map();
export function landscape(canvas){
 if(!canvas)return;
 const night=document.documentElement.dataset.t==='dark';canvas.width=1800;canvas.height=920;
 const c=canvas.getContext('2d');if(!c)return;
 if(inkCache.has(night)){c.drawImage(inkCache.get(night),0,0);return}
 const off=document.createElement('canvas');off.width=1800;off.height=920;
 const g=off.getContext('2d');g.scale(2,2);g.lineCap='round';g.lineJoin='round';
 let seed=40733;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),ran=(a,b)=>a+(b-a)*rnd();
 const rgb=(v,a=1)=>'rgba('+v+','+a+')';
 const dark=night?'154,194,176':'22,62,53',ink=night?'198,219,202':'18,49,42',fog=night?'110,158,146':'91,124,118',red=night?'236,178,123':'196,79,49';
 function path(pts,col,w=1,fill=false){g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(fill){g.fillStyle=col;g.fill()}else{g.strokeStyle=col;g.lineWidth=w;g.stroke()}}
 function oval(x,y,rx,ry,col,angle=0){g.beginPath();g.ellipse(x,y,rx,ry,angle,0,Math.PI*2);g.fillStyle=col;g.fill()}
 function twig(x,y,x2,y2,w,alpha){path([[x,y],[(x+x2)/2+ran(-w,w),(y+y2)/2+ran(-w,w)],[x2,y2]],rgb(ink,alpha),w)}
 function rim(a,b,p,list){if(b[0]-a[0]<2.4){list.push(a);return}
 const m=[(a[0]+b[0])/2,(a[1]+b[1])/2+ran(-p,p)];rim(a,m,p*.61,list);rim(m,b,p*.61,list)}
 function ridge(pts,end,col,alpha,trees=0,solid=0){
 let xs=[];for(let i=1;i<pts.length;i++)rim(pts[i-1],pts[i],Math.pow(pts[i][0]-pts[i-1][0],.7)*.66,xs);xs.push(pts.at(-1))
 let y=Math.min(...pts.map(p=>p[1])),grad=g.createLinearGradient(0,y,0,end);
 grad.addColorStop(0,rgb(col,alpha));grad.addColorStop(.6,rgb(col,alpha*.62));grad.addColorStop(1,rgb(col,solid));
 g.save();path([...xs,[xs.at(-1)[0],end],[xs[0][0],end]],grad,1,true);g.clip();
 for(let j=0;j<xs.length;j++){
 let [u,v]=xs[j],w=ran(2,18),h=ran(2,end-v+3);
 const wobble=ran(-3,3),a=alpha*ran(.025,.17);
 for(let q=0;q<3;q++){
 const xx=u+ran(-w,w);path([[xx,v],[xx-w*.4+wobble,v+h*.13],[xx-1.8*w,v+h*.62],[xx-2*w+ran(-6,5),v+h]],rgb(col,a),ran(.4,3.5))}
 if(j%4===0)oval(u,v+ran(4,25),ran(4,17),ran(10,35),rgb(col,alpha*.07),.4);
 }
 g.restore();
 for(let [x,y] of xs){if(trees&&rnd()<.73){let a=ran(.45,1)*alpha,h=ran(.06,1.2)*trees;twig(x,y+2,x-1,y-h,.6,a);for(let j=0;j<h*1.5;j++){let k=rnd();oval(x+ran(-1.6,1.6)*k*h*.18,y-h+h*k,ran(.25,1.7),ran(.4,1.6),rgb(col,a*.72))}}}
 }
 // Sun disk and interrupted light
 oval(613,130,39,39,rgb(red,night?.93:.84))
 for(let i=0;i<380;i++){const x=ran(-39,39),y=ran(-39,39);if(x*x+y*y<1369)oval(613+x,130+y,ran(.4,2),.4,'#f7d39a40')}
 ridge([[5,309],[100,262],[140,276],[217,212],[235,216],[280,176],[335,229],[391,190],[473,233],[529,196],[548,169],[607,205],[670,172],[693,188],[744,130],[771,126],[823,68],[889,99],[920,77]],292,fog,.18);
 ridge([[30,321],[192,247],[245,233],[333,258],[390,227],[429,247],[496,268],[568,221],[603,217],[642,187],[680,204],[730,154],[792,173],[858,127],[941,181]],320,fog,.28,3);
 ridge([[15,314],[115,265],[177,276],[215,239],[271,219],[305,244],[330,267],[377,282],[390,272],[444,286],[504,288],[565,280]],334,dark,.27,5);
 ridge([[439,299],[549,258],[618,277],[660,238],[684,241],[725,199],[764,191],[791,212],[826,167],[857,150],[915,119]],335,dark,.39,5);
 for(let i=0;i<150;i++){let y=ran(298,434),x=ran(62,890);oval(x,y,ran(1,43),ran(.14,.73),rgb(fog,ran(.035,.17)))}
 for(let i=0;i<100;i++)oval(614+ran(-19,19),ran(302,357),ran(.6,12),.4,rgb(red,ran(.03,.15)))
 function boat(x,y,k){
  g.save();g.translate(x,y);g.scale(k,k);path([[-40,-4],[-26,-1],[16,-2],[40,-8],[29,1],[3,4],[-30,3]],rgb(ink,.92),1,true);path([[-19,-2],[-15,-11],[-10,-14],[1,-14],[7,-12],[11,-1]],rgb(ink,.8),1,true);
  for(let n=-14;n<10;n+=3)twig(n,-2,n-1,-12,.37,.8)
  oval(22,-17,2,2,rgb(ink,.9));path([[14,-17],[23,-21],[28,-17]],rgb(ink,.88),1,true);path([[21,-15],[24,-14],[25,-5],[17,-4]],rgb(red,.97),1,true);twig(20,-11,-2,-27,.6,.95);twig(20,-11,46,6,.65,.9);
  for(let i=0;i<40;i++)oval(ran(-28,31),ran(5,12),ran(.4,9),.32,rgb(dark,ran(.1,.48)));g.restore()
 }
 boat(465,355,.92);
 ridge([[545,337],[580,322],[607,323],[652,300],[674,306],[726,290],[797,231],[831,236],[882,178],[920,171]],340,dark,.55,12,.06);
 function pine(x,y,h,slope){
  let a=ran(-.15,.15),base=[[x,y],[x+h*a,y-.39*h],[x+h*slope*.55,y-.68*h],[x+h*slope,y-h]];
  for(let j=0;j<3;j++)twig(...base[j],...base[j+1],Math.max(.35,h*(.035-.009*j)),.84)
  for(let i=0;i<13;i++){
   let k=ran(.02,.76),l=Math.pow(k,.38)*h*ran(.08,.42),sign=i%2?-1:1,xx=x+h*slope*(1-k),yy=y-h+h*k;
   let u=xx+sign*l,v=yy-ran(.02,.17)*h;
   twig(xx,yy,u,v,Math.max(.4,h*.012),.82);
   for(let j=0;j<23;j++){let d=ran(-1,1),rx=h*ran(.01,.052);oval(u+l*.5*d,v-(1-d*d)*h*.037+ran(-.03,.03)*h,rx,rx*.55,rgb(ink,ran(.19,.72)),ran(-.25,.25))}
  }
  for(let j=0;j<13;j++)oval(base[3][0]+ran(-.12,.12)*h,base[3][1]+ran(-.04,.04)*h,h*.04,h*.018,rgb(dark,ran(.45,.8)))
 }
 // Low pavilion and tiled roof
 function hall(x,y,k){g.save();g.translate(x,y);g.scale(k,k)
 for(let v of [-24,-9,9,23])twig(v,0,v,-22,1.6,.89)
 path([[-39,-26],[-29,-23],[-17,-27],[0,-37],[19,-27],[32,-23],[40,-26],[32,-20],[-30,-19],[-39,-26]],rgb(ink,.94),1,true)
 twig(0,-35,0,-41,1.8,.96);path([[-32,-18],[26,-18]],rgb(dark,.8),1.5);for(let i=0;i<5;i++)twig(-30,1+i*2,30,1+i*2,1.4,.73);path([[-25,-10],[26,-10]],rgb(dark,.7),1.5)
 for(let i of [-17,17]){twig(i,-19,i,-15,.7,.92);oval(i,-13,2,3,rgb(red,.94))}g.restore()}
 hall(734,317,.92);for(let i=0;i<15;i++)pine(ran(778,951),ran(302,351),ran(22,92),ran(-.22,.09));
 ridge([[583,375],[619,367],[676,335],[707,322],[748,317],[797,306],[858,288],[918,274]],379,dark,.74,7,.09);
 pine(680,336,47,-.3);pine(661,347,33,-.15);
 ridge([[570,444],[609,418],[616,395],[683,369],[753,373],[780,354],[822,347],[846,315],[914,280]],440,ink,.71,8,.04);
 pine(852,340,149,-.21);pine(890,326,125,-.07);pine(812,363,77,-.36);
 for(let i=0;i<7;i++){const x=[391,429,447,461,498,536,555][i],y=[123,129,110,133,99,114,92][i],k=ran(.38,.93);g.save();g.translate(x,y);g.scale(k,k);g.rotate(ran(-.45,.4));g.beginPath();g.moveTo(-12,-6);g.quadraticCurveTo(-3,-6,0,0);g.quadraticCurveTo(5,-6,12,-4);g.quadraticCurveTo(7,-7,0,-3);g.quadraticCurveTo(-6,-9,-12,-6);g.fillStyle=rgb(ink,.87);g.fill();g.restore()}
 g.globalCompositeOperation='destination-in';let m=g.createLinearGradient(0,0,873,0);m.addColorStop(0,'transparent');m.addColorStop(.34,'#0006');m.addColorStop(.58,'#000');g.fillStyle=m;g.fillRect(0,0,900,460);m=g.createLinearGradient(0,0,0,461);m.addColorStop(.75,'#000');m.addColorStop(.94,'#0003');m.addColorStop(1,'transparent');g.fillStyle=m;g.fillRect(0,0,900,460)
 g.globalCompositeOperation='source-atop';
 for(let i=0;i<30000;i++){g.fillStyle=rnd()<.5?'#faf5df33':'#173a3024';g.fillRect(rnd()*900,rnd()*459,rnd()*1.1,rnd()*1.1)}
 c.drawImage(off,0,0);inkCache.set(night,off)
}
export function sprig(kind){
 let paths='',seed=853;function r(){seed=seed*16807%2147483647;return seed/2147483647}
 const line=(d,w=1,col='currentColor')=>paths+=`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`
 if(kind==='plum'){
 line('M190 154Q147 118 128 86L96 72L76 43L48 31M129 87Q127 56 146 20M96 71L48 73L20 58M138 102Q90 93 58 113',2.3)
 line('M180 147L138 87L100 69L80 42L52 31M134 83L114 29M50 72L32 38M97 100L71 87M126 63L158 43M109 71L90 20M123 94L83 126')
 for(let [x,y,k] of [[46,31,8],[34,42,4],[85,54,13],[93,25,5],[113,39,9],[139,36,6],[149,19,4],[156,44,9],[121,70,5],[47,72,9],[19,57,6],[61,64,5],[77,98,6],[96,102,12],[69,114,4],[123,93,8],[145,102,5],[160,91,3],[38,112,2],[76,127,3]]){
  const t=360*r();for(let i=0;i<5;i++)paths+=`<ellipse cx="${x}" cy="${y-k*.56}" rx="${k*.53}" ry="${k*.61}" fill="currentColor" opacity="${.45+r()*.38}" transform="rotate(${t+i*72} ${x} ${y})"/>`
  paths+=`<circle cx="${x}" cy="${y}" r="${k*.19}" fill="var(--bg)"/>`
 }
 }else{
 line('M155 164Q121 74 90 3M122 83Q85 45 36 58M142 129Q94 84 70 92M107 43Q139 17 175 27',2.4)
 line('M144 127Q151 82 178 69M88 53L57 23M124 77L146 60M90 92L57 74M64 53L31 44M92 13L69 25')
 for(let [x,y] of [[71,47],[42,54],[82,94],[137,60],[165,27],[136,25],[156,84],[58,24],[70,23],[56,74]]){
 let s=x>110?1:-1;
 for(let i=0;i<4;i++){
 let a=r()*2-.75,dx=s*Math.cos(a)*(.42+r()*.6)*46,dy=Math.sin(a)*46;paths+=`<path d="M${x} ${y}q${dx*.52+dy*.29} ${dy*.48-dx*.29} ${dx} ${dy}q${-dx*.55-dy*.04} ${-dy*.49+dx*.04} ${-dx} ${-dy}" fill="currentColor" opacity="${.38+.6*r()}"/>`
 }}
 }
 return `<svg class="sprig" viewBox="0 0 196 150" aria-hidden="true">${paths}</svg>`
}
