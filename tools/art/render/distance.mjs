// A lighter copy of a finished sculpture for the far side of the square.
// Points that share a small cell, a material and a side of the surface
// become one. A shared point stays shared, so no seam can open. Rigid parts
// are drawn in the space of their own joint and only join their own kind.
const W=14
export function distant(m,cell=()=>.026){
 const {v,idx}=m,count=v.length/W,cells=new Map(),home=new Uint32Array(count),sums=[]
 for(let i=0;i<count;i++){
  const o=i*W,joint=v[o+13]?-1:v[o+12],s=cell(joint)
  const key=Math.round(v[o]/s)+'/'+Math.round(v[o+1]/s)+'/'+Math.round(v[o+2]/s)+'/'+v[o+11]+'/'+joint
  let near=cells.get(key)
  if(!near)cells.set(key,near=[])
  // The lining of a coat faces the other way and stays apart.
  let k=near.find(k=>{const a=sums[k].at;return a[3]*v[o+3]+a[4]*v[o+4]+a[5]*v[o+5]>=-.15*sums[k].n})
  if(k===undefined){k=sums.length;near.push(k);sums.push({n:0,at:new Float64Array(11),best:-1,gap:Infinity})}
  home[i]=k
  const c=sums[k];c.n++
  for(let j=0;j<11;j++)c.at[j]+=v[o+j]
 }
 for(const c of sums)for(let j=0;j<11;j++)c.at[j]/=c.n
 // Texture and bones cannot be averaged. The most central point lends its own.
 for(let i=0;i<count;i++){
  const c=sums[home[i]],o=i*W,gap=(v[o]-c.at[0])**2+(v[o+1]-c.at[1])**2+(v[o+2]-c.at[2])**2
  if(gap<c.gap){c.gap=gap;c.best=i}
 }
 const out={v:[],idx:[],lamps:m.lamps},place=new Int32Array(sums.length).fill(-1),seen=new Set()
 const point=k=>{
  if(place[k]>=0)return place[k]
  const c=sums[k],o=c.best*W,row=Array.from({length:W},(_,j)=>v[o+j]),l=Math.hypot(c.at[3],c.at[4],c.at[5])
  for(const j of [0,1,2,8,9,10])row[j]=c.at[j]
  if(l>.2)for(const j of [3,4,5])row[j]=c.at[j]/l
  place[k]=out.v.length/W
  for(const x of row)out.v.push(x)
  return place[k]
 }
 for(let i=0;i<idx.length;i+=3){
  const [a,b,c]=[home[idx[i]],home[idx[i+1]],home[idx[i+2]]]
  if(a===b||b===c||a===c)continue
  // The same face can be left over from both sides of a fold.
  const low=Math.min(a,b,c),key=low===a?a+','+b+','+c:low===b?b+','+c+','+a:c+','+a+','+b
  if(seen.has(key))continue
  seen.add(key)
  out.idx.push(point(a),point(b),point(c))
 }
 return out
}
