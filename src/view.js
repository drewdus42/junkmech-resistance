import * as T from 'three'
import {elevation} from './geography.js'

import {island,world,yaw,cos,sin,home,storageBin,distance} from './island.js'
import {pipe,group,PI,ball,cyl,rod,disc,glow,bright,bake,box,hoop,label,TAU,clamp} from './model.js'
import {shard} from './props.js'
import {mech,alien,poseAlien} from './actors.js'
import {crystalDrop} from './power.js'
import {towerHeight,POWER_RADIUS,dropsCrystal,infusions,modules,moduleLevels,compatibleModules,materials,survivorRoles,mechBuildTime,cinematicTime,guns} from './survival.js'
import {survivor,poseSurvivor} from './npc.js'
import {salvaged} from './salvage.js'

const canvas=document.querySelector('#game')
// Sample across the footprint so a tread or foot crossing a triangle edge
// does not snap the suspension. Keep the chassis upright on very steep banks.
function followSlope(m,x,z,r=1){
	const a=m.rotation.y,dx=r*Math.cos(a),dz=r*Math.sin(a)
	const rise=(u,v)=>Math.atan((elevation(x+u,z+v)-elevation(x-u,z-v))/(2*r))
	m.rotation.set(-rise(dz,dx),a,rise(dx,-dz),'YXZ')
}
function layFlat(m,x,z){
	const u=(elevation(x+2,z)-elevation(x-2,z))*.25
	const v=(elevation(x,z+2)-elevation(x,z-2))*.25
	m.rotation.set(-PI/2-Math.atan(v),0,Math.atan(u),'ZXY')
}

const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.04

const scene=new T.Scene()
const dayFog=new T.Color(0xb8ddf4),nightFog=new T.Color(0x181d34)
scene.background=dayFog.clone()
scene.fog=new T.Fog(dayFog.clone(),95,280)

