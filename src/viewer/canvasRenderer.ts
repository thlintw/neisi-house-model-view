import type { Camera } from './camera';
import { BACK, KITCHEN_X } from './interior';
import { isGlowing } from './lamps';
import { clamp, type Vec3 } from './math';
import { OUTDOOR_LAMPS } from './outdoor';
import type { Model } from './refine';
import { isPartVisible, type Layers } from './views';

/** Software rasteriser with cached sun shadows, used until WebGL is ready or if it fails. */
export function createCanvasRenderer(C: HTMLCanvasElement, { points, faces, parts }: Model, camera: Camera) {
const context=C.getContext('2d');
if(!context)throw Error('Canvas 2D 不可用');
const ctx=context;
const projected=new Float32Array(points.length+9);
let frame:ImageData,Z:Float32Array,pixels:Uint32Array,W:number,H:number;
let glazing=false,under:Uint32Array;function triangle(a:number,b:number,c:number,col:number){
let x=projected[a],y=projected[a+1],z=projected[a+2],u=projected[b],v=projected[b+1],w=projected[b+2],m=projected[c],n=projected[c+1],q=projected[c+2];
if(z<=0||w<=0||q<=0){
if(z<=0&&w<=0&&q<=0)return;
let poly:number[]=[],last=c,tmp=points.length;
for(let cur of [a,b,c]){
let h=projected[cur+2],j=projected[last+2];
if((h>0)!=(j>0)){
let f=h>0?1/h:h,g=j>0?1/j:j,r=(.025-g)/(f-g);
for(let k=0;k<2;k++){let mid=(k?H:W)/2;
let B=(projected[last+k]-mid)*(j>0?g:1),A=(projected[cur+k]-mid)*(h>0?f:1);
projected[tmp+k]=mid+(B+(A-B)*r)/.025}
projected[tmp+2]=40;poly.push(tmp);tmp+=3}
if(h>0)poly.push(cur);last=cur}
for(let k=2;k<poly.length;k++)triangle(poly[0],poly[k-1],poly[k],col);
return;
}
let x0=Math.max(0,Math.ceil(Math.min(x,u,m))),x1=Math.min(W-1,Math.floor(Math.max(x,u,m))),y0=Math.max(0,Math.ceil(Math.min(y,v,n))),y1=Math.min(H-1,Math.floor(Math.max(y,v,n)));
if(x0>x1||y0>y1)return;
u-=x;v-=y;m-=x;n-=y;
let det=u*n-v*m;if(Math.abs(det)<.00001)return;
let du=n/det,dv=-v/det,eu=-m/det,ev=u/det;
for(let j=y0;j<=y1;j++){
let A=(x0-x)*du+(j-y)*eu,B=(x0-x)*dv+(j-y)*ev;
for(let i=x0,l=j*W+x0;i<=x1;i++,l++,A+=du,B+=dv){
if(A<-.00001||B<-.00001||A+B>1.00001)continue;
let t=z+(w-z)*A+(q-z)*B;
if(t>Z[l]){Z[l]=t;
if(glazing){
const bg=under[l]||0xfff3eee5,alpha=col===0xffe8ede8?.78:.94;
let out=0xff000000;
for(let k=0;k<24;k+=8)out|=Math.round(((bg>>>k)&255)*(1-alpha)+((col>>>k)&255)*alpha)<<k;
pixels[l]=out
}else pixels[l]=col}
}}
}

// Orthographic sunlight, cached until visibility changes.
let sun:Float32Array,signature:string;
/** Drawn when it is closed, and left out while it is rolled up. */
let shut=false;
const visible=(show:Layers,part:string)=>isPartVisible(show,part)&&(part!=='shutter'||shut);
function shadowMap(show:Layers,fast:boolean){
const key=JSON.stringify(show)+shut;
if(signature===key)return;
const save=[W,H,Z,pixels] as const;
W=H=1536;Z=new Float32Array(W*H);pixels=new Uint32Array(W*H);
for(let i=0;i<points.length;i+=3){
 const z=points[i+2];
 projected[i]=768+48*(points[i]+.54*z);
 projected[i+1]=540+48*(points[i+1]+.72*z);
 projected[i+2]=50+z;
}
for(let k in parts)if(visible(show,k)&&k!=='glass'&&k!=='panes'&&k!=='panesRoof'&&k!=='patterned'&&k!=='crystal'){
 let [a,b]=parts[k];for(let i=a;i<b;i+=4)triangle(faces[i],faces[i+1],faces[i+2],0)
}
sun=Z;signature=key;[W,H,Z,pixels]=save;
}
const taps=Array.from({length:24},(_,i)=>{
let r=Math.sqrt((i+.5)/24);return [Math.cos(i*2.4)*r,Math.sin(i*2.4)*r]
});
function daylight(R:Vec3,U:Vec3,F:Vec3,eye:Vec3,s:number,ortho:boolean,fast:boolean,night:boolean){
const rgb=frame.data;
for(let y=0,l=0;y<H;y++)for(let x=0;x<W;x++,l++){
 if(!Z[l])continue;
 const d=ortho?200-Z[l]:1/Z[l], scale=(ortho?1:d)/s;
 const a=(x-W*.5)*scale,b=(H*.5-y)*scale;
 const z=eye[2]+d*F[2]+b*U[2];
 const sx=768+48*(eye[0]+d*F[0]+a*R[0]+b*U[0]+.54*z);
 const sy=540+48*(eye[1]+d*F[1]+a*R[1]+b*U[1]+.72*z);
 let shade=0,occlusion=0;
 const n=fast?4:24;
 const radius=clamp(.36/scale,3,55);
 for(let i=0;i<n;i++){
  const t=taps[fast?i*5:i],u=t[0],v=t[1];
  const j=Math.round(sx+u*6),k=Math.round(sy+v*6);
  if(j>=0&&j<1536&&k>=0&&k<1536){
   const gap=sun[k*1536+j]-50-z;
   shade+=clamp((gap-.075-.24*Math.abs(u)-.18*Math.abs(v))*5,0,1)
  }
  if(fast)continue;
  const dx=Math.round(u*radius),dy=Math.round(v*radius);
  if(x<Math.abs(dx)||x+Math.abs(dx)>=W||y<Math.abs(dy)||y+Math.abs(dy)>=H)continue;
  const offset=dy*W+dx,p=Z[l+offset],q=Z[l-offset];
  if(!p||!q)continue;
  const h=ortho?p-Z[l]:d-1/p,g=ortho?q-Z[l]:d-1/q;
  const range=scale*(Math.abs(dx)+Math.abs(dy))+.008;
  if(h+g>.009)occlusion+=clamp((h+g)/range,0,1)*clamp(1-Math.max(Math.abs(h),Math.abs(g))/1.1,0,1)
 }
 const shadow=shade/n,light=1.035-.19*shadow-.39*occlusion/n;
 const fog=clamp((d-12)*.003,0,.12),idx=l*4;
 if(night){
  // Lamps shine, rooms are warm and dim, and the moon lights the rest.
  if(isGlowing(pixels[l]))continue;
  const px=eye[0]+d*F[0]+a*R[0]+b*U[0],py=eye[1]+d*F[1]+a*R[1]+b*U[1];
  const inside=(Math.abs(px)<5.3&&py>1.08&&py<(px<.34?BACK.left:BACK.right)||px>KITCHEN_X+.13&&px<.34&&py>12&&py<BACK.kitchen)&&z>.1&&z<6.62;
  const tint=inside?[.8,.65,.47]:[.2,.25,.37],dim=inside?1.03-.4*occlusion/n:light;
  let lamps=0;
  if(!inside&&py>-6&&py<1.3&&Math.abs(px)<8)for(const {at:[u,v,w],strength} of OUTDOOR_LAMPS){
   if((z>3.18)!==(w>3.18)&&v>-.5)continue;
   lamps+=strength*.3/((px-u)**2+(py-v)**2+(z-w)**2+.6)
  }
  for(let c=0;c<3;c++)tint[c]+=[.75,.56,.36][c]*(1-Math.exp(-lamps));
  for(let c=0;c<3;c++)rgb[idx+c]=rgb[idx+c]*tint[c]*dim*(1-fog)+[27,39,64][c]*fog;
  continue
 }
 for(let c=0;c<3;c++){
  const val=rgb[idx+c],tone=val*(light+(c-1)*(.035*shadow-.014))+6;
  rgb[idx+c]=(tone>228?228+(tone-228)*.48:tone)*(1-fog)+(206+c*10)*fog
 }
}
}


function render(show:Layers,fast:boolean,night=false,shutter=0){
shut=shutter>.5;
shadowMap(show,fast);
let factor=Math.min(fast?.7:Math.min(1.6,window.devicePixelRatio||1),Math.sqrt((fast?360000:1800000)/(innerWidth*innerHeight)));
let w=Math.max(1,Math.round(innerWidth*factor)),h=Math.max(1,Math.round(innerHeight*factor));
if(W!==w||H!==h){C.width=W=w;C.height=H=h;frame=ctx.createImageData(W,H);pixels=new Uint32Array(frame.data.buffer);Z=new Float32Array(W*H)}
pixels.fill(0);Z.fill(0);
const ortho=camera.ortho;
const {R,U,F,eye}=camera.basis(),s=H*(ortho?1:camera.distance)/camera.size(C.clientWidth/C.clientHeight);
const ex=eye[0],ey=eye[1],ez=eye[2];
for(let i=0;i<points.length;i+=3){
let x=points[i]-ex,y=points[i+1]-ey,z=points[i+2]-ez,f=x*F[0]+y*F[1]+z*F[2],r=ortho||f<=.025?s:s/f;
projected[i]=W*.5+(x*R[0]+y*R[1]+z*R[2])*r;
projected[i+1]=H*.5-(x*U[0]+y*U[1]+z*U[2])*r;
projected[i+2]=ortho?200-f:f>.025?1/f:Math.min(0,f)
}
for(let k in parts){
if(!visible(show,k)||k==='glass'||k==='panes'||k==='panesRoof'||k==='patterned')continue;
glazing=k==="crystal";if(glazing)under=pixels.slice();let [start,end]=parts[k];
for(let i=start;i<end;i+=4){
// Without perspective, things behind the eye would be drawn in front.
if(ortho&&Math.max(projected[faces[i]+2],projected[faces[i+1]+2],projected[faces[i+2]+2])>200)continue;
triangle(faces[i],faces[i+1],faces[i+2],faces[i+3])}
}
glazing=false;daylight(R,U,F,eye,s,ortho,fast,night);ctx.putImageData(frame,0,0);
}
return render;
}
