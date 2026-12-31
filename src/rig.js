import * as T from 'three'
import {PI,TAU,group,box,cyl,disc,rod,hoop,pipe,mesh,bake,glow,bright} from './model.js'
import {salvaged} from './salvage.js'
import {plasma,plasmaHot} from './power.js'

export const iron=0x44474a,black=0x212428,steel=0x9a9991,silver=0xcfd3d4,rust=0x8d4628,ochre=0xd99b26,red=0xb63c22,ivory=0xe4d7b4
export const paints=[0xc4712c,0x647753,0xa85232]
export const sides=[-1,1]

// Cut corners on the front face, keeping crisp low-poly bevels at game scale.
export function plate(p,c,x,y,z,w,h,d,r=.09){
	r=Math.min(w*.45,h*.45,r)
	const W=w*.5,H=h*.5
	const outline=new T.Shape()
	outline.moveTo(-W+r,-H)
	for(const [a,b] of [[W-r,-H],[W,-H+r],[W,H-r],[W-r,H],[-W+r,H],[-W,H-r],[-W,-H+r]])outline.lineTo(a,b)
	outline.closePath()
	const g=new T.ExtrudeGeometry(outline,{depth:d,bevelEnabled:false})
	g.translate(0,0,-d*.5)
	return mesh(p,g,c,x,y,z)
}
export function hub(p,c,x,y,z,r,h,n=10){
	const m=cyl(p,c,x,y,z,r,h,r,n)
	m.rotation.z=PI/2
	return m
}
export function chevrons(p,x,y,z,w,h){
	box(p,black,x,y,z,w,h,.043)
	const n=Math.max(2,Math.floor(w/(h*1.24)))
	for(let j=0;j<n;j++)box(p,ochre,x+w*((j+.5)/n-.5),y,z+.024,w/n*.49,h*.93,.012).rotation.z=-.45
}
export function bolt(p,x,y,z,r=.047){
	disc(p,black,x,y,z,r*1.22,.037,8)
	disc(p,steel,x,y,z+.024,r,.041,6)
}

const down=new T.Vector3(0,-1,0)
const start=new T.Vector3(),middle=new T.Vector3(),end=new T.Vector3(),axis=new T.Vector3(),pole=new T.Vector3()
function align(node,a,b){
	node.position.copy(a)
	node.quaternion.setFromUnitVectors(down,axis.subVectors(b,a).normalize())
}

