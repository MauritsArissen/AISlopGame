import {local} from './atlas.mjs'
// Face indices on hostile actors select an attack family. Their actual
// coat, rig, silhouette, loot and name are keyed by species.
export const wilds={
 doe:['Rosewood hind',20,11,892,42,215,'venison'],
 stag:['Orchard redstag',20,12,1050,49,245,'antler'],
 vixen:['Thornbrush fox',21,11,824,43,201,'brush'],
 plume:['Herald peacock',22,12,1024,48,237,'plume'],
 lancer:['Favoured of the Court',22,13,1214,51,260,'plume'],
 roe:['Old Twelve-Tines',20,13,3700,59,1141,'antler'],
 pretender:['The Crimson Pretender',22,14,4280,62,1369,'plume'],
 marten:['Spindle thief',21,12,978,48,239,'brush'],
 silverfox:['Moonlit fox',21,13,1122,54,257,'brush'],
 hart:['Mossmantle hart',20,14,1340,57,281,'antler'],
 silkback:['Nettleback scarab',23,14,1483,56,303,'carapace'],
 vine:['Vine adder',24,15,1448,63,330,'venom'],
 mayor:['The Right Honourable Socks',21,14,3860,65,1361,'brush'],
 memoria:['Memoria, the First Hart',20,16,5216,72,1631,'antler'],
 sunbird:['Dawn courser',22,14,1365,56,292,'plume'],
 dung:['Gilt-wing beetle',23,15,1530,61,321,'carapace'],
 lapis:['Vault scarab',23,16,1826,68,380,'carapace'],
 krait:['Copper krait',24,16,1659,73,371,'venom'],
 mirage:['Glass boa',24,17,1978,76,410,'venom'],
 bailiff:['The Walking Treasury',23,17,6117,81,1927,'carapace'],
 ouro:['Sareth of the Ninth Noon',24,18,7421,93,2360,'venom'],
 fisher:['Kipper snatcher',25,7,481,31,151,'hide'],
 lutra:['Mother-of-Pearl',25,10,1993,47,736,'shell']
}
export const namedHunts=[
 ['roe',...local('oldhart')],['pretender',...local('feathers')],
 ['mayor',...local('vixen')],['memoria',...local('firsthart')],
 ['bailiff',...local('collector')],['ouro',...local('serpent')],['lutra',...local('otter')]
]
