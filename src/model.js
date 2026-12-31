import {weather,finish} from './patina.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export const PI=Math.PI, TAU=PI*2
export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
export function random(seed) {
	return (a=0,b=1) => {
		seed=(Math.imul(seed,1664525)+1013904223)>>>0
		return a+(b-a)*seed/4294967296
	}
}
export function place(p,m,x=0,y=0,z=0){
	p.add(m)
	m.position.set(x,y,z)
	return m
}
export const group=(p,x,y,z)=>place(p,new T.Group(),x,y,z)
const geometries=new Map(),materials=new Map()
function geometry(key,make){
	if(!geometries.has(key))geometries.set(key,make())
	return geometries.get(key)
}
function surface(c){
	if(c.isMaterial)return c
	if(!materials.has(c))materials.set(c,weather(new T.MeshStandardMaterial({color:c,roughness:.52,metalness:.22,flatShading:false})))
	return materials.get(c)
}
export function mesh(p,g,c,x,y,z){
	const m=place(p,new T.Mesh(g,surface(c)),x,y,z)
	m.castShadow=m.receiveShadow=true
	return m
}
const boxGeo=new T.BoxGeometry()
export function box(p,c,x,y,z,w,h,d,r=0){
	const m=mesh(p,r?geometry([w,h,d,r].join(','),()=>new RoundedBoxGeometry(w,h,d,3,r)):boxGeo,c,x,y,z)
	if(!r)m.scale.set(w,h,d)
	return m
}
export function ball(p,c,x,y,z,w,h=w,d=w,n=20){
	n=Math.min(28,Math.max(14,Math.round(n*1.35)))
	const m=mesh(p,geometry('b'+n,()=>new T.SphereGeometry(1,n,Math.ceil(n*.75))),c,x,y,z)
	m.scale.set(w,h,d)
	return m
}
export function cyl(p,c,x,y,z,r,h,rt=r,n=20){
	n=Math.min(28,Math.max(14,Math.round(n*1.4)))
	const m=mesh(p,geometry('c'+n+':'+(rt/r).toFixed(3),()=>new T.CylinderGeometry(rt/r,1,1,n)),c,x,y,z)
	m.scale.set(r,h,r)
	return m
}
export function disc(p,c,x,y,z,r,h,n=20){
	const m=cyl(p,c,x,y,z,r,h,r,n)
	m.rotation.x=PI/2
	return m
}
export function hoop(p,c,x,y,z,r,t,flat=false,n=28){
	n=Math.min(36,Math.max(20,n))
	const m=mesh(p,geometry('t'+[r,t,n].join(','),()=>new T.TorusGeometry(r,t,12,n)),c,x,y,z)
	if(flat)m.rotation.x=PI/2
	return m
}
const a=new T.Vector3(), b=new T.Vector3(),up=new T.Vector3(0,1,0)
export function rod(p,c,from,to,r,r2=r,n=12){
	a.fromArray(from)
	b.fromArray(to).sub(a)
	const m=cyl(p,c,0,0,0,r,b.length(),r2,n)
	m.position.copy(a).addScaledVector(b,.5)
	m.quaternion.setFromUnitVectors(up,b.normalize())
	return m
}
export function pipe(p,c,points,r){
	const path=new T.CatmullRomCurve3(points.map(x=>new T.Vector3(...x)))
	return mesh(p,new T.TubeGeometry(path,points.length*7,r,12,false),c,0,0,0)
}
export const metal=weather(new T.MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:.34,flatShading:false}))
// Bake each rigid part to one flat-shaded low-poly vertex-colored mesh. Keep glass, decals and lights separate.
export function bake(root){
	root.updateWorldMatrix(true,true)
	const inv=root.matrixWorld.clone().invert(), mat=new T.Matrix4(), nm=new T.Matrix3()
	const parts=[]
	let count=0,indices=0
	root.traverse(m=>{
		if(!m.isMesh||m.userData.fixed||m.material.map||m.material.transparent||m.material.isMeshBasicMaterial)return
		parts.push(m)
		count+=m.geometry.attributes.position.count
		indices+=m.geometry.index?.count||m.geometry.attributes.position.count
	})
	if(!count)return
	const kinds=new Float32Array(count)
	const pos=new Float32Array(count*3),norm=new Float32Array(count*3),color=new Float32Array(count*3)
	const idx=count>65535?new Uint32Array(indices):new Uint16Array(indices)
	let j=0,k=0
	for(const m of parts){
		mat.multiplyMatrices(inv,m.matrixWorld)
		nm.getNormalMatrix(mat)
		const {position,normal}=m.geometry.attributes, id=m.geometry.index
		const c=m.material.color
		const kind=m.userData.finish??root.userData.finish??(c.g>c.r*1.21&&c.g>c.b*1.37?finish.leaf:finish.steel)
		for(let i=0;i<(id?id.count:position.count);i++)idx[k++]=j+(id?id.array[i]:i)
		for(let i=0;i<position.count;i++){
			a.fromBufferAttribute(position,i).applyMatrix4(mat).toArray(pos,j*3)
			b.fromBufferAttribute(normal,i).applyNormalMatrix(nm).normalize().toArray(norm,j*3)
			kinds[j]=kind
			const tint=.93+.07*b.y
			color[j*3]=c.r*tint
			color[j*3+1]=c.g*tint
			color[j*3+2]=c.b*tint
			j++
		}
		m.removeFromParent()
	}
	const g=new T.BufferGeometry()
	for(const [name,arr] of Object.entries({position:pos,normal:norm,color}))g.setAttribute(name,new T.BufferAttribute(arr,3))
	g.setAttribute('finishID',new T.BufferAttribute(kinds,1))
	g.setIndex(new T.BufferAttribute(idx,1))
	const m=mesh(root,g,metal,0,0,0)
	m.userData.fixed=true
	return m
}
export function texture(w,h,paint){
	const canvas=document.createElement('canvas')
	canvas.width=w
	canvas.height=h
	paint(canvas.getContext('2d'),w,h)
	const t=new T.CanvasTexture(canvas)
	t.colorSpace=T.SRGBColorSpace
	t.anisotropy=4
	return t
}
export function decal(p,map,x,y,z,w,h,ground=false){
	const m=place(p,new T.Mesh(geometry('plane',()=>new T.PlaneGeometry()),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})),x,y,z)
	m.scale.set(w,h,1)
	if(ground)m.rotation.x=-PI/2
	return m
}
const feather=texture(96,96,ctx=>{
	const grad=ctx.createRadialGradient(48,48,0,48,48,48)
	for(const [t,v] of [[0,1],[.3,.8],[.6,.38],[.85,.09],[1,0]])grad.addColorStop(t,`rgba(255,255,255,${v})`)
	ctx.fillStyle=grad
	ctx.fillRect(0,0,96,96)
})
export function shadow(p,x,z,w,d,opacity=.68,y=.025,col=0x26182c){
	const m=decal(p,feather,x,y,z,w,d,true)
	m.material.color.set(col)
	m.material.opacity=opacity
	m.renderOrder=1
	return m
}
export function glow(p,c,x,y,z,w,opacity=.75){
	const m=place(p,new T.Sprite(new T.SpriteMaterial({map:feather,color:c,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending})),x,y,z)
	m.scale.set(w,w,1)
	return m
}
export function bright(color){
	const key='lit'+color
	if(!materials.has(key))materials.set(key,new T.MeshBasicMaterial({color}))
	return materials.get(key)
}
export function label(p,text,x,y,z,w,h,bg,fg,font='Impact, sans-serif'){
	const map=texture(512,Math.round(512*h/w),(ctx,W,H)=>{
		ctx.fillStyle=bg;ctx.fillRect(0,0,W,H)
		ctx.strokeStyle=fg;ctx.lineWidth=5;ctx.strokeRect(8,8,W-16,H-16)
		ctx.font=`900 ${H*.73}px ${font}`
		ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle'
		ctx.fillText(text,W/2,H*.55,W-36)
	})
	return decal(p,map,x,y,z,w,h)
}