// 03 - REVERSE-JOINT SCOUT: Digitigrade chicken-walker legs with mismatched green/red
// car fender thigh armor, hydraulic pistons, and 3-toed mechanical claws.
function legConduit(part,s,w,len){
	pipe(part,plasma,[[s*w*.44,-.1,.1],[s*w*.48,-len*.34,.27],[0,-len*.63,.26],[0,-len*.8,.05]],.028)
}
function servo(part,s,w){
	hub(part,ochre,s*w*.83,0,0,w*.38,.11,8)
	hub(part,black,s*(w*.83+.067),0,0,w*.24,.04,8)
	rod(part,0xd7a557,[s*w*.82,0,0],[s*w*.68,-.39,.05],.04)
}
function makeReverseBipedLeg(p,s,strength,drive,infused){
	const donorColor=s>0?0x667f58:0xb94128
	const width=.33+.02*strength+.045*drive
	const length=1.06
	const upper=group(p)
	box(upper,iron,0,-length*.5,-.03,width*.72,length,.23)
	// Mismatched salvaged car panel thigh armor.
	const panel=plate(upper,donorColor,s*.04,-length*.45,.06,width*1.36,length*.68,.46,.08)
	panel.rotation.x=-.12
	box(upper,rust,s*(width*.69),-length*.34,.08,.05,.24,.28)
	hub(upper,black,0,0,0,width*.52,width*1.42)
	hub(upper,steel,s*width*.74,0,0,width*.36,.08,8)
	for(const side of sides){
		cyl(upper,silver,side*width*.28,-length*.54,.14,.044,length*.78,.044,8)
	}
	if(infused){
		pipe(upper,plasma,[[s*width*.72,-.06,-.04],[s*width*.82,-length*.45,.12],[s*width*.66,-length*.88,-.06]],.032)
		box(upper,plasmaHot,0,-length*.46,.31,width*.52,.09,.06)
	}
	if(drive)servo(upper,s,width)
	bake(upper)

	const lower=group(p)
	box(lower,iron,0,-length*.5,0,width*.64,length,.22)
	plate(lower,steel,0,-length*.52,.07,width*.98,length*.58,.34,.06).rotation.x=.06
	// Coil spring + hydraulic ram on the reverse-joint hock.
	cyl(lower,silver,0,-length*.48,-.14,.052,length*.82,.052,8)
	for(let i=0;i<6;i++)hoop(lower,rust,0,-.22-i*.075,-.14,.088,.022,true,10)
	hub(lower,black,0,0,0,width*.46,width*1.28)
	hub(lower,infused?plasma:ochre,s*width*.66,0,0,width*.28,.09,8)
	if(infused){
		box(lower,plasmaHot,0,-length*.58,.26,width*.46,.16,.05)
		pipe(lower,plasma,[[s*width*.58,-.05,0],[s*width*.64,-length*.52,.09],[s*width*.48,-length*.92,.04]],.028)
	}
	bake(lower)

	const shoe=group(p)
	hub(shoe,iron,0,.02,0,.16,width*1.32)
	plate(shoe,black,0,-.09,.04,width*1.58,.15,.72,.05)
	plate(shoe,donorColor,0,-.02,.06,width*1.32,.16,.56,.05).rotation.x=.08
	for(const j of [-1,0,1]){
		const toeColor=infused?plasmaHot:(j===0?iron:steel)
		const toe=rod(shoe,toeColor,[j*width*.48,-.08,.28],[j*width*.58,-.17,.68],.085,.028,6)
		toe.castShadow=true
	}
	rod(shoe,infused?plasma:steel,[0,-.08,-.26],[0,-.17,-.58],.09,.035,6)
	bake(shoe)

	// Longer, slower, heavy lumbering bipedal stride!
	const x=s*.56,reach=1.06,phase=s>0?0:PI
	return {upper,lower,shoe,pose(distance,gait,y){
		const a=(distance*PI/(2*reach)+phase)%TAU
		const offset=a<PI?1-2*a/PI:Math.cos(a)
		const swing=Math.max(0,-Math.sin(a))
		const lift=Math.pow(swing,1.25)*gait
		start.set(x,y-.04,0)
		end.set(s*.74,.19+.38*lift,-.05+reach*gait*offset)
		axis.subVectors(end,start)
		const len=axis.length()
		axis.normalize()
		// Pole points BACKWARD (-Z) so the hock bends in true reverse-joint chicken-walker fashion!
		pole.set(s*.14,.18,-1).addScaledVector(axis,-pole.dot(axis)).normalize()
		middle.lerpVectors(start,end,.5).addScaledVector(pole,Math.sqrt(Math.max(0,length*length-len*len*.25)))
		align(upper,start,middle)
		align(lower,middle,end)
		shoe.position.copy(end)
		shoe.rotation.set(-.24*lift,s*.07,0)
	}}
}

