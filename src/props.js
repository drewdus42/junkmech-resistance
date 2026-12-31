import * as T from 'three'
import {group,PI,TAU,random,box,ball,cyl,hoop,rod,pipe,mesh,bake,shadow,label,glow,bright} from './model.js'
import {salvaged} from './salvage.js'
import {crystalCluster,plasma,plasmaHot} from './power.js'

const iron=0x43434c,rubber=0x282730,brass=0xf0a830,red=0xbf442d,chrome=0xb4b6b2,cream=0xf3e4c2,wood=0x9c5a34,moss=0x7c8f46
const rand=random(12333)

export function barricade(p,x,z,angle=0,variant=0){
	const g=group(p,x,0,z);g.rotation.y=angle
	if(variant%2===0){
		salvaged(g,'road_barrier',-.54,0,0,1.08,.08)
		salvaged(g,'road_barrier',.56,0,.04,1.08,-.1)
		salvaged(g,'rubble_1',0,0,.38,.72,.5)
	}else{
		salvaged(g,'wooden_spike_barricade',0,0,0,1.06,0)
	}
	shadow(g,0,0,2.8,1.3,.46)
	return g
}

export function lamp(p,x,z,angle){
	const g=group(p,x,0,z)
	g.rotation.y=angle
	salvaged(g,'lamp_1',0,0,0,.66,0)
	// Per-lamp bulb & glow materials seated right under the lamp head so individual streetlights can flicker independently.
	const bulb=ball(g,bright(0xffe19c),0,4.02,.42,.11,.05,.18)
	bulb.material=bulb.material.clone()
	const halo=glow(g,0xffb454,0,3.92,.42,1.05,.38)
	halo.material=halo.material.clone()
	g.userData.lamp={bulb,glow:halo}
	shadow(g,0,0,1.1,1.1,.42)
	return g
}

export function utilityPole(p,x,z,angle=0){
	const g=group(p,x,0,z)
	g.rotation.y=angle
	salvaged(g,'electric_pole_1',0,0,0,.84,0)
	shadow(g,0,0,1.6,1.4,.44)
	return g
}

export function tire(p,x,y,z){
	salvaged(p,'wheel',x,y,z,.95,rand(0,TAU))
}

export function drum(p,x,z,blue=false){
	salvaged(p,blue?'barrel_damaged_blue':'OilBarrel1',x,0,z,blue?1:1.05,rand(0,TAU))
}

// Salvageable vehicle wrecks built from the imported low-poly trucks and cars.
export function car(p,variant=0){
	const g=group(p)
	const models=['pickup_1','car_wreck_1','pickup_2','car']
	const name=models[variant%models.length]
	const scale=name==='car'?.76:.84
	shadow(g,0,0,2.95,4.95,.78)
	salvaged(g,name,0,0,0,scale,0)
	return g
}

// Salvageable junkyard heaps built out of real low-poly appliances and car parts!
export function junk(p,variant=0){
	const g=group(p)
	shadow(g,0,0,3.5,3.1,.76)
	salvaged(g,'rubble_1',0,0,0,1.15,variant*1.1)
	if(variant%4===0){
		const f=salvaged(g,'fridge_1',-.42,.04,-.18,.95,.4)
		f.rotation.z=.22
		salvaged(g,'TV',.48,.02,.28,.98,-.5)
		salvaged(g,'car_wheel',.12,0,-.52,1.02)
		salvaged(g,'propane_tank',-.56,0,.48,.85)
	}else if(variant%4===1){
		salvaged(g,'oven_1',-.34,0,-.12,.92,.35)
		salvaged(g,'barrel_damaged_blue',.52,0,.18,.95,.8)
		salvaged(g,'engine',.18,.08,-.48,.78,-.4)
		salvaged(g,'wheel',-.45,.02,.55,.95)
	}else if(variant%4===2){
		salvaged(g,'generator_1',-.15,0,-.18,.82,.25)
		salvaged(g,'ac_unit',.45,0,.42,.95,-.3)
		salvaged(g,'OilBarrel1',-.68,0,.35,1.02)
		salvaged(g,'jerry_can_with_nozzle',.55,0,-.32,1)
	}else{
		const v=salvaged(g,'soda_vending_machine',-.35,.06,-.12,.88,.5)
		v.rotation.x=.18
		salvaged(g,'freezer_1',.46,0,.16,.84,-.4)
		salvaged(g,'box_1',-.12,0,.58,.72,.2)
		salvaged(g,'car_wheel',.42,.82,.18,.9)
	}
	return g
}

