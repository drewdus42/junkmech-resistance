import {PI,TAU,group,box,ball,cyl,rod,hoop,bake,shadow,label,glow,bright} from './model.js'
import {salvaged} from './salvage.js'
import {drum,tire} from './props.js'
import {inland,shore,inRoad,elevation} from './geography.js'
import {inYard} from './yard.js'

// Blueprints discovered at Points of Interest (POIs) around the island.
// Starter essentials (Salvage radio, Headlights, Timber armor, Aux fuel drum, Cargo rig, Rivet gun, Reverse-joint, Scavenger)
// never require a blueprint so early progression is never blocked.
export const BLUEPRINTS={
	bp_radar:{name:'Long-Range Optics Blueprint',unlocks:'Long-range radar & Xeno scanner',modules:['radar','scanner'],poi:'NW Radio Tower'},
	bp_servos:{name:'Servo & Uplink Blueprint',unlocks:'Overdrive servos & Command uplink',modules:['servos','follow'],poi:'NE Radio Tower'},
	bp_turret:{name:'Sentry & Beacon Blueprint',unlocks:'Roof sentry turret & Return beacon',modules:['turret','recall'],poi:'SW Radio Tower'},
	bp_missiles:{name:'Ordnance Blueprint',unlocks:'Missile salvo & Arc warheads',modules:['missiles','arcMissiles'],poi:'SE Radio Tower'},
	bp_boost:{name:'Thruster Blueprint',unlocks:'Boost thrusters & Afterburner chamber',modules:['boost','burner'],poi:'West Highway Roadblock'},
	bp_armor:{name:'Heavy Armor Blueprint',unlocks:'Reinforced roll-cage & Breaker chassis',modules:['cage'],chassis:[1],poi:'North Ridge Roadblock'},
	bp_gun_mods:{name:'Ballistics Kit Blueprint',unlocks:'Optic barrel kit & Autoloader coil',modules:['sight','feeder'],poi:'South Causeway Roadblock'},
	bp_quad:{name:'Quadruped Drive Blueprint',unlocks:'Quadruped legs & Hydraulic hammer',modules:['hammer'],legs:[1],poi:'Pine Valley Convoy'},
	bp_tracks:{name:'Tracked Rig Blueprint',unlocks:'Tank tracks & Fuel economizer',modules:['economizer'],legs:[2],poi:'Eastgate Supply Convoy'},
	bp_crawler:{name:'Crawler & Dynamo Blueprint',unlocks:'Multi-leg crawler legs & Dynamo chassis',legs:[3],chassis:[2],poi:'Derelict Cargo Ship'},
	bp_heavy_weapons:{name:'Heavy Arms Blueprint',unlocks:'Twin pipes & Slug rifle',guns:[1,2],poi:'Highland Distress Beacon'},
	bp_flame_hover:{name:'Thermal & Hover Blueprint',unlocks:'Flamethrower & Hover legs',guns:[3],legs:[4],poi:'Cinder Flats Distress Beacon'},
}

export const ALL_BLUEPRINT_KEYS=Object.keys(BLUEPRINTS)

export function requiredBlueprint(category,id){
	for(const [bpKey,bp] of Object.entries(BLUEPRINTS)){
		if(category==='modules'&&bp.modules?.includes(id))return bpKey
		if(category==='legs'&&bp.legs?.includes(id))return bpKey
		if(category==='chassis'&&bp.chassis?.includes(id))return bpKey
		if(category==='guns'&&bp.guns?.includes(id))return bpKey
	}
	return ''
}

