import * as T from 'three'
import data from './packed.json' with {type:'json'}
import {mesh} from './model.js'
import {weather,finish} from './patina.js'

// The archive meshes share geometry between the mech, scrapyard and island.
// Smooth crease-angle vertex normals + per-face PBR finish classification upgrade
// the 4k-14k triangle models from faceted low-poly into realistic shaded PBR assets.
const cache=new Map()
const paint=weather(new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:.24,flatShading:false,side:T.DoubleSide}))
const bytes=str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0))
const CREASE_COS=Math.cos(52*Math.PI/180)

function classifyFinish(name,r,g,b){
	const low=name.toLowerCase()
	if(low.startsWith('tree_'))return (g>r*.82&&b<g*.75)||r>.45?finish.leaf:finish.wood
	if(low.includes('wood')||low.includes('pallet')||low.includes('box_'))return finish.wood
	if(low.includes('rubble')||low.includes('road_chunk')||low.includes('bunker')||low.includes('pharmacy'))return finish.stone
	if(low.includes('tent')||low.includes('seat'))return finish.hide
	// Dark low-saturation faces (tires, rubber trim, shadows) stay matte; painted/metallic bodies shine!
	const maxC=Math.max(r,g,b),minC=Math.min(r,g,b),sat=maxC>.001?(maxC-minC)/maxC:0
	if(maxC<.06&&sat<.25)return finish.hide
	if(low.includes('house')||low.includes('living'))return maxC>.35?finish.brick:finish.wood
	return finish.steel
}

export function salvageSize(name){
	return data[name][0]
}
export function salvageGeometry(name){
	if(cache.has(name))return cache.get(name)
	const [size,points,cells,rgb]=data[name]
	const packed=new Uint16Array(bytes(points).buffer),faces=new Uint16Array(bytes(cells).buffer)
	const palette=bytes(rgb),colors=new Float32Array(palette.length)
	for(let i=0;i<palette.length;i++)colors[i]=T.ColorManagement.toWorkingColorSpace(new T.Color().setRGB(palette[i]/255,0,0),T.SRGBColorSpace).r
	const faceCount=faces.length>>2
	const vertCount=faceCount*3
	const pos=new Float32Array(vertCount*3),color=new Float32Array(vertCount*3),fid=new Float32Array(vertCount)
	const faceNorm=new Float32Array(faceCount*3)
	const adj=new Map()
	let k=0,vk=0
	for(let f=0;f<faceCount;f++){
		const fi=f<<2,c=faces[fi+3]*3
		const cr=colors[c],cg=colors[c+1],cb=colors[c+2]
		const fId=classifyFinish(name,cr,cg,cb)
		const base=k
		for(let j=0;j<3;j++){
			const vi=faces[fi+j],index=vi*3
			let list=adj.get(vi)
			if(!list){list=[];adj.set(vi,list)}
			list.push(f)
			for(let axis=0;axis<3;axis++){
				pos[k]=(packed[index+axis]/65535-(axis===1?0:.5))*size[axis]
				color[k++]=colors[c+axis]
			}
			fid[vk++]=fId
		}
		const ax=pos[base+3]-pos[base],ay=pos[base+4]-pos[base+1],az=pos[base+5]-pos[base+2]
		const bx=pos[base+6]-pos[base],by=pos[base+7]-pos[base+1],bz=pos[base+8]-pos[base+2]
		let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx
		const nl=Math.hypot(nx,ny,nz)||1
		faceNorm[f*3]=nx/nl;faceNorm[f*3+1]=ny/nl;faceNorm[f*3+2]=nz/nl
	}
	// Crease-angle smooth normals: average normals of faces sharing a vertex within 52°
	const norm=new Float32Array(vertCount*3)
	for(let f=0;f<faceCount;f++){
		const fi=f<<2,fnx=faceNorm[f*3],fny=faceNorm[f*3+1],fnz=faceNorm[f*3+2]
		for(let j=0;j<3;j++){
			const list=adj.get(faces[fi+j])
			let sx=0,sy=0,sz=0
			for(let m=0;m<list.length;m++){
				const o=list[m]*3
				const onx=faceNorm[o],ony=faceNorm[o+1],onz=faceNorm[o+2]
				if(fnx*onx+fny*ony+fnz*onz>=CREASE_COS){sx+=onx;sy+=ony;sz+=onz}
			}
			const sl=Math.hypot(sx,sy,sz)||1
			const out=(f*3+j)*3
			norm[out]=sx/sl;norm[out+1]=sy/sl;norm[out+2]=sz/sl
		}
	}
	const g=new T.BufferGeometry()
	g.setAttribute('position',new T.BufferAttribute(pos,3))
	g.setAttribute('normal',new T.BufferAttribute(norm,3))
	g.setAttribute('color',new T.BufferAttribute(color,3))
	g.setAttribute('finishID',new T.BufferAttribute(fid,1))
	cache.set(name,g)
	return g
}
export function salvaged(p,name,x=0,y=0,z=0,s=1,yaw=0){
	const m=mesh(p,salvageGeometry(name),paint,x,y,z)
	m.scale.setScalar(s)
	m.rotation.y=yaw
	m.name=name
	m.userData.fixed=true
	m.userData.shared=true
	return m
}