// Alien purple crystal outcrop matching the glowing electric crystals in combat.
export function shard(p,large=false){
	const g=group(p)
	const scale=large?1.55:1
	shadow(g,0,0,3.8,3.3,.74,.04,0x310a42)
	shadow(g,0,0,2.8,2.6,.68,.05,0xd93eff)
	for(let i=0;i<7;i++){
		const a=i*TAU/7+rand(-.2,.2),l=rand(1.0,1.5)
		const crack=group(g);crack.rotation.y=a
		box(crack,0x3d1e42,0,.03,l*.5,.12,.024,l)
		box(crack,plasmaHot,0,.05,l*.5,.046,.014,l*.9)
	}
	bake(g)
	crystalCluster(g,0,.05,0,1.38)
	glow(g,0xd43cff,0,.88,0,3.6,.74)
	glow(g,0xf29eff,0,.32,.18,2.1,.68)
	g.scale.setScalar(scale)
	return g
}

export function bush(p,x,y,z,s=1){
	const palette=[0x587238,0x6d8442,0x8b8644]
	for(let i=0;i<7;i++){
		const a=i*TAU/7,d=rand(.14,.38)*s
		ball(p,palette[i%3],x+Math.sin(a)*d,y+.18*s,z+Math.cos(a)*d,.28*s,.23*s,.26*s,12)
	}
}

// Smooth higher-poly trees combining the 3 seasonal Into-The-Wild trees with lush canopies.
export function tree(p,kind=0){
	const g=group(p)
	shadow(g,0,0,4.2,3.7,.48)
	if(kind===5){
		cyl(g,0x543c2e,0,1.25,0,.27,3.12,.16,14)
		for(let i=0;i<5;i++){
			const m=cyl(g,[0x244232,0x2c4e36,0x375f40,0x446d46,0x567b48][i],0,1.88+i*.74,0,1.56-i*.24,2.15,.05,14)
			m.rotation.y=.63*i
		}
		bake(g)
	}else if(kind<3){
		const names=['tree_1_b','tree_2_b','tree_3_b']
		salvaged(g,names[kind],0,0,0,.92,0)
	}else{
		// Smooth broadleaf olive/autumn canopy tree.
		cyl(g,0x684a36,0,1.28,0,.31,2.56,.18,12)
		const tones=kind===3?[0x526b36,0x647d40,0x768d4a]:[0xa67330,0xb8843b,0x96602a]
		for(let i=0;i<7;i++){
			const a=i*TAU/7+rand(-.25,.25),r=rand(.45,.95),x=Math.cos(a)*r,z=Math.sin(a)*r,h=rand(2.25,3.35)
			rod(g,0x624532,[0,1.45,0],[x,h,z],.14,.065,10)
			ball(g,tones[i%3],x,h,z,1.12,.92,1.1,12)
		}
		ball(g,tones[1],0,3.52,0,1.24,.94,1.26,12)
		bake(g)
	}
	return g
}

function roofMoss(g,w,h,count=4){
	for(let i=0;i<count;i++){
		const x=rand(-w*.4,w*.4),z=rand(-w*.4,w*.4)
		ball(g,i%2?moss:0x5b7236,x,h+.08,z,rand(.35,.75),.12,rand(.32,.68),10)
	}
}

