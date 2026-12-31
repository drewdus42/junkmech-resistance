import * as T from 'three'
import {extent,shore,waterline} from './geography.js'

// Signed coast distance in metres. Independent of the much coarser land
// triangles so a receding wave can expose sand anywhere along a curved bay.
export function water(scene){
	const pixels=2*extent,depth=new Uint8Array(pixels*pixels)
	for(let j=0;j<pixels;j++)for(let i=0;i<pixels;i++){
		const d=shore(i+.5-extent,j+.5-extent)
		depth[j*pixels+i]=Math.max(0,Math.min(255,Math.round(32-d*4)))
	}
	const depths=new T.DataTexture(depth,pixels,pixels,T.RedFormat)
	depths.magFilter=depths.minFilter=T.LinearFilter
	depths.needsUpdate=true
	const sea=new T.ShaderMaterial({
		transparent:true,depthWrite:false,
		uniforms:{time:{value:0},night:{value:0},depths:{value:depths}},
		vertexShader:`
		uniform sampler2D depths;
		uniform float time;
		varying vec3 world;
		void main(){
			world=(modelMatrix*vec4(position,1.)).xyz;
			vec2 v=world.xz;
			float d=(texture2D(depths,v/${pixels}.0+.5).r*255.-32.)*.25;
			float amp=smoothstep(.6,4.,d)*(.049+.073*smoothstep(4.,23.,d));
			if(distance(v,vec2(-312.,-76.))<150.)amp*=.28;
			world.y+=amp*(sin(dot(v,vec2(.72,.43))+time*1.6)+.65*cos(v.y*1.24-time)+.7*sin(d*.95+time*1.25));
			gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
		}`,
		fragmentShader:`
		varying vec3 world;
		uniform float time,night;
		uniform sampler2D depths;
		float hash(vec2 p){
			vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
			q+=dot(q,q.yzx+33.33);
			return fract((q.x+q.y)*q.z);
		}
		float vnoise(vec2 p){
			vec2 i=floor(p),f=fract(p);
			f=f*f*(3.-2.*f);
			return mix(
				mix(hash(i),hash(i+vec2(1.,0.)),f.x),
				mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),
				f.y
			);
		}
		float fbm(vec2 p){
			return vnoise(p)*.52+vnoise(p*2.17+vec2(4.1,1.9))*.30+vnoise(p*4.43+vec2(9.3,5.7))*.18;
		}
		void main(){
			vec2 v=world.xz;
			float d=(texture2D(depths,v/${pixels}.0+.5).r*255.-32.)*.25;
			if(d< -3.4)discard;
			float lake=1.-smoothstep(135.,155.,distance(v,vec2(-312.,-76.)));
			float t=time*(1.15-.45*lake);
			vec3 eye=normalize(cameraPosition-world);

			// Multi-octave smooth capillary & swell ripples for realistic water normals
			vec2 uv1=v*.24+vec2(t*.18,-t*.24);
			vec2 uv2=v*.68+vec2(-t*.26,t*.32);
			float w1=fbm(uv1);
			float w2=fbm(uv2);
			float eps=.22;
			float hx=(fbm(uv1+vec2(eps*.24,0.))-w1)*.75+(fbm(uv2+vec2(eps*.68,0.))-w2)*.42;
			float hz=(fbm(uv1+vec2(0.,eps*.24))-w1)*.75+(fbm(uv2+vec2(0.,eps*.68))-w2)*.42;
			vec3 baseN=normalize(cross(dFdx(world),dFdy(world)));
			vec3 N=normalize(baseN+vec3(-hx*1.45,0.,-hz*1.45)*(1.-.38*lake));

			float wind=w1,chop=w2;
			float drift=vnoise(v*.14+t*.07);
			float waves=t+drift*2.2+.55*wind;
			float runup=sin(waves)*(.82-.48*lake);
			float front=d+runup+.52*(wind-.5)+.16*(chop-.5);
			float depth=d+.85*wind+drift*1.8;

			// Realistic coastal water absorption: clear shallow turquoise -> deep marine blue
			vec3 shallow=vec3(.16,.54,.52);
			vec3 mid=vec3(.04,.32,.42);
			vec3 deep=vec3(.018,.13,.26);
			vec3 abyss=vec3(.012,.06,.15);
			vec3 c=mix(shallow,mid,smoothstep(-1.,6.,depth));
			c=mix(c,deep,smoothstep(5.,20.,depth));
			c=mix(c,abyss,smoothstep(18.,46.,depth));
			c=mix(c,c*vec3(.78,.86,.80),lake);

			// Physical Schlick Fresnel sky reflection + smooth GGX-like sun specular glint
			vec3 sunDir=normalize(vec3(.56,.58,-.60));
			vec3 skyZenith=mix(vec3(.24,.56,.88),vec3(.02,.04,.10),night);
			vec3 skyHoriz=mix(vec3(.74,.88,.97),vec3(.08,.11,.20),night);
			float fresnel=.03+.97*pow(1.-max(0.,dot(N,eye)),4.2);
			vec3 reflDir=reflect(-eye,N);
			vec3 skyRefl=mix(skyHoriz,skyZenith,smoothstep(0.,.55,max(0.,reflDir.y)));
			float diffuse=.82+.24*max(0.,dot(N,sunDir));
			c*=diffuse;
			c=mix(c,skyRefl,clamp(fresnel*.78,0.,.82));

			vec3 halfV=normalize(sunDir+eye);
			float ndh=max(0.,dot(N,halfV));
			float specBroad=pow(ndh,42.)*.35;
			float specSharp=pow(ndh,260.)*1.65;
			vec3 sunCol=mix(vec3(1.,.94,.82),vec3(.45,.58,.85),night);
			c+=sunCol*(specBroad+specSharp)*(1.-.65*night);

			// Soft natural shoreline foam & trailing lace
			float crest=sin(d*1.48+waves+.5*chop);
			float edge=1.-smoothstep(.08,.22,abs(front+.05));
			float lace=smoothstep(-.16,.14,front)*(1.-smoothstep(.15,1.05,front))*smoothstep(.44,.62,.54*chop+.46*wind);
			float curl=smoothstep(.76,.94,crest+.4*(wind-.5))*smoothstep(.65,1.6,d)*(1.-smoothstep(3.5,10.,d));
			float foam=clamp(max(max(edge*.85,lace*.78),curl*smoothstep(.15,.58,chop)*.72)*(1.-.55*lake),0.,1.);
			vec3 foamCol=mix(vec3(.92,.96,.98),vec3(.24,.30,.42),night);
			c=mix(c,foamCol,foam);

			// Wet sand transition right at the waterline
			vec3 wetSand=mix(vec3(.48,.39,.28),vec3(.07,.08,.12),night);
			c=mix(wetSand,c,smoothstep(-.62,-.18,front));

			// Match scene atmospheric blue/night distance fog seamlessly
			float distFog=smoothstep(95.,275.,distance(cameraPosition,world));
			vec3 fogCol=mix(vec3(.72,.87,.96),vec3(.094,.114,.204),night);
			c=mix(c,fogCol,distFog);
			float alpha=max(.55*smoothstep(-3.2,-1.0,d),smoothstep(-.55,.35,front));
			gl_FragColor=vec4(c,max(alpha,foam*.92));
			#include <colorspace_fragment>
		}`
	})
	// Reuse a single patch, with separately culled tiles for mobile GPUs.
	const patch=new T.PlaneGeometry(92,92,56,56).rotateX(-Math.PI/2)
	for(let i=-11;i<11;i++)for(let j=-11;j<11;j++){
		const x=(i+.5)*92,z=(j+.5)*92
		if(shore(x,z)>72)continue
		const m=new T.Mesh(patch,sea)
		m.position.set(x,waterline,z)
		m.renderOrder=-1
		scene.add(m)
	}
	return sea.uniforms
}
