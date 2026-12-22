// The art compiler and both movement simulations consume these same
// placements. Width runs across the front of a prop before the turn.
// Several objects (e.g. the table's benches) have finer subcolliders.
const sizes={
 table:[2.31,2.25,1.12],anvil:[1.36,.9,.99],planter:[1.6,.81,.78],
 rack:[1.52,.55,1.85],wagon:[2.29,3.8,2.34],board:[1.94,.64,2.34],
 trough:[1.52,.87,.71],braziers:[.68,.68,1.26],press:[1.44,1.55,1.82],
 sign:[.39,.38,1.78],seat:[2.16,.52,.56],festoon:[.33,.33,6.12],
 dummy:[1.11,1.13,2.05],butt:[1.78,1.48,2.15],loom:[1.78,.96,2.04],
 kiln:[2.85,2.78,4.14],skiff:[2.02,5.3,1.28],hive:[1.05,1.09,1.4],
 hay:[2.04,1.18,1.18],manger:[2.52,1.21,1.35],bed:[3.2,1.25,.65]
}
export const furniture=[]
function group(kind,...placements){
 if(!sizes[kind])throw Error('Missing footprint of '+kind)
 for(const [x,z,q=0] of placements)furniture.push([kind,x,z,...sizes[kind],q])
}

// Inn garden, crossroad and the notice outside the printworks.
group('table',[-6.75,-6.5,.51],[-7.75,-12.25,.58])
group('planter',[-12.14,-.28,.12],[-7.5,8,.83],[4.07,21,1.1],[12.5,13.5,.23],[21,0,.49],[18,-6,-.38])
group('board',[37,-45,-.22])
group('seat',[-6,26,.1],[22,9.75,-1.23],[-22,36,.94])
group('sign',[-29.5,7.12,.13],[-5.66,11.97,.84],[6.68,-25.34,.42],[36.3,10.43,-.14],[-4.83,33.94,-.65])

// Watch drill ground and practice butts. Keep both of Ida's sightlines
// (through the arch and from the market) and both door paths open.
group('rack',[-6,-41,.34],[43,-5.75,-.27])
group('braziers',[-5.83,-52.7],[4.65,-52.23],[4,-42])
group('dummy',[-20.25,-37.72,.44],[-22.57,-41.25,.7],[-23.05,-45.42,1.18])
group('butt',[10,-63.8,-.12],[13.62,-63.55,-.15],[17.31,-62.96,-.24])
// The slag yard, dyeing walk and forge.
group('kiln',[59,-13.5,-1.21])
group('anvil',[49,-5,-.46],[43.5,12,.21])
group('loom',[40,26,-1],[53.21,32.14,-1.64])
group('trough',[37.75,40.75,-1.31],[32.25,38.75,.7])
group('wagon',[6,54.5,1.23],[16.75,49.5,.16])
group('manger',[34,56,-.63])
group('hay',[30.62,60.87,.42],[33,62,.42],[36.62,55.23,-.84])
// River re-fit yard, physic garden and apiary.
group('skiff',[-30.86,16.62,.08])
group('press',[-30.5,44,.48])
group('bed',[-35.24,56.69,-.27],[-32.51,55.25,-.27],[-39.62,39.79,-.08])
group('hive',[-30.11,60.81],[-29.06,62.12],[-27.9,60.76],[-27.24,62.04])

// Both ends of every line are tied to a post. The lowest lamp clears
// riders, even with a tall weapon, including when jumping underneath.
export const flags=[
 [[-5.78,-8.19],[8.46,-3.39],5.78,.59,['b14031','f7c452','11737a','ffdfa0']],
 [[-4.65,11.06],[4.25,9.15],6.78,.44,['1c727e','eab247','9f303c','edd095']],
 [[13.56,7.47],[17.24,-.35],5.66,.53,['b14031','ebb151','26978e']]
]
for(const [a,b] of flags)group('festoon',a,b)

export const bellLamps=[
 [-3.73,19.42,1],[4.5,19.6,-1],[-4.39,-8.53,1],[4.71,-8.02,-1],
 [-21.17,6.94,1],[-22.84,-1.22,1],[18.54,8.52,-1],[22.4,-2.61,-1],
 [-4.13,29,1],[5.01,32,-1],[-1.6,-25.74,1],[6.63,-23.31,-1],
 [-5.08,-48.26,1],[4.64,-48.9,-1],[27.27,-34.53,1],[38.5,2.13,-1],
 [48.64,3.25,-1],[51.02,11.94,-1],[29.88,27.5,1],[38.68,32.47,-1],
 [-4.43,46,1],[6.65,42,-1],[-22.2,30,1],[-21.13,50.69,-1],
 [-5.7,62,1],[4.4,66,-1],[-29.84,22.64,1],[-30.62,-2.61,1]
]
export const barrels=[[-29.96,-12],[-28.72,-11.06],[-22.82,9.42],[-22.87,10.45],
 [-19.84,7.41],[-20.25,-.6],[22.21,-4.78],[20.64,9.54],
 [51.11,-5.63],[52.06,-6.21],[42,11.67],[28.56,46.84],[28.04,47.94],
 [9,52.26],[10.13,52.01],[-34,41.43],[-32.61,41.61]]

// Split rails follow the paddock and the uneven field edges.
function rail(x,z,n,q){
 const yaw=q*Math.PI/2
 return [x,z,n,Math.cos(yaw),-Math.sin(yaw)]
}
export const fences=[
 rail(28.26,52.66,6,-.94),rail(29.54,64.91,5,.05),
 rail(39.47,50.28,6,-1.18),rail(37.72,59.86,3,.32),
 rail(-30.1,57.95,3,-.13),rail(-32.44,58.72,4,-.95),
 rail(-25.83,-51.8,5,-.96),rail(9.4,-65.68,6,-.09),
 rail(8.6,41.11,3,-.17),rail(15.09,45.31,2,-.69)
]

// Stock stand on the level common behind the Dappled Mare. The same
// bearing and scale position each coat and its body in the split rails.
export const paddock=[
 {coat:'rosesteed',x:30.82,z:56.72,q:-.155,size:1.155},
 {coat:'chestnut',x:34.481,z:59.078,q:-.313,size:1.036}
]