function facade(p,width,height,awning,sign,street){
	const floors=Math.floor((height-2.86)/2.05)
	box(p,0xa99e8e,0,.42,.04,width,.83,.18)
	box(p,0x494443,0,1.3,.13,width*.75,2.28,.18)
	box(p,0x2a3840,0,1.34,.23,width*.7,2.17,.07)
	for(const t of [-1,1]){
		box(p,0x587178,t*width*.23,1.38,.28,width*.21,1.57,.04)
		box(p,cream,t*width*.23,.61,.33,width*.23,.13,.17)
		box(p,0xb8a890,t*width*.12,1.33,.29,.13,2.38,.15)
	}
	if(street)for(let i=0;i<9;i++){
		const col=i%2?0xf2e4c6:awning,x=width*.84*((i+.5)/9-.5)
		box(p,col,x,2.56,.62,width*.094,.12,1.0).rotation.x=.35
		box(p,col,x,2.27,1.05,width*.094,.28,.1)
	}
	for(let j=0;j<floors;j++)for(let i=-1;i<=1;i++){
		const x=i*width*.3,y=4.1+j*2.05
		box(p,0x5c4d44,x,y,.04,1.26,1.7,.1)
		box(p,0x283742,x,y,.1,1.08,1.53,.05)
		box(p,0x435b66,x,y+.25,.14,.9,.82,.05)
		box(p,0xb5a690,x,y-.82,.16,1.38,.14,.32)
		if(rand()<.3)for(const s of [-1,1]){
			box(p,wood,x,y+.25*s,.23,1.3,.18,.08).rotation.z=.22*s
		}
	}
	if(sign&&sign.length>4){
		box(p,iron,0,3.42,.32,width*.83,.99,.21)
		label(p,sign,0,3.42,.44,width*.8,.89,'#28464d','#ffe8af')
	}else if(sign){
		box(p,iron,-width*.41,3.52,.38,1.08,3.34,.36,.08)
		sign.split('').forEach((v,i)=>label(p,v,-width*.41,4.68-i*.77,.58,.8,.76,'#28464d','#e8f0d8'))
	}
}

export function shop(p,color,awning,height,sign){
	const g=group(p)
	const w=7.4
	box(g,color,0,height*.5,0,w,height,w)
	for(let i=0;i<4;i++){
		const f=group(g);f.rotation.y=i*PI*.5
		const wall=group(f,0,0,w*.5)
		facade(wall,w,height,awning,i===0?sign:null,i===0)
		box(wall,0xd6cbb8,0,height,0,w+.36,.32,.42)
		box(wall,0x8b7b6a,0,2.96,.06,w+.12,.17,.24)
	}
	box(g,0x6e6a63,0,height+.06,0,7.18,.08,7.18)
	// Rooftop access penthouse, blue tarp & moss overgrowth like Polygon Apocalypse Pack!
	box(g,0xa69b8a,1.4,height+.52,-1.3,1.65,.96,1.45)
	if(rand()<.55)box(g,0x3f7096,-1.6,height+.12,1.35,1.85,.06,1.55).rotation.y=.24
	roofMoss(g,w,height,5)
	if(height>6.2)waterTower(g,2.0,height+.1,-1.85)
	if(height>5.5&&!sign)fireEscape(g,height)
	else roofDucts(g,height)
	shadow(g,0,0,12.4,12.4,.78,.14)
	bake(g)
	salvaged(g,'ac_unit',-1.85,height+.1,-1.7,1.25,.4)
	return g
}

// Retro Red & Chrome Polygon-Apocalypse Diner (matching Image 1 center-right!).
export function diner(p){
	const g=group(p)
	const w=8.2,d=6.2,h=3.65
	box(g,0xb84636,0,h*.5,0,w,h,d)
	box(g,0xe6d9be,0,1.62,0,w+.14,1.32,d+.14)
	box(g,0xc64e3c,0,2.95,0,w+.24,.82,d+.24)
	box(g,0xe0a83b,0,3.44,0,w+.32,.22,d+.32)
	box(g,0x8a837b,0,h+.08,0,w-.3,.16,d-.3)
	// Wrap-around diner windows & stainless trim.
	for(let i=-3;i<=3;i++){
		if(i===0)continue
		box(g,0x334b58,i*1.02,1.66,d*.5+.08,.82,1.02,.06)
		box(g,chrome,i*1.02,1.12,d*.5+.1,.88,.08,.1)
	}
	// Chrome entrance vestibule.
	box(g,chrome,0,1.36,d*.5+.22,1.35,2.45,.42)
	box(g,0x2b3e48,0,1.38,d*.5+.44,.95,2.1,.05)
	// Rooftop DINER sign & AC units.
	box(g,iron,0,h+.72,1.8,3.9,1.08,.28)
	label(g,'DINER',0,h+.74,1.96,3.7,.92,'#a63326','#ffe699')
	roofMoss(g,6,h,4)
	shadow(g,0,0,12.6,10.4,.78,.14)
	bake(g)
	salvaged(g,'ac_unit',-2.2,h+.14,-1.2,1.3)
	salvaged(g,'ac_unit',2.1,h+.14,-1.1,1.1,PI*.5)
	salvaged(g,'soda_vending_machine',3.35,0,d*.5+.42,.95,0)
	return g
}

