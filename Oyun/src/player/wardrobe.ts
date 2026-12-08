import * as THREE from 'three';
import { defaultSazStyle, type SazStyle } from '../data/learning';

export const wardrobeUniforms = {
  wardrobeAmount: { value: 0 }, wardrobeTint: { value: new THREE.Color('#ae5166') },
  wardrobeKerem: { value: 0 }, wardrobeSaz: { value: 0 },
  wardrobeWood: { value: new THREE.Color('#6e472e') }, wardrobeFace: { value: new THREE.Color('#c69b60') },
  wardrobeOrnament: { value: 0 }, wardrobeWoven: { value: 0 },
};
export function updateWardrobe(equipped: readonly string[], character: 'asli' | 'kerem', style: SazStyle = defaultSazStyle) {
  wardrobeUniforms.wardrobeAmount.value = equipped.includes(character === 'asli' ? 'entari' : 'kaftan') ? 1 : 0;
  wardrobeUniforms.wardrobeTint.value.set(character === 'asli' ? '#bc5b76' : '#397c7a');
  wardrobeUniforms.wardrobeKerem.value = character === 'kerem' ? 1 : 0;
  wardrobeUniforms.wardrobeSaz.value = character === 'kerem' && equipped.some(id => id === 'saz' || id === 'usta-sazi') ? 1 : 0;
  wardrobeUniforms.wardrobeWood.value.set(style.wood === 'kiraz' ? '#964f39' : '#6e472e');
  wardrobeUniforms.wardrobeFace.value.set(style.color === 'bordo' ? '#8c344c' : style.color === 'turkuaz' ? '#387e78' : '#c69b60');
  wardrobeUniforms.wardrobeOrnament.value = style.ornament === 'yildiz' || equipped.includes('usta-sazi') ? 1 : 0;
  wardrobeUniforms.wardrobeWoven.value = style.strap === 'dokuma' ? 1 : 0;
}
const smooth = (a: number, b: number, value: number) => { const t=Math.max(0,Math.min(1,(value-a)/(b-a))); return t*t*(3-2*t); };
/** Measured on the original single-mesh Kerem scan, in its normalized bounding coordinates.
 * Original bbox: (-.648437,-.951468,-.302342)..(.647135,.950602,.301078).
 * No mesh is removed, replaced, hidden or added: only the baked instrument's color changes.
 */
export function instrumentMask(x: number,y: number,z: number) {
  const bulb=1-smooth(.88,1.02,Math.hypot((x-.595)/.112,(y-.575)/.108));
  const neck=(1-smooth(.011,.027,Math.abs(x-(1.194-y))))*smooth(.64,.68,y)*(1-smooth(.985,1.02,y));
  return Math.max(bulb,neck)*(1-smooth(.25,.39,z));
}

/** Changes private player materials, retaining the original scan geometry, textures and relief. */
export function injectWardrobe(shader: Parameters<THREE.Material['onBeforeCompile']>[0], min: THREE.Vector3, size: THREE.Vector3) {
  Object.assign(shader.uniforms, wardrobeUniforms);
  shader.uniforms.wardrobeMin = { value: min.clone() };
  shader.uniforms.wardrobeSize = { value: size.clone() };
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 wardrobeMin; uniform vec3 wardrobeSize; varying vec3 wardrobePoint;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nwardrobePoint = (position - wardrobeMin) / wardrobeSize;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
    uniform float wardrobeAmount; uniform vec3 wardrobeTint; varying vec3 wardrobePoint;
    uniform float wardrobeKerem; uniform float wardrobeSaz; uniform vec3 wardrobeWood; uniform vec3 wardrobeFace;
    uniform float wardrobeOrnament; uniform float wardrobeWoven;`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 wp=wardrobePoint;
      float bulb=1.0-smoothstep(.88,1.02,length(vec2((wp.x-.595)/.112,(wp.y-.575)/.108)));
      float neck=(1.0-smoothstep(.011,.027,abs(wp.x-(1.194-wp.y))))*smoothstep(.64,.68,wp.y)*(1.0-smoothstep(.985,1.02,wp.y));
      float instrument=max(bulb,neck)*(1.0-smoothstep(.25,.39,wp.z))*wardrobeKerem;
      float frontStrap=smoothstep(.58,.72,wp.z)*(1.0-smoothstep(.012,.027,abs(wp.x-(1.16*wp.y-.315))));
      float backStrap=(1.0-smoothstep(.31,.46,wp.z))*(1.0-smoothstep(.012,.027,abs(wp.x-(1.10-.90*wp.y))));
      float strap=max(frontStrap,backStrap)*smoothstep(.54,.58,wp.y)*(1.0-smoothstep(.80,.85,wp.y))*(1.0-instrument)*wardrobeKerem;
      float garment=smoothstep(.08,.16,wp.y)*(1.0-smoothstep(.71,.78,wp.y));
      garment*=1.0-smoothstep(.34,.46,abs(wp.x-.5));
      garment*=1.0-max(instrument,strap);
      float lightness=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
      vec3 dyed=wardrobeTint*(.24+lightness*1.5);
      float braid=pow(max(0.0,cos(wp.x*92.0)*sin(wp.y*155.0)),12.0);
      dyed=mix(dyed,vec3(.68,.43,.12),braid*.65);
      diffuseColor.rgb=mix(diffuseColor.rgb,dyed,garment*wardrobeAmount*.72);
      float face=bulb*(1.0-smoothstep(.12,.23,wp.z));
      vec3 woodColor=mix(wardrobeWood,wardrobeFace,face)*(.35+lightness*1.2);
      vec2 emblem=vec2(wp.x-.595,(wp.y-.575)*.95);
      float angle=atan(emblem.y,emblem.x);
      float star=1.0-smoothstep(.021+.008*cos(angle*5.0),.026+.008*cos(angle*5.0),length(emblem));
      woodColor=mix(woodColor,vec3(.91,.70,.27),star*wardrobeOrnament*face);
      diffuseColor.rgb=mix(diffuseColor.rgb,woodColor,instrument*wardrobeSaz*.85);
      float weave=step(.5,fract((wp.x+wp.y)*160.0));
      vec3 strapColor=mix(vec3(.28,.17,.085),mix(vec3(.66,.18,.26),vec3(.82,.57,.26),weave),wardrobeWoven);
      strapColor*=.45+lightness*1.15;
      diffuseColor.rgb=mix(diffuseColor.rgb,strapColor,strap*wardrobeSaz*.82);`);
}
