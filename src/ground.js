import {weather} from './patina.js'
import * as T from 'three'
import {water} from './water.js'
import {TAU,random,texture,mesh} from './model.js'
import {YARD_DX,YARD_DZ} from './yard.js'

import {extent,cell,coastline,inRoad,beachWidth,cities,shore,lake,lakeRadius,groundY,woodland,routes,forests} from './geography.js'
export {extent,inland,inRoad,roads} from './geography.js'

export function lakeOutline(ctx){
	ctx.beginPath()
	for(let i=0;i<=192;i++){
		const a=TAU*i/192,r=lakeRadius(a)
		ctx.lineTo(lake.x+lake.rx*Math.cos(a)*r,lake.z+lake.rz*Math.sin(a)*r)
	}
	ctx.closePath()
}

export function outline(ctx){
	ctx.beginPath()
	for(const [x,z] of coastline)ctx.lineTo(x,z)
	ctx.closePath()
}

function paint(ctx,width,spots,lots){
	const rand=random(124),pick=arr=>arr[Math.floor(rand(0,arr.length))]
	ctx.scale(width/(extent*2),width/(extent*2))
	ctx.translate(extent,extent)
	const poly=(x,y,r,sides,color,rot=0)=>{
		ctx.fillStyle=color
		ctx.beginPath()
		for(let i=0;i<sides;i++){
			const a=rot+i*TAU/sides,rad=r*(.78+rand(0,.36))
			const px=x+Math.cos(a)*rad,py=y+Math.sin(a)*rad
			if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py)
		}
		ctx.closePath()
		ctx.fill()
	}
	ctx.fillStyle='#dac395'
	ctx.fillRect(-extent,-extent,extent*2,extent*2)
	// Dune margins follow the contour, including interior coves and the lake.
	ctx.fillStyle='#6c7f46'
	for(let z=-extent;z<extent;z+=2)for(let x=-extent;x<extent;x+=2){
		const d=shore(x,z)-beachWidth(x,z)
		if(d< -5)continue
		ctx.globalAlpha=Math.min(1,(d+5)*.098)
		ctx.fillRect(x-1,z-1,2.45,2.45)
	}
	ctx.globalAlpha=1
	for(const [x,z,w,h] of forests){
		for(let j=0;j<110;j++){
			const a=rand(0,TAU),r=Math.sqrt(rand())
			const u=x+w*Math.cos(a)*r,v=z+h*Math.sin(a)*r
			if(shore(u,v)>30)poly(u,v,rand(12,39),10,pick(['#2d4a314c','#3c5a384c','#3b5d3c58']))
		}
	}
	for(let i=0;i<11500;i++){
		const x=rand(-648,648),z=rand(-648,648),h=groundY(x,z)
		if(shore(x,z)<beachWidth(x,z)+12||x>30&&x<300&&z>423)continue
		const tones=h>26?['#8c7d6b5c','#726b615c','#85735e5c']:woodland(x,z)?['#3e5b3f58','#2c47324c']:['#65784255','#a3986452','#596c3c4f','#a8915c42']
		poly(x,z,rand(5,26),8,pick(tones),rand(0,TAU))
	}
	// A broad uninterrupted sand strip on the resort side of the boardwalk.
	ctx.fillStyle='#dac395';ctx.fillRect(56,453,216,50)
	const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
	// Paved downtown lots and port hardstand. Outlying villages retain grassy verges.
	for(const [bx,bz,bw,bh] of [[-84,-109,168,154],...cities.map(([x,z])=>[x-38,z-37,76,74]),[49,399,218,49],[457,2,75,80],[248,-284,35,39],[-341,0,58,18]]){
		rect(bx,bz,bw,bh,'#a49883')
		rect(bx+.5,bz+.5,bw-1,bh-1,'#847e77')
	}
	for(const {line,width} of routes){
		ctx.beginPath()
		for(const p of line)ctx.lineTo(p.x,p.z)
		ctx.lineJoin='round';ctx.strokeStyle='#a29272';ctx.lineWidth=width+2;ctx.stroke()
	}
	// Connect the full lot width to the road shoulder, with grass margins
	// and a narrower front walk on residential lots.
	for(const lot of lots){
		const {x,z,w,d,fx,fz,type,parking}=lot
		ctx.save()
		ctx.translate(x,z);ctx.rotate(-Math.atan2(fx,fz))
		if(type==='house'){
			rect(-w,-d,w*2,2*d,'#849253')
			rect(-.78,0,1.56,d+.25,'#c3b39a')
		}else{
			rect(-w,-d,w*2,d*2+.32,parking?'#66646a':'#b6ac99')
		}
		ctx.restore()
	}
	// Dirt floor inside the expanded home Junkyard compound (32x32 m)
	rect(-33.2+YARD_DX,.9+YARD_DZ,32.4,32.3,'#8e7255')
	for(let i=0;i<95;i++)poly(rand(-32.2+YARD_DX,-1.6+YARD_DX),rand(1.8+YARD_DZ,32.2+YARD_DZ),rand(.8,2.6),6,pick(['#785d4455','#a88a684a','#664e3b42']),rand(0,TAU))

	for(let i=0;i<spots.length;i+=2){
		const o=spots[i]
		poly(o.x,o.z,o.size*.85,6,'#5e613836',o.rotation)
	}
}

