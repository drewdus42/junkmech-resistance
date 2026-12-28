import * as T from 'three'
import {PI,TAU,group,mesh,glow,bright,hoop,shadow} from './model.js'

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
