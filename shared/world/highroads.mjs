import {local,towns,sites} from './atlas.mjs'
import {chart} from './geography.mjs'

export const lodges=[towns.chord,towns.wren,towns.brass]
// Small area names appear while travelling. Their catchments are for
// storytelling, never boundaries for terrain or character movement.
const area=(name,anchor,r,level)=>[name,...local(anchor),r,level]
const wild=(name,u,v,r,level)=>[name,...chart(u,v),r,level]
export const districts=[
 ...Object.values(towns).map(t=>[t.name,t.x,t.z,t.r+12,0]),
 area('Vesper Pass','garrison',125,11),area('The Nesting Cliffs','feathers',123,11),
 area('Candle Downs','oldhart',132,13),area('The Silent Choir','abbeyFall',141,14),
 area('The Hem','bark',107,12),area('Whiskerbank','vixen',117,12),
 area('Wrenwater','dream',118,14),area('The Walking Grove','harrow',102,16),
 area('The Coalglass Sea','serpent',139,14),area('The Toll Road','collector',146,16),
 area('Court of Dust','thirst',122,18),area('The Shuttered Observatory','islet',95,17),
 area('The Whale Lamp','northBeacon',90,11),area('The Westwind Archive','fort',136,13),
 area('Cradle of Hail','cradle',85,16),area('The Sweetwater','orchard',111,4),
 area('The Rattle','goose',76,3),area('High Water','gullpoint',63,5),
 area('The Lych Gate','lychgate',24,6),area('The Unfinished Symphony','choir',109,6),area('The First Kiln','kilnGate',60,4),
 wild('Northwind Viaduct',1075,319,138,10),wild('The Lionway',1341,366,98,14),
 wild('The Hounds’ Teeth',1571,676,122,6),wild('Sunset Vale',1440,672,123,4),
 wild('Woodgate',1121,780,110,7),wild('Monarch’s Spine',414,888,100,12),
 wild('The Lost Orchard',534,854,134,11),wild('North of Summer',357,429,97,9),
 wild('Gannet’s Rest',783,672,135,7),wild('The Saffron Sea',1354,231,160,14)
]

export const highlandBeasts={
 chough:['Vesper courser',22,11,836,43,209,'plume'],
 lanternhart:['Waxhorn stag',20,13,1214,51,262,'antler'],
 vespers:['The Unringing',22,14,4130,60,1340,'plume'],
 whisk:['Thimbletail',21,12,969,46,242,'brush'],
 widow:['Velvet widow',23,14,1460,57,310,'carapace'],
 rootsong:['Harrow, the Walking Grove',20,16,5130,71,1600,'antler'],
 emberasp:['Coalglass asp',24,14,1420,56,302,'venom'],
 bronzeax:['Burnished porter',23,16,1741,69,387,'carapace'],
 hourglass:['The Thirst of Kings',24,18,7350,88,2320,'venom']
}
const arena=(id,anchor)=>[id,...local(anchor),sites[anchor].h]
export const highlandHunts=[arena('vespers','abbeyFall'),arena('rootsong','harrow'),arena('hourglass','thirst')]
export const reachBeasts={
 ermine:['Snowboot stoat',21,11,804,42,207,'brush'],
 boreal:['Boreal stag',20,12,1006,48,247,'antler'],
 brash:['Ice floe otter',25,11,856,44,221,'shell'],
 petrel:['Rimewing',22,13,1210,49,259,'plume'],
 highking:['The King in the Ice',20,14,4150,61,1370,'antler'],
 whiteout:['Gale, the Last Snow',22,16,5180,71,1660,'plume'],
 sungold:['The Sun’s Witness',22,17,5860,76,1840,'plume']
}
export const reachHunts=[arena('highking','fort'),arena('whiteout','cradle'),arena('sungold','islet')]
const circles=[...highlandHunts,...reachHunts]
export const inArena=(x,z,r=13)=>circles.some(([,a,b])=>(x-a)**2+(z-b)**2<r*r)
