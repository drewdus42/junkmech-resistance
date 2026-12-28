import {crystalCluster} from './power.js'
import {makeGrass} from './grass.js'
import {cloneFinish} from './patina.js'
import * as T from 'three'
import {PI,TAU,random,group,box,ball,cyl,bake,shadow,glow} from './model.js'
import {bush,shop,diner,motel,pharmacyLandmark,gasStationLandmark,car,junk,tree,sidewalk,barricade,utilityPole,lamp} from './props.js'
import {salvaged} from './salvage.js'
import {inRoad,inland,terrain} from './ground.js'
import {makeBases,radius as fieldRadius} from './strongholds.js'
import {createYard,home,storageBin,inYard} from './yard.js'

export {home,storageBin}
export const yaw=.73,sin=Math.sin(yaw),cos=Math.cos(yaw)
export const world=(u,v)=>({x:cos*u+sin*v,z:cos*v-sin*u})
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)

export function island(scene){
	const grass=makeGrass(scene)
	const time=terrain(scene,grass.spots)
	const objects=[],blocks=[],scrap=[],destructibles=[],flashing=[]
	const rng=random(797)
	const flickRng=random(9137)
	const prototypes=new T.Group()
	const trees=[0,1,2,3,4].map(k=>tree(prototypes,k))
	const cars=[0,1,2,3].map(k=>car(prototypes,k))
	const junkHeaps=[0,1,2,3].map(k=>junk(prototypes,k))

	const stumpProto=group(prototypes)
	cyl(stumpProto,0x6e4f38,0,.14,0,.24,.28,.3,7)
	cyl(stumpProto,0xb89668,0,.285,0,.22,.02,.22,7)
	bake(stumpProto)

	function add(m,x,z,r=0,angle=0,rect=false,height=0){
		scene.add(m)
		m.position.set(x,0,z)
		m.rotation.y=angle
		const ob={m,x,z,r,rect,height,angle}
		objects.push(ob)
		if(r)blocks.push(ob)
		return ob
	}

	function makeDestructible(ob,propKind,hp,opts={}){
		ob.propKind=propKind
		ob.hp=ob.max=hp
		if(opts.top)ob.top=opts.top
		if(opts.scavenge){
			ob.scavenge=true
			ob.scavengeLabel=opts.label||'Scrap'
			ob.scavengeTime=opts.time||2.4
			scrap.push(ob)
		}
		ob.dIdx=destructibles.length
		destructibles.push(ob)
		return ob
	}

	// Vehicles take 2x longer (4.2 s) and scrap/appliance piles take 1.5x longer (2.4 s)!
	function debris(x,z,isCar,angle){
		const m=isCar?cars[Math.floor(rng(0,cars.length))].clone():junkHeaps[Math.floor(rng(0,junkHeaps.length))].clone()
		const ob=add(m,x,z,isCar?1.56:1.15,angle)
		return makeDestructible(ob,isCar?'car':'appliance',isCar?52:32,{
			scavenge:true,
			label:isCar?'Vehicle':'Scrap pile',
			time:isCar?4.2:2.4,
			top:isCar?2.0:1.6
		})
	}

	function destroyProp(o){
		// Scavenged gas stations keep their model standing (drained dry, no longer scavengeable) instead of vanishing.
		if(o.keepModel){o.m.visible=true;return}
		o.m.visible=false
		if(o.ruin)return
		const k=o.propKind
		// Cars and scrap piles don't leave permanent stumps; they never respawn.
		if(k==='car'||k==='appliance')return
		let ruin=null
		if(k==='container'||k==='tank'){
			ruin=group(scene,o.x,0,o.z)
			shadow(ruin,0,0,o.r*2.2,o.r*2.1,.68,.03,0x2a2322)
			salvaged(ruin,'rubble_2',0,0,0,1.05,o.angle)
		}else if(k==='tree'||k==='pole'){
			ruin=stumpProto.clone()
			ruin.scale.setScalar(k==='pole'?.75:(o.m.scale.x||1))
			scene.add(ruin)
			ruin.position.set(o.x,0,o.z)
		}
		if(ruin){
			o.ruin=ruin
			objects.push({source:o,m:ruin,x:o.x,z:o.z,r:0,rect:false,height:0,angle:o.angle})
		}
	}

	function flashProp(o){
		if(!o?.m)return
		o.jolt=.11
		if(!flashing.includes(o))flashing.push(o)
	}

	function stepFlashes(dt){
		for(let i=flashing.length-1;i>=0;i--){
			const o=flashing[i]
			o.jolt-=dt
			if(o.jolt<=0||o.dead){
				o.m.rotation.z=0;o.m.rotation.x=0
				flashing.splice(i,1)
			}else{
				o.m.rotation.z=Math.sin(o.jolt*85)*o.jolt*(o.rect?.18:.55)
			}
		}
	}

	for(const sx of [-1,1])for(const sz of [-1,1]){
		add(sidewalk(scene,sx,sz),0,0)
	}
	const {workshop,pad,gate,updateGate}=createYard(scene,add,blocks,cars,(x,z,isCar,a)=>debris(x,z,isCar,a))

	// Rooftop rescue sites spread across the island in unlock order:
	// Weapons Specialist (west diner hub, ~158m) -> Engineer (NE town, ~278m) -> Scientist (east diner hub, ~431m).
	const rescueSites=[
		{key:'weapons',x:-172,z:15,r:3.95,roofX:-174,roofZ:15.6,roofY:3.87,facing:.8,rescue:true,place:'West Diner Roof'},
		{key:'engineer',x:198,z:198,r:3.78,roofX:196.6,roofZ:196.6,roofY:6.52,facing:2.4,rescue:true,place:'Northeast Cafe Roof'},
		{key:'scientist',x:416,z:-16,r:3.95,roofX:418,roofZ:-16.6,roofY:3.87,facing:3.9,rescue:true,place:'East Diner Roof'}
	]

	// Buildings across downtown and outer highway districts — INDESTRUCTIBLE solid cover!
	const shops=[
		[10.97,-10.97,0xae5c45,0xc64335,7.6,'CAFE'],
		[-10.97,-10.97,0x6e8268,0xc45038,5.7,'SHOP'],
		[-18.7,-10.97,0xb8764c,0xdf9f34,7.5],
		[-10.97,-18.83,0xc29863,0x497e7a,7.4],
		[24.1,23.6,0x7d8a8e,0xc24c3c,6.1,'PETS'],
		[-24.6,-23.8,0xb47252,0xe2a238,6.0],
		// Outer district hubs along the ±185 and ±430 highway intersections
		[198,12,0x7b8f7a,0xc26338,6.2,'CAFE'],
		[208,12,0xb47252,0xe2a238,5.8],
		[-198,-12,0xc79e6b,0xb8432c,6.4,'SHOP'],
		[12,198,0x82997e,0xcf7a2c,6.1],
		[-14,-198,0x957d7e,0xe5ab48,5.9,'PETS'],
		[198,198,0x84939e,0xbe5f34,6.4,'CAFE'],
		[-198,198,0xbb7959,0x3c817b,5.8],
		[198,-198,0xae5c45,0xdf9f34,6.0],
		[-198,-198,0x6e8268,0xc45038,6.5,'SHOP'],
		[444,14,0xb8764c,0xc64335,6.2,'CAFE'],
		[-444,-14,0xc29863,0x497e7a,6.0,'SHOP'],
		[14,444,0x7d8a8e,0xc24c3c,6.3],
		[-14,-444,0xb47252,0xe2a238,5.9]
	]
	for(const [x,z,c,a,h,name] of shops){
		add(shop(scene,c,a,h,name),x,z,3.78,x>0?-PI*.5:0,true,h)
	}

	// Featured apocalypse landmarks (buildings stay indestructible!)
	add(diner(scene),18.9,-11.2,3.95,0,true,4.8)
	add(pharmacyLandmark(scene),11.4,-20.2,4.1,-PI*.5,true,4.6)
	add(motel(scene),25.2,11.6,4.1,-PI*.5,true,5.2)
	// Outer-highway diner, pharmacy & motel hubs (gas stations are placed below, one per town area!)
	add(diner(scene),-172,15,3.95,0,true,4.8)
	add(pharmacyLandmark(scene),16,172,4.1,0,true,4.6)
	add(motel(scene),-16,-172,4.1,PI*.5,true,5.2)
	add(diner(scene),416,-16,3.95,PI,true,4.8)

	// Indestructible houses, bunkers, towers & windmills + scavengeable containers & explosive fuel tanks
	const landmarks=[
		['tanker_trailer_1',22.5,1.6,.68,PI*.5,3.6,true,3.1,'tank',115],
		['tanker_trailer_1',185,-88,.68,0,3.6,true,3.1,'tank',115],
		['tanker_trailer_1',-295,185,.68,PI*.5,3.6,true,3.1,'tank',115],
		['ImprovisedHouse1',-48,12,.92,0,2.9,true,3.8,null,0],
		['ImprovisedHouse2',-48,21,.92,.08,2.9,true,3.8,null,0],
		['LivingQuarters1',52,16,.66,-PI*.5,4.2,true,3.2,null,0],
		['ImprovisedHouse1',-198,82,.92,PI*.5,2.9,true,3.8,null,0],
		['ImprovisedHouse2',198,-82,.92,-PI*.5,2.9,true,3.8,null,0],
		['LivingQuarters1',-310,-196,.66,0,4.2,true,3.2,null,0],
		['LivingQuarters1',310,196,.66,PI,4.2,true,3.2,null,0],
		['Bunker1',-58,-18,.88,.4,2.8,true,3.4,null,0],
		['Bunker1',88,-92,.88,-2.1,2.8,true,3.4,null,0],
		['Bunker1',-260,260,.88,.9,2.8,true,3.4,null,0],
		['Bunker1',275,-250,.88,-1.4,2.8,true,3.4,null,0],
		['ShippingContainer1',-14,-46,.92,.18,2.8,true,2.8,'container',105],
		['ShippingContainer3',-14,-51,.92,-.06,2.7,true,2.8,'container',105],
		['ShippingContainer1',42,-9,.92,PI*.5,2.8,true,2.8,'container',105],
		['ShippingContainer1',174,196,.92,.2,2.8,true,2.8,'container',105],
		['ShippingContainer3',-176,-196,.92,-.3,2.7,true,2.8,'container',105],
		['OilTank1',46,-18,.88,PI*.5,2.4,true,2.5,'tank',80],
		['OilTank1',-40,14,.88,0,2.4,true,2.5,'tank',80],
		['OilTank1',168,-26,.88,PI*.5,2.4,true,2.5,'tank',80],
		['OilTank1',-408,26,.88,0,2.4,true,2.5,'tank',80],
		['SteelBeamTower1',-52,-48,.58,0,1.6,true,11.8,null,0],
		['ImprovisedWindmill1',56,52,.56,-.5,2.1,true,11.5,null,0],
		['SteelBeamTower1',220,210,.58,0,1.6,true,11.8,null,0],
		['ImprovisedWindmill1',-220,210,.56,.4,2.1,true,11.5,null,0],
	]
	for(const [name,x,z,s,rot,r,rect,h,pKind,hp] of landmarks){
		const g=group(scene)
		salvaged(g,name,0,0,0,s,0)
		shadow(g,0,0,r*2.4,r*2.4,.68)
		const ob=add(g,x,z,r,rot,!!rect,h)
		if(pKind){
			makeDestructible(ob,pKind,hp,{
				top:Math.min(6.2,h+.4),
				scavenge:true,
				label:pKind==='tank'?(name==='tanker_trailer_1'?'Fuel tanker':'Fuel tank'):'Container',
				time:pKind==='tank'?4.2:3.6
			})
			// Tanker trailers & oil tanks hold LOTS of Gas (each can = 40 Fuel; tank fills first, overflow goes to inventory).
			if(pKind==='tank')ob.fuelCans=name==='tanker_trailer_1'?12:name==='OilTank1'?6:4
		}
	}

	// Utility poles & streetlamps lining the extended avenues
	for(let d=-560;d<=560;d+=38){
		if(Math.abs(d)<18||Math.abs(Math.abs(d)-185)<12||Math.abs(Math.abs(d)-430)<12)continue
		makeDestructible(add(utilityPole(scene,0,0,0),5.3,d,.45,0,false,5.5),'pole',26,{
			scavenge:true,label:'Utility pole',time:2.1,top:4.2
		})
		makeDestructible(add(utilityPole(scene,0,0,PI*.5),d,-5.3,.45,PI*.5,false,5.5),'pole',26,{
			scavenge:true,label:'Utility pole',time:2.1,top:4.2
		})
	}
	// (The lamp that used to stand at -5.1,16 right in the Junkyard gateway was moved aside to -4.9,26.6.)
	for(const [lx,lz,la] of [[-4.9,26.6,PI],[5.1,-16,PI],[16,5.1,-PI*.5],[-16,-5.1,PI*.5],[30,5.1,-PI*.5],[-30,-5.1,PI*.5],[180,5.1,-PI*.5],[-180,-5.1,PI*.5]]){
		// Streetlights are NOT scavengeable — only breakable. Some have faulty ballasts and flicker at random.
		const ob=makeDestructible(add(lamp(scene,0,0,0),lx,lz,.42,la,false,4.2),'lamp',20,{top:3.8})
		ob.flicker=flickRng()<.42
		ob.flickerSeed=Math.floor(flickRng()*1000)
	}

	// Destructible street barricades
	for(const [i,[x,z,a]] of [
		[-1.26,7.52,.21],[3.31,-8.27,-.29],[-9.47,-3.22,1.22],[9.44,3.5,-1.53],
		[2.66,26,.27],[-32,5,.49],[.99,-46,.07],[185,18,.2],[-185,-18,-.3],[18,185,1.4],[-18,-185,-1.3]
	].entries()){
		makeDestructible(add(barricade(scene,0,0,0,i),x,z,.84,a),'barricade',24,{top:1.5})
	}
	for(const [x,z,rot] of [[1.6,1.4,.4],[-1.5,-1.7,1.9],[34.2,1.5,.8],[-34.4,-1.4,2.4],[184,1.6,.7],[-184,-1.5,2.1]]){
		const g=group(scene)
		salvaged(g,'road_chunk_1',0,0,0,.95,rot)
		add(g,x,z,0,0)
	}

	// Guaranteed nearby downtown vehicles & scrap piles right outside the Junkyard
	for(const [x,z,a] of [[-3.23,14.46,.13],[3.08,-12.53,-.06],[-11.92,-2.93,1.5],[12.51,-2.9,1.31],[-3.1,-24,.09],[17,3,1.64],[-21,2.46,1.2],[8,13,.62],[26.6,-11,.13],[-40.7,20.61,.89],[31,41,.5]])debris(x,z,true,a)
	for(const [x,z] of [[6.11,7.39],[-6.28,-3.29],[2.63,15.79],[-14.41,3.59],[12.64,-5.75],[-4,-16.71],[6.46,-19.86]])debris(x,z,false,rng(-1,1))

	const bases=makeBases(scene,add)
	const valid=(x,z,r)=>!inYard(x,z)&&inland(x,z)>12&&
		bases.all.every(b=>Math.hypot(x-b.x,z-b.z)>fieldRadius+6)&&
		blocks.every(o=>o.dead||Math.abs(o.x-x)>r+o.r*1.5||Math.hypot(x-o.x,z-o.z)>(o.rect?1.45:1.05)*o.r+r)

	// ---- One gas station per town area: downtown + all outer highway hubs ----
	// Every station is a scavengeable fuel reserve (Gas cans only) and stays standing once drained.
	const townCenters=[
		{name:'Downtown',x:0,z:0,fixed:[13.8,14.2,0]},
		{name:'East 185',x:205,z:20,fixed:[172,-16,PI]},
		{name:'West 185',x:-205,z:-20},
		{name:'North 185',x:20,z:205},
		{name:'South 185',x:-20,z:-205},
		{name:'Northeast 185',x:207,z:205},
		{name:'Northwest 185',x:-207,z:205},
		{name:'Southeast 185',x:207,z:-205},
		{name:'Southwest 185',x:-207,z:-205},
		{name:'East 430',x:450,z:20},
		{name:'West 430',x:-450,z:-20,fixed:[-416,16,0]},
		{name:'North 430',x:22,z:450},
		{name:'South 430',x:-20,z:-450}
	]
	// First choose every lot (reserving it so random debris/trees keep clear), then build the stations AFTER the intro piles
	// so the destructible indices of existing saves' worldState stay stable.
	const stationSpecs=[],stationReserve=[]
	const stationClear=(x,z,r)=>valid(x,z,r)&&!inRoad(x,z,5.1)&&inland(x,z)>24&&
		Math.hypot(x-home.x,z-home.z)>24&&x>-700&&x<700&&z>-700&&z<700&&
		rescueSites.every(s=>Math.hypot(x-s.x,z-s.z)>s.r+3.6+r+1.2)&&
		stationSpecs.every(g=>Math.hypot(x-g.x,z-g.z)>r+g.r+8)
	for(const town of townCenters){
		let x,z,ang
		if(town.fixed){[x,z,ang]=town.fixed}
		else{
			// Expand outward in rings from the town centre until a clear lot (off the road, clear of buildings & strongholds) is found.
			let found=null
			for(let ring=0;ring<=16&&!found;ring++)for(let a=0;a<16;a++){
				const theta=a/16*TAU+(ring%2?TAU/32:0)
				const cx=town.x+Math.cos(theta)*ring*3.4,cz=town.z+Math.sin(theta)*ring*3.4
				if(stationClear(cx,cz,5.3)){found=[cx,cz];break}
			}
			if(!found)continue
			x=found[0];z=found[1]
			ang=Math.atan2(town.x-x,town.z-z) // pumps/sign face the town centre
		}
		stationSpecs.push({town:town.name,x,z,ang,r:4.4})
		const reserve={x,z,r:4.4,rect:true,dead:false,reserve:true}
		stationReserve.push(reserve)
		blocks.push(reserve)
	}

	for(const [cx,cz,rot] of [[-78,34,.5],[82,-38,-1.1],[32,-86,.8],[-36,84,2.2],[-290,90,.4],[290,-110,-1.2],[120,310,.9],[-130,-310,1.8]]){
		if(!valid(cx,cz,4))continue
		const camp=group(scene)
		salvaged(camp,'tent',-1.4,0,-.8,.78,.35)
		salvaged(camp,'campfire',1.3,0,.9,.78,-.4)
		shadow(camp,0,0,5.6,4.8,.58)
		makeDestructible(add(camp,cx,cz,2.3,rot),'appliance',42,{
			scavenge:true,label:'Survivor camp',time:2.8,top:2.2
		})
	}

	// Distribute ~680 vehicles and scrap piles across the 5x island highways and wasteland!
	for(let i=0;i<1650;i++){
		const onHwy=i<750
		let x,z
		if(onHwy){
			const seg=Math.floor(rng(0,4))
			const along=rng(-610,610),side=(rng()<.5?-1:1)*rng(2.2,6.4)
			if(seg===0){x=along;z=side}
			else if(seg===1){x=side;z=along}
			else if(seg===2){x=rng(-420,420);z=(rng()<.5?-185:185)+side}
			else{x=(rng()<.5?-185:185)+side;z=rng(-420,420)}
		}else{
			x=rng(-680,680);z=rng(-680,680)
		}
		if(Math.hypot(x,z)>19&&valid(x,z,2.5)){
			debris(x,z,rng()<.44,rng(0,TAU))
		}
	}

	// Indestructible rocks and destructible trees across the 5x island!
	for(let i=0;i<4800;i++){
		const nearCore=i<900
		const span=nearCore?185:730
		const x=rng(-span,span),z=rng(-span,span)
		if(Math.hypot(x,z)<17||inRoad(x,z,1.1)||!valid(x,z,2.1))continue
		const s=rng(.74,1.32)
		if(rng()<.24){
			// Rocks are INDESTRUCTIBLE natural cover!
			const rock=group(scene)
			for(let j=0;j<4;j++)ball(rock,[0x887f74,0x9b948a,0xb2a386,0x7c766e][j],rng(-.5,.5),.2,rng(-.5,.55),rng(.65,1.08),rng(.44,1.12),rng(.7,1.02),6)
			shadow(rock,0,0,3.8,3.1,.48)
			bush(rock,.68,0,.52,.9)
			bake(rock)
			add(rock,x,z,s,rng(0,PI)).m.scale.setScalar(s)
		}else{
			const nearRoad=inRoad(x,z,22)||Math.hypot(x,z)<85
			const kind=nearRoad?Math.floor(rng(0,3)):Math.floor(rng(0,5))
			const ob=add(trees[kind].clone(),x,z,.54*s,rng(0,TAU),false,4.4*s)
			ob.m.scale.setScalar(s)
			makeDestructible(ob,'tree',28,{top:3.8*s})
		}
	}

	// Faulty streetlight ballast: steady glow most of the time, with random brown-out stutters & buzz-drop bursts.
	function flickerLevel(t,seed){
		const cyc=t*(1.9+(seed%9)*.23)+seed*1.7
		const slow=Math.sin(cyc*.53+Math.sin(cyc*.21)*1.8)
		const fast=Math.sin(cyc*7.3+Math.sin(cyc*2.9)*2.2)
		if(slow>.05&&fast>.32){
			// Brief dropout stutter
			return .16+.2*(.5+.5*Math.sin(t*57+seed))
		}
		const tick=Math.sin(cyc*33.7+seed*2.3)
		if(tick>.965)return .42+.25*(.5+.5*Math.sin(t*71+seed))
		return 1
	}
	function applyLampFlicker(o,t){
		const lamp=o.m?.userData?.lamp
		if(!lamp)return
		const lv=o.flicker?flickerLevel(t,o.flickerSeed||0):1
		const r=lv,g=lv*.885,b=lv*.612
		lamp.bulb.material.color.setRGB(r,g,b)
		lamp.glow.material.opacity=.38*Math.max(0,lv)
		lamp.glow.visible=lv>.03
	}

	function update(player,t,radius,menu,dt=0,npcs,peers){
		time.value=t
		grass.update(player,radius)
		pad.visible=!menu
		pad.rotation.y=t*.11
		updateGate(player,dt,npcs,peers)
		bases.update(player,t,radius)
		workshop.m.rotation.y=menu?PI/2:0
		const rSq=radius*radius
		for(const o of objects){
			const dx=o.x-player.x,dz=o.z-player.z
			// Boolean cast matters: dead props without keepModel must evaluate to false (not undefined), or three.js keeps drawing them.
			o.m.visible=!!(!o.source||o.source.dead)&&!!(!o.dead||o.keepModel)&&(o.yard?!menu&&distance(home,player)<radius+14:dx*dx+dz*dz<rSq)
			if(!o.m.visible)continue
			if(o.propKind==='lamp')applyLampFlicker(o,t)
			if(menu){
				if((o.scavenge&&o.x===-6.28)||o.x===-1.26)o.m.visible=false
				if(o===workshop)o.m.position.set(-9.91,0,9.91)
				else if(o.rect&&Math.abs(o.x)<12&&o.x*o.z<0){
					o.m.position.x=o.x*.893
					o.m.position.z=o.z*.893
				}
			}else if(o.rect){
				o.m.position.x=o.x;o.m.position.z=o.z
			}
			if(o.height){
				const v=dx*sin+dz*cos,u=dx*cos-dz*sin
				const edge=o.rect?o.r*1.29:1.53*o.m.scale.x
				const obscure=!menu&&v>0&&v<o.height*.988+edge&&Math.abs(u)<edge+.35
				if(obscure!==!!o.faded){
					o.faded=obscure
					o.m.traverse(m=>{
						if(!m.isMesh||m.material.map)return
						if(!m.userData.original){
							m.userData.original=m.material
							const seeThrough=cloneFinish(m.material)
							seeThrough.transparent=true
							seeThrough.opacity=.22
							seeThrough.depthWrite=false
							m.userData.faint=seeThrough
						}
						m.material=obscure?m.userData.faint:m.userData.original
					})
				}
			}
		}
	}
	// EXACT starter-mech intro piles inside the Junkyard (appended last so old save worldState indices stay valid).
	// Totals match mechBuildCost exactly: metal 10, wood 4, wires 5, glass 3, battery 2.
	const introPiles=[]
	const introSpecs=[
		{x:-19.3,z:19.2,rot:.3,items:['metal','metal','metal','metal','wood','wood']},
		{x:-9.5,z:22.8,rot:1.1,items:['metal','metal','metal','wires','wires','wires']},
		{x:-22.6,z:25.2,rot:2.4,items:['metal','metal','metal','glass','glass']},
		{x:-15,z:24.4,rot:.8,items:['wood','wood','battery','battery']},
		{x:-9.3,z:15.5,rot:1.9,items:['wires','wires','glass']}
	]
	introSpecs.forEach((spec,i)=>{
		const m=junkHeaps[i%junkHeaps.length].clone()
		const ob=add(m,spec.x,spec.z,1.08,spec.rot)
		makeDestructible(ob,'appliance',500,{scavenge:true,label:'Scrap pile',time:1.4,top:1.6})
		ob.intro=true
		ob.yield=spec.items
		introPiles.push(ob)
	})

	// Build the town gas stations now (after every random prop and the intro piles) so old save worldState indices stay valid.
	for(const r of stationReserve){const i=blocks.indexOf(r);if(i>=0)blocks.splice(i,1)}
	const gasStations=stationSpecs.map(spec=>{
		const st=add(gasStationLandmark(scene),spec.x,spec.z,4.4,spec.ang,true,6.8)
		makeDestructible(st,'station',600,{top:6.6,scavenge:true,label:'Gas station',time:5.2})
		st.fuelCans=12 // A full station supplies 480 fuel or half a starter cargo load.
		st.keepModel=true
		st.town=spec.town
		return st
	})

	// Signature of the destructible layout: saves only apply their per-index worldState when this matches,
	// so an older save whose indices no longer line up can never relocate props (e.g. trees) into the Junkyard.
	let worldSig=2166136261>>>0
	for(const o of destructibles){
		const s=(o.propKind||'')+':'+Math.round(o.x)+','+Math.round(o.z)+';'
		for(let i=0;i<s.length;i++){worldSig^=s.charCodeAt(i);worldSig=Math.imul(worldSig,16777619)>>>0}
	}
	worldSig=worldSig.toString(36)

	// Append only, after the legacy signature. Old saves retain every wreck and
	// station index and start with unmined seams. Separate seed keeps co-op deterministic.
	const veins=[],oreRng=random(3179)
	for(const base of bases.all){
		const count=base.tier===3?3:2
		for(let i=0,tries=0;i<count&&tries<180;tries++){
			const a=oreRng(0,TAU),r=oreRng(20,32)
			const x=base.x+Math.cos(a)*r,z=base.z+Math.sin(a)*r
			if(!valid(x,z,2.3)||inRoad(x,z,1)||veins.some(v=>Math.hypot(x-v.x,z-v.z)<12))continue
			const g=group(scene)
			for(let j=0;j<7;j++){
				const u=j*TAU/7
				ball(g,j%2?0x473858:0x62506a,.61*Math.cos(u),.08,.52*Math.sin(u),.39,.18+.04*(j%3),.38,5)
			}
			bake(g)
			const amount=oreRng()<.4?2:1
			crystalCluster(g,0,.02,0,amount===2?1.65:1.2)
			glow(g,0xb442ff,0,.48,0,2.4,.65)
			const vein=makeDestructible(add(g,x,z,.87,a),'vein',1,{scavenge:true,label:'Crystal outcrop',time:2.8,top:1.5})
			vein.crystalYield=amount
			veins.push(vein)
			i++
		}
	}

	return {
		objects,blocks,scrap,destructibles,rescueSites,gate,introPiles,gasStations,veins,towns:townCenters,worldSig,
		bases:bases.all,structures:bases.structures,
		update,pad,destroyProp,flashProp,stepFlashes
	}
}
