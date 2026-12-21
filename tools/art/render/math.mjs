export const PI=Math.PI,TAU=PI*2
export const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),times=(a,s)=>a.map(v=>v*s)
export const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const norm=a=>times(a,1/(Math.hypot(...a)||1))
export const I=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])
export function mul(a,b){
 const c=new Float32Array(16)
 for(let j=0;j<16;j+=4){
  const x=b[j],y=b[j+1],z=b[j+2],w=b[j+3]
  for(let i=0;i<4;i++)c[i+j]=a[i]*x+a[i+4]*y+a[i+8]*z+a[i+12]*w
 }
 return c
}
export const chain=(...all)=>all.reduce(mul)
export function T(x,y,z){let a=I();a[12]=x;a[13]=y;a[14]=z;return a}
export function S(x,y=x,z=x){let a=I();a[0]=x;a[5]=y;a[10]=z;return a}
export function X(angle){let a=I(),c=Math.cos(angle),s=Math.sin(angle);a[5]=a[10]=c;a[6]=s;a[9]=-s;return a}
export function Y(angle){let a=I(),c=Math.cos(angle),s=Math.sin(angle);a[0]=a[10]=c;a[8]=s;a[2]=-s;return a}
export function Z(angle){let a=I(),c=Math.cos(angle),s=Math.sin(angle);a[0]=a[5]=c;a[1]=s;a[4]=-s;return a}
export function point(a,[x,y,z],w=1){
 return [a[0]*x+a[4]*y+a[8]*z+a[12]*w,a[1]*x+a[5]*y+a[9]*z+a[13]*w,a[2]*x+a[6]*y+a[10]*z+a[14]*w]
}
export function project(a,x,y,z,w,h){
 let d=a[3]*x+a[7]*y+a[11]*z+a[15]
 if(d<=.03)return null
 let v=point(a,[x,y,z])
 return [(1+v[0]/d)*w*.5,(1-v[1]/d)*h*.5,d]
}
export function view(eye,to){
 const z=norm(sub(eye,to)),x=norm(cross([0,1,0],z)),y=cross(z,x)
 return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])
}
export function perspective(fov,aspect,n=.07,f=330){
 const y=1/Math.tan(fov*.5)
 return new Float32Array([y/aspect,0,0,0,0,y,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])
}
export function ortho(half,depth){let a=S(1/half,1/half,-1/depth);return a}
export function rgb(s){
 if(typeof s!=='string')return s
 const n=parseInt(s.replace('#',''),16)
 return [n>>16&255,n>>8&255,n&255].map(v=>v/255)
}

