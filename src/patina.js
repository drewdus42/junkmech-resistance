import * as T from 'three'

// Clean low-poly surface grading: crisp faceted shading with subtle vertical
// ground-bounce ambient occlusion so buildings, mechs and props sit naturally.
export const finish={steel:0,brick:1,stone:2,leaf:3,hide:4,road:5,panel:6,wood:7}

const vertexShared='varying vec3 vLowPolyPos;\n'
const terrainNoise=`
float jmHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
float jmNoise(vec2 p){
	vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
	return mix(mix(jmHash(i),jmHash(i+vec2(1.,0.)),f.x),mix(jmHash(i+vec2(0.,1.)),jmHash(i+vec2(1.,1.)),f.x),f.y);
}
`
export function weather(material,terrain=false){
	material.flatShading=true
	material.onBeforeCompile=shader=>{
		shader.vertexShader=vertexShared+shader.vertexShader.replace('#include <begin_vertex>',`
			#include <begin_vertex>
			vLowPolyPos=position;`)
		shader.fragmentShader=(terrain?terrainNoise:'')+vertexShared+shader.fragmentShader.replace('#include <color_fragment>',`
			#include <color_fragment>
			${terrain?`
			// World-space multi-scale grain keeps dirt, grass & yards crisp up close and fades cleanly at distance.
			vec2 gp=vLowPolyPos.xz;
			float px=length(fwidth(gp));
			float g1=jmNoise(gp*9.0+3.7)*2.0-1.0;
			float g2=jmNoise(gp*2.4+17.0)*2.0-1.0;
			float g3=jmNoise(gp*.52+5.0)*2.0-1.0;
			float f1=1.0-smoothstep(.28,1.05,px*9.0);
			float f2=1.0-smoothstep(.45,1.65,px*2.4);
			diffuseColor.rgb*=1.0+f1*g1*.075+f2*g2*.062+g3*.045;
			diffuseColor.rgb*=mix(vec3(1.0),vec3(1.05,1.0,.92),clamp(g2*.5+.5,0.,1.)*f2*.6);
			`:`
			diffuseColor.rgb*=mix(.86,1.04,smoothstep(-.05,2.4,vLowPolyPos.y));
			`}
		`)
	}
	material.customProgramCacheKey=()=>terrain?'lowpoly-terrain':'lowpoly-mesh'
	return material
}
export function cloneFinish(m){
	const copy=m.clone()
	copy.flatShading=m.flatShading
	copy.onBeforeCompile=m.onBeforeCompile
	copy.customProgramCacheKey=m.customProgramCacheKey
	return copy
}
