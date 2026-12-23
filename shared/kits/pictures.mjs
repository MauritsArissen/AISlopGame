// The painted ability sheets, square by square in reading order. An ability or
// a talent finds its picture here by its own name, so no two can share one.
// A dash is a square that nothing uses. tools/art/abilities/cut.py reads this
// same list.
export const paintings={
 emblems:'dawnstrike riftbolt lily quickshot fade  wordofdawn eventhorizon bearform acidquill backstab  aegis cinderbolt maul longshot redflask  noonfall detonate wakeoak hawkeye elixirfury',
 dawn:'sunrush breakfaith sunwheel candlelight bannerofzeal  sentence openroad bannerofiron - bastionstandard  cleanhands chainofoaths sanctuary hammeringlight risingdisc  clarionbell lastlight hallowedground kindledguard unbrokendawn',
 noon:'moltenbulwark buttofthelance guardianflame eclipse phoenixvigil  morningedge thelongmorning ashfall middayheat solarlance  zenith finalhour embershell wallofdawn rollingfire  brandofnoon burningwings - - bindinglight',
 rifts:'snag waygate papercrane voidneedle shatter  snip borrowedtime seam splinter foldedlight  slip threeofyou sharedthread nowhere loosethread  blinkstep hairline unpick - mirrorwound',
 embers:'stagform backdraft scorchedearth wildfire mendingmoss  hearthskin firemoth opensky afterimage furnaceheart  worldsplitter drytinder mothlight fallingstar pyre  strangleroot livingember flashburn thornlash pocketrift',
 wilds:'kinoftheden greatbear swipe thornedpelt lickwounds  lumber kindredwolf elderbark growl giftofthegrove  oldroar thickfur rendingthorns rendingclaws secondspring  vineswing sprout wintersleep bite sleepmoss',
 garden:'wildhunt savageblossom sapsong - thistledown  greenkin deeproots giveandtake thornfield evergreen  heartseed mossblanket oldmanofthewood redharvest twinflower  stingingswarm bramblebed burstintobloom softrain leafstorm',
 quills:'bouquet fairwind nurselog featherstep sendthehawk  breakstring mercyrain quietthebeast beekeeper playdead  clipwings fielddressing chalkmark jawtrap twinquills  ghostfeather foxfire loose bearhug nettlearrow',
 arrows:'dancingfeet tempo lastword breatheout rapiddraw  followthrough spreadthenest throughandthrough smokearrow swarmvolley  splittingarrow heavyhead steady arrowfall hornetseason  theonearrow findthegap queenssting lancetheboil numbingquill',
 knives:'lightsout blowpipe throwncoin cuttheword openvein  quickcut redmist keyhole redribbon vanish  twisttheknife bitterend framejob nest coldhand  violetcloak handfulofknives ringofknives caughtredhanded borrowedshadows',
 flasks:'openbar thenextname steadydrip smellingsalts thegoodstuff  splashflask openwide elixirofsecondwind sawtooth smokepot  lightsdown athousandcuts bottomsup elixirofstone spitdart  elixirofquicksilver acidflask antidote bandageroll shakewell',
 // Talents, coatings, arrowheads and everything a bar or a frame counts.
 lore1:'polishedshield morningdrill sweetsap slowroot aftertaste  hailstones killerbees mothseason thornandflower opensores  twinaegis secondpocket bloom watereddaily biggerbang  heathaze sixsides somewhere reallydead sticky',
 lore2:'catlanding rainbarrel bloodhound allegro dayofjudgement  here steadyhand ringingdisc numbleaf secondbang  landingparty weathered hightideoflight quicktongue doublefury  angrynest bothways openhand combopoints thinshafts',
 lore3:'honeyglaze itch goodsoil longstride goodwood  twoforone companyofthree longlivethequeen ashtoash alibi  undertow slowtongue kinderfury stalwart wildfruit  bullseye encore totaleclipse sharpmorning doses',
 lore4:'heavyshaft ironwood endlessnoon freshnettles quickpetals  longshadow thornseverywhere interest blessedsoil bittermedicine  holypower fuel downhill smashandgrab rendspace  unmaking secondrush longlegs theotherarrow accomplice',
 lore5:'tendercare rosebed taproot focus neverdry  ninelives wholesky thickweave shakennotstirred briarcage  extrafeather warmhands secondwind oathofiron foldthemap  heartofthegrove clearsky heavyshards offthehip petsalamander',
 lore6:'chainreaction burn lastcall cleandressing patience  longcracks widow energy loudvoice houseofmirrors  triplets behindyou twonoons keepcount fineweave  toughleather hardlesson acorns rudeawakening louder',
 lore7:'whetstone finesteel lightsleeper heavysun redledger  mixeddrinks chainsoflight notches soundasleep closeties  cleanbreak whiteheat fracture heavyeyelids widepockets  radiantplate deathbyshadow showerofstars smoothdraw family',
 lore8:'heavymoss eternalflame bottomless secondbloom beartrap  quickthrow ablaze everlight softsoles wideswarm  doublestep sting freshvenom quicktear goodglass  slowmatch shortleash earlyspring kindlingsplit motherbear',
 lore9:'splintergroup companyontheroad strongtonic guilty unmoved  bud birdtrap threecoats flashpoint oldgrowth  swollen heavybones beefriendly doubledover cleancut  straightline stubble deepbreath housespecial luckycut',
 lore10:'overgrown ripelily thestarscomedown broadhead feverish  twokeys wetfeet sharpscissors longribbon loudbreach  greenthumb judge surefooted sparebottle overflowingcup  sharpteeth quickfingers trainedhawk roughcut crowdedhall',
 lore11:'slowpoison loudword kindling messy jury  cinderhead faultfinder seedbank rust widesplash  origami tonic longthorns secondquiver opendoor  asleep lighthoof theforestwalks firsttoarrive badtemper',
 lore12:'widepaws runnershigh lastbell tailwind eternalspring  crueltwist quickword spreadingground fasthands rimehead  belltower deepneedle secondskin seconddoor packmother  goodhound confetti fasttalker rage held',
 lore13:'hotash sweettooth quickneedle seeds goodlistener  lush oldfriend thesunthatneversets barbedthreads widowskiss  seedpouch morningafter agedinoak hotwind deepgap  contagious slowed headwind mattedfur tightroots'
}
export const pictures=new Map()
for(const [sheet,names] of Object.entries(paintings)){
 const list=names.split(/\s+/)
 if(list.length!==20)throw Error(sheet+' needs twenty squares')
 for(const [icon,name] of list.entries())if(name!=='-'){
  if(pictures.has(name))throw Error('Two paintings are called '+name)
  pictures.set(name,{sheet,icon})
 }
}