// 01 - QUADRUPED: 4 wide spider-mech legs with coil-over springs and salvaged
// car wheels/rims planted flat as circular footpads, with gravity rings when infused.
function makeQuadWheelLeg(p,s,row,paint,strength,drive,infused){
	const width=.29+.018*strength+.04*drive
	const length=1.06
	const upper=group(p)
	box(upper,iron,0,-length*.5,0,width*.74,length,.24)
	plate(upper,row>0?paint:rust,0,-length*.46,.07,width*1.24,length*.62,.38,.07)
	cyl(upper,silver,0,-length*.52,-.13,.048,length*.78,.048,8)
	hub(upper,black,0,0,0,width*.52,width*1.35)
	hub(upper,steel,s*width*.72,0,0,width*.35,.07,8)
	if(drive)servo(upper,s,width)
	bake(upper)
	if(infused)legConduit(upper,s,width,length)

	const lower=group(p)
	box(lower,iron,0,-length*.48,0,width*.66,length*.96,.22)
	plate(lower,steel,0,-length*.38,.07,width*1.08,length*.52,.34,.06)
	// Exposed coil-over shock absorber springs on each lower spider strut!
	for(const side of sides){
		cyl(lower,silver,side*width*.46,-length*.56,.06,.038,length*.76,.038,8)
		for(let k=0;k<6;k++)hoop(lower,black,side*width*.46,-.34-k*.078,.06,.068,.019,true,8)
	}
	hub(lower,black,0,0,0,width*.48,width*1.3)
	hub(lower,rust,s*width*.68,0,0,width*.31,.07,8)
	bake(lower)
	if(infused)legConduit(lower,s,width,length)

	const shoe=group(p)
	// Actual salvaged low-poly car wheel/rim laid flat as the quadruped's footpad!
	salvaged(shoe,'car_wheel',0,-.19,0,.92)
	cyl(shoe,iron,0,-.03,0,.15,.22,.19,10)
	hub(shoe,black,0,.04,0,.14,width*1.22)
	if(infused){
		// Glowing purple gravity-strut ring hovering right above the wheel footpad!
		hoop(shoe,plasmaHot,0,.14,0,.34,.034,true,18)
		hoop(shoe,plasma,0,-.01,0,.43,.024,true,18)
		glow(shoe,0xc94bff,0,.06,0,1.28,.72)
	}
	bake(shoe)

	const x=s*.66,z=row*.58
	const targetX=s*1.48,targetZ=row*1.22
	const phase=(row===-1?-s:s)>0?0:PI
	const reach=.58
	return {upper,lower,shoe,pose(distance,gait,y){
		const a=(distance*PI/(2*reach)+phase)%TAU
		const offset=a<PI?1-2*a/PI:Math.cos(a)
		const lift=Math.pow(Math.max(0,-Math.sin(a)),1.53)*gait
		start.set(x,y,z)
		end.set(targetX,.20+.28*lift,targetZ+reach*gait*offset)
		axis.subVectors(end,start)
		const len=axis.length()
		axis.normalize()
		// Arched spider knee pointing outward & upward!
		pole.set(s*.88,.75,row*.72).addScaledVector(axis,-pole.dot(axis)).normalize()
		middle.lerpVectors(start,end,.5).addScaledVector(pole,Math.sqrt(Math.max(0,length*length-len*len*.25)))
		align(upper,start,middle)
		align(lower,middle,end)
		shoe.position.copy(end)
		shoe.rotation.set(-.12*lift,s*.24,0)
	}}
}

// 04 - MULTI-LEG CRAWLER: 6-legged hexapod spider-crawler with armored carapace struts
// Phase wiring follows the animated struts.
function makeHexapodLeg(p,s,row,paint,strength,drive,infused){
	const width=.24+.014*strength+.03*drive
	const length=.94
	const upper=group(p)
	box(upper,iron,0,-length*.5,0,width*.76,length,.22)
	plate(upper,row===0?rust:paint,0,-length*.48,.06,width*1.28,length*.68,.34,.06)
	hub(upper,black,0,0,0,width*.52,width*1.32)
	if(drive)servo(upper,s,width)
	bake(upper)
	if(infused)legConduit(upper,s,width,length)

	const lower=group(p)
	rod(lower,iron,[0,0,0],[0,-length*.72,0],width*.44,width*.28,8)
	plate(lower,row===0?paint:rust,0,-length*.38,.06,width*1.2,length*.62,.32,.06)
	rod(lower,infused?plasmaHot:steel,[0,-length*.68,.02],[0,-length*1.08,0],width*.28,.035,6)
	hub(lower,black,0,0,0,width*.48,width*1.26)
	bake(lower)
	if(infused)legConduit(lower,s,width,length)

	const shoe=group(p)
	const yawAngle=row*.52
	const x=s*(row===0?.78:.68),z=row*.68
	const targetX=s*(row===0?1.98:1.72),targetZ=row*1.36
	// Tripod hexapod gait: (L-front, R-mid, L-back) alternate with (R-front, L-mid, R-back)!
	const tripod=((row===0?1:-1)*s)>0?0:PI
	const reach=.52
	return {upper,lower,shoe,pose(distance,gait,y){
		const a=(distance*PI/(2*reach)+tripod)%TAU
		const offset=a<PI?1-2*a/PI:Math.cos(a)
		const lift=Math.pow(Math.max(0,-Math.sin(a)),1.5)*gait
		start.set(x,y-.04,z)
		end.set(targetX,.04+.26*lift,targetZ+reach*gait*offset)
		axis.subVectors(end,start)
		const len=axis.length()
		axis.normalize()
		pole.set(s*.95,.82,row*.68+Math.sin(yawAngle)*.2).addScaledVector(axis,-pole.dot(axis)).normalize()
		middle.lerpVectors(start,end,.5).addScaledVector(pole,Math.sqrt(Math.max(0,length*length-len*len*.25)))
		align(upper,start,middle)
		align(lower,middle,end)
		shoe.position.copy(end)
	}}
}

