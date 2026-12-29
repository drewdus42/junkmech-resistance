import * as T from 'three'
import {random,TAU} from './model.js'
import {beachWidth,inland,inRoad,elevation,onQuay} from './geography.js'
import {inYard,YARD_DX,YARD_DZ} from './yard.js'
import {sites,baseRadius} from './strongholds.js'

function buildPatch(rng){
	const pos=[],color=[],uv=[]
	for(let i=0;i<140;i++){
		const a=rng(0,TAU),d=Math.sqrt(rng()),x=Math.sin(a)*d,z=Math.cos(a)*d*.765
		const dir=rng(0,TAU),w=rng(.018,.057)
		const h=rng(.184,.761)*(1.21-d*d*.67)
		const dx=Math.cos(dir)*w,dz=Math.sin(dir)*w
		const bend=rng(-.106,.178)*h
		const shade=rng(.74,1.14)
		const vein=rng()>.58?[.58,.84,.20]:[.22,.64,.24]
		pos.push(x-dx,0,z-dz,x+dx,0,z+dz,x+bend,h,z+.042)
		color.push(.07,.25,.18,.09,.28,.20,...vein.map(c=>c*shade))
		uv.push(0,0,1,0,.5,1)
		if(i%7===0){
			const t=h+.11
			const fl=i%21===0?[.98,.88,.26]:i%14===0?[.42,.78,1.0]:[.95,.98,1.0]
			pos.push(x+bend-.032,h-.08,z+.049,x+bend+.032,h-.08,z+.049,x+bend+.018,t,z+.046)
			color.push(fl[0]*.72,fl[1]*.72,fl[2]*.72,fl[0]*.84,fl[1]*.84,fl[2]*.84,...fl)
			uv.push(0,0,1,0,.5,1)
		}
	}
	const g=new T.BufferGeometry()
	g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
	g.setAttribute('color',new T.Float32BufferAttribute(color,3))
	g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
	g.computeVertexNormals()
	return g
}

export function makeGrass(scene,occupied){
	const rng=random(964),blade=buildPatch(rng)
	const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
	const transform=new T.Object3D(),patches=[],spots=[]
	const tint=new T.Color()
	const tileSize=48
	for(let i=-16;i<=16;i++)for(let j=-16;j<=16;j++){
		const cx=i*tileSize,cz=j*tileSize
		if(inland(cx,cz)<-40)continue
		const field=[]
		function patch(x,z,size,y=0){
			const edge=inland(x,z)
			if(occupied(x,z,size*.73)||(Math.abs(x)<84&&z> -109&&z<45)||(x>53&&x<275&&z>451)||edge<beachWidth(x,z)-1||inRoad(x,z,size*.78)||onQuay(x,z)||sites.some(([,u,v,,boss])=>(x-u)**2+(z-v)**2<(baseRadius({boss})+2+size)**2))return
			if(inYard(x,z)&&Math.min(x-(YARD_DX-33),(YARD_DX-1)-x,z-(YARD_DZ+1),(YARD_DZ+33)-z)>.67)return
			const record={x,z,size,y,rotation:rng(0,TAU),height:rng(.59,1.22),hue:rng()}
			field.push(record);spots.push(record)
		}
		for(let k=0;k<47;k++){
			const x=cx+rng(-24,24),z=cz+rng(-24,24)
			if(inRoad(x,z,-.55))continue
			const edge=inRoad(x,z,1.2)
			const density=edge?3:Math.floor(rng(1,4))
			for(let u=0;u<density;u++)patch(x+rng(-1.1,1.1),z+rng(-1.1,1.1),rng(.68,1.65))
		}
		if(!i&&!j){
			for(const s of [-1,1])for(const t of [-1,1])for(let u=0;u<13;u++){
				const x=4.45+rng(-.24,.28),z=rng(4.45,13.79)
				patch(s*x,t*z,rng(.34,1.11),.091)
				patch(s*z,t*x,rng(.39,1.1),.091)
			}
		}
		if(!field.length)continue
		const m=new T.InstancedMesh(blade,mat,field.length)
		field.forEach((o,k)=>{
			transform.position.set(o.x-cx,elevation(o.x,o.z)+o.y,o.z-cz)
			transform.rotation.y=o.rotation
			transform.scale.set(o.size,o.size*o.height,o.size)
			transform.updateMatrix()
			m.setMatrixAt(k,transform.matrix)
			if(o.hue<.35)tint.setRGB(.58,.92,.76)
			else if(o.hue>.78)tint.setRGB(1.06,1.08,.62)
			else tint.setRGB(.78,1.0,.68)
			m.setColorAt(k,tint)
		})
		m.position.set(cx,0,cz)
		m.receiveShadow=true
		scene.add(m);patches.push(m)
	}
	return {spots,update(at,max){
		const reach=max+tileSize*.6
		for(const m of patches)m.visible=Math.abs(m.position.x-at.x)<reach&&Math.abs(m.position.z-at.z)<reach
	}}
}