// Procedural realistic outdoor Sky IBL (PMREM environment map) so metallic mech armor,
// weapons, vehicles, shipping containers, and bridges reflect the sky, sun, and horizon.
try{
	if(renderer.getContext?.()){
		const pmrem=new T.PMREMGenerator(renderer)
		const envScene=new T.Scene()
		const envDome=new T.Mesh(
			new T.SphereGeometry(20,32,16),
			new T.ShaderMaterial({
				side:T.BackSide,
				vertexShader:`varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
				fragmentShader:`varying vec3 vDir;
				void main(){
					vec3 d=normalize(vDir);
					float up=clamp(d.y,0.,1.);
					float dn=clamp(-d.y,0.,1.);
					vec3 skyCol=mix(vec3(.76,.88,.96),vec3(.24,.56,.88),pow(up,.55));
					vec3 gndCol=mix(vec3(.54,.50,.42),vec3(.26,.28,.22),pow(dn,.5));
					vec3 col=d.y>=0.?skyCol:gndCol;
					float sun=max(dot(d,normalize(vec3(.6,.45,-.68))),0.);
					col+=vec3(1.,.92,.76)*(pow(sun,12.)*.65+pow(sun,160.)*3.2);
					gl_FragColor=vec4(col,1.);
				}`
			})
		)
		envScene.add(envDome)
		scene.environment=pmrem.fromScene(envScene,0.035).texture
		scene.environmentIntensity=0.85
		envDome.geometry.dispose()
		envDome.material.dispose()
		pmrem.dispose()
	}
}catch{}

const sky=new T.Mesh(new T.SphereGeometry(390,48,24),new T.ShaderMaterial({
	side:T.BackSide,depthWrite:false,fog:false,uniforms:{night:{value:0},time:{value:0}},
	vertexShader:`varying vec3 dir;
	void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
	fragmentShader:`varying vec3 dir;
	uniform float night,time;
	float sHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
	float sNoise(vec2 p){
		vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
		return mix(mix(sHash(i),sHash(i+vec2(1.,0.)),f.x),mix(sHash(i+vec2(0.,1.)),sHash(i+vec2(1.,1.)),f.x),f.y);
	}
	float clouds(vec2 p){
		return sNoise(p)*.52+sNoise(p*2.13+3.1)*.28+sNoise(p*4.41+7.7)*.14+sNoise(p*8.8+1.9)*.06;
	}
	void main(){
		vec3 v=normalize(dir);
		float h=smoothstep(0.,.48,max(0.,v.y));
		// Realistic Rayleigh atmospheric sky gradient
		vec3 horizon=vec3(.74,.88,.97);
		vec3 zenith=vec3(.19,.49,.86);
		vec3 col=mix(horizon,zenith,pow(h,.62));
		// Soft Mie sun scattering & crisp solar disc
		vec3 sunDir=normalize(vec3(.6,.39,-.7));
		float sun=max(dot(v,sunDir),0.);
		col+=vec3(1.,.90,.68)*(.26*pow(sun,10.)+.45*pow(sun,48.)+smoothstep(.9975,.9992,sun)*1.6);
		// Drifting procedural cumulus clouds in the upper hemisphere
		if(v.y>.02){
			vec2 cuv=v.xz/(v.y+.18)*1.55+vec2(time*.007,time*.004);
			float c=clouds(cuv);
			float mask=smoothstep(.47,.76,c)*smoothstep(.02,.22,v.y);
			float cLit=smoothstep(.44,.82,clouds(cuv+sunDir.xz*.12));
			vec3 cCol=mix(vec3(.78,.84,.90),vec3(1.,.98,.94),clamp(.45+cLit*.55+pow(sun,6.)*.3,0.,1.));
			col=mix(col,cCol,mask*.72*(1.-night*.85));
		}
		// Crisp night sky + starfield
		vec2 p=floor(v.xz/max(.05,v.y)*165.);
		float stars=step(.9982,fract(sin(dot(p,vec2(7.7,41.9)))*4375.4))*h;
		vec3 nCol=mix(vec3(.025,.038,.09),vec3(.006,.012,.038),h)+vec3(.88,.93,1.)*stars;
		col=mix(col,nCol,night);
		gl_FragColor=vec4(col,1.);
		#include <colorspace_fragment>
	}`
}))
sky.renderOrder=-5
scene.add(sky)
const FOV=34
const camera=new T.PerspectiveCamera(FOV,innerWidth/innerHeight,.5,540)
camera.rotation.order='YXZ'
camera.rotation.y=yaw
camera.rotation.x=-.68

const ambient=new T.HemisphereLight(0xe4ecfa,0x917e6b,1.55)
const sun=new T.DirectionalLight(0xffe1b5,3.2)
sun.castShadow=true
const shadowSize=matchMedia('(pointer: coarse)').matches?1024:2048
sun.shadow.mapSize.set(shadowSize,shadowSize)
Object.assign(sun.shadow.camera,{near:1,far:120,left:-28,right:28,top:28,bottom:-28})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias=.035;sun.shadow.bias=-.00022

const fill=new T.DirectionalLight(0xffbe7a,.48)
fill.position.set(-15,10,22)
scene.add(sun,ambient,sun.target,fill)

let map
export function* prepareWorld(){
	map=yield* island(scene)
}
let hero=mech(scene,[0,2],{gun:2,drive:1,armor:1,magnet:1},1,0,{core:1,weapon:1,drive:1,shield:1,modules:['boost','burner','rig','plating','sight','radio']})
hero.root.rotation.y=yaw+.494

const intro=group(scene),cast=[]
function arrange(u,v,kind,size,angle){
	const {x,z}=world(u,v)
	const actor=alien(intro,kind)
	actor.root.position.set(x,.012,z)
	actor.root.scale.setScalar(size)
	actor.root.rotation.y=yaw+angle
	cast.push(actor)
}
arrange(-4.06,-1.58,2,1.08,.47)
arrange(5.44,-1.08,2,1.12,-.7)
arrange(-6.02,-5.27,0,1.02,.6)
arrange(5.37,2.79,0,1.15,-.69)
arrange(-4.88,4.05,1,.91,.85)
arrange(7.49,3.72,1,1.03,-.92)
arrange(-2.93,6.72,3,.83,.5)
arrange(-6.37,1.25,3,.74,.26)
arrange(3.6,-4.1,3,.77,-.46)
arrange(7.96,-2.01,3,.76,-.41)
arrange(3.98,6.94,2,1.12,-1.55)
for(const [u,v] of [[-7.07,5.83],[8.43,6.7],[7.64,-5.3]]){
	const {x,z}=world(u,v)
	shard(intro).position.set(x,0,z)
}

const lightL=new T.PointLight(0xd97eff,0,3.2)
const lightR=new T.PointLight(0xd97eff,3.2,3.2)
const muzzleL=glow(hero.leftArm.tip,0xdf85ff,0,0,0,1.1)
const muzzleR=glow(hero.rightArm.tip,0xdf85ff,0,0,0,1.15)
hero.leftArm.tip.add(lightL)
hero.rightArm.tip.add(lightR)

const origin={x:0,z:0}
const tracers=[
	[0xdf7eff,2.21,2.03,4.96,3.14],
	[0xff451a,5.26,2.56,1.65,1.38],
	[0xbeff26,-4.57,3.77,-1.72,1.55],
	[0xff472a,5.01,-1.19,2.52,-.52],
].map(([color,u,v,a,b],i)=>{
	const start=world(u,v),end=world(a,b)
	const m=createBullet()
	intro.add(m)
	m.rotation.y=Math.atan2(end.x-start.x,end.z-start.z)
	m.children[0].material=bright(color)
	m.children[2].material.color.set(color)
	m.scale.setScalar(i===0?.95:.74)
	return {start,end,m}
})

const exhaust=[]
for(let i=0;i<20;i++){
	const m=ball(scene,new T.MeshBasicMaterial({color:0x66606a,transparent:true,depthWrite:false}),0,0,0,.1,.1,.1,7)
	m.castShadow=m.receiveShadow=false
	m.visible=false
	exhaust.push({m,age:0,life:0,vel:new T.Vector3()})
}
let exhaustClock=0,exhaustSide=0
const exPos=new T.Vector3(),exQuat=new T.Quaternion(),exBack=new T.Vector3(),exSide=new T.Vector3()
// Exhaust puffs are born at the stack's world position and drift independently in world space.
function updateExhaust(dt,scale,outGas,shielding){
	exhaustClock+=dt
	const gap=.082
	for(let guard=0;exhaustClock>=gap&&guard<8;guard++){
		exhaustClock-=gap
		const side=exhaustSide;exhaustSide^=1
		let e=exhaust.find(q=>!q.m.visible)
		if(!e)e=exhaust.reduce((a,b)=>a.life&&a.age/a.life>b.age/b.life?a:b)
		hero.body.updateWorldMatrix(true,false)
		exPos.copy(hero.stacks[side]).applyMatrix4(hero.body.matrixWorld)
		hero.body.getWorldQuaternion(exQuat)
		exBack.set(0,0,-1).applyQuaternion(exQuat);exBack.y=0;exBack.normalize()
		exSide.set(1,0,0).applyQuaternion(exQuat);exSide.y=0;exSide.normalize()
		e.m.position.copy(exPos)
		e.vel.copy(exBack).multiplyScalar(.5+Math.random()*.55).addScaledVector(exSide,(side?1:-1)*(.2+Math.random()*.22))
		e.vel.y=.9+Math.random()*.55
		e.age=0;e.life=1.08+Math.random()*.28
		e.m.visible=true
		const purple=shielding&&side===1
		e.m.material.color.setHex(outGas?0x332f36:purple?0xdc8cff:(side?0xf5e7ce:0x66606a))
	}
	for(const e of exhaust){
		if(!e.m.visible)continue
		e.age+=dt
		if(e.age>=e.life){e.m.visible=false;continue}
		const q=e.age/e.life,drag=Math.exp(-1.25*dt)
		e.vel.x*=drag;e.vel.z*=drag;e.vel.y=e.vel.y*drag+.2*dt
		e.m.position.addScaledVector(e.vel,dt)
		e.m.scale.setScalar(scale*(.085+q*.39))
		e.m.material.opacity=(outGas?.5:.33)*(1-q)
	}
}

// Thrust boost flames: layered additive cones shooting out of the mech's rear when boosting.
const flames=group(scene)
const flameParts=[]
for(const side of [-1,1]){
	const f=group(flames)
	const cones=[]
	for(const [color,op] of [[0xff4a12,.88],[0xffa22a,.92],[0xfff4b8,.96]]){
		const geo=new T.ConeGeometry(1,1,10,1,true)
		geo.rotateX(-PI*.5)
		geo.translate(0,0,-.5)
		const mat=new T.MeshBasicMaterial({color,transparent:true,opacity:op,depthWrite:false,side:T.DoubleSide})
		const m=new T.Mesh(geo,mat)
		m.frustumCulled=false
		f.add(m);cones.push(m)
	}
	const core=glow(f,0xffa733,0,0,0,1.1,.8)
	flameParts.push({f,cones,core,side})
}
const flamePos=new T.Vector3(),flameQuat=new T.Quaternion()
function updateBoostFlames(p,hero,dt,t,run,infused){
	let power=0
	if(run&&!p.dead&&p.equippedMods.includes('boost')){
		if(p.dash>0)power=1
		else power=Math.max(0,Math.min(.55,(Math.hypot(p.carryX,p.carryZ)-1.2)/6))
	}
	hero.body.updateWorldMatrix(true,false)
	hero.body.getWorldQuaternion(flameQuat)
	for(const part of flameParts){
		const visible=power>.02
		part.f.visible=visible
		if(!visible)continue
		const idx=part.side<0?0:1
		const anchor=hero.thrusters?.[idx]
		if(anchor)flamePos.copy(anchor)
		else flamePos.set(part.side*.5,1.02,-1.22)
		flamePos.applyMatrix4(hero.body.matrixWorld)
		part.f.position.copy(flamePos)
		part.f.quaternion.copy(flameQuat)
		const flick=.72+.28*Math.sin(t*47+part.side*2.1)+.12*Math.sin(t*93+part.side)
		const len=(.95+1.6*power)*flick*(hero.root.scale.x/.78)
		const widths=[.42,.265,.135]
		part.cones.forEach((m,i)=>{
			const w=widths[i]*(.6+.55*power)*(.9+.12*Math.sin(t*61+i))
			m.scale.set(w,w,len*(.82+.18*power)*(1-.17*i))
			m.material.color.setHex(infused?[0x7a3dff,0xc987ff,0xffe6ff][i]:[0xff4a12,0xffa22a,0xfff4b8][i])
			m.material.opacity=(i===0?.78:i===1?.86:.95)*(.42+.58*power)
		})
		part.core.position.z=-len*.28
		part.core.scale.setScalar((.45+1.0*power)*flick)
		part.core.material.color.setHex(infused?0xb078ff:0xffa733)
		part.core.material.opacity=.5*power
	}
}

const playerModel=survivor(scene,'player')
const npcModels=new Map()
function updateNpcs(game,t,show){
	for(const n of game.npcs||[]){
		let m=npcModels.get(n.key)
		if(!m){m=survivor(scene,n.key);npcModels.set(n.key,m)}
		if(!show){m.root.visible=false;continue}
		const info=survivorRoles[n.key]
		if(n.state==='saved'){
			// Rescued survivors stay at the Junkyard, standing around the pad & workshop and turning to watch the mech.
			m.root.visible=true
			m.root.position.set(n.x,elevation(n.x,n.z)+.036,n.z)
			let heading=n.heading||0
			const pl=game.p
			if(pl){const dx=pl.x-n.x,dz=pl.z-n.z;if(dx*dx+dz*dz<144)heading+=(Math.atan2(dx,dz)-heading)*(1-Math.exp(-2.4))}
			m.root.rotation.y=heading
			poseSurvivor(m,false,t,false)
			m.beacon.visible=false
			continue
		}
		m.root.visible=true
		if(n.state==='stranded'){
			m.root.position.set(n.x,elevation(n.x,n.z)+(n.site?.roofY??n.roofY??0)+.02,n.z)
			m.root.rotation.y=n.heading
			poseSurvivor(m,false,t,false)
			m.beacon.visible=true
			m.beacon.scale.setScalar(1.5+.25*Math.sin(t*4.2+m.phase))
			m.beacon.material.color.setHex(info?.color??0xffd24a)
			m.beacon.material.opacity=.5+.25*Math.sin(t*4.2+m.phase)
		}else{
			m.root.position.set(n.x,elevation(n.x,n.z)+.03,n.z)
			m.root.rotation.y=n.heading
			if(n.state==='down'){
				const amt=1-Math.max(0,Math.min(1,n.downTimer/Math.max(.1,n.downMax||7)))
				poseSurvivor(m,false,t,true,amt)
				m.beacon.visible=true
				m.beacon.scale.setScalar(1.25)
				m.beacon.material.color.setHex(0xff4b3b)
				m.beacon.material.opacity=.45+.25*Math.sin(t*10+m.phase)
			}else{
				poseSurvivor(m,n.moving>.5,t,false)
				m.beacon.visible=false
			}
		}
	}
}

const defenseViews=new Map()
const holoMatOk=new T.MeshBasicMaterial({color:0x63fff0,transparent:true,opacity:.48,depthWrite:false})
const holoMatBad=new T.MeshBasicMaterial({color:0xff5b4d,transparent:true,opacity:.48,depthWrite:false})
const removeRing=hoop(scene,bright(0xff5b4d),0,.2,0,1.5,.14,true,28)
removeRing.visible=false
let holoView=null,holoKey=''
// The imported mill is one non-indexed mesh. Split the blades and front
// hub at the axle seam once, sharing both geometries across every instance.
let millTemplate
function windmill(root){
	if(!millTemplate){
		const model=salvaged(new T.Group(),'ImprovisedWindmill1',0,0,0,.52)
		const src=model.geometry,pos=src.attributes.position,still=[],moving=[]
		const rotorVertex=i=>pos.getZ(i)<-.457&&pos.getY(i)>12.5
		for(let i=0;i<pos.count;i+=3){
			const indices=rotorVertex(i)&&rotorVertex(i+1)&&rotorVertex(i+2)?moving:still
			indices.push(i,i+1,i+2)
		}
		const hub=new T.Vector3(.0015,16.261,0)
		const rotor=model.clone()
		model.geometry=src.clone().setIndex(still)
		rotor.geometry=src.clone().setIndex(moving).translate(-hub.x,-hub.y,0)
		rotor.position.copy(hub).multiplyScalar(.52)
		millTemplate={model,rotor}
	}
	const rotor=millTemplate.rotor.clone()
	root.add(millTemplate.model.clone(),rotor)
	return rotor
}
function makeDefenseMesh(key,holo=false){
	const root=group(scene)
	let head=null,leaves=null,rotor=null,indicator=null
	if(key==='barrier'){
		// 2x wider Scrap Barrier (6.0 m wide)
		box(root,0x6e7b7e,0,.95,0,6.0,1.9,.6)
		for(let i=-4;i<=4;i++)box(root,0x8f5536,i*.68,.95,.32,.14,1.86,.14)
		for(let i=-2;i<=2;i++)box(root,0xf5b52e,i*1.1,1.45,.33,.46,.18,.08).rotation.z=.4
		box(root,0x49403e,0,.22,0,6.18,.44,.8)
	}else if(key==='spikes'){
		// Spiked wooden barricade (same asset used around the island!)
		salvaged(root,'wooden_spike_barricade',0,0,0,1.15,0)
	}else if(key==='gate'){
		// 1.5x wider and 1.5x taller Auto Gate
		for(const s of [-1,1]){
			box(root,0x473f3d,s*2.55,2.18,0,.44,4.35,.44)
			cyl(root,bright(0xffb434),s*2.55,4.55,0,.18,.34)
		}
		box(root,0x37313d,0,4.16,0,5.4,.34,.38)
		leaves=[-1,1].map(s=>{
			const lf=group(root,s*1.22,0,0)
			box(lf,0x637074,0,1.88,0,2.34,3.3,.18)
			box(lf,0xf5b52e,0,2.45,.11,1.8,.22,.08)
			return lf
		})
	}else if(key==='windmill'){
		rotor=windmill(root)
		box(root,0x46515b,0,1.08,.43,.91,1.19,.42)
		for(let i=0;i<3;i++)box(root,bright(0x7affd4),0,.91+i*.19,.65,.58,.068,.05)
	}else if(key==='turret'){
		cyl(root,0x4c484f,0,.37,0,.94,.74,.81,10)
		cyl(root,0x656e73,0,2.18,0,.42,3.05,.33,10)
		for(const s of [-1,1])for(const t of [-1,1]){
			rod(root,0x423b3a,[s*.58,.52,t*.58],[s*.26,3.65,t*.26],.09,.07,6)
		}
		for(const y of [.72,2.05,3.49])cyl(root,0xe8a532,0,y,0,.84-y*.07,.14,.84-y*.07,10)
		cyl(root,0x363439,0,3.73,0,.83,.34,.86,10)
		cyl(root,0x969c94,0,3.95,0,.55,.18,.5,10)
		head=group(root,0,towerHeight,0)
		box(head,0x58656c,0,0,0,1.04,.68,1.08)
		for(const s of [-1,1]){
			box(head,0xcb762b,s*.52,0,-.09,.17,.53,.81)
			cyl(head,0x333940,s*.24,0,.78,.093,.95,.093,8).rotation.x=PI/2
			cyl(head,0x161c24,s*.24,0,1.17,.113,.18,.113,8).rotation.x=PI/2
		}
		indicator=box(head,bright(0x7affd4),0,.19,.55,.58,.14,.1)
	}else if(key==='floodlight'){
		// Tall spotlight tower shining a wide bright SpotLight angled ~20° downward into the yard (no visible cone mesh).
		cyl(root,0x4b444a,0,.35,0,.85,.7,.72,8)
		cyl(root,0x7a858a,0,2.75,0,.16,4.8,.12,8)
		for(const s of [-1,1])rod(root,0x5a6266,[s*.65,.35,0],[s*.12,2.4,0],.07,.06,5)
		const lampHead=group(root,0,5.2,0)
		lampHead.rotation.x=.35 // ~20° downward tilt
		box(lampHead,0x3b353c,0,0,0,1.65,.58,.46)
		indicator=box(lampHead,bright(0xfff5d4),0,-.02,.26,1.45,.42,.08)
		if(!holo){
			const spot=new T.SpotLight(0xfff1cc,0,48,.96,.65,1.05)
			spot.position.set(0,5.2,.35)
			spot.target.position.set(0,0,14.3) // atan2(5.2, 14.3) ≈ 20° downward
			root.add(spot);root.add(spot.target)
			root.userData.floodSpot=spot
		}
	}
	if(holo){
		root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.material=holoMatOk}})
	}
	return {root,key,head,leaves,rotor,indicator}
}
function updateDefenses(game,show,t){
	const list=game.defenses||[]
	const seen=new Set()
	for(const d of list){
		if(d.dead)continue
		seen.add(d.id)
		let v=defenseViews.get(d.id)
		if(!v||v.key!==d.key){
			if(v)v.root.removeFromParent()
			v=makeDefenseMesh(d.key)
			defenseViews.set(d.id,v)
		}
		v.root.visible=show
		v.root.position.set(d.x,elevation(d.x,d.z),d.z)
		v.root.rotation.y=d.rot||0
		if(v.rotor)v.rotor.rotation.z=t*1.55+d.id
		if(v.indicator)v.indicator.material=bright(d.powered?(v.head?0x7affd4:0xfff5d4):0x542b23)
		if(v.head)v.head.rotation.y=(d.aim||0)-(d.rot||0)
		if(v.leaves){
			const slide=(d.open||0)*2.08
			v.leaves[0].position.x=-1.22-slide
			v.leaves[1].position.x=1.22+slide
		}
		if(v.root.userData.floodSpot){
			const nGlow=Math.max(0,(game.night||0)-.15)/.85
			v.root.userData.floodSpot.visible=show&&d.powered&&nGlow>0
			v.root.userData.floodSpot.intensity=show&&d.powered?nGlow*68:0
		}
	}
	for(const [id,v] of defenseViews.entries()){
		if(!seen.has(id)){v.root.removeFromParent();defenseViews.delete(id)}
	}
	const isRemove=show&&game.buildPiece==='remove'
	const rmTarget=isRemove?game.findRemovableDefense?.():null
	removeRing.visible=!!rmTarget
	if(rmTarget){
		removeRing.position.set(rmTarget.x,elevation(rmTarget.x,rmTarget.z)+.22,rmTarget.z)
		const s=1+.06*Math.sin(t*8)
		removeRing.scale.set((rmTarget.r||1.6)*s,(rmTarget.r||1.6)*s,1)
	}
	const bp=show&&game.buildPiece&&game.buildPiece!=='remove'&&game.buildPreviewPos?.()
	if(bp){
		if(!holoView||holoKey!==game.buildPiece){
			if(holoView)holoView.root.removeFromParent()
			holoView=makeDefenseMesh(game.buildPiece,true)
			holoKey=game.buildPiece
		}
		holoView.root.visible=true
		holoView.root.position.set(bp.x,elevation(bp.x,bp.z)+.04,bp.z)
		holoView.root.rotation.y=bp.rot||0
		const mat=bp.ok?holoMatOk:holoMatBad
		holoView.root.traverse(o=>{if(o.isMesh)o.material=mat})
	}else if(holoView){
		holoView.root.visible=false
	}
	// Show 30 m power radius rings around all Windmills (and Windmill hologram) while placing pieces!
	const ringPts=[]
	if(bp){
		for(const d of list)if(!d.dead&&d.key==='windmill')ringPts.push({x:d.x,z:d.z,holo:false})
		if(game.buildPiece==='windmill')ringPts.push({x:bp.x,z:bp.z,holo:true})
	}
	while(powerRings.length<ringPts.length){
		const ring=new T.Mesh(powerRingGeo,powerRingMat)
		ring.rotation.x=-PI/2
		ring.renderOrder=4
		scene.add(ring)
		powerRings.push(ring)
	}
	for(let i=0;i<powerRings.length;i++){
		const r=powerRings[i],pt=ringPts[i]
		r.visible=!!pt
		if(pt){
			r.position.set(pt.x,elevation(pt.x,pt.z)+.28,pt.z)
			r.scale.set(POWER_RADIUS,POWER_RADIUS,1)
		}
	}
}
const powerRings=[]
const powerRingGeo=new T.RingGeometry(.982,1,64)
const powerRingMat=new T.MeshBasicMaterial({color:0x63fff0,transparent:true,opacity:.48,side:T.DoubleSide,depthWrite:false})

