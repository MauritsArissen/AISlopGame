// Build a small compass graph for the printed chart. Each edge must be
// walkable in both directions. No jumping, dropping off ledges or squeezing
// between fence posts. This never changes the movement of an actual player.
import {solid,streetEdge,steep,height,platformAt,bounds,width,depth,deepWater,indexOf,maxGrade,water,bridge,pathDistance,start,paving} from '../../../shared/world.mjs'

const side=width+1
const offset=indexOf
const offsets=[1,side,-1,-side]
export function trails(){
 const count=side*(depth+1)
 const graph=Buffer.alloc(count*2),grade=new Float32Array(count)
 const open=(x,z)=>!solid(x,z,.56)&&
  !steep(x+.25,z+.1)&&!steep(x+.1,z+.25)&&!steep(x-.15,z+.16)&&
  !steep(x-.25,z-.1)&&!steep(x-.1,z-.25)&&!steep(x+.15,z-.16)
 for(let z=bounds.north;z<=bounds.south;z++)for(let x=bounds.west;x<=bounds.east;x++){
  const h=height(x,z)
  if(h<=deepWater||!open(x,z))continue
  const i=offset(x,z)
  const d=Math.min(pathDistance(x,z),streetEdge(x,z)+1.62)
  grade[i]=h
  // Small integer weights allow crossings to be worth a detour.
  graph[2*i+1]=h<water?59:bridge(x,z)||d<1.6?10:d<2.6||paving(x,z)>.5?11:h<water+.16?27:16
  const link=(dir,x,z)=>{
   const j=i-offsets[dir]
   if(!graph[j*2+1]||Math.abs(grade[j]-h)>maxGrade||solid(x,z,.52))return
   // Adjacent cells on opposite sides of a low stair can be close in
   // elevation yet separated by an abrupt vertical riser.
   if(platformAt(x,z,1)){
    let previous=grade[j]
    for(let k=1;k<=8;k++){
     const along=k/8-.5,next=height(x+(dir===0?along:0),z+(dir===1?along:0))
     if(Math.abs(next-previous)>maxGrade/8)return
     previous=next
    }
   }
   graph[2*j]|=1<<dir
   graph[2*i]|=4<<dir
  }
  if(x>bounds.west)link(0,x-.5,z)
  if(z>bounds.north)link(1,x,z-.5)
 }
 // Eliminate islands, including the flat summits of unclimbable ridges,
 // so a pin on a roof cannot waste frames on an impossible search.
 const seen=new Uint8Array(count),queue=new Int32Array(count)
 const spawn=offset(start.x,start.z)
 queue[0]=spawn;seen[spawn]=1
 let last=1
 for(let h=0;h<last;h++){
  const i=queue[h],links=graph[2*i]
  for(let d=0;d<4;d++)if(links&(1<<d)){
   const j=i+offsets[d]
   if(!seen[j]){seen[j]=1;queue[last++]=j}
   const right=(d+1)%4
   if((links&(1<<right))&&(graph[2*j]&(1<<right))&&(graph[2*(i+offsets[right])]&(1<<d))){
    graph[2*i]|=16<<d
   }
  }
 }
 if(last<count*.33)throw Error('Missing routes out of Bellhaven')
 for(let i=0;i<count;i++)if(!seen[i]){graph[2*i]=0;graph[2*i+1]=0}
 return graph
}
