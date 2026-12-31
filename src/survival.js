import {home,yaw,distance} from './island.js'
import {baseRadius,syncBase} from './strongholds.js'
import {inYard} from './yard.js'
import {inland,elevation,drawbridges} from './geography.js'
import {clamp,random,TAU} from './model.js'
import {getActiveSlot,slotKey} from './saves.js'
import {BLUEPRINTS,ALL_BLUEPRINT_KEYS,requiredBlueprint} from './pois.js'

export const materialKeys=['metal','wood','wires','glass','battery','gas']
export const materials={
	metal:{name:'Metal',color:0xe2a94b},
	wood:{name:'Wood',color:0xc88349},
	wires:{name:'Wires',color:0xf27640},
	glass:{name:'Glass',color:0x7be6f7},
	battery:{name:'Battery',color:0xa8ef48},
	gas:{name:'Gas',color:0xff5442},
}
export const emptyBag=()=>({metal:0,wood:0,wires:0,glass:0,battery:0,gas:0})
export const bagCount=b=>materialKeys.reduce((n,k)=>n+(b?.[k]||0),0)

export const DAY_LEN=600, NIGHT_LEN=300, CYCLE_LEN=900
export const POWER_RADIUS=30, YARD_BUILD_RADIUS=30

// Placeable base defense pieces: built in the world with salvaged resources, repaired for FREE.
export const towerHeight=4.35
export const basePieces=[
	{key:'barrier',name:'Scrap Barrier',desc:'Wide steel barricade · 220 HP · blocks aliens',cost:{metal:6,wood:6},hp:220,r:3.0,halfW:3.0,halfD:.45},
	{key:'spikes',name:'Wood Spikes',desc:'Spiked timber barricade · 140 HP · hurts aliens that hit it',cost:{wood:8,metal:2},hp:140,r:1.45,halfW:1.5,halfD:.55,thorns:10},
	{key:'gate',name:'Auto Gate',desc:'Large sliding gate · 200 HP · opens for players, blocks aliens',cost:{metal:10,wires:4},hp:200,r:2.6},
	{key:'windmill',name:'Windmill',power:12,desc:'Powers the shared grid · 180 HP',cost:{metal:16,wood:8,wires:6,battery:1},hp:180,r:1.62},
	{key:'turret',name:'Auto Turret',power:-3,desc:'Elevated 360° turret · 150 HP · range 18 m',cost:{metal:14,wires:8,battery:4},hp:150,r:1.05},
	{key:'floodlight',power:-2,name:'Floodlight Tower',desc:'Tall spotlight tower · 120 HP · shines a wide bright cone outward in the dark',cost:{metal:8,wires:6,glass:4,battery:2},hp:120,r:.95}
]

const powerByPiece=new Map(basePieces.map(d=>[d.key,d.power||0]))

// Base weapon damages halved; you can assemble up to 2 guns and mount one on each arm!
export const guns=[
	{name:'Rivet gun',desc:'Fast, accurate ballistic rivets',cost:{metal:12,wood:3,wires:6,battery:3},damage:6.5,delay:.164,pellets:1,color:0xffd475,speed:31,range:16},
	{name:'Twin pipes',desc:'Five heavy buckshot pellets',cost:{metal:22,wood:8,wires:10,glass:4,battery:6},damage:7,delay:.62,pellets:5,color:0xffad31,speed:27,range:10},
	{name:'Slug rifle',desc:'High-caliber armor-piercing cannon',cost:{metal:36,wires:20,glass:12,battery:10},damage:34,delay:.8,pellets:1,color:0xffbd63,speed:44,range:22},
	{name:'Flamethrower',desc:'Close-range cone of burning gel · unlimited fuel, no ammo',cost:{metal:28,wires:12,glass:6,gas:12,battery:6},damage:1.2,delay:.08,pellets:5,color:0xff8a2b,speed:15.5,range:7.4,flame:true,spread:.055}
]
export const energyGuns=[
	{name:'Pulse repeater',desc:'Rapid violet plasma bolts',damage:8.5,delay:.145,pellets:1,color:0xd57aff,speed:38,range:19},
	{name:'Plasma scatter',desc:'Seven superheated plasma bolts',damage:7,delay:.59,pellets:7,color:0xf288ff,speed:32,range:14},
	{name:'Ion lance',desc:'Pierces the entire firing line',damage:48,delay:.75,pellets:1,color:0xad83ff,speed:57,range:26},
	{name:'Plasma flamer',desc:'Focused jet of violet ion flames',damage:1.55,delay:.075,pellets:5,color:0xd57aff,speed:16,range:8,flame:true,spread:.055}
]
export const infusions=[
	{key:'weapon',name:'Energy core',cost:6,desc:'Unlock the energy version of every gun & plasma fists'},
	{key:'drive',name:'Phase drive',cost:4,desc:'Boost cooldown -35% and half boost fuel burn'},
	{key:'shield',name:'Flux shield',cost:8,desc:'Unlock the Flux shield module (40 HP shield · restarts 10 s after breaking)'},
	{key:'hover',name:'Anti-grav core',cost:10,desc:'Unlock Hover legs at the Legs bench · also needs the Engineer rescued'}
]

// Craftable junkyard modules: simple utility is cheap, advanced combat & crystal tech costs more.
export const modules=[
	{key:'radio',name:'Salvage radio',desc:'Alerts you when survivors are in danger and points to them at screen edge',cost:{metal:6,wires:4,battery:2}},
	{key:'boost',name:'Boost thrusters',desc:'Installs rear thrusters and unlocks Space / boost button to dash',cost:{metal:18,wires:10,battery:6}},
	{key:'burner',needs:'boost',name:'Afterburner chamber',desc:'+50% boost duration',cost:{metal:22,wires:12,battery:8}},
	{key:'economizer',needs:'tank',name:'Fuel economizer',desc:'-30% Gas burned driving, sprinting and boosting',cost:{metal:16,wood:4,wires:10,battery:6}},
	{key:'hammer',name:'Hydraulic hammer',desc:'+45% Wrecking Fist punch damage',cost:{metal:16,wood:4,wires:6,battery:2}},
	{key:'sight',name:'Optic barrel kit',desc:'+15% damage and +12% range on non-flame guns',cost:{metal:12,wires:6,glass:10}},
	{key:'feeder',name:'Autoloader coil',desc:'+15% rate on non-flame guns',cost:{metal:18,wires:14,battery:10}},
	{key:'plating',name:'Timber & door armor',desc:'+25 max hull armor',cost:{metal:10,wood:10,glass:2},hp:25},
	{key:'cage',needs:'plating',name:'Reinforced roll-cage',desc:'+30 max hull and 12% less damage taken',cost:{metal:32,wood:12,glass:8},hp:30},
	{key:'servos',name:'Overdrive servos',desc:'+20% walk speed and faster boost recharge',cost:{metal:18,wires:16,battery:10}},
	{key:'rig',name:'Cargo & magnet rig',desc:'+14 cargo room and +3 m pickup and +1.5 m scavenge reach',cost:{metal:12,wood:6,wires:6,battery:2},cap:14},
	{key:'tank',name:'Aux fuel drum',desc:'+60 max fuel tank and 22% less gas burned',cost:{metal:12,wood:4,wires:2},fuel:60},
	{key:'headlights',name:'Twin headlights',desc:'Mounts twin lamps on the cab · lights up the trail at night',cost:{metal:4,wires:2,glass:3,battery:1}},
	{key:'shield',requires:'scientist',name:'Flux shield emitter',desc:'40 HP energy shield · restarts 10 s after its HP runs out',cost:{metal:28,wires:22,glass:14,battery:16}},
	// Crystal-powered modules: built at the Modules bench once the Scientist is rescued; cost Alien Crystals + parts.
	{key:'scanner',needs:'radar',name:'Xeno scanner',desc:'Reveals aliens as purple dots on the island map and minimap · +50 m detection radius',cost:{metal:24,wires:18,glass:14,battery:10},crystals:4,requires:'scientist'},
	{key:'follow',needs:'radio',name:'Command uplink',desc:'When you exit, the mech follows you on foot and defends you automatically',cost:{metal:34,wires:28,glass:14,battery:16},crystals:7,requires:'scientist'},
	{key:'recall',name:'Return beacon',desc:'Teleports you and the mech back to the Junkyard · 5 minute recharge',cost:{metal:40,wires:30,glass:18,battery:18},crystals:9,requires:'scientist'},
	{key:'turret',name:'Roof sentry turret',desc:'Auto-aims and fires 360° around the mech at nearby aliens · pistol-level damage',cost:{metal:48,wires:32,glass:16,battery:20},crystals:10,requires:'scientist'},
	{key:'radar',name:'Long-range radar',desc:'Extends map & minimap detection radius around the mech by +120 m',cost:{metal:20,wires:16,glass:10,battery:8}},
	{key:'missiles',requires:'weapons',name:'Missile salvo',desc:'Fires a salvo of 4 high-explosive missiles that launch upward, curve down onto your aim point and explode in an area · 12 s recharge',cost:{metal:42,wires:26,glass:10,battery:16,gas:12}},
	{key:'arcMissiles',needs:'missiles',requires:'scientist',name:'Arc warheads',desc:'Infuses Missile salvo with alien crystal lightning — explosions arc purple lightning across a 12 m AOE for heavy shock damage',cost:{metal:32,wires:24,glass:14,battery:16},crystals:8}
]

export function blueprintLock(category,id,p){
	const bpKey=requiredBlueprint(category,id)
	if(!bpKey)return ''
	if((p.blueprints||[]).includes(bpKey))return ''
	if(category==='modules'&&p.assembled?.modules?.includes(id))return ''
	if(category==='legs'&&p.assembled?.legs?.includes(id))return ''
	if(category==='chassis'&&p.assembled?.chassis?.includes(id))return ''
	if(category==='guns'&&(p.gunCounts?.[id]||0)>0)return ''
	const bp=BLUEPRINTS[bpKey]
	return `Find ${bp.name} (${bp.poi})`
}

// One compatibility rule for the workshop, preview, saved games and live swaps.
export function moduleLock(m,p){
	if(m.requires&&!p.rescued.includes(m.requires))return 'Rescue the '+survivorRoles[m.requires].role
	if(m.key==='shield'&&!p.infusions.shield)return 'Infuse Flux shield'
	const bpLock=blueprintLock('modules',m.key,p)
	if(bpLock)return bpLock
	if(m.needs&&!p.equippedMods.includes(m.needs))return 'Equip '+modules.find(x=>x.key===m.needs).name
	if(m.key==='hammer'&&!p.arms.includes(-1))return 'Free one arm for a fist'
	if(['sight','feeder'].includes(m.key)&&!p.arms.some(id=>guns[id]&&!guns[id].flame))return 'Equip a rivet gun, twin pipes or slug rifle'
	if(m.key==='servos'&&[2,4].includes(p.legs))return 'Fit jointed legs'
	return ''
}
export function compatibleModules(p){
	let equippedMods=[...new Set(p.equippedMods)]
	for(;;){
		const state={...p,equippedMods}
		const valid=equippedMods.filter(k=>{
			const m=modules.find(x=>x.key===k)
			return m&&!moduleLock(m,state)
		})
		if(valid.length===equippedMods.length)return valid
		equippedMods=valid
	}
}
export function moduleLevels(list){
	const has=k=>list.includes(k)
	return {
		gun:(has('sight')?1:0)+(has('feeder')?2:0),
		armor:(has('plating')?1:0)+(has('cage')?2:0),
		drive:has('servos')?2:0,
		magnet:has('rig')?2:0
	}
}

// Survivors trapped on rooftops around the town. Each unlocks a workshop discipline at the Junkyard.
// On-foot intro: exact parts needed to assemble the starter mech from the Junkyard piles.
export const mechBuildCost={metal:10,wood:4,wires:5,glass:3,battery:2}
export const mechBuildTime=3.4
export const cinematicTime=14.4

export const survivorRoles={
	weapons:{
		name:'Mara',role:'Weapons Specialist',color:0xff9a3c,unlock:'Weapon crafting & missile salvo',
		shout:'Hey! Up here! Clear these aliens out and I can climb down!',
		blocked:'Still too many of them down there! Clear the building first!',
		rescued:'You came! Get me back to your Junkyard and I\'ll set up your weapons bench!',
		down:'Agh—they got me! Give me a few seconds, I\'ll get back up!',
		revive:'I\'m up! Keep moving, I\'m right behind you!',
		saved:'You made it! I\'m a weapons specialist. I can build guns for your rig and keep the resistance armed—but I\'ll need scrap metal, wiring and batteries for the workbench.'
	},
	engineer:{
		name:'Gus',role:'Engineer',color:0xffd24a,unlock:'Alternate legs & chassis',
		shout:'Hey, mech! I\'m stuck up here! Get rid of these things so I can come down!',
		blocked:'Not yet! Those aliens are still crawling all over this place!',
		rescued:'Good timing! Get me back to your Junkyard—I\'ll refit your legs and chassis!',
		down:'Ow! My knee! Give me a minute, I\'ll walk it off!',
		revive:'Right as rain! Let\'s roll!',
		saved:'Thanks for the escort! I\'m an engineer. I can fit alternate legs and chassis onto your mech—but I\'ll need salvaged parts and supplies to build them.'
	},
	scientist:{
		name:'Dr. Voss',role:'Scientist',color:0xcf8cff,unlock:'Crystal infusing',
		shout:'Please—up here! I need help! Drive those aliens away!',
		blocked:'They\'re still surrounding the building! Please clear them out!',
		rescued:'Oh, thank you! Take me to your Junkyard—I can show you how to infuse crystals!',
		down:'The field... it\'s too strong... just a moment...',
		revive:'Recalibrated! I\'m with you!',
		saved:'You saved me! I\'m a scientist. I can infuse alien crystals into your mech to unlock their energy—harvest purple crystals from crystal outcrops around alien bases and from destroyed stronghold cores.'
	}
}

export const parts={
	legs:[
		{name:'Reverse-joint',cost:{},desc:'Lumbering heavy stride · 20% shorter boost cooldown',speed:.74,cooldown:.8,damage:1,ram:18,cap:0},
		{name:'Quadruped',cost:{metal:18,wood:8,wires:8,battery:5},desc:'Fast wheel-strut walker (+20% speed)',speed:1.2,cooldown:1,damage:1,ram:20,cap:2},
		{name:'Tank tracks',cost:{metal:38,wires:12,battery:9},desc:'24% less damage, double ram power, +20 cargo',speed:.8,cooldown:1,damage:.76,ram:38,cap:20},
		{name:'Multi-leg crawler',cost:{metal:28,wires:14,battery:8},desc:'+10% speed and 15% less damage taken',speed:1.1,cooldown:.92,damage:.85,ram:26,cap:4},
		{name:'Hover legs',cost:{metal:40,wires:22,glass:14,battery:12},desc:'Anti-grav hover skirt · +25% speed, glides and +2 cargo',speed:1.25,cooldown:.9,damage:.9,ram:22,cap:2,hover:true}
	],
	chassis:[
		{name:'Scavenger',cost:{},desc:'+8 cargo room and +2 m pickup reach',speed:1,damage:1,rate:1,reach:2,cap:8},
		{name:'Breaker',cost:{metal:26,wood:10,glass:8},desc:'20% less damage taken, +4 cargo room',speed:.9,damage:.8,rate:1,reach:0,cap:4},
		{name:'Dynamo',cost:{metal:34,wires:22,glass:10,battery:14},desc:'18% faster attack & fire rate',speed:1,damage:1,rate:1.18,reach:0,cap:0}
	]
}

export const fieldRepairCost={metal:2,wood:1}
export const yardRepairCost={metal:2}

// Hull, speed, collision radius and contact damage. A starter Hound takes
// five punches. Base defenders scale separately from roaming patrols.
const stats=[
	[102,2.55,.63,9],[72,3.65,.54,7],[310,2.55,.86,16],[50,4.08,.52,7]
]
// Aliens no longer drop crystals; crystals come only from crystal outcrops around bases and destroyed base cores.
export const dropsCrystal=()=>false
const armored=e=>e.k===2||e.k===0&&(!!e.elite||e.tier>=2)
function enemyStats(k,tier,guard){
	const [hp,speed,r,damage]=stats[k]
	const rank=guard?tier:Math.min(2,tier)*.46
	return {max:Math.ceil(hp*(1+.19*rank)),speed:speed+.12*rank,r,damage:damage+Math.floor(1.4*rank)}
}
// Saves live in slots (see saves.js); these helpers read/write the active slot unless another slot is passed.
export function clearSave(slot=getActiveSlot()){try{localStorage.removeItem(slotKey(slot))}catch{}}

const mechSpeed=value=>clamp(Math.round((Number(value)||1)*2)/2,1,10)

export function saved(slot=getActiveSlot()){
	try{
		const data=JSON.parse(localStorage.getItem(slotKey(slot)))
		if(data?.p&&Number.isFinite(data.p.x)&&Number.isFinite(data.p.z))return data
	}catch{}
}

const angle=(x,z)=>Math.atan2(x,z)
const direction=t=>({x:Math.sin(t),z:Math.cos(t)})
const shortAngle=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from))

function overlap(o,u,r){
	const dx=u.x-o.x,dz=u.z-o.z
	if(o.front){
		const {fx,fz}=o.front
		return Math.abs(dx*fz-dz*fx)<r+o.r&&Math.abs(dx*fx+dz*fz)<r+o.rz
	}
	if(o.rect)return Math.abs(dx)<r+o.r&&Math.abs(dz)<r+(o.rz??o.r)
	return dx*dx+dz*dz<(r+o.r)**2
}

function rollYield(kind,careful,rng,fuelCans=4){
	const pick=arr=>arr[Math.floor(rng(0,arr.length))]
	const out=[]
	if(kind==='car'){
		if(careful){
			out.push('gas','metal','metal','wires',rng()<.7?'glass':'metal',rng()<.62?'battery':'wires')
			if(rng()<.2)out.push('gas')
		}else{
			out.push('metal')
			if(rng()<.5)out.push(pick(['metal','wires','glass']))
			if(rng()<.12)out.push('gas')
		}
	}else if(kind==='appliance'){
		if(careful){
			out.push('metal','wires','wood',pick(['battery','glass']),pick(['wires','battery','glass']))
		}else{
			out.push(pick(['metal','wires']))
		}
	}else if(kind==='container'){
		if(careful){
			out.push('metal','metal','metal','wood','wood','wires','battery',pick(['gas','glass','battery']))
		}else{
			out.push('metal','wood',pick(['metal','wires']))
		}
	}else if(kind==='pole'){
		if(careful)out.push('wires','wires','wood')
		else out.push(rng()<.65?'wires':'wood')
	}else if(kind==='lamp'){
		if(careful)out.push('glass','wires','metal')
		else out.push(rng()<.7?'glass':'wires')
	}else if(kind==='tank'){
		// Fuel tankers & oil tanks carry several cans of Gas: careful draining fills the tank, overflow goes to inventory.
		if(careful){
			out.push('gas','gas','gas','metal','metal')
			for(let i=3;i<Math.max(3,fuelCans);i++)out.push('gas')
		}else{
			out.push('metal','metal')
			// Shattering a fuel tank detonates most of it, but a few cans survive the blast.
			for(let i=0;i<Math.max(1,Math.ceil(fuelCans/4));i++)out.push('gas')
		}
	}else if(kind==='station'){
		return Array(careful?Math.max(8,fuelCans):Math.max(2,Math.ceil(fuelCans/4))).fill('gas')
	}else if(kind==='building'){
		out.push('metal','metal','wood','wood','glass','wires')
		if(rng()<.6)out.push('metal','wood')
	}else if(kind==='barricade'){
		out.push(rng()<.55?'wood':'metal')
	}else if(kind==='tree'){
		out.push('wood')
		if(rng()<.45)out.push('wood')
	}
	return out
}

