import * as T from 'three'
import {PI,TAU,group,box,cyl,disc,rod,hoop,pipe,ball,bake,bright,glow,shadow} from './model.js'
import {undercarriage,black,iron,steel,silver,ochre,rust,ivory,red,paints,tintedPaint,sides,plate,chevrons,hub} from './rig.js'
import {cab,cabDriver,fender} from './cab.js'
import {plasma,plasmaHot} from './power.js'
import {salvaged} from './salvage.js'

const olive=0x65704a,brass=0xd7a557

// Cab roof is y=2.37. The centre is reserved for the rotating sentry.
// Two short side rails carry the launchers, the rear crossbar carries comms.
// The rear service frame has one row each for thrust, fuel and cargo.
function moduleParts(body,chassis,mods){
	const has=k=>mods.modules?.includes(k)
	const rack=has('boost')||has('tank')||has('rig')||has('recall')
	const back=[-.94,-1.32,-1.48][chassis]
	const z=back-.32
	if(rack){
		for(const s of sides){
			box(body,iron,s*.56,1.41,back,.105,1.67,.17)
			for(const h of [.74,1.97])rod(body,steel,[s*.56,h,-.62],[s*.56,h,back],.065)
		}
		for(const h of [1.02,1.64,2.11])box(body,rust,0,h,back,1.2,.12,.15)
	}
	if(has('boost')){
		const hot=has('burner'),len=hot?.84:.61,r=hot?.25:.193
		for(const s of sides){
			const x=s*.47,y=1.02
			disc(body,hot?rust:iron,x,y,back-len/2,r,len,10)
			for(const t of hot?[.18,.46,.78]:[.28])hoop(body,mods.drive?plasma:brass,x,y,back-t*len,r+.005,.026,false,12)
			disc(body,black,x,y,back-len,r+.01,.08,10)
			disc(body,mods.drive?plasmaHot:bright(0xff8933),x,y,back-len-.05,r*.69,.034,10)
			if(mods.drive){
				pipe(body,plasma,[[s*.17,1.08,back],[s*.21,1.1,z],[x,1.23,z],[x,y+r,back-len*.8]],.034)
				glow(body,0xd25aff,x,y,back-len,.96,.72)
			}
		}
	}
	if(has('tank')){
		const drum=group(body,0,1.61,z)
		hub(drum,0xa14128,0,0,0,.265,1.2,12)
		for(const s of sides){
			hub(drum,black,s*.43,0,0,.28,.085,12)
			hub(drum,steel,s*.61,0,0,.204,.075,12)
			rod(drum,iron,[s*.43,-.08,.2],[s*.43,-.08,.33],.052)
		}
		// Replace the stock cap with a metering valve and return line.
		hub(drum,has('economizer')?0x69ae65:brass,.69,0,0,has('economizer')?.155:.08,has('economizer')?.18:.08,8)
		if(has('economizer'))pipe(drum,brass,[[.73,.09,0],[.74,.16,-.23],[.32,.16,-.25],[.21,.06,-.27]],.036)
	}
	if(has('rig')){
		const cargo=group(body,0,2.23,z-.125)
		// Salvaged fridge used as a strapped horizontal locker.
		salvaged(cargo,'fridge_1',.55,0,0,.76,PI).rotation.z=-PI/2
		for(const s of sides){
			box(cargo,black,s*.43,0,0,.072,.57,.62)
			rod(cargo,iron,[s*.43,0,.3],[s*.43,-.12,.46],.055)
			box(cargo,ochre,s*.43,0,-.32,.13,.12,.05,.02)
		}
	}
	if(has('recall')){
		const coil=group(body,0,1.02,back-.27)
		disc(coil,black,0,0,0,.16,.55,10)
		for(const d of [-.08,-.19,-.28])hoop(coil,plasma,0,0,d,.158,.024,false,12)
		disc(coil,plasmaHot,0,0,-.3,.112,.05,10)
		glow(coil,0xa95dff,0,0,-.34,.94,.64)
	}
	if(has('cage')){
		for(const s of sides){
			rod(body,iron,[s*.72,1.11,1.08],[s*.72,2.33,.47],.076)
			rod(body,steel,[s*.72,2.33,.47],[s*.72,2.33,-.73],.064)
			rod(body,iron,[s*.72,2.33,-.73],[s*.72,1.79,-.8],.066)
		}
		rod(body,iron,[-.72,2.33,.47],[.72,2.33,.47],.065)
	}
	if(has('headlights'))for(const s of sides){
		box(body,iron,s*.47,2.42,.43,.3,.21,.28,.035)
		disc(body,black,s*.47,2.42,.585,.108,.055,10)
		disc(body,bright(0xfff0c0),s*.47,2.42,.62,.087,.025,10)
	}
	if(mods.shield)for(const s of sides){
		// Follow the slope of the windscreen pillars without masking the pilot.
		pipe(body,plasma,[[s*.65,1.09,1.14],[s*.65,1.27,1.09],[s*.65,2.19,.6]],.032)
		const emitter=group(body,s*.67,1.22,1.08)
		disc(emitter,iron,0,0,0,.133,.17,10)
		hoop(emitter,plasma,0,0,.086,.103,.024,false,12)
		disc(emitter,plasmaHot,0,0,.1,.054,.04,8)
		glow(emitter,0xd35cff,0,0,.15,.67,.62)
	}
	if(has('radio')||has('radar')){
		box(body,iron,0,2.4,-.79,1.37,.085,.28)
	}
	if(has('radio')){
		const radio=group(body,.48,2.45,-.81),link=has('follow')
		box(radio,0x3a363c,0,.105,0,.3,.21,.25,.035)
		rod(radio,steel,[0,.2,0],[.12,.81,-.09],.027)
		ball(radio,link?plasmaHot:bright(0xff6535),.12,.81,-.09,.052,.052,.052,6)
		if(link){
			for(const t of [.23,.31,.39])hoop(radio,plasma,.04,t,-.02,.09,.02,true,10)
			pipe(radio,plasma,[[-.1,0,-.13],[-.1,.19,-.13],[.035,.23,0]],.022)
			glow(radio,0xc75dff,.04,.32,0,.78,.64)
		}
	}
	if(has('radar')){
		const mast=group(body,-.47,2.44,-.87),scanner=has('scanner')
		cyl(mast,black,0,.15,0,.071,.3,.096,10)
		const dish=group(mast,0,.32,-.08)
		dish.rotation.x=-.54
		disc(dish,steel,0,0,0,.234,.083,12)
		disc(dish,scanner?plasma:bright(0x80d7e8),0,0,.05,.14,.05,10)
		if(scanner){
			hoop(dish,plasmaHot,0,0,.06,.193,.019,false,12)
			pipe(mast,plasma,[[-.07,.02,0],[-.11,.22,-.02],[0,.36,-.11]],.026)
			glow(dish,0xc65eff,0,0,.07,.93,.66)
		}
	}
	if(has('missiles'))for(const s of sides){
		box(body,iron,s*.83,2.36,-.21,.43,.12,.44)
		const pod=group(body,s*.94,2.6,-.21)
		pod.rotation.x=-.3
		box(pod,0x3c4048,0,0,0,.38,.26,.59,.04)
		box(pod,red,0,.14,0,.34,.04,.48)
		for(const x of [-.09,.09]){
			disc(pod,black,x,0,.3,.086,.12,8)
			disc(pod,bright(0xffad3e),x,0,.367,.052,.032,8)
		}
	}
	return back-(has('burner')?.9:.67)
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
	const size=.94+.035*level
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
	// Scope on the receiver, feed drum on the outboard side. Both follow recoil.
	if(level&1){
		box(gun,black,0,.45,.72,.19,.1,.37)
		disc(gun,iron,0,.53,.77,.09,.56,10)
		disc(gun,energy?plasmaHot:bright(0x7dedff),0,.53,1.06,.068,.03,10)
	}
	if(level&2){
		hub(gun,iron,sideSign*.42,-.075,.29,.228,.29,12)
		for(const x of [.38,.49,.57])hub(gun,energy?plasma:brass,sideSign*x,-.075,.29,.239,.035,12)
		hub(gun,black,sideSign*.595,-.075,.29,.139,.057,8)
	}
	if(energy)pipe(gun,plasma,[[sideSign*.22,.29,.1],[sideSign*.32,.275,.35],[sideSign*.31,.24,.67]],.028)
	bake(gun)
	const tip=group(gun,0,0,length+.12)
	if(energy)glow(tip,color,0,0,0,.95,.68)
	return {gun,tip,color,rotor,isGun:true}
}

