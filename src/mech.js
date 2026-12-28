import * as T from 'three'
import {PI,TAU,group,box,cyl,disc,rod,hoop,pipe,ball,bake,bright,glow,shadow} from './model.js'
import {undercarriage,black,iron,steel,silver,ochre,rust,ivory,red,paints,tintedPaint,sides,plate,chevrons,hub} from './rig.js'
import {cab,cabDriver,fender,washer} from './cab.js'
import {reactor,plasma,plasmaHot} from './power.js'
import {salvaged} from './salvage.js'

const olive=0x65704a,brass=0xd7a557

// Every assembled & equipped module bolts visible hardware in its own dedicated spot on the chassis.
function moduleParts(body,chassis,mods){
	const list=mods.modules||[],has=k=>list.includes(k)
	// REAR CENTRE: engine block + twin thruster pods (boost flames spawn from these nozzles)
	if(has('boost')){
		if(chassis===0)salvaged(body,'engine',0,1.12,-1.02,.88,PI)
		else salvaged(body,'engine',0,1.35,-1.08,.78,PI)
		for(const s of sides){
			const x=s*.5,y=1.02
			const noz=cyl(body,iron,x,y,-1.0,.15,.5,.17,10);noz.rotation.x=-PI/2
			const flare=cyl(body,black,x,y,-1.27,.17,.22,.23,10);flare.rotation.x=-PI/2
			disc(body,0xff8a2a,x,y,-1.385,.115,.025,10)
			hoop(body,steel,x,y,-1.06,.185,.03,false,12)
		}
	}
	// REAR CORNERS: afterburner reservoirs + enlarged ringed nozzles
	if(has('burner')){
		for(const s of sides){
			const x=s*.5,y=1.02
			const shell=cyl(body,steel,x,y,-1.22,.215,.54,.235,10);shell.rotation.x=-PI/2
			for(const z of [-.98,-1.26,-1.46])hoop(body,brass,x,y,z,.235,.028,false,12)
			cyl(body,0xb8642e,s*.84,1.72,-.62,.095,.4,.095,8)
			cyl(body,brass,s*.84,1.93,-.62,.065,.08,.065,8)
			pipe(body,black,[[s*.84,1.55,-.62],[s*.62,1.18,-.78],[s*.5,1.02,-.98]],.035)
		}
	}
	// ROOF REAR-RIGHT: radio box + whip antenna + indicator light
	if(has('radio')){
		box(body,0x3a363c,.46,2.46,-.5,.25,.18,.2,.04)
		box(body,bright(0x7dffd6),.565,2.47,-.395,.05,.05,.03)
		rod(body,0x9a9991,[.55,2.5,-.58],[.68,3.28,-.7],.028)
		ball(body,bright(0xff6a4a),.68,3.3,-.7,.06,.06,.06,6)
	}
	// ROOF FRONT-RIGHT: optic scope
	if(has('sight')){
		box(body,0x3b3d43,.38,2.44,.5,.22,.13,.32,.035)
		const sc=cyl(body,steel,.38,2.53,.56,.06,.4,.075,10);sc.rotation.x=PI/2
		disc(body,bright(0x8be6ff),.38,2.53,.77,.065,.022,10)
	}
	// ROOF FRONT-LEFT: autoloader coil drum
	if(has('feeder')){
		const drum=cyl(body,0x4c6d7f,-.4,2.55,.45,.16,.56,.16,12);drum.rotation.x=PI/2
		for(const z of [.25,.45,.65])hoop(body,brass,-.4,2.55,z,.17,.024,false,12)
		box(body,iron,-.4,2.37,.45,.36,.08,.6,.03)
	}
	// ROOF REAR-LEFT: green fuel economizer canister + hose
	if(has('economizer')){
		cyl(body,0x4f8f5a,-.42,2.5,-.5,.14,.32,.14,10)
		cyl(body,0xd4c18a,-.42,2.7,-.5,.055,.08,.055,8)
		hoop(body,black,-.42,2.5,-.5,.148,.024,true,10)
		pipe(body,0x2e2a2a,[[-.42,2.34,-.5],[-.5,2.3,-.2],[-.38,2.02,.02]],.032)
	}
	// ROOF CENTRE: hydraulic hammer pressure tank across the roof
	if(has('hammer')){
		const tank=cyl(body,0x8f3a2c,0,2.5,-.14,.13,.76,.13,12);tank.rotation.z=PI/2
		for(const x of [-.27,.27]){const ring=hoop(body,black,x,2.5,-.14,.14,.028,false,12);ring.rotation.y=PI/2}
		pipe(body,black,[[0,2.4,-.14],[.12,2.32,-.36],[.3,2.2,-.3]],.045)
	}
	// OVERHEAD: raised roll-cage bars
	if(has('cage')){
		for(const s of sides){
			rod(body,iron,[s*.62,2.3,.72],[s*.62,2.95,.45],.046)
			rod(body,iron,[s*.62,2.3,-.62],[s*.62,2.95,-.36],.046)
			rod(body,iron,[s*.62,2.95,.45],[s*.62,2.95,-.36],.046)
		}
		rod(body,iron,[-.62,2.95,.45],[.62,2.95,.45],.046)
		rod(body,iron,[-.62,2.95,-.36],[.62,2.95,-.36],.046)
	}
	// UPPER SIDE PODS: overdrive servo actuators
	if(has('servos')){
		for(const s of sides){
			const x=s*.88,z=-.28
			cyl(body,silver,x,1.84,z,.09,.46,.09,8)
			cyl(body,brass,x,2.1,z,.11,.08,.11,8)
			cyl(body,black,x,1.58,z,.105,.09,.105,8)
			box(body,steel,x,1.36,z+.3,.14,.42,.1,.03)
		}
	}
	// RIGHT SIDE: strapped white fridge rack (cargo & magnet rig)
	if(has('rig')){
		salvaged(body,'fridge_1',.94,.49,.08,1.26,.24)
		for(const h of [1.02,1.72]){
			box(body,black,.96,h,-.04,.94,.065,.94)
			box(body,ochre,1.44,h,.18,.05,.11,.12)
		}
	}
	// FRONT CENTRE: drying machine repurposed as the auxiliary fuel drum!
	if(has('tank')){
		washer(body,-.16,.76,1.08,.96)
		cyl(body,brass,-.58,1.22,1.3,.07,.1,.07,8)
		pipe(body,black,[[-.58,1.26,1.3],[-.7,1.18,1.02],[-.66,1.18,.78]],.03)
	}
	// CAB ROOF FRONT: twin headlight housings + glowing lenses (lights up the trail at night)
	if(has('headlights')){
		for(const s of sides){
			box(body,iron,s*.52,2.34,.5,.26,.2,.2,.04)
			box(body,black,s*.52,2.34,.6,.2,.14,.06)
			disc(body,bright(0xfff0c0),s*.52,2.34,.64,.085,.03,10)
			box(body,steel,s*.52,2.45,.46,.3,.05,.24,.03)
			rod(body,iron,[s*.52,2.44,.46],[s*.52,2.3,.2],.03,.03,6)
		}
	}
	// ROOF SHOULDERS: Flux shield emitter pods (violet rings & cores)
	if(has('shield')){
		for(const s of sides){
			const pod=group(body,s*.72,2.35,-.16)
			cyl(pod,0x2f2a3a,0,.1,0,.17,.3,.15,10)
			hoop(pod,bright(0xd98cff),0,.25,0,.18,.034,true,12)
			disc(pod,bright(0xf0c0ff),0,.29,0,.1,.035,8)
			glow(pod,0xd35cff,0,.29,0,1.1,.72)
			pipe(body,black,[[s*.72,2.2,-.16],[s*.64,1.9,-.05],[s*.72,1.5,.16]],.035)
		}
	}
	// LEFT FLANK: Xeno scanner dish mast (crystal module)
	if(has('scanner')){
		rod(body,iron,[-.62,1.95,-.62],[-.74,2.72,-.68],.032)
		const dish=group(body,-.74,2.8,-.68);dish.rotation.x=-.5;dish.rotation.z=.28
		disc(dish,0x8d98a6,0,0,0,.2,.06,10)
		disc(dish,bright(0x7df1ff),0,.02,.075,.1,.04,8)
		box(body,0x30333c,-.6,2.02,-.6,.2,.16,.2,.035)
		glow(body,0x7df1ff,-.74,2.82,-.68,.8,.55)
	}
	// RIGHT FLANK: Command uplink twin antenna mast + transponder (follow module)
	if(has('follow')){
		box(body,0x33303c,.62,2.05,-.6,.24,.18,.24,.04)
		rod(body,iron,[.64,2.14,-.62],[.74,3.12,-.68],.034)
		rod(body,steel,[.6,2.14,-.56],[.5,2.84,-.48],.022)
		disc(body,bright(0xffd76a),.74,3.18,-.68,.065,.05,8)
		glow(body,0xffc44d,.74,3.18,-.68,.95,.62)
	}
	// LEFT REAR: Return beacon teleport coil rings (recall module)
	if(has('recall')){
		const pod=group(body,-.74,1.72,-.42)
		cyl(pod,0x26313f,0,0,0,.16,.34,.13,10)
		hoop(pod,bright(0x7fe6ff),0,.16,0,.17,.032,true,14)
		hoop(pod,bright(0xb3f4ff),0,-.05,0,.19,.024,true,14)
		disc(pod,bright(0xd6fbff),0,.19,0,.09,.035,8)
		glow(pod,0x62d9ff,0,.2,0,1.15,.7)
	}
	// REAR ROOF: Long-range radar scanner dish (radar module)
	if(has('radar')){
		const base=group(body,0,2.36,-.74)
		cyl(base,0x2c2a34,0,.1,0,.12,.2,.1,10)
		const dish=group(base,0,.24,0);dish.rotation.x=-.62
		disc(dish,0x9aa6b4,0,0,0,.29,.06,14)
		disc(dish,bright(0x8fe8ff),0,.03,.08,.17,.04,10)
		rod(base,iron,[0,.16,0],[0,.22,-.06],.028)
		glow(base,0x7fe0ff,0,.26,-.04,.9,.55)
	}
	// ROOF SHOULDERS: Missile salvo launcher pods — twin 4-tube racks angled up (missiles module)
	if(has('missiles')){
		for(const s of sides){
			const pod=group(body,s*.66,2.42,-.44)
			pod.rotation.x=-.42
			box(pod,0x3c4048,0,0,0,.36,.3,.64,.05)
			box(pod,0xb5462e,0,.17,.02,.32,.06,.58,.03)
			for(const tx of [-.09,.09])for(const tz of [-.16,.13]){
				const tube=cyl(pod,0x1b1e24,tx,.12,tz,.062,.5,.062,8);tube.rotation.x=PI/2
				disc(pod,bright(0xffb347),tx,.12,tz+.256,.045,.02,8)
			}
			box(pod,iron,0,-.13,.12,.22,.14,.38,.03)
			rod(pod,black,[0,-.14,-.2],[0,-.42,-.34],.04)
			glow(pod,0xffb347,0,.13,.34,1.0,.5)
		}
	}
}