export function simulation(map,emit=()=>{}){
	const rng=random(5106)
	// Transient audio state is neither saved nor sent to peers.
	const bootStride=1.39
	const lastCall=new WeakMap()
	function callOut(e){
		if(p.elapsed-(lastCall.get(e)??-100)<7.5||distance(e,p)>14)return
		lastCall.set(e,p.elapsed)
		emit('sfx',{kind:'alert',arg:e.k,source:e,elite:e.elite})
	}
	const enemies=[],shots=[],loot=[],npcs=[],missiles=[],defenses=[],dropships=[]
	const weather={state:'clear',timer:140,rain:0,clouds:0,flash:0,boltIn:10}
	const WEATHER_STATES=['clear','overcast','rain','storm']
	const WEATHER_TARGET={clear:{rain:0,clouds:0},overcast:{rain:0,clouds:.45},rain:{rain:.65,clouds:.76},storm:{rain:1,clouds:.96}}
	const peers=new Map() // peerId -> remote co-op mech state
	const waypoints=new Map() // ownerId ('self' | peerId) -> {x, z, color, label}
	const recentDeadEids=[]
	let nearby=[],nextSave=0,fullWarnAt=0,gasWarnAt=0
	let nextEid=1,nextLid=1,nextMissileId=1,nextDefId=1,nextShipId=1,hasStarted=false
	let waveClock=0,waveSpawned=0,waveDayAnnounced=0
	let coopRole='none',myPeerId='host',guestSessionId='',netSend=()=>{}
	;(map.structures||[]).forEach((o,i)=>{o.sIdx=i})
	// Mech base HP halved to 50; starts with NO guns, only twin hydraulic fists: arms = [-1, -1]!
	const p={
		x:home.x,z:home.z,r:.743,yaw:yaw+.41,
		arms:[-1,-1], // [leftArm, rightArm], -1 = hydraulic wrecking fist, 0..3 = gun ID
		gunCounts:guns.map(()=>0), // up to 2 assembled copies of each gun (one for each arm!)
		assembled:{legs:[0],chassis:[0],modules:[]},
		equippedMods:[],
		levels:{gun:0,drive:0,armor:0,magnet:0},
		legs:0,chassis:0,heading:yaw+.41,walking:0,gait:0,
		cargo:emptyBag(),stash:emptyBag(),crystals:0,
		fuel:100,maxFuel:100,
		infusions:{weapon:0,drive:0,shield:0,hover:0},energy:false,
		shield:0,shieldMax:0,shieldDelay:0,shieldBreak:0,hp:50,max:50,
		dash:0,cool:0,iframes:0,carryX:0,carryZ:0,
		onFoot:false,hasMech:false,mechX:home.x,mechZ:home.z,mechHeading:yaw+.41,mechYaw:yaw+.41,mechWalk:0,mechGait:0,
		playerHp:100,playerMax:100,playerIframes:0,pistolCool:0,
		recallCool:0,missileCool:0,turretCool:0,turretAim:0,mechDefendCool:0,
		repairing:0,repairDur:0,repairHeal:0,repairCost:null,
		montage:0,montageTick:0,introGreeted:false,cinematic:0,
		rescued:[],blueprints:[],radioSeen:false,cheats:{invincible:false,infiniteFuel:false,mechSpeed:1},
		armTimers:[0,0],punchAnim:[0,0],kickAnim:[0,0],nextPunchSide:0,
		scavengeTarget:null,scavengeProgress:0,scavengeHold:false,aiming:0,
		elapsed:0,kills:0,salvaged:0,walk:0,dead:false
	}

	// Flux shield comes from the equipped Flux shield emitter module (unlocked by crystal infusion).
	const maxShield=()=>p.shieldMax||0
	const SHIELD_HP=40, SHIELD_RESTART=10, SHIELD_REGEN_DELAY=4
	// On-foot survivor, pistol, repair, recall & sentry tuning.
	const PLAYER_MAX=100
	const PLAYER_PISTOL={damage:7,delay:.29,speed:36,range:15,color:0xffe08a}
	const REPAIR_RATE={metal:.12,wires:.075,wood:.06}
	const REPAIR_START_TIME=1.2, REPAIR_TIME_PER_HP=.095
	const TURRET={range:15,delay:.34,damage:8,speed:34,shotLife:15/34}
	const RECALL_COOLDOWN=300
	// On-foot interaction circle around the mech: inside this radius you can board the mech or repair it.
	const MECH_INTERACT_RADIUS=3.8
	// Missile salvo module: aims where the mech is aiming, arcs up and crashes down with an area blast.
	const MISSILE={count:4,cooldown:12,aimDist:16,flight:1.15,stagger:.1,radius:4.8,damage:92,arcRadius:12,arcDamage:55}
	// No ranged aliens (Wardens k=0 / Harriers k=1) spawn in the starter city zone around the Junkyard.
	const STARTER_CITY_RADIUS=140
	// Map/minimap detection: yellow scrap dots (and scanner alien dots) only show within this radius around the mech.
	// The Long-range radar module adds +120 m and the Xeno scanner adds +50 m on top of the 100 m base sensor range.
	const DETECT_BASE=100, DETECT_RADAR_BONUS=120, DETECT_SCANNER_BONUS=50
	function detectionRadius(){
		let r=DETECT_BASE
		if(p.equippedMods.includes('radar'))r+=DETECT_RADAR_BONUS
		if(p.equippedMods.includes('scanner'))r+=DETECT_SCANNER_BONUS
		// Each repaired corner Radio Tower boosts island sensor range by +35 m!
		const onlineTowers=(map.pois||[]).filter(q=>q.type==='tower'&&q.state==='done').length
		r+=onlineTowers*35
		return r
	}

	function syncStats(announce=false,fresh=false){
		for(const slot of ['legs','chassis']){
			const part=parts[slot][p[slot]]
			if(!part||!p.assembled[slot].includes(p[slot])||!p.rescued.includes('engineer')||(part.hover&&!p.infusions.hover))p[slot]=0
		}
		const copies=[...p.gunCounts]
		p.arms=p.arms.map(id=>{
			if(!guns[id]||!p.rescued.includes('weapons')||!(copies[id]>0))return -1
			copies[id]--
			return id
		})
		if(!p.infusions.weapon)p.energy=false
		const previous=p.equippedMods
		p.equippedMods=compatibleModules({...p,equippedMods:previous.filter(k=>p.assembled.modules.includes(k))})
		const has=k=>p.equippedMods.includes(k)
		if(announce){
			const removed=modules.filter(m=>previous.includes(m.key)&&!has(m.key))
			if(removed.length)notify('Unequipped · '+removed.map(m=>m.name).join(', '))
		}
		p.levels=moduleLevels(p.equippedMods)
		const targetMax=50+(has('plating')?25:0)+(has('cage')?30:0)
		// Only new armor supplies fresh hull. Cycling owned gear cannot repair damage.
		if(fresh&&targetMax>p.max)p.hp+=targetMax-p.max
		p.max=targetMax
		p.hp=Math.min(p.hp,p.max)
		const targetFuel=100+(has('tank')?60:0)
		if(fresh&&targetFuel>p.maxFuel)p.fuel+=targetFuel-p.maxFuel
		p.maxFuel=targetFuel
		p.fuel=Math.min(p.fuel,p.maxFuel)
		const targetShield=has('shield')?SHIELD_HP:0
		p.shieldMax=targetShield
		if(!targetShield){p.shield=0;p.shieldBreak=0}
		else p.shield=Math.min(p.shield||0,targetShield)
	}

	function cargoMax(){
		return 18+(parts.legs[p.legs]?.cap||0)+(parts.chassis[p.chassis]?.cap||0)+(p.equippedMods.includes('rig')?14:0)
	}
	function cargoUsed(){
		return bagCount(p.cargo)
	}
	function totalParts(){
		const total=emptyBag()
		for(const k of materialKeys)total[k]=(p.stash[k]||0)+(p.cargo[k]||0)
		return total
	}
	function canAfford(cost,useStashOnly=false){
		if(p.cheats?.freeBuild)return true
		const pool=useStashOnly?p.stash:totalParts()
		return Object.entries(cost||{}).every(([k,n])=>(pool[k]||0)>=n)
	}
	function spendParts(cost,preferCargo=false){
		if(p.cheats?.freeBuild)return true
		if(!canAfford(cost,false))return false
		for(const [k,need] of Object.entries(cost||{})){
			let left=need
			const first=preferCargo?p.cargo:p.stash
			const second=preferCargo?p.stash:p.cargo
			const take=Math.min(first[k]||0,left)
			first[k]-=take;left-=take
			if(left>0)second[k]-=left
		}
		return true
	}

	function canAffordCargo(cost){
		if(p.cheats?.freeBuild)return true
		return Object.entries(cost||{}).every(([k,n])=>(p.cargo[k]||0)>=n)
	}
	function spendCargo(cost){
		if(p.cheats?.freeBuild)return true
		if(!canAffordCargo(cost))return false
		for(const [k,need] of Object.entries(cost||{}))p.cargo[k]=(p.cargo[k]||0)-need
		return true
	}

	// Generators (Windmills) power electricity consumers within POWER_RADIUS (30 m).
	// Allocate complete loads in build order to the nearest generator with spare capacity.
	const grid={capacity:0,used:0,demand:0,offline:0}
	function updatePower(){
		grid.capacity=grid.used=grid.demand=grid.offline=0
		const gens=[]
		for(const d of defenses){
			if(d.dead)continue
			const pw=powerByPiece.get(d.key)||0
			if(pw>0){
				grid.capacity+=pw
				gens.push({d,avail:pw})
			}
		}
		for(const d of defenses){
			const cost=Math.max(0,-powerByPiece.get(d.key)||0)
			if(d.dead){d.powered=false;continue}
			if(cost===0){d.powered=true;continue}
			grid.demand+=cost
			let best=null,bestDist=POWER_RADIUS+.001
			for(const g of gens){
				if(g.avail<cost)continue
				const dist=Math.hypot(d.x-g.d.x,d.z-g.d.z)
				if(dist<=bestDist){bestDist=dist;best=g}
			}
			if(best){
				best.avail-=cost
				d.powered=true
				grid.used+=cost
			}else{
				d.powered=false
				grid.offline++
			}
		}
	}
	const game={
		p,enemies,shots,loot,npcs,peers,map,missiles,grid,dropships,drawbridges,weather,
		// Co-op colour of the LOCAL player's mech (0xRRGGBB while in co-op, null in single-player) — view.js tints the hero with it.
		coopTint:null,hostSlot:1,
		start,tick,interact,setScavengeHold,dropCargo,
		boost,assemble,equipArm,fit,toggleModule,
		infuse,toggleEnergy,repair,refuel,respawn,save,
		exitMech,enterMech,recall,missileSalvo,
		cargoMax,cargoUsed,totalParts,canAfford,guardCount,
		unlocked:key=>p.rescued.includes(key),
		get guestWorld(){return !!guestSessionId},
		get coopRole(){return coopRole},
		setNetSender:fn=>{netSend=fn||(()=>{})},
		setCoopRole:(role,id)=>{coopRole=role||'none';myPeerId=id||'host'},
		near:null,zone:null,night:0,
		available:()=>map.bases.filter(b=>b.active).length
	}
	const notify=title=>emit('message',{title})
	const sharedNotify=title=>{
		notify(title)
		if(coopRole==='host')netSend('notice',{title})
	}
	const sharedDialog=dlg=>{
		emit('dialog',dlg)
		if(coopRole==='host')netSend('dialog',{dialog:dlg})
	}
	const hit=(unit,color,n=6)=>emit('burst',{x:unit.x,z:unit.z,color,n})
	// Combat/squad targets: the driving mech, co-op partner mechs, or the on-foot player (p) once a mech exists.
	const activeMechs=()=>{
		const list=[]
		if(!p.dead&&(!p.onFoot||p.hasMech))list.push(p)
		for(const r of peers.values())if(!r.dead&&!r.onFoot)list.push(r)
		return list.length?list:[p]
	}
	const mechPoint=()=>(p.onFoot&&p.hasMech)?{x:p.mechX,z:p.mechZ}:{x:p.x,z:p.z}
	const mechYawNow=()=>(p.onFoot&&p.hasMech)?p.mechYaw:p.yaw
	const mechHeadingNow=()=>(p.onFoot&&p.hasMech)?p.mechHeading:p.heading
	function cancelRepair(){
		p.repairDur=0;p.repairing=0;p.repairHeal=0;p.repairCost=null
	}
	function repairQuote(){
		const missing=Math.max(0,p.max-p.hp)
		if(!missing)return {missing:0,heal:0,cost:{metal:0,wires:0,wood:0},time:0}
		const pool=p.cargo
		const heal=Math.max(0,Math.min(missing,
			Math.floor((pool.metal||0)/REPAIR_RATE.metal),
			Math.floor((pool.wires||0)/REPAIR_RATE.wires),
			Math.floor((pool.wood||0)/REPAIR_RATE.wood)))
		return {
			missing,heal,
			cost:{metal:Math.ceil(heal*REPAIR_RATE.metal),wires:Math.ceil(heal*REPAIR_RATE.wires),wood:Math.ceil(heal*REPAIR_RATE.wood)},
			time:heal>0?REPAIR_START_TIME+heal*REPAIR_TIME_PER_HP:0
		}
	}
	game.repairQuote=repairQuote
	game.mechDistance=()=>p.hasMech?Math.hypot(p.x-mechPoint().x,p.z-mechPoint().z):Infinity
	game.detectionRadius=detectionRadius
	game.mechInteractRadius=MECH_INTERACT_RADIUS

	// Pour 1 stored Gas can from inventory (cargo first, then Junkyard stash) into the mech's fuel tank (+40 Fuel).
	// Also called silently by the engine when the tank runs dry, so carried Gas auto-refuels the mech.
	function refuel(silent=false){
		if(p.onFoot||p.dead){
			if(!silent)notify('Mech not deployed')
			return false
		}
		if(p.fuel>=p.maxFuel-.5){
			if(!silent)notify('Fuel tank full')
			return false
		}
		const cargoGas=p.cargo.gas||0,stashGas=p.stash.gas||0
		if(cargoGas+stashGas<1){
			if(!silent){
				emit('sfx',{kind:'sputter'})
				notify('No Gas stored · Scavenge cars or fuel tanks')
			}
			return false
		}
		if(cargoGas>=1)p.cargo.gas=cargoGas-1
		else p.stash.gas=stashGas-1
		const before=p.fuel
		p.fuel=Math.min(p.maxFuel,p.fuel+40)
		if(!silent){
			emit('sfx',{kind:'refuel'})
			notify('+'+Math.round(p.fuel-before)+' Fuel'+(p.fuel<p.maxFuel?' · '+(p.cargo.gas||0)+(p.stash.gas||0)+' Gas left':''))
			save()
		}
		return true
	}

	function dropCargo(key){
		if(!materialKeys.includes(key)||(p.cargo[key]||0)<=0)return false
		p.cargo[key]--
		// Jettisoned items stay put where they land (settled): they never magnet back toward the mech.
		dropItem({x:p.x-Math.sin(p.heading)*1.35,z:p.z-Math.cos(p.heading)*1.35},key,1,.25,true)
		emit('sfx',{kind:'ui'})
		save()
		return true
	}

	function unloadCargo(){
		const count=cargoUsed()
		const summary=[],flowItems=[]
		if(count>0){
			for(const k of materialKeys){
				const n=p.cargo[k]||0
				if(n>0){
					for(let j=0;j<Math.min(6,n)&&flowItems.length<24;j++)flowItems.push(k)
					p.stash[k]=(p.stash[k]||0)+n
					p.cargo[k]=0
					summary.push(`+${n} ${materials[k].name}`)
				}
			}
		}
		if(p.fuel<35)p.fuel=35
		if(!count)return false
		emit('sfx',{kind:'unload'})
		emit('unloadFlow',{from:{x:p.x,z:p.z},items:flowItems})
		if(coopRole!=='none'&&flowItems.length)netSend('flow',{kind:'unload',from:{x:+p.x.toFixed(2),z:+p.z.toFixed(2)},items:flowItems.slice(0,12)})
		hit(p,0xffcc55,10)
		notify('Stored '+summary.join(', '))
		save()
		return true
	}

	function save(){
		if(p.montage>0||p.cinematic>0)return false
		// Guest co-op sessions save ONLY the guest's own loadout & inventory under the session key, never overwriting single-player!
		if(guestSessionId||coopRole==='guest'){
			if(!guestSessionId)return false
			try{
				localStorage.setItem('junkmech.coop.guest.'+guestSessionId,JSON.stringify({
					arms:p.arms,gunCounts:p.gunCounts,
					assembled:p.assembled,equippedMods:p.equippedMods,
					legs:p.legs,chassis:p.chassis,
					cargo:p.cargo,stash:p.stash,crystals:p.crystals,
					fuel:p.fuel,maxFuel:p.maxFuel,
					infusions:p.infusions,energy:p.energy,
					shield:p.shield,shieldMax:p.shieldMax,shieldBreak:p.shieldBreak,hp:p.hp,max:p.max,
					onFoot:p.onFoot,hasMech:p.hasMech,mechX:p.mechX,mechZ:p.mechZ,mechHeading:p.mechHeading,mechYaw:p.mechYaw,
					playerHp:p.playerHp,playerMax:p.playerMax,recallCool:p.recallCool,missileCool:p.missileCool||0
				}))
				return true
			}catch{return false}
		}
		try{
			const worldState=(map.destructibles||[]).map(o=>o.dead?[0,o.x,o.z]:[o.hp,o.x,o.z])
			const slot=getActiveSlot()
			localStorage.setItem(slotKey(slot),JSON.stringify({
				slot,savedAt:Date.now(),
				worldSig:map.worldSig||'',
				p:{
					x:p.x,z:p.z,yaw:p.yaw,heading:p.heading,
					arms:p.arms,gunCounts:p.gunCounts,
					assembled:p.assembled,equippedMods:p.equippedMods,
					legs:p.legs,chassis:p.chassis,
					cargo:p.cargo,stash:p.stash,crystals:p.crystals,
					fuel:p.fuel,maxFuel:p.maxFuel,
					infusions:p.infusions,energy:p.energy,
					shield:p.shield,shieldMax:p.shieldMax,shieldBreak:p.shieldBreak,hp:p.hp,max:p.max,
					rescued:p.rescued,blueprints:p.blueprints,radioSeen:p.radioSeen,cheats:p.cheats,
					onFoot:p.onFoot,hasMech:p.hasMech,mechX:p.mechX,mechZ:p.mechZ,mechHeading:p.mechHeading,mechYaw:p.mechYaw,
					playerHp:p.playerHp,playerMax:p.playerMax,recallCool:p.recallCool,missileCool:p.missileCool||0,
					introGreeted:p.introGreeted,
					elapsed:p.elapsed,kills:p.kills,salvaged:p.salvaged,dead:p.dead
				},
				structures:map.structures.map(o=>o.hp),
				clocks:map.bases.map(b=>b.clock),
				worldState,
				loot,
				enemies,
				npcs:npcs.map(n=>({key:n.key,x:n.x,z:n.z,state:n.state,hp:n.hp,downTimer:n.downTimer,alerted:n.alerted,met:n.met,clearedNotice:n.clearedNotice})),
				defenses:defenses.filter(d=>!d.dead).map(d=>({id:d.id,key:d.key,x:d.x,z:d.z,rot:d.rot,hp:d.hp,max:d.max})),
				pois:(map.pois||[]).map(q=>({id:q.id,state:q.state})),
				bridges:drawbridges.map(b=>({id:b.id,lowered:!!b.lowered,bossDefeated:!!b.bossDefeated})),
				yardHqHp:map.workshop?.hp??600,
				yardWallHp:(map.yardWalls||[]).map(w=>w.dead?0:w.hp)
			}))
			return true
		}catch{return false}
	}

	function start(data=null){
		guestSessionId=''
		hasStarted=true
		// Switching slots must clear depleted props before restoring that slot's world.
		for(const o of map.destructibles||[]){
			o.hp=o.max;o.dead=false;o.m.visible=true
			if(o.ruin)o.ruin.visible=false
		}
		enemies.length=0;shots.length=0;missiles.length=0;loot.length=0;npcs.length=0;defenses.length=0;dropships.length=0;recentDeadEids.length=0
		nextEid=1;nextLid=1;nextDefId=1;waveClock=0;waveSpawned=0;waveDayAnnounced=0;game.hqDestroyed=false;game.waveActive=false;game.waveNum=0
		if(map.workshop){map.workshop.hp=map.workshop.max||600;map.workshop.dead=false}
		for(const w of map.yardWalls||[]){w.hp=w.max||180;w.dead=false;if(w.m)w.m.visible=true}
		for(const q of map.pois||[]){q.state='idle';q.timer=0;q.spawned=0}
		for(const b of drawbridges){b.lowered=false;b.open=0;b.bossAlive=false;b.bossDefeated=false;b.powered=false}
		Object.assign(weather,{state:'clear',timer:140,rain:0,clouds:0,flash:0,boltIn:10})
		if(data?.p){
			if(Array.isArray(data.bridges))for(const sb of data.bridges){
				const b=drawbridges.find(x=>x.id===sb.id)
				if(b){
					if(sb.lowered){b.lowered=true;b.open=1}
					if(sb.bossDefeated||sb.lowered)b.bossDefeated=true
				}
			}
			if(Array.isArray(data.pois))for(const sp of data.pois){
				const q=(map.pois||[]).find(x=>x.id===sp.id)
				if(q&&sp.state==='done'){q.state='done';q.timer=0}
			}
			if(map.workshop&&Number.isFinite(data.yardHqHp)){map.workshop.hp=Math.max(1,Math.min(map.workshop.max||600,data.yardHqHp));map.workshop.dead=false}
			if(Array.isArray(data.yardWallHp))(map.yardWalls||[]).forEach((w,i)=>{
				const h=data.yardWallHp[i]
				if(Number.isFinite(h)){w.hp=Math.max(0,Math.min(w.max||180,h));w.dead=w.hp<=0;if(w.m)w.m.visible=!w.dead}
			})
			if(Array.isArray(data.defenses))for(const d of data.defenses){
				const def=basePieces.find(bp=>bp.key===d.key)
				if(!def)continue
				const id=d.id||nextDefId++
				if(id>=nextDefId)nextDefId=id+1
				defenses.push({id,key:def.key,x:d.x,z:d.z,rot:d.rot||0,hp:d.hp??def.hp,max:d.max??def.hp,r:def.r,open:0,aim:0,cool:0,dead:false})
			}
		}
		updatePower()
		if(!data?.p){
			for(const o of map.structures||[]){o.dead=false;o.hp=o.max}
			for(const b of map.bases){syncBase(b,map.bases);b.clock=4}
		}
		if(data&&typeof data==='object'&&data.p){
			const dp=data.p
			const migratedCounts=guns.map((_,i)=>Array.isArray(dp.gunCounts)?(dp.gunCounts[i]||0):0)
			if(!dp.gunCounts&&Array.isArray(dp.assembled?.guns)){
				for(const gId of dp.assembled.guns)if(guns[gId])migratedCounts[gId]=Math.max(1,migratedCounts[gId])
			}
			const migratedArms=Array.isArray(dp.arms)&&dp.arms.length===2
				?[...dp.arms]
				:[-1,Number.isInteger(dp.weapon)&&migratedCounts[dp.weapon]>0?dp.weapon:-1]
			const cleanBag=src=>{
				const b=emptyBag()
				for(const k of materialKeys)b[k]=src?.[k]||0
				return b
			}
			Object.assign(p,{
				x:dp.x??home.x,z:dp.z??home.z,
				yaw:dp.yaw??yaw+.41,heading:dp.heading??dp.yaw??yaw+.41,
				arms:migratedArms,
				gunCounts:migratedCounts,
				legs:dp.legs??0,chassis:dp.chassis??0,
				assembled:{
					legs:[...(dp.assembled?.legs||[0])],
					chassis:[...(dp.assembled?.chassis||[0])],
					modules:[...(dp.assembled?.modules||[])]
				},
				equippedMods:[...(dp.equippedMods||[])],
				stash:cleanBag(dp.stash),
				cargo:cleanBag(dp.cargo),
				crystals:dp.crystals||0,
				fuel:dp.fuel??100,maxFuel:dp.maxFuel??100,
				infusions:{weapon:0,drive:0,shield:0,hover:0,...(dp.infusions||{})},
				energy:!!dp.energy,
				shield:dp.shield||0,shieldMax:0,shieldDelay:0,shieldBreak:dp.shieldBreak||0,
				hp:dp.hp??50,max:dp.max??50,
				rescued:[...(dp.rescued||[])],blueprints:[...(dp.blueprints||[])],radioSeen:!!dp.radioSeen,cheats:{invincible:false,infiniteFuel:false,...(dp.cheats||{}),mechSpeed:mechSpeed(dp.cheats?.mechSpeed)},
				hasMech:dp.hasMech??!dp.onFoot,
				mechX:dp.mechX??dp.x??home.x,mechZ:dp.mechZ??dp.z??home.z,
				mechHeading:dp.mechHeading??dp.heading??dp.yaw??yaw+.41,mechYaw:dp.mechYaw??dp.yaw??dp.heading??yaw+.41,
				mechWalk:0,mechGait:0,
				playerHp:dp.playerHp??PLAYER_MAX,playerMax:dp.playerMax??PLAYER_MAX,playerIframes:0,pistolCool:0,
				recallCool:dp.recallCool||0,missileCool:dp.missileCool||0,turretCool:0,turretAim:0,mechDefendCool:0,
				repairing:0,repairDur:0,repairHeal:0,repairCost:null,
				onFoot:!!dp.onFoot,montage:0,montageTick:0,introGreeted:!!dp.introGreeted,cinematic:0,
				elapsed:dp.elapsed||0,kills:dp.kills||0,salvaged:dp.salvaged||0,dead:!!dp.dead,
				walking:0,gait:0,cool:0,dash:0,carryX:0,carryZ:0,iframes:1.5,walk:0,
				armTimers:[0,0],punchAnim:[0,0],kickAnim:[0,0],nextPunchSide:0,
				scavengeTarget:null,scavengeProgress:0,scavengeHold:false
			})
			p.r=p.onFoot?.34:.743
			syncStats()
			if(p.shieldMax>0){
				p.shield=dp.shield!=null?Math.max(0,Math.min(p.shieldMax,dp.shield)):p.shieldMax
				if(p.shieldBreak>0&&p.shield>0)p.shieldBreak=0
			}
			if(dp.hp!=null)p.hp=Math.min(p.max,dp.hp)
			// Only apply per-index worldState when the destructible layout matches (older saves with shifted indices
			// would otherwise move dead props - like trees - into the Junkyard). Mismatches start with a fresh world.
			const worldState=map.worldSig&&data.worldSig===map.worldSig?data.worldState:null
			;(map.destructibles||[]).forEach((o,i)=>{
				const st=worldState?.[i]
				if(st){
					const [hp,ox,oz]=st
					if(Number.isFinite(ox)&&Number.isFinite(oz)&&(ox!==o.x||oz!==o.z)){
						o.x=ox;o.z=oz;o.m.position.set(ox,elevation(ox,oz),oz)
					}
					o.hp=hp
					o.dead=hp<=0
					if(o.dead)map.destroyProp?.(o)
				}
			})
			// Once a mech exists the Junkyard intro piles are gone for good (on foot or driving).
			if(p.hasMech)for(const o of map.introPiles||[]){o.dead=true;o.hp=0;o.m.visible=false}
			map.structures.forEach((o,i)=>{
				const prev=data.structures?.[i]??o.max
				o.hp=Math.min(o.max,prev);o.dead=o.hp<=0
			})
			for(const b of map.bases){syncBase(b,map.bases);b.clock=data.clocks?.[b.id]??4}
			for(const l of data.loot||[]){
				const lid=l.lid||nextLid++
				if(lid>=nextLid)nextLid=lid+1
				loot.push({...l,lid})
			}
			for(const e of (data.enemies||[]).filter(x=>!x.dead)){
				const eid=e.eid||nextEid++
				if(eid>=nextEid)nextEid=eid+1
				const next=e.boss?{max:e.max||520,speed:e.speed||2.75,r:e.r||1.15,damage:e.damage||20}:enemyStats(e.k,e.tier||0,e.baseId>=0)
				const restored={...e,eid,...next,hp:next.max*clamp(e.hp/(e.max||next.max),0,1)}
				// Older saves can have an entire garrison pinned to, or inside, the Nexus.
				const post=map.bases[e.baseId]
				if(post?.boss&&post.shield&&distance(post,e)<baseRadius(post)+1.5){
					const a=angle(e.x-post.x,e.z-post.z)
					restored.x=post.x+Math.sin(a)*(baseRadius(post)+4)
					restored.z=post.z+Math.cos(a)*(baseRadius(post)+4)
				}
				enemies.push(restored)
			}
			npcs.length=0
			if(Array.isArray(data.npcs))for(const s of data.npcs)if(s&&survivorRoles[s.key]&&siteByKey(s.key))npcs.push(makeNpc(s.key,s))
			for(const k of Object.keys(survivorRoles))if(!npcs.some(n=>n.key===k)&&!p.rescued.includes(k)&&siteByKey(k))npcs.push(makeNpc(k))
			for(const n of npcs)if(n.state==='stranded')ensureGuards(n.site)
		}else{
			// Start ON FOOT in the Junkyard with no mech: scavenge the intro piles to build the first rig!
			Object.assign(p,{
				x:home.x+.8,z:home.z+4.2,yaw:yaw+.41,heading:yaw+.41,
				arms:[-1,-1],gunCounts:guns.map(()=>0),
				assembled:{legs:[0],chassis:[0],modules:[]},equippedMods:[],
				cargo:emptyBag(),stash:emptyBag(),crystals:0,
				infusions:{weapon:0,drive:0,shield:0,hover:0},energy:false,shield:0,shieldMax:0,shieldDelay:0,shieldBreak:0,
				legs:0,chassis:0,walking:0,gait:0,
				hp:50,max:50,fuel:100,
				onFoot:true,hasMech:false,mechX:home.x,mechZ:home.z,mechHeading:yaw+.41,mechYaw:yaw+.41,mechWalk:0,mechGait:0,
				playerHp:PLAYER_MAX,playerMax:PLAYER_MAX,playerIframes:0,pistolCool:0,
				recallCool:0,missileCool:0,turretCool:0,turretAim:0,mechDefendCool:0,
				repairing:0,repairDur:0,repairHeal:0,repairCost:null,
				montage:0,montageTick:0,introGreeted:false,cineHold:false,cinematic:.0001,r:.34,
				rescued:[],radioSeen:false,carryX:0,carryZ:0,
				cheats:{invincible:false,infiniteFuel:false,mechSpeed:1},
				elapsed:0,kills:0,salvaged:0,dead:false,walk:0,
				armTimers:[0,0],punchAnim:[0,0],kickAnim:[0,0],nextPunchSide:0,
				scavengeTarget:null,scavengeProgress:0,scavengeHold:false
			})
			for(const o of map.introPiles||[]){o.dead=false;o.hp=o.max;o.m.visible=true}
			syncStats()
			npcs.length=0
			for(const k of Object.keys(survivorRoles))if(siteByKey(k))npcs.push(makeNpc(k))
			for(const n of npcs)ensureGuards(n.site)
			for(const [x,z,k] of [[5,-3,3],[-7.5,2.8,3],[1.8,-6.5,3],[9.5,5.5,1],[3.5,21,1],[14,-14,2]])spawn(x,z,k)
			for(const b of map.bases){
				for(let i=0;i<10+b.tier*2;i++)reinforce(b,i*2.39996)
			}
			// The far docks lie outside the inland patrol spawn square.
			for(const [x,z,k] of [[472,27,1],[484,66,3],[498,34,2],[522,46,3],[505,17,0],[459,42,1]])spawn(x,z,k)
			// Populate patrols across the island
			for(let i=0;i<550;i++){
				const span=i<125?180:580
				const x=rng(-span,span),z=rng(-span,span)
				if(Math.hypot(x,z)>21)spawn(x,z,Math.floor(rng(0,4)))
			}
		}
		// Spawn a Boss Alien guarding the south approach of each raised Drawbridge (never respawns once defeated!).
		if(map.bases?.length)for(const b of drawbridges){
			if(b.lowered||b.bossDefeated||enemies.some(e=>!e.dead&&e.bridgeId===b.id))continue
			enemies.push({
				eid:nextEid++,x:b.x,z:b.z+23,k:2,tier:3,elite:true,boss:true,baseId:-1,bridgeId:b.id,
				hp:520,max:520,speed:2.75,r:1.15,damage:20,t:rng(0,TAU),yaw:0,reload:1.6,flash:0,stun:0
			})
		}
		updateNear()
		save()
	}

	function reinforce(b,theta){
		if(!b.active)return false
		for(let i=0;i<9;i++){
			const a=theta+i*.551
			const r=baseRadius(b)+rng(2.45,10.4)
			const x=b.x+Math.sin(a)*r,z=b.z+Math.cos(a)*r
			if(Math.hypot(p.x-x,p.z-z)<8||enemies.some(e=>Math.hypot(x-e.x,z-e.z)<2.12))continue
			if(spawn(x,z,Math.floor(rng(0,4)),b))return true
		}
		return false
	}

	function spawn(x,z,k,base=null){
		// Starter zone around the Junkyard is a no-ranged-alien zone: random Wardens (k=0) / Harriers (k=1) become Hounds.
		if(!base&&k<2&&distance(home,{x,z})<STARTER_CITY_RADIUS)k=3
		// Give a fresh frame room to collect a radio and armor before the first heavy.
		if(!base&&k===2&&distance(home,{x,z})<36)k=3

		if(inYard(x,z)||(!base&&map.bases.some(b=>distance(b,{x,z})<baseRadius(b)+12.4)))return false
		const tier=base?.tier??(Math.hypot(x,z)>280?2:Math.hypot(x,z)>140?1:0)
		const {max:hp,speed,r,damage}=enemyStats(k,tier,!!base)
		// Heavy Crushers and Tier 2+ patrols are armored elites.
		const elite=k===2||tier>=2
		if(inland(x,z)<3||distance(home,{x,z})<8||map.blocks.some(ob=>!ob.dead&&Math.abs(ob.x-x)<13&&Math.abs(ob.z-z)<13&&overlap(ob,{x,z},r)))return
		enemies.push({eid:nextEid++,x,z,k,tier,elite,baseId:base?.id??-1,hp,max:hp,speed,r,damage,t:rng(0,TAU),yaw:rng(0,TAU),reload:rng(.57,2),flash:0,stun:0})
		return true
	}

	const rescueSites=map.rescueSites||[]
	const siteByKey=key=>rescueSites.find(s=>s.key===key)

	// Rescued survivors stay at the Junkyard, standing around the pad and workshop.
	const SAVED_SPOTS={
		weapons:{x:home.x+3.8,z:home.z+2.0,heading:-.95},
		engineer:{x:home.x-3.4,z:home.z+2.5,heading:.62},
		scientist:{x:home.x+3.6,z:home.z-2.2,heading:-.55}
	}
	function placeSavedNPC(n){
		const s=SAVED_SPOTS[n.key]||{x:home.x+1.2,z:home.z+3.2,heading:0}
		n.x=s.x;n.z=s.z;n.heading=s.heading;n.tx=s.x;n.tz=s.z
		n.hp=n.maxHp;n.downTimer=0;n.downMax=7;n.moving=0;n.wiggle=0
	}
	function makeNpc(key,data){
		const site=siteByKey(key)
		const n={key,site,r:.34,x:site.roofX??site.x,z:site.roofZ??site.z,roofY:site.roofY??0,state:'stranded',heading:site.facing??0,hp:30,maxHp:30,downTimer:0,downMax:7,alerted:false,met:false,clearedNotice:false,wiggle:0,moving:0}
		if(data)Object.assign(n,{x:data.x??n.x,z:data.z??n.z,state:data.state||'stranded',hp:data.hp??n.hp,downTimer:data.downTimer||0,alerted:!!data.alerted,met:!!data.met,clearedNotice:!!data.clearedNotice})
		if(n.state==='saved')placeSavedNPC(n)
		return n
	}

	function guardCount(key){
		let count=0
		for(const e of enemies)if(!e.dead&&e.site===key)count++
		return count
	}

	function ensureGuards(site){
		if(guardCount(site.key))return
		const kinds=site.key==='weapons'?[3,3,3,3]:[3,3,1,0,3,1]
		for(let i=0;i<kinds.length;i++){
			const k=kinds[i],[hp,speed,r,damage]=stats[k]
			for(let tries=0;tries<10;tries++){
				const a=i*TAU/kinds.length+rng(-.32,.32)+tries*.7
				const rad=site.r+2.5+rng(0,3.1)+tries*.5
				const x=site.x+Math.sin(a)*rad,z=site.z+Math.cos(a)*rad
				if(inYard(x,z)||inland(x,z)<4||distance(home,{x,z})<7)continue
				if(enemies.some(e=>!e.dead&&Math.hypot(e.x-x,e.z-z)<1.8))continue
				if(map.blocks.some(ob=>!ob.dead&&overlap(ob,{x,z},ob.rect?1.3:1.5)))continue
				enemies.push({eid:nextEid++,x,z,k,tier:0,elite:false,baseId:-1,site:site.key,phase:rng(0,TAU),hp,max:hp,speed,r,damage,t:rng(0,TAU),yaw:a+Math.PI,reload:rng(.57,2),flash:0,stun:0})
				break
			}
		}
	}

	const followers=[]
	function knockNPC(n){
		if(n.state!=='follow')return
		const info=survivorRoles[n.key]
		n.state='down';n.hp=0;n.downTimer=n.downMax=7;n.wiggle=0;n.moving=0
		emit('sfx',{kind:'knock'})
		hit(n,0xff5b3d,7)
		sharedDialog({speaker:info.name,role:info.role,text:info.down,tone:'alert'})
		sharedNotify(info.name+' is down! Back them up for '+Math.round(n.downMax)+'s.')
	}
	function damageNPC(n,dmg){
		if(n.state!=='follow')return
		n.hp-=dmg
		if(n.hp<=0){knockNPC(n);return}
		hit(n,0xff5b3d,3)
	}
	function saveNPC(n){
		const info=survivorRoles[n.key]
		n.state='saved';n.hp=n.maxHp;n.downTimer=0;n.moving=0
		placeSavedNPC(n)
		if(!p.rescued.includes(n.key))p.rescued.push(n.key)
		emit('sfx',{kind:'rescue'})
		hit(n,0xffe27a,14)
		hit(p,0xffe27a,12)
		sharedDialog({speaker:info.name,role:info.role,text:info.saved,tone:'thanks'})
		sharedNotify(info.unlock+' unlocked at the Junkyard · '+info.name+' is waiting there!')
		updateNear();save()
	}
	function tryRescue(site,rescuerId='host'){
		if(coopRole==='guest'){
			netSend('rescue',{key:site.key})
			return
		}
		const n=npcs.find(q=>q.key===site.key)
		if(!n||n.state!=='stranded')return
		const info=survivorRoles[n.key],guards=guardCount(site.key)
		if(guards>0){
			emit('sfx',{kind:'full'})
			sharedDialog({speaker:info.name,role:info.role,text:info.blocked,tone:'shout'})
			sharedNotify(guards+' aliens still surround the building!')
			return
		}
		const rescuer=rescuerId!=='host'&&peers.get(rescuerId)?peers.get(rescuerId):p
		const a=Math.atan2(rescuer.x-site.x,rescuer.z-site.z)
		n.x=site.x+Math.sin(a)*(site.r+1.35);n.z=site.z+Math.cos(a)*(site.r+1.35)
		n.state='follow';n.escortId=rescuerId;n.heading=a;n.hp=n.maxHp;n.wiggle=0
		emit('sfx',{kind:'fit'})
		hit(n,0xffd166,10)
		sharedDialog({speaker:info.name,role:info.role,text:info.rescued,tone:'shout'})
		sharedNotify(info.name+' is following · escort them to the Junkyard')
		updateNear()
	}

	function tickNPCs(dt){
		const radio=p.equippedMods.includes('radio')
		if(radio&&!p.radioSeen){
			p.radioSeen=true
			if(npcs.some(n=>n.state!=='saved')){
				emit('sfx',{kind:'radio'})
				emit('dialog',{speaker:'RADIO',role:'DISTRESS SIGNALS',text:'Survivor beacons detected. Follow the edge arrows and bring them to the Junkyard alive!',tone:'radio'})
			}
		}
		if(coopRole==='guest'){
			game.followers=npcs.filter(n=>n.state==='follow')
			return
		}
		const squad=activeMechs()
		followers.length=0
		for(const n of npcs){
			const info=survivorRoles[n.key],site=n.site
			if(!info||!site||n.state==='saved')continue
			let lead=n.escortId&&n.escortId!=='host'&&peers.get(n.escortId)&&!peers.get(n.escortId).dead
				?peers.get(n.escortId)
				:null
			if(!lead){
				let bestD=1e9
				for(const m of squad){
					const dm=Math.hypot(m.x-n.x,m.z-n.z)
					if(dm<bestD){bestD=dm;lead=m}
				}
			}
			const dp=Math.hypot(lead.x-n.x,lead.z-n.z)
			const localDp=Math.hypot(p.x-n.x,p.z-n.z)
			if(n.state==='stranded'){
				if(radio&&!n.alerted&&localDp<62){
					n.alerted=true
					emit('sfx',{kind:'radio'})
					emit('dialog',{speaker:'RADIO',role:'DISTRESS SIGNAL',text:info.role+' '+info.name+' is trapped on a roof nearby. Follow the arrow!',tone:'radio'})
				}
				if(!n.met&&dp<16){
					n.met=true
					n.heading=Math.atan2(lead.x-site.x,lead.z-site.z)
					sharedDialog({speaker:info.name,role:info.role,text:info.shout,tone:'shout'})
				}
				if((n.met||dp<22)&&!n.clearedNotice&&guardCount(site.key)===0){
					n.clearedNotice=true
					const leadId=lead?.isPeer?lead.id:'host'
					tryRescue(site,leadId)
				}
				continue
			}
			if(n.state==='down'){
				n.downTimer-=dt
				if(n.downTimer<=0){
					n.state='follow';n.hp=n.maxHp
					emit('sfx',{kind:'ui'})
					sharedDialog({speaker:info.name,role:info.role,text:info.revive,tone:'shout'})
					sharedNotify(info.name+' is back up!')
				}
				continue
			}
			// state 'follow'
			followers.push(n)
			if(distance(home,n)<4.25){saveNPC(n);continue}
			if(dp>2.15){
				if(dp>32){
					n.x=lead.x-Math.sin(lead.heading||0)*3;n.z=lead.z-Math.cos(lead.heading||0)*3
				}else{
					let dx=lead.x-n.x,dz=lead.z-n.z
					const dist=Math.hypot(dx,dz)||1
					dx/=dist;dz/=dist
					const speed=dp>9?6.9:6.1
					const beforeX=n.x,beforeZ=n.z
					move(n,dx*speed*dt,dz*speed*dt)
					if(Math.hypot(n.x-beforeX,n.z-beforeZ)<speed*dt*.35){
						n.wiggle-=dt
						if(n.wiggle<=0){
							n.wiggle=.45
							const side=n.wiggleSide?n.wiggleSide*-1:1
							n.wiggleSide=-side
							move(n,-dz*side*speed*dt,dx*side*speed*dt)
						}
					}
				}
				n.heading=Math.atan2(lead.x-n.x,lead.z-n.z)
				n.moving=1
			}else{
				n.moving=0
				n.heading=Math.atan2(lead.x-n.x,lead.z-n.z)
			}
		}
		game.followers=followers
	}

	function scavengeReach(){
		return 2.05+(p.equippedMods.includes('rig')?1.5:0)
	}

	function updateNear(){
		game.zone=map.bases.find(b=>b.active&&distance(p,b)<baseRadius(b)+21.4)??null
		nearby=map.blocks.filter(o=>!o.dead&&Math.abs(o.x-p.x)<32&&Math.abs(o.z-p.z)<32)
		game.near=distance(home,p)<2.92?home:null
		if(!game.near){
			for(const n of npcs){
				if(n.state!=='stranded'||!n.site?.rescue)continue
				if(Math.hypot(p.x-n.site.x,p.z-n.site.z)<n.site.r+3.0){game.near=n.site;break}
			}
		}
		if(!game.near&&p.hasMech){
			for(const q of map.pois||[]){
				if(q.state==='done')continue
				if(Math.hypot(p.x-q.x,p.z-q.z)<(q.r||4)+3.4){game.near=q;break}
			}
		}
		let best=null
		const reach=scavengeReach()
		for(const o of nearby){
			if(o.scavenge&&(!o.yardJunk||p.hasMech)&&distance(o,p)<o.r+reach&&(!best||distance(o,p)<distance(best,p)))best=o
		}
		// Wrecks right beside the pad take priority over the Workshop prompt.
		if(best&&(!game.near||game.near===home))game.near=best
	}

	function move(u,x,z){
		const oldX=u.x,oldZ=u.z
		for(let i=0;i<2;i++){
			const axis=i?'z':'x',change=i?z:x
			if(!change)continue
			u[axis]+=change
			for(const o of nearby){
				if(o.dead||!overlap(o,u,u.r))continue
				if(u===p&&(p.dash>0||p.legs===2)&&o.hp&&!o.base&&o.hp<=34){
					damage(o,40)
					if(o.dead)continue
				}
				if(o.front){
					// Resolve along the shallowest local axis so movement slides along a curved street's facade.
					const {fx,fz}=o.front,dx=u.x-o.x,dz=u.z-o.z
					const a=dx*fz-dz*fx,b=dx*fx+dz*fz
					const side=o.r+u.r-Math.abs(a),face=o.rz+u.r-Math.abs(b)
					if(side<face){
						const shift=(Math.sign(a)||1)*(side+.001)
						u.x+=fz*shift;u.z-=fx*shift
					}else{
						const shift=(Math.sign(b)||1)*(face+.001)
						u.x+=fx*shift;u.z+=fz*shift
					}
					continue
				}
				const offset=i?u.x-o.x:u.z-o.z
				const limit=o.rect?(i?o.rz??o.r:o.r)+u.r:Math.sqrt(Math.max(0,(u.r+o.r)**2-offset**2))
				const sign=Math.sign(u[axis]-change-o[axis])||-Math.sign(change)
				u[axis]=o[axis]+sign*(limit+.001)
			}
		}
		for(const b of map.bases)if(b.shield){
			const dx=u.x-b.x,dz=u.z-b.z,min=baseRadius(b)+u.r+.033
			if(dx*dx+dz*dz<min*min){
				const f=min/(Math.hypot(dx,dz)||1)
				u.x=b.x+dx*f;u.z=b.z+dz*f
			}
		}
		for(const d of defenses){
			if(d.dead)continue
			if(d.key==='gate'&&(u===p||u.isPeer||u.site||u.state==='follow'))continue
			const dx=u.x-d.x,dz=u.z-d.z
			if(d.key==='barrier'||d.key==='spikes'){
				const c=Math.cos(-(d.rot||0)),s=Math.sin(-(d.rot||0))
				const lx=dx*c-dz*s,lz=dx*s+dz*c
				const hw=(d.key==='spikes'?1.5:3.0)+u.r,hd=(d.key==='spikes'?.55:.45)+u.r
				if(Math.abs(lx)<hw&&Math.abs(lz)<hd){
					const ox=hw-Math.abs(lx),oz=hd-Math.abs(lz)
					let nlx=lx,nlz=lz
					if(ox<oz)nlx=Math.sign(lx||1)*hw
					else nlz=Math.sign(lz||1)*hd
					const c2=Math.cos(d.rot||0),s2=Math.sin(d.rot||0)
					u.x=d.x+nlx*c2-nlz*s2;u.z=d.z+nlx*s2+nlz*c2
				}
			}else{
				const min=d.r+u.r
				if(dx*dx+dz*dz<min*min){
					const f=min/(Math.hypot(dx,dz)||1)
					u.x=d.x+dx*f;u.z=d.z+dz*f
				}
			}
		}
		if(inland(u.x,u.z)<u.r+.116){u.x=oldX;u.z=oldZ}
	}

	// Prevent aliens from occupying the same space as the mech (or on-foot survivor / parked mech).
	// Keeps aliens outside ur + e.r + .06 so they can never get stuck underfoot where punches/guns whiff,
	// while still staying within melee bite range (ur + e.r + .14).
	function separateAlienFrom(e,unit,ur,canPushUnit=false){
		const min=ur+e.r+.06
		let dx=e.x-unit.x,dz=e.z-unit.z
		let d=Math.hypot(dx,dz)
		if(d>=min)return
		let nx,nz
		if(d>.0001){nx=dx/d;nz=dz/d}
		else{
			const a=(e.yaw??0)+Math.PI
			nx=Math.sin(a);nz=Math.cos(a)
		}
		const gap=min-d
		move(e,nx*gap,nz*gap)
		// If the alien is wedged against a building/wall/shoreline, slide the player/mech out by the remainder.
		if(canPushUnit){
			dx=e.x-unit.x;dz=e.z-unit.z
			d=Math.hypot(dx,dz)
			if(d<min){
				const rem=min-d
				if(d>.0001){nx=dx/d;nz=dz/d}
				move(unit,-nx*rem,-nz*rem)
			}
		}
	}

	// Scale displacement only. At high multipliers, keep each collision check
	// closer than a mech radius so even a boosted dash hits narrow obstacles.
	function drive(x,z){
		const factor=p.cheats?.mechSpeed??1
		if(factor===1)return move(p,x,z)
		const n=Math.max(1,Math.ceil(Math.hypot(x,z)*factor/.6))
		for(let i=0;i<n;i++)move(p,x*factor/n,z*factor/n)
	}

	function canSiphonWhenFull(item){
		return item?.propKind==='vein'||p.fuel<p.maxFuel-.5&&(item?.propKind==='car'||item?.propKind==='tank'||item?.propKind==='station')
	}

	function setScavengeHold(active){
		p.scavengeHold=active
		if(active&&game.near&&game.near!==home&&!game.near.dead){
			if(cargoUsed()>=cargoMax()&&!canSiphonWhenFull(game.near)){
				emit('sfx',{kind:'full'})
				notify('Cargo full · Drop off at Junkyard')
				return
			}
			if(p.scavengeTarget!==game.near){
				p.scavengeTarget=game.near
				p.scavengeProgress=0
			}
		}
	}

	function interact(){
		// On foot beside a damaged mech: the context action repairs it (uses whatever resources are available).
		if(p.onFoot&&p.hasMech&&p.hp<p.max&&Math.hypot(p.x-p.mechX,p.z-p.mechZ)<=MECH_INTERACT_RADIUS){repair();return}
		const item=game.near
		if(!item){notify(p.onFoot?(p.hasMech?'Move closer to a wreck to scavenge':'Walk to one of the Junkyard scrap piles to scavenge parts'):'Move closer to a wreck to scavenge');return}
		if(item===home){
			if(p.onFoot&&!p.hasMech){startMechBuild();return}
			if(p.onFoot&&p.hasMech){unloadCargo();return}
			unloadCargo()
			emit('garage')
			return
		}
		if(item.rescue){tryRescue(item);return}
		if(item.poi){interactPOI(item);return}
		if(item.dead)return
		if(!p.onFoot&&cargoUsed()>=cargoMax()&&!canSiphonWhenFull(item)){
			emit('sfx',{kind:'full'})
			notify('Cargo full · Drop off at Junkyard')
			return
		}
		p.scavengeTarget=item
		p.scavengeHold=true
	}

	function callDropship(x,z,specs){
		if(!specs||!specs.length)return null
		const a=rng(0,TAU)
		const ship={
			id:nextShipId++,x:+x.toFixed(2),z:+z.toFixed(2),
			dirX:Math.sin(a),dirZ:Math.cos(a),
			t:0,dropAt:1.3,dur:2.65,dropped:false,
			specs
		}
		dropships.push(ship)
		emit('sfx',{kind:'alert',arg:2,source:ship})
		return ship
	}
	function tickDropships(dt){
		for(let i=dropships.length-1;i>=0;i--){
			const sh=dropships[i]
			sh.t+=dt
			if(!sh.dropped&&sh.t>=sh.dropAt){
				sh.dropped=true
				hit(sh,0xd56cff,22)
				emit('sfx',{kind:'crystal',source:sh})
				if(coopRole!=='guest'){
					for(const sp of sh.specs){
						const a=rng(0,TAU),rad=rng(.8,2.6)
						let ex=sh.x+Math.sin(a)*rad,ez=sh.z+Math.cos(a)*rad
						if(inland(ex,ez)<2){ex=sh.x;ez=sh.z}
						const {max:hp,speed,r,damage:dmg}=enemyStats(sp.k,sp.tier,false)
						enemies.push({
							eid:nextEid++,x:ex,z:ez,k:sp.k,tier:sp.tier,elite:sp.k===2||sp.tier>=2,
							baseId:-1,poiId:sp.poiId,raider:!!sp.raider,
							hp,max:hp,speed,r,damage:dmg,t:rng(0,TAU),
							yaw:angle(p.x-ex,p.z-ez),reload:rng(.8,1.9),flash:0,stun:0
						})
					}
				}
			}
			if(sh.t>=sh.dur)dropships.splice(i,1)
		}
	}

	function poiAliensLeft(poi){
		let n=0
		for(const e of enemies)if(!e.dead&&e.poiId===poi.id)n++
		for(const sh of dropships)if(!sh.dropped)for(const sp of sh.specs)if(sp.poiId===poi.id)n++
		return n
	}
	function makePOIAlienSpec(poi,tierBoost=0){
		const tier=Math.min(3,(poi.tier||1)+tierBoost)
		const k=tier>=2&&rng()<.22?2:rng()<.32?0:rng()<.45?1:3
		return {k,tier,poiId:poi.id}
	}
	function dropPOISquad(poi,count){
		if(count<=0)return
		const a=rng(0,TAU),rad=rng(14,21)
		let rx=poi.x+Math.sin(a)*rad,rz=poi.z+Math.cos(a)*rad
		if(inland(rx,rz)<3){rx=poi.x+Math.sin(a)*8;rz=poi.z+Math.cos(a)*8}
		if(inland(rx,rz)<2){rx=poi.x;rz=poi.z}
		const specs=[]
		for(let i=0;i<count;i++)specs.push(makePOIAlienSpec(poi))
		callDropship(rx,rz,specs)
	}
	function completePOI(poi){
		if(poi.state==='done')return
		poi.state='done';poi.timer=0
		const bpKey=poi.blueprint
		const bp=BLUEPRINTS[bpKey]
		if(bpKey&&!p.blueprints.includes(bpKey))p.blueprints.push(bpKey)
		// Grant bonus reward directly into stash/crystals so it's never lost if cargo is full.
		for(const [k,n] of Object.entries(poi.reward||{})){
			if(k==='crystals')p.crystals+=n
			else if(materialKeys.includes(k))p.stash[k]=(p.stash[k]||0)+n
		}
		hit(poi,0x7affb2,26)
		emit('sfx',{kind:'rescue'})
		const title=bp?`BLUEPRINT: ${bp.name}`:`${poi.name} Complete`
		const msg=bp?`${poi.name} secured! Unlocked ${bp.unlocks} at the Junkyard workbench.`:`${poi.name} secured!`
		sharedNotify(title+' · '+(bp?bp.unlocks:'Secured'))
		emit('dialog',{speaker:title,role:poi.name,color:0x63fff0,text:msg})
		updateNear();save()
	}
	function interactPOI(poi){
		if(!poi||poi.state==='done')return
		if(poi.state==='active'){
			if(poi.holdTime>0&&poi.timer>0){
				notify(`${poi.name}: Hold out (${Math.ceil(poi.timer)}s left)`)
			}else{
				const left=poiAliensLeft(poi)
				if(left>0)notify(`${poi.name}: Clear ${left} remaining alien${left===1?'':'s'}`)
				else completePOI(poi)
			}
			return
		}
		// Idle POI: repairs strictly pull from mech cargo inventory (p.cargo).
		if(poi.repairCost&&!canAffordCargo(poi.repairCost)){
			const pool=p.cargo
			const miss=Object.entries(poi.repairCost).filter(([k,n])=>(pool[k]||0)<n).map(([k,n])=>`${n-(pool[k]||0)} ${materials[k].name}`).join(', ')
			emit('sfx',{kind:'full'})
			notify(`Need ${miss} in mech cargo to repair ${poi.name}`)
			return
		}
		if(poi.repairCost){
			spendCargo(poi.repairCost)
			emit('sfx',{kind:'repair'})
		}else{
			emit('sfx',{kind:'ui'})
		}
		poi.state='active'
		poi.timer=poi.holdTime||0
		poi.spawned=0
		poi.spawnClock=5.5
		const initial=poi.holdTime>0?Math.max(3,Math.ceil((poi.swarmCount||6)/2)):(poi.swarmCount||6)
		if(coopRole!=='guest'){
			dropPOISquad(poi,initial)
			poi.spawned+=initial
		}
		hit(poi,0x63fff0,18)
		if(poi.type==='tower')sharedNotify(`${poi.name} repaired · Defend signal for ${poi.holdTime}s!`)
		else if(poi.type==='roadblock')sharedNotify(`AMBUSH at ${poi.name}! Clear all ${poi.swarmCount} aliens!`)
		else if(poi.type==='convoy')sharedNotify(`${poi.name} vault breached · Clear the alien ambush!`)
		else if(poi.type==='ship')sharedNotify(`Cargo Winch online! Hold off the swarm for ${poi.holdTime}s!`)
		else sharedNotify(`${poi.name} active · Hold out for ${poi.holdTime}s!`)
		save()
	}
	function tickWeather(dt){
		const tgt=WEATHER_TARGET[weather.state]||WEATHER_TARGET.clear
		const rate=Math.min(1,dt*.18)
		weather.rain+=(tgt.rain-weather.rain)*rate
		weather.clouds+=(tgt.clouds-weather.clouds)*rate
		weather.flash=Math.max(0,weather.flash-dt*3.8)
		if(coopRole!=='guest'&&p.hasMech&&!p.dead){
			weather.timer-=dt
			if(weather.timer<=0){
				const r=rng()
				const next=r<.45?'clear':r<.65?'overcast':r<.87?'rain':'storm'
				if(next!==weather.state){
					weather.state=next
					if(next==='storm')sharedNotify('A thunderstorm is rolling in!')
					else if(next==='rain')sharedNotify('Rain begins to fall across the island')
				}
				weather.timer=rng(110,210)
			}
			if(weather.state==='storm'&&weather.rain>.72){
				weather.boltIn-=dt
				if(weather.boltIn<=0){
					weather.flash=1
					weather.boltIn=rng(7,17)
					emit('sfx',{kind:'thunder'})
				}
			}
		}
	}

	function tickDrawbridges(dt){
		for(const b of drawbridges){
			const aliveNow=enemies.some(e=>!e.dead&&e.bridgeId===b.id)
			if(b.bossAlive&&!aliveNow&&!b.bossDefeated){
				b.bossDefeated=true
				save()
			}
			b.bossAlive=aliveNow&&!b.bossDefeated
			b.powered=defenses.some(d=>!d.dead&&d.key==='windmill'&&Math.hypot(d.x-b.x,d.z-(b.z+17))<=POWER_RADIUS)
			if(!b.lowered&&!b.bossAlive&&b.powered&&coopRole!=='guest'){
				b.lowered=true
				b.bossDefeated=true
				hit({x:b.x,z:b.z+15},0x63ffb2,26)
				emit('sfx',{kind:'rescue'})
				sharedNotify(b.name+' LOWERED · Crossing to the North Half is open!')
				save()
			}
			const target=b.lowered?1:0
			b.open=clamp((b.open||0)+clamp(target-(b.open||0),-dt*.65,dt*.65),0,1)
		}
	}

	function tickPOIs(dt){
		const t=p.elapsed
		for(const q of map.pois||[]){
			// Visual beacon / glow pulse
			const col=q.state==='done'?0x5dff9e:q.state==='active'?0x63fff0:0xff5838
			const pulse=q.state==='done'?.75:q.state==='active'?(.55+.45*Math.sin(t*10)):(.35+.45*Math.sin(t*3.2))
			if(q.beacon?.material?.color)q.beacon.material.color.setHex(col)
			if(q.term?.material?.color)q.term.material.color.setHex(q.state==='done'?0x5dff9e:0xffaa38)
			if(q.halo?.material){
				q.halo.material.color?.setHex(col)
				q.halo.material.opacity=pulse
			}
			// Auto-trigger Ambush Roadblocks when the player rolls right into them!
			if(q.state==='idle'&&q.type==='roadblock'&&p.hasMech&&!p.dead&&Math.hypot(p.x-q.x,p.z-q.z)<6.8){
				interactPOI(q)
			}
			if(q.state==='active'&&coopRole!=='guest'){
				if(q.holdTime>0){
					const nearAny=activeMechs().some(m=>Math.hypot(m.x-q.x,m.z-q.z)<40)
					if(nearAny){
						q.timer=Math.max(0,(q.timer||0)-dt)
						if(q.spawned<(q.swarmCount||6)){
							q.spawnClock=(q.spawnClock||5.5)-dt
							if(q.spawnClock<=0){
								q.spawnClock=6.5
								const rem=Math.min(3,(q.swarmCount||6)-q.spawned)
								dropPOISquad(q,rem)
								q.spawned+=rem
							}
						}
						if(q.timer<=0)completePOI(q)
					}
				}else{
					if(poiAliensLeft(q)===0)completePOI(q)
				}
			}
		}
	}

	function dropItem(origin,type,value=1,scatter=0,settled=false){
		const a=rng(0,TAU),d=scatter?rng(.25,scatter):0
		const item={lid:nextLid++,x:+(origin.x+Math.sin(a)*d).toFixed(3),z:+(origin.z+Math.cos(a)*d).toFixed(3),value,type}
		if(inland(item.x,item.z)<.25){item.x=origin.x;item.z=origin.z}
		if(settled)item.settled=true
		loot.push(item)
		if(coopRole==='host')netSend('lootAdd',{items:[item]})
		return item
	}
	// Overflow loot from a wreck/prop lands on the side facing the player (so big props like gas stations don't bury it inside their footprint).
	function spillOrigin(o){
		const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz)||1
		const push=Math.min((o.r||0)*.92,d*.6)
		return {x:o.x+dx/d*push,z:o.z+dz/d*push}
	}

	function collectVein(o){
		p.crystals+=o.crystalYield
		emit('sfx',{kind:'crystal'})
		notify('+'+o.crystalYield+' Alien Crystal'+(o.crystalYield===1?'':'s'))
		hit(o,0xdc86ff,18)
	}

	function completeScavenge(o){
		o.dead=true;o.hp=0
		map.destroyProp?.(o,false)
		if(coopRole==='host'&&o.dIdx!=null)netSend('prop',{idx:o.dIdx,dead:true,hp:0})
		else if(coopRole==='guest'&&o.dIdx!=null)netSend('scavDone',{idx:o.dIdx})
		p.salvaged++
		p.scavengeTarget=null
		p.scavengeProgress=0
		p.scavengeHold=false
		emit('sfx',{kind:'salvage',arg:o.propKind})
		if(o.propKind==='vein'){
			// The host awards a contested node to the first player to finish.
			if(coopRole!=='guest')collectVein(o)
			updateNear();save()
			return
		}
		const items=o.yield?[...o.yield]:rollYield(o.propKind||'car',true,rng,o.fuelCans)
		const loaded={}
		let spilled=0,pouredFuel=0,gasCans=0
		const inHomeYard=distance(home,p)<4
		const spill=spillOrigin(o)
		for(const type of items){
			if(type==='gas'){
				// Gas fills the mech's fuel tank first; only the overflow is stored as an inventory resource!
				if(p.fuel<p.maxFuel-.5){
					const before=p.fuel
					p.fuel=Math.min(p.maxFuel,p.fuel+40)
					pouredFuel+=Math.round(p.fuel-before)
					gasCans++
					emit('sfx',{kind:'refuel'})
				}else if(p.onFoot||inHomeYard){
					p.stash.gas=(p.stash.gas||0)+1
					loaded.gas=(loaded.gas||0)+1
				}else if(cargoUsed()<cargoMax()){
					p.cargo.gas=(p.cargo.gas||0)+1
					loaded.gas=(loaded.gas||0)+1
				}else{
					// No room: the can drops and stays put on the ground (settled, no magnet pull).
					dropItem(spill,'gas',1,.55,true)
					spilled++
				}
			}else if(p.onFoot||inHomeYard){
				// On foot or inside the Junkyard: crafting parts go straight into the yard stash.
				p.stash[type]=(p.stash[type]||0)+1
				loaded[type]=(loaded[type]||0)+1
			}else if(cargoUsed()<cargoMax()){
				p.cargo[type]=(p.cargo[type]||0)+1
				loaded[type]=(loaded[type]||0)+1
			}else{
				dropItem(spill,type,1,.55,true)
				spilled++
			}
		}
		const flowItems=[]
		for(let j=0;j<Math.min(4,gasCans)&&flowItems.length<24;j++)flowItems.push('gas')
		for(const [k,n] of Object.entries(loaded))for(let j=0;j<Math.min(6,n)&&flowItems.length<24;j++)flowItems.push(k)
		const partsList=Object.entries(loaded).map(([k,n])=>`+${n} ${materials[k].name}`)
		if(pouredFuel>0)partsList.unshift(`+${pouredFuel} Fuel`)
		else if(gasCans>0&&!loaded.gas&&!spilled)partsList.unshift('Fuel full')
		notify((partsList.join('  ')||'Salvage stripped')+(spilled?' · Cargo full!':''))
		hit(o,0xffc84a,16)
		if(flowItems.length){
			emit('scavengeFlow',{from:{x:o.x,z:o.z,r:o.r},items:flowItems})
			if(coopRole!=='none')netSend('flow',{kind:'scavenge',from:{x:+o.x.toFixed(2),z:+o.z.toFixed(2),r:+(o.r||1).toFixed(2)},items:flowItems.slice(0,12)})
		}
		// Spawn a Boss Alien guarding the south approach of each raised Drawbridge (never respawns once defeated!).
		if(map.bases?.length)for(const b of drawbridges){
			if(b.lowered||b.bossDefeated||enemies.some(e=>!e.dead&&e.bridgeId===b.id))continue
			enemies.push({
				eid:nextEid++,x:b.x,z:b.z+23,k:2,tier:3,elite:true,boss:true,baseId:-1,bridgeId:b.id,
				hp:520,max:520,speed:2.75,r:1.15,damage:20,t:rng(0,TAU),yaw:0,reload:1.6,flash:0,stun:0
			})
		}
		updateNear()
		save()
	}

	function startMechBuild(){
		if(!p.onFoot||p.hasMech||p.montage>0)return
		if(!canAfford(mechBuildCost,false)){
			const total=totalParts()
			const missing=Object.entries(mechBuildCost).filter(([k,n])=>(total[k]||0)<n).map(([k,n])=>`${n-(total[k]||0)} ${materials[k].name}`)
			emit('sfx',{kind:'full'})
			notify('Still need '+missing.join(', '))
			return
		}
		// Spend the exact mech cost: after assembly nothing is left over in the Junkyard.
		spendParts(mechBuildCost,false)
		p.scavengeTarget=null;p.scavengeProgress=0;p.scavengeHold=false
		p.montage=.0001;p.montageTick=0
		emit('sfx',{kind:'assemble'})
	}

	function tickMontage(dt){
		p.montage+=dt
		const stepIdx=Math.floor(p.montage/.27)
		if(stepIdx>p.montageTick){
			p.montageTick=stepIdx
			const a=stepIdx*2.4,r=1.2+((stepIdx*1.7)%1.6)
			emit('burst',{x:home.x+Math.sin(a)*r,z:home.z+Math.cos(a)*r,color:[0xffd76a,0x8be9ff,0xffb157][stepIdx%3],n:5})
			emit('sfx',{kind:['wrench','fit','assemble','wrench','fit'][stepIdx%5]})
		}
		if(p.montage>=mechBuildTime){
			p.montage=0;p.montageTick=0;p.onFoot=false;p.hasMech=true;p.r=.743
			p.x=home.x;p.z=home.z;p.heading=yaw+.41;p.yaw=yaw+.41
			p.mechX=home.x;p.mechZ=home.z;p.mechHeading=yaw+.41;p.mechYaw=yaw+.41;p.mechWalk=0;p.mechGait=0
			p.playerHp=p.playerMax;p.playerIframes=0;p.pistolCool=0;p.recallCool=0;p.missileCool=0;p.turretCool=0;p.turretAim=0;p.mechDefendCool=0
			cancelRepair()
			p.walk=0;p.gait=0;p.walking=0;p.cool=0;p.dash=0;p.carryX=0;p.carryZ=0;p.iframes=1.5
			p.fuel=Math.max(p.fuel,100)
			p.moving=0
			syncStats()
			hit(p,0xffe27a,18)
			emit('sfx',{kind:'rescue'})
			emit('dialog',{speaker:'WORKBENCH',role:'MECH ONLINE',text:'Your base mech is assembled! First, scavenge nearby wrecks and build the Salvage radio module at the workshop so you can pick up survivor distress signals.',tone:'thanks'})
			notify('Mech assembled! Build the Salvage radio module first')
			updateNear();save()
		}
	}

	function tickOnFoot(dt,controls={}){
		const {dx=0,dz=0,sprint=false}=controls
		p.elapsed+=dt
		p.cool=Math.max(0,p.cool-dt)
		if(!p.introGreeted){
			p.introGreeted=true
			emit('dialog',{speaker:'SURVIVOR',role:'JUNKYARD',text:'I\'ll scavenge these scrap piles around the yard, then build myself a rig on the yellow pad. Let\'s get to work.',tone:'shout'})
		}
		const walking=Math.min(1,Math.hypot(dx,dz))
		const beforeX=p.x,beforeZ=p.z
		if(walking>.05){
			const d=Math.max(1,Math.hypot(dx,dz)),sp=sprint?5.6:3.7
			move(p,(dx/d)*sp*dt,(dz/d)*sp*dt)
			const xm=p.x-beforeX,zm=p.z-beforeZ
			if(Math.hypot(xm,zm)>.0001){
				const target=angle(xm,zm),diff=shortAngle(p.heading,target)
				const old=game.bootPhase||0
				game.bootPhase=(old+Math.hypot(xm,zm)/bootStride)%2
				if(Math.floor(old)!==Math.floor(game.bootPhase))emit('sfx',{kind:'step',arg:-1,left:game.bootPhase>=1})
				p.heading+=clamp(diff*10,-7,7)*dt
				p.moving=1
			}else p.moving=0
		}else p.moving=0
		p.yaw=p.heading
		updateNear()
		progressScavengeHold(dt,false)
		if((nextSave-=dt)<0){nextSave=4;save()}
	}

	function shatterProp(o){
		o.dead=true;o.hp=0
		if(p.scavengeTarget===o){p.scavengeTarget=null;p.scavengeProgress=0;p.scavengeHold=false}
		const heavy=o.propKind==='container'||o.propKind==='tank'
		map.destroyProp?.(o,false)
		if(coopRole==='host'&&o.dIdx!=null)netSend('prop',{idx:o.dIdx,dead:true,hp:0,shatter:true})
		emit('sfx',{kind:'collapse',extra:heavy,arg:o.propKind,source:o})
		if(heavy)emit('shake',{strength:o.propKind==='tank'?.28:.17})
		if(o.propKind==='tank'){
			hit(o,0xff6a24,34)
			for(const e of enemies){
				if(!e.dead&&distance(e,o)<6.8)damage(e,140)
			}
		}else{
			const col=o.propKind==='tree'?0x8fa84c:o.propKind==='lamp'?0x88eeff:0xd99b52
			hit(o,col,heavy?24:14)
		}
		if(coopRole!=='guest'){
			const items=o.yardJunk&&o.yield?(rng()<.25?o.yield:[]):rollYield(o.propKind||'car',false,rng,o.fuelCans)
			for(const type of items)dropItem(o,type,1,Math.max(.7,o.r*.65))
		}
		// Spawn a Boss Alien guarding the south approach of each raised Drawbridge (never respawns once defeated!).
		if(map.bases?.length)for(const b of drawbridges){
			if(b.lowered||b.bossDefeated||enemies.some(e=>!e.dead&&e.bridgeId===b.id))continue
			enemies.push({
				eid:nextEid++,x:b.x,z:b.z+23,k:2,tier:3,elite:true,boss:true,baseId:-1,bridgeId:b.id,
				hp:520,max:520,speed:2.75,r:1.15,damage:20,t:rng(0,TAU),yaw:0,reload:1.6,flash:0,stun:0
			})
		}
		updateNear()
		save()
	}

	function damage(o,d,extra=null){
		if(!o||o.dead||o.propKind==='vein'||o.base?.shield&&o.type!=='pillar')return
		if(coopRole==='guest'){
			o.flash=.11
			map.flashProp?.(o)
			hit(o,o.base?0xef71ff:0xffdc77,3)
			emit('sfx',{kind:'hit',extra:!!o.base,arg:o.propKind||'enemy',source:o})
			o.hp=Math.max(1,o.hp-d)
			if(o.propKind&&o.dIdx!=null)netSend('hit',{kind:'prop',id:o.dIdx,dmg:d})
			else if(o.base&&o.sIdx!=null)netSend('hit',{kind:'struct',id:o.sIdx,dmg:d})
			else if(o.eid!=null)netSend('hit',{kind:'enemy',id:o.eid,dmg:d,...(extra||{})})
			return
		}
		o.hp-=d
		o.flash=.11
		map.flashProp?.(o)
		hit(o,o.base?0xef71ff:0xffdc77,3)
		if(o.hp>0){
			if(coopRole==='host'&&o.propKind&&o.dIdx!=null)netSend('prop',{idx:o.dIdx,dead:false,hp:Math.ceil(o.hp)})
			emit('sfx',{kind:'hit',extra:!!o.base,arg:o.propKind||'enemy',source:o})
			return
		}
		if(o.propKind)return shatterProp(o)
		o.dead=true;o.hp=0
		if(o.base){
			const b=o.base
			emit('sfx',{kind:o.type==='core'?'core':'pillar',source:o})
			// Destroyed alien stronghold Power Core bursts out a generous cluster of alien crystals!
			if(o.type==='core'){
				const burst=6+(b.tier||0)*2
				for(let ci=0;ci<burst;ci++)dropItem(o,'crystal',1,2.4)
			}
			hit(o,0xf287ff,o.type==='core'?39:17)
			emit('shake',{strength:.264})
			syncBase(b,map.bases)
			if(!b.active){
				for(const part of b.parts)hit(part,0xe663ff,10)
				for(const e of enemies)if(e.baseId===b.id){
					e.dead=true
					if(e.eid)recentDeadEids.push(e.eid)
				}
				for(const q of shots)if(q.baseId===b.id)q.life=0
				if(b.boss){
					sharedNotify('VICTORY · Overlord Nexus destroyed — Island liberated!')
					emit('victory')
				}else{
					const subsLeft=map.bases.filter(x=>!x.boss&&x.active).length
					if(subsLeft===0)sharedNotify('All 6 sub-bases destroyed · Overlord Nexus dome shield is DOWN!')
					else sharedNotify(`${b.name} liberated · ${subsLeft} sub-base${subsLeft===1?'':'s'} powering the dome`)
				}
			}else if(o.type==='pillar'){
				const n=b.pillars.filter(x=>!x.dead).length
				sharedNotify(n?n+' shield pillar'+(n>1?'s':'')+' left':'Shield down  ·  Destroy the core')
			}else sharedNotify(o.type==='turret'?'Turret disabled':'Hatchery destroyed')
			save()
		}else{
			p.kills++
			if(o.eid){
				recentDeadEids.push(o.eid)
				if(recentDeadEids.length>48)recentDeadEids.splice(0,recentDeadEids.length-48)
			}
			emit('sfx',{kind:'kill',arg:o.k,source:o})
			hit(o,[0xff4929,0xb8ed31,0xfd5423,0xe49945][o.k],13)
		}
	}

	// Total resources invested in the mech's build: base frame + every weapon copy, assembled module and
	// alternate leg/chassis frame. Used to scatter a partial refund at the wreck when the mech is destroyed.
	function investedCost(){
		const cost={}
		const add=(c,mul=1)=>{for(const [k,v] of Object.entries(c||{}))cost[k]=(cost[k]||0)+v*mul}
		add(mechBuildCost)
		for(let i=0;i<guns.length;i++){const n=p.gunCounts?.[i]||0;if(n>0)add(guns[i].cost,n)}
		for(const key of p.assembled?.modules||[]){const m=modules.find(x=>x.key===key);if(m)add(m.cost)}
		for(const id of p.assembled?.legs||[])if(id>0&&parts.legs[id])add(parts.legs[id].cost)
		for(const id of p.assembled?.chassis||[])if(id>0&&parts.chassis[id])add(parts.chassis[id].cost)
		return cost
	}
	// The wreck spills the cargo hold, about half of the resources spent on the base mech and its upgrades,
	// and half of the crystals spent on its infusions — all as recoverable loot scattered around the wreck site.
	function spawnWreckDrops(){
		const origin={x:p.x,z:p.z}
		for(const k of materialKeys){
			const n=p.cargo?.[k]||0
			for(let i=0;i<n;i++)dropItem(origin,k,1,3.4)
		}
		for(const [k,total] of Object.entries(investedCost())){
			const refund=Math.ceil(total/2)
			for(let i=0;i<refund;i++)dropItem(origin,k,1,4.2)
		}
		let crystalSpent=0
		for(const inf of infusions)if(p.infusions?.[inf.key])crystalSpent+=inf.cost
		for(const key of p.assembled?.modules||[]){const m=modules.find(x=>x.key===key);if(m?.crystals)crystalSpent+=m.crystals}
		if(crystalSpent>0)dropItem(origin,'crystal',Math.ceil(crystalSpent/2),3.0)
	}

	function hurt(d){
		if(p.cheats?.invincible||p.iframes>0||p.dash>0||p.dead||distance(home,p)<2.96)return
		const cageMod=p.equippedMods.includes('cage')?.88:1
		const taken=Math.max(1,Math.round(d*parts.legs[p.legs].damage*parts.chassis[p.chassis].damage*cageMod))
		const absorbed=Math.min(taken,p.shield)
		p.shield-=absorbed
		p.shieldDelay=SHIELD_REGEN_DELAY
		if(absorbed)hit(p,0xcd6bff,10)
		// Shield HP ran out: the emitter collapses and needs a cooldown before it restarts at full HP.
		if(absorbed>0&&p.shield<=0&&maxShield()>0&&!(p.shieldBreak>0)){
			p.shieldBreak=SHIELD_RESTART
			emit('sfx',{kind:'shieldBreak'})
			sharedNotify('Shield collapsed · restarting in '+SHIELD_RESTART+'s')
		}
		p.hp=Math.max(0,p.hp-taken+absorbed)
		p.iframes=.72
		p.scavengeTarget=null;p.scavengeProgress=0;p.scavengeHold=false
		emit('hurt');hit(p,0xff5b3d,8)
		emit('sfx',{kind:'hurt',extra:taken===absorbed})
		if(!p.hp){
			p.dead=true
			// The mech is lost: its cargo and a partial refund of its build/upgrade resources spill at the wreck site.
			spawnWreckDrops()
			emit('sfx',{kind:'wrecked'})
			save()
			emit('wrecked')
		}
	}

	function respawn(){
		// The destroyed mech is gone for good: the player rebuilds a fresh base frame at the Junkyard with NO upgrades,
		// no weapons, no modules, no infusions and an empty cargo hold. Anything dropped at the wreck stays on the
		// ground as loot so the player can drive back and recover it. Junkyard storage (stash) and crystals are safe.
		p.cargo=emptyBag()
		p.arms=[-1,-1]
		p.gunCounts=guns.map(()=>0)
		p.assembled={legs:[0],chassis:[0],modules:[]}
		p.equippedMods=[]
		p.legs=0;p.chassis=0
		p.infusions={weapon:0,drive:0,shield:0,hover:0}
		p.energy=false
		p.shield=0;p.shieldMax=0;p.shieldDelay=0;p.shieldBreak=0
		const spawnOff=coopRole==='guest'?2.15:0
		const spawnX=home.x+spawnOff,spawnZ=home.z+(coopRole==='guest'?1.4:0)
		Object.assign(p,{
			x:spawnX,z:spawnZ,heading:yaw+.41,yaw:yaw+.41,
			hp:50,max:50,maxFuel:100,fuel:100,
			hasMech:true,onFoot:false,mechX:spawnX,mechZ:spawnZ,mechHeading:yaw+.41,mechYaw:yaw+.41,mechWalk:0,mechGait:0,
			playerHp:PLAYER_MAX,playerMax:PLAYER_MAX,playerIframes:0,pistolCool:0,
			recallCool:0,missileCool:0,turretCool:0,turretAim:0,mechDefendCool:0,
			dead:false,iframes:3,dash:0,cool:0,carryX:0,carryZ:0,
			armTimers:[0,0],punchAnim:[0,0],kickAnim:[0,0],nextPunchSide:0,
			walk:0,gait:0,walking:0,moving:0,
			scavengeTarget:null,scavengeProgress:0,scavengeHold:false
		})
		cancelRepair()
		p.r=.743
		syncStats()
		p.hp=p.max;p.fuel=p.maxFuel;p.shield=maxShield()
		if(coopRole==='none')shots.length=0
		updateNear();save()
	}

	// ---------- On-foot survivor, mech parking, repair, recall, follow & sentry ----------
	function freeFootSpot(mx,mz,heading){
		const dirs=[Math.PI/2,-Math.PI/2,Math.PI,Math.PI*.25,-Math.PI*.25,Math.PI*.75,-Math.PI*.75,0]
		for(const a of dirs){
			const tx=mx+Math.cos(heading+a)*1.35,tz=mz-Math.sin(heading+a)*1.35
			if(inland(tx,tz)<.5)continue
			if(map.bases.some(b=>b.shield&&Math.hypot(tx-b.x,tz-b.z)<baseRadius(b)+.45))continue
			if(map.blocks.some(o=>!o.dead&&Math.abs(o.x-tx)<13&&Math.abs(o.z-tz)<13&&overlap(o,{x:tx,z:tz},.36)))continue
			return {x:tx,z:tz}
		}
		return {x:mx,z:mz}
	}
	function exitMech(){
		if(p.dead||p.onFoot||!p.hasMech)return false
		p.mechX=p.x;p.mechZ=p.z;p.mechHeading=p.heading;p.mechYaw=p.yaw
		p.mechWalk=0;p.mechGait=0
		const spot=freeFootSpot(p.mechX,p.mechZ,p.mechHeading)
		p.onFoot=true;p.r=.34
		p.x=spot.x;p.z=spot.z;p.heading=p.mechHeading;p.yaw=p.mechHeading
		p.dash=0;p.cool=0;p.carryX=0;p.carryZ=0;p.gait=0;p.walking=0;p.moving=0
		p.scavengeTarget=null;p.scavengeProgress=0;p.scavengeHold=false
		p.playerIframes=1.5;p.iframes=Math.max(p.iframes,.8)
		cancelRepair()
		updateNear();emit('sfx',{kind:'hatch'});save()
		return true
	}
	function enterMech(){
		if(p.dead||!p.onFoot||!p.hasMech)return false
		if(Math.hypot(p.x-p.mechX,p.z-p.mechZ)>MECH_INTERACT_RADIUS){notify('Move closer to your mech to board it');return false}
		p.x=p.mechX;p.z=p.mechZ;p.heading=p.mechHeading;p.yaw=p.mechYaw
		p.onFoot=false;p.r=.743
		p.dash=0;p.cool=0;p.carryX=0;p.carryZ=0;p.gait=0;p.walking=0;p.moving=0
		p.scavengeTarget=null;p.scavengeProgress=0;p.scavengeHold=false
		p.iframes=Math.max(p.iframes,1.2)
		cancelRepair()
		updateNear();emit('sfx',{kind:'hatch'});save()
		return true
	}
	function recall(){
		if(p.dead)return false
		if(!p.equippedMods.includes('recall')){
			notify('Return beacon not installed · Assemble & equip the Return beacon module')
			emit('sfx',{kind:'full'})
			return false
		}
		if((p.recallCool||0)>0){
			const left=Math.ceil(p.recallCool),m=Math.floor(left/60),s=left%60
			notify('Return beacon recharging · '+m+':'+String(s).padStart(2,'0'))
			emit('sfx',{kind:'full'})
			return false
		}
		const wasFoot=!!p.onFoot
		if(wasFoot&&p.hasMech){
			p.mechX=home.x;p.mechZ=home.z;p.mechHeading=yaw+.41;p.mechYaw=yaw+.41
			const spot=freeFootSpot(home.x,home.z,yaw+.41)
			p.x=spot.x;p.z=spot.z
		}else{
			p.x=home.x;p.z=home.z
			if(p.hasMech){p.mechX=home.x;p.mechZ=home.z;p.mechHeading=yaw+.41;p.mechYaw=yaw+.41}
		}
		p.heading=yaw+.41;p.yaw=yaw+.41;p.dash=0;p.cool=0;p.carryX=0;p.carryZ=0
		p.scavengeTarget=null;p.scavengeProgress=0;p.scavengeHold=false
		cancelRepair()
		p.recallCool=RECALL_COOLDOWN
		p.iframes=Math.max(p.iframes,2)
		hit(p,0x9fe8ff,18)
		emit('sfx',{kind:'teleport'})
		notify('Returned to the Junkyard · Return beacon recharging (5:00)')
		updateNear();save()
		return true
	}
	// Missile salvo module: a staggered salvo launches upward from the shoulder pods, curves down onto the aim point
	// and detonates with an area blast. Cooldown MISSILE.cooldown seconds.
	function packMissile(m){return {sx:+m.sx.toFixed(2),sz:+m.sz.toFixed(2),tx:+m.tx.toFixed(2),tz:+m.tz.toFixed(2),delay:+m.delay.toFixed(3),flight:+m.flight.toFixed(3),peak:+m.peak.toFixed(2),side:m.side||1}}
	function missileSalvo(){
		if(p.dead)return false
		if(!p.rescued.includes('weapons')){
			notify('Rescue the Weapons Specialist')
			emit('sfx',{kind:'full'})
			return false
		}
		if(!p.equippedMods.includes('missiles')){
			notify('Assemble & equip the Missile salvo module')
			emit('sfx',{kind:'full'})
			return false
		}
		if(p.onFoot){
			notify('Board the mech to launch missiles')
			emit('sfx',{kind:'full'})
			return false
		}
		if((p.missileCool||0)>0){
			notify('Missile salvo recharging · '+Math.ceil(p.missileCool)+'s')
			emit('sfx',{kind:'full'})
			return false
		}
		p.missileCool=MISSILE.cooldown
		// Target = the point the mech is aiming at (the torso/cursor/gamepad aim direction), 16 m ahead.
		const aim=p.yaw??p.heading
		const d=direction(aim)
		const rx=Math.cos(aim),rz=-Math.sin(aim)
		const tx0=p.x+d.x*MISSILE.aimDist,tz0=p.z+d.z*MISSILE.aimDist
		const offsets=[[0,.9],[2.3,-.6],[-2.3,-.6],[0,-2.5]] // spread around the aim point (right, forward)
		const list=[]
		const arcOn=p.equippedMods.includes('arcMissiles')
		for(let i=0;i<MISSILE.count;i++){
			const o=offsets[i%offsets.length],side=i%2?1:-1
			const m={
				id:'ml'+(++nextMissileId),
				sx:p.x+rx*side*.66+d.x*.2,sz:p.z+rz*side*.66+d.z*.2,
				tx:tx0+rx*o[0]+d.x*o[1],tz:tz0+rz*o[0]+d.z*o[1],
				delay:i*MISSILE.stagger,age:0,flight:MISSILE.flight+(i%2)*.07,
				peak:9.5+(i%2)*2.4,side,color:arcOn?0xcf6bff:0xffb347,arc:arcOn,visual:false
			}
			missiles.push(m);list.push(m)
		}
		emit('sfx',{kind:'missile'})
		emit('shake',{strength:.11})
		if(coopRole!=='none')netSend('missile',{list:list.map(m=>({...packMissile(m),arc:!!m.arc}))})
		notify(arcOn?'Arc missile salvo launched!':'Missile salvo launched!')
		return true
	}
	game.spawnRemoteMissiles=list=>{
		for(const s of list||[]){
			missiles.push({
				id:'rm'+(++nextMissileId),sx:s.sx,sz:s.sz,tx:s.tx,tz:s.tz,
				delay:s.delay||0,age:0,flight:s.flight||MISSILE.flight,peak:s.peak||10,
				side:s.side||1,color:s.arc?0xcf6bff:0xffb347,arc:!!s.arc,visual:true
			})
		}
	}
	function explodeMissile(m){
		const R=MISSILE.radius
		emit('explosion',{x:m.tx,z:m.tz,radius:R,arc:!!m.arc})
		if(m.arc)hit({x:m.tx,z:m.tz},0xd46bff,16)
		if(m.visual)return
		emit('sfx',{kind:'explosion',source:{x:m.tx,z:m.tz}})
		emit('shake',{strength:m.arc?.3:.24})
		for(const e of enemies){
			if(e.dead)continue
			const d=Math.hypot(e.x-m.tx,e.z-m.tz)-e.r
			if(d>R)continue
			const fall=1-Math.max(0,Math.min(.5,(Math.max(0,d)/R)*.5))
			damage(e,MISSILE.damage*fall)
		}
		if(m.arc){
			emit('sfx',{kind:'alienShot',arg:2,source:{x:m.tx,z:m.tz}})
			for(const e of enemies){
				if(e.dead)continue
				const d=Math.hypot(e.x-m.tx,e.z-m.tz)
				if(d>MISSILE.arcRadius)continue
				const a=angle(e.x-m.tx,e.z-m.tz)
				const sp=38,life=Math.max(.08,Math.min(.35,d/sp))
				shots.push({x:m.tx,y:elevation(m.tx,m.tz)+1.1,z:m.tz,dx:Math.sin(a)*sp,dz:Math.cos(a)*sp,angle:a,color:0xd46bff,arc:true,friendly:true,visual:true,life,maxLife:life,damage:0,age:0})
				hit(e,0xd46bff,7)
				damage(e,MISSILE.arcDamage)
			}
		}
		for(const o of map.destructibles||[]){
			if(o.dead||!o.hp||o.base)continue
			const d=Math.hypot(o.x-m.tx,o.z-m.tz)-o.r
			if(d>R)continue
			damage(o,MISSILE.damage*(1-Math.max(0,Math.min(.5,(Math.max(0,d)/R)*.5))))
		}
		for(const o of map.structures||[]){
			if(o.dead||!o.hp||o.base?.shield)continue
			const d=Math.hypot(o.x-m.tx,o.z-m.tz)-o.r
			if(d>R)continue
			damage(o,MISSILE.damage)
		}
	}
	function hurtPlayer(d){
		if(p.cheats?.invincible||p.playerIframes>0||p.dead||!p.onFoot)return
		const taken=Math.max(1,Math.round(d))
		p.playerHp=Math.max(0,(p.playerHp??PLAYER_MAX)-taken)
		p.playerIframes=.45
		hit(p,0xff7a5a,7)
		emit('sfx',{kind:'hurt',extra:false})
		cancelRepair()
		if(p.playerHp<=0){
			// Overwhelmed on foot: recover at the Junkyard beside the mech.
			p.playerHp=p.playerMax||PLAYER_MAX
			if(p.hasMech){p.mechX=home.x;p.mechZ=home.z;p.mechHeading=yaw+.41;p.mechYaw=yaw+.41}
			p.x=home.x+1.7;p.z=home.z+1.3;p.heading=yaw+.41;p.yaw=yaw+.41
			p.playerIframes=2.5;p.scavengeTarget=null;p.scavengeProgress=0;p.scavengeHold=false
			cancelRepair()
			emit('sfx',{kind:'knock'})
			sharedNotify('You were overwhelmed · recovered at the Junkyard')
			save()
		}
	}
	function firePistol(t){
		const w=PLAYER_PISTOL
		p.pistolCool=w.delay
		const d=direction(t)
		// Rounds leave from the muzzle of the pistol held in the survivor's right hand, not from the body centre.
		const ox=p.x+d.x*.60+Math.cos(t)*.40,oz=p.z+d.z*.60-Math.sin(t)*.40
		const life=w.range/w.speed
		const sh={x:ox,z:oz,angle:t,dx:d.x*w.speed,dz:d.z*w.speed,life,maxLife:life,color:w.color,damage:w.damage,friendly:true,footShot:true,age:0}
		shots.push(sh)
		if(coopRole!=='none')netSend('pShot',{shots:[{x:+ox.toFixed(2),z:+oz.toFixed(2),angle:+t.toFixed(3),dx:+(d.x*w.speed).toFixed(2),dz:+(d.z*w.speed).toFixed(2),life:+life.toFixed(3),maxLife:+life.toFixed(3),color:w.color,energy:false,gunId:0,footShot:true}]})
		emit('sfx',{kind:'pistol'})
	}
	function tickRepair(dt,walking){
		if(!(p.repairDur>0))return
		const m=mechPoint()
		if(p.dead||walking>.25||!p.onFoot||!p.hasMech||Math.hypot(p.x-m.x,p.z-m.z)>MECH_INTERACT_RADIUS||p.hp>=p.max){cancelRepair();return}
		const prev=Math.floor(p.repairing*7)
		p.repairing+=dt/p.repairDur
		if(Math.floor(p.repairing*7)>prev){
			emit('sfx',{kind:'wrench',arg:'mech'})
			emit('burst',{x:m.x,z:m.z,color:0xffc64d,n:3})
		}
		if(p.repairing>=1){
			const heal=Math.min(p.repairHeal,p.max-p.hp),cost=p.repairCost
			if(heal>0&&spendCargo(cost)){
				p.hp=Math.min(p.max,p.hp+heal)
				hit(p,0x63ffb2,14)
				emit('sfx',{kind:'repair'})
				notify('Repaired +'+heal+' hull'+(p.hp<p.max?' · still damaged':''))
				save()
			}
			cancelRepair()
		}
	}
	function tickPlayerFoot(dt,controls={}){
		const {dx=0,dz=0,aim=null,fire=false,sprint=false}=controls
		const walking=Math.min(1,Math.hypot(dx,dz))
		const beforeX=p.x,beforeZ=p.z
		if(walking>.05){
			const d=Math.max(1,Math.hypot(dx,dz)),sp=sprint?5.6:3.7
			move(p,(dx/d)*sp*dt,(dz/d)*sp*dt)
			const xm=p.x-beforeX,zm=p.z-beforeZ
			if(Math.hypot(xm,zm)>.0001){
				const old=game.bootPhase||0
				game.bootPhase=(old+Math.hypot(xm,zm)/bootStride)%2
				if(Math.floor(old)!==Math.floor(game.bootPhase))emit('sfx',{kind:'step',arg:-1,left:game.bootPhase>=1})
				if(!fire){
					const target=angle(xm,zm),diff=shortAngle(p.heading,target)
					p.heading+=clamp(diff*10,-7,7)*dt
				}
				p.moving=1
			}else p.moving=0
		}else p.moving=0
		p.aiming=aim!=null?1:0
		if(fire){
			const aimDir=aim??p.heading
			p.yaw=aimDir;p.heading=aimDir
			if((p.pistolCool||0)<=0)firePistol(aimDir)
		}else if(aim!=null)p.yaw=aim
		else p.yaw=p.heading
		updateNear()
		progressScavengeHold(dt,fire)
		tickRepair(dt,walking)
		return walking
	}
	// Roof sentry turret: 360° auto-targeting, pistol-level damage, fires from the top of the mech (works driving or on foot).
	function tickTurret(dt){
		if(!p.equippedMods.includes('turret')||p.dead||!p.hasMech)return
		const m=mechPoint()
		let target=null,best=TURRET.range
		for(const e of enemies){
			if(e.dead)continue
			const d=Math.hypot(e.x-m.x,e.z-m.z)
			if(d<best){best=d;target=e}
		}
		if(!target)return
		const want=Math.atan2(target.x-m.x,target.z-m.z)
		const diff=shortAngle(p.turretAim||0,want)
		p.turretAim=(p.turretAim||0)+clamp(diff*14,-10,10)*dt
		if((p.turretCool||0)>0)return
		if(Math.abs(shortAngle(p.turretAim,want))>.22)return
		p.turretCool=TURRET.delay
		const d=direction(want)
		const sh={x:m.x+d.x*.7,z:m.z+d.z*.7,angle:want,dx:d.x*TURRET.speed,dz:d.z*TURRET.speed,life:TURRET.shotLife,maxLife:TURRET.shotLife,color:0xffd98a,damage:TURRET.damage,friendly:true,turretShot:true,age:0}
		shots.push(sh)
		if(coopRole!=='none')netSend('pShot',{shots:[{x:+sh.x.toFixed(2),z:+sh.z.toFixed(2),angle:+want.toFixed(3),dx:+(d.x*TURRET.speed).toFixed(2),dz:+(d.z*TURRET.speed).toFixed(2),life:+sh.life.toFixed(3),maxLife:+sh.maxLife.toFixed(3),color:sh.color,energy:false,gunId:0,turretShot:true}]})
		emit('sfx',{kind:'turret'})
	}
	// Command uplink: while on foot, the mech walks after the player and auto-fires its weapons at nearby aliens.
	function tickFootMech(dt){
		if(!p.onFoot||!p.hasMech||p.dead)return
		if(!p.equippedMods.includes('follow'))return
		const dx=p.x-p.mechX,dz=p.z-p.mechZ,d=Math.hypot(dx,dz)
		let moved=0
		if(d>4.4){
			const nx=dx/d,nz=dz/d,step=Math.min(d-4.2,5.4*dt)
			const body={x:p.mechX,z:p.mechZ,r:.743}
			move(body,nx*step,nz*step)
			moved=Math.hypot(body.x-p.mechX,body.z-p.mechZ)
			p.mechX=body.x;p.mechZ=body.z
			const target=Math.atan2(nx,nz)
			p.mechHeading+=clamp(shortAngle(p.mechHeading,target)*6.5,-3.4,3.4)*dt
			p.mechYaw=p.mechHeading
		}
		p.mechWalk+=moved
		p.mechGait+=((moved>dt*.05?1:0)-p.mechGait)*(1-Math.exp(-10*dt))
		// Auto-defend: target the nearest alien within 18 m of the mech.
		const m={x:p.mechX,z:p.mechZ}
		let target=null,best=18
		for(const e of enemies){
			if(e.dead)continue
			const ed=Math.hypot(e.x-m.x,e.z-m.z)
			if(ed<best){best=ed;target=e}
		}
		if(!target)return
		const want=Math.atan2(target.x-m.x,target.z-m.z)
		if(d<=4.4){
			p.mechYaw+=clamp(shortAngle(p.mechYaw,want)*9,-7,7)*dt
			p.mechHeading=p.mechYaw
		}
		if((p.mechDefendCool||0)>0)return
		const mounted=p.arms
		if(mounted.some(g=>g>=0)){
			const s=mounted[0]>=0?0:1,wId=mounted[s]
			fireArmGun(s,wId,p.mechYaw,{x:p.mechX,z:p.mechZ})
			p.mechDefendCool=Math.max(.12,p.armTimers[s])
		}else if(best<3.2){
			const stun=armored(target)?0:.23
			damage(target,(p.infusions.weapon?15:10)*(p.equippedMods.includes('hammer')?1.45:1),{stun})
			target.stun=Math.max(target.stun||0,stun)
			emit('sfx',{kind:'punch',extra:true})
			emit('punch',{armSide:1,landed:true,x:target.x,z:target.z})
			p.mechDefendCool=.65
		}
	}
	function progressScavengeHold(dt,fire){
		if(!p.scavengeTarget)return
		const tObj=p.scavengeTarget
		const maxDist=tObj.r+scavengeReach()+.45
		if(tObj.dead||!p.scavengeHold||fire||distance(p,tObj)>maxDist){
			p.scavengeTarget=null
			p.scavengeProgress=0
			p.scavengeHold=false
			return
		}
		const duration=tObj.scavengeTime||1.4
		const prevTick=Math.floor(p.scavengeProgress*5.5)
		p.scavengeProgress+=dt/duration
		if(Math.floor(p.scavengeProgress*5.5)>prevTick){
			emit('sfx',{kind:'wrench',arg:tObj.propKind,extra:prevTick%2===1})
			hit(tObj,0xffc64d,3)
		}
		if(p.scavengeProgress>=1)completeScavenge(tObj)
	}

	// Step 1 on the Junkyard workbench: Assemble guns (up to 2 copies of each!), legs, chassis, or modules!
	function assemble(category,id){
		if(game.near!==home||p.dead)return false
		if(category==='guns'){
			const item=guns[id]
			if(!p.rescued.includes('weapons')||!item||blueprintLock('guns',id,p)||(p.gunCounts[id]||0)>=2||!spendParts(item.cost,false))return false
			p.gunCounts[id]=(p.gunCounts[id]||0)+1
			emit('sfx',{kind:'assemble'})
			save()
			return true
		}
		let item,list
		if(category==='legs'){item=parts.legs[id];list=p.assembled.legs}
		else if(category==='chassis'){item=parts.chassis[id];list=p.assembled.chassis}
		else if(category==='modules'){
			item=modules[id]
			if(!item)return false
			if(moduleLock(item,p))return false
			if(item.crystals&&p.crystals<item.crystals)return false
			list=p.assembled.modules
			id=item.key
		}else return false
		if((category==='legs'||category==='chassis')&&id>0&&!p.rescued.includes('engineer'))return false
		if((category==='legs'||category==='chassis')&&blueprintLock(category,id,p))return false
		// Hover legs additionally need the Anti-grav core crystal infusion.
		if(category==='legs'&&item.hover&&!p.infusions.hover)return false
		if(!item||list.includes(id)||!spendParts(item.cost,false))return false
		if(item.crystals)p.crystals-=item.crystals
		list.push(id)
		// Auto-equip freshly assembled modules and frame parts straight onto the mech (swap/unequip later anytime).
		let equipped=false
		if(category==='legs'||category==='chassis'){
			if(p[category]!==id){p[category]=id;equipped=true}
		}else if(category==='modules'&&!p.equippedMods.includes(id)){
			p.equippedMods.push(id);equipped=true
		}
		if(equipped){
			syncStats(true,true)
			// Same as equipping the shield emitter manually: it starts charged.
			if(id==='shield'&&p.equippedMods.includes('shield')){p.shield=p.shieldMax;p.shieldBreak=0;p.shieldDelay=0}
		}
		emit('sfx',{kind:'assemble'})
		if(equipped)emit('sfx',{kind:'fit'})
		save()
		return true
	}

	// Step 2: Install or remove a gun on Left Arm (0) or Right Arm (1) — ONLY at the Junkyard!
	function equipArm(armSide,weaponId){
		if(game.near!==home||p.dead||![0,1].includes(armSide))return false
		if(weaponId!==-1&&!p.rescued.includes('weapons'))return false
		if(weaponId===-1){
			if(p.arms[armSide]===-1)return false
			p.arms[armSide]=-1
			syncStats(true)
			emit('sfx',{kind:'fit'})
			save()
			return true
		}
		if(!guns[weaponId]||(p.gunCounts[weaponId]||0)<1||p.arms[armSide]===weaponId)return false
		const other=1-armSide
		// If the other arm has this same gun and you've only built 1 copy, move it across!
		if(p.arms[other]===weaponId&&(p.gunCounts[weaponId]||0)<2){
			p.arms[other]=-1
		}
		p.arms[armSide]=weaponId
		syncStats(true)
		p.armTimers[armSide]=0
		emit('sfx',{kind:'fit'})
		save()
		return true
	}

	function fit(slot,id){
		if(game.near!==home||p.dead||!['legs','chassis'].includes(slot)||!Number.isInteger(id))return false
		if(id>0&&!p.rescued.includes('engineer'))return false
		if(slot==='legs'&&parts.legs[id]?.hover&&!p.infusions.hover)return false
		if(!parts[slot][id]||!p.assembled[slot].includes(id)||p[slot]===id)return false
		p[slot]=id
		syncStats(true)
		emit('sfx',{kind:'fit'})
		save()
		return true
	}

	function toggleModule(index){
		if(game.near!==home||p.dead)return false
		const mod=modules[index]
		if(!mod||!p.assembled.modules.includes(mod.key))return false
		if(moduleLock(mod,p))return false
		const pos=p.equippedMods.indexOf(mod.key)
		if(pos>=0)p.equippedMods.splice(pos,1)
		else p.equippedMods.push(mod.key)
		syncStats(true)
		if(mod.key==='shield'){
			if(p.equippedMods.includes('shield')){p.shield=p.shieldMax;p.shieldBreak=0;p.shieldDelay=0}
			else{p.shield=0;p.shieldBreak=0}
		}
		emit('sfx',{kind:'fit'})
		save()
		return true
	}

	function infuse(index){
		const part=infusions[index]
		if(game.near!==home||p.dead||!p.rescued.includes('scientist')||!Number.isInteger(index)||!part||p.infusions[part.key]||p.crystals<part.cost)return false
		if(part.key==='drive'&&!p.equippedMods.includes('boost'))return false
		if(part.key==='hover'&&!p.rescued.includes('engineer')){
			emit('sfx',{kind:'full'})
			notify('Rescue the Engineer first to unlock Hover legs')
			return false
		}
		p.crystals-=part.cost
		p.infusions[part.key]=1
		if(part.key==='weapon')p.energy=true
		if(part.key==='shield')notify('Flux shield emitter unlocked in the Modules bench!')
		else if(part.key==='hover')notify('Hover legs unlocked in the Legs bench!')
		emit('sfx',{kind:'infuse'})
		save()
		return true
	}

	function toggleEnergy(){
		if(!p.infusions.weapon||game.near!==home||p.dead)return false
		p.energy=!p.energy
		emit('sfx',{kind:'switch'})
		save()
		return true
	}

	// Exit the mech to repair it: stand beside the parked mech, then hold the repair through its timed progress bar.
	// Cost & time scale with the damage actually repaired. No full-cost gate — it uses whatever Metal/Wires/Wood you have
	// and repairs as many hull points as those resources cover (rounded up per resource).
	function damageStructureTarget(t,dmg,at=null){
		if(!t||t.dead)return
		const pos=at&&Number.isFinite(at.x)&&Number.isFinite(at.z)?at:t
		t.hp=Math.max(0,(t.hp||0)-dmg)
		hit(pos,t.yardHQ?0xff5b3d:0xffbc48,5)
		emit('sfx',{kind:'hit',arg:t.yardHQ?'metal':'wood',source:pos})
		if(t.hp<=0){
			t.dead=true;t.hp=0
			if(t.key){
				updatePower()
				if(t.key==='windmill'&&grid.offline)sharedNotify('Windmill down · '+grid.offline+' offline')
			}
			if(t.yardHQ){
				game.hqDestroyed=true
				hit(t,0xff4222,36)
				emit('sfx',{kind:'collapse',extra:true,source:t})
				sharedNotify('JUNKYARD DESTROYED!')
				emit('gameover')
			}else if(t.yardWall){
				if(t.m)t.m.visible=false
				hit(pos,0xd99b52,18)
				emit('sfx',{kind:'collapse',source:pos})
				sharedNotify('A Junkyard wall was breached!')
			}else{
				hit(pos,0xd99b52,18)
				emit('sfx',{kind:'collapse',source:pos})
			}
			save()
		}
	}

	function buildBlocker(def,x,z){
		if(Math.hypot(x-home.x,z-home.z)<3.6)return 'Keep the workshop pad clear'
		if(inland(x,z)<2)return 'Cannot build on water'
		if(defenses.some(d=>!d.dead&&Math.hypot(d.x-x,d.z-z)<d.r+def.r-.35))return 'Too close to another structure'
		const margin=def.halfD||def.r
		for(const o of map.blocks){
			if(o.dead||Math.abs(x-o.x)>20||Math.abs(z-o.z)>20)continue
			if(overlap(o,{x,z},margin))return o.yardJunk?'Clear the junk here first':'Space is blocked'
		}
		return ''
	}
	function placeDefense(key,x,z,rot=0,fromRemote=false){
		const def=basePieces.find(b=>b.key===key)
		if(!def||!Number.isFinite(x)||!Number.isFinite(z))return false
		if(!fromRemote){
			// Within 30 m of the Junkyard: pull from Junkyard stash (+ cargo); beyond 30 m: mech cargo only.
			const nearYard=distance(p,home)<=YARD_BUILD_RADIUS
			const ok=nearYard?canAfford(def.cost,false):canAffordCargo(def.cost)
			if(!ok){
				emit('sfx',{kind:'full'})
				notify(nearYard?('Not enough resources for '+def.name):('Not enough resources in mech cargo for '+def.name))
				return false
			}
			const reason=buildBlocker(def,x,z)
			if(reason){emit('sfx',{kind:'full'});notify(reason);return false}
			if(nearYard)spendParts(def.cost,false)
			else spendCargo(def.cost)
		}
		if(!fromRemote&&coopRole==='guest'){
			netSend('buildPlace',{key,x:+x.toFixed(2),z:+z.toFixed(2),rot:+rot.toFixed(2)})
			emit('sfx',{kind:'assemble'})
			notify('Placed '+def.name)
			save()
			return true
		}
		const item={id:nextDefId++,key:def.key,x:+x.toFixed(2),z:+z.toFixed(2),rot:+rot.toFixed(2),hp:def.hp,max:def.hp,r:def.r,open:0,aim:0,cool:0,dead:false}
		defenses.push(item)
		updatePower()
		hit(item,0xffd76a,12)
		emit('sfx',{kind:'assemble',source:item})
		if(!fromRemote)notify('Built '+def.name+(item.powered?'':' · Offline, build a windmill'))
		save()
		return true
	}

	function findRemovableDefense(maxDist=8.5){
		let best=null,bestD=maxDist
		for(const d of defenses){
			if(d.dead)continue
			const dist=Math.hypot(d.x-p.x,d.z-p.z)
			if(dist<bestD){bestD=dist;best=d}
		}
		return best
	}

	function removeDefense(id=null,fromRemote=false){
		const target=id!=null?defenses.find(d=>d.id===id&&!d.dead):findRemovableDefense()
		if(!target)return false
		const def=basePieces.find(b=>b.key===target.key)
		if(!fromRemote&&def){
			const dest=distance(p,home)<=YARD_BUILD_RADIUS?p.stash:p.cargo
			for(const [k,v] of Object.entries(def.cost||{}))dest[k]=(dest[k]||0)+v
		}
		if(!fromRemote&&coopRole==='guest'){
			netSend('buildRemove',{id:target.id})
			emit('sfx',{kind:'wrench'})
			notify('Removed '+(def?.name||'Structure')+' (100% refunded)')
			return true
		}
		target.dead=true
		const idx=defenses.indexOf(target)
		if(idx>=0)defenses.splice(idx,1)
		updatePower()
		hit(target,0xffbc48,10)
		emit('sfx',{kind:'wrench',source:target})
		if(!fromRemote)notify('Removed '+(def?.name||'Structure')+' (100% refunded)')
		save()
		return true
	}

	function findDamagedBuilding(maxDist=5.5){
		let best=null,bestD=maxDist
		const check=o=>{
			if(!o||o.hp>=o.max)return
			const d=Math.hypot(o.x-p.x,o.z-p.z)-(o.rect?Math.max(o.r,o.rz||o.r)*.6:o.r||0)
			if(d<bestD){bestD=d;best=o}
		}
		if(map.workshop)check(map.workshop)
		for(const w of map.yardWalls||[])check(w)
		for(const d of defenses)if(!d.dead)check(d)
		return best
	}

	function repairNearbyDefense(fromRemoteTarget=null){
		const target=fromRemoteTarget||findDamagedBuilding(5.8)
		if(!target)return false
		if(!fromRemoteTarget&&coopRole==='guest'){
			const kind=target.yardHQ?'hq':target.yardWall?'wall':'def'
			const idx=kind==='wall'?(map.yardWalls||[]).indexOf(target):kind==='def'?target.id:0
			netSend('buildRepair',{kind,idx})
			emit('sfx',{kind:'repair'})
			notify('Repaired '+(target.label||basePieces.find(b=>b.key===target.key)?.name||'Structure')+' (Free)')
			return true
		}
		target.hp=Math.min(target.max,target.hp+Math.ceil(target.max*.45))
		if(target.yardWall&&target.dead){target.dead=false;if(target.m)target.m.visible=true}
		hit(target,0x7affb2,10)
		emit('sfx',{kind:'repair',source:target})
		if(!fromRemoteTarget)notify('Repaired '+(target.label||basePieces.find(b=>b.key===target.key)?.name||'Structure')+' (Free)')
		save()
		return true
	}

	function repair(){
		if(p.dead)return false
		// Free repair for Junkyard HQ, Junkyard walls, and placed base defenses (works in mech or on foot!).
		if(findDamagedBuilding(5.8))return repairNearbyDefense()
		if(p.hp>=p.max){notify('Hull intact');return false}
		if(!p.onFoot||!p.hasMech){
			notify('Exit the mech (X) to repair it')
			emit('sfx',{kind:'full'})
			return false
		}
		const m=mechPoint()
		if(Math.hypot(p.x-m.x,p.z-m.z)>MECH_INTERACT_RADIUS){
			notify('Stand next to your mech to repair it')
			emit('sfx',{kind:'full'})
			return false
		}
		if(p.repairDur>0)return true
		const q=repairQuote()
		if(!q.heal){
			const pool=p.cargo
			notify('Repair needs Metal, Wires & Wood in mech cargo · carrying '+Math.floor(pool.metal||0)+' Metal, '+Math.floor(pool.wires||0)+' Wires, '+Math.floor(pool.wood||0)+' Wood')
			emit('sfx',{kind:'full'})
			return false
		}
		p.repairHeal=q.heal;p.repairCost=q.cost;p.repairDur=q.time;p.repairing=.0001
		p.scavengeTarget=null;p.scavengeProgress=0;p.scavengeHold=false
		emit('sfx',{kind:'wrench',arg:'mech'})
		notify('Repairing '+q.heal+' hull · '+q.cost.metal+' Metal, '+q.cost.wires+' Wires, '+q.cost.wood+' Wood')
		return true
	}

	function boost(){
		if(p.cool>0||p.dead)return
		if(p.onFoot){notify('Board the mech to boost');return}
		if(!p.equippedMods.includes('boost')){
			emit('sfx',{kind:'sputter'})
			notify('Boost thrusters not installed · Assemble & equip the Boost module')
			return
		}
		const fuelMod=(p.equippedMods.includes('tank')?.78:1)*(p.equippedMods.includes('economizer')?.7:1)
		const burn=fuelMod*(p.infusions.drive?.52:1)*1.05
		if(p.fuel<1.5&&!refuel(true)){
			emit('sfx',{kind:'sputter'})
			notify('Out of gas · Scavenge a car')
			return
		}
		p.fuel=Math.max(0,p.fuel-burn)
		p.dir=p.yaw
		const duration=.203*(p.equippedMods.includes('burner')?1.5:1)
		p.dash=duration
		p.carryX=Math.sin(p.dir)*10.5;p.carryZ=Math.cos(p.dir)*10.5
		const servoFactor=p.equippedMods.includes('servos')?.78:1
		p.cool=2.48*servoFactor*parts.legs[p.legs].cooldown*(p.infusions.drive?.65:1)
		p.iframes=Math.max(.29,p.iframes)
		p.scavengeTarget=null;p.scavengeProgress=0;p.scavengeHold=false
		emit('sfx',{kind:'boost',extra:!!p.infusions.drive})
		if(coopRole!=='none')netSend('peerSfx',{kind:'boost',extra:!!p.infusions.drive,x:+p.x.toFixed(1),z:+p.z.toFixed(1)})
		emit('shake',{strength:.062})
	}

	// Only acquire an alien intersecting the firing line, once at trigger time.
	// A shot keeps its course if the alien dodges or the player turns.
	function firingTarget(base,d,range,local){
		let target=null,best=range
		for(const e of local){
			if(e.dead)continue
			const x=e.x-base.x,z=e.z-base.z
			const along=x*d.x+z*d.z
			if(along<=0||along>best||Math.abs(x*d.z-z*d.x)>e.r+.1)continue
			target=e;best=along
		}
		return target
	}

	// A barrel can extend through cover at point blank. Resolve that contact
	// through the same collision path as a round arriving from farther away.
	function muzzleBlock(base,muzzle){
		const x=muzzle.x-base.x,z=muzzle.z-base.z
		const steps=Math.ceil(Math.hypot(x,z)/.18)
		const probe={x:0,z:0}
		for(let i=1;i<=steps;i++){
			probe.x=base.x+x*i/steps;probe.z=base.z+z*i/steps
			if(nearby.some(o=>!o.dead&&overlap(o,probe,.09)))return probe
		}
		return null
	}

	function fireArmGun(armSide,gunId,t,origin=null,local=enemies){
		const w=(p.energy?energyGuns:guns)[gunId]
		const feederRate=!w.flame&&p.equippedMods.includes('feeder')?1.15:1
		const optics=!w.flame&&p.equippedMods.includes('sight')
		const sightRange=optics?1.12:1
		const dmgMult=optics?1.15:1
		p.armTimers[armSide]=w.delay/(parts.chassis[p.chassis].rate*feederRate)
		p.kickAnim[armSide]=1
		const d=direction(t)
		const base=origin??p
		const yaw=origin?p.mechYaw:p.yaw
		// Before the first rig render, use the neutral pose of the fitted arm.
		const lat=(armSide===0?-1:1)*[1.58,1.86,1.91][p.chassis]*.72
		const reach=[1.51,1.38,1.68,1.43][gunId]
		const muzzle=game.gunMuzzle?.(armSide,gunId,base,yaw)??{
			x:base.x+Math.sin(yaw)*reach+Math.cos(yaw)*lat,
			z:base.z+Math.cos(yaw)*reach-Math.sin(yaw)*lat,y:elevation(base.x,base.z)+1.65
		}
		const {x:ox,y:oy,z:oz}=muzzle
		const range=w.range*sightRange+.82
		const block=muzzleBlock(base,muzzle)
		const target=firingTarget(base,d,range,local)
		// Converge the offset bores on the sight line. Keep the aim point
		// ahead of the nozzle even with an alien pressed against the hull.
		const forward=(ox-base.x)*d.x+(oz-base.z)*d.z
		const focus=target?(target.x-base.x)*d.x+(target.z-base.z)*d.z:Math.min(range*.75,12)
		const depth=Math.max(.22,focus-forward)
		const cross=(ox-base.x)*d.z-(oz-base.z)*d.x
		const contact=!block&&target&&focus<=forward+.36?target:null
		// A target directly under the muzzle takes the first impact. Keep
		// penetrating rounds travelling forward instead of firing sideways.
		const correction=contact?0:Math.atan2(-cross,depth)
		const bore=t+(w.flame?clamp(correction,-.28,.28):correction)
		const travel=range-Math.max(0,forward)
		const life=travel/w.speed
		// One offset barrel may already line up with a second alien even
		// when the shared sight misses. Correct only pitch in that case.
		const aimed=target??firingTarget(muzzle,direction(bore),travel,local)
		const dist=aimed?Math.max(.25,distance(muzzle,aimed)):Math.min(12,travel)
		const endY=aimed?elevation(aimed.x,aimed.z)+([1.04,1.02,1.31,.66][aimed.k]??.92):
			oy+elevation(ox+Math.sin(bore)*dist,oz+Math.cos(bore)*dist)-elevation(ox,oz)
		const dy=(endY-oy)*w.speed/dist
		const netShots=[]
		const isFlame=!!w.flame
		const spread=w.spread??.116
		// Flamethrowers spray a fan of short-lived burning puffs that pierce everything in the cone — no fuel ammo needed!
		for(let i=0;i<w.pellets;i++){
			const a=bore+(i-(w.pellets-1)*.5)*spread
			const sd=direction(a)
			const sh={
				x:ox,y:oy,z:oz,dy,endY,angle:a,armSide,block,contact,
				dx:sd.x*w.speed,dz:sd.z*w.speed,
				life,maxLife:life,color:w.color,
				damage:w.damage*dmgMult,friendly:true,energy:p.energy,
				pierce:(gunId===2||isFlame)?[]:null,propHits:isFlame?[]:null,
				flame:isFlame,age:0
			}
			shots.push(sh)
			if(coopRole!=='none')netShots.push({
				x:+ox.toFixed(2),y:+oy.toFixed(3),z:+oz.toFixed(2),dy:+dy.toFixed(3),endY,angle:+a.toFixed(3),armSide,
				dx:+(sd.x*w.speed).toFixed(2),dz:+(sd.z*w.speed).toFixed(2),
				life:+sh.life.toFixed(3),maxLife:+life.toFixed(3),color:w.color,energy:!!p.energy,gunId,
				pierce:(gunId===2||isFlame),flame:isFlame
			})
		}
		if(netShots.length)netSend('pShot',{shots:netShots})
		emit('sfx',{kind:'shoot',arg:gunId,extra:p.energy,armSide})
		emit('fire',{strength:[.028,.085,.125,.035][gunId]??.04,armSide})
	}

	function throwPunch(armSide,t,localEnemies){
		const rate=parts.chassis[p.chassis].rate
		p.armTimers[armSide]=.46/rate
		p.punchAnim[armSide]=1
		const sideSign=armSide===0?-1:1
		const d=direction(t)
		const strikeX=p.x+d.x*2.1+Math.cos(t)*sideSign*.38
		const strikeZ=p.z+d.z*2.1-Math.sin(t)*sideSign*.38
		const strike={x:strikeX,z:strikeZ}
		const baseDmg=p.infusions.weapon?15:10
		const dmgMult=p.equippedMods.includes('hammer')?1.45:1
		const punchDmg=baseDmg*dmgMult
		let landed=false

		for(const e of localEnemies){
			if(e.dead)continue
			if(distance(e,strike)<e.r+1.25){
				const heavy=armored(e),stun=heavy?0:.155,push=heavy?0:.32
				damage(e,punchDmg,{stun,px:d.x*push,pz:d.z*push})
				e.stun=Math.max(e.stun,stun)
				if(push)move(e,d.x*push,d.z*push)
				landed=true
			}
		}
		// Check shield pillars on the perimeter first
		for(const b of map.bases)if(b.shield&&distance(strike,b)<baseRadius(b)+1.8){
			for(const post of b.pillars){
				if(!post.dead&&distance(post,strike)<post.r+1.25){
					damage(post,punchDmg)
					landed=true
				}
			}
		}
		// Smash destructible props, trees, cars & unshielded base structures in punch reach!
		for(const o of nearby){
			if(o.dead)continue
			if(!o.base?.shield&&o.propKind!=='vein'&&o.hp&&overlap(o,strike,1.05)){
				damage(o,punchDmg)
				landed=true
			}
		}
		emit('sfx',{kind:'punch',extra:landed,armSide})
		if(coopRole!=='none')netSend('peerSfx',{kind:'punch',extra:landed,x:+p.x.toFixed(1),z:+p.z.toFixed(1)})
		emit('punch',{armSide,landed,x:strikeX,z:strikeZ})
		emit('shake',{strength:landed?.085:.028})
		if(landed)hit(strike,p.infusions.weapon?0xdf7eff:0xffc258,9)
	}

	function finishCinematic(){
		p.cinematic=0;p.cineHold=false;p.introGreeted=false
		updateNear();save()
		emit('briefing')
	}
	function tickCinematic(dt){
		const cur=p.cinematic
		const inTransition=(cur>=2.4&&cur<3.9)||(cur>=6.0&&cur<7.3)||(cur>=9.2&&cur<10.6)
		const stepDt=inTransition?dt*.30:dt
		const stop=[2.4,6,9.2,10.6,13.4].find(t=>p.cinematic<t&&p.cinematic+stepDt>=t)
		if(!p.cineHold){
			p.cinematic=stop??p.cinematic+stepDt
			p.cineHold=!!stop
		}
		if(!p.cineHold)p.elapsed+=dt
		const t=p.cinematic
		const homeSite=rescueSites[0]
		if(homeSite){
			const sn=npcs.find(n=>n.key===homeSite.key)
			if(sn&&sn.state==='stranded')sn.heading=-Math.PI/2
		}
		for(const e of enemies){
			if(e.dead)continue
			if(homeSite&&e.site===homeSite.key){
				if(e.cinePhase===undefined)e.cinePhase=e.phase||0
				const ang=e.t*.33+e.cinePhase
				e.x=homeSite.x+Math.sin(ang)*(homeSite.r+4.2)
				e.z=homeSite.z+Math.cos(ang)*(homeSite.r+4.2)
				e.yaw=ang+Math.PI*.5
				e.t+=dt;e.gait=.62;e.flash=0
				continue
			}
			if(!e.site&&!inYard(e.x,e.z)&&Math.hypot(e.x,e.z)<48){
				if(!e.cineHome)e.cineHome={x:e.x,z:e.z,a:(e.x*1.3+e.z*2.1)%TAU,s:1.15+Math.abs(e.x*7+e.z*3)%1.5}
				e.t+=dt;e.gait=.62;e.flash=0
				const a=e.cineHome.a+Math.sin(e.t*.55+e.cineHome.s*2.1)*1.1
				const nx=e.cineHome.x+Math.cos(a)*e.cineHome.s,nz=e.cineHome.z+Math.sin(a)*e.cineHome.s
				e.yaw=Math.atan2(nx-e.x||1,nz-e.z||0)
				e.x=nx;e.z=nz
			}
		}
		if(t>=cinematicTime)finishCinematic()
	}

	function tick(dt,controls={}){
		if(p.cinematic>0){tickCinematic(dt);return}
		if(p.montage>0){tickMontage(dt);return}
		// On foot before the first mech is built: the intro runs inside the sealed Junkyard with the world frozen.
		if(p.onFoot&&!p.hasMech){tickOnFoot(dt,controls);return}
		if(p.dead&&coopRole!=='host')return
		const {dx=0,dz=0,aim=null,fire=false,sprint=false}=p.dead?{}:controls
		p.elapsed+=dt
		if(!p.dead){
			if(p.cheats?.infiniteFuel)p.fuel=p.maxFuel
			const sCap=maxShield()
			if(p.shieldBreak>0){
				// Shield HP hit zero: emitter is offline for its cooldown, then restarts at full HP.
				p.shieldBreak-=dt
				if(p.shieldBreak<=0){
					p.shieldBreak=0
					if(sCap>0){
						p.shield=sCap;p.shieldDelay=0
						hit(p,0xcd6bff,16)
						emit('sfx',{kind:'shieldRestart'})
						sharedNotify('Shield restarted')
					}
				}
			}else if(sCap&&p.shield<sCap){
				p.shieldDelay-=dt
				if(p.shieldDelay<=0){
					p.shield=Math.min(sCap,p.shield+1)
					p.shieldDelay=.16
				}
			}
			p.cool=Math.max(0,p.cool-dt);p.dash-=dt;p.iframes-=dt
			p.playerIframes=Math.max(0,(p.playerIframes||0)-dt)
			p.pistolCool=Math.max(0,(p.pistolCool||0)-dt)
			p.turretCool=Math.max(0,(p.turretCool||0)-dt)
			p.missileCool=Math.max(0,(p.missileCool||0)-dt)
			p.recallCool=Math.max(0,(p.recallCool||0)-dt)
			p.mechDefendCool=Math.max(0,(p.mechDefendCool||0)-dt)
			for(let s=0;s<2;s++){
				p.armTimers[s]=Math.max(0,p.armTimers[s]-dt)
				p.punchAnim[s]=Math.max(0,p.punchAnim[s]-dt*2.85)
				p.kickAnim[s]=Math.max(0,p.kickAnim[s]-dt*6.2)
			}
		}
		// 10-minute Day (0..600s) and 5-minute Night (600..900s) with smooth 20s dusk/dawn transitions.
		const cyclePhase=p.elapsed%CYCLE_LEN
		game.night=cyclePhase<590?0:cyclePhase<610?(cyclePhase-590)/20:cyclePhase<890?1:1-(cyclePhase-890)/20

		let walking=0
		if(!p.dead&&p.onFoot){
			// On foot in the open world (after exiting the mech): walk, scavenge, shoot the unlimited-ammo pistol, repair.
			walking=tickPlayerFoot(dt,controls)
		}else if(!p.dead){
			walking=Math.min(1,Math.hypot(dx,dz))
			// The tank automatically pulls a stored Gas can from inventory whenever it runs low (below 40 Fuel),
			// so carried Gas keeps the mech running without needing F.
			if(p.fuel<40&&p.fuel<p.maxFuel-.5)refuel(true)
			if(walking>0&&p.fuel<=.05)refuel(true)
			const outOfGas=p.fuel<=.05
			if(outOfGas&&walking>.2&&p.elapsed>gasWarnAt){
				gasWarnAt=p.elapsed+3.4
				emit('sfx',{kind:'sputter'})
				notify('Out of gas · Scavenge a car!')
			}
			const beforeX=p.x,beforeZ=p.z
			const servoSpeed=p.equippedMods.includes('servos')?1.2:1
			const gasThrottle=outOfGas?.36:1
			const sprinting=!!sprint&&walking>0
			const sprintSpeed=sprinting?1.45:1
			const speed=5.39*servoSpeed*sprintSpeed*gasThrottle*parts.legs[p.legs].speed*parts.chassis[p.chassis].speed*dt
			const boosting=p.dash>0
			if(boosting){
				// Direct boost thrust (flames in view.js) — no blue particle bursts!
				const d=direction(p.dir)
				drive(d.x*dt*22,d.z*dt*22)
			}else{
				if(walking>0)drive(speed*dx,speed*dz)
				// Thrust momentum bleeds off smoothly into normal walking speed after the boost ends.
				const carry=Math.hypot(p.carryX,p.carryZ)
				if(carry>.05){
					const ox=p.x,oz=p.z
					drive(p.carryX*dt,p.carryZ*dt)
					const carried=Math.hypot(p.x-ox,p.z-oz)
					const decay=Math.exp(-6.5*dt)
					if(carried<carry*dt*.3*(p.cheats?.mechSpeed??1)){p.carryX=0;p.carryZ=0}
					else{p.carryX*=decay;p.carryZ*=decay}
				}else{p.carryX=0;p.carryZ=0}
			}

			const xMove=p.x-beforeX,zMove=p.z-beforeZ
			const travelled=Math.hypot(xMove,zMove)
			// Gas drain (0.145/m base — halved; sprinting drains 1.25x faster) reduced by fuel modules and tracks.
			if(travelled>0&&p.dash<=0&&p.fuel>0&&!p.cheats?.infiniteFuel){
				const burnRate=.145*(sprinting?1.25:1)*(p.equippedMods.includes('tank')?.78:1)*(p.equippedMods.includes('economizer')?.7:1)*(p.legs===2?1.12:1)
				p.fuel=Math.max(0,p.fuel-travelled*burnRate)
				if(p.fuel<=0)refuel(true)
			}
			const gliding=p.dash<=0&&Math.hypot(p.carryX,p.carryZ)>1.4
			const sliding=(boosting||gliding)&&p.legs!==2
			if(!sliding){
				// Foot-plant cadence matched to the rendered leg gait: view scale .78 x the leg's half cycle (2*reach).
				const stride=[.78*2*1.06,.78*2*.58,.78*4*(4*.98+TAU*.44)/30,.78*2*.52,.78*2*.62][p.legs]
				const before=p.walk
				p.walk+=travelled
				// Hover legs glide silently instead of stomping footsteps.
				if(p.legs!==4&&Math.floor(p.walk/stride)>Math.floor(before/stride)){
					const left=Math.floor(p.walk/stride)%2===0
					emit('sfx',{kind:'step',arg:p.legs,left})
					// Bipedal reverse-joint & multi-leg crawler: a dust puff kicks up at the planted foot.
					if(p.legs===0||p.legs===3){
						const fw=Math.sin(p.heading),fz=Math.cos(p.heading),rtx=Math.cos(p.heading),rtz=-Math.sin(p.heading),side=left?-1:1
						const off=p.legs===0?.6:.92
						emit('dust',{x:p.x+rtx*side*off+fw*.14,z:p.z+rtz*side*off+fz*.14,heading:p.heading,kind:p.legs})
					}
				}
			}
			// Wheel-strut quadruped, tank tracks and hover legs kick up ground dust continuously while moving.
			if(travelled>0.0005&&(p.legs===1||p.legs===2||p.legs===4)){
				p.dustAcc=(p.dustAcc||0)+travelled
				const gap=p.legs===2?.72:p.legs===1?.95:1.35
				if(p.dustAcc>=gap){
					p.dustAcc=0
					emit('dust',{x:p.x,z:p.z,heading:p.heading,kind:p.legs,sprint:!!(sprinting||boosting)})
				}
			}
			p.walking=walking
			const stride=sliding?.43:travelled>.00001?1:0
			p.gait+=(stride-p.gait)*(1-Math.exp(-16*dt))

			// Slow, heavy mechanical leg-turn lerp instead of instant angle snapping!
			if(travelled>.00001){
				const targetHeading=angle(xMove,zMove)
				const diff=shortAngle(p.heading,targetHeading)
				const maxTurnRate=[3.9,5.7,3.5,5.1,6.4][p.legs]||4.4
				p.heading+=clamp(diff*6.4,-maxTurnRate,maxTurnRate)*dt
			}
			updateNear()

			if(game.near===home&&(cargoUsed()>0||p.fuel<35)){
				unloadCargo()
			}

			if(p.scavengeTarget){
				const tObj=p.scavengeTarget
				const maxDist=tObj.r+scavengeReach()+.45
				if(tObj.dead||!p.scavengeHold||fire||distance(p,tObj)>maxDist){
					p.scavengeTarget=null
					p.scavengeProgress=0
					p.scavengeHold=false
				}else{
					const duration=tObj.scavengeTime||2.4
					const prevTick=Math.floor(p.scavengeProgress*5.5)
					p.scavengeProgress+=dt/duration
					if(Math.floor(p.scavengeProgress*5.5)>prevTick){
						emit('sfx',{kind:'wrench',arg:tObj.propKind,extra:prevTick%2===1})
						hit(tObj,0xffc64d,3)
					}
					if(p.scavengeProgress>=1){
						completeScavenge(tObj)
					}
				}
			}
		}

		// Scavenged / destroyed piles and cars never respawn: the island's salvage is finite.
		map.stepFlashes?.(dt)

		const squad=activeMechs()
		if(coopRole==='guest'){
			// Smoothly interpolate Host-authoritative enemies & NPCs between 18 Hz network ticks!
			const blend=1-Math.exp(-15*dt)
			for(const b of map.bases)if(b.active)b.flash=Math.max(0,(b.flash||0)-dt)
			for(const e of enemies){
				if(e.dead)continue
				e.t+=dt;e.flash-=dt;e.burn=Math.max(0,(e.burn||0)-dt)
				if(e.tx!=null){
					e.x+=(e.tx-e.x)*blend
					e.z+=(e.tz-e.z)*blend
					e.yaw+=shortAngle(e.yaw,e.tYaw??e.yaw)*blend
				}
				if(!p.dead&&e.gait>.45&&distance(e,p)<10)callOut(e)
				// Boost-ramming an alien on Guest sends authoritative ram hit to Host!
				if(!p.dead&&p.dash>0&&e.stun<=0&&distance(e,p)<p.r+e.r+.14){
					e.stun=.37
					damage(e,parts.legs[p.legs].ram,{stun:.37})
				}else e.stun=Math.max(0,(e.stun||0)-dt)
				if(!p.dead&&!(p.dash>0)){
					const min=p.r+e.r+.06,gx=p.x-e.x,gz=p.z-e.z,gd=Math.hypot(gx,gz)
					if(gd<min){
						const nx=gd>.0001?gx/gd:1,nz=gd>.0001?gz/gd:0
						move(p,nx*(min-gd),nz*(min-gd))
					}
				}
			}
			for(const n of npcs){
				if(n.state==='saved')continue
				if(n.state==='down')n.downTimer=Math.max(0,n.downTimer-dt)
				if(n.tx!=null){
					n.x+=(n.tx-n.x)*blend
					n.z+=(n.tz-n.z)*blend
				}
			}
		}else{
			for(const b of map.bases){
				if(!b.active)continue
				b.flash=Math.max(0,(b.flash||0)-dt)
				if(b.shield)continue
				const anyInZone=squad.some(m=>distance(m,b)<baseRadius(b)+21.4)
				if(!anyInZone)continue
				for(const gun of b.guns){
					if(gun.dead)continue
					gun.reload-=dt
					if(gun.reload>0)continue
					let gunTarget=null,gunBest=16.5
					for(const m of squad){
						const dm=distance(m,gun)
						if(dm<gunBest){gunBest=dm;gunTarget=m}
					}
					if(!gunTarget)continue
					gun.reload=2.56-b.tier*.211
					const a=angle(gunTarget.x-gun.x,gunTarget.z-gun.z),d=direction(a)
					emit('sfx',{kind:'alienShot',source:gun})
					// Alien turret laser blasts fly 2x faster (17.46 m/s)!
					const es={
						x:gun.x+d.x*1.88,z:gun.z+d.z*1.88,dx:d.x*17.46,dz:d.z*17.46,
						angle:a,age:0,life:.97,damage:9+2*b.tier,color:0xff3949,baseId:b.id
					}
					shots.push(es)
					if(coopRole==='host')netSend('eShot',{shot:es})
				}
			}
		}

		const local=coopRole==='guest'
			?enemies.filter(e=>!e.dead&&(e.raider||e.poiId||Math.abs(e.x-p.x)<26&&Math.abs(e.z-p.z)<26))
			:enemies.filter(e=>!e.dead&&(e.raider||e.poiId||squad.some(m=>Math.abs(e.x-m.x)<26&&Math.abs(e.z-m.z)<26)))
		if(coopRole!=='guest'){
			const followersNow=npcs.filter(n=>n.state==='follow')
			for(const e of local){
				if(e.dead)continue
				e.t+=dt;e.reload-=dt;e.flash-=dt;e.stun-=dt;e.burn=Math.max(0,(e.burn||0)-dt)
				const site=e.site?siteByKey(e.site):null
				const siteNpc=site?npcs.find(n=>n.key===site.key):null
				const guardAlerted=siteNpc&&siteNpc.state==='stranded'&&(
					e.hp<e.max||
					squad.some(m=>Math.hypot(m.x-site.x,m.z-site.z)<=(site.r||4)+18||Math.hypot(m.x-e.x,m.z-e.z)<=14)
				)
				if(siteNpc&&siteNpc.state==='stranded'&&!guardAlerted){
					// Rooftop guards circle the building, keeping the survivor trapped, until any mech approaches or attacks!
					const ang=e.t*.33+(e.phase||0)
					const tx=site.x+Math.sin(ang)*(site.r+4.2),tz=site.z+Math.cos(ang)*(site.r+4.2)
					const dxo=tx-e.x,dzo=tz-e.z,disto=Math.hypot(dxo,dzo)||1
					e.yaw=Math.atan2(dxo,dzo)
					e.gait=Math.min(1,disto/2)
					move(e,(dxo/disto)*2.05*dt,(dzo/disto)*2.05*dt)
					continue
				}
				// Pick the nearest target among ALL active player mechs, conscious followers, and (for night raiders) Junkyard defenses/walls/HQ!
				let tp=squad[0],tx=tp.x,tz=tp.z,tr=tp.r||.743,td=Math.hypot(tx-e.x,tz-e.z)
				for(let mi=1;mi<squad.length;mi++){
					const m=squad[mi],md=Math.hypot(m.x-e.x,m.z-e.z)
					if(md<td){tp=m;tx=m.x;tz=m.z;tr=m.r||.743;td=md}
				}
				for(const n of followersNow){
					const nd=Math.hypot(n.x-e.x,n.z-e.z)
					if(nd<td&&nd<12.5){tp=n;tx=n.x;tz=n.z;tr=n.r;td=nd}
				}
				if(e.raider){
					// Night raiders actively hunt the player (and smash any player-built ad-hoc base defenses or Junkyard walls/HQ in their path!).
					for(const df of defenses){
						if(df.dead)continue
						const dd=Math.hypot(df.x-e.x,df.z-e.z)
						if(dd<Math.min(td,11)){tp=df;tx=df.x;tz=df.z;tr=df.r;td=dd}
					}
					for(const w of map.yardWalls||[]){
						if(w.dead)continue
						const wx=clamp(e.x,w.x-w.r,w.x+w.r),wz=clamp(e.z,w.z-(w.rz||w.r),w.z+(w.rz||w.r))
						const wd=Math.hypot(wx-e.x,wz-e.z)
						if(wd<Math.min(td,5.5)){tp=w;tx=wx;tz=wz;tr=.5;td=wd}
					}
					if(td>12&&map.workshop&&!map.workshop.dead&&Math.hypot(e.x-home.x,e.z-home.z)<28){
						tp=map.workshop;tx=tp.x;tz=tp.z;tr=3.9;td=Math.hypot(tx-e.x,tz-e.z)
					}
				}
				const d=td
				if(d>25&&!e.raider&&!e.poiId)continue
				const post=map.bases[e.baseId]
				const perimeter=post?baseRadius(post):0,fromPost=post?distance(post,e):0
				const targetAtHome=!e.raider&&!e.poiId&&(tp===p||tp?.isPeer)&&distance(home,tp)<=2.96
				const chase=e.raider||!!e.poiId||!!guardAlerted||(d<(11.63+game.night*3.75+(post?2:0))&&!targetAtHome&&(!post||fromPost<perimeter+20.4||d<8))
				if(chase&&tp===p)callOut(e)
				const offset=chase?0:Math.sin(e.t*.81)*.018
				e.yaw=chase?angle(tx-e.x,tz-e.z):e.yaw+offset*dt*60
				// Crushers commit to a direction before discharging. Side-step the
				// telegraph or dash through it. Punches cannot interrupt the charge.
				if(e.k===2&&chase&&d<10&&e.reload<=0&&!e.charge){
					e.charge=.76;e.arcYaw=e.yaw
					emit('sfx',{kind:'crystal',source:e})
				}
				if(e.charge>0){
					e.charge=Math.max(0,e.charge-dt)
					e.yaw=e.arcYaw;e.gait=0
					if(!e.charge){
						const v=direction(e.yaw)
						const shot={x:e.x,z:e.z,angle:e.yaw,baseId:e.baseId,dx:v.x*19,dz:v.z*19,
							color:0xc352ff,arc:true,life:.65,age:0,damage:e.damage+3}
						e.reload=3.3-game.night*.5
						shots.push(shot)
						emit('sfx',{kind:'alienShot',source:e,arg:2})
						if(coopRole==='host')netSend('eShot',{shot})
					}
					continue
				}
				const ranged=e.k===0||e.k===1
				let eSpeed=chase?(ranged&&d<6.12?(d<3?-1.26:.05):e.speed):.52
				if(e.stun>0)eSpeed=0
				if(post&&!chase&&e.stun<=0){
					// Patrol outside the actual shield instead of walking into its centre.
					const outward=angle(e.x-post.x,e.z-post.z)
					const error=fromPost-perimeter-6
					if(error>6){e.yaw=outward+Math.PI;eSpeed=2.87}
					else if(post.shield){
						e.yaw=outward+(e.eid%2?1:-1)*(Math.PI/2+clamp(error*.24,-1.3,1.3))
						eSpeed=1.12
					}
				}
				if(!chase&&(tp===p||tp?.isPeer)&&distance(home,e)<5.5)e.yaw=angle(e.x-home.x,e.z-home.z)
				const edx=Math.sin(e.yaw),edz=Math.cos(e.yaw)
				let X=edx*eSpeed,Z=edz*eSpeed
				if(chase&&ranged&&d<8){X+=edz*Math.sin(e.t)*1.386;Z-=edx*Math.sin(e.t)*1.386}
				for(const other of local){
					if(other===e||other.dead||Math.abs(other.x-e.x)>2.2||Math.abs(other.z-e.z)>2.2)continue
					const s=distance(e,other)||.01
					const push=Math.max(0,e.r+other.r+.257-s)*4/s
					X+=(e.x-other.x)*push;Z+=(e.z-other.z)*push
				}
				if(chase&&!ranged&&d<=tr+e.r+.08){
					const inward=X*edx+Z*edz
					if(inward>0){X-=edx*inward;Z-=edz*inward}
				}
				e.gait=Math.min(1,Math.hypot(X,Z)/e.speed)
				move(e,X*dt*(1+.22*game.night),Z*dt*(1+.22*game.night))
				e.bite=Math.max(0,(e.bite||0)-dt)
				if(Math.hypot(tx-e.x,tz-e.z)<tr+e.r+.22&&(!e.bite||tp.dash>0)){
					if(e.stun<=0&&!(tp.dash>0))e.bite=e.k===2?1.35:.94
					if(tp===p){
						if(!p.onFoot&&p.dash>0&&e.stun<=0){e.stun=.37;damage(e,parts.legs[p.legs].ram)}
						else if(p.onFoot){if(e.stun<=0){hurtPlayer(e.damage);e.stun=Math.max(e.stun,.55)}}
						else if(e.stun<=0)hurt(e.damage)
					}else if(tp?.isPeer){
						if((tp.dash||0)<=0&&e.stun<=0){
							e.stun=.35
							if(coopRole==='host')netSend('meleeHurt',{peerId:tp.id,dmg:e.damage})
						}
					}else if(tp?.yardHQ||tp?.yardWall||tp?.key&&basePieces.some(b=>b.key===tp.key)){
						if(e.stun<=0){
							damageStructureTarget(tp,e.damage,{x:tx,z:tz})
							if(tp.key==='spikes')damage(e,10)
							e.stun=Math.max(e.stun,.35)
						}
					}else if(e.stun<=0){
						damageNPC(tp,e.damage)
						e.stun=Math.max(e.stun,.35)
					}
					move(e,-edx*dt*3,-edz*dt*3)
				}
				for(const m of squad)if(!m.dead)separateAlienFrom(e,m,m.r||.743,m===p&&!(p.dash>0))
				if(p.onFoot&&p.hasMech&&!p.dead)separateAlienFrom(e,{x:p.mechX,z:p.mechZ},.743,false)
				if(chase&&ranged&&d<10.5&&e.reload<=0&&!e.dead){
					e.reload=rng(1.76,2.83)-game.night*.48
					emit('sfx',{kind:'alienShot',arg:e.k,source:e})
					// Alien ranged laser blasts fly 2x faster (13.08 m/s)!
					const es={x:e.x,z:e.z,angle:e.yaw,baseId:e.baseId,dx:edx*13.08,dz:edz*13.08,color:e.k?0xb7ff32:0xff4217,life:1.31,age:0,damage:e.damage}
					shots.push(es)
					if(coopRole==='host')netSend('eShot',{shot:es})
				}
			}
		}

		tickNPCs(dt)
		tickPOIs(dt)
		tickDrawbridges(dt)
		tickWeather(dt)
		tickDropships(dt)
		// Player-built base defenses (auto-gates + auto-turrets) and Night Junkyard Raid Waves!
		for(let i=defenses.length-1;i>=0;i--){
			const d=defenses[i]
			if(d.dead){defenses.splice(i,1);continue}
			if(d.key==='gate'){
				const want=squad.some(m=>Math.hypot(m.x-d.x,m.z-d.z)<4.3)||npcs.some(n=>n.state==='follow'&&Math.hypot(n.x-d.x,n.z-d.z)<4.3)
				d.open=clamp((d.open||0)+(want?1:-1)*dt*4.5,0,1)
			}else if(d.key==='turret'&&d.powered&&coopRole!=='guest'){
				d.cool=Math.max(0,(d.cool||0)-dt)
				let best=null,bestD=18
				for(const e of enemies){
					if(e.dead)continue
					const ed=Math.hypot(e.x-d.x,e.z-d.z)
					if(ed<bestD){bestD=ed;best=e}
				}
				if(best){
					const a=angle(best.x-d.x,best.z-d.z)
					d.aim=(d.aim||0)+shortAngle(d.aim||0,a)*Math.min(1,dt*14)
					if(d.cool<=0&&Math.abs(shortAngle(d.aim,a))<.15){
						d.cool=.55
						const dir=direction(a),sp=34
						const sx=d.x+dir.x*1.24,sz=d.z+dir.z*1.24,sy=elevation(d.x,d.z)+towerHeight
						const endY=elevation(best.x,best.z)+.95
						const flight=Math.max(.5,bestD-1.24)/sp
						const sh={x:sx,y:sy,z:sz,dy:(endY-sy)/flight,endY,flight,startY:sy,angle:a,
							dx:dir.x*sp,dz:dir.z*sp,life:.6,maxLife:.6,color:0x7affd4,damage:14,friendly:true,age:0}
						shots.push(sh)
						emit('sfx',{kind:'shoot',arg:0,extra:false,source:d})
						if(coopRole==='host')netSend('pShot',{shots:[{...sh,gunId:0}]})
					}
				}
			}
		}
		if(coopRole!=='guest'&&p.hasMech&&!game.hqDestroyed){
			const dayNum=1+Math.floor(p.elapsed/CYCLE_LEN)
			const defeated=(map.bases||[]).filter(b=>!b.boss&&!b.active).length
			if(game.night>.5){
				if(!game.waveActive){
					game.waveActive=true;game.waveNum=dayNum;waveClock=2.5;waveSpawned=0
					if(waveDayAnnounced!==dayNum){
						waveDayAnnounced=dayNum
						const atYard=distance(p,home)<38
						sharedNotify(`NIGHT WAVE ${dayNum} · Alien dropships inbound on ${atYard?'the Junkyard':'your position'}!`)
					}
				}
				// Scale wave size and enemy power with how many alien sub-bases have been defeated (0..6).
				const maxWave=5+defeated*3
				waveClock-=dt
				if(waveClock<=0&&waveSpawned<maxWave){
					waveClock=Math.max(9,16-defeated)
					const batch=Math.min(3+Math.floor(defeated/2),maxWave-waveSpawned)
					const anchor=squad[Math.floor(rng(0,squad.length))]||p
					let dropX=anchor.x,dropZ=anchor.z
					for(let tries=0;tries<16;tries++){
						const a=rng(0,TAU),rad=rng(24,34)
						const rx=anchor.x+Math.sin(a)*rad,rz=anchor.z+Math.cos(a)*rad
						if(inland(rx,rz)>3){dropX=rx;dropZ=rz;break}
					}
					const specs=[]
					for(let bi=0;bi<batch;bi++){
						const rRoll=rng()
						let k=3,tier=0
						if(defeated===0){
							k=rRoll<.25?1:3;tier=0
						}else if(defeated===1){
							k=rRoll<.15?0:rRoll<.5?1:3;tier=1
						}else{
							const crushChance=.1+defeated*.04
							k=rRoll<crushChance?2:rRoll<crushChance+.3?0:rRoll<crushChance+.6?1:3
							tier=Math.min(3,defeated-1)
						}
						specs.push({k,tier,raider:true})
						waveSpawned++
					}
					callDropship(dropX,dropZ,specs)
				}
			}else if(game.waveActive&&game.night<.25){
				game.waveActive=false
				// Morning breaks: stop waves and clear remaining night raiders.
				for(const e of enemies){
					if(!e.dead&&e.raider){
						e.dead=true
						if(e.eid)recentDeadEids.push(e.eid)
					}
				}
				sharedNotify(`Dawn breaks · Night Wave ${game.waveNum} over!`)
			}
		}
		if(!p.dead){
			tickFootMech(dt)
			tickTurret(dt)
		}

		if(!p.dead&&!p.onFoot){
			// The top half (torso + arms) ALWAYS turns to face the aim target (mouse cursor / aim stick), not only while firing.
			p.aiming=aim!=null?1:0
			// Smooth upper-torso aim slew; snaps promptly enough for crisp shooting while looking weighty
			const targetYaw=aim!=null?aim:(walking>.12?angle(dx,dz):null)
			if(targetYaw!=null){
				const yawDiff=shortAngle(p.yaw,targetYaw)
				const maxTorsoRate=aim!=null?12:5.2
				p.yaw+=clamp(yawDiff*12,-maxTorsoRate,maxTorsoRate)*dt
			}

			if(fire&&p.dash<=0){
				const aimDir=aim??p.yaw
				const bothGuns=p.arms[0]>=0&&p.arms[1]>=0
				const bothFists=p.arms[0]===-1&&p.arms[1]===-1
				if(bothFists){
					// Alternate Left and Right lumbering hydraulic haymaker punches!
					const s=p.nextPunchSide
					if(p.armTimers[0]<=.22/parts.chassis[p.chassis].rate&&p.armTimers[1]<=.22/parts.chassis[p.chassis].rate&&p.armTimers[s]<=0){
						throwPunch(s,aimDir,local)
						p.nextPunchSide=1-s
					}
				}else{
					for(let s=0;s<2;s++){
						const wId=p.arms[s]
						if(wId>=0){
							if(p.armTimers[s]<=0){
								fireArmGun(s,wId,aimDir,null,local)
								if(bothGuns&&p.armTimers[1-s]<=0){
									const feederRate=!guns[p.arms[1-s]].flame&&p.equippedMods.includes('feeder')?1.15:1
									const otherDelay=(p.energy?energyGuns:guns)[p.arms[1-s]].delay*.5
									p.armTimers[1-s]=otherDelay/(parts.chassis[p.chassis].rate*feederRate)
								}
							}
						}else if(p.armTimers[s]<=0){
							// One gun + one free fist: throw close-quarters punches when targets are nearby!
							const closeTarget=local.some(e=>!e.dead&&distance(p,e)<3.1)||nearby.some(o=>!o.dead&&o.hp&&distance(p,o)<o.r+2.4)
							if(closeTarget)throwPunch(s,aimDir,local)
						}
					}
				}
			}
		}

		for(let i=shots.length-1;i>=0;i--){
			const s=shots[i]
			s.life-=dt;s.age+=dt
			const contact=s.contact
			s.contact=null
			if(s.block){
				s.x=s.block.x;s.z=s.block.z;s.block=null
			}else{
				s.x+=s.dx*dt;s.z+=s.dz*dt
			}
			if(s.flight){
				// Tower rounds stay high over the fence and drop into their target.
				const t=Math.min(1,s.age/s.flight)
				s.y=s.startY+(s.endY-s.startY)*t*t
				s.dy=t<1?2*t*(s.endY-s.startY)/s.flight:0
			}else if(s.dy){
				s.y=(s.dy<0?Math.max:Math.min)(s.endY,s.y+s.dy*dt)
				if(s.y===s.endY)s.dy=0
			}
			if(s.life<=0||s.y!=null&&s.y<elevation(s.x,s.z)){shots.splice(i,1);continue}
			const shield=map.bases.find(b=>b.shield&&distance(s,b)<baseRadius(b)+.035)
			if(shield){
				const post=shield.pillars.find(o=>!o.dead&&overlap(o,s,.14))
				if(post&&s.friendly){
					if(s.visual)hit(post,0xef71ff,3)
					else damage(post,s.damage)
				}else{shield.flash=.149;hit(s,0xdc6cff,3);if(s.friendly&&!s.visual)emit('sfx',{kind:'shieldDeflect'})}
				shots.splice(i,1);continue
			}
			if(s.friendly){
				// Flame puffs bathe a wider patch and pass through targets, scorching each one only once.
				const fRange=s.flame?1.9:1.4,fRad=s.flame?.36:.221
				for(const e of s.flight?enemies:local){
					if(e.dead||s.pierce?.includes(e))continue
					if(e!==contact&&(Math.abs(s.x-e.x)>fRange||!overlap(e,s,fRad)))continue
					if(s.visual)hit(e,s.color,3)
					else{
						damage(e,s.damage)
						if(s.flame)e.burn=Math.max(e.burn||0,.4)
					}
					if(s.pierce)s.pierce.push(e)
					else{s.life=0;break}
				}
			}else if(!p.dead&&distance(s,p)<p.r+(s.arc?.34:.153)){
				if(p.onFoot)hurtPlayer(s.damage);else hurt(s.damage)
				s.life=0
			}
			else if(!s.friendly&&coopRole!=='guest')for(const n of npcs){
				if(n.state==='follow'&&distance(s,n)<n.r+.22){damageNPC(n,s.damage);s.life=0;break}
			}
			// Placed barriers, gates, turrets, floodlights, and Junkyard walls block alien blasts & bullets!
			if(s.life>0&&!s.friendly){
				const sRad=s.arc?.34:.16
				for(const d of defenses){
					if(d.dead)continue
					let hitD=false
					if(d.key==='barrier'||d.key==='spikes'){
						const c=Math.cos(-(d.rot||0)),sn=Math.sin(-(d.rot||0))
						const dx=s.x-d.x,dz=s.z-d.z
						const lx=dx*c-dz*sn,lz=dx*sn+dz*c
						hitD=Math.abs(lx)<(d.key==='spikes'?1.5:3.0)+sRad&&Math.abs(lz)<(d.key==='spikes'?.6:.5)+sRad
					}else{
						hitD=Math.hypot(s.x-d.x,s.z-d.z)<(d.r||1)+sRad
					}
					if(hitD){
						if(coopRole!=='guest')damageStructureTarget(d,s.damage,{x:s.x,z:s.z})
						else hit({x:s.x,z:s.z},0xffbc48,4)
						s.life=0;break
					}
				}
				if(s.life>0)for(const w of map.yardWalls||[]){
					if(w.dead)continue
					if(overlap(w,s,sRad)){
						if(coopRole!=='guest')damageStructureTarget(w,s.damage,{x:s.x,z:s.z})
						else hit({x:s.x,z:s.z},0xffbc48,4)
						s.life=0;break
					}
				}
			}
			if(s.life>0)for(const o of s.flight?map.blocks:nearby){
				if(o.dead||!overlap(o,s,s.flame?.2:.09))continue
				if(s.flight){
					if(o.yardWall||o.gate){
						// Maintain clearance even when the target is pressed up against the fence.
						s.y=Math.max(s.y,elevation(o.x,o.z)+(o.gate?4.3:o.top+.16))
						continue
					}
					if(o.top&&s.y>elevation(o.x,o.z)+o.top)continue
				}
				if(s.friendly&&(o.hp||o.base&&(!o.base.shield||o.type==='pillar'))){
					if(s.flame){
						if(!s.propHits)s.propHits=[]
						if(s.propHits.includes(o))continue
						s.propHits.push(o)
						if(s.visual)hit(o,s.color,3)
						else damage(o,s.damage)
						continue
					}
					if(s.visual)hit(o,s.color,3)
					else damage(o,s.damage)
				}else hit(s,s.color,2)
				s.life=0;break
			}
			if(s.life<=0)shots.splice(i,1)
		}

		// Missile salvo flight: wait out the launch stagger, then arc down and detonate on the target point.
		for(let i=missiles.length-1;i>=0;i--){
			const m=missiles[i]
			if(m.delay>0){m.delay-=dt;continue}
			m.age+=dt
			if(m.age<m.flight)continue
			missiles.splice(i,1)
			explodeMissile(m)
		}

		for(let i=enemies.length-1;i>=0;i--)if(enemies[i].dead)enemies.splice(i,1)

		if(!p.dead){
			const magnetBonus=p.equippedMods.includes('rig')?3:0
			const toStash=p.onFoot||distance(home,p)<4
			const cargoFree=()=>Math.max(0,cargoMax()-cargoUsed())
			const warnFull=()=>{
				if(p.elapsed<=fullWarnAt)return
				fullWarnAt=p.elapsed+3.2
				emit('sfx',{kind:'full'})
				notify('Cargo full · Return to Junkyard to unload')
			}
			for(let i=loot.length-1;i>=0;i--){
				const l=loot[i],d=distance(l,p)
				const isCrystal=l.type==='crystal',isGas=l.type==='gas'
				const pullRange=4.25+magnetBonus+(isCrystal?0:parts.chassis[p.chassis].reach)
				// Settled drops (scavenge overflow or jettisoned cargo) rest where they fell: they never hop toward the mech.
				// They only re-arm once the player has left their vicinity (>10.5 m, beyond max magnet reach) and comes back.
				if(l.settled){
					if(d>10.5)l.settled=false
					continue
				}
				if(d>=pullRange)continue
				if(isGas){
					// Tank first, overflow into inventory — only skip the pickup if neither has room.
					const cans=l.value||1
					const overflow=cans-(p.fuel<p.maxFuel-.5?1:0)
					if(overflow>0&&!toStash&&cargoFree()<overflow){
						if(d<1.35)warnFull()
						continue
					}
				}else if(!isCrystal&&!toStash&&cargoFree()<=0){
					if(d<1.35)warnFull()
					continue
				}
				if(d<1.06){
					if(isCrystal){
						p.crystals+=l.value
						hit(p,0xdf78ff,7)
					}else if(isGas){
						l.added=0;l.stored=0
						for(let c=0;c<(l.value||1);c++){
							if(p.fuel<p.maxFuel-.5){
								const before=p.fuel
								p.fuel=Math.min(p.maxFuel,p.fuel+40)
								l.added+=Math.round(p.fuel-before)
								emit('sfx',{kind:'refuel'})
							}else if(toStash){
								p.stash.gas=(p.stash.gas||0)+1
								l.stored++
							}else{
								p.cargo.gas=(p.cargo.gas||0)+1
								l.stored++
							}
						}
						hit(p,0xff8a3d,6)
					}else if(toStash){
						p.stash[l.type]=(p.stash[l.type]||0)+l.value
					}else{
						p.cargo[l.type]=(p.cargo[l.type]||0)+l.value
					}
					if(coopRole==='host'&&l.lid!=null)netSend('lootRem',{lid:l.lid})
					else if(coopRole==='guest'&&l.lid!=null)netSend('lootTake',{lid:l.lid})
					emit('picked',l)
					loot.splice(i,1)
				}else{
					l.x+=(p.x-l.x)*dt*6.5;l.z+=(p.z-l.z)*dt*6.5
				}
			}
		}
		if((nextSave-=dt)<0){nextSave=4;save()}
	}

	// Testing cheats & role toggles used by the Debug menu.
	function debugSetRole(key,on){
		if(!survivorRoles[key])return
		const n=npcs.find(q=>q.key===key),site=siteByKey(key)
		if(on){
			if(!p.rescued.includes(key))p.rescued.push(key)
			if(n){n.state='saved';n.hp=n.maxHp;n.downTimer=0;n.moving=0;placeSavedNPC(n)}
		}else{
			p.rescued=p.rescued.filter(k=>k!==key)
			if(n&&site){
				n.state='stranded';n.x=site.roofX??site.x;n.z=site.roofZ??site.z;n.roofY=site.roofY??0
				n.heading=site.facing??0;n.hp=n.maxHp;n.downTimer=0;n.moving=0;n.met=false;n.clearedNotice=false;n.alerted=false
			}
			if(site)ensureGuards(site)
		}
		syncStats();updateNear();save()
	}
	game.debug={
		setRole:debugSetRole,
		get mechSpeed(){
			return mechSpeed(hasStarted?p.cheats.mechSpeed:saved()?.p.cheats?.mechSpeed??p.cheats.mechSpeed)
		},
		setMechSpeed(value){
			const speed=mechSpeed(value)
			p.cheats.mechSpeed=speed
			if(hasStarted)save()
			else{
				// Title screen: edit only the setting, never save an unstarted world.
				const data=saved()
				if(data){
					data.p.cheats={...data.p.cheats,mechSpeed:speed}
					try{localStorage.setItem(slotKey(getActiveSlot()),JSON.stringify(data))}catch{}
				}
			}
		},
		unlockBlueprints(){
			for(const k of ALL_BLUEPRINT_KEYS)if(!p.blueprints.includes(k))p.blueprints.push(k)
			save()
		},
		unlockAll(){
			for(const key of Object.keys(survivorRoles)){
				if(!p.rescued.includes(key))p.rescued.push(key)
				const n=npcs.find(q=>q.key===key)
				if(n){n.state='saved';n.hp=n.maxHp;n.downTimer=0;n.moving=0;placeSavedNPC(n)}
			}
			for(const k of ALL_BLUEPRINT_KEYS)if(!p.blueprints.includes(k))p.blueprints.push(k)
			updateNear();save()
		},
		lockAll(){
			p.rescued=[]
			for(const key of Object.keys(survivorRoles)){
				const n=npcs.find(q=>q.key===key),site=siteByKey(key)
				if(!n||!site)continue
				n.state='stranded';n.x=site.roofX??site.x;n.z=site.roofZ??site.z;n.roofY=site.roofY??0
				n.heading=site.facing??0;n.hp=n.maxHp;n.downTimer=0;n.moving=0;n.met=false;n.clearedNotice=false;n.alerted=false
				for(const e of enemies)if(e.site===key)e.dead=true
				ensureGuards(site)
			}
			for(const e of enemies)if(e.site)e.dead=true
			for(const key of Object.keys(survivorRoles))ensureGuards(siteByKey(key)??{key})
			syncStats();updateNear();save()
		},
		addSupplies(){
			for(const k of materialKeys)p.stash[k]=(p.stash[k]||0)+50
			notify('Debug: +50 of each material');save()
		},
		addCrystals(){
			p.crystals+=30;notify('Debug: +30 crystals');save()
		},
		refill(){
			p.hp=p.max;p.fuel=p.maxFuel;p.shield=maxShield();p.shieldBreak=0;p.cool=0;p.dash=0;p.carryX=0;p.carryZ=0
			p.playerHp=p.playerMax;p.recallCool=0;p.missileCool=0;p.turretCool=0;p.mechDefendCool=0;cancelRepair()
			notify('Debug: hull, fuel, survivor & cooldowns refilled');save()
		},
		unlockAllModules(){
			for(const k of ALL_BLUEPRINT_KEYS)if(!p.blueprints.includes(k))p.blueprints.push(k)
			for(const m of modules)if(!p.assembled.modules.includes(m.key))p.assembled.modules.push(m.key)
			p.equippedMods=modules.map(m=>m.key)
			syncStats();p.shield=maxShield();p.shieldBreak=0
			notify('Debug: all assembled · compatible modules equipped');save()
		},
		killGuards(){
			for(const e of enemies)if(e.site)e.dead=true
			notify('Debug: rooftop guards cleared');save()
		},
		toggleInvincible(){
			p.cheats.invincible=!p.cheats.invincible
			notify('Debug: invincible '+(p.cheats.invincible?'ON':'OFF'));save()
		},
		toggleInfiniteFuel(){
			p.cheats.infiniteFuel=!p.cheats.infiniteFuel
			if(p.cheats.infiniteFuel)p.fuel=p.maxFuel
			notify('Debug: infinite fuel '+(p.cheats.infiniteFuel?'ON':'OFF'));save()
		},
		toggleFreeBuild(){
			p.cheats.freeBuild=!p.cheats.freeBuild
			notify('Debug: no build cost '+(p.cheats.freeBuild?'ON':'OFF'));save()
		},
		cycleWeather(){
			const idx=(WEATHER_STATES.indexOf(weather.state)+1)%WEATHER_STATES.length
			weather.state=WEATHER_STATES[idx]
			weather.timer=180
			const tgt=WEATHER_TARGET[weather.state]
			weather.rain=tgt.rain;weather.clouds=tgt.clouds
			if(weather.state==='storm'){weather.flash=1;weather.boltIn=6;emit('sfx',{kind:'thunder'})}
			notify('Debug: weather → '+weather.state.toUpperCase())
		},
		completeIntro(){
			for(const o of map.introPiles||[]){o.dead=true;o.hp=0;o.m.visible=false}
			p.stash=emptyBag();p.cargo=emptyBag();p.montage=0;p.montageTick=0;p.cinematic=0;p.onFoot=false;p.hasMech=true;p.r=.743
			p.x=home.x;p.z=home.z;p.heading=yaw+.41;p.yaw=yaw+.41;p.moving=0
			p.mechX=home.x;p.mechZ=home.z;p.mechHeading=yaw+.41;p.mechYaw=yaw+.41
			p.playerHp=p.playerMax;p.playerIframes=0;pistolCool=0;p.recallCool=0;p.missileCool=0;p.turretCool=0;p.mechDefendCool=0;cancelRepair()
			updateNear();save()
		}
	}
	// Co-op PeerJS Synchronization Helpers: independent mechs/inventories/upgrades + shared world & NPC unlocks!
	const packEnemy=e=>[e.eid,+e.x.toFixed(2),+e.z.toFixed(2),e.k,e.tier||0,e.elite?1:0,e.baseId??-1,Math.ceil(e.hp),e.max,+(e.yaw||0).toFixed(2),+(e.gait||0).toFixed(2),e.site||'',+(e.charge||0).toFixed(2)]
	function unpackEnemy(arr){
		const [eid,x,z,k,tier,elite,baseId,hp,max,eYaw,gait,site,charge]=arr
		const [,speed,r,dmg]=stats[k]||stats[0]
		return {eid,x,z,charge,tx:x,tz:z,tYaw:eYaw,k,tier,elite:!!elite,baseId,site:site||undefined,hp,max,speed,r,damage:dmg,t:rng(0,TAU),yaw:eYaw,gait,reload:2,flash:0,stun:0}
	}

	let netStructKey='',netRescuedKey='',netBaseKey='',netPoiKey='',netNpcKey=new Map(),netEnemyKey=new Map(),netSeenEnemies=new Set(),netMechLoadoutKey='',netMechPoseKey=''
	const resetNetDelta=()=>{
		netStructKey='';netRescuedKey='';netBaseKey='';netPoiKey='';netNpcKey.clear();netEnemyKey.clear();netSeenEnemies.clear();netMechLoadoutKey='';netMechPoseKey=''
	}
	game.resetNetDelta=resetNetDelta

	game.prepareHostSession=()=>{
		resetNetDelta()
		if(!hasStarted||guestSessionId)start(saved()||null)
		if((p.onFoot&&!p.hasMech)||p.cinematic>0||p.montage>0){
			for(const o of map.introPiles||[]){o.dead=true;o.hp=0;o.m.visible=false}
			p.stash=emptyBag();p.cargo=emptyBag()
			p.montage=0;p.montageTick=0;p.cinematic=0;p.onFoot=false;p.hasMech=true;p.r=.743
			p.x=home.x;p.z=home.z;p.heading=yaw+.41;p.yaw=yaw+.41;p.moving=0
			p.mechX=home.x;p.mechZ=home.z;p.mechHeading=yaw+.41;p.mechYaw=yaw+.41
			p.fuel=Math.max(p.fuel,100)
			syncStats();updateNear();save()
		}
	}

	game.exportLocalMech=(callsign='PARTNER',color=0x63fff0,id=myPeerId,delta=false)=>{
		// Peers always see the MECH (its parked/following position while the owner is on foot).
		const mp=mechPoint()
		const onFootIntro=!!(p.onFoot&&!p.hasMech)
		const pose={
			x:+mp.x.toFixed(2),z:+mp.z.toFixed(2),
			heading:+mechHeadingNow().toFixed(2),yaw:+mechYawNow().toFixed(2),
			walk:+(p.onFoot&&p.hasMech?p.mechWalk:p.walk).toFixed(2),gait:+(p.onFoot&&p.hasMech?p.mechGait:p.gait).toFixed(2),
			punchL:+p.punchAnim[0].toFixed(2),punchR:+p.punchAnim[1].toFixed(2),
			kickL:+p.kickAnim[0].toFixed(2),kickR:+p.kickAnim[1].toFixed(2),
			dash:+(p.dash>0?p.dash:0).toFixed(2),
			carry:+Math.hypot(p.carryX,p.carryZ).toFixed(1),
			shield:Math.round(p.shield),shieldMax:p.shieldMax||0,shieldBreak:+(p.shieldBreak||0).toFixed(1),
			hp:Math.round(p.hp),max:p.max,fuel:Math.round(p.fuel),
			turretAim:+(p.turretAim||0).toFixed(2),
			dead:!!p.dead,onFoot:onFootIntro,hasMech:!!p.hasMech
		}
		const loadout={
			id:id||myPeerId||'host',
			callsign,color,isPeer:true,r:.743,
			arms:[p.arms[0],p.arms[1]],
			legs:p.legs,chassis:p.chassis,
			levels:{...p.levels},
			equippedMods:[...p.equippedMods],
			infusions:{...p.infusions},
			energy:!!p.energy
		}
		if(!delta)return {...loadout,...pose}
		const lKey=JSON.stringify(loadout)
		const pKey=JSON.stringify(pose)
		const lChanged=lKey!==netMechLoadoutKey
		const pChanged=pKey!==netMechPoseKey
		if(!lChanged&&!pChanged)return null
		netMechLoadoutKey=lKey
		netMechPoseKey=pKey
		return lChanged?{...loadout,...pose}:pose
	}

	game.upsertRemotePeer=(peerId,data)=>{
		if(!peerId||!data)return
		const cur=peers.get(peerId)
		if(!cur){
			peers.set(peerId,{
				...data,id:peerId,isPeer:true,r:.743,
				rx:data.x,rz:data.z,rHeading:data.heading??0,rYaw:data.yaw??0,rWalk:data.walk??0
			})
		}else{
			const prevWalk=cur.walk??0
			const snap=Math.hypot((data.x||0)-(cur.rx??data.x),(data.z||0)-(cur.rz??data.z))>18
			Object.assign(cur,data,{id:peerId,isPeer:true,r:.743})
			if(snap){cur.rx=data.x;cur.rz=data.z;cur.rHeading=data.heading??0;cur.rYaw=data.yaw??0;cur.rWalk=data.walk??0}
			// Synthesize spatial partner footstep SFX locally from partner walk distance (zero extra network packets!).
			const nextWalk=cur.walk??prevWalk
			const legs=cur.legs||0
			if(!snap&&!cur.dead&&legs!==4&&nextWalk>prevWalk&&Math.hypot((cur.x||0)-p.x,(cur.z||0)-p.z)<32){
				const stride=[.78*2*1.06,.78*2*.58,.78*4*(4*.98+TAU*.44)/30,.78*2*.52,.78*2*.62][legs]||1.6
				if(Math.floor(nextWalk/stride)>Math.floor(prevWalk/stride)){
					emit('sfx',{kind:'step',arg:legs,left:Math.floor(nextWalk/stride)%2===0,source:{x:cur.x,z:cur.z}})
				}
			}
		}
	}

	game.exportSharedSnapshot=()=>{
		// Mark all currently alive enemies as known to the joining guest so subsequent ticks only send compact deltas.
		for(const e of enemies)if(!e.dead)netSeenEnemies.add(e.eid)
		return {
		elapsed:+p.elapsed.toFixed(2),
		rescued:[...p.rescued],
		blueprints:[...p.blueprints],
		pois:(map.pois||[]).map(q=>[q.id,q.state,+(q.timer||0).toFixed(1)]),
		bridges:drawbridges.map(b=>[b.id,b.lowered?1:0]),
		weather:weather.state,
		structures:(map.structures||[]).map(o=>o.dead?0:Math.ceil(o.hp)),
		worldState:(map.destructibles||[]).map(o=>o.dead?[0,o.x,o.z]:[Math.ceil(o.hp),+o.x.toFixed(2),+o.z.toFixed(2)]),
		npcs:npcs.map(n=>({
			key:n.key,x:+n.x.toFixed(2),z:+n.z.toFixed(2),roofY:n.roofY,
			state:n.state,heading:+(n.heading||0).toFixed(2),
			hp:n.hp,downTimer:+(n.downTimer||0).toFixed(2),moving:n.moving||0,
			met:!!n.met,alerted:!!n.alerted,clearedNotice:!!n.clearedNotice
		})),
		loot:loot.map(l=>({lid:l.lid,x:+l.x.toFixed(2),z:+l.z.toFixed(2),value:l.value,type:l.type,...(l.settled?{settled:true}:{})})),
		enemies:enemies.filter(e=>!e.dead).map(packEnemy),
		defenses:defenses.filter(d=>!d.dead).map(d=>[d.id,d.key,d.x,d.z,d.rot,Math.ceil(d.hp),d.max]),
		yardHqHp:map.workshop?.hp??600,
		yardWallHp:(map.yardWalls||[]).map(w=>w.dead?0:Math.ceil(w.hp))
		}
	}

	// Joining peers ALWAYS connect already with the base mech assembled, their own inventory/upgrades, and shared progression & NPC unlocks!
	game.startGuestSession=(sessionId,snap)=>{
		hasStarted=true
		guestSessionId=sessionId||'guest'
		enemies.length=0;shots.length=0;missiles.length=0;loot.length=0;npcs.length=0;peers.clear()
		let prevGuest=null
		try{prevGuest=JSON.parse(localStorage.getItem('junkmech.coop.guest.'+guestSessionId)||'null')}catch{}
		const cleanBag=src=>{const b=emptyBag();for(const k of materialKeys)b[k]=src?.[k]||0;return b}
		Object.assign(p,{
			x:home.x+2.35,z:home.z+1.65,r:.743,yaw:yaw+.41,heading:yaw+.41,
			arms:Array.isArray(prevGuest?.arms)&&prevGuest.arms.length===2?[...prevGuest.arms]:[-1,-1],
			gunCounts:guns.map((_,i)=>prevGuest?.gunCounts?.[i]||0),
			assembled:{
				legs:[...(prevGuest?.assembled?.legs||[0])],
				chassis:[...(prevGuest?.assembled?.chassis||[0])],
				modules:[...(prevGuest?.assembled?.modules||[])]
			},
			equippedMods:[...(prevGuest?.equippedMods||[])],
			legs:prevGuest?.legs??0,chassis:prevGuest?.chassis??0,
			cargo:cleanBag(prevGuest?.cargo),stash:cleanBag(prevGuest?.stash),
			crystals:prevGuest?.crystals||0,
			fuel:prevGuest?.fuel??100,maxFuel:prevGuest?.maxFuel??100,
			infusions:{weapon:0,drive:0,shield:0,hover:0,...(prevGuest?.infusions||{})},
			energy:!!prevGuest?.energy,
			shield:prevGuest?.shield||0,shieldMax:0,shieldDelay:0,shieldBreak:prevGuest?.shieldBreak||0,
			hp:prevGuest?.hp??50,max:prevGuest?.max??50,
			hasMech:true,mechX:home.x+2.35,mechZ:home.z+1.65,mechHeading:yaw+.41,mechYaw:yaw+.41,mechWalk:0,mechGait:0,
			playerHp:prevGuest?.playerHp??PLAYER_MAX,playerMax:prevGuest?.playerMax??PLAYER_MAX,playerIframes:0,pistolCool:0,
			recallCool:prevGuest?.recallCool||0,missileCool:prevGuest?.missileCool||0,turretCool:0,turretAim:0,mechDefendCool:0,
			repairing:0,repairDur:0,repairHeal:0,repairCost:null,
			onFoot:false,montage:0,montageTick:0,cinematic:0,introGreeted:true,
			rescued:[...(snap?.rescued||[])],
			blueprints:[...(snap?.blueprints||[])],
			radioSeen:false,cheats:{invincible:false,infiniteFuel:false,mechSpeed:1},
			walking:0,gait:0,cool:0,dash:0,carryX:0,carryZ:0,iframes:2.5,walk:0,
			armTimers:[0,0],punchAnim:[0,0],kickAnim:[0,0],nextPunchSide:0,
			scavengeTarget:null,scavengeProgress:0,scavengeHold:false,
			elapsed:snap?.elapsed||0,kills:0,salvaged:0,dead:false
		})
		syncStats()
		if(p.shieldMax>0){
			const guestHadShield=!!prevGuest&&Array.isArray(prevGuest.equippedMods)&&prevGuest.equippedMods.includes('shield')&&typeof prevGuest.shield==='number'
			p.shield=guestHadShield?Math.max(0,Math.min(p.shieldMax,prevGuest.shield)):p.shieldMax
			if(p.shieldBreak>0&&p.shield>0)p.shieldBreak=0
		}
		if(!prevGuest)p.hp=p.max
		for(const o of map.introPiles||[]){o.dead=true;o.hp=0;o.m.visible=false}
		;(map.destructibles||[]).forEach((o,i)=>{
			const st=snap?.worldState?.[i]
			if(st){
				const [hp,ox,oz]=st
				if(Number.isFinite(ox)&&Number.isFinite(oz)&&(ox!==o.x||oz!==o.z)){
					o.x=ox;o.z=oz;o.m.position.set(ox,elevation(ox,oz),oz)
				}
				o.hp=hp;o.dead=hp<=0
				if(o.dead)map.destroyProp?.(o)
				else o.m.visible=true
			}
		})
		;(map.structures||[]).forEach((o,i)=>{
			if(snap?.structures?.[i]!=null){o.hp=snap.structures[i];o.dead=o.hp<=0}
		})
		for(const b of map.bases)syncBase(b,map.bases)
		for(const s of snap?.npcs||[]){
			if(s&&survivorRoles[s.key]&&siteByKey(s.key)){
				const n=makeNpc(s.key,s)
				n.tx=n.x;n.tz=n.z
				npcs.push(n)
			}
		}
		for(const l of snap?.loot||[]){
			loot.push({...l})
			if(l.lid>=nextLid)nextLid=l.lid+1
		}
		for(const arr of snap?.enemies||[]){
			const e=unpackEnemy(arr)
			enemies.push(e)
			if(e.eid>=nextEid)nextEid=e.eid+1
		}
		defenses.length=0
		for(const row of snap?.defenses||[]){
			const [id,key,x,z,rot,hp,max]=row
			const def=basePieces.find(b=>b.key===key)
			if(def){defenses.push({id,key,x,z,rot,hp,max,r:def.r,open:0,aim:0,cool:0,dead:false});if(id>=nextDefId)nextDefId=id+1}
		}
		updatePower()
		if(map.workshop&&Number.isFinite(snap?.yardHqHp)){map.workshop.hp=snap.yardHqHp;map.workshop.dead=snap.yardHqHp<=0}
		if(Array.isArray(snap?.yardWallHp))(map.yardWalls||[]).forEach((w,i)=>{
			const h=snap.yardWallHp[i]
			if(Number.isFinite(h)){w.hp=h;w.dead=h<=0;if(w.m)w.m.visible=!w.dead}
		})
		for(const q of map.pois||[]){q.state='idle';q.timer=0}
		for(const row of snap?.pois||[]){
			const [id,st,tmr]=row
			const q=(map.pois||[]).find(x=>x.id===id)
			if(q){q.state=st;q.timer=tmr||0}
		}
		for(const b of drawbridges){b.lowered=false;b.open=0}
		for(const [id,low] of snap?.bridges||[]){
			const b=drawbridges.find(x=>x.id===id)
			if(b&&low){b.lowered=true;b.open=1}
		}
		if(snap?.weather&&WEATHER_TARGET[snap.weather]){
			weather.state=snap.weather
			weather.rain=WEATHER_TARGET[snap.weather].rain
			weather.clouds=WEATHER_TARGET[snap.weather].clouds
		}
		updateNear();save()
	}

	game.buildWorldPacket=()=>{
		const squad=activeMechs()
		const newEnemies=[],deltaEnemies=[]
		for(const e of enemies){
			if(e.dead)continue
			if(!squad.some(m=>Math.abs(e.x-m.x)<32&&Math.abs(e.z-m.z)<32))continue
			const x=+e.x.toFixed(1),z=+e.z.toFixed(1),hp=Math.ceil(e.hp)
			const ey=+(e.yaw||0).toFixed(2),g=+(e.gait||0).toFixed(1),ch=+(e.charge||0).toFixed(1)
			const key=`${x},${z},${hp},${ey},${g},${ch}`
			if(!netSeenEnemies.has(e.eid)){
				netSeenEnemies.add(e.eid)
				netEnemyKey.set(e.eid,key)
				newEnemies.push(packEnemy(e))
			}else if(netEnemyKey.get(e.eid)!==key){
				netEnemyKey.set(e.eid,key)
				deltaEnemies.push([e.eid,x,z,hp,ey,g,ch])
			}
		}
		const deadIds=recentDeadEids.splice(0,recentDeadEids.length)
		for(const id of deadIds){netSeenEnemies.delete(id);netEnemyKey.delete(id)}
		const pkt={t:'world',elapsed:+p.elapsed.toFixed(1)}
		const hostMech=game.exportLocalMech('Player 1',0xffcc48,'host',true)
		if(hostMech)pkt.hostMech=hostMech
		const rescuedKey=p.rescued.join(',')
		if(rescuedKey!==netRescuedKey){netRescuedKey=rescuedKey;pkt.rescued=[...p.rescued]}
		const structs=(map.structures||[]).map(o=>o.dead?0:Math.ceil(o.hp))
		const sKey=structs.join(',')
		if(sKey!==netStructKey){netStructKey=sKey;pkt.structures=structs}
		const changedNpcs=[]
		for(const n of npcs){
			const row=[n.key,+n.x.toFixed(1),+n.z.toFixed(1),n.state,+(n.heading||0).toFixed(2),n.hp,+(n.downTimer||0).toFixed(1),n.moving||0]
			const nk=row.join(',')
			if(netNpcKey.get(n.key)!==nk){netNpcKey.set(n.key,nk);changedNpcs.push(row)}
		}
		if(changedNpcs.length)pkt.npcs=changedNpcs
		if(newEnemies.length)pkt.enemies=newEnemies
		if(deltaEnemies.length)pkt.ed=deltaEnemies
		if(deadIds.length)pkt.deadIds=deadIds
		const defSnap=defenses.filter(d=>!d.dead).map(d=>[d.id,d.key,d.x,d.z,d.rot,Math.ceil(d.hp),d.max,+(d.aim||0).toFixed(2)])
		const hqHp=Math.ceil(map.workshop?.hp??600)
		const wallHp=(map.yardWalls||[]).map(w=>w.dead?0:Math.ceil(w.hp))
		const baseKey=hqHp+'|'+wallHp.join(',')+'|'+defSnap.map(r=>r.join(',')).join(';')
		if(baseKey!==netBaseKey){netBaseKey=baseKey;pkt.defenses=defSnap;pkt.hqHp=hqHp;pkt.wallHp=wallHp}
		const poiSnap=(map.pois||[]).map(q=>[q.id,q.state,Math.ceil(q.timer||0)])
		const brSnap=drawbridges.map(b=>[b.id,b.lowered?1:0])
		const poiKey=p.blueprints.join(',')+'|'+poiSnap.map(r=>r.join(':')).join(';')+'|'+brSnap.map(r=>r.join(':')).join(';')+'|'+weather.state
		if(poiKey!==netPoiKey){netPoiKey=poiKey;pkt.blueprints=[...p.blueprints];pkt.pois=poiSnap;pkt.bridges=brSnap;pkt.weather=weather.state}
		return pkt
	}

	game.applyWorldPacket=(pkt,myId)=>{
		if(!pkt)return
		if(Number.isFinite(pkt.elapsed))p.elapsed=pkt.elapsed
		if(pkt.hostMech&&myId!=='host')game.upsertRemotePeer('host',pkt.hostMech)
		if(Array.isArray(pkt.rescued)){
			for(const rKey of pkt.rescued){
				if(!p.rescued.includes(rKey)){
					p.rescued.push(rKey)
					emit('sfx',{kind:'rescue'})
				}
			}
			// Keep synced if debug-locked on host
			if(pkt.rescued.length<p.rescued.length){p.rescued=[...pkt.rescued];syncStats()}
		}
		if(Array.isArray(pkt.structures)){
			let changed=false
			;(map.structures||[]).forEach((o,i)=>{
				const nhp=pkt.structures[i]
				if(nhp!=null&&nhp!==o.hp){
					const wasDead=o.dead
					o.hp=nhp;o.dead=nhp<=0
					if(!wasDead&&o.dead){
						hit(o,0xf287ff,o.type==='core'?34:14)
						emit('sfx',{kind:o.type==='core'?'core':'pillar'})
					}
					changed=true
				}
			})
			if(changed)for(const b of map.bases)syncBase(b,map.bases)
		}
		if(Array.isArray(pkt.npcs)){
			for(const row of pkt.npcs){
				const [key,nx,nz,st,hdg,hp,dtmr,mov]=row
				let n=npcs.find(q=>q.key===key)
				if(!n&&siteByKey(key)){n=makeNpc(key);npcs.push(n);n.x=nx;n.z=nz}
				if(!n)continue
				const jump=Math.hypot(nx-n.x,nz-n.z)>12||n.state!==st
				n.tx=nx;n.tz=nz
				if(jump){n.x=nx;n.z=nz}
				n.state=st;n.heading=hdg;n.hp=hp;n.downTimer=dtmr;n.moving=mov
			}
		}
		if(Array.isArray(pkt.deadIds)&&pkt.deadIds.length){
			const deadSet=new Set(pkt.deadIds)
			for(let i=enemies.length-1;i>=0;i--){
				const e=enemies[i]
				if(deadSet.has(e.eid)){
					hit(e,[0xff4929,0xb8ed31,0xfd5423,0xe49945][e.k]||0xff4929,11)
					emit('sfx',{kind:'kill',arg:e.k,source:e})
					enemies.splice(i,1)
				}
			}
		}
		if(Array.isArray(pkt.enemies)||Array.isArray(pkt.ed)){
			const byId=new Map()
			for(const e of enemies)byId.set(e.eid,e)
			if(Array.isArray(pkt.enemies))for(const arr of pkt.enemies){
				const eid=arr[0],existing=byId.get(eid)
				if(existing){
					const [,nx,nz,,,,,nhp,nmax,nyaw,ngait,nsite]=arr
					if(Math.hypot(nx-existing.x,nz-existing.z)>14){existing.x=nx;existing.z=nz}
					existing.tx=nx;existing.tz=nz;existing.tYaw=nyaw
					existing.hp=nhp;existing.max=nmax;existing.gait=ngait;existing.charge=arr[12]||0
					if(nsite)existing.site=nsite
				}else{
					const e=unpackEnemy(arr)
					enemies.push(e)
					byId.set(eid,e)
				}
			}
			if(Array.isArray(pkt.ed))for(const arr of pkt.ed){
				const [eid,nx,nz,nhp,nyaw,ngait,ncharge]=arr
				const existing=byId.get(eid)
				if(!existing)continue
				if(Math.hypot(nx-existing.x,nz-existing.z)>14){existing.x=nx;existing.z=nz}
				existing.tx=nx;existing.tz=nz;existing.tYaw=nyaw
				existing.hp=nhp;existing.gait=ngait;existing.charge=ncharge||0
			}
		}
		if(Array.isArray(pkt.defenses)){
			const prev=new Map(defenses.map(d=>[d.id,d]))
			defenses.length=0
			for(const [id,key,x,z,rot,hp,max,aim] of pkt.defenses){
				const def=basePieces.find(b=>b.key===key)
				if(!def)continue
				const old=prev.get(id)
				defenses.push({id,key,x,z,rot,hp,max,r:def.r,open:old?.open||0,aim:aim??old?.aim??0,cool:0,dead:false})
			}
			updatePower()
		}
		if(Number.isFinite(pkt.hqHp)&&map.workshop){
			map.workshop.hp=pkt.hqHp;map.workshop.dead=pkt.hqHp<=0
			if(map.workshop.dead&&!game.hqDestroyed){game.hqDestroyed=true;emit('gameover')}
		}
		if(Array.isArray(pkt.wallHp))(map.yardWalls||[]).forEach((w,i)=>{
			const h=pkt.wallHp[i]
			if(Number.isFinite(h)){w.hp=h;w.dead=h<=0;if(w.m)w.m.visible=!w.dead}
		})
		if(Array.isArray(pkt.blueprints)){
			for(const bp of pkt.blueprints)if(!p.blueprints.includes(bp)){p.blueprints.push(bp);emit('sfx',{kind:'rescue'})}
		}
		if(Array.isArray(pkt.pois)){
			for(const [id,st,tmr] of pkt.pois){
				const q=(map.pois||[]).find(x=>x.id===id)
				if(q){q.state=st;q.timer=tmr||0}
			}
		}
		if(Array.isArray(pkt.bridges)){
			for(const [id,low] of pkt.bridges){
				const b=drawbridges.find(x=>x.id===id)
				if(b&&low&&!b.lowered){b.lowered=true;emit('sfx',{kind:'rescue'})}
			}
		}
		if(pkt.weather&&WEATHER_TARGET[pkt.weather])weather.state=pkt.weather
	}

	game.applyPropPacket=msg=>{
		const o=map.destructibles?.[msg?.idx]
		if(!o)return
		if(msg.dead){
			if(!o.dead){
				o.dead=true;o.hp=0
				if(p.scavengeTarget===o){p.scavengeTarget=null;p.scavengeProgress=0;p.scavengeHold=false}
				map.destroyProp?.(o,false)
				if(msg.shatter){
					hit(o,0xd99b52,12)
					emit('sfx',{kind:'collapse',arg:o.propKind,source:o,extra:['tank','container'].includes(o.propKind)})
				}
			}
		}else{
			if(Number.isFinite(msg.x)&&Number.isFinite(msg.z)){
				o.x=msg.x;o.z=msg.z
				if(Number.isFinite(msg.angle))o.angle=msg.angle
				o.m.position.set(o.x,elevation(o.x,o.z),o.z)
				o.m.rotation.set(0,o.angle||0,0)
			}
			o.hp=msg.hp??o.max
			o.dead=false
		}
	}

	game.spawnVisualShots=list=>{
		for(const s of list){
			shots.push({
				x:s.x,y:s.y,z:s.z,dy:s.dy,endY:s.endY,flight:s.flight,startY:s.startY,angle:s.angle,armSide:s.armSide??1,
				footShot:!!s.footShot,turretShot:!!s.turretShot,
				dx:s.dx,dz:s.dz,life:s.life,maxLife:s.maxLife??s.life,color:s.color,
				damage:0,friendly:true,visual:true,energy:!!s.energy,
				pierce:s.pierce?[]:null,propHits:s.flame?[]:null,flame:!!s.flame,age:0
			})
		}
		if(list[0]&&Math.hypot(list[0].x-p.x,list[0].z-p.z)<36){
			emit('sfx',{kind:'shoot',arg:list[0].gunId??0,extra:!!list[0].energy,source:list[0]})
		}
	}

	game.playRemoteSfx=msg=>{
		if(!msg?.kind)return
		if(Number.isFinite(msg.x)&&Number.isFinite(msg.z)&&Math.hypot(msg.x-p.x,msg.z-p.z)>38)return
		emit('sfx',{kind:msg.kind,arg:msg.arg??0,extra:!!msg.extra,source:Number.isFinite(msg.x)?{x:msg.x,z:msg.z}:undefined})
	}

	game.spawnEnemyShotFromHost=s=>{
		shots.push({...s,age:0})
		if(Math.hypot(s.x-p.x,s.z-p.z)<24)emit('sfx',{kind:'alienShot',source:s})
	}

	game.applyHostMeleeHurt=dmg=>{if(p.onFoot)hurtPlayer(dmg);else hurt(dmg)}

	game.applyRemoteHit=msg=>{
		if(coopRole!=='host'||!msg)return
		if(msg.kind==='prop'){
			const o=map.destructibles?.[msg.id]
			if(o&&!o.dead)damage(o,msg.dmg)
		}else if(msg.kind==='struct'){
			const o=map.structures?.[msg.id]
			if(o&&!o.dead)damage(o,msg.dmg)
		}else if(msg.kind==='enemy'){
			const e=enemies.find(q=>q.eid===msg.id&&!q.dead)
			if(e){
				if(msg.stun&&!armored(e))e.stun=Math.max(e.stun,msg.stun)
				if(!armored(e)&&(msg.px||msg.pz))move(e,msg.px||0,msg.pz||0)
				damage(e,msg.dmg)
			}
		}
	}

	game.awardVein=idx=>{
		const o=map.destructibles?.[idx]
		if(o?.propKind==='vein'&&coopRole==='guest'){collectVein(o);save()}
	}
	game.applyRemoteScavenge=idx=>{
		const o=map.destructibles?.[idx]
		if(!o||o.dead)return
		o.dead=true;o.hp=0
		if(p.scavengeTarget===o){p.scavengeTarget=null;p.scavengeProgress=0;p.scavengeHold=false}
		map.destroyProp?.(o,false)
		updateNear();save()
		return o.propKind
	}

	game.applyLootAdd=items=>{
		for(const it of items){
			if(it.lid!=null&&loot.some(q=>q.lid===it.lid))continue
			loot.push({...it})
			if((it.lid||0)>=nextLid)nextLid=it.lid+1
		}
	}

	game.applyRemoteLootTake=lid=>{
		const idx=loot.findIndex(q=>q.lid===lid)
		if(idx>=0)loot.splice(idx,1)
	}

	game.coopTryRescue=(key,peerId)=>{
		const site=siteByKey(key)
		if(site)tryRescue(site,peerId)
	}

	game.emitSharedDialog=dlg=>emit('dialog',dlg)
	game.emitSharedNotice=title=>notify(title)

	game.waypoints=waypoints
	game.setWaypoint=(x,z)=>{
		if(!Number.isFinite(x)||!Number.isFinite(z))return
		const col=game.coopTint??0x63fff0
		const label=coopRole==='host'?'HOST':coopRole==='guest'?'YOU':'WP'
		waypoints.set('self',{x:+x.toFixed(1),z:+z.toFixed(1),color:col,label})
		if(coopRole!=='none')netSend('waypoint',{x:+x.toFixed(1),z:+z.toFixed(1)})
	}
	game.clearWaypoint=(silent=false)=>{
		if(!waypoints.has('self'))return false
		waypoints.delete('self')
		if(coopRole!=='none')netSend('waypoint',{clear:true})
		if(!silent)notify('Waypoint cleared')
		return true
	}
	game.setRemoteWaypoint=(peerId,msg)=>{
		if(!peerId)return
		if(msg?.clear){waypoints.delete(peerId);return}
		if(Number.isFinite(msg?.x)&&Number.isFinite(msg?.z)){
			const peer=peers.get(peerId)
			waypoints.set(peerId,{
				x:msg.x,z:msg.z,
				color:msg.color??peer?.color??0xffcc48,
				label:msg.label??peer?.callsign??'PARTNER'
			})
		}
	}
	game.exportWaypoints=()=>{
		const out=[]
		for(const [k,w] of waypoints.entries()){
			out.push({peerId:k==='self'?myPeerId:k,x:w.x,z:w.z,color:w.color,label:k==='self'?(coopRole==='host'?'HOST':'PARTNER'):w.label})
		}
		return out
	}
	game.defenses=defenses
	game.buildBlocker=buildBlocker
	game.placeDefense=placeDefense
	game.removeDefense=removeDefense
	game.findRemovableDefense=findRemovableDefense
	game.repairNearbyDefense=repairNearbyDefense
	game.findDamagedBuilding=findDamagedBuilding
	game.applyRemoteBuild=msg=>{if(coopRole==='host'&&msg?.key)placeDefense(msg.key,msg.x,msg.z,msg.rot||0,true)}
	game.applyRemoteRemove=msg=>{if(coopRole==='host'&&msg?.id!=null)removeDefense(msg.id,true)}
	game.applyRemoteRepair=msg=>{
		if(coopRole!=='host'||!msg)return
		if(msg.kind==='hq'&&map.workshop)repairNearbyDefense(map.workshop)
		else if(msg.kind==='wall'&&map.yardWalls?.[msg.idx])repairNearbyDefense(map.yardWalls[msg.idx])
		else if(msg.kind==='def'){const d=defenses.find(q=>q.id===msg.idx&&!q.dead);if(d)repairNearbyDefense(d)}
	}
	game.spawnRemoteFlow=(peerId,msg)=>{
		if(!msg?.items?.length||!msg.from)return
		if(msg.kind==='unload')emit('unloadFlow',{from:msg.from,items:msg.items,peerId})
		else if(msg.kind==='scavenge')emit('scavengeFlow',{from:msg.from,items:msg.items,peerId})
	}

	game.advanceCinematic=()=>{p.cineHold=false}
	game.skipCinematic=()=>{if(p.cinematic>0){p.cinematic=0;p.cineHold=false;p.introGreeted=false;updateNear();save();emit('briefing')}}
	game.refresh=()=>syncStats()
	return game
}
