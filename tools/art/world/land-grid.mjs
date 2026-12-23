import {ground,zone,bridge,pathDistance,smooth,clamp,bounds,width,depth,paving,
 streetEdge,platformAt,shoreline,crag,deepWater} from '../../../shared/world.mjs'
import {inYard,yard,wayDistance} from '../../../shared/world/lychgate.mjs'

// A signed height at 1/128 m followed by four packed bytes, shared with
// terrain::Cell. Steps, decks and roofs are evaluated analytically.
export function landGrid(){
 const {max,hypot,sin,cos,round}=Math
 const buffer=Buffer.alloc((width+1)*(depth+1)*6)
 let k=0
 for(let z=bounds.north;z<=bounds.south;z++)for(let x=bounds.west;x<=bounds.east;x++,k+=6){
  const y=ground(x,z)
  buffer.writeInt16LE(round(128*y),k)
  if(y<=deepWater)continue
  const town=paving(x,z)
  const path=pathDistance(x,z)+.19*sin(.85*x+z*1.1)+.09*cos(2.4*z)
  const paved=1-smooth(1.13+town*.88,2.52+town*.86,path)
  const center=1-smooth(5.4,8.2,hypot(x,z-3))
  const lane=1-smooth(-.52,.62,streetEdge(x,z)+.096*sin(2.1*x+.49*z))
  // The gate has an old way of its own, more trodden than built.
  const own=inYard(x,z),walk=own||wayDistance(x,z)<4?wayDistance(x,z)+.24*sin(1.7*x+.8*z)+.16*cos(2.1*z-x):9
  const trod=1-smooth(1.15,2.7,walk),flags=(1-smooth(.7,1.9,walk))*.86
  const dirt=max(lane,paved,center,trod,y<.46&&shoreline(x,z)<10?1-smooth(-.2,.46,y):0)
  buffer[k+2]=round(255*clamp(dirt,0,1))
  buffer[k+3]=round(255*clamp(max(town,flags),0,1))
  buffer[k+4]=round(255*clamp(crag(x,z),0,1))
  buffer[k+5]=(own?yard.index:zone(x,z))+(bridge(x,z)?128:0)+(platformAt(x,z,1)?64:0)
 }
 return buffer
}
