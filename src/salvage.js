import * as T from 'three'
import data from './packed.json' with {type:'json'}
import {mesh} from './model.js'
import {weather} from './patina.js'

// The archive meshes share geometry between the mech, scrapyard and island.
// All glTF material lookups were resolved by the importer into face colors.
const cache=new Map()
const paint=weather(new T.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:.06,flatShading:true,side:T.DoubleSide}))
const bytes=str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0))
export function salvageSize(name){
	return data[name][0]
}
export function salvageGeometry(name){
	if(cache.has(name))return cache.get(name)
	const [size,points,cells,rgb]=data[name]
	const packed=new Uint16Array(bytes(points).buffer),faces=new Uint16Array(bytes(cells).buffer)
	const palette=bytes(rgb),colors=new Float32Array(palette.length)
	for(let i=0;i<palette.length;i++)colors[i]=T.ColorManagement.toWorkingColorSpace(new T.Color().setRGB(palette[i]/255,0,0),T.SRGBColorSpace).r
	const pos=new Float32Array(faces.length/4*9),color=new Float32Array(pos.length)
	let k=0
	for(let i=0;i<faces.length;i+=4){
		const c=faces[i+3]*3
		for(let j=0;j<3;j++){
			const index=faces[i+j]*3
			for(let axis=0;axis<3;axis++){
				pos[k]=(packed[index+axis]/65535-(axis===1?0:.5))*size[axis]
				color[k++]=colors[c+axis]
			}
		}
	}
	const g=new T.BufferGeometry()
	g.setAttribute('position',new T.BufferAttribute(pos,3))
	g.setAttribute('color',new T.BufferAttribute(color,3))
	g.computeVertexNormals()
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