// Alien Dropships: swoop down from the sky, project a violet tractor drop beam, drop off aliens, and rocket back up!
const dropshipViews=new Map()
const dropBeamGeo=new T.CylinderGeometry(.55,2.6,12,16,1,true)
function makeDropshipMesh(){
	const root=group(scene)
	// Sleek alien saucer/dropship hull
	cyl(root,0x2a2038,0,0,0,4.2,1.1,2.9,14)
	cyl(root,0x1d1629,0,-.45,0,3.4,.55,4.1,14)
	ball(root,bright(0xb84cff),0,.68,0,1.55,.78,1.55,10)
	hoop(root,bright(0xe38aff),0,-.15,0,3.85,.14,true,20)
	for(let i=0;i<6;i++){
		const a=i*TAU/6
		ball(root,bright(0x63fff0),Math.sin(a)*3.5,-.38,Math.cos(a)*3.5,.28,.16,.28,6)
	}
	bake(root)
	const beamMat=new T.MeshBasicMaterial({color:0xc96aff,transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false})
	const beam=new T.Mesh(dropBeamGeo,beamMat)
	beam.position.set(0,-6.2,0)
	beam.visible=false
	root.add(beam)
	const halo=glow(root,0xc864ff,0,-.8,0,6.5,.9)
	return {root,beam,beamMat,halo}
}
function updateDropships(game,show,t){
	const list=game.dropships||[]
	const seen=new Set()
	for(const sh of list){
		seen.add(sh.id)
		let v=dropshipViews.get(sh.id)
		if(!v){v=makeDropshipMesh();dropshipViews.set(sh.id,v)}
		v.root.visible=show
		const baseY=elevation(sh.x,sh.z)
		const pIn=clamp(sh.t/1.05,0,1)
		const pOut=clamp((sh.t-1.72)/(sh.dur-1.72),0,1)
		const easeIn=1-(1-pIn)**3
		const easeOut=pOut*pOut*pOut
		const alt=pOut>0?(11.5+easeOut*38):(40-(40-11.5)*easeIn)
		const horiz=pOut>0?(easeOut*22):((1-easeIn)*26)
		const sx=sh.x+(pOut>0?sh.dirX:-sh.dirX)*horiz
		const sz=sh.z+(pOut>0?sh.dirZ:-sh.dirZ)*horiz
		v.root.position.set(sx,baseY+alt+Math.sin(t*7+sh.id)*.22,sz)
		v.root.rotation.y=t*1.6+sh.id
		const beaming=sh.t>=.95&&sh.t<=1.75
		v.beam.visible=show&&beaming
		if(beaming){
			const pulse=.32+.2*Math.sin(t*24)
			v.beamMat.opacity=pulse
			v.beam.scale.set(1+.12*Math.sin(t*18),alt/12,1+.12*Math.sin(t*18))
			v.beam.position.y=-alt*.5
		}
	}
	for(const [id,v] of dropshipViews.entries()){
		if(!seen.has(id)){v.root.removeFromParent();dropshipViews.delete(id)}
	}
}

// 3D Animated Drawbridges spanning the East-West River (raised at 72° until Boss Alien defeated + Windmill within 30 m).
const bridgeViews=new Map()
function makeDrawbridgeMesh(b){
	const root=group(scene,b.x,0,b.z)
	// North & South concrete piers (flush underneath the road deck!) + twin steel gantry towers
	for(const s of [-1,1]){
		box(root,0x585c62,0,-1.15,s*14.2,13.6,2.2,4.2)
		for(const sx of [-5.9,5.9]){
			box(root,0x3c434a,sx,4.4,s*13.8,.95,7.8,.95)
			box(root,0xf0b232,sx,2.2,s*13.8,1.02,.45,1.02)
		}
		box(root,0x3a4048,0,8.1,s*13.8,12.8,.65,.85)
	}
	// South-bank control house with sign
	box(root,0x49535c,7.4,1.6,16.5,3.2,2.8,3.0)
	box(root,0x273c4a,7.4,1.95,18.04,2.1,.95,.1)
	label(root,'DRAWBRIDGE',7.4,2.75,18.06,2.9,.42,'#1b232b','#ffd666')
	bake(root)
	// Hinged North & South drawbridge leaves (pivot at z = ±13.2, swing from 72° raised down to 0° flat!)
	const leaves=[-1,1].map(s=>{
		const piv=group(root,0,.18,s*12.2)
		const len=12.3
		box(piv,0x4c545c,0,-.18,-s*len*.5,11.4,.42,len)
		box(piv,0x393f46,0,.06,-s*len*.5,9.6,.08,len-.2)
		for(const sx of [-5.45,5.45])box(piv,0xd99b2a,sx,.52,-s*len*.5,.36,.75,len)
		for(let i=0;i<5;i++)box(piv,0xf5d262,0,.11,-s*(1.4+i*2.4),.24,.04,1.1)
		bake(piv)
		return piv
	})
	const beacon=ball(root,bright(0xff4a38),7.4,3.45,16.5,.42,.42,.42,8)
	beacon.material=beacon.material.clone()
	const halo=glow(root,0xff4a38,7.4,3.45,16.5,3.8,.85)
	halo.material=halo.material.clone()
	return {root,leaves,beacon,halo}
}
function updateDrawbridges(game,show,t){
	for(const b of game.drawbridges||[]){
		let v=bridgeViews.get(b.id)
		if(!v){v=makeDrawbridgeMesh(b);bridgeViews.set(b.id,v)}
		v.root.visible=show
		if(!show)continue
		const ang=(1-(b.open||0))*1.24 // 71° raised -> 0° flat
		v.leaves[0].rotation.x=-ang
		v.leaves[1].rotation.x=ang
		const col=b.lowered?0x5dff9e:!b.bossAlive?0xffbe42:0xff4a38
		v.beacon.material.color.setHex(col)
		v.halo.material.color?.setHex(col)
		v.halo.material.opacity=b.lowered?.75:(.45+.4*Math.sin(t*5))
	}
}

// Highlight the 5 starter Junkyard scrap piles during on-foot intro (and then the yellow pad once all 5 are scavenged).
const introMarkers=[]
const introRingGeo=new T.RingGeometry(1.15,1.38,28)
const introArrowGeo=new T.ConeGeometry(.34,.66,4)
introArrowGeo.rotateX(PI)
function makeIntroMarker(){
	const root=group(scene)
	const ringMat=new T.MeshBasicMaterial({color:0xffd448,transparent:true,opacity:.85,side:T.DoubleSide,depthWrite:false})
	const ring=new T.Mesh(introRingGeo,ringMat)
	ring.rotation.x=-PI/2;ring.position.y=.18;ring.renderOrder=4
	const arrowMat=new T.MeshBasicMaterial({color:0xffe46b,transparent:true,opacity:.95})
	const arrow=new T.Mesh(introArrowGeo,arrowMat)
	arrow.position.y=2.15
	const halo=glow(root,0xffc83d,0,1.25,0,2.8,.62)
	root.add(ring,arrow)
	return {root,ring,ringMat,arrow,halo}
}
function updateIntroHighlights(game,show,t){
	const targets=[]
	if(show){
		const left=(game.map.introPiles||[]).filter(o=>!o.dead)
		if(left.length){
			for(const o of left)targets.push({x:o.x,z:o.z,s:1})
		}else{
			targets.push({x:home.x,z:home.z,s:2.15})
		}
	}
	while(introMarkers.length<targets.length)introMarkers.push(makeIntroMarker())
	for(let i=0;i<introMarkers.length;i++){
		const m=introMarkers[i],tg=targets[i]
		m.root.visible=!!tg
		if(!tg)continue
		const gy=elevation(tg.x,tg.z)
		m.root.position.set(tg.x,gy,tg.z)
		const pulse=1+.08*Math.sin(t*5+i*1.1)
		m.ring.scale.set(tg.s*pulse,tg.s*pulse,1)
		m.ringMat.opacity=.62+.32*Math.sin(t*5+i*1.1)
		m.arrow.position.y=(tg.s>1.5?2.85:2.05)+.22*Math.sin(t*4.5+i*1.1)
		m.arrow.rotation.y=t*2.4+i
	}
}