// Dedicated high-resolution road surface + crisp markings layered over the 4096px island map.
function roadLayers(scene){
	const roadWidth=10.3
	const rng=random(9137)
	const tile=texture(1024,512,(c,w,h)=>{
		const shoulder=Math.round(w*(.65/roadWidth)),asphalt=['#605c5d','#625e5f','#504d4e','#555152','#6a6667']
		c.fillStyle='#575354';c.fillRect(shoulder,0,w-shoulder*2,h)
		// Quiet, low-contrast aggregate grain at ~100 px/m (wrapped along the tile seam).
		for(let i=0;i<16000;i++){
			const x=rng(shoulder+1,w-shoulder-1),y=rng(0,h),s=rng(.6,1.7),sy=s*rng(1,1.8)
			c.fillStyle=asphalt[Math.floor(rng(0,asphalt.length))]
			c.globalAlpha=rng(.16,.42)
			c.fillRect(x,y,s,sy)
			if(y+3>h)c.fillRect(x,y-h,s,sy)
			c.globalAlpha=1
		}
		// Sparse tiny stone chips.
		for(let i=0;i<420;i++){
			const x=rng(shoulder+2,w-shoulder-2),y=rng(0,h),s=rng(1,2.2)
			c.fillStyle=rng()<.5?'#7b7677':'#464344';c.globalAlpha=rng(.2,.45)
			c.fillRect(x,y,s,s*1.4);c.globalAlpha=1
		}
		// A few thin hairline cracks, tiled vertically.
		c.lineCap=c.lineJoin='round'
		for(let i=0;i<5;i++){
			let x=rng(shoulder+30,w-shoulder-30),y=rng(0,h),a=rng(0,TAU)
			const pts=[[x,y]]
			for(let j=0,n=rng(4,8);j<n;j++){
				a+=rng(-.7,.7);const l=rng(5,16)
				x=Math.max(shoulder+2,Math.min(w-shoulder-2,x+Math.cos(a)*l));y+=Math.sin(a)*l
				pts.push([x,y])
			}
			c.strokeStyle=`rgba(30,28,30,${rng(.22,.4)})`;c.lineWidth=rng(.6,1.3)
			for(const dy of [-h,0,h]){
				c.beginPath()
				pts.forEach(([px,py],k)=>k?c.lineTo(px,py+dy):c.moveTo(px,py+dy))
				c.stroke()
			}
		}
		// Concrete shoulder strips with expansion joints and a crisp painted curb edge.
		for(const [x0,x1] of [[0,shoulder],[w-shoulder,w]]){
			c.fillStyle='#9e968b';c.fillRect(x0,0,x1-x0,h)
			for(let i=0;i<450;i++){
				c.fillStyle=rng()<.5?'#ffffff10':'#0000000d'
				const s=rng(.6,1.8);c.fillRect(rng(x0,x1),rng(0,h),s,s)
			}
			for(const y of [h*.25,h*.75]){c.fillStyle='#00000026';c.fillRect(x0,y-1,x1-x0,2)}
		}
		c.fillStyle='#e4be75'
		c.fillRect(w*.92,0,w*.08,h)
	})
	tile.wrapS=T.ClampToEdgeWrapping;tile.wrapT=T.RepeatWrapping
	tile.anisotropy=8

	// Each strip is split along the same grid lines and diagonals as the ground.
	// This keeps the full road, including its shoulders, flush over sharp crests.
	const bins=new Map()
	function ribbon(poly,level){
		const cx=poly[0][0],cz=poly[0][1],id=Math.floor(cx/80)*64+Math.floor(cz/80)
		if(!bins.has(id))bins.set(id,{pos:[],uv:[],idx:[]})
		const {pos,uv,idx}=bins.get(id)
		function split(face,axis){
			if(axis===3){
				const base=pos.length/3
				for(const [x,z,u,v] of face){pos.push(x,groundY(x,z)+level,z);uv.push(u,v)}
				for(let i=2;i<face.length;i++)idx.push(base,base+i-1,base+i)
				return
			}
			const val=p=>axis===2?p[0]+p[1]:p[axis]
			let min=Infinity,max=-Infinity
			for(const p of face){const n=val(p);min=Math.min(min,n);max=Math.max(max,n)}
			const cut=(Math.floor((min+.00001)/cell)+1)*cell
			if(cut>=max-.00001)return split(face,axis+1)
			const lower=[],upper=[]
			let a=face.at(-1)
			for(const b of face){
				const da=val(a)-cut,db=val(b)-cut
				if(da*db<0){
					const t=da/(da-db),cross=a.map((n,k)=>n+t*(b[k]-n))
					lower.push(cross);upper.push(cross)
				}
				if(db<=0)lower.push(b)
				if(db>=0)upper.push(b)
				a=b
			}
			split(lower,axis+1);split(upper,axis)
		}
		split(poly,0)
	}
	for(const [i,{line,width}] of routes.entries()){
		// All curbs sit below all asphalt. An intersecting street cuts its own
		// opening regardless of angle or road width, including at T junctions.
		function strip(a,b,h,u,v,y){
			const edge=(p,s)=>[p.x+p.nx*h*s,p.z+p.nz*h*s,s<0?u:v,p.d/5]
			ribbon([edge(a,1),edge(a,-1),edge(b,-1),edge(b,1)],y)
		}
		for(let j=1;j<line.length;j++){
			const a=line[j-1],b=line[j]
			strip(a,b,width/2,.01,.05,.009+i*.00015)
			strip(a,b,width/2-.54,.105,.87,.021+i*.00015)
		}
		// Round the ends of access roads away from junctions.
		for(const p of [line[0],line.at(-1)]){
			if(inRoad(p.x,p.z,0,i))continue
			for(const [r,u,y] of [[width*.5,.025,.009],[width*.5-.54,.25,.021]]){
				const pt=a=>[p.x+r*Math.cos(a),p.z+r*Math.sin(a),u,.5]
				for(let k=0;k<18;k++)ribbon([[p.x,p.z,u,.5],pt(TAU*k/18),pt(TAU*(k+1)/18)],y+i*.00015)
			}
		}
		let k=1
		function sample(d){
			while(line[k].d<d)k++
			const a=line[k-1],b=line[k],t=(d-a.d)/(b.d-a.d)
			const lerp=key=>a[key]+(b[key]-a[key])*t
			return {x:lerp('x'),z:lerp('z'),nx:lerp('nx'),nz:lerp('nz'),d}
		}
		for(let d=2;d+2.55<line.at(-1).d;d+=5.3){
			const a=sample(d),b=sample(d+2.55)
			if([a,b].some(p=>inRoad(p.x,p.z,2.6,i)))continue
			strip(a,b,width>8?.095:.073,.945,.975,.033)
		}
	}
	const material=new T.MeshStandardMaterial({map:tile,roughness:.85,metalness:.05,side:T.DoubleSide})
	for(const {pos,uv,idx} of bins.values()){
		const g=new T.BufferGeometry()
		g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
		g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
		g.setIndex(idx);g.computeVertexNormals()
		const road=mesh(scene,g,material,0,0,0)
		road.castShadow=false
	}
	// Zebra crossings only in the pedestrian city centre.
	const bars=[]
	for(const z of [0,-34,-68])for(const sign of [-1,1])for(let i=-4;i<=4;i++){
		const x=i*.86
		for(const swap of [true,false]){
			const pt=(u,v)=>swap?[u,.036,z+v]:[v,.036,z+u]
			const a=pt(x-.22,sign*6-.75),b=pt(x+.22,sign*6-.75),c=pt(x+.22,sign*6+.75),d=pt(x-.22,sign*6+.75)
			bars.push(...a,...b,...c,...a,...c,...d)
		}
	}
	const stripes=new T.BufferGeometry()
	stripes.setAttribute('position',new T.Float32BufferAttribute(bars,3));stripes.computeVertexNormals()
	mesh(scene,stripes,new T.MeshStandardMaterial({color:0xeaddc9,side:T.DoubleSide}),0,0,0).castShadow=false
}