// Mustard-Yellow Polygon-Apocalypse Motel + tall roadside MOTEL sign (Image 1 top-right!).
export function motel(p){
	const g=group(p)
	const w=8.8,d=5.8,h=3.4
	box(g,0xc5b79e,0,1.45,0,w,2.9,d)
	// Pitched mustard-yellow motel roof!
	box(g,0xdba638,0,3.15,0,w+.55,.62,d+.65)
	box(g,0xc9942c,0,3.56,0,w-.4,.34,d-.5)
	for(let i=-2;i<=2;i++){
		const x=i*1.62
		if(i%2===0){
			box(g,0x6e432e,x,1.12,d*.5+.05,.86,2.12,.08)
		}else{
			box(g,0x344954,x,1.45,d*.5+.05,1.08,1.05,.08)
			box(g,cream,x,.88,d*.5+.09,1.16,.1,.14)
		}
	}
	// Tall roadside MOTEL sign post.
	for(const s of [-1,1])cyl(g,iron,3.4+s*.55,3.2,3.4,.08,6.4,.08,8)
	box(g,0x9e3528,3.4,5.4,3.4,2.5,1.25,.32)
	label(g,'MOTEL',3.4,5.42,3.58,2.34,1.05,'#9e3528','#ffe082')
	roofMoss(g,6,3.6,4)
	shadow(g,0,0,13.2,10.2,.76,.14)
	bake(g)
	salvaged(g,'freezer_1',-3.2,0,d*.5+.45,.92,0)
	return g
}

// Imported low-poly Pharmacy landmark from [SOURCE] Pharmacy.zip.
export function pharmacyLandmark(p){
	const g=group(p)
	salvaged(g,'pharmacy_building',0,0,0,.74,0)
	salvaged(g,'soda_vending_machine',3.1,0,4.6,.95,0)
	salvaged(g,'rubble_2',-2.4,0,4.9,.85,.4)
	shadow(g,0,0,11.8,13.4,.8,.12)
	return g
}