function walker(parent,kind,paint,strength,drive,infused){
	// kind: 0 = Reverse-Joint Biped, 1 = Wheel-Foot Quadruped, 3 = 6-Leg Hexapod Crawler
	const stance=kind===0?1.76:kind===1?1.32:1.22
	const cradle=group(parent)
	const legs=[]
	if(kind===0){
		for(const s of sides){
			legs.push(makeReverseBipedLeg(parent,s,strength,drive,infused))
			rod(cradle,iron,[0,.05,0],[s*.56,0,0],.22,.16)
		}
		plate(cradle,0x586b4c,0,.04,0,1.16,.32,.88,.08)
	}else if(kind===1){
		for(const s of sides){
			for(const row of [-1,1]){
				legs.push(makeQuadWheelLeg(parent,s,row,paint,strength,drive,infused))
				rod(cradle,iron,[0,.06,0],[s*.66,0,row*.58],.22,.15)
			}
			box(cradle,paint,s*.64,.07,0,.28,.22,1.36,.04)
		}
		plate(cradle,black,0,0,0,1.14,.31,1.36)
	}else{
		// Heavy ribbed turret drum pelvis from 04 - MULTI-LEG CRAWLER.
		cyl(cradle,iron,0,.04,0,.82,.34,.74,14)
		for(let i=-3;i<=3;i++)box(cradle,steel,i*.16,.02,.76,.08,.26,.14)
		for(const s of sides){
			for(const row of [-1,0,1]){
				legs.push(makeHexapodLeg(parent,s,row,paint,strength,drive,infused))
				rod(cradle,black,[0,.04,row*.24],[s*(row===0?.74:.64),-.02,row*.66],.17,.13)
			}
		}
		if(infused){
			for(const s of sides)disc(cradle,plasmaHot,s*.34,-.08,.86,.075,.36,8)
		}
	}
	cyl(cradle,steel,0,.15,0,.56,.14,.54,12)
	if(infused)hoop(cradle,plasma,0,.14,0,.62,.03,true,16)
	bake(cradle)
	return {legs,stance,roll:0,pose(distance,gait){
		if(kind===0){
			// Heavy lumbering bipedal bob & side-to-side weight shift synced to the 1.06m stride!
			const stepCycle=distance*PI/1.06
			const y=stance-.11*gait*Math.abs(Math.cos(stepCycle*.5))+.04*gait
			const roll=.058*gait*Math.sin(stepCycle*.5)
			this.roll=roll
			cradle.position.y=y
			cradle.rotation.z=roll*.6
			for(const l of legs)l.pose(distance,gait,y)
			return y
		}
		const freq=kind===1?5.3:6.1
		const amp=kind===1?.034:.024
		const y=stance+amp*gait*Math.sin(distance*freq)
		this.roll=0
		cradle.position.y=y
		for(const l of legs)l.pose(distance,gait,y)
		return y
	}}
}

