import {weather} from './patina.js'
import * as T from 'three'
import {PI,TAU,random,texture,place,mesh} from './model.js'

// 5x larger island scale (~1.76 km across, coastline radius ~760 m)
export const extent=920
export function coast(a){
	return 5*Math.sqrt(5)*(70+3.2*Math.cos(5*a-1)+3.3*Math.sin(3*a)+2.2*Math.sin(8*a)+1.12*Math.sin(a*13+4)+1.3*Math.cos(17*a))
}
export function inland(x,z){
	return coast(Math.atan2(z,x))-Math.hypot(x,z)
}

// Expanded highway & district road grid spanning the 5x island
export const roads=[
	[-650,0,650,0],[0,-650,0,650],
	[-35,-34,35,-34],[-35,34,35,34],[-35,-34,-35,34],[35,-34,35,34],
	[-185,-185,185,-185],[-185,185,185,185],[-185,-185,-185,185],[185,-185,185,185],
	[-430,-430,430,-430],[-430,430,430,430],[-430,-430,-430,430],[430,-430,430,430],
	[-430,-185,430,-185],[-430,185,430,185],[-185,-430,-185,430],[185,-430,185,430]
]
export const inRoad=(x,z,m=0)=>roads.some(([a,b,c,d])=>x>a-4.5-m&&x<c+4.5+m&&z>b-4.5-m&&z<d+4.5+m)

export function outline(ctx,r=0){
	ctx.beginPath()
	for(let i=0;i<=512;i++){
		const a=TAU*i/512,dist=coast(a)+r
		ctx.lineTo(Math.cos(a)*dist,Math.sin(a)*dist)
	}
	ctx.closePath()
}

function paint(ctx,width,spots){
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
	ctx.fillStyle='#cfb37c'
	ctx.fillRect(-extent,-extent,extent*2,extent*2)
	outline(ctx,-8)
	ctx.lineWidth=10
	ctx.strokeStyle='#e3ca94';ctx.stroke()
	ctx.fillStyle='#dcc38e';ctx.fill()

	outline(ctx,-26)
	ctx.fillStyle='#878b56'
	ctx.fill()

	// Faceted low-poly biome color patches across the 5x wasteland
	for(let i=0;i<4200;i++){
		const x=rand(-820,820),y=rand(-820,820)
		if(inland(x,y)>24)poly(x,y,rand(8,36),6,pick(['#7a814d55','#9a915e4d','#6d76463f','#b69d6b42']),rand(0,TAU))
	}
	for(let i=0;i<2200;i++){
		const x=rand(-680,680),y=rand(-680,680)
		if((Math.abs(x)<42&&Math.abs(y)<40)||inRoad(x,y,7)){
			poly(x,y,rand(3,14),6,pick(['#a7926f78','#9a866866','#b9a27b5c']),rand(0,TAU))
		}
	}

	const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
	// Paved urban block aprons around downtown & outer district hubs
	for(const [bx,by,bw,bh] of [
		[5,5,25,24],[-30,-30,25,25],[5,-30,25,25],[-30,5,24.5,23.5],
		[190,6,34,28],[-224,-34,34,28],[6,190,32,28],[-38,-220,32,28],
		[190,190,34,30],[-224,190,34,30],[190,-220,34,30],[-224,-220,34,30],
		[436,6,34,28],[-470,-34,34,28],[6,436,34,28],[-38,-468,34,28]
	]){
		rect(bx,by,bw,bh,'#8b847b')
		rect(bx+.5,by+.5,bw-1,bh-1,'#7d776f')
	}
	// Dirt floor inside the home Junkyard compound
	rect(-28.2,5.9,22.4,22.3,'#8e7255')
	for(let i=0;i<75;i++)poly(rand(-27.2,-6.6),rand(6.8,27.2),rand(.8,2.6),6,pick(['#785d4455','#a88a684a','#664e3b42']),rand(0,TAU))

	function road(fn){
		for(const [x,y,u,v] of roads){
			ctx.save()
			ctx.translate(x,y)
			if(x===u)ctx.rotate(PI*.5)
			fn(Math.hypot(u-x,v-y))
			ctx.restore()
		}
	}
	road(len=>{
		rect(-4.6,-5.15,len+9.2,10.3,'#9e968b')
		rect(-4.35,-4.75,len+8.7,9.5,'#4c494b')
	})
	road(len=>rect(-4.2,-4.5,len+8.4,9.0,'#5d595b'))

	ctx.save()
	ctx.beginPath()
	for(const [x,y,u,v] of roads)ctx.rect(x-4.5,y-4.5,u-x+9,v-y+9)
	ctx.clip()

	for(let i=0;i<2400;i++){
		const x=rand(-650,650),y=rand(-650,650)
		if(inRoad(x,y))poly(x,y,rand(1.2,5.5),6,pick(['#514d5048','#756b603b','#6863643d','#8e806e2e']),rand(0,TAU))
	}
	road(len=>{
		for(let i=4;i<len-4;i+=5.2){
			rect(i-1.3,-.12,2.6,.24,'#e4be6ec4')
		}
	})
	for(const x of [-430,-185,-35,0,35,185,430])for(const y of [-430,-185,-34,0,34,185,430]){
		if(!inRoad(x,y))continue
		ctx.save()
		ctx.translate(x,y)
		for(let j=0;j<4;j++){
			for(let i=-4;i<=4;i++)rect(4.2,i*.84-.23,1.6,.46,'#e5dfd1bf')
			ctx.rotate(PI/2)
		}
		ctx.restore()
	}
	for(const [cx,cy,cr] of [[0,0,2.2],[35,0,1.8],[-35,0,1.7],[0,34,1.8],[185,0,2.4],[-185,0,2.3],[0,185,2.4],[0,-185,2.2],[430,0,2.5],[-430,0,2.5]]){
		poly(cx,cy,cr*1.35,8,'#433f42',.2)
		poly(cx,cy,cr*.95,7,'#6e5c49',.5)
		poly(cx,cy,cr*.55,6,'#3a332e',.9)
	}
	ctx.restore()

	for(let i=0;i<spots.length;i+=2){
		const o=spots[i]
		poly(o.x,o.z,o.size*.85,6,'#5e613836',o.rotation)
	}
}