// Compact service station. The dispensers sit forward of the canopy posts
// so their displays and hoses remain visible from the overhead camera.
export function gasStationLandmark(p){
	const g=group(p)
	const paint=0xd33725,trim=0xffb72e,porcelain=0xf5edcf,glass=0x224254
	const light=bright(0xffebac)
	box(g,0x81786c,0,-.11,0,8.72,.46,8.72)
	box(g,0xb9ab96,0,.12,0,8.7,.06,8.7)
	for(const x of [-3.15,-.06,3.06])box(g,cream,x,.16,2.36,.086,.025,3.34)
	// Shop and wraparound glazing, with a service door and a vented roof unit.
	box(g,porcelain,0,1.84,-2.67,7.3,3.4,2.84)
	box(g,paint,0,.43,-2.67,7.38,.49,2.93)
	box(g,glass,0,1.79,-1.21,6.93,2.05,.1)
	for(const x of [-3.44,-2.06,-.69,.69,2.06,3.44]){
		box(g,cream,x,1.78,-1.13,.095,2.2,.11)
	}
	box(g,iron,0,1.43,-1.12,1.29,2.56,.14)
	box(g,glass,0,1.47,-1.03,1.08,2.31,.05)
	box(g,chrome,.36,1.26,-.97,.06,.52,.08)
	for(const s of [-1,1]){
		box(g,glass,s*3.67,1.8,-2.64,.1,1.99,2.22)
		box(g,cream,s*3.75,1.8,-2.64,.12,2,.09)
		box(g,trim,s*3.73,3.05,-2.67,.1,.21,2.87)
		box(g,paint,s*2.1,3.01,-1.06,2.79,.22,.28)
	}
	// Loading shutter and high windows face the back street.
	box(g,iron,-1.58,1.57,-4.12,3.09,2.85,.12)
	for(let j=0;j<11;j++)box(g,0x90979a,-1.58,.33+j*.23,-4.2,2.81,.202,.08)
	for(const x of [.77,2.35]){
		box(g,glass,x,2.22,-4.12,1.32,.94,.09)
		box(g,chrome,x,1.73,-4.18,1.44,.09,.16)
	}
	box(g,paint,0,3.45,-2.65,7.68,.35,3.16)
	box(g,0x8b8a82,0,3.65,-2.65,7.46,.12,2.94)
	box(g,0xbfc1b6,-1.98,4.03,-2.72,1.68,.7,1.3)
	cyl(g,iron,-1.98,4.41,-2.72,.49,.09,.49,12)
	for(let i=-2;i<=2;i++)box(g,chrome,-1.98,4.47,-2.72+i*.16,.82-.06*Math.abs(i),.04,.045)
	for(const x of [1.8,2.36]){
		cyl(g,chrome,x,3.99,-3,.14,.63,.14,8)
		cyl(g,iron,x,4.34,-3,.24,.12,.17,8)
	}
	// Raised red fascia with a gold pinstripe, under-canopy lights and a
	// winged fuel badge on the roof, visible from either side of the road.
	box(g,iron,0,4.31,1.05,8.18,.19,3.66)
	box(g,paint,0,4.74,1.05,8.43,.77,3.88)
	box(g,trim,0,4.52,1.05,8.48,.14,3.93)
	box(g,porcelain,0,5.16,1.05,8.56,.14,4.02)
	box(g,0xeee4ca,0,5.24,1.05,8.17,.055,3.7)
	for(const s of [-1,1]){
		for(let i=0;i<3;i++)box(g,paint,s*(1.91-i*.18),5.28,.71+i*.34,2.41-i*.36,.036,.19)
	}
	cyl(g,paint,0,5.31,1.05,1.18,.08,1.18,12)
	cyl(g,trim,0,5.37,1.05,.94,.055,.94,12)
	// The same simple lightning emblem on canopy and roadside sign.
	const zigzag=new T.Shape()
	zigzag.moveTo(.05,.78)
	for(const [x,y] of [[.48,.78],[.08,.15],[.46,.15],[-.4,-.79],[-.09,-.11],[-.49,-.11]])zigzag.lineTo(x,y)
	zigzag.closePath()
	const emblem=new T.ExtrudeGeometry(zigzag,{depth:.026,bevelEnabled:false})
	function bolt(root,x,y,z,scale){
		const b=mesh(root,emblem,paint,x,y,z)
		b.scale.setScalar(scale)
		return b
	}
	bolt(g,0,5.428,1.05,1).rotation.x=-PI/2
	for(const s of [-1,1]){
		const x=1.72*s
		box(g,iron,x,2.21,.56,.42,4.17,.48)
		box(g,porcelain,x,2.42,.56,.48,3.46,.53)
		box(g,paint,x,1.03,.56,.52,.61,.57)
		box(g,light,x,4.2,1.96,1.43,.055,.24)
		// Raised pump islands, guards, digital displays, hoses and nozzles.
		box(g,0x938c81,x,.26,1.83,1.77,.23,3.35)
		box(g,trim,x,.41,1.83,1.78,.09,3.36)
		box(g,iron,x,.51,2.5,1.07,.18,.88)
		box(g,paint,x,1.07,2.5,.94,1.12,.81)
		box(g,porcelain,x,1.98,2.5,1.04,.98,.85)
		box(g,paint,x,2.52,2.5,1.09,.18,.9)
		box(g,rubber,x,2.12,2.947,.82,.44,.08)
		box(g,bright(0x91d9bf),x,2.14,2.992,.62,.16,.025)
		for(let i=-1;i<=1;i++)box(g,[red,trim,moss][i+1],x+i*.23,1.73,2.96,.15,.13,.08)
		pipe(g,rubber,[[x+s*.43,2.33,2.52],[x+s*.78,2.14,2.58],[x+s*.84,.84,2.59],
			[x+s*.62,.75,2.8],[x+s*.55,1.64,2.88]],.048)
		box(g,iron,x+s*.52,1.74,2.91,.15,.39,.17).rotation.z=s*.24
		for(const v of [-1,1]){
			cyl(g,trim,x+v*.66,.84,3.32,.092,.89,.092,8)
			cyl(g,rubber,x+v*.66,1.07,3.32,.096,.13,.096,8)
		}
	}
	// Double-sided pole sign set clear of the canopy and both dispenser islands.
	const sign=group(g,3.42,0,3.67)
	cyl(sign,iron,0,2.67,0,.139,5.2,.139,10)
	cyl(sign,trim,0,.55,0,.24,.8,.24,10)
	box(sign,iron,0,4.43,0,1.43,1.11,.25)
	box(sign,paint,0,5.92,0,1.86,1.91,.36)
	for(const side of [0,PI]){
		const face=group(sign);face.rotation.y=side
		box(face,trim,0,6.26,.19,1.69,1,.04)
		bolt(face,0,6.26,.235,.56)
		label(face,'GAS',0,5.4,.2,1.72,.75,'#bf281e','#fff0b9')
		for(let j=0;j<3;j++){
			box(face,j===0?trim:cream,-.42,4.77-j*.31,.136,.36,.16,.03)
			box(face,light,.24,4.77-j*.31,.136,.67,.13,.03)
		}
	}
	label(g,'FUEL',0,4.83,3.01,2.43,.57,'#bc271d','#fff0b9')
	shadow(g,0,0,12.8,12.8,.68)
	bake(g)
	return g
}