function muffler(g,x,y,z,s,length,thick){
	const d=thick
	cyl(g,iron,x,y+length*.44,z,d,length*.88,d,10)
	cyl(g,0x8e6f52,x,y+length*.35,z,d*1.36,length*.55,d*1.36,10)
	for(const t of [.13,.6])cyl(g,steel,x,y+length*t,z,d*1.42,.05,d*1.42,10)
	const a=[x,y+length*.84,z],b=[x+s*.17,y+length,-.16+z]
	rod(g,iron,a,b,d,d,10)
	rod(g,black,b,[b[0]+s*.02,b[1]+.03,b[2]-.02],d*.82,d*.82,10)
	return new T.Vector3(...b)
}

function makeGun(p,id,level,paint,sideSign,yOff,zOff,energy){
	const gun=group(p,0,yOff,zOff)
	const color=energy?[0xd97eff,0xf48cff,0xb382ff,0xcf7dff][id]:[0xffd67a,0xffaf38,0xffc268,0xff8a35][id]
	const light=energy?bright(color):black
	const size=.88+.125*level
	gun.scale.set(size,size,.95+.07*level)
	disc(gun,iron,0,0,.21,.36,.92,10)
	disc(gun,energy?0x3a2f46:(id===2?0x4c6f7d:olive),0,0,.36,.37,.7,10)
	for(const z of [0,.68])disc(gun,black,0,0,z,.38,.11,10)
	box(gun,paint,0,.33,.23,.46,.16,.88,.04)
	for(const s of sides)rod(gun,steel,[s*.21,.23,.11],[s*.21,.23,.87],.046)
	const length=[1.9,1.72,2.14,1.78][id]+.085*level
	let rotor=null
	if(id===0){
		if(energy)disc(gun,plasma,0,0,(length+.58)*.5,.11,length-.7,8)
		rotor=group(gun)
		for(let i=0;i<6;i++){
			const a=i*PI/3,X=Math.cos(a)*.168,Y=Math.sin(a)*.168
			disc(rotor,energy?0x50455e:steel,X,Y,(length+.65)*.5,.068,length-.65,8)
			disc(rotor,energy?plasmaHot:black,X,Y,length,.058,.032,8)
		}
		bake(rotor)
		for(const z of [.89,length-.16])disc(gun,energy?0x34283e:iron,0,0,z,.275,.13,10)
		disc(gun,light,0,0,length+.02,.075,.04,8)
	}else if(id===1){
		for(const s of sides){
			disc(gun,energy?0x3e334a:steel,s*.195,0,1.07,.19,1.12,10)
			disc(gun,black,s*.195,0,length-.12,.22,.27,10)
			disc(gun,iron,s*.195,0,length,.165,.088,10)
			disc(gun,light,s*.195,0,length+.048,.125,.036,10)
			if(energy)box(gun,plasmaHot,s*.195,.18,1.12,.07,.06,.86)
		}
		box(gun,rust,0,-.19,1.08,.62,.16,.48)
	}else if(id===3){
		// Flamethrower / Plasma flamer: twin burner fuel drums, armored shroud and wide glowing nozzle.
		const tankCol=energy?0x4b3560:0xb23d24
		for(const s of sides){
			disc(gun,tankCol,s*.215,-.02,1.0,.165,1.18,10)
			for(const z of [.56,1.02,1.42])disc(gun,energy?plasma:iron,s*.215,-.02,z,.185,.085,10)
		}
		disc(gun,energy?0x2d2338:iron,0,0,1.0,.3,.98,10)
		box(gun,energy?plasmaHot:0xf0a830,0,.23,1.22,.34,.08,.46,.02)
		disc(gun,black,0,0,length-.2,.24,.48,10)
		disc(gun,energy?plasma:steel,0,0,length+.02,.26,.12,10)
		disc(gun,light,0,0,length+.09,.16,.045,8)
		glow(gun,energy?0xe29aff:0xff9a33,0,0,length+.14,energy?1.45:1.15,energy?.85:.62)
		// Side pilot-fuel feed pipes from the drums to the burner nozzle.
		for(const s of sides)pipe(gun,energy?plasma:brass,[[s*.215,.06,1.42],[s*.2,.16,1.58],[s*.08,.05,length-.08]],.032)
	}else if(!energy){
		disc(gun,steel,0,0,(.68+length)/2,.155,length-.68,10)
		for(const z of [.88,1.22,length-.14])disc(gun,iron,0,0,z,.21,.24,10)
		disc(gun,black,0,0,length+.01,.11,.04,8)
		box(gun,rust,0,.17,1.42,.11,.11,1.18)
	}else{
		disc(gun,0x292133,0,0,(.68+length)/2,.24,length-.68,10)
		for(let i=0;i<6;i++){
			disc(gun,plasmaHot,0,0,.84+.15*i,.275,.062,10)
			disc(gun,0x3c3448,0,0,.91+.15*i,.298,.072,10)
		}
		for(const s of sides)box(gun,ivory,s*.27,0,1.42,.11,.22,1.45)
		disc(gun,plasmaHot,0,0,length+.02,.16,.05,8)
	}
	if(energy){
		for(let i=0;i<3;i++)disc(gun,plasma,0,0,.13+i*.175,.385,.068,10)
		for(const s of sides)box(gun,plasma,s*.29,.15,1.14,.078,.074,.96)
		disc(gun,plasmaHot,0,0,.77,.285,.07,10)
	}
	if(level>0){
		box(gun,paint,0,-.31,.46,.62,.21,.64)
		chevrons(gun,0,-.33,.8,.49,.11)
	}
	if(level>=2)for(const s of sides)box(gun,iron,s*.34,.22,.93,.11,.22,.8)
	if(level===3)for(let i=0;i<4;i++)box(gun,brass,sideSign*.37,.26,.05+i*.135,.13,.31,.09)
	bake(gun)
	const tip=group(gun,0,0,length+.12)
	if(energy)glow(tip,color,0,0,0,.95,.68)
	return {gun,tip,color,rotor,isGun:true}
}