const remotePeerViews=new Map()
function updateRemotePeers(game,t,dt,show,radius){
	const peers=game.peers
	for(const [id,v] of remotePeerViews.entries()){
		if(!peers||!peers.has(id)){
			retire(v.rig)
			v.ring.removeFromParent()
			v.shield.removeFromParent()
			remotePeerViews.delete(id)
		}
	}
	if(!peers||!peers.size)return
	const shAngle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
	const blend=1-Math.exp(-16*dt)
	for(const [id,r] of peers.entries()){
		const rArms=Array.isArray(r.arms)&&r.arms.length===2?r.arms:[-1,-1]
		const rLevels=r.levels||{gun:0,drive:0,armor:0,magnet:0}
		const peerColor=r.color||0x63fff0
		const rMods={
			core:r.infusions?.weapon?1:0,
			weapon:(r.infusions?.weapon&&r.energy)?1:0,
			drive:r.infusions?.drive&&r.equippedMods?.includes('boost')?1:0,
			shield:r.equippedMods?.includes('shield')?1:0,
			modules:r.equippedMods||[],
			// Each co-op player's mech gets its own chassis colour, matching their HUD ring/marker.
			tint:peerColor,
		}
		const key=[rArms[0],rArms[1],r.legs||0,r.chassis||0,rLevels.gun||0,rLevels.drive||0,rLevels.armor||0,rLevels.magnet||0,rMods.core,rMods.weapon,rMods.drive,rMods.shield,peerColor,[...(r.equippedMods||[])].sort().join(',')].join(':')
		let v=remotePeerViews.get(id)
		if(!v||v.key!==key){
			if(v)retire(v.rig)
			// Ring tinted to the peer's colour (bright() materials are cached per colour, so this stays shared).
			const ring=v?v.ring:hoop(scene,bright(peerColor),0,.09,0,1.42,.05,true,32)
			if(v)ring.material=bright(peerColor)
			const shield=v?v.shield:new T.Mesh(shieldBubble.geometry,shieldBubble.material.clone())
			shield.material.color.setHex(peerColor)
			if(!v)scene.add(shield)
			const rig=mech(scene,rArms,rLevels,r.legs||0,r.chassis||0,rMods)
			const mL=glow(rig.leftArm.tip,rig.leftArm.color,0,0,0,1.05)
			const mR=glow(rig.rightArm.tip,rig.rightArm.color,0,0,0,1.05)
			mL.visible=false;mR.visible=false
			v={key,rig,mL,mR,ring,shield}
			remotePeerViews.set(id,v)
		}
		r.rx=(r.rx??r.x)+(r.x-(r.rx??r.x))*blend
		r.rz=(r.rz??r.z)+(r.z-(r.rz??r.z))*blend
		r.rHeading=(r.rHeading??r.heading??0)+shAngle(r.rHeading??r.heading??0,r.heading??0)*blend
		r.rYaw=(r.rYaw??r.yaw??0)+shAngle(r.rYaw??r.yaw??0,r.yaw??0)*blend
		r.rWalk=(r.rWalk??r.walk??0)+((r.walk??0)-(r.rWalk??r.walk??0))*blend

		const vis=show&&!r.dead&&!r.onFoot&&Math.hypot(r.rx-game.p.x,r.rz-game.p.z)<radius+14
		v.rig.root.visible=vis
		v.ring.visible=vis
		v.shield.visible=vis&&(r.shield||0)>0
		if(!vis)continue

		const onWalk=Math.min(Math.abs(r.rx),Math.abs(r.rz))>4.41&&Math.max(Math.abs(r.rx),Math.abs(r.rz))<15.4&&Math.min(Math.abs(r.rx),Math.abs(r.rz))<7.7
		const padH=.149*clamp((2.89-distance({x:r.rx,z:r.rz},home))/.33,0,1)
		const posY=elevation(r.rx,r.rz)+(onWalk?.198:.036+padH)
		v.rig.root.scale.setScalar(.78)
		v.rig.root.position.set(r.rx,posY,r.rz)
		v.rig.root.rotation.y=r.rHeading
		followSlope(v.rig.root,r.rx,r.rz)
		v.rig.body.position.y=v.rig.base.pose(r.rWalk/.78,r.gait||0,r.rHeading)+Math.sin(t*2.1+1.3)*.017
		const pTwist=v.rig.poseArms?v.rig.poseArms(r.rWalk/.78,r.gait||0,r.legs||0,r.punchL||0,r.punchR||0,r.kickL||0,r.kickR||0,t):0
		v.rig.body.rotation.y=(r.rYaw-r.rHeading)+pTwist
		v.rig.body.rotation.z=v.rig.base.roll||0
		if(v.rig.leftArm.rotor)v.rig.leftArm.rotor.rotation.z+=dt*(r.kickL||0)*14
		if(v.rig.rightArm.rotor)v.rig.rightArm.rotor.rotation.z+=dt*(r.kickR||0)*14
		const hL=v.rig.leftArm.isGun,hR=v.rig.rightArm.isGun
		v.mL.visible=(hL&&(r.kickL||0)>.06)||(!hL&&(r.punchL||0)>.15)
		v.mR.visible=(hR&&(r.kickR||0)>.06)||(!hR&&(r.punchR||0)>.15)
		v.mL.scale.setScalar(hL?(.9+(r.kickL||0)*2):((r.punchL||0)*1.6))
		v.mR.scale.setScalar(hR?(.9+(r.kickR||0)*2):((r.punchR||0)*1.6))

		v.ring.position.set(r.rx,posY+.06,r.rz)
		if(v.shield.visible){
			v.shield.position.set(r.rx,elevation(r.rx,r.rz)+1.55+padH,r.rz)
			v.shield.rotation.y=t*.55
			v.shield.rotation.x=t*.23
			v.shield.material.opacity=.08+.1*((r.shield||0)/Math.max(1,r.shieldMax||40))
		}
	}
}

export {map,camera,canvas}
const hitLight=new T.PointLight(0xffb13c,0,9)
scene.add(hitLight)
// Twin headlight beams — ONLY exist when the Twin headlights module is equipped (no default mech point light!).
const headlightBeams=[-1,1].map(()=>{
	const sp=new T.SpotLight(0xffe6b4,0,30,Math.PI/5.4,.62,1.45)
	sp.castShadow=false
	sp.visible=false
	scene.add(sp,sp.target)
	return sp
})

const enemies=[[],[],[],[]],infusedEnemies=[[],[],[],[]],bullets=[],crystals=[],particles=[]
// Crystal-dropping aliens (Crushers + Tier 2+ elites) render the purple-infused variant with crystals & halos.

const lootPools={metal:[],wood:[],wires:[],glass:[],battery:[],gas:[]}
const flyingFlows=[]
const heroCache=new Map([['intro',hero]])
let lastModel='intro',kicks=[0,0],punchFlashes=[0,0],shake=0,flash=0

// Ambient dust motes: WORLD-ANCHORED specks (instanced, one draw call). Each mote has a fixed world position
// (wrapped in a 46 m tile around the camera anchor), so driving past them leaves them floating in world space
// instead of dragging the whole cloud along with the mech.
const DUST_TILE=46,DUST_MOTES=150
const dustData=[]
for(let i=0;i<DUST_MOTES;i++)dustData.push({bx:Math.random()*DUST_TILE,bz:Math.random()*DUST_TILE,y:.5+Math.random()*7.5,ph:Math.random()*TAU,sw:.22+Math.random()*.42,sz:.016+Math.random()*.012})
const dustMesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xffe4a0}),DUST_MOTES)
dustMesh.frustumCulled=false
dustMesh.castShadow=dustMesh.receiveShadow=false
scene.add(dustMesh)
const dustDummy=new T.Object3D()
function updateAmbientDust(t,ax,az){
	for(let i=0;i<DUST_MOTES;i++){
		const d=dustData[i]
		const wx=d.bx+DUST_TILE*Math.round((ax-d.bx)/DUST_TILE)+Math.sin(t*.33+d.ph)*d.sw
		const wz=d.bz+DUST_TILE*Math.round((az-d.bz)/DUST_TILE)+Math.cos(t*.27+d.ph)*d.sw
		const wy=elevation(wx,wz)+d.y+Math.sin(t*.5+d.ph*1.7)*.35
		dustDummy.position.set(wx,wy,wz)
		dustDummy.rotation.set(t*.4+d.ph,t*.3+d.ph,0)
		dustDummy.scale.setScalar(d.sz)
		dustDummy.updateMatrix()
		dustMesh.setMatrixAt(i,dustDummy.matrix)
	}
	dustMesh.instanceMatrix.needsUpdate=true
}

// Ground dust puffs kicked up by mech footsteps, wheel-strut quadruped, tank tracks and hover thrusters.
const dustPuffs=[]
const frac=(a,b)=>a+Math.random()*(b-a)
const dustPuffGeo=new T.IcosahedronGeometry(1,0)
function spawnDustPuff(x,y,z,vx,vy,vz,size,ttl,opacity,tint=0xd8c5a0){
	let q=dustPuffs.find(d=>d.life<=0)
	if(!q){
		if(dustPuffs.length>=110)return
		const m=new T.Mesh(dustPuffGeo,new T.MeshBasicMaterial({color:tint,transparent:true,opacity:.4,depthWrite:false}))
		m.visible=false;scene.add(m)
		q={m,life:0,ttl:1,vx:0,vy:0,vz:0,size:.3,grow:.9,op:0.4,spin:0}
		dustPuffs.push(q)
	}
	q.m.visible=true;q.m.position.set(x,elevation(x,z)+y,z)
	q.m.material.color.setHex(tint)
	q.m.rotation.set(Math.random()*3,Math.random()*3,Math.random()*3)
	q.m.scale.setScalar(size)
	q.life=q.ttl=ttl;q.size=size;q.grow=.85+Math.random()*.7;q.op=opacity;q.vx=vx;q.vy=vy;q.vz=vz
	q.spin=(Math.random()-.5)*2.8
}
function updateDustPuffs(dt){
	for(const q of dustPuffs){
		if(q.life<=0)continue
		q.life-=dt
		if(q.life<=0){q.m.visible=false;continue}
		const u=1-q.life/q.ttl
		q.m.position.x+=q.vx*dt;q.m.position.y+=q.vy*dt;q.m.position.z+=q.vz*dt
		const drag=1-Math.min(.96,dt*2.1)
		q.vx*=drag;q.vz*=drag;q.vy=q.vy*drag+.1*dt
		q.m.scale.setScalar(q.size*(1+u*q.grow))
		q.m.material.opacity=q.op*(1-u)*(1-u*.35)
		q.m.rotation.y+=q.spin*dt
	}
}

const shieldBubble=new T.Mesh(
	new T.IcosahedronGeometry(2.15,1),
	new T.MeshBasicMaterial({color:0xd875ff,wireframe:true,transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending})
)
shieldBubble.visible=false
scene.add(shieldBubble)

const marker=hoop(scene,bright(0xffde66),0,.21,0,1.75,.042,true,36)
const spark=glow(scene,0xffab45,0,0,0,3)

// On-foot interaction circle drawn on the ground around the mech: step inside it to board the mech or repair it.
// Unit-radius meshes scaled to game.mechInteractRadius (a flat torus band + a translucent filled disc).
const mechRingMat=new T.MeshBasicMaterial({color:0x63fff0,transparent:true,opacity:.6,depthWrite:false})
const mechZoneMat=new T.MeshBasicMaterial({color:0x63fff0,transparent:true,opacity:.055,depthWrite:false})
const mechRing=hoop(scene,mechRingMat,0,.24,0,1,.016,true,72)
mechRing.castShadow=false;mechRing.receiveShadow=false;mechRing.renderOrder=3
const mechZone=new T.Mesh(new T.CircleGeometry(1,72),mechZoneMat)
mechZone.rotation.x=-PI/2
scene.add(mechZone)
mechZone.castShadow=false;mechZone.receiveShadow=false;mechZone.renderOrder=2
mechRing.visible=mechZone.visible=false

// New-game cinematic camera path: city -> alien stronghold -> trapped rooftop survivor -> Junkyard -> gameplay camera.
function cineSample(t,p){
	const base0=map.bases?.[0]||{x:0,z:0}
	const site=map.rescueSites?.[0]||{x:0,z:0,roofX:0,roofZ:0,roofY:2}
	const sx=site.roofX??site.x,sz=site.roofZ??site.z,sy=(site.roofY??2)+1.35
	const pitch=.71,tanHalf=Math.tan(FOV*PI/360),asp=innerWidth/Math.max(1,innerHeight)
	const vh=Math.max(12.2,10.6/asp),dist=vh/(2*tanHalf)
	const cfx=-sin*Math.cos(pitch),cfy=-Math.sin(pitch),cfz=-cos*Math.cos(pitch)
	const fp={x:p.x-cfx*dist,y:.85-cfy*dist,z:p.z-cfz*dist}
	const keys=[
		{t:0,   pos:{x:19,y:21,z:27},              target:{x:0,y:1.2,z:2}},
		{t:2.4, pos:{x:2,y:4.7,z:14},               target:{x:0,y:3.42,z:0}},
		{t:3.9, pos:{x:base0.x+22,y:13,z:base0.z+25}, target:{x:base0.x,y:2.6,z:base0.z}},
		{t:6.0, pos:{x:base0.x+10,y:7.4,z:base0.z+16}, target:{x:base0.x,y:2.8,z:base0.z}},
		{t:7.3, pos:{x:sx-16,y:sy+4.2,z:sz},   target:{x:sx,y:sy,z:sz}},
		{t:9.2, pos:{x:sx-7.5,y:sy+2.2,z:sz},  target:{x:sx,y:sy+.15,z:sz}},
		{t:10.6,pos:{x:home.x+17,y:19,z:home.z+24}, target:{x:home.x,y:1.2,z:home.z}},
		{t:13.4,pos:fp, target:{x:p.x,y:.85,z:p.z}},
		{t:cinematicTime,pos:fp,target:{x:p.x,y:.85,z:p.z}}
	]
	let i=0
	while(i<keys.length-2&&t>=keys[i+1].t)i++
	const a=keys[i],b=keys[i+1]
	const u=Math.max(0,Math.min(1,(t-a.t)/Math.max(.001,b.t-a.t)))
	const e=u*u*(3-2*u)
	const L=(A,B)=>A+(B-A)*e
	const x=L(a.target.x,b.target.x),z=L(a.target.z,b.target.z)
	const altitude=elevation(x,z)
	const travel=Math.hypot(b.target.x-a.target.x,b.target.z-a.target.z)
	const arc=travel>25?Math.sin(e*PI):0
	const lift=arc*Math.min(165,48+travel*.3)
	const basePx=L(a.pos.x,b.pos.x),basePz=L(a.pos.z,b.pos.z)
	// Pull overhead toward a bird's-eye view at the peak of each cross-island transition, then dive into the next shot.
	const px=basePx+(x+8-basePx)*arc*.55
	const pz=basePz+(z+14-basePz)*arc*.55
	return {
		pos:{x:px,y:L(a.pos.y,b.pos.y)+altitude+lift,z:pz},
		target:{x,y:L(a.target.y,b.target.y)+altitude,z},
		arc
	}
}