export const POI_SPECS=[
	// 4 Radio Towers on the 4 corners of the map — require resource repairs + short swarm defense.
	{id:'nw_tower',type:'tower',name:'NW Radio Tower',tx:-385,tz:-355,r:4.2,repairCost:{metal:8,wires:6,battery:2},holdTime:18,swarmCount:6,tier:2,blueprint:'bp_radar',reward:{metal:6,wires:6,battery:3}},
	{id:'ne_tower',type:'tower',name:'NE Radio Tower',tx:435,tz:-325,r:4.2,repairCost:{metal:8,wires:6,battery:2},holdTime:18,swarmCount:6,tier:2,blueprint:'bp_servos',reward:{metal:6,wires:6,battery:3}},
	{id:'sw_tower',type:'tower',name:'SW Radio Tower',tx:-375,tz:395,r:4.2,repairCost:{metal:8,wires:6,battery:2},holdTime:18,swarmCount:6,tier:2,blueprint:'bp_turret',reward:{metal:6,wires:6,battery:3}},
	{id:'se_tower',type:'tower',name:'SE Radio Tower',tx:385,tz:385,r:4.2,repairCost:{metal:8,wires:6,battery:2},holdTime:18,swarmCount:6,tier:2,blueprint:'bp_missiles',reward:{metal:6,wires:6,battery:3}},

	// 3 Ambush Roadblocks — fortified checkpoints; breaching/interacting triggers an alien ambush.
	{id:'rb_west',type:'roadblock',name:'West Highway Roadblock',tx:-255,tz:68,r:3.8,repairCost:null,holdTime:0,swarmCount:6,tier:1,blueprint:'bp_boost',reward:{metal:8,wood:6,wires:4,gas:2}},
	{id:'rb_north',type:'roadblock',name:'North Ridge Roadblock',tx:118,tz:-248,r:3.8,repairCost:null,holdTime:0,swarmCount:7,tier:2,blueprint:'bp_armor',reward:{metal:10,wood:6,wires:4,battery:2}},
	{id:'rb_south',type:'roadblock',name:'South Causeway Roadblock',tx:185,tz:295,r:3.8,repairCost:null,holdTime:0,swarmCount:6,tier:1,blueprint:'bp_gun_mods',reward:{metal:8,glass:6,wires:6,battery:2}},

	// 2 Wrecked Convoys (NO mechs — wrecked military/supply trucks & vault) — repair lockbox + ambush.
	{id:'convoy_north',type:'convoy',name:'Pine Valley Convoy',tx:-168,tz:-112,r:4.4,repairCost:{metal:4,wires:3},holdTime:0,swarmCount:6,tier:1,blueprint:'bp_quad',reward:{metal:10,wires:6,gas:4,battery:3}},
	{id:'convoy_east',type:'convoy',name:'Eastgate Supply Convoy',tx:252,tz:48,r:4.4,repairCost:{metal:4,wires:3},holdTime:0,swarmCount:7,tier:2,blueprint:'bp_tracks',reward:{metal:10,wires:6,gas:4,battery:3}},

	// 1 Derelict Cargo Ship — beached freighter on the coast; repair cargo winch + defend against swarm.
	{id:'cargo_ship',type:'ship',name:'Derelict Cargo Ship',tx:255,tz:455,r:5.2,repairCost:{metal:10,wires:6,battery:3},holdTime:22,swarmCount:8,tier:2,blueprint:'bp_crawler',reward:{metal:14,wood:8,wires:8,glass:6,battery:4,gas:4}},

	// 2 Distress Beacons — crashed blinking radio pods; repair + survive 22 s alien swarm holdout.
	{id:'beacon_west',type:'beacon',name:'Highland Distress Beacon',tx:-258,tz:-215,r:3.4,repairCost:{wires:4,battery:2},holdTime:22,swarmCount:7,tier:2,blueprint:'bp_heavy_weapons',reward:{metal:8,wires:6,battery:4,crystals:2}},
	{id:'beacon_south',type:'beacon',name:'Cinder Flats Distress Beacon',tx:-88,tz:292,r:3.4,repairCost:{wires:4,battery:2},holdTime:22,swarmCount:7,tier:2,blueprint:'bp_flame_hover',reward:{metal:8,wires:6,battery:4,crystals:2}},
]

function makeTowerMesh(scene){
	const g=group(scene)
	// Concrete foundation pad
	box(g,0x6c6e72,0,.18,0,4.8,.36,4.8)
	// 4-leg red & white lattice radio tower (15 m tall)
	const tiers=5
	for(let i=0;i<tiers;i++){
		const y0=.36+i*2.8,y1=y0+2.8
		const w0=1.6-i*.24,w1=1.6-(i+1)*.24
		const col=i%2?0xe8e4dc:0xc93b2b
		for(const sx of [-1,1])for(const sz of [-1,1]){
			rod(g,col,[sx*w0,y0,sz*w0],[sx*w1,y1,sz*w1],.11,.09,5)
		}
		// Horizontal & diagonal cross-braces
		for(const s of [-1,1]){
			rod(g,col,[-w1,y1,s*w1],[w1,y1,s*w1],.06,.06,4)
			rod(g,col,[s*w1,y1,-w1],[s*w1,y1,w1],.06,.06,4)
			rod(g,col,[-w0,y0,s*w0],[w1,y1,s*w1],.045,.045,4)
			rod(g,col,[s*w0,y0,-w0],[s*w1,y1,w1],.045,.045,4)
		}
	}
	// Antenna spire & dish
	cyl(g,0xd6dce0,0,15.6,0,.07,2.4,.04,6)
	cyl(g,0xdfe4e8,0,11.6,.75,.95,.18,.18,12).rotation.x=PI*.38
	// Generator shed & repair console at base
	box(g,0x49545c,-1.55,.95,1.55,1.5,1.5,1.2)
	box(g,0x2b333a,1.55,.72,1.65,1.1,1.3,.75)
	label(g,'RADIO RELAY',1.55,1.08,2.05,1.02,.28,'#1b232a','#7affd4')
	shadow(g,0,0,8.2,8.2,.52)
	bake(g)
	// Dynamic beacon orb + glow (changes from amber-red offline to bright cyan-green online)
	const orb=ball(g,bright(0xff5238),0,16.95,0,.36,.36,.36,8)
	orb.material=orb.material.clone()
	const halo=glow(g,0xff5238,0,16.95,0,3.4,.85)
	halo.material=halo.material.clone()
	const term=ball(g,bright(0xffaa38),1.55,1.46,1.65,.18,.18,.18,6)
	term.material=term.material.clone()
	return {g,beacon:orb,halo,term}
}