// Heavy junkyard hydraulic wrecking fist mounted when an arm has no gun (-1)!
// Built in two telescoping assemblies: outer cylinder `sleeve` + inner chrome piston `ram` that shoots straight out on punch.
function makeFist(p,sideSign,yOff,zOff,paint,chassis,energy){
	const fist=group(p,0,yOff,zOff)
	const sleeve=group(fist)
	disc(sleeve,iron,0,0,.23,.31,.94,10)
	disc(sleeve,chassis===0?olive:paint,0,0,.24,.34,.64,10)
	for(const z of [-.08,.58])disc(sleeve,black,0,0,z,.36,.08,10)
	disc(sleeve,steel,0,0,.68,.25,.07,10)
	for(const s of sides)rod(sleeve,iron,[s*.2,.14,-.22],[s*.2,.14,.68],.072)
	bake(sleeve)

	const ram=group(fist)
	// Central + twin polished chrome hydraulic piston shafts that telescope straight out of the sleeve!
	rod(ram,silver,[0,0,-.21],[0,0,.86],.135)
	for(const s of sides)rod(ram,silver,[s*.2,.14,-.21],[s*.19,.11,.88],.048)
	// Heavy armored knuckle block + hazard chevron bumper + 4 iron Wrecking Knuckles!
	plate(ram,rust,0,0,.86,.66,.46,.46,.08)
	chevrons(ram,0,.24,.88,.54,.1)
	plate(ram,ochre,0,-.02,1.12,.72,.48,.28,.07)
	for(let k=-1.5;k<=1.5;k+=1){
		box(ram,energy?plasmaHot:iron,k*.165,-.02,1.28,.13,.38,.18,.03)
		disc(ram,energy?plasma:steel,k*.165,.06,1.37,.055,.06,6)
	}
	// Articulated thumb clamp on the inner side of the fist
	box(ram,iron,-sideSign*.38,-.12,.98,.16,.22,.38,.03).rotation.y=sideSign*.22
	box(ram,steel,-sideSign*.32,-.12,1.21,.14,.18,.22).rotation.y=-sideSign*.38
	bake(ram)
	const tip=group(ram,0,0,1.38)
	return {gun:fist,ram,tip,color:energy?0xd97eff:0xffb84d,rotor:null,isGun:false}
}

