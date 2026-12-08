import { cycleLength } from './locomotionPose';
export { crossedFootstep } from './locomotionPose';

// Travel and long frame gaps reset motion instead of producing a false stride or landing.
export function motionDiscontinuity(distance: number, verticalDistance: number, delta: number, initialized: boolean) {
  return !initialized || distance > 2 || Math.abs(verticalDistance) > 3 || delta > 0.25;
}

export function gaitCycleLength(speed: number) { return cycleLength(speed); }

export function advanceGait(phase: number, distance: number, speed = 3.5) {
  return (phase + Math.max(0, Math.min(distance, 2)) * Math.PI * 2 / gaitCycleLength(speed)) % (Math.PI * 2);
}

export function gaitAmountFor(speed: number) {
  return speed > 0.08 ? Math.min(speed / 1.8, 1) : 0;
}

export function gaitSpeed(distance: number, delta: number) {
  return delta > 0 && distance < 2 ? Math.min(distance / delta, 12) : 0;
}

export const gaitShader = `
uniform float gaitPhase;
uniform float gaitAmount;
uniform float gaitClock;
uniform float gaitAlive;
uniform float gaitDress;
uniform float gaitRig;
uniform float gaitRun;
uniform float gaitLean;
uniform vec2 gaitCarry;
uniform float gaitAir;
uniform float gaitLand;
uniform vec3 gaitMin;
uniform vec3 gaitSize;

float gaitSide(vec3 p) {
  return smoothstep(-0.055, 0.055, (p.x - gaitMin.x) / gaitSize.x - 0.5) * 2.0 - 1.0;
}
float gaitLegTime(vec3 p) { return fract(gaitPhase * 0.15915494 + (gaitSide(p) < 0.0 ? 0.5 : 0.0)); }
float gaitSwing(vec3 p) {
  float support = mix(0.62, 0.44, gaitRun);
  float t = clamp((gaitLegTime(p)-support)/(1.0-support),0.0,1.0);
  return sin(t*3.14159265)*sin(t*3.14159265);
}
float gaitHipDrop() {
  return mix(0.018,0.036,gaitRun)*gaitAmount*(1.0-gaitAir)+gaitLand*0.035;
}
vec3 gaitLegPose(vec3 p) {
  float t=gaitLegTime(p), support=mix(0.62,0.44,gaitRun), reach=mix(0.12,0.18,gaitRun);
  float z;
  if(t<support) z=reach*(1.0-2.0*t/support);
  else {
    float u=(t-support)/(1.0-support), u2=u*u, u3=u2*u;
    float tangent=-2.0*reach*(1.0-support)/support;
    z=(2.0*u3-3.0*u2+1.0)*-reach+(u3-2.0*u2+u)*tangent+(-2.0*u3+3.0*u2)*reach+(u3-u2)*tangent;
  }
  float lift=gaitSwing(p)*mix(0.046,0.105,gaitRun)*gaitAmount;
  float down=mix(0.433-gaitHipDrop()-lift,gaitSide(p)<0.0 ? 0.325 : 0.29,gaitAir);
  z=mix(z*gaitAmount,gaitSide(p)<0.0 ? -0.035 : 0.07,gaitAir);
  float d=clamp(length(vec2(down,z)),0.018,0.433);
  float knee=acos(clamp((d*d-0.225*0.225-0.208*0.208)/(2.0*0.225*0.208),-1.0,1.0));
  float hip=atan(-z,down)-atan(0.208*sin(knee),0.225+0.208*cos(knee));
  float toe=t<support ? mix(-0.09,0.0,clamp(t/support*4.0,0.0,1.0))+mix(0.22,0.38,gaitRun)*clamp((t/support-0.72)/0.28,0.0,1.0) : -0.1*sqrt(max(0.0,gaitSwing(p)));
  return vec3(hip,knee,-hip-knee+toe*gaitAmount*(1.0-gaitAir));
}
float gaitLegMask(vec3 p) {
  float h=(p.y-gaitMin.y)/gaitSize.y;
  return (1.0-smoothstep(0.40,0.55,h))*abs(gaitSide(p))*(1.0-gaitRig);
}
vec3 gaitAngles(vec3 p) {
  float h=(p.y-gaitMin.y)/gaitSize.y;
  vec3 pose=gaitLegPose(p)*gaitLegMask(p);
  pose.x*=mix(1.0,mix(1.0,0.32,smoothstep(0.10,0.20,h)),gaitDress);
  pose.y*=(1.0-smoothstep(0.22,0.31,h))*mix(1.0,mix(1.0,0.28,smoothstep(0.10,0.20,h)),gaitDress);
  pose.z*=1.0-smoothstep(0.04,0.085,h);
  return pose;
}
vec3 gaitRotate(vec3 p,float angle) {
  float s=sin(angle), c=cos(angle);
  return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);
}
vec3 gaitArm(vec3 v,vec3 p) {
  float h=(p.y-gaitMin.y)/gaitSize.y;
  float x=(p.x-gaitMin.x-0.5*gaitSize.x)/gaitSize.y;
  float side=sign(x), width=gaitSize.x/gaitSize.y;
  float reach=smoothstep(0.105,max(0.168,width*0.43),abs(x));
  float weight=reach*smoothstep(0.34,0.45,h)*(1.0-smoothstep(0.76,0.84,h))*(1.0-smoothstep(0.40,0.54,gaitSize.z/gaitSize.y));
  float idle=gaitAlive*(1.0-gaitAmount)*(1.0-gaitAir);
  float rest=mix(0.16,0.36,smoothstep(0.35,0.66,width));
  float lower=-side*weight*(rest-gaitAir*0.12+idle*0.018*sin(gaitClock*1.2+side));
  float s=sin(lower),c=cos(lower);
  vec3 relaxed=vec3(v.x*c-v.y*s,v.x*s+v.y*c,v.z);
  float carry=side<0.0 ? gaitCarry.x : gaitCarry.y;
  float swing=weight*(side*sin(gaitPhase)*gaitAmount*mix(0.27,0.47,gaitRun)*(1.0-gaitAir)-gaitAir*0.21+idle*0.025*sin(gaitClock*1.4+side));
  return gaitRotate(relaxed,mix(swing,-weight*1.39,carry));
}
vec3 gaitHead(vec3 v,vec3 p) {
  float h=(p.y-gaitMin.y)/gaitSize.y;
  float mask=smoothstep(0.75,0.91,h)*gaitAlive*(1.0-gaitAmount)*(1.0-gaitAir);
  float yaw=(sin(gaitClock*0.43)*0.075+sin(gaitClock*0.23)*0.025)*mask;
  vec3 nod=gaitRotate(v,sin(gaitClock*0.79)*0.025*mask);
  return vec3(nod.x*cos(yaw)+nod.z*sin(yaw),nod.y,nod.z*cos(yaw)-nod.x*sin(yaw));
}
vec3 gaitNormal(vec3 n,vec3 p) {
  float h=(p.y-gaitMin.y)/gaitSize.y;
  vec3 angles=gaitAngles(p);
  vec3 normal=gaitHead(gaitArm(gaitRotate(n,angles.x+angles.y+angles.z),p),p);
  return gaitRotate(normal,gaitLean*smoothstep(0.40,0.72,h));
}
vec3 gaitPosition(vec3 p) {
  float h=(p.y-gaitMin.y)/gaitSize.y;
  float centerZ=gaitMin.z+gaitSize.z*0.5;
  vec3 ankle=vec3(p.x,gaitMin.y+gaitSize.y*0.057,centerZ);
  vec3 knee=vec3(p.x,gaitMin.y+gaitSize.y*0.265,centerZ);
  vec3 hip=vec3(p.x,gaitMin.y+gaitSize.y*0.49,centerZ);
  vec3 angles=gaitAngles(p);
  vec3 posed=ankle+gaitRotate(p-ankle,angles.z);
  posed=knee+gaitRotate(posed-knee,angles.y);
  posed=hip+gaitRotate(posed-hip,angles.x);
  vec3 shoulder=vec3(gaitMin.x+0.5*gaitSize.x+sign(p.x-gaitMin.x-0.5*gaitSize.x)*gaitSize.y*0.105,gaitMin.y+gaitSize.y*0.76,centerZ);
  posed=shoulder+gaitArm(posed-shoulder,p);
  vec3 neck=vec3(gaitMin.x+0.5*gaitSize.x,gaitMin.y+0.81*gaitSize.y,centerZ);
  posed=neck+gaitHead(posed-neck,p);
  posed.y-=gaitSize.y*gaitHipDrop()*(1.0-gaitRig);
  posed.y = max(posed.y, gaitMin.y);
  float upper=smoothstep(0.15,0.80,h), idle=gaitAlive*(1.0-gaitAmount)*(1.0-gaitAir);
  posed.x+=gaitSize.y*upper*(sin(gaitClock*0.82)*0.004*idle+sin(gaitPhase)*gaitAmount*0.005);
  posed.y+=gaitSize.y*upper*sin(gaitClock*1.48)*0.0025*idle;
  vec3 waist=vec3(gaitMin.x+0.5*gaitSize.x,gaitMin.y+0.49*gaitSize.y,centerZ);
  posed=waist+gaitRotate(posed-waist,gaitLean*smoothstep(0.40,0.72,h));
  return posed;
}
`;