const v3=new T.Vector3(),rayOrigin=new T.Vector3(),rayDir=new T.Vector3()
const camForward=new T.Vector3(),camRight=new T.Vector3(),camUp=new T.Vector3()

export function project(x,y,z){
	v3.set(x,y+elevation(x,z),z).project(camera)
	return [(v3.x*.5+.5)*innerWidth,(.5-v3.y*.5)*innerHeight]
}
// Screen-space direction (dx right, dy down, unit length) toward a world point — robust even when the point is
// behind the camera (where project() would mirror the coordinates). Third value = behind the camera.
export function projectDir(x,y,z){
	v3.set(x,y+elevation(x,z),z).applyMatrix4(camera.matrixWorldInverse)
	const behind=v3.z>0
	const dx=v3.x,dy=-v3.y,len=Math.hypot(dx,dy)
	if(len<1e-3)return [0,behind?1:-1,behind]
	return [dx/len,dy/len,behind]
}

// Reuse the animated muzzle flash socket. The simulation may have moved or
// turned the mech since the last render, including while defending on foot.
const muzzlePoint=new T.Vector3()
export function gunMuzzle(side,gunId,base,yaw){
	const arm=hero.arms[side]
	if(arm.armWeaponId!==gunId||hero.root.scale.x!==.78)return null
	arm.tip.getWorldPosition(muzzlePoint)
	const x=muzzlePoint.x-hero.root.position.x,z=muzzlePoint.z-hero.root.position.z
	const delta=yaw-hero.root.rotation.y-hero.body.rotation.y
	const c=Math.cos(delta),s=Math.sin(delta)
	return {x:base.x+x*c+z*s,y:muzzlePoint.y,z:base.z+z*c-x*s}
}

export function aimAngle(p,mouse){
	for(const o of map.structures){
		if(o.dead||distance(o,p)>26)continue
		const [u,v]=project(o.x,.95,o.z)
		const top=project(o.x,o.top,o.z)[1]
		const edge=Math.abs(project(o.x+o.r*cos,.95,o.z-o.r*sin)[0]-u)
		if(Math.abs(mouse.x-u)<Math.max(18,edge)&&mouse.y>top&&mouse.y<v+10){
			return Math.atan2(o.x-p.x,o.z-p.z)
		}
	}
	const nx=(mouse.x/Math.max(1,innerWidth))*2-1
	const ny=1-(mouse.y/Math.max(1,innerHeight))*2
	rayOrigin.copy(camera.position)
	rayDir.set(nx,ny,.5).unproject(camera).sub(rayOrigin).normalize()
	if(Math.abs(rayDir.y)>1e-4){
		// Intersect the sight ray at chest height over the local hillside.
		let t=(elevation(p.x,p.z)+.95-rayOrigin.y)/rayDir.y
		for(let i=0;i<5;i++){
			const h=elevation(rayOrigin.x+rayDir.x*t,rayOrigin.z+rayDir.z*t)
			t=(h+.95-rayOrigin.y)/rayDir.y
		}
		if(t>0){
			const tx=rayOrigin.x+rayDir.x*t,tz=rayOrigin.z+rayDir.z*t
			return Math.atan2(tx-p.x,tz-p.z)
		}
	}
	const [x,y]=project(p.x,.95,p.z)
	const dx=mouse.x-x,dy=(mouse.y-y)/-Math.sin(camera.rotation.x)
	return Math.atan2(dx*cos+dy*sin,dy*cos-dx*sin)
}

export function effect(type,data){
	if(type==='shake'||type==='fire')shake=Math.max(data.strength,shake)
	if(type==='fire'){
		const side=data.armSide??1
		kicks[side]=1
	}
	if(type==='punch'){
		punchFlashes[data.armSide??1]=1
	}
	if(type==='hurt'){shake=.22;flash=.28}
	if((type==='unloadFlow'||type==='scavengeFlow')&&data?.items?.length){
		// Spawn 3D resource models: unloading arcs out of the mech into the STORAGE container,
		// scavenging arcs the salvaged parts from the wreck into the mech!
		const toMech=type==='scavengeFlow',spread=Math.max(.55,(data.from?.r||1)*.95)
		data.items.forEach((kind,idx)=>{
			const meshObj=createPartLoot(kind)
			meshObj.visible=false
			meshObj.scale.setScalar(.88)
			const from=data.from||home
			flyingFlows.push({
				m:meshObj,toMech,peerId:data.peerId||null,
				delay:idx*(toMech?.06:.065),
				progress:0,
				sx:from.x+(Math.random()-.5)*(toMech?spread:.45),
				sz:from.z+(Math.random()-.5)*(toMech?spread:.45),
				sy:elevation(from.x,from.z)+.62+Math.random()*.55,
				tx:storageBin.x+(Math.random()-.5)*.7,
				tz:storageBin.z+(Math.random()-.5)*1.4,
				ox:(Math.random()-.5)*.55,
				oz:(Math.random()-.5)*.55,
				arc:Math.random()*.5,
				color:toMech?(materials[kind]?.color??0xffcf58):0xffcf58,
				spinX:(Math.random()-.5)*9,
				spinY:4+Math.random()*6,
			})
		})
	}
	if(type==='burst'){
		for(let i=0;i<data.n;i++){
			let m=particles.find(q=>!q.visible)
			if(!m){
				if(particles.length>=120)break
				m=box(scene,bright(0xffffff),0,0,0,.1,.1,.1)
				m.castShadow=false;particles.push(m)
			}
			m.visible=true
			m.material=bright(data.color)
			m.position.set(data.x,elevation(data.x,data.z)+.73+Math.random()*.56,data.z)
			const a=Math.random()*TAU,vel=1+Math.random()*4.2
			m.userData={dx:Math.sin(a)*vel,dz:Math.cos(a)*vel,v:Math.random()*5,ttl:.19+Math.random()*.37}
		}
		if(data.n>7){
			spark.material.color.setHex(data.color)
			spark.position.set(data.x,elevation(data.x,data.z)+1,data.z)
			hitLight.color.setHex(data.color)
			hitLight.position.copy(spark.position)
			hitLight.intensity=8.5
		}
	}
	if(type==='dust'){
		// Ground dust kicked up by the mech: footfalls, wheel-strut quadruped, tank tracks, hover skirt.
		const kind=data.kind,h=data.heading||0
		const fx=Math.sin(h),fz=Math.cos(h),rx=Math.cos(h),rz=-Math.sin(h)
		if(kind===2){
			// Tank tracks: twin rooster-tails of dust rolling out behind both treads.
			const power=data.sprint?1.5:1
			for(const s of [-1,1]){
				const bx=data.x+rx*s*.62-fx*frac(.7,1.15),bz=data.z+rz*s*.62-fz*frac(.7,1.15)
				spawnDustPuff(bx,frac(.12,.26),bz,(-fx*frac(.5,1.1)+rx*s*.3)*power,frac(.22,.5),(-fz*frac(.5,1.1)+rz*s*.3)*power,frac(.26,.42),frac(.6,1.0),.34)
			}
		}else if(kind===1){
			// Quadruped wheel-struts: small puffs from the wheel contact points.
			for(const s of [-1,1]){
				const bx=data.x+rx*s*.66+fx*frac(-.5,-.2),bz=data.z+rz*s*.66+fz*frac(-.5,-.2)
				spawnDustPuff(bx,frac(.08,.18),bz,rx*s*.25-fx*.35,frac(.18,.4),rz*s*.25-fz*.35,frac(.2,.34),frac(.45,.75),.3)
			}
		}else if(kind===4){
			// Hover skirt: dust blown outward from under the mech.
			for(let i=0;i<3;i++){
				const a=Math.random()*TAU,dx=Math.sin(a),dz=Math.cos(a),r=frac(.9,1.5)
				spawnDustPuff(data.x+dx*r,frac(.08,.2),data.z+dz*r,dx*frac(1.6,2.8),frac(.1,.28),dz*frac(1.6,2.8),frac(.2,.34),frac(.45,.75),.28)
			}
		}else{
			// Bipedal / crawler footfall: one puff at the planted foot, pushed forward/outward a little.
			spawnDustPuff(data.x+rx*frac(-.14,.14),frac(.08,.2),data.z+rz*frac(-.14,.14),fx*frac(.25,.7)+rx*frac(-.35,.35),frac(.2,.45),fz*frac(.25,.7)+rz*frac(-.35,.35),frac(.22,.36),frac(.5,.8),.33)
			if(Math.random()<.6)spawnDustPuff(data.x+rx*frac(-.24,.24),frac(.06,.16),data.z+rz*frac(-.24,.24),-fx*frac(.1,.5),frac(.12,.3),-fz*frac(.1,.5),frac(.16,.26),frac(.4,.65),.24)
		}
	}
	if(type==='explosion'){
		// Missile impact: fireball flash + outward smoke/dust ring + sparks (violet lightning if Arc warheads!).
		const R=data.radius||4.6,arc=!!data.arc
		shake=Math.max(shake,arc?.42:.36)
		spark.material.color.setHex(arc?0xd87aff:0xffb347)
		spark.position.set(data.x,elevation(data.x,data.z)+1.1,data.z)
		hitLight.color.setHex(arc?0xcf6bff:0xffb347)
		hitLight.position.copy(spark.position)
		hitLight.intensity=arc?18:14
		for(let i=0;i<14;i++){
			const a=i/14*TAU+Math.random()*.3,d=R*frac(.12,.85)
			spawnDustPuff(data.x+Math.sin(a)*d,frac(.15,.5),data.z+Math.cos(a)*d,Math.sin(a)*frac(1.8,4.2),frac(.5,1.8),Math.cos(a)*frac(1.8,4.2),frac(.4,.8),frac(.7,1.25),i%3===0?.5:.36,i%3===0?0xffb347:0xbfae92)
		}
		for(let i=0;i<10;i++){
			let m=particles.find(q=>!q.visible)
			if(!m){if(particles.length>=120)break;m=box(scene,bright(0xffffff),0,0,0,.1,.1,.1);m.castShadow=false;particles.push(m)}
			m.visible=true;m.material=bright(i%2?0xffb347:0xff6a2a)
			m.position.set(data.x,elevation(data.x,data.z)+.8+Math.random()*.8,data.z)
			const a=Math.random()*TAU,vel=3+Math.random()*7
			m.userData={dx:Math.sin(a)*vel,dz:Math.cos(a)*vel,v:2.5+Math.random()*6,ttl:.35+Math.random()*.45}
		}
	}
}

function updateUnloadFlows(dt,p,game){
	for(let i=flyingFlows.length-1;i>=0;i--){
		const f=flyingFlows[i]
		if(f.delay>0){
			f.delay-=dt
			continue
		}
		f.m.visible=true
		f.progress+=dt*(f.toMech?1.9:1.55)
		const u=Math.min(1,f.progress)
		if(f.toMech){
			// Scavenged parts arc from the wreck into the moving mech (local or co-op partner).
			const dst=f.peerId?game?.peers?.get(f.peerId):p
			const bx=dst?(dst.rx??dst.x):f.sx,bz=dst?(dst.rz??dst.z):f.sz
			const tx=bx+f.ox,tz=bz+f.oz
			f.m.position.set(f.sx+(tx-f.sx)*u,f.sy*(1-u)+(1.42+elevation(tx,tz))*u+Math.sin(u*PI)*(1.45+f.arc),f.sz+(tz-f.sz)*u)
			f.m.rotation.x+=dt*f.spinX
			f.m.rotation.y+=dt*f.spinY
			f.m.scale.setScalar(.88-.3*u)
			if(f.progress>=1){
				f.m.removeFromParent()
				effect('burst',{x:bx,z:bz,color:f.color,n:3})
				flyingFlows.splice(i,1)
			}
			continue
		}
		const x=f.sx+(f.tx-f.sx)*u
		const z=f.sz+(f.tz-f.sz)*u
		const baseBinY=elevation(storageBin.x,storageBin.z)
		const y=(baseBinY+1.95)*(1-u)+(baseBinY+storageBin.y)*u+Math.sin(u*PI)*2.25
		f.m.position.set(x,y,z)
		f.m.rotation.x+=dt*f.spinX
		f.m.rotation.y+=dt*f.spinY
		f.m.scale.setScalar(.92-.22*u)
		if(f.progress>=1){
			f.m.removeFromParent()
			effect('burst',{x:f.tx,z:f.tz,color:0xffcf58,n:4})
			flyingFlows.splice(i,1)
		}
	}
}

