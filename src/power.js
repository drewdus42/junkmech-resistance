import * as T from 'three'
import {PI,TAU,group,mesh,glow,bright,rod,cyl,disc,hoop,pipe,box,shadow,texture,decal} from './model.js'

const gem=new T.BufferGeometry()
const vertices=[],tints=[]
const point=(i,h,r)=>[Math.cos(i*TAU/5)*r,h,Math.sin(i*TAU/5)*r]
function facet(c,a,b,d){
	vertices.push(...a,...b,...d)
	const col=new T.Color(c).toArray()
	tints.push(...col,...col,...col)
}
for(let i=0;i<5;i++){
	const a=point(i,.15,.255),b=point(i+1,.15,.255),c=point(i,.72,.208),d=point(i+1,.72,.208)
	facet(0x7c2aff,[0,0,0],a,b)
	facet([0xd88cff,0x9542ff,0xf7dcff,0x9c45ff,0xce68ff][i],a,b,c)
	facet([0xffeaff,0xbe63ff,0xd18eff,0xa650ff,0xf2b9ff][i],b,d,c)
	facet(i%2?0xe7a7ff:0xffefff,c,d,[.025,1,-.035])
}
gem.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
gem.setAttribute('color',new T.Float32BufferAttribute(tints,3))
gem.computeVertexNormals()
const quartz=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})

export const plasma=bright(0xd87dff)
export const plasmaHot=bright(0xf3b8ff)
export const plasmaDeep=bright(0x9b3bff)

const runeMap=texture(128,128,c=>{
	c.strokeStyle='#f2a8ff'
	c.shadowColor='#be3dff'
	c.shadowBlur=10
	c.lineWidth=7
	c.lineCap='round'
	c.beginPath()
	c.moveTo(32,26);c.lineTo(96,26);c.lineTo(54,62);c.lineTo(94,62);c.lineTo(40,104)
	c.moveTo(30,68);c.lineTo(30,98);c.moveTo(88,82);c.lineTo(98,102)
	c.stroke()
})

export function crystal(parent,x,y,z,length,lean=0,yaw=0,pitch=0){
	const m=mesh(parent,gem,quartz,x,y,z)
	m.scale.set(length*.88,length,length*.88)
	m.rotation.set(pitch,yaw,lean,'YXZ')
	m.castShadow=m.receiveShadow=false
	return m
}

export function crystalCluster(parent,x,y,z,scale=1){
	const g=group(parent,x,y,z)
	g.scale.setScalar(scale)
	const specs=[
		[0,0,0,1.05,0,0],
		[-.18,.02,-.06,.78,.46,.4],
		[.19,.01,.05,.82,-.44,-.3],
		[-.08,.03,.16,.68,.52,1.35],
		[.09,.02,-.17,.74,-.48,-1.45],
		[-.27,0,.09,.52,.78,.85],
		[.26,0,-.08,.56,-.74,-.95],
	]
	for(const [cx,cy,cz,len,lean,yaw] of specs)crystal(g,cx,cy,cz,len,lean,yaw)
	return g
}

export function crystalDrop(scene){
	const g=group(scene)
	const cluster=group(g)
	crystalCluster(cluster,0,0,0,.92)
	glow(cluster,0xc742ff,0,.48,0,2.25,.88)
	glow(cluster,0xf5baff,0,.42,0,1.05,.65)
	const ground=shadow(g,0,0,2.25,2.25,.72,.06,0x9d2eff)
	ground.material.blending=T.AdditiveBlending
	const arc=new T.BufferGeometry()
	const coords=new T.BufferAttribute(new Float32Array(36),3)
	coords.setUsage(T.DynamicDrawUsage)
	arc.setAttribute('position',coords)
	const bolt=new T.Line(arc,new T.LineBasicMaterial({color:0xf8d4ff}))
	bolt.frustumCulled=false
	cluster.add(bolt)
	const ring=hoop(cluster,plasma,0,.18,0,.52,.024,true,20)
	let frame=-1
	return {g,step(t,seed=0){
		cluster.position.y=.16+.095*Math.sin(3.2*t+seed)
		cluster.rotation.y=t*1.25+seed
		ring.scale.setScalar(.88+.16*Math.sin(4.5*t+seed))
		if(frame===Math.floor(t*16))return
		frame=Math.floor(t*16)
		for(let j=0;j<12;j++){
			const a=j*.84+t*2.4+seed,r=Math.sin(j*.3)*(.28+Math.random()*.26)
			coords.setXYZ(j,r*Math.cos(a),.088*j+.05,r*Math.sin(a))
		}
		coords.needsUpdate=true
	}}
}