function makeRoadblockMesh(scene,cars){
	const g=group(scene)
	// Wood spike barricades + concrete road barriers forming a defensive choke
	salvaged(g,'wooden_spike_barricade',-2.4,0,1.6,1.08,.2)
	salvaged(g,'wooden_spike_barricade',2.4,0,1.6,1.08,-.2)
	salvaged(g,'road_barrier',-1.2,0,-2.1,1.1,.12)
	salvaged(g,'road_barrier',1.3,0,-2.1,1.1,-.14)
	const wreckCar=cars[1].clone()
	wreckCar.position.set(-2.5,0,-.5);wreckCar.rotation.y=.72
	g.add(wreckCar)
	drum(g,2.2,-.6,true);drum(g,2.7,-1.2,false)
	// Military supply cache crate in the center
	box(g,0x495b3c,0,.62,0,1.8,1.15,1.25)
	box(g,0x2c3628,0,1.22,0,1.88,.14,1.32)
	label(g,'SUPPLY CACHE',0,.72,.66,1.5,.34,'#222b1e','#ffe066')
	shadow(g,0,0,7.5,7.2,.46)
	bake(g)
	const halo=glow(g,0xffbe48,0,1.65,0,2.5,.7)
	halo.material=halo.material.clone()
	return {g,halo}
}

function makeConvoyMesh(scene,cars){
	const g=group(scene)
	// Two wrecked military/cargo flatbed trucks (strictly no mechs!)
	for(const [tx,tz,rot,tilt] of [[-2.9,-1.2,.42,.08],[2.6,1.3,-2.55,-.06]]){
		const tr=group(g,tx,0,tz);tr.rotation.set(tilt,rot,0)
		box(tr,0x4d5a42,0,1.05,1.65,2.05,1.45,1.85) // cab
		box(tr,0x263844,0,1.3,2.58,1.65,.62,.1) // windshield
		box(tr,0x6b604e,0,.95,-1.15,2.15,1.2,3.4) // cargo bed
		for(const sx of [-1.05,1.05])for(const sz of [-2.1,1.65])cyl(tr,0x25242b,sx,.48,sz,.48,.34,.48,8).rotation.z=PI/2
	}
	const esc=cars[2].clone();esc.position.set(1.8,0,-2.6);esc.rotation.y=1.1
	g.add(esc)
	salvaged(g,'burning_barrel',-1.2,0,2.1,1,0)
	drum(g,-2.2,1.6,false);tire(g,1.1,2.2,0)
	// Armored convoy vault lockbox
	box(g,0x3c434d,0,.68,0,1.9,1.28,1.35)
	box(g,0xd48f2a,0,1.34,0,1.96,.12,1.4)
	label(g,'CONVOY VAULT',0,.75,.7,1.65,.34,'#22262e','#ffcc58')
	shadow(g,0,0,9.2,8.4,.5)
	bake(g)
	const halo=glow(g,0xffaa38,0,1.8,0,2.6,.72)
	halo.material=halo.material.clone()
	return {g,halo}
}