const padGeo=new T.BoxGeometry(.78,.11,.2)
const padMaterial=new T.MeshStandardMaterial({color:0x3f3c39,roughness:.62,metalness:.38,flatShading:false})
const plasmaPadMaterial=new T.MeshStandardMaterial({color:0x4b4159,roughness:.48,metalness:.46,flatShading:false})

// 02 - TANK TRACKS: Heavy bulldozer/excavator tracked chassis (+ glowing purple
// plasma drive sprockets and lower hull vents when Phase Drive is infused!).
function crawler(parent,paint,strength,drive,infused){
	const unit=group(parent)
	const width=.93+.01*strength
	const r=.44,a=.98
	const loop=4*a+TAU*r,count=30
	const tread=new T.InstancedMesh(padGeo,infused?plasmaPadMaterial:padMaterial,count*2)
	tread.instanceMatrix.setUsage(T.DynamicDrawUsage)
	tread.frustumCulled=false
	tread.receiveShadow=tread.castShadow=true
	parent.add(tread)
	for(const s of sides){
		const x=s*width
		box(unit,black,x,.49,0,.68,.82,2*a)
		for(let i=-2;i<=2;i++){
			const z=i*.49,endWheel=Math.abs(i)===2,R=endWheel?r:.31
			hub(unit,black,x,.48,z,R,.71,14)
			hub(unit,iron,x+s*.37,.48,z,R*.78,.064,12)
			hub(unit,infused&&endWheel?plasma:(i%2?steel:rust),x+s*.405,.48,z,R*.56,.085,12)
			hub(unit,black,x+s*.46,.48,z,R*.26,.065,6)
			if(infused&&endWheel){
				const ring=hoop(unit,plasmaHot,x+s*.42,.48,z,R*.72,.034,false,16)
				ring.rotation.y=PI/2
			}
		}
		plate(unit,rust,x,1.02,0,.91,.22,2.48,.08)
		box(unit,steel,x,.91,1.21,.84,.14,.12)
		chevrons(unit,x,1.05,1.26,.7,.14)
		for(let i=-1;i<=1;i++){
			box(unit,iron,x+s*.42,.95,i*.54,.12,.23,.14)
			if(strength>2||drive)box(unit,paint,x+s*.46,.74,i*.54,.095,.42,.48,.06)
		}
	}
	// Angled rusty bulldozer/excavator center hull block between the tracks.
	plate(unit,rust,0,.64,0,1.74,.62,2.24,.2)
	plate(unit,0x9e633b,0,.76,1.08,1.26,.38,.34).rotation.x=-.34
	if(infused){
		for(const s of sides){
			box(unit,plasmaHot,s*.34,.77,1.24,.16,.12,.08)
			glow(unit,0xc84cff,s*(width+.45),.48,.98,1.15,.65)
		}
	}else{
		for(const s of sides)hoop(unit,iron,s*.38,.62,1.26,.09,.028,false,8)
	}
	cyl(unit,steel,0,1.05,0,.95,.19,.82,12)
	cyl(unit,black,0,1.19,0,.75,.14,0.75,12)
	bake(unit)
	const xform=new T.Object3D()
	return {legs:[],stance:1.15,pose(distance,gait,turn){
		for(let i=0;i<2*count;i++){
			const s=i<count?-1:1
			let d=((i%count)*loop/count+distance-s*turn*width)%loop
			if(d<0)d+=loop
			let z,y,angle
			if(d<2*a){z=a-d;y=-r;angle=0}
			else if(d<2*a+PI*r){
				angle=(d-2*a)/r
				z=-a-r*Math.sin(angle);y=-r*Math.cos(angle)
			}else if(d<4*a+PI*r){
				z=-a+(d-2*a-PI*r);y=r;angle=PI
			}else{
				angle=PI+(d-4*a-PI*r)/r
				z=a-r*Math.sin(angle);y=-r*Math.cos(angle)
			}
			xform.position.set(s*width,.49+y,z)
			xform.rotation.x=angle
			xform.updateMatrix()
			tread.setMatrixAt(i,xform.matrix)
		}
		tread.instanceMatrix.needsUpdate=true
		return 1.15+gait*.014*Math.sin(distance*12)
	}}
}

