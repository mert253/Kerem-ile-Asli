import * as THREE from 'three';

export type Plant = 'cypress' | 'orchard' | 'scrub';
type Shape = { body: THREE.BufferGeometry; foliage: THREE.BufferGeometry };
const shapes = new Map<string, Shape>();
const up = new THREE.Vector3(0, 1, 0);
const zAxis = new THREE.Vector3(0, 0, 1);
const tau = Math.PI * 2;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x,y,z);

class Surface {
  constructor(public texturedBark = false) {}
  points: number[] = [];
  colors: number[] = [];
  uv: number[] = [];
  faces: number[] = [];
  point(p: THREE.Vector3, tint: THREE.Color, u = 0, t = 0) {
    const index = this.points.length / 3;
    this.points.push(p.x,p.y,p.z);
    this.colors.push(tint.r,tint.g,tint.b);
    this.uv.push(u,t);
    return index;
  }
  finish() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(this.points,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    geometry.setIndex(this.faces);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
  }
}

function shade(hex: string, light: number) {
  return new THREE.Color(hex).multiplyScalar(light);
}

function branch(surface: Surface, start: THREE.Vector3, end: THREE.Vector3, base: number, tip: number, seed: number) {
  const length = start.distanceTo(end);
  const direction = end.clone().sub(start).normalize();
  const side = direction.clone().cross(Math.abs(direction.y) < .92 ? up : zAxis).normalize();
  const front = direction.clone().cross(side);
  const sides = base > .13 ? 9 : 5;
  const index = surface.points.length / 3;
  const sections = base < .1 ? 1 : 2;
  for (let row = 0; row <= sections; row++) {
    const t = row / sections;
    const center = start.clone().lerp(end,t);
    const radius = THREE.MathUtils.lerp(base,tip,t) * (t === .5 ? .94 : 1);
    for (let j = 0; j < sides; j++) {
      const a = tau * j / sides;
      const furrow = 1 + .10 * Math.cos(a * 3 + seed);
      const vertex = center.clone().addScaledVector(side,Math.cos(a)*radius*furrow).addScaledVector(front,Math.sin(a)*radius*furrow);
      surface.point(vertex,shade(surface.texturedBark ? '#fff8e9' : '#8c7a61',
        .84 + .12*t + .08*Math.sin(a*3+seed) + .04*Math.cos(a*2)),
        j / sides, t * length * .85);
      if (row) {
        const k = index + row*sides+j, next = index+row*sides+(j+1)%sides;
        surface.faces.push(k-sides,next-sides,k, next-sides,next,k);
      }
    }
  }
}

// UV 0.5,0 is the painted stem base. It lands on a woody fork; the free end
// and folded centre give the spray thickness from above and at glancing angles.
function sprig(surface: Surface, foot: THREE.Vector3, angle: number, rise: number, reach: number, halfWidth: number, light: number) {
  const radial = v(Math.sin(angle),0,Math.cos(angle));
  const side = v(Math.cos(angle),0,-Math.sin(angle));
  const end = foot.clone().addScaledVector(radial,reach).addScaledVector(up,rise);
  const middle = foot.clone().lerp(end,.52).addScaledVector(radial,.18*halfWidth);
  const base = surface.point(foot.clone().addScaledVector(side,-halfWidth),shade('#dfebd6',light*.78),0,0);
  surface.point(foot.clone().addScaledVector(side,halfWidth),shade('#dfebd6',light*.78),1,0);
  surface.point(middle,shade('#f4f6e7',light),.5,.52);
  surface.point(end.clone().addScaledVector(side,-halfWidth*.8),shade('#fffff3',light*1.08),0,1);
  surface.point(end.clone().addScaledVector(side,halfWidth*.8),shade('#fffff3',light*1.08),1,1);
  for (const i of [0,1,2, 0,2,3, 3,2,4, 4,2,1]) surface.faces.push(base+i);
}

function growCypress(body: Surface, leaves: Surface, seed: number) {
  branch(body,v(0,-.44,0),v(.025,1.25,0),.25,.14,seed);
  const rows = 17, sides = 13, base = body.points.length/3;
  const radiusAt = (t: number) => .025 + 1.03*Math.pow(Math.max(0,1-t),.63)*(1-Math.exp(-t*16));
  const spine = (t: number) => v(.10*Math.sin(t*3+seed)*t,.57+7.73*t,.12*Math.cos(t*4+seed)*t);
  for (let row=0; row<=rows; row++) {
    const t=row/rows, center=spine(t), rad=radiusAt(t);
    for (let j=0; j<sides; j++) {
      const a=tau*j/sides;
      const channel=.77+.11*Math.sin(a*5+t*3+seed)+.1*Math.cos(a*3-t*6)+.06*Math.sin(row*1.8+j);
      const r=rad*channel;
      const p=center.clone().add(v(Math.sin(a)*r, .045*Math.cos(a*4+t*9)*Math.sin(Math.PI*t), Math.cos(a)*r));
      body.point(p,shade('#506b4a',.63+.25*t+.15*Math.cos(a*4+t*9)+.15*channel));
      if(row) {
        const k=base+row*sides+j, n=base+row*sides+(j+1)%sides;
        body.faces.push(k-sides,n-sides,k, n-sides,n,k);
      }
    }
  }
  for (let row=0; row<12; row++) for(let j=0;j<9;j++) {
    const t=.035+(row+(Math.sin(j*9+row)*.22))/13;
    const a=tau*j/9+row*2.39+seed*.62, r=radiusAt(t);
    const foot=spine(t).add(v(Math.sin(a)*r*.64,0,Math.cos(a)*r*.64));
    sprig(leaves,foot,a,.48+.26*(1-t)+.14*Math.sin(j*5+row),
      .11+r*(.37+.13*Math.sin(a*7)),.10+r*.37,.74+.18*t+.16*Math.sin(j*7+row*.8));
  }
}

