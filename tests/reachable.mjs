import {start,width,depth,bounds,inside,indexOf,height,deepWater,maxGrade,steep,solid} from '../shared/world.mjs'

// A packed flood fill keeps full-continent accessibility checks independent
// of the travel chart without allocating an object for every metre of land.
export function reachable(checkSlope){
 const capacity=(width+1)*(depth+1)
 const done=new Uint8Array(capacity),open=new Uint32Array(capacity)
 open[0]=indexOf(start.x,start.z)
 done[open[0]]=1
 let tail=1
 for(let i=0;i<tail;i++){
  const p=open[i],u=p%(width+1)+bounds.west,v=Math.floor(p/(width+1))+bounds.north
  const h=height(u,v)
  for(let n=0;n<4;n++){
   const x=u+(n===0?1:n===1?-1:0),z=v+(n===2?1:n===3?-1:0),k=indexOf(x,z)
   if(!inside(x,z)||done[k]||solid(x,z))continue
   const y=height(x,z)
   if(y<=deepWater||checkSlope&&(Math.abs(h-y)>maxGrade||steep((u+x)*.5,(v+z)*.5)))continue
   done[k]=1;open[tail++]=k
  }
 }
 return done
}