// Dedicated high-resolution road surface + crisp markings layered over the 4096px island map.
function roadLayers(scene){
	const roadWidth=10.3,half=roadWidth/2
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
		c.fillStyle='#353234';c.fillRect(shoulder-2,0,3,h);c.fillRect(w-shoulder-1,0,3,h)
		c.fillStyle='#b8b1a5';c.fillRect(shoulder+1,0,2,h);c.fillRect(w-shoulder-3,0,2,h)
	})
	tile.wrapS=T.ClampToEdgeWrapping;tile.wrapT=T.RepeatWrapping
	tile.anisotropy=8

	const hs=[],vs=[]
	for(const [x,z,u,v] of roads){
		if(z===v)hs.push({c:z,x1:Math.min(x,u),x2:Math.max(x,u)})
		else vs.push({c:x,z1:Math.min(z,v),z2:Math.max(z,v)})
	}
	const crossings=[]
	for(const hr of hs)for(const vr of vs){
		if(vr.c>=hr.x1-half&&vr.c<=hr.x2+half&&hr.c>=vr.z1-half&&hr.c<=vr.z2+half)crossings.push([vr.c,hr.c])
	}

	// Road surface mesh: horizontal strips run full width, vertical strips butt cleanly into them.
	const pos=[],uvs=[],idx=[]
	const addStrip=(x1,z1,x2,z2,y,horizontal)=>{
		const i=pos.length/3,v=(horizontal?x2-x1:z2-z1)/5
		pos.push(x1,y,z1, x1,y,z2, x2,y,z2, x2,y,z1)
		if(horizontal)uvs.push(0,0, 1,0, 1,v, 0,v)
		else uvs.push(0,0, 0,v, 1,v, 1,0)
		idx.push(i,i+1,i+2,i,i+2,i+3)
	}
	for(const hr of hs)addStrip(hr.x1-half,hr.c-half,hr.x2+half,hr.c+half,.02,true)
	for(const vr of vs){
		const cuts=crossings.filter(([cx,cz])=>cx===vr.c&&cz>=vr.z1-half&&cz<=vr.z2+half).map(([,cz])=>cz).sort((a,b)=>a-b)
		let start=vr.z1
		for(const cut of cuts){
			const end=Math.min(vr.z2,cut-half)
			if(end>start+.01)addStrip(vr.c-half,start,vr.c+half,end,.02,false)
			start=Math.max(start,cut+half)
		}
		if(vr.z2>start+.01)addStrip(vr.c-half,start,vr.c+half,vr.z2,.02,false)
	}
	const rg=new T.BufferGeometry()
	rg.setAttribute('position',new T.Float32BufferAttribute(pos,3))
	rg.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
	rg.setIndex(idx);rg.computeVertexNormals()
	const road=new T.Mesh(rg,new T.MeshStandardMaterial({map:tile,roughness:.93,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
	road.receiveShadow=true;road.castShadow=false;road.matrixAutoUpdate=false
	scene.add(road)

	// Crisp painted lane dashes and crosswalk bars.
	const mp=[],mc=[],mi=[]
	const pushQuad=(x1,z1,x2,z2,y,c,tint=1)=>{
		const i=mp.length/3
		mp.push(x1,y,z1, x1,y,z2, x2,y,z2, x2,y,z1)
		for(let k=0;k<4;k++)mc.push(c.r*tint,c.g*tint,c.b*tint)
		mi.push(i,i+1,i+2,i,i+2,i+3)
	}
	const nearCross=(x,z)=>crossings.some(([cx,cz])=>Math.hypot(cx-x,cz-z)<7.1)
	const dashColor=new T.Color(0xe4be6e),stripeColor=new T.Color(0xe7e0d2)
	for(const hr of hs)for(let d=hr.x1+4;d<=hr.x2-4;d+=5.2){
		if(nearCross(d,hr.c))continue
		pushQuad(d-1.3,hr.c-.12,d+1.3,hr.c+.12,.027,dashColor,rng(.72,.98))
	}
	for(const vr of vs)for(let d=vr.z1+4;d<=vr.z2-4;d+=5.2){
		if(nearCross(vr.c,d))continue
		pushQuad(vr.c-.12,d-1.3,vr.c+.12,d+1.3,.027,dashColor,rng(.72,.98))
	}
	for(const [cx,cz] of crossings){
		for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
			if(!inRoad(cx+dx*9,cz+dz*9,0))continue
			for(let i=-4;i<=4;i++){
				const o=i*.84,tint=rng(.72,.92)
				if(dx)pushQuad(cx+dx*6.1-.72,cz+o-.23,cx+dx*6.1+.72,cz+o+.23,.029,stripeColor,tint)
				else pushQuad(cx+o-.23,cz+dz*6.1-.72,cx+o+.23,cz+dz*6.1+.72,.029,stripeColor,tint)
			}
		}
	}
	const mg=new T.BufferGeometry()
	mg.setAttribute('position',new T.Float32BufferAttribute(mp,3))
	mg.setAttribute('color',new T.Float32BufferAttribute(mc,3))
	mg.setIndex(mi);mg.computeVertexNormals()
	const marks=new T.Mesh(mg,new T.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}))
	marks.receiveShadow=true;marks.castShadow=false;marks.matrixAutoUpdate=false
	scene.add(marks)
}