// Heavy junkyard hydraulic wrecking fist mounted when an arm has no gun (-1)!
// Built in two telescoping assemblies: outer cylinder `sleeve` + inner chrome piston `ram` that shoots straight out on punch.
function makeFist(p,sideSign,yOff,zOff,paint,chassis,energy,hammer){
	const fist=group(p,0,yOff,zOff)
	const sleeve=group(fist)
	disc(sleeve,iron,0,0,.23,.31,.94,10)
	disc(sleeve,chassis===0?olive:paint,0,0,.24,.34,.64,10)
	for(const z of [-.08,.58])disc(sleeve,black,0,0,z,.36,.08,10)
	disc(sleeve,steel,0,0,.68,.25,.07,10)
	for(const s of sides)rod(sleeve,iron,[s*.2,.14,-.22],[s*.2,.14,.68],.072)
	if(hammer){
		disc(sleeve,red,sideSign*.33,.09,.22,.119,.74,10)
		for(const z of [-.06,.47])hoop(sleeve,brass,sideSign*.33,.09,z,.12,.024,false,10)
		pipe(sleeve,energy?plasma:black,[[sideSign*.33,.09,.58],[sideSign*.32,.26,.58],[0,.34,.48]],.038)
	}
	if(energy){
		for(const z of [0,.23,.47])hoop(sleeve,plasma,0,0,z,.343,.022,false,10)
		glow(sleeve,0xc95bff,0,.28,.23,.81,.6)
	}
	bake(sleeve)

	const ram=group(fist)
	// Central + twin polished chrome hydraulic piston shafts that telescope straight out of the sleeve!
	rod(ram,silver,[0,0,-.21],[0,0,.86],.135)
	for(const s of sides)rod(ram,silver,[s*.2,.14,-.21],[s*.19,.11,.88],.048)
	// Heavy armored knuckle block + hazard chevron bumper + 4 iron Wrecking Knuckles!
	plate(ram,rust,0,0,.86,.66,.46,.46,.08)
	chevrons(ram,0,.24,.88,.54,.1)
	plate(ram,hammer?red:ochre,0,-.02,1.12,hammer?.84:.72,hammer?.61:.48,.28,.07)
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
	pipe(strut,(armWeaponId<0?mods.core:mods.weapon)?plasma:black,[
		[0,.11,-.22],[sideSign*.34,-.02,-.44],[sideSign*.46,drop+.24,.05],[sideSign*.26,drop+.05,.65]
	],.05)
	bake(strut)

	const elbow=group(pivot,0,drop,.34)
	const mount=armWeaponId>=0
		?{ram:null,...makeGun(elbow,armWeaponId,armWeaponId===3?0:gunLevel,paint,sideSign,0,-.02,mods.weapon)}
		:makeFist(elbow,sideSign,0,0,paint,chassis,mods.weapon||mods.core,mods.modules?.includes('hammer'))

	return {pivot,elbow,sideSign,armWeaponId,baseZ:-.18,baseY:Y,...mount}
}