function retire(model){
	model.root.removeFromParent()
	const meshes=new Set()
	model.root.traverse(m=>{
		if(m.userData.fixed&&!m.userData.shared)meshes.add(m.geometry)
		if(m.material?.map)m.material.dispose()
		if(m.isInstancedMesh)m.dispose()
	})
	for(const geometry of meshes)geometry.dispose()
}

function switchModel(key,arms,levels,legs,chassis,mods){
	if(lastModel===key)return
	hero.root.visible=false
	if(!heroCache.has(key))heroCache.set(key,mech(scene,arms,levels,legs,chassis,mods))
	lastModel=key
	hero=heroCache.get(key)
	hero.root.visible=true
	hero.leftArm.tip.add(lightL,muzzleL)
	hero.rightArm.tip.add(lightR,muzzleR)
	if(key!=='intro'){
		heroCache.delete(key)
		heroCache.set(key,hero)
		if(heroCache.size>9){
			const stale=[...heroCache.keys()][1]
			retire(heroCache.get(stale))
			heroCache.delete(stale)
		}
	}
	lightL.color.set(hero.leftArm.color)
	muzzleL.material.color.set(hero.leftArm.color)
	lightR.color.set(hero.rightArm.color)
	muzzleR.material.color.set(hero.rightArm.color)
}

// Flamethrower puffs: additive fireballs that grow, drift and fade over their short life.
const flameShotPool=[]
const flameShotGeo=new T.IcosahedronGeometry(.5,1)
function createFlameShot(){
	const g=group(scene)
	const outer=new T.Mesh(flameShotGeo,new T.MeshBasicMaterial({color:0xff7a1e,transparent:true,opacity:.6,depthWrite:false,blending:T.AdditiveBlending}))
	const inner=new T.Mesh(flameShotGeo,new T.MeshBasicMaterial({color:0xffd35a,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending}))
	inner.position.z=.08
	outer.frustumCulled=inner.frustumCulled=false
	g.add(outer,inner);g.visible=false
	return {g,outer,inner}
}
// Missile salvo visuals: launch upward, arc over, then dive onto the target point (matches the simulation flight time).
const missilePool=[]
function createMissileVisual(){
	const g=new T.Group()
	g.rotation.order='YXZ'
	const mat=(c)=>new T.MeshStandardMaterial({color:c,roughness:.36,metalness:.48,flatShading:false})
	const body=new T.Mesh(new T.CylinderGeometry(.075,.075,.56,16),mat(0xc3ccd6));body.rotation.x=Math.PI/2
	const nose=new T.Mesh(new T.CylinderGeometry(.016,.078,.26,16),mat(0xd8442f));nose.rotation.x=Math.PI/2;nose.position.z=.4
	const fins=new T.Mesh(new T.CylinderGeometry(.165,.15,.2,4),mat(0x5c6672));fins.rotation.x=Math.PI/2;fins.position.z=-.24
	g.add(body,nose,fins)
	const flame=glow(g,0xffb347,0,0,-.44,1.5,.9)
	g.userData.flame=flame
	g.visible=false
	scene.add(g)
	return g
}
function missilePoint(m,u){
	u=Math.max(0,Math.min(1,u))
	if(u<.3){
		const k=u/.3
		return {x:m.sx,y:2.2+(m.peak-2.2)*(k*k*(3-2*k)),z:m.sz}
	}
	if(u<.62){
		const k=(u-.3)/.32,hu=.06*k
		return {x:m.sx+(m.tx-m.sx)*hu,y:m.peak+Math.sin(k*Math.PI)*.85,z:m.sz+(m.tz-m.sz)*hu}
	}
	const k=(u-.62)/.38,hu=.06+.94*Math.pow(k,1.6)
	return {x:m.sx+(m.tx-m.sx)*hu,y:Math.max(0,m.peak*(1-k*k)*(1-.15*k)),z:m.sz+(m.tz-m.sz)*hu}
}
function updateMissiles(game,show,dt){
	let n=0
	if(show)for(const m of (game.missiles||[])){
		if(m.delay>0)continue
		const u=Math.max(0,Math.min(1,m.age/m.flight))
		const g=missilePool[n]??(missilePool[n]=createMissileVisual())
		n++
		const a=missilePoint(m,u-.03),b=missilePoint(m,u+.008)
		g.visible=true
		g.position.set(b.x,b.y+elevation(b.x,b.z),b.z)
		const vx=b.x-a.x,vy=b.y-a.y,vz=b.z-a.z
		g.rotation.y=Math.atan2(vx,vz)
		g.rotation.x=-Math.atan2(vy,Math.hypot(vx,vz))
		if(g.userData.flame)g.userData.flame.scale.setScalar(1.15+.35*Math.sin(u*80+m.id.length))
		// Thin smoke trail behind the diving missile.
		if(u>.28&&Math.random()<dt*28)spawnDustPuff(b.x,b.y-.05,b.z,frac(-.3,.3),frac(.1,.4),frac(-.3,.3),frac(.14,.22),frac(.35,.6),.26,0xcfc8bc)
	}
	for(let i=n;i<missilePool.length;i++)missilePool[i].visible=false
}

function updateObjects(game,show,t,dt,radius,focus){
	const {p}=game
	const ref=focus||p
	const counts=[0,0,0,0],infusedCounts=[0,0,0,0]
	if(show)for(const e of game.enemies){
		if(e.dead||distance(ref,e)>radius)continue
		const crystal=dropsCrystal(e)
		const pool=crystal?infusedEnemies:enemies
		const count=crystal?infusedCounts:counts
		const bin=pool[e.k],i=count[e.k]++
		const m=bin[i]??(bin[i]=alien(scene,e.k,crystal))
		m.root.visible=true
		m.root.position.set(e.x,elevation(e.x,e.z)+.038,e.z)
		m.root.rotation.y=e.yaw
		m.root.scale.setScalar(e.boss?1.45:1)
		poseAlien(m,e.t,e.gait??.25,e.flash>0||(e.burn||0)>0,e.charge)
	}
	for(let k=0;k<4;k++){
		for(let j=counts[k];j<enemies[k].length;j++)enemies[k][j].root.visible=false
		for(let j=infusedCounts[k];j<infusedEnemies[k].length;j++)infusedEnemies[k][j].root.visible=false
	}

	let i=0,fIdx=0
	if(show)for(const o of game.shots){
		if(o.flame){
			const fp=flameShotPool[fIdx]??(flameShotPool[fIdx]=createFlameShot())
			fIdx++
			const total=Math.max(.05,o.maxLife??(o.life+.0001))
			const u=clamp(1-o.life/total,0,1)
			const sz=(.24+.69*u)*(.88+.16*Math.sin((o.x+o.z)*2.7+o.age*21))
			fp.g.visible=true
			fp.g.position.set(o.x,o.y??(elevation(o.x,o.z)+.92),o.z)
			fp.g.rotation.set(-Math.atan2(o.dy||0,Math.hypot(o.dx,o.dz)),o.angle,o.age*4+o.angle,'YXZ')
			fp.g.scale.set(sz,sz,Math.min(1.6+u,.32+o.age*32))
			fp.outer.material.color.setHex(o.color)
			fp.outer.material.opacity=.5*(1-.42*u)
			fp.inner.material.color.setHex(o.energy?0xfbe5ff:0xfff0a6)
			fp.inner.material.opacity=.82*(1-.55*u)
			fp.inner.scale.setScalar(.62+.2*Math.sin(o.age*31+o.z))
			continue
		}
		const g=bullets[i]??(bullets[i]=createBullet())
		i++
		g.visible=true;g.rotation.set(-Math.atan2(o.dy||0,Math.hypot(o.dx,o.dz)),o.angle,0,'YXZ')
		if(o.footShot||o.turretShot){
			// Player pistol rounds & roof-turret rounds are already in world space at hand/turret height.
			const h=o.turretShot?2.86:1.02
			g.position.set(o.x,elevation(o.x,o.z)+h,o.z)
			g.scale.set(o.turretShot?.5:.56,o.turretShot?.5:.56,o.turretShot?.7:.72)
		}else{
			g.position.set(o.x,o.y??(elevation(o.x,o.z)+.91),o.z)
			g.scale.set(o.friendly?(o.energy?.96:.78):1.32,o.friendly?.88:1.32,o.friendly?(o.energy?1.18:1.05):1.32)
		}
		if(o.arc&&!g.arc){
			g.arc=group(g)
			for(const s of [-1,1])pipe(g.arc,bright(s===1?0xfdeaff:0xb044ff),[
				[0,0,0],[s*.21,.07,-.48],[-s*.16,-.08,-.74],[s*.18,0,-1.17],[0,0,-1.74]
			],.044)
		}
		if(g.arc){g.arc.visible=!!o.arc;g.arc.rotation.z=o.age*34}
		g.children[0].material=bright(o.color)
		g.children[1].material=bright(o.energy?0xfbe5ff:0xfffbe1)
		g.children[2].material.color.set(o.color)
	}
	while(i<bullets.length)bullets[i++].visible=false
	while(fIdx<flameShotPool.length)flameShotPool[fIdx++].g.visible=false

	const poolCounts={metal:0,wood:0,wires:0,glass:0,battery:0,gas:0}
	let cIdx=0
	if(show)for(const o of game.loot){
		if(distance(o,p)>radius)continue
		if(o.type==='crystal'){
			const c=crystals[cIdx]??(crystals[cIdx]=crystalDrop(scene))
			cIdx++
			c.g.visible=true
			c.g.position.set(o.x,elevation(o.x,o.z),o.z)
			c.step(t,o.x*1.7+o.z)
		}else{
			const key=lootPools[o.type]?o.type:'metal'
			const bin=lootPools[key],idx=poolCounts[key]++
			const g=bin[idx]??(bin[idx]=createPartLoot(key))
			g.visible=true
			g.position.set(o.x,elevation(o.x,o.z)+.31+.06*Math.sin(t*3.1+o.x),o.z)
			g.rotation.y=o.z+t*.85
		}
	}
	for(const [key,bin] of Object.entries(lootPools)){
		for(let k=poolCounts[key];k<bin.length;k++)bin[k].visible=false
	}
	while(cIdx<crystals.length)crystals[cIdx++].g.visible=false

	for(const m of particles){
		if(!m.visible)continue
		const q=m.userData
		q.ttl-=dt
		q.v-=16*dt
		m.rotation.x+=dt*6;m.rotation.z+=dt*8
		m.position.x+=q.dx*dt;m.position.y+=q.v*dt;m.position.z+=q.dz*dt
		m.scale.setScalar(Math.min(.185,q.ttl*.68))
		if(!show||q.ttl<=0||m.position.y<elevation(m.position.x,m.position.z)+.02)m.visible=false
	}
}

function createBullet(){
	const g=group(scene)
	ball(g,bright(0xffd475),0,0,-.21,.12,.11,.48,8)
	ball(g,bright(0xfffbe1),0,.016,0,.095,.1,.27,8)
	glow(g,0xffd475,0,0,0,1.12)
	return g
}