export function terrain(scene,spots,lots){
	const earth=texture(4096,4096,(c,w)=>paint(c,w,spots,lots))
	earth.magFilter=T.LinearFilter
	earth.minFilter=T.LinearMipmapLinearFilter
	earth.anisotropy=8
	const mat=weather(new T.MeshStandardMaterial({map:earth,roughness:.90,metalness:.02,flatShading:false}),true)
	const size=23
	for(let tx=-extent;tx<extent;tx+=cell*size)for(let tz=-extent;tz<extent;tz+=cell*size){
		const pos=[],uv=[],idx=[]
		for(let j=0;j<=size;j++)for(let i=0;i<=size;i++){
			const x=tx+i*cell,z=tz+j*cell,k=j*(size+1)+i
			pos.push(x,groundY(x,z),z)
			uv.push(.5+.5*x/extent,.5-.5*z/extent)
			if(j&&i&&shore(x,z)>-13)
				idx.push(k-size-2,k-1,k-size-1,k-size-1,k-1,k)
		}
		if(!idx.length)continue
		const g=new T.BufferGeometry()
		g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
		g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
		g.setIndex(idx);g.computeVertexNormals()
		mesh(scene,g,mat,0,0,0).castShadow=false
	}
	roadLayers(scene)

	return water(scene)
}