export function terrain(scene,spots){
	const step=12,half=864,n=Math.round(half*2/step)
	const positions=[],uvs=[],indices=[]
	const grid=Array.from({length:n+1},()=>new Int32Array(n+1).fill(-1))
	const rng=random(409)
	let count=0
	for(let iy=0;iy<=n;iy++){
		for(let ix=0;ix<=n;ix++){
			const jx=(ix>0&&ix<n)?rng(-1.8,1.8):0
			const jz=(iy>0&&iy<n)?rng(-1.8,1.8):0
			let x=-half+ix*step+jx,z=-half+iy*step+jz
			const dist=inland(x,z)
			if(dist<-18)continue
			if(dist<0){
				const a=Math.atan2(z,x),r=coast(a)
				x=Math.cos(a)*r;z=Math.sin(a)*r
			}
			const flat=inRoad(x,z,8)||(Math.abs(x)<42&&Math.abs(z)<40)||dist<12
			const y=dist<=0?-.05:flat?0:rng(-.04,.18)*Math.min(1,(dist-12)/24)
			grid[iy][ix]=count++
			positions.push(x,y,z)
			uvs.push(.5+.5*x/extent,.5-.5*z/extent)
		}
	}
	for(let iy=0;iy<n;iy++){
		for(let ix=0;ix<n;ix++){
			const a=grid[iy][ix],b=grid[iy][ix+1],c=grid[iy+1][ix],d=grid[iy+1][ix+1]
			if(a>=0&&b>=0&&c>=0)indices.push(a,c,b)
			if(b>=0&&d>=0&&c>=0)indices.push(b,c,d)
		}
	}
	const g=new T.BufferGeometry()
	g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
	g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
	g.setIndex(indices)
	g.computeVertexNormals()

	const earth=texture(4096,4096,(c,w)=>paint(c,w,spots))
	earth.magFilter=T.LinearFilter
	earth.minFilter=T.LinearMipmapLinearFilter
	earth.anisotropy=8
	const floor=mesh(scene,g,weather(new T.MeshStandardMaterial({map:earth,roughness:.94,metalness:0,flatShading:true}),true),0,0,0)
	floor.castShadow=false
	roadLayers(scene)

	const sea=new T.ShaderMaterial({
		uniforms:{time:{value:0}},
		vertexShader:`varying vec2 v;
			void main(){v=vec2(position.x,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
		fragmentShader:`varying vec2 v;
		uniform float time;
		void main(){
			float a=atan(v.y,v.x);
			float d=length(v)-5.*sqrt(5.)*(70.+3.2*cos(5.*a-1.)+3.3*sin(3.*a)+2.2*sin(8.*a)+1.12*sin(a*13.+4.)+1.3*cos(17.*a));
			float t=time*.95;
			vec2 p=floor(v*2.5)/2.5;
			float wave=sin(1.4*p.x+t)*sin(p.y*1.8-t*.65);
			d+=.22*wave+.28*sin(t+a*17.);
			vec3 shallow=vec3(.22,.56,.58);
			vec3 mid=vec3(.11,.32,.44);
			vec3 deep=vec3(.06,.16,.27);
			vec3 c=mix(shallow,mid,smoothstep(.0,16.,d));
			c=mix(c,deep,smoothstep(12.,42.,d));
			float foam=1.-smoothstep(.15,.85,d);
			foam+=.28*step(.92,cos(d*1.8+t+wave))*(1.-smoothstep(0.,6.,d));
			gl_FragColor=vec4(mix(c,vec3(.92,.95,.91),clamp(foam,0.,1.)),1.);
			#include <colorspace_fragment>
		}`
	})
	const ocean=place(scene,new T.Mesh(new T.PlaneGeometry(2400,2400),sea),0,-.075,0)
	ocean.rotation.x=-PI/2
	return sea.uniforms.time
}