function createPartLoot(kind){
	const g=group(scene)
	if(kind==='gas'){
		salvaged(g,'jerry_can_with_nozzle',0,-.24,0,.86,.3)
		glow(g,0xff5238,0,.1,0,1.28,.55)
		return g
	}
	if(kind==='wood'){
		cyl(g,0x9e6438,-.12,-.04,0,.11,.74,.11,7).rotation.set(PI*.5,.22,.1)
		cyl(g,0xbc7e49,.12,-.02,.04,.10,.72,.10,7).rotation.set(PI*.5,-.28,-.08)
		box(g,0xd49b62,0,.11,0,.66,.09,.22).rotation.set(.1,.45,.08)
		bake(g)
		glow(g,0xd48b48,0,.06,0,1.12,.42)
		return g
	}
	if(kind==='wires'){
		cyl(g,0x48444c,0,.02,0,.22,.28,.22,10)
		cyl(g,0xe67335,0,.02,0,.19,.21,.19,10)
		for(const h of [-.11,.15])cyl(g,0x8a8278,0,h,0,.25,.04,.25,10)
		hoop(g,0xd9412c,.1,.08,.08,.22,.032,true,12)
		hoop(g,0x3f8ac4,-.08,.05,-.06,.2,.028,false,12)
		bake(g)
		glow(g,0xf57c3c,0,.06,0,1.18,.48)
		return g
	}
	if(kind==='glass'){
		box(g,0x82ebff,-.06,.04,0,.54,.36,.05).rotation.set(.35,.4,-.2)
		box(g,0xc9f9ff,.12,.08,.08,.42,.28,.045).rotation.set(-.28,-.5,.32)
		disc(g,0x5fd4eb,0,-.05,-.1,.18,.06,10)
		bake(g)
		glow(g,0x78ecff,0,.07,0,1.24,.56)
		return g
	}
	if(kind==='battery'){
		box(g,0x2a2d36,0,0,0,.54,.36,.36,.03)
		box(g,0xdfad2c,0,.15,0,.56,.08,.38,.02)
		cyl(g,0xd93829,.15,.24,.08,.055,.11,.055,8)
		cyl(g,0xc4c9cc,-.15,.24,.08,.055,.11,.055,8)
		bake(g)
		glow(g,0xa8f244,0,.08,0,1.22,.52)
		return g
	}
	box(g,0x646e78,0,-.08,0,.7,.15,.44,.03).rotation.y=-.4
	box(g,0xd98636,-.1,.06,0,.4,.12,.62,.02).rotation.set(.16,.34,-.22)
	box(g,0xbcc2be,.1,.13,.01,.58,.09,.24).rotation.set(.26,-.38,.66)
	bake(g)
	glow(g,0xffb238,0,.07,0,1.18,.44)
	return g
}

const daylight=new T.Color(0xffe0b2),moon=new T.Color(0x889cff)
const daySky=new T.Color(0xdbe7fa),nightSky=new T.Color(0x6e80c4)
const dayGround=new T.Color(0x988370),nightGround=new T.Color(0x52416a)

function bayBounds(rig){
	if(rig.bayBounds)return rig.bayBounds
	rig.root.position.set(0,0,0)
	rig.root.rotation.set(0,0,0)
	rig.root.scale.setScalar(1)
	rig.poseArms?.(0,0,0,0,0,0,0,0)
	rig.root.updateWorldMatrix(true,true)
	const inverse=rig.root.matrixWorld.clone().invert(),local=new T.Matrix4()
	let sq=1.8**2,minY=0,maxY=3.2
	rig.root.traverse(obj=>{
		if(!obj.isMesh||obj.material.map||obj.material.side===T.BackSide)return
		if(obj.isInstancedMesh){
			const inst=new T.Matrix4(),attr=obj.geometry.attributes.position
			for(let n=0;n<obj.count;n++){
				obj.getMatrixAt(n,inst)
				local.multiplyMatrices(inverse,obj.matrixWorld).multiply(inst)
				for(let i=0;i<attr.count;i++){
					v3.fromBufferAttribute(attr,i).applyMatrix4(local)
					sq=Math.max(sq,v3.x*v3.x+v3.z*v3.z)
					minY=Math.min(minY,v3.y);maxY=Math.max(maxY,v3.y)
				}
			}
			return
		}
		local.multiplyMatrices(inverse,obj.matrixWorld)
		const attr=obj.geometry.attributes.position
		for(let i=0;i<attr.count;i++){
			v3.fromBufferAttribute(attr,i).applyMatrix4(local)
			sq=Math.max(sq,v3.x*v3.x+v3.z*v3.z)
			minY=Math.min(minY,v3.y);maxY=Math.max(maxY,v3.y)
		}
	})
	rig.bayBounds={r:Math.sqrt(sq),minY,maxY}
	return rig.bayBounds
}