function crownShell(surface: Surface, seed: number, inner: boolean) {
  // A pair of leaf-covered, irregular canopies gives the crown depth. Their
  // overlapping alpha cutouts retain fine openings throughout the silhouette.
  const shape = new THREE.SphereGeometry(1, 24, 16);
  const positions = shape.attributes.position;
  const uv = shape.attributes.uv;
  const start = surface.points.length / 3;
  const size = inner ? .84 : 1;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
    const fold = 1 + .075 * Math.sin(x * 9 + z * 7 + seed) * Math.cos(y * 7 - seed)
      + .045 * Math.sin(x * 14 - z * 9 + seed * 2);
    const light = .72 + .15 * y + .06 * Math.sin(x * 11 + z * 13 + seed);
    surface.point(v(x * (2.02 + .13 * Math.sin(seed)) * fold * size + .11 * y,
      4.22 + y * 1.58 * fold * size + .18 * Math.sin(z * 3 + seed) * x,
      z * (1.84 + .12 * Math.cos(seed)) * fold * size),
      shade(inner ? '#b1c2a0' : '#d1dfba', inner ? light * .8 : light),
      uv.getX(i) * 3 + (inner ? .47 : 0), uv.getY(i) * 2 + (inner ? .39 : 0));
  }
  for (let i = 0; i < shape.index!.count; i++) surface.faces.push(start + shape.index!.getX(i));
  shape.dispose();
}

function growOrchard(body: Surface, leaves: Surface, seed: number) {
  const knee=v(.18*Math.sin(seed+1),1.52,.16*Math.cos(seed+1));
  const fork=v(.08,2.72,-.08);
  branch(body,v(0,-.44,0),knee,.34,.23,seed);
  branch(body,knee,fork,.235,.15,seed+1);
  for (let j=0;j<5;j++) {
    const a=tau*j/5+seed;
    branch(body,v(.02,.35,0),v(Math.sin(a)*.58,-.19,Math.cos(a)*.58),.15,.026,j);
  }
  for (let b=0;b<8;b++) {
    const a=b*2.4+seed*.86;
    const center=b===7;
    const spread=center?.19:1.12+.31*Math.sin(b*7+seed);
    const anchor=knee.clone().lerp(fork,(b+.5)/8);
    const elbow=v(Math.sin(a)*spread*.60,2.72+.14*b,Math.cos(a)*spread*.60);
    const end=v(Math.sin(a+.16)*spread,center?5.18:3.18+.18*(b%5),Math.cos(a+.16)*spread);
    branch(body,anchor,elbow,.14-.005*b,.091,b+seed);
    branch(body,elbow,end,.092,.036,b+seed+.2);
    for(let j=0;j<3;j++) {
      const angle=a+(j-1)*.89 + Math.sin(b+j*9)*.17;
      const reach=center?.39:.46+.2*Math.cos(j+b);
      const endTwig=end.clone().add(v(Math.sin(angle)*reach,.22+.12*(j%2),Math.cos(angle)*reach));
      branch(body,end,endTwig,.038,.009,j+b*5);
      for(let i=0;i<6;i++) {
        const turn=angle+(i-2.5)*.89;
        const rise = i === 0 && !center ? -.43+.12*Math.sin(b+j) : .53+.24*Math.sin(b*7+j+i);
        sprig(leaves,endTwig,turn,rise,.50+.23*(i%3),.38+.07*(j%2),
          .81+.13*Math.cos(b*2+j+i*4)+(center?.07:0));
      }
    }
  }
  crownShell(leaves, seed, false);
  crownShell(leaves, seed + .54, true);
}

function growScrub(body: Surface, leaves: Surface, seed: number) {
  for (let i=0; i<21; i++) {
    const a=i*2.4+seed*.5;
    const r=.22+.15*(i%4);
    const foot=v(Math.sin(a)*r,2.76+.18*(i%3),Math.cos(a)*r);
    sprig(leaves,foot,a,.98+.25*(i%4),.48+.27*(i%4),.42+.09*(i%3),.85+.14*Math.sin(i+seed));
  }
  // Ground-level stems connect the sparse inner shoots of each hedge.
  for(let i=0;i<4;i++) {
    const a=i*2.4+seed;
    branch(body,v(0,2.6,0),v(Math.sin(a)*.68,3.36,Math.cos(a)*.68),.075,.02,seed+i);
  }
}

export function treeShape(plant: Plant, seed: number) {
  const key=plant+seed;
  const cached=shapes.get(key);
  if(cached) return cached;
  const body=new Surface(plant !== 'cypress'), leaves=new Surface();
  if(plant==='cypress') growCypress(body,leaves,seed);
  else if(plant==='orchard') growOrchard(body,leaves,seed);
  else growScrub(body,leaves,seed);
  const shape={body:body.finish(),foliage:leaves.finish()};
  shapes.set(key,shape);
  return shape;
}