// 05 - HOVER LEGS: anti-grav hover skirt unlocked by crystal infusion (+ Engineer)!
// A round armored skirt with four downward plasma thruster pods floating above the ground.
function hoverSkirt(parent,paint,strength,drive,infused){
	const unit=group(parent)
	const width=1.04+.03*strength+.04*drive
	// Armored disc skirt + rubber bumper ring around the rim.
	cyl(unit,paint,0,.94,0,width,.34,width*.88,16)
	cyl(unit,black,0,.86,0,width*1.06,.14,width*.94,16)
	hoop(unit,steel,0,.78,0,width*1.03,.055,true,22)
	plate(unit,rust,0,1.14,0,1.42,.2,2.02,.16)
	chevrons(unit,0,1.08,1.12,.82,.15)
	// Four down-firing anti-grav thruster pods (with glowing plasma vents & hover glow when infused).
	for(const s of sides){
		for(const z of [-.78,.78]){
			const pod=group(unit,s*(width*.82),1.0,z)
			pod.rotation.z=s*.24
			cyl(pod,iron,0,0,0,.34,.4,.4,12)
			hoop(pod,steel,0,.14,0,.36,.05,true,14)
			cyl(pod,black,0,-.17,0,.27,.12,.31,12)
			cyl(pod,infused?plasmaHot:bright(infused?0xffb8ff:0x7fe9ff),0,-.245,0,.21,.035,.21,12)
			hoop(pod,infused?plasma:bright(infused?0xd87dff:0x9af2ff),0,-.27,0,.25,.03,true,14)
			glow(pod,infused?0xc95bff:0x5fe2ff,0,-.32,0,1.5,.8)
			rod(pod,steel,[s*.08,.06,.2],[-s*.06,.24,.38],.05,.03,6)
		}
	}
	// Blinking stabilizer fins at the four corners.
	for(const s of sides){
		box(unit,steel,s*(width*.86),1.05,0,.1,.3,.86,.04)
		cyl(unit,infused?plasma:ochre,s*(width*.9),1.24,0,.07,.12,.07,8)
	}
	cyl(unit,steel,0,1.16,0,.62,.16,.58,12)
	if(infused)hoop(unit,plasma,0,1.12,0,.68,.034,true,18)
	bake(unit)
	return {legs:[],stance:1.34,roll:0,pose(distance,gait,turn){
		// Smooth anti-grav float, gentle undulation while gliding and bank into turns.
		const bob=Math.sin(distance*1.65)*.05*gait+Math.sin(distance*.8+.7)*.02
		const bank=Math.sin((turn||0)*1.2)*.035*gait+Math.sin(distance*1.3)*.025*gait
		this.roll=bank
		unit.position.y=bob
		unit.rotation.z=bank
		unit.rotation.x=.02*gait*Math.sin(distance*2.1)
		return 1.34+bob
	}}
}

// Co-op player colouring: blend the stock chassis paint with the player's co-op colour so every partner's mech
// has its own distinct chassis colour.
export function tintedPaint(base,tint,amount=.74){
	const ar=(base>>16)&255,ag=(base>>8)&255,ab=base&255
	const br=(tint>>16)&255,bg=(tint>>8)&255,bb=tint&255
	const mix=(a,b)=>Math.max(0,Math.min(255,Math.round(a+(b-a)*amount)))
	return (mix(ar,br)<<16)|(mix(ag,bg)<<8)|mix(ab,bb)
}

export function undercarriage(p,kind,chassis,strength,drive,infused=0,paintOverride=null){
	const paint=paintOverride??paints[chassis]
	const m=kind===2?crawler(p,paint,strength,drive,infused):kind===4?hoverSkirt(p,paint,strength,drive,true):walker(p,kind,paint,strength,drive,infused)
	m.pose(0,0,0)
	return m
}