function punchEnvelope(punch){
	if(punch<=0)return 0
	const u=1-punch
	if(u<.18){
		const k=u/.18
		return 1-(1-k)*(1-k)
	}
	if(u<.34)return 1
	const r=(u-.34)/.66
	return .5*(1+Math.cos(r*PI))
}

function buildArm(body,sideSign,x,Y,chassis,paint,armor,gunLevel,armWeaponId,mods){
	// Static shoulder hub & donor car fender stay bolted to the torso
	const X=sideSign*x
	hub(body,iron,sideSign*(x-.26),Y,-.21,.26,1.12)
	hub(body,black,X,Y,-.21,.37,.51)
	hub(body,steel,X+sideSign*.27,Y,-.21,.25,.066,10)
	hub(body,rust,X+sideSign*.33,Y,-.21,.12,.068,6)
	fender(body,X,Y,sideSign,chassis,armor)
	const cover=X+sideSign*(armor?.43:.34)
	hub(body,black,cover,Y+.03,.035,.165,.065,10)
	hub(body,steel,cover+sideSign*.04,Y+.03,.035,.11,.057,6)
	if(armor>=3){
		for(let i=0;i<3;i++)rod(body,steel,[X+sideSign*.3,Y+.29,.32-i*.3],[X+sideSign*.42,Y+.58,.14-i*.3],.11,.01)
	}

	// 2-link shoulder + counter-rotating elbow rig so walking swings naturally while punches shoot straight out horizontally!
	const pivot=group(body,X,Y,-.18)
	const strut=group(pivot)
	const drop=-(Y-.57)
	rod(strut,iron,[0,0,-.06],[0,drop,.34],.185)
	hub(strut,black,0,drop,.34,.22,.36,8)
	rod(strut,silver,[sideSign*.16,-.02,.46],[sideSign*.16,drop+.07,.68],.058)
	rod(strut,rust,[sideSign*.16,-.02,.46],[sideSign*.16,drop+.52,.6],.092)
	pipe(strut,mods.weapon&&armWeaponId>=0?plasma:black,[
		[0,.11,-.22],[sideSign*.34,-.02,-.44],[sideSign*.46,drop+.24,.05],[sideSign*.26,drop+.05,.65]
	],.05)
	bake(strut)

	const elbow=group(pivot,0,drop,.34)
	const mount=armWeaponId>=0
		?{ram:null,...makeGun(elbow,armWeaponId,gunLevel,paint,sideSign,0,-.02,mods.weapon)}
		:makeFist(elbow,sideSign,0,0,paint,chassis,mods.weapon||mods.core)

	return {pivot,elbow,sideSign,baseZ:-.18,baseY:Y,...mount}
}

