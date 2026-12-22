// The lost orders of the Chimevale. Shared seams and joints, distinct
// heraldry and weapons. These descriptions also drive the portrait rigs.
const details={
 // Calling, shoulders, height, livery, shadow, edging, flame, plate, lining, helm, weapon
 guard:['sentinel',1.04,1.02,'993b25','281d31','ba7337','ff8527','423a4d','993831','coal','hook'],
 shade:['spectre',.864,1.01,'513566','261933','bc9ba9','c488ff','494063','7762ce','veil','lyre'],
 king:['king',1.13,1.035,'a52d25','38152b','e9a43c','ffac33','412f4e','922e31','crown','chime'],
 cantor:['cantor',.935,1.055,'752d72','291739','d1af7b','e692ff','5b4677','a63262','mute','lyre'],
 warden:['sentinel',1.066,.993,'954531','35232b','ac643b','f9c856','685046','6f4939','reeds','bill'],
 echo:['spectre',.887,1.026,'3467a5','1a2945','c3c6d8','9fe5ff','697798','427ea5','pages','quill'],
 glass:['sentinel',1.155,.976,'862948','3c172e','daa067','ff7840','542f56','b64937','shards','sabre'],
 raider:['sentinel',.942,1.01,'247e7d','1f2c48','d9954e','f4da61','46374c','a34441','sail','sabre'],
 castaway:['spectre',.923,.98,'345077','173140','8abbc0','70efc8','43616e','418b85','rope','hook'],
 weaver:['spectre',.801,1.066,'573369','271940','be75b7','91ffc2','594373','9e439c','moth','spindle'],
 ivory:['sentinel',1.081,1.014,'225285','272849','f5c670','62f2fe','c8c0be','1f527d','pearls','trident'],
 choir:['cantor',.958,1.025,'2a627e','151843','8dbbc7','7aedf7','445b83','417fa4','shell','lyre'],
 redmast:['king',1.092,1.043,'ac3226','3d182b','c99c5a','fb7d22','5f3c41','b9302d','plumes','anchor'],
 index:['cantor',.931,1.063,'385e95','1d1b3d','d5bc84','95e3ff','4a5b88','315287','blind','quill'],
 crucible:['king',1.191,.967,'8f343e','391933','df7b30','ffc53e','4d354c','c44321','kiln','maul'],
 wickless:['cantor',.884,.991,'275f65','122935','c68b49','96ffd2','2e6a71','40837a','lantern','lantern'],
 queen:['king',.94,1.079,'255797','222444','ffd67c','86eaff','9bacce','255bb7','tiara','trident']
}
export const orders=Object.fromEntries(Object.entries(details).map(([type,[job,width,stature,cloth,deep,trim,light,steel,accent,helm,weapon]])=>[
 type,{type,job,width,stature,helm,weapon,palette:[cloth,deep,trim,light,steel,accent],fine:type==='queen'||type==='weaver'}
]))
