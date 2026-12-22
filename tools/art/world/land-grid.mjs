import {ground,zone,bridge,pathDistance,smooth,clamp,bounds,width,depth,paving,
 streetEdge,platformAt,shoreline,crag,deepWater} from '../../../shared/world.mjs'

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
  const dirt=max(lane,paved,center,y<.46&&shoreline(x,z)<10?1-smooth(-.2,.46,y):0)
  buffer[k+2]=round(255*clamp(dirt,0,1))
  buffer[k+3]=round(255*clamp(town,0,1))
  buffer[k+4]=round(255*clamp(crag(x,z),0,1))
  buffer[k+5]=zone(x,z)+(bridge(x,z)?128:0)+(platformAt(x,z,1)?64:0)
 }
 return buffer
}
