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
		// Triangular patches, with straight edges like the geometry of the island.
		float facets(vec2 p){
			vec2 i=floor(p),f=fract(p);
			float a=hash(i),b=hash(i+vec2(1,0)),c=hash(i+vec2(0,1)),d=hash(i+1.);
			return f.x+f.y<1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);
		}
		void main(){
			vec2 v=world.xz;
			float d=(texture2D(depths,v/${pixels}.0+.5).r*255.-32.)*.25;
			if(d< -3.4)discard;
			float lake=1.-smoothstep(135.,155.,distance(v,vec2(-312.,-76.)));
			float t=time*(1.35-.57*lake);
			vec3 eye=normalize(cameraPosition-world);
			vec3 N=normalize(cross(dFdx(world),dFdy(world)));
			float horizon=pow(1.-max(0.,eye.y),4.);
			float wind=facets(v*vec2(.44,.85)+t*vec2(.19,-.31));
			float chop=facets(v*vec2(1.7,2.85)+vec2(-.42,.52)*t);
			float drift=facets(v*.18+t*.09);
			float waves=t+drift*2.3+.53*wind;
			float runup=sin(waves)*(.86-.51*lake);
			float front=d+runup+.58*(wind-.5)+.19*(chop-.5);
			float depth=d+.95*wind+drift*2.;
			vec3 c=mix(vec3(.25,.69,.57),vec3(.041,.43,.45),smoothstep(-1.,7.,depth));
			c=mix(c,vec3(.016,.19,.32),smoothstep(6.,23.,depth));
			c=mix(c,vec3(.012,.08,.18),smoothstep(19.,49.,depth));
			c=mix(c,c*vec3(.78,.83,.76),lake);
			float slope=dot(N,normalize(vec3(.56,.6,-.6)));
			c*=.77+floor(slope*11.)*.035+.125*floor(wind*4.)/4.;
			vec3 reflected=reflect(-eye,N);
			float sun=max(0.,dot(reflected,normalize(vec3(.54,.65,-.54))));
			float glint=smoothstep(.84,.88,wind*.62+chop*.38+.11*pow(sun,10.));
			c+=vec3(.69,.88,.91)*glint;
			// Alternating shore break and retreat, with small gaps in the trailing lace.
			float crest=sin(d*1.52+waves+.55*chop);
			float edge=1.-smoothstep(.10,.18,abs(front+.06));
			float lace=smoothstep(-.14,.12,front)*(1.-smoothstep(.13,.98,front))*smoothstep(.48,.56,.56*chop+.44*wind);
			float curl=smoothstep(.79,.93,crest+.42*(wind-.5))*smoothstep(.68,1.6,d)*(1.-smoothstep(3.5,10.,d));
			float foam=max(max(edge,lace),curl*smoothstep(.12,.56,chop)*.88)*(1.-.56*lake);
			c=mix(c,vec3(.83,.95,.88),foam);
			c=mix(vec3(.42,.279,.165),c,smoothstep(-.65,-.21,front));
			c=mix(c,vec3(.69,.76,.78),horizon*.68);
			c*=mix(vec3(1.),vec3(.069,.13,.28),night);
			float alpha=max(.52*smoothstep(-3.2,-1.04,d),smoothstep(-.58,.38,front));
			c=mix(c,mix(vec3(.666,.485,.319),vec3(.014,.015,.039),night),smoothstep(65.,153.,distance(cameraPosition,world)));
			gl_FragColor=vec4(c,max(alpha,foam));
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