let W=0,H=0
export function render(game,mode,t,dt,preview=0){
	const {p}=game
	const menu=mode==='title'||mode==='help'
	const shop=['build','garage','weapons','legs','chassis','infuse'].includes(mode)
	const run=!menu&&!shop
	const aspect=innerWidth/Math.max(1,innerHeight)
	const narrow=aspect<=.88

	const legs=mode==='legs'?preview:p.legs
	const chassis=mode==='chassis'?preview:p.chassis

	// Determine arm weapons (including live preview on the selected arm in the Workshop Guns tab!)
	let arms=mode==='build'?[-1,-1]:[p.arms[0],p.arms[1]]
	if(mode==='weapons'){
		const slot=game.selectedArm??1
		arms=[p.arms[0],p.arms[1]]
		arms[slot]=preview>=0&&preview<guns.length?preview:-1
	}

	let levels=p.levels,shownMods=p.equippedMods
	if(shop){
		const equippedMods=[...p.equippedMods]
		if(mode==='garage'&&modules[preview])equippedMods.push(modules[preview].key)
		shownMods=compatibleModules({...p,arms,legs,chassis,equippedMods})
		levels=moduleLevels(shownMods)
	}

	const previewKey=mode==='infuse'?infusions[preview]?.key:null
	const hasCore=!!(p.infusions.weapon||previewKey==='weapon')
	const mods={
		core:hasCore?1:0,
		weapon:(previewKey==='weapon'||(p.infusions.weapon&&p.energy))?1:0,
		drive:shownMods.includes('boost')&&(p.infusions.drive||previewKey==='drive')?1:0,
		// Shield reactor visuals now come from the equipped Flux shield emitter module (or its preview/infusion unlock preview).
		shield:(shownMods.includes('shield')||previewKey==='shield')?1:0,
		modules:shownMods,
		// In co-op the LOCAL player's own mech is tinted with the same colour every peer sees for them (including in workshop).
		tint:!menu&&game.coopTint!=null?game.coopTint:undefined,
	}
	const modelKey=menu?'intro':[arms[0],arms[1],legs,chassis,...Object.values(levels),mods.core,mods.weapon,mods.drive,mods.shield,[...shownMods].sort().join(','),mods.tint??''].join(':')
	switchModel(modelKey,arms,levels,legs,chassis,mods)

	if(innerWidth!==W||innerHeight!==H){
		W=innerWidth;H=innerHeight
		renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt(2600000/Math.max(1,W*H)),2))
		renderer.setSize(W,H)
	}

	const buildMode=mode==='build'
	const bounds=shop?bayBounds(buildMode?playerModel:hero):null
	const scale=menu?1.06:shop?1.05:.78
	hero.root.scale.setScalar(scale)
	const cine=run&&p.cinematic>0?cineSample(p.cinematic,p):null
	const at=cine?{x:cine.target.x,z:cine.target.z}:(shop?home:run?p:origin),night=menu?0:game.night
	// On-foot in the open world: the camera follows the survivor (at = p) while the mech stands/follows at its own spot.
	const outerFoot=run&&p.onFoot&&!!p.hasMech
	const heroAt=outerFoot?{x:p.mechX,z:p.mechZ}:at
	const heroHeading=outerFoot?p.mechHeading:p.heading
	const heroYaw=outerFoot?p.mechYaw:p.yaw
	const heroGait=outerFoot?p.mechGait:p.gait
	const heroWalk=outerFoot?p.mechWalk:p.walk
	const onWalk=run&&Math.min(Math.abs(heroAt.x),Math.abs(heroAt.z))>4.41&&Math.max(Math.abs(heroAt.x),Math.abs(heroAt.z))<15.4&&Math.min(Math.abs(heroAt.x),Math.abs(heroAt.z))<7.7
	const padHeight=shop?.149:run?.149*clamp((2.89-distance(heroAt,home))/.33,0,1):0
	const basePosY=elevation(heroAt.x,heroAt.z)+(onWalk?.198:.036+padHeight)
	hero.root.position.set(heroAt.x,basePosY,heroAt.z)
	hero.root.rotation.y=menu?yaw+.45+.042*Math.sin(t*.72):shop?yaw+.08+(game.previewYaw||0):heroHeading
	followSlope(hero.root,heroAt.x,heroAt.z,1.25)
	const montage=run&&p.montage>0?Math.min(1,p.montage/mechBuildTime):0
	const montageStep=montage>0?Math.min(11,Math.floor(p.montage/.27)):0
	const montageStage=montage>0?Math.floor(montageStep/4):-1
	if(montage>0){
		hero.root.position.set(home.x,basePosY,home.z)
		hero.root.rotation.y=.5
		hero.root.scale.setScalar(scale)
	}

	const demo=mode==='legs'
	const gait=run?heroGait:demo?1:0
	const walkDist=run?heroWalk/scale:demo?t*1.85:0
	hero.body.position.y=hero.base.pose(walkDist,gait,run?heroHeading:0)+(shop?0:Math.sin(t*2.1)*.017)

	// Pose lumbering swinging & punching arms + bipedal torso weight sway!
	const punchTwist=hero.poseArms
		?hero.poseArms(walkDist,gait,legs,run?p.punchAnim[0]:0,run?p.punchAnim[1]:0,kicks[0],kicks[1],shop?0:t)
		:0
	// While actively aiming (mouse cursor / aim stick) the torso keeps tracking the aim direction even during scavenging.
	const scavYaw=run&&p.scavengeTarget&&!p.aiming?Math.atan2(p.scavengeTarget.x-p.x,p.scavengeTarget.z-p.z):heroYaw
	const bodyYaw=run?(outerFoot?heroYaw:scavYaw)-heroHeading:0
	hero.body.rotation.y=bodyYaw+punchTwist
	hero.body.rotation.z=run||demo?(hero.base.roll||0):0
	// Roof sentry turret tracks aliens independently of the hull.
	if(hero.turret){
		let ta=(p.turretAim||0)-(heroHeading+hero.body.rotation.y)
		ta=Math.atan2(Math.sin(ta),Math.cos(ta))
		hero.turret.rotation.y=run?ta:0
	}

	// Stop-motion assembly: fixed camera, legs first -> body/cab -> arms, snapped in 12 discrete beats.
	const armBaseYL=hero.leftArm.baseY??1.56,armBaseYR=hero.rightArm.baseY??1.56
	hero.body.visible=true
	hero.leftArm.pivot.visible=true;hero.rightArm.pivot.visible=true
	hero.leftArm.pivot.position.y=armBaseYL;hero.rightArm.pivot.position.y=armBaseYR
	if(montage>0){
		const local=montageStep%4
		hero.body.rotation.y=0;hero.body.rotation.z=0
		if(montageStage===0){
			// Legs only: lower chassis rises into place over four snaps.
			hero.body.visible=false
			hero.root.position.y=basePosY-[.5,.32,.14,0][local]*.24
			hero.root.scale.setScalar(scale*(.82+.18*(local+1)/4))
		}else if(montageStage===1){
			// Body drops onto the legs in four stop-motion steps; arms not fitted yet.
			hero.body.position.y+=[.74,.44,.19,0][local]
			hero.leftArm.pivot.visible=false;hero.rightArm.pivot.visible=false
		}else{
			// Left arm lowers first, then right arm, then both lock in at shoulder height.
			hero.leftArm.pivot.position.y=armBaseYL+[.55,.16,0,0][local]
			hero.rightArm.pivot.position.y=armBaseYR+[.55,.44,.16,0][local]
			if(local===0)hero.rightArm.pivot.visible=false
		}
	}

	const pitch=menu?.58:shop?.36:.71
	camera.fov=FOV
	camera.aspect=aspect
	camera.rotation.set(-pitch,yaw,0,'YXZ')
	camera.updateProjectionMatrix()

	const tanHalf=Math.tan(FOV*PI/360)
	camForward.set(-sin*Math.cos(pitch),-Math.sin(pitch),-cos*Math.cos(pitch))
	camRight.set(cos,0,-sin)
	camUp.crossVectors(camRight,camForward).normalize()

	let visibleHeight=21
	if(shop){
		const compact=innerWidth<=720||innerHeight<=530
		const panelW=innerWidth<=620?innerWidth*.5:Math.min(innerWidth*.44,620)
		const bay=narrow?1:Math.max(.36,1-panelW/innerWidth-.045)
		const b=bounds||bayBounds(hero)
		const rh=b.r*scale,rv=.5*(b.maxY-b.minY)*scale
		const centerY=basePosY+.5*(b.minY+b.maxY)*scale
		const extentY=rv*Math.cos(pitch)+rh*Math.sin(pitch)
		const maxDepth=rh*Math.cos(pitch)+rv*Math.sin(pitch)
		// Fill the free bay area: the mech now uses the full left viewport height/width instead of half of it.
		const availNdcW=narrow?.86:Math.max(.3,bay-.03)
		const availNdcH=narrow?.34:.88
		const dist=maxDepth+Math.max(
			(rh*1.03)/(tanHalf*aspect*availNdcW),
			(extentY*1.03)/(tanHalf*availNdcH)
		)
		const ndcX=narrow?0:2*(bay*.5)-1
		const ndcY=narrow?(1-2*.215):0
		const shiftRight=-ndcX*dist*tanHalf*aspect
		const shiftUp=-ndcY*dist*tanHalf
		camera.position.set(at.x,centerY,at.z)
			.addScaledVector(camForward,-dist)
			.addScaledVector(camRight,shiftRight)
			.addScaledVector(camUp,shiftUp)
		visibleHeight=2*dist*tanHalf
	}else{
		visibleHeight=menu?Math.max(14.5,13.2/aspect):run&&p.onFoot?Math.max(12.2,10.6/aspect):Math.max(19.8,17.4/aspect)
		const dist=visibleHeight/(2*tanHalf)
		const targetY=run?elevation(at.x,at.z)+(p.onFoot?.85:1.15):2.25
		const s=run?shake:0
		camera.position.set(at.x+s*(Math.random()-.5),targetY+s*(Math.random()-.5),at.z+s*(Math.random()-.5))
			.addScaledVector(camForward,-dist)
	}
	// Mech-building montage: camera stays locked on the Junkyard pad (relative to ground elevation) while the rig snaps together.
	if(montage>0){
		const gy=elevation(home.x,home.z)
		camera.position.set(home.x+3.5,gy+4.9,home.z+9.3)
		camera.lookAt(home.x,gy+1.42,home.z)
	}
	// New-game cinematic fly-through.
	if(cine){
		const dx=cine.pos.x-cine.target.x,dy=cine.pos.y-cine.target.y,dz=cine.pos.z-cine.target.z
		visibleHeight=Math.max(26,Math.hypot(dx,dy,dz)*2.7)
		camera.position.set(cine.pos.x,cine.pos.y,cine.pos.z)
		camera.lookAt(cine.target.x,cine.target.y,cine.target.z)
	}
	camera.updateMatrixWorld()

	sky.position.copy(camera.position);sky.material.uniforms.night.value=night;sky.material.uniforms.time.value=t
	if(scene.environment)scene.environmentIntensity=.85-night*.62
	scene.background.copy(dayFog).lerp(nightFog,night)
	scene.fog.color.copy(scene.background)
	scene.fog.near=cine?(135+(cine.arc||0)*120):shop?95:95
	scene.fog.far=cine?(360+(cine.arc||0)*160):shop?260:275

	const altitude=elevation(at.x,at.z)
	const cineArc=cine?(cine.arc||0):0
	const shadowHalf=cine?Math.round(48+cineArc*125):28
	if(sun.shadow.camera.right!==shadowHalf){
		Object.assign(sun.shadow.camera,{left:-shadowHalf,right:shadowHalf,top:shadowHalf,bottom:-shadowHalf,far:120+shadowHalf*1.8})
		sun.shadow.camera.updateProjectionMatrix()
	}
	const sunScale=1+cineArc*2.4
	sun.position.set(at.x+20*sunScale,29*sunScale+altitude,at.z-25*sunScale)
	sun.target.position.set(at.x,altitude,at.z)
	sun.color.copy(daylight).lerp(moon,night)
	ambient.color.copy(daySky).lerp(nightSky,night)
	ambient.groundColor.copy(dayGround).lerp(nightGround,night)
	ambient.intensity=1.52-night*.18
	sun.intensity=3.45-night*2.35
	fill.intensity=.52-.4*night
	// Twin headlights: only light up when the Twin headlights module is equipped on the mech at night (driving or parked).
	const beamOn=run&&(!p.onFoot||p.hasMech)&&!(p.montage>0)&&!(p.cinematic>0)&&shownMods.includes('headlights')&&night>.02
	const beamAt=outerFoot?{x:p.mechX,z:p.mechZ}:at
	for(let hi=0;hi<headlightBeams.length;hi++){
		const sp=headlightBeams[hi]
		sp.visible=beamOn
		if(!beamOn){sp.intensity=0;continue}
		const s=hi===0?-1:1
		const ya=outerFoot?p.mechYaw:p.yaw??p.heading
		const fx=Math.sin(ya),fz=Math.cos(ya),rx=Math.cos(ya),rz=-Math.sin(ya)
		const ox=beamAt.x+fx*1.05+rx*s*.52,oz=beamAt.z+fz*1.05+rz*s*.52
		sp.position.set(ox,elevation(ox,oz)+2.32,oz)
		sp.target.position.set(ox+fx*16,elevation(ox+fx*16,oz+fz*16)+.75,oz+fz*16)
		sp.intensity=night*78
	}

	const radius=Math.max(58,Math.hypot(visibleHeight*aspect,visibleHeight/Math.sin(pitch))*.5+42)
	map.update(at,t,cine?Math.min(155,Math.max(radius,130)):radius,menu,dt,game.npcs,game.peers,night,!!cine,cineArc)
	intro.visible=menu
	if(menu)cast.forEach((a,i)=>poseAlien(a,t+i*1.37,.19,false))
	if(menu)tracers.forEach(({m,start,end},i)=>{
		const q=(t*(.87+i*.12)+i*.29)%1
		const x=start.x+(end.x-start.x)*q,z=start.z+(end.z-start.z)*q
		m.position.set(x,i===0?2.08-.78*q:1.15+.42*q,z)
		m.visible=q<.91
	})

	const onFootIntro=run&&p.onFoot&&!p.hasMech&&!(p.montage>0)
	const showPerson=onFootIntro||buildMode||outerFoot
	if(onFootIntro||buildMode){for(const e of exhaust)e.m.visible=false}
	else updateExhaust(dt,scale,run&&(outerFoot?false:p.fuel<=.05),!!mods.shield)
	updateBoostFlames(p,hero,dt,t,run&&!buildMode,!!p.infusions.drive)
	hero.root.visible=!(onFootIntro||buildMode)
	// No pilot is drawn in the cab while the player is out on foot (the survivor is the one standing beside the parked mech).
	if(hero.driver)hero.driver.visible=!(run&&p.onFoot)
	playerModel.root.visible=showPerson
	if(showPerson){
		const personY=buildMode?basePosY:elevation(p.x,p.z)+(.036+.149*clamp((2.89-distance(p,home))/.33,0,1))
		playerModel.root.position.set(buildMode?home.x:p.x,personY,buildMode?home.z:p.z)
		playerModel.root.rotation.y=buildMode?yaw+.45+.03*Math.sin(t*.8):p.heading
		const walking=!buildMode&&(p.moving||0)>.3
		poseSurvivor(playerModel,walking,walking?(game.bootPhase||0)*PI/10.5:t,false)
		playerModel.beacon.visible=false
	}
	// Survivor pistol: only in the open-world on-foot mode — never in the pre-mech intro or the build screen.
	if(playerModel.gun)playerModel.gun.visible=!!outerFoot&&!buildMode

	if(hero.leftArm.rotor)hero.leftArm.rotor.rotation.z+=dt*(menu?3.9:kicks[0]*14)
	if(hero.rightArm.rotor)hero.rightArm.rotor.rotation.z+=dt*(menu?3.9:kicks[1]*14)

	const hasL=hero.leftArm.isGun,hasR=hero.rightArm.isGun
	muzzleL.visible=(hasL&&(menu||kicks[0]>.05))||(!hasL&&punchFlashes[0]>.08)
	muzzleR.visible=(hasR&&(menu||kicks[1]>.05))||(!hasR&&punchFlashes[1]>.08)
	muzzleL.scale.setScalar(hasL?((menu?1.8:.9)+kicks[0]*2.2):(punchFlashes[0]*1.9))
	muzzleR.scale.setScalar(hasR?((menu?2.1:.9)+kicks[1]*2.2):(punchFlashes[1]*1.9))
	lightL.intensity=hasL?((menu?2.2:.2)+kicks[0]*6):(punchFlashes[0]*4.5)
	lightR.intensity=hasR?((menu?3.2:.2)+kicks[1]*6):(punchFlashes[1]*4.5)

	kicks[0]=Math.max(0,kicks[0]-dt*6.5)
	kicks[1]=Math.max(0,kicks[1]-dt*6.5)
	punchFlashes[0]=Math.max(0,punchFlashes[0]-dt*5.2)
	punchFlashes[1]=Math.max(0,punchFlashes[1]-dt*5.2)
	shake=Math.max(0,shake-dt*.9);flash=Math.max(0,flash-dt)
	spark.material.opacity=hitLight.intensity/10
	hitLight.intensity=Math.max(0,hitLight.intensity-dt*31)

	shieldBubble.visible=run&&(!p.onFoot||p.hasMech)&&p.shield>0
	if(shieldBubble.visible){
		shieldBubble.position.set(heroAt.x,elevation(heroAt.x,heroAt.z)+1.55+padHeight,heroAt.z)
		shieldBubble.rotation.y=t*.55
		shieldBubble.rotation.x=t*.23
		shieldBubble.material.opacity=.08+.11*(p.shield/Math.max(1,p.shieldMax||40))+(p.iframes>0?.22:0)
	}

	const near=game.near
	marker.visible=!!(run&&near&&near!==home)
	if(marker.visible){
		marker.position.set(near.x,elevation(near.x,near.z)+.215,near.z)
		layFlat(marker,near.x,near.z)
		const pulse=p.scavengeTarget===near?(1-.22*p.scavengeProgress+.04*Math.sin(t*18)):1
		marker.scale.setScalar(near.r*.8*pulse)
		marker.material=bright(p.scavengeTarget===near?0xffae2b:0xffde66)
	}
	// Interaction circle around the parked/following mech while the player is outside on foot.
	// Teal = outside the circle; amber + brighter fill + pulse = inside (Enter Mech / Repair available here).
	const mechR=game.mechInteractRadius||3.8
	const showMechCircle=!!(run&&p.onFoot&&p.hasMech&&!p.dead&&!(p.cinematic>0))
	mechRing.visible=mechZone.visible=showMechCircle
	if(showMechCircle){
		const inside=Math.hypot(p.x-p.mechX,p.z-p.mechZ)<=mechR
		const pulse=inside?1+.012*Math.sin(t*6.5):1
		mechRing.position.set(p.mechX,basePosY+.21,p.mechZ)
		layFlat(mechRing,p.mechX,p.mechZ)
		mechZone.rotation.copy(mechRing.rotation)
		mechZone.position.set(p.mechX,basePosY+.165,p.mechZ)
		mechRing.scale.set(mechR*pulse,mechR*pulse,1)
		mechZone.scale.copy(mechRing.scale)
		const col=inside?0xffd35a:0x63fff0
		mechRingMat.color.setHex(col)
		mechZoneMat.color.setHex(col)
		mechRingMat.opacity=inside?.95:.55
		mechZoneMat.opacity=inside?.15+.035*Math.sin(t*6.5):.05
	}
	updateAmbientDust(t,at.x,at.z)
	updateDustPuffs(dt)

	updateUnloadFlows(dt,p,game)
	updateDefenses(game,run,t)
	updateDrawbridges(game,run,t)
	updateDropships(game,run,t)
	updateIntroHighlights(game,onFootIntro&&!cine,t)
	updateMissiles(game,run,dt)
	updateObjects(game,run,t,dt,cineArc>.2?75:Math.max(22,radius-6),at)
	updateNpcs(game,t,run)
	updateRemotePeers(game,t,dt,run&&!cine&&!(montage>0),radius)
	renderer.render(scene,camera)
	return flash
}
