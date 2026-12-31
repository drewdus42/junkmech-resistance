import * as T from 'three'

// Realistic PBR surface weathering & procedural micro-material shader.
// Uses per-vertex finishID (steel, brick, stone, leaf, hide, road, panel, wood) and
// world-space multi-octave noise to drive realistic roughness, metalness, grime, and micro-grain.
export const finish={steel:0,brick:1,stone:2,leaf:3,hide:4,road:5,panel:6,wood:7}

const noiseGLSL=`
float jmHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
float jmNoise(vec2 p){
	vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
	return mix(mix(jmHash(i),jmHash(i+vec2(1.,0.)),f.x),mix(jmHash(i+vec2(0.,1.)),jmHash(i+vec2(1.,1.)),f.x),f.y);
}
float jmFbm(vec2 p){
	return jmNoise(p)*.55+jmNoise(p*2.13+7.3)*.30+jmNoise(p*4.41+19.1)*.15;
}
`

export function weather(material,terrain=false){
	material.flatShading=false
	const hasFinish=!!material.vertexColors&&!terrain
	material.onBeforeCompile=shader=>{
		const vHeader=`varying vec3 vPbrPos;\nvarying vec3 vPbrWorld;\nvarying vec3 vPbrNorm;\n${hasFinish?'attribute float finishID;\nvarying float vFinishID;\n':''}`
		const fHeader=`${noiseGLSL}\nvarying vec3 vPbrPos;\nvarying vec3 vPbrWorld;\nvarying vec3 vPbrNorm;\n${hasFinish?'varying float vFinishID;\n':''}`
		shader.vertexShader=vHeader+shader.vertexShader.replace('#include <begin_vertex>',`
			#include <begin_vertex>
			vPbrPos=position;
			vPbrWorld=(modelMatrix*vec4(position,1.0)).xyz;
			vPbrNorm=normalize(mat3(modelMatrix)*normal);
			${hasFinish?'vFinishID=finishID;':''}
		`)
		shader.fragmentShader=fHeader+shader.fragmentShader
			.replace('#include <color_fragment>',`
				#include <color_fragment>
				${terrain?`
				// Multi-scale realistic soil, grass & asphalt micro-texture fading smoothly with pixel footprint.
				vec2 gp=vPbrPos.xz;
				float px=length(fwidth(gp));
				float g1=jmNoise(gp*11.0+3.7)*2.0-1.0;
				float g2=jmNoise(gp*2.8+17.0)*2.0-1.0;
				float g3=jmNoise(gp*.55+5.0)*2.0-1.0;
				float f1=1.0-smoothstep(.25,1.1,px*11.0);
				float f2=1.0-smoothstep(.45,1.7,px*2.8);
				diffuseColor.rgb*=1.0+f1*g1*.085+f2*g2*.072+g3*.052;
				// Subtle moisture/sun-dappled tint variation across natural ground.
				diffuseColor.rgb*=mix(vec3(.96,.98,1.0),vec3(1.05,1.02,.94),clamp(g2*.5+.5,0.,1.)*f2*.65);
				`:`
				// Triplanar-style micro-weathering + realistic ground-contact ambient occlusion.
				vec3 wn=abs(normalize(vPbrNorm));
				vec2 triUV=wn.y>.55?vPbrWorld.xz:(wn.x>.5?vPbrWorld.zy:vPbrWorld.xy);
				float wear=jmFbm(triUV*2.6);
				float fine=jmNoise(triUV*14.0);
				float ao=mix(.78,1.05,smoothstep(-.05,2.2,vPbrPos.y));
				${hasFinish?`
				float isLeaf=step(2.5,vFinishID)*step(vFinishID,3.5);
				float isWood=step(6.5,vFinishID);
				// Foliage gets warm sunlit top-scatter; metal/concrete get realistic grime & subtle patina.
				vec3 leafTint=mix(vec3(.88,.94,.86),vec3(1.08,1.10,.92),clamp(vPbrNorm.y*.5+.5,0.,1.));
				float grime=mix(.90,1.08,wear)*mix(.96,1.04,fine);
				diffuseColor.rgb*=mix(vec3(grime*ao),leafTint*mix(.92,1.06,wear),isLeaf);
				diffuseColor.rgb*=mix(1.0,mix(.92,1.06,jmNoise(triUV*vec2(2.0,16.0))),isWood);
				`:`
				diffuseColor.rgb*=ao*mix(.92,1.06,wear)*mix(.97,1.03,fine);
				`}
				`}
			`)
			.replace('#include <roughnessmap_fragment>',`
				#include <roughnessmap_fragment>
				${terrain?`
				vec2 rgp=vPbrPos.xz;
				float rN=jmFbm(rgp*1.6);
				roughnessFactor=clamp(.76+.20*rN,.62,.98);
				`:`
				vec3 rwn=abs(normalize(vPbrNorm));
				vec2 rUV=rwn.y>.55?vPbrWorld.xz:(rwn.x>.5?vPbrWorld.zy:vPbrWorld.xy);
				float rPatina=jmFbm(rUV*3.2);
				${hasFinish?`
				float rLeaf=step(2.5,vFinishID)*step(vFinishID,3.5);
				float rStone=step(.5,vFinishID)*step(vFinishID,2.5);
				float rSteel=step(vFinishID,.5)+step(5.5,vFinishID)*step(vFinishID,6.5);
				float baseR=mix(.68,.36,clamp(rSteel,0.,1.));
				baseR=mix(baseR,.86,rStone);
				baseR=mix(baseR,.78,rLeaf);
				roughnessFactor=clamp(baseR+(rPatina-.5)*.26,.22,.96);
				`:`
				roughnessFactor=clamp(roughnessFactor+(rPatina-.5)*.22,.24,.94);
				`}
				`}
			`)
			.replace('#include <metalnessmap_fragment>',`
				#include <metalnessmap_fragment>
				${terrain?`
				metalnessFactor=0.02;
				`:hasFinish?`
				float mSteel=step(vFinishID,.5)+step(5.5,vFinishID)*step(vFinishID,6.5);
				float mLeaf=step(2.5,vFinishID)*step(vFinishID,3.5);
				metalnessFactor=clamp(mix(.06,.46,clamp(mSteel,0.,1.))*(1.-mLeaf),0.,0.65);
				`:`
				metalnessFactor=clamp(metalnessFactor,0.04,0.55);
				`}
			`)
	}
	material.customProgramCacheKey=()=>terrain?'pbr-terrain-v2':(hasFinish?'pbr-mesh-v2':'pbr-surf-v2')
	return material
}
export function cloneFinish(m){
	const copy=m.clone()
	copy.flatShading=m.flatShading
	copy.onBeforeCompile=m.onBeforeCompile
	copy.customProgramCacheKey=m.customProgramCacheKey
	return copy
}