// Player's Junkyard Salvage Workshop upgraded with real 3D tools, appliances & drums.
export function garage(p){
	const g=group(p)
	const w=7.4
	box(g,0x356873,0,1.95,0,w,3.9,w)
	for(let i=-12;i<=12;i++)box(g,0x447b82,i*.28,1.97,3.71,.06,3.86,.07)
	box(g,iron,0,2.01,3.78,5.52,4.01,.16)
	box(g,0x2a2326,0,1.86,3.88,4.94,3.73,.09)
	for(const s of [-1,1]){
		box(g,brass,2.61*s,1.79,3.93,.3,3.6,.2)
		box(g,bright(0xffc952),2.59*s,3.67,4.01,.49,.24,.26)
		glow(g,0xff8430,2.59*s,3.61,4.17,1.35)
	}
	for(let i=0;i<5;i++)box(g,0xb8562d,0,3.62-i*.22,4.0,4.92,.18,.17)
	box(g,iron,0,.75,3.98,3.73,.98,.25)
	box(g,wood,0,1.27,4.07,4.07,.13,.48)
	box(g,iron,0,3.98,0,7.98,.4,7.88)
	box(g,iron,0,4.42,3.95,6.8,1.32,.21)
	label(g,'SALVAGE',0,4.43,4.08,6.57,1.12,'#b23d22','#ffe6a4')
	waterTower(g,-2.08,4.3,-1.96)
	roofDucts(g,4.26)
	shadow(g,0,0,13.4,13.4,.84,.16)
	bake(g)
	salvaged(g,'generator_1',2.85,0,4.42,.78,-.2)
	salvaged(g,'toolbox_1',.95,1.34,4.08,1.35,.2)
	salvaged(g,'propane_tank',-3.15,0,4.38,.92)
	salvaged(g,'ac_unit',2.1,4.18,1.4,1.25)
	return g
}

function waterTower(p,x,y,z){
	const g=group(p,x,y,z)
	for(let i=0;i<4;i++){
		const f=group(g);f.rotation.y=PI*.5*i
		rod(f,iron,[.7,0,.7],[.7,1.84,.7],.07)
		rod(f,iron,[.7,.2,.7],[-.7,1.6,.7],.05)
		box(f,iron,0,1.67,.71,1.68,.16,.12)
	}
	cyl(g,0xa45c36,0,2.74,0,1.09,2.08,1.09,12)
	for(const h of [1.74,2.22,3.19,3.68])hoop(g,iron,0,h,0,1.11,.048,true,12)
	cyl(g,0x8d4028,0,4.06,0,1.22,.64,.08,12)
}

function fireEscape(p,h){
	const g=group(p,0,0,3.8)
	const levels=Math.floor((h-2.42)/2.05)
	for(let j=0;j<levels;j++){
		const y=3.32+j*2.05
		const f=group(g,0,y,0)
		box(f,0x38323a,0,0,.56,5.2,.13,1.06)
		for(let k=-5;k<=5;k++)box(f,iron,k*.5,.4,1.06,.05,.81,.056)
		box(f,0x38323a,0,.81,1.06,5.2,.05,.07)
	}
}

function roofDucts(g,h){
	const roof=group(g,0,h+.12,0)
	box(roof,0xb4a794,-.96,.28,-2.52,3.9,.5,.68)
	box(roof,0xb4a794,-2.58,.28,-1.28,.66,.5,2.66)
	for(const x of [-.3,.3]){
		cyl(roof,0x524c52,x,.73,2.69,.19,1.45,.19,8)
		cyl(roof,0x958b84,x,1.53,2.69,.31,.22,.07,8)
	}
}