export function mech(parent,arms=[-1,-1],levels={},legs=0,chassis=0,mods={}){
	const [leftId,rightId]=Array.isArray(arms)?arms:[-1,arms]
	const {gun=0,drive=0,armor=0,magnet=0}=levels
	const strength=gun+drive+armor+magnet
	const root=group(parent),body=group(root)
	// mods.tint = co-op player colour: tints the chassis paint so co-op partners drive distinct-coloured mechs.
	const paint=mods.tint!=null?tintedPaint(paints[chassis],mods.tint):paints[chassis]
	const x=[1.58,1.86,1.91][chassis]
	const base=undercarriage(root,legs,chassis,strength,drive,mods.drive,paint)
	shadow(root,0,0,legs===3||legs===4?4.9:4.45,legs===3||legs===4?4.2:3.55,.76)
	body.position.y=base.stance
	body.scale.set(.92+.02*strength,1,.93+.015*strength)
	cyl(body,black,0,.13,0,.65,.31,.78,12)
	cyl(body,steel,0,.28,0,.8,.09,.78,12)
	cab(body,chassis,paint,mods)
	const thrusterZ=moduleParts(body,chassis,mods)
	const stacks=sides.map(s=>muffler(body,s*1.18,1.53,-.95,s,s>0?1.15:1.02,.086))
	const Y=chassis===2?1.4:1.56
	for(const s of sides){
		const X=s*x
		rod(body,iron,[s*.66,1.57,-.72],[s*1.18,1.57,-.95],.078)
		if(magnet){
			rod(body,iron,[X,1.48,-.39],[X,1.06,-.88],.085)
			cyl(body,red,X,.89,-.88,.156,.47,.156,9)
			hoop(body,brass,X,.79,-.88,.17,.038,true,12)
		}
	}
	bake(body)

	// SEATED PILOT: kept out of the baked body so the view can hide it while the player is outside on foot.
	const driver=group(body)
	cabDriver(driver)

	// ROOF SENTRY TURRET: separate rotating pivot (kept out of the baked body so it can track aliens 360°).
	let turret=null
	if((mods.modules||[]).includes('turret')){
		turret=group(body,0,2.43,-.06)
		cyl(turret,iron,0,.18,0,.16,.36,.19,10)
		pipe(turret,plasma,[[-.14,.035,.13],[-.17,.3,.06],[0,.4,.04]],.027)
		cyl(turret,0x2c2a34,0,.02,0,.2,.16,.22,12)
		hoop(turret,brass,0,.1,0,.21,.035,true,14)
		const head=group(turret,0,.405,0)
		box(head,0x3a3f4a,0,.08,0,.28,.2,.3,.05)
		box(head,steel,0,.1,.315,.13,.13,.39,.035)
		box(head,black,0,.1,.55,.1,.1,.15,.03)
		box(head,plasmaHot,0,.2,.05,.1,.05,.18,.02)
		cyl(head,black,.17,.08,0,.07,.08,.07,8)
		glow(head,0xcc63ff,0,.2,.1,.69,.55)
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
			const kick=(i===0?kickL:kickR)*(arm.armWeaponId===3?.12:1)
			const rawSwing=Math.sin(cycle+(i===0?0:PI))*amp*gait+(i===0?idle:-idle)
			// Cancel pendulum walk swing on the punching arm and pull the non-punching guard arm back!
			const swing=rawSwing*(1-thrust)*(1-.55*otherThrust)+.28*otherThrust*(1-thrust)
			// Lift upper arm forward (-0.96 rad) while counter-rotating elbow (+0.96 rad) so forearm shoots dead-level straight out!
			const shoulderLift=-.96*thrust
			arm.pivot.rotation.x=swing+shoulderLift+.14*kick
			// Stabilize the bore during the walk cycle. Recoil still moves the mount.
			arm.elbow.rotation.x=arm.isGun?-arm.pivot.rotation.x:-shoulderLift
			arm.pivot.rotation.z=s*.045*gait*Math.abs(Math.cos(cycle))*(1-thrust)
			arm.pivot.rotation.y=-s*.07*thrust
			arm.pivot.position.z=arm.baseZ+.48*thrust-.22*kick
			if(arm.ram)arm.ram.position.z=.88*thrust
		}
		// Animate the seated pilot's twin joysticks wiggling back-and-forth while walking!
		const sticks=driver.userData?.sticks
		if(sticks){
			for(let i=0;i<sticks.length;i++){
				const st=sticks[i],phase=i===0?0:PI
				st.rotation.x=Math.sin(cycle+phase)*.34*gait+Math.sin(t*2.1+phase)*.035
				st.rotation.z=Math.cos(cycle*.7+phase)*.13*gait
			}
		}
		// Drive the punching shoulder forward (+Z) and opposite shoulder back for a unmistakable straight cross/jab!
		return .22*(thrustL-thrustR)
	}

	const primary=rightArm.isGun?rightArm:leftArm
	const thrusters=[new T.Vector3(-.47,1.02,thrusterZ),new T.Vector3(.47,1.02,thrusterZ)]
	return {
		root,body,base,stacks,thrusters,turret,driver,
		leftArm,rightArm,arms:armList,poseArms,
		gun:primary.gun,tip:primary.tip,color:primary.color,rotor:primary.rotor,saw:null
	}
}
