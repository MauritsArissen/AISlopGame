// Home and workplace stops are door-relative. The two sides of a
// threshold are explicit so a turn never clips the jamb of an angled door.
import {rooms,localPoint} from '../rooms.mjs'
import {address} from './layout.mjs'
function delivery(plot,u,pause){
 const r=rooms.find(n=>n.plot===plot)
 const worker=Object.values(address).find(([id])=>id===plot)
 const [_,a,b]=worker??[plot,0,-1]
 const end=localPoint(r,u,r.d*.19),focus=localPoint(r,a,b)
 const path=[r.approach,r.threshold,localPoint(r,u*.36,r.d*.5-.869)].map(p=>[p.x,p.z])
 return [...path,[end.x,end.z,pause,Math.atan2(focus.x-end.x,focus.z-end.z)]]
}
function errand(id,name,role,c,face,pace,say,directions,...stops){
 const [[x,z]]=stops
 return {id,name,role,c,face,pace,say,directions,x,z,stops}
}
export const walkers=[
 errand('bunrun','Bertie Crumb','Baker’s apprentice',0,120,1.55,
  'Pim counts the buns before I leave. Min counts them when I arrive. Somewhere between the mill and the inn, one of them learns to run.',
  ['pim','min'],...delivery('flour',.82,13).reverse(),
  [.52,61.2],[-1.95,57.02],[-.22,43.89],[-.14,36.73],[-1.13,27.05],
  [-1.631,18.3],[-1.973,12.58],[-2.121,8.805],[-2.477,5.08],[-6.593,1.63],
  [-9.147,-1.633],...delivery('cup',-.92,10)),
 errand('proof','Dotty Folio','Printer’s runner',1,121,1.69,
  'Mira asked us to make the mountains smaller. She meant on the map. The miners have already started.',
  ['hollis','mira'],...delivery('print',.931,9).reverse(),
  [33.441,-40.12],[31.21,-39.09],[24.68,-39.314],[18.995,-37.4],
  [18.439,-36.397],[22.304,-31.488],[25.144,-27.536],[30.483,-19.35],
  [30.196,-11.196],[28.221,-4.052],[25.831,1.738],[22.503,4.739],
  [17.433,3.575],[13.351,2.127],[11.68,1.467,14,-2.631]),
 errand('netter','Corin Creel','Net mender',3,122,1.291,
  'A fish with a silver stripe knows how to undo a knot. I taught it myself. That was a poor business decision.',
  ['foam','lark'],...delivery('boat',-.866,7).reverse(),
  [-25.613,33.61],[-24.491,26.305],[-25.419,16.478],[-24.961,5.391],
  [-26.1,2.827],[-28.33,-.184],[-28.363,-4.922,8,-1.38],
  [-26.68,-7.786],[-23.61,-12.63],...delivery('sound',-.78,12)),
 errand('wicks','Maud Fen','Lamplighter',0,123,1.453,
  'I trim every lamp between the gate and the square. In a fog you can always follow the blue banners back to Orrin.',
  ['ida','orrin'],...delivery('watch',-.837,3).reverse(),
  [-5.64,-44.71],[-2.529,-44.99],[-1.423,-38.197],[-.434,-36.197],
  [.508,-28.077],[.52,-23.621],[-.384,-17.176],[-1.092,-8.643],
  [-2.526,-7.742,6,-1.96],[-1.603,-2.461],[-.19,1.184],[3.511,3.826],
  [9.459,5.242],[13.953,5.177],[19.556,6.446,9,-.511]),
 errand('skein','Fennel Thrum','Dyer’s assistant',3,124,1.498,
  'Laurel wants a brown that looks expensive. Wren calls it chestnut. Sol says a chestnut ought to have four legs.',
  ['hester','laurel'],...delivery('needle',.876,8).reverse(),
  [6.232,18.612],[11.234,18.438],[17.987,17.598],[22.471,15.87],
  [26.099,11.948],[29.136,10.325],[31.316,11.929],[33.743,18.448],
  [32.996,25.248],[32.115,30.845],[34.121,34.453],[37.366,37.638],
  ...delivery('hide',.948,11)),
 errand('thyme','Minta Meadow','Herb gatherer',2,125,1.38,
  'Rowan says my mint is spreading too fast. Mother Ama says it cures headaches. Soon everybody will have both.',
  ['ama','rowan'],...delivery('wort',-.841,11).reverse(),
  [-29.146,52.396],[-26.485,48.846],[-24.97,44.236],
  [-22.014,41.484],[-17.46,39.626],[-10.895,38.387],
  [-5.376,38.043],[-2.542,39.61],[-2.275,43.871],[-2.9,48.716],
  ...delivery('briar',.932,16))
]