export function mech(parent,arms=[-1,-1],levels={},legs=0,chassis=0,mods={}){
	const [leftId,rightId]=Array.isArray(arms)?arms:[-1,arms]
	const {gun=0,drive=0,armor=0,magnet=0}=levels
	const strength=gun+drive+armor+magnet
	const root=group(parent),body=group(root)
	// mods.tint = co-op player colour: tints the chassis paint so co-op partners drive distinct-coloured mechs.
	const paint=mods.tint!=null?tintedPaint(paints[chassis],mods.tint):paints[chassis]
	const x=[1.54,1.72,1.65][chassis]
	const base=undercarriage(root,legs,chassis,strength,drive,mods.drive,paint)
	shadow(root,0,0,legs===3||legs===4?4.9:4.45,legs===3||legs===4?4.2:3.55,.76)
	body.position.y=base.stance
	body.scale.set(.92+.02*strength,1,.93+.015*strength)
	cyl(body,black,0,.13,0,.65,.31,.78,12)
	cyl(body,steel,0,.28,0,.8,.09,.78,12)
	cab(body,chassis,paint,mods)
	moduleParts(body,chassis,mods)
	const stacks=sides.map(s=>muffler(body,s*(chassis===1?.86:.66),1.48,-.96,s,s>0?1.26:1.08,.096))
	reactor(body,x,chassis,mods)

	const Y=chassis===2?1.4:1.56
	for(const s of sides){
		const X=s*x
		if(magnet){
			const zp=-.82
			box(body,iron,X,.93,-.5,.18,.17,.58)
			rod(body,black,[X,1.5,-.34],[X,1.06,zp],.075)
			cyl(body,red,X,.84,zp,.16,.61,.16,9)
			for(const h of [.63,1.05])cyl(body,black,X,h,zp,.18,.076,.18,9)
			if(magnet>1)hoop(body,brass,X,.84,zp,.225,.05,true,12)
		}
	}
	bake(body)

	// SEATED PILOT: kept out of the baked body so the view can hide it while the player is outside on foot.
	const driver=group(body)
	cabDriver(driver)

	// ROOF SENTRY TURRET: separate rotating pivot (kept out of the baked body so it can track aliens 360°).
	let turret=null
	if((mods.modules||[]).includes('turret')){
		turret=group(body,0,2.44,-.44)
		cyl(turret,0x2c2a34,0,.02,0,.2,.16,.22,12)
		hoop(turret,brass,0,.1,0,.21,.035,true,14)
		const head=group(turret,0,.2,0)
		box(head,0x3a3f4a,0,.08,0,.28,.2,.3,.05)
		box(head,steel,0,.1,.34,.13,.13,.58,.035)
		box(head,black,0,.1,.66,.09,.09,.22,.03)
		box(head,bright(0xffd76a),0,.2,.05,.1,.05,.18,.02)
		cyl(head,black,.17,.08,0,.07,.08,.07,8)
		glow(head,0xffd98a,0,.1,.82,.72,.55)
	}

	const leftArm=buildArm(body,-1,x,Y,chassis,paint,armor,gun,leftId,mods)
	const rightArm=buildArm(body,1,x,Y,chassis,paint,armor,gun,rightId,mods)
	const armList=[leftArm,rightArm]

	function poseArms(walkDist,gait,legsKind,punchL=0,punchR=0,kickL=0,kickR=0,t=0){
		// Sync arm swing to the leg cadence: heavy, slow, wide swing on bipedal legs!
		const cycle=legsKind===0?(walkDist*PI/(2*1.06)):(walkDist*2.65)
		const amp=legsKind===0?.34:.19
		const idle=.035*Math.sin(t*1.85)
		const thrustL=punchEnvelope(punchL),thrustR=punchEnvelope(punchR)
		for(let i=0;i<2;i++){
			const arm=armList[i],s=arm.sideSign
			const thrust=i===0?thrustL:thrustR
			const otherThrust=i===0?thrustR:thrustL
			const kick=i===0?kickL:kickR
			const rawSwing=Math.sin(cycle+(i===0?0:PI))*amp*gait+(i===0?idle:-idle)
			// Cancel pendulum walk swing on the punching arm and pull the non-punching guard arm back!
			const swing=rawSwing*(1-thrust)*(1-.55*otherThrust)+.28*otherThrust*(1-thrust)
			// Lift upper arm forward (-0.96 rad) while counter-rotating elbow (+0.96 rad) so forearm shoots dead-level straight out!
			const shoulderLift=-.96*thrust
			arm.pivot.rotation.x=swing+shoulderLift+.14*kick
			arm.elbow.rotation.x=-shoulderLift
			arm.pivot.rotation.z=s*.045*gait*Math.abs(Math.cos(cycle))*(1-thrust)
			arm.pivot.rotation.y=-s*.07*thrust
			arm.pivot.position.z=arm.baseZ+.48*thrust-.22*kick
			if(arm.ram)arm.ram.position.z=.88*thrust
		}
		// Drive the punching shoulder forward (+Z) and opposite shoulder back for a unmistakable straight cross/jab!
		return .22*(thrustL-thrustR)
	}

	const primary=rightArm.isGun?rightArm:leftArm
	const thrusterZ=(mods.modules||[]).includes('burner')?-1.47:-1.37
	const thrusters=[new T.Vector3(-.5,1.02,thrusterZ),new T.Vector3(.5,1.02,thrusterZ)]
	return {
		root,body,base,stacks,thrusters,turret,driver,
		leftArm,rightArm,arms:armList,poseArms,
		gun:primary.gun,tip:primary.tip,color:primary.color,rotor:primary.rotor,saw:null
	}
}