export function reactor(body,x,chassis,mods={}){
	const any=mods.weapon||mods.shield||mods.drive||mods.core
	if(!any)return
	// Massive glowing crystal cluster erupting from the upper-rear cab reactor mount.
	const bedY=2.14,bedZ=-.64
	const core=group(body,0,bedY,bedZ)
	core.rotation.x=-.24
	cyl(core,0x2d2636,0,0,0,.62,.22,.54,10)
	hoop(core,plasma,0,.12,0,.54,.045,true,14)
	crystalCluster(core,0,.09,0,1.28)
	glow(core,0xc748ff,0,.56,0,2.75,.88)

	// Glowing purple power conduits snaking forward over the cab roll-cage.
	for(const s of [-1,1]){
		pipe(body,plasma,[
			[s*.28,bedY+.16,bedZ+.06],
			[s*.58,2.34,-.48],
			[s*.66,2.31,.38],
			[s*.65,1.28,1.02]
		],.034)
		box(body,plasmaHot,s*.52,.64,1.16,.18,.11,.08)
	}

	if(mods.weapon||mods.core){
		// Shoulder energy core sphere in an iron claw housing + heavy weapon plasma feed.
		const orb=group(body,x*1.04,2.15,.08)
		cyl(orb,0x2d2734,0,-.18,0,.32,.16,.28,10)
		hoop(orb,0x453d4e,0,.07,0,.32,.042,false,12)
		hoop(orb,0x453d4e,0,.07,0,.32,.042,false,12).rotation.y=PI/2
		const sphere=mesh(orb,new T.SphereGeometry(.245,10,8),plasmaHot,0,.07,0)
		sphere.castShadow=false
		glow(orb,0xd966ff,0,.07,0,1.55,.9)
		pipe(body,plasma,[
			[.24,bedY+.12,bedZ+.06],
			[x*.72,2.28,-.36],
			[x*1.04,2.14,.08],
			[x+.38,1.28,.12],
			[x+.18,.68,.38]
		],.048)
	}

	if(mods.drive){
		// Twin downward plasma conduits feeding the leg struts / track sprockets.
		for(const s of [-1,1]){
			pipe(body,plasma,[
				[s*.32,bedY+.08,bedZ-.08],
				[s*.72,1.22,-1.18],
				[s*.76,.44,-.86],
				[s*.52,.18,-.24]
			],.044)
			crystal(body,s*.78,.94,-.82,.42,-s*.52,s*.3)
		}
	}

	if(mods.shield){
		// Angled plasma vent stacks on the upper shoulders + alien violet runes + cage emitters.
		for(const s of [-1,1]){
			const vent=group(body,s*.68,2.28,-.22)
			vent.rotation.z=-s*.42
			vent.rotation.x=-.18
			cyl(vent,0x332b3d,0,.18,0,.17,.38,.14,8)
			cyl(vent,plasma,0,.39,0,.13,.08,.15,8)
			hoop(vent,plasmaHot,0,.26,0,.165,.028,true,10)
			glow(vent,0xd35cff,0,.52,0,1.15,.72)
			crystal(core,s*.36,.06,.12,.58,-s*.62)
		}
		const rune=decal(body,runeMap,-.84,1.34,.22,.56,.56)
		rune.rotation.y=-PI/2
		box(body,plasma,0,.62,1.23,.48,.24,.07)
	}
}
