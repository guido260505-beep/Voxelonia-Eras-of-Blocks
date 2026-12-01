const fs=require('fs');
const k=1080/(2*Math.tan(12*Math.PI/180)), sp=Math.sin(32*Math.PI/180), cp=Math.cos(32*Math.PI/180);
function project(x,y,z){const depth=87-sp*(y-.9)-cp*(z-100);return [959.5+k*(x-100)/depth,539.5-k*(cp*(y-.9)-sp*(z-100))/depth]}
for(const x of [100,100.625,101.25]){let a=[];for(const dx of [-.3,.3])for(const y of [.9,2.7])for(const z of [99.7,100.3])a.push(project(x+dx,y,z));console.log(x,Math.min(...a.map(p=>p[0])),Math.max(...a.map(p=>p[0])),project(x,1.8,100))}
const px=[978,515]; const rx=(px[0]-959.5)/k, uy=(539.5-px[1])/k;
// Ray = f + rx*r + uy*up; intersect y=1.8.
const cam=[100,.9+87*sp,100+87*cp], d=[rx,-sp+uy*cp,-cp-uy*sp];const s=(1.8-cam[1])/d[1];const hit=cam.map((v,i)=>v+s*d[i]);console.log({px,hit,ppm:k/87,hold:100*1.12**5,tap:100*1.12**.5});
if(!(hit[0]>100.325&&hit[0]<100.925&&hit[2]>99.7&&hit[2]<100.3))throw Error('fixture miss');