function makeCargoShipMesh(scene){
	const g=group(scene)
	// Rusty beached freighter hull (~22 m long, tilted slightly on the shore)
	const hull=group(g,0,0,-5.5);hull.rotation.z=.09
	box(hull,0x7d3228,0,1.1,0,7.6,2.2,19.5) // red-oxide lower hull
	box(hull,0x3e474f,0,2.75,0,7.8,1.3,20.2) // dark steel upper hull
	box(hull,0x585f66,0,3.45,0,7.2,.24,19.4) // main deck
	// Sloped bow pointing toward land (+Z)
	box(hull,0x3e474f,0,2.3,10.6,5.2,2.8,3.2).rotation.y=PI/4
	// Rear bridge superstructure & smokestack
	box(hull,0xd9d3c5,0,5.2,-6.8,6.2,3.4,4.4)
	box(hull,0x27404f,0,5.8,-4.55,5.1,.85,.14)
	box(hull,0x333942,0,7.2,-7.1,4.6,.7,3.4)
	cyl(hull,0xb83f2e,0,8.6,-7.6,.68,2.6,.62,10)
	cyl(hull,0x25272e,0,9.95,-7.6,.65,.45,.65,10)
	// Stacked shipping containers on deck
	salvaged(hull,'ShippingContainer1',-1.7,3.55,1.2,.84,0)
	salvaged(hull,'ShippingContainer3',1.7,3.55,1.2,.84,0)
	salvaged(hull,'ShippingContainer1',0,3.55,5.8,.84,PI/2)
	// Landward Cargo Winch & Blueprint Hatch right at local (0, 0, 5.2) so players can easily interact!
	box(g,0x49535c,0,.85,5.2,2.2,1.65,1.5)
	box(g,0xeba32e,0,1.72,5.2,2.28,.16,1.58)
	label(g,'CARGO WINCH',0,1.02,5.98,1.9,.36,'#1f262c','#ffd666')
	shadow(g,0,0,13,22,.56)
	bake(g)
	const halo=glow(g,0x63fff0,0,2.4,5.2,3.2,.8)
	halo.material=halo.material.clone()
	return {g,halo}
}

function makeBeaconMesh(scene){
	const g=group(scene)
	// Scorched impact crater ring
	cyl(g,0x3a3230,0,.09,0,2.4,.18,2.7,12)
	// Tilted resistance drop pod
	const pod=group(g,0,.2,0);pod.rotation.set(.24,.5,-.18)
	cyl(pod,0xc8ced4,0,1.1,0,1.05,2.2,.72,8)
	cyl(pod,0xe67e22,0,1.35,0,1.08,.36,.96,8)
	cyl(pod,0x3a434c,0,2.4,0,.18,1.9,.08,6)
	hoop(pod,bright(0x63fff0),0,2.3,0,.78,.08,true,16)
	label(g,'SOS BEACON',0,1.25,1.1,1.35,.32,'#19202a','#63fff0')
	shadow(g,0,0,5.8,5.8,.48)
	bake(g)
	const beacon=ball(g,bright(0xff5238),0,3.45,0,.32,.32,.32,8)
	beacon.material=beacon.material.clone()
	const halo=glow(g,0xff5238,0,3.45,0,3.2,.88)
	halo.material=halo.material.clone()
	return {g,beacon,halo}
}

export function buildPOIs(scene,add,valid,bases,cars){
	const pois=[]
	function findSpot(spec){
		const isShip=spec.type==='ship'
		for(let step=0;step<140;step++){
			const a=step*2.399,dist=step*3.4
			const x=spec.tx+Math.cos(a)*dist,z=spec.tz+Math.sin(a)*dist
			if(inYard(x,z))continue
			if(isShip){
				const sh=shore(x,z)
				if(sh<8||sh>22)continue
			}else{
				if(inland(x,z)<16)continue
			}
			if(inRoad(x,z,spec.r+4))continue
			if((bases||[]).some(b=>Math.hypot(x-b.x,z-b.z)<(b.boss?72:56)))continue
			if(pois.some(p=>Math.hypot(x-p.x,z-p.z)<55))continue
			if(!isShip&&!valid(x,z,spec.r+2.5))continue
			return {x,z}
		}
		return {x:spec.tx,z:spec.tz}
	}

	for(const spec of POI_SPECS){
		const pos=findSpot(spec)
		let built
		if(spec.type==='tower')built=makeTowerMesh(scene)
		else if(spec.type==='roadblock')built=makeRoadblockMesh(scene,cars)
		else if(spec.type==='convoy')built=makeConvoyMesh(scene,cars)
		else if(spec.type==='ship')built=makeCargoShipMesh(scene)
		else built=makeBeaconMesh(scene)

		// Orient ship so its landward winch faces inland (toward island center)
		let rot=0
		if(spec.type==='ship')rot=Math.atan2(-pos.x,-pos.z)
		const ob=add(built.g,pos.x,pos.z,spec.type==='ship'?3.2:spec.r*.52,rot,false,spec.type==='tower'?16:5)
		// Interaction anchor (for ship, shifted slightly toward the landward winch)
		const ix=spec.type==='ship'?pos.x+Math.sin(rot)*5.2:pos.x
		const iz=spec.type==='ship'?pos.z+Math.cos(rot)*5.2:pos.z

		const poi={
			...spec,
			x:ix,z:iz,
			meshX:pos.x,meshZ:pos.z,rot,
			m:built.g,ob,
			beacon:built.beacon||null,
			halo:built.halo||null,
			term:built.term||null,
			state:'idle', // 'idle' | 'active' | 'done'
			timer:0,
			poi:true
		}
		pois.push(poi)
	}
	return pois
}
