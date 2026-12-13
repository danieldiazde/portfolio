/* GLSL for the desert scene. Shared chunks are concatenated into each program. */

export const COMMON = /* glsl */ `
uniform float uPh;   // loop phase, 0..2pi over the 12 s period
uniform float uAmp;
uniform float uDith;
uniform vec2 uOff;
uniform vec3 uSunDir;
uniform float uExposure;

const vec2 WIND = vec2(-0.45, 0.893);

float hash21(vec2 p){
  vec3 p3 = fract(vec3(p.xyx) * .1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec2 hash22(vec2 p){
  vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f*f*f*(f*(f*6.-15.)+10.);
  float a = hash21(i), b = hash21(i+vec2(1,0)), c = hash21(i+vec2(0,1)), d = hash21(i+vec2(1,1));
  return mix(mix(a,b,u.x), mix(c,d,u.x), u.y);
}
float fbm(vec2 p){
  float s = 0., a = .5;
  for(int i=0;i<3;i++){ s += a*vnoise(p); p = mat2(1.6,1.2,-1.2,1.6)*p; a *= .5; }
  return s / .875;
}

// Asymmetric dune profile: gentle windward rise, sharp crest, steep lee fall.
float prof(float t){
  const float c = 0.74;
  return t < c ? pow(t/c, 1.5) : pow((1.-t)/(1.-c), 1.2);
}
float duneProf(float x){
  float d = 0.02;
  return .25*prof(fract(x-d)) + .5*prof(fract(x)) + .25*prof(fract(x+d));
}

float terrain(vec2 pw){
  vec2 w = WIND;
  vec2 a = vec2(-w.y, w.x);
  float macro = fbm(pw*0.005 + 11.);
  float warp  = fbm(pw*0.010 + 3.7) - .5;
  float q = dot(pw, w), r = dot(pw, a);
  float ph1 = q/62. + warp*1.7 + 0.32*sin(r/52. + warp*2.);
  float am1 = mix(.5, 1., vnoise(vec2(r*0.011, q*0.004) + 5.));
  float d1 = duneProf(ph1) * am1;
  vec2 w2 = vec2(cos(.45)*w.x - sin(.45)*w.y, sin(.45)*w.x + cos(.45)*w.y);
  float ph2 = dot(pw, w2)/17. + (fbm(pw*0.04 + 9.) - .5)*1.9;
  float d2 = duneProf(ph2) * (.35 + .65*vnoise(pw*0.02 + 2.));
  float det = fbm(pw*0.14) * .22;
  return (d1*7.2 + d2*(.6 + d1*.9) + macro*3.2 + det) * uAmp;
}
`;

export const SKY = /* glsl */ `
float dayK(){ return smoothstep(-0.14, 0.14, uSunDir.y); }
vec3 sunColor(float k){
  return mix(vec3(1.0, 0.30, 0.10), vec3(1.0, 0.52, 0.22), k);
}
vec3 skyCol(vec3 d, float core){
  float k = dayK();
  float y = max(d.y, 0.);
  vec3 zenN = pow(vec3(.02,.022,.045), vec3(2.2));
  vec3 horN = pow(vec3(.10,.06,.08), vec3(2.2));
  vec3 zenD = pow(vec3(.10,.09,.19), vec3(2.2));
  vec3 horD = pow(vec3(.93,.43,.19), vec3(2.2));
  vec3 zen = mix(zenN, zenD, k);
  vec3 hor = mix(horN, horD, k);
  vec3 col = mix(hor, zen, smoothstep(0., 1., pow(y, .42)));
  float sd = clamp(dot(d, uSunDir), -1., 1.);
  vec3 sc = sunColor(k);
  float tw = smoothstep(-0.3, 0.0, uSunDir.y);
  vec2 hz = normalize(d.xz + 1e-5), sz = normalize(uSunDir.xz + 1e-5);
  float az = max(dot(hz, sz), 0.);
  col += sc * exp(-y*7.) * pow(az, 4.) * .42 * tw;
  float ang = acos(sd);
  // soft bloom: wide halo + tight glow, no hard-edged disc
  float bloom = exp(-ang/.16)*.34 + exp(-ang/.55)*.10 + exp(-pow(ang/.03, 2.0))*3.2 + exp(-ang/.012)*.9;
  col += sc * (pow(max(sd,0.), 6.)*.16 + core*bloom) * tw;
  col += vec3(1., .86, .64) * core * exp(-pow(ang/.016, 2.0)) * 4.0 * smoothstep(-.03, .03, d.y);
  return col;
}
vec3 skyColor(vec3 d){ return skyCol(d, 1.); }
vec3 skyFog(vec3 d){ return skyCol(d, 0.); }
vec3 finish(vec3 c){
  c *= uExposure;
  c = (c*(2.51*c + .03)) / (c*(2.43*c + .59) + .14);
  return pow(clamp(c, 0., 1.), vec3(1./2.2));
}
`;

export const TERRAIN_VERT = /* glsl */ `
${COMMON}
varying vec3 vWorld;
void main(){
  vec3 p = position;
  p.y = terrain(p.xz + uOff);
  vWorld = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}
`;

export const TERRAIN_FRAG = /* glsl */ `
${COMMON}
${SKY}
varying vec3 vWorld;
vec2 rot(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(c*v.x - s*v.y, s*v.x + c*v.y); }
void main(){
  vec3 V = cameraPosition - vWorld;
  float dist = length(V); V /= dist;
  vec2 pw = vWorld.xz + uOff;
  // very subtle heat shimmer near the horizon
  float shim = smoothstep(120., 420., dist) * (1. - smoothstep(.02, .12, V.y));
  vec2 pwS = pw + shim * .22 * vec2(sin(uPh*2. + pw.y*.021 + pw.x*.005), cos(uPh*2. + pw.x*.017));
  float fp = length(fwidth(pw));
  float e = max(.07, fp*1.3);
  float h = terrain(pwS);
  float hx = terrain(pwS + vec2(e,0.));
  float hz = terrain(pwS + vec2(0.,e));
  vec3 n = normalize(vec3(h-hx, e, h-hz));

  // wind ripples: two crossfaded layers (different direction / wavelength), drifting downwind
  const float RK = 16.5;
  float wl = 6.2832/RK;
  float dfade = exp(-dist/48.);
  float fA = (1. - smoothstep(wl*.10/.88, wl*.38/.88, fp)) * dfade;
  float fB = (1. - smoothstep(wl*.10/1.2, wl*.38/1.2, fp)) * dfade;
  float f2 = (1. - smoothstep(wl*.10/2.3, wl*.38/2.3, fp)) * dfade;
  vec2 dA = rot(WIND, -.2), dB = rot(WIND, .34);
  float kA = RK*.88, kB = RK*1.2;
  float big = fbm(pw*.05 + 1.3) - .5;
  float phA = dot(pw, dA)*kA + (fbm(pw*.9) - .5)*5.5 + big*14. - uPh*3.;
  float phB = dot(pw, dB)*kB + (fbm(pw*1.1 + 8.) - .5)*5.5 - big*11. - uPh*2.;
  float rrA = cos(phA + .6*sin(phA)) * (1. + .6*cos(phA));
  float rrB = cos(phB + .6*sin(phB)) * (1. + .6*cos(phB));
  float wB = smoothstep(.3, .7, fbm(pw*.022 + 3.));
  vec2 rv = mix(dA*rrA*fA, dB*rrB*fB, wB);
  float slopeMask = mix(1., .45, smoothstep(.55, .95, 1. - n.y));
  n.xz -= rv * .16 * slopeMask;
  float ph2 = dot(pw, rot(WIND, .8))*RK*2.3 + fbm(pw*2.)*6. - uPh*2.;
  n.xz -= vec2(WIND.y, -WIND.x) * cos(ph2) * .05 * f2;
  n = normalize(n);

  vec3 L = normalize(uSunDir);
  float k = dayK();
  vec3 sc = sunColor(k);

  // soft, long cast shadows along the sun direction
  float sh = 1.;
  vec2 ld = normalize(L.xz + 1e-5);
  float slope = L.y / max(length(L.xz), .05);
  float dd[6];
  dd[0]=1.6; dd[1]=4.5; dd[2]=10.; dd[3]=20.; dd[4]=36.; dd[5]=64.;
  for(int i=0;i<6;i++){
    float hh = terrain(pw + ld*dd[i]);
    float occ = hh - (h + slope*dd[i]);
    sh = min(sh, 1. - smoothstep(-.1, 1.2 + dd[i]*.06, occ));
  }
  float sunUp = smoothstep(-.03, .05, L.y);

  float ndl = dot(n, L);
  float diff = max(ndl, 0.);
  float sss = pow(clamp(ndl*.5 + .5, 0., 1.), 4.);

  // albedo
  float nz = fbm(pw*.06)*.7 + .125 + (vnoise(pw*1.7) - .5)*.07*(1. - smoothstep(.03, .2, fp));
  vec3 sandA = pow(vec3(.80,.50,.30), vec3(2.2));
  vec3 sandB = pow(vec3(.93,.70,.46), vec3(2.2));
  vec3 sandC = pow(vec3(.62,.33,.24), vec3(2.2));
  vec3 alb = mix(sandA, sandB, smoothstep(.25,.75,nz));
  alb = mix(alb, sandC, smoothstep(.5,.9, fbm(pw*.025+4.))*.45);

  // warm key, cool sky fill
  float ao = mix(.6, 1., smoothstep(0., 6., h));
  vec3 skyA = skyColor(normalize(vec3(0., .5, -1.)));
  vec3 cool = mix(vec3(.05,.07,.13), vec3(.17,.25,.46), k);
  vec3 warmBounce = skyColor(vec3(0.,.02,-1.)) * .16;
  vec3 amb = (cool*mix(.55, 1., n.y) + warmBounce) * ao * (.3 + .6*k);
  vec3 direct = sc * 4.7 * diff * sh * sunUp;
  // subsurface-like glow around the terminator / lit crests
  vec3 backs = sc * vec3(1., .42, .2) * sss * mix(.1, .6, sh) * sunUp * 1.05;
  vec3 col = alb * (amb + direct + backs);

  // sheen + rim
  vec3 H = normalize(L + V);
  col += sc * pow(max(dot(n, H), 0.), 40.) * .18 * sh * sunUp;
  col += skyA * pow(1. - max(dot(n, V), 0.), 4.) * .1;

  // sparkle
  vec2 cell = floor(pw*70.);
  float hs = hash21(cell);
  vec3 rn = normalize(n + (vec3(hash22(cell+3.1), hash21(cell+7.7)) - .5)*1.4);
  float sp = step(.82, hs) * pow(max(dot(rn, H), 0.), 140.);
  col += sc * sp * 2.2 * sh * sunUp * (1. - smoothstep(.006, .02, fp)) * exp(-dist/60.);

  // aerial perspective with height falloff (valleys hazier, crests clearer)
  float hd = .7 + 1.6*exp(-max(vWorld.y, 0.)*.22);
  float fogD = 1. - exp(-pow(dist*.0013, 1.3) * hd);
  vec3 fd = normalize(vec3(-V.x, .015, -V.z));
  col = mix(col, skyFog(fd), fogD);

  col = finish(col);
  float g = hash21(gl_FragCoord.xy);
  col += (g - .5) * uDith;
  gl_FragColor = vec4(col, 1.);
}
`;

export const SKY_VERT = /* glsl */ `
varying vec2 vNdc;
void main(){ vNdc = position.xy; gl_Position = vec4(position.xy, 1., 1.); }
`;

export const SKY_FRAG = /* glsl */ `
${COMMON}
${SKY}
uniform mat4 uInvProj;
uniform mat4 uCamWorld;
varying vec2 vNdc;
void main(){
  vec4 v = uInvProj * vec4(vNdc, 1., 1.);
  vec3 dv = normalize(v.xyz / v.w);
  vec3 d = normalize((uCamWorld * vec4(dv, 0.)).xyz);
  vec3 col = finish(skyColor(d));
  float g = hash21(gl_FragCoord.xy);
  col += (g - .5) * uDith;
  gl_FragColor = vec4(col, 1.);
}
`;

export const PARTICLE_VERT = /* glsl */ `
${COMMON}
attribute vec4 aSeed;
uniform float uPx;
varying float vA;
void main(){
  vec3 s = aSeed.xyz;
  float ph = uPh;
  float spd = .5 + 3.4*aSeed.w*aSeed.w;
  vec2 box = vec2(90., 80.);
  // each grain streams downwind along its own streak exactly once per loop, fading in/out at the ends
  float u = fract(fract(s.x*91.3 + s.z*37.1 + aSeed.w*13.7) + ph/6.2831853);
  vec2 p = vec2((s.x-.5)*box.x, -4. - s.z*box.y) + WIND*spd*12.*(u - .5);
  p += .5*vec2(sin(ph + s.z*30.), cos(ph + s.x*30.));
  float gh = terrain(p + uOff);
  float hop = abs(sin(ph*(2. + floor(aSeed.w*3.)) + s.y*40.)) * .22;
  float y = gh + .05 + pow(s.y, 2.5)*1.5 + hop;
  vec4 mv = viewMatrix * vec4(p.x, y, p.y, 1.);
  gl_Position = projectionMatrix * mv;
  float size = (.012 + aSeed.w*.018) * uPx / -mv.z;
  gl_PointSize = clamp(size, 1., 4.*uPx/1000.);
  float edge = smoothstep(0.,.2,u)*smoothstep(1.,.8,u);
  float twinkle = .75 + .25*sin(ph*2. + s.y*60.);
  vA = edge * (1. - smoothstep(25., 75., -mv.z)) * (.2 + .3*aSeed.w) * twinkle * min(1., size);
}
`;

export const PARTICLE_FRAG = /* glsl */ `
${COMMON}
${SKY}
varying float vA;
void main(){
  vec2 c = gl_PointCoord - .5;
  float m = smoothstep(.5, .1, length(c));
  float k = dayK();
  vec3 col = sunColor(k) * 1.1 * smoothstep(-.05, .05, uSunDir.y) + skyColor(vec3(0.,.1,-1.))*.6;
  gl_FragColor = vec4(finish(col), vA * m);
}
`;

// Wispy sand spindrift streaming downwind off the sharp crests.
export const DRIFT_VERT = /* glsl */ `
${COMMON}
attribute vec4 aInst; // dune slot, crest slot, sub-streak, seed
varying vec2 vUv;
varying float vAlpha;
varying float vSeed;
varying vec3 vWorld;
void main(){
  vec2 w = WIND;
  vec2 pr = vec2(-w.y, w.x);
  float qc = dot(uOff, w), rc = dot(uOff, pr);
  float nAbs = aInst.x + NN*floor((floor(qc/62.) - aInst.x)/NN + .5);
  float mAbs = aInst.y + NM*floor((floor(rc/CELL) - aInst.y)/NM + .5);
  float r = (mAbs + hash21(vec2(nAbs, mAbs) + aInst.z*17.))*CELL;
  float q = (nAbs + .74)*62.;
  for(int i = 0; i < 4; i++){
    vec2 pw = w*q + pr*r;
    float warp = fbm(pw*.01 + 3.7) - .5;
    float ph = q/62. + warp*1.7 + .32*sin(r/52. + warp*2.);
    q += (nAbs + .74 - ph)*62.*.85;
  }
  vec2 pw0 = w*q + pr*r;
  float amp = smoothstep(.45, 1., mix(.5, 1., vnoise(vec2(r*.011, q*.004) + 5.)));

  float u = position.x;
  float len = 10. + 28.*aInst.w*aInst.w;
  vec2 pwv = pw0 + w*(u*len);
  float g0 = terrain(pw0);
  float g = terrain(pwv);
  float y = max(g + .1, g0 + .35 + 1.7*u - .6*u*u);
  vec3 wp = vec3(pwv.x - uOff.x, y, pwv.y - uOff.y);
  vec3 toCam = cameraPosition - wp;
  float dist = length(toCam);
  vec3 across = normalize(cross(toCam, vec3(w.x, 0., w.y)));
  float hw = max((.12 + .22*fract(aInst.w*7.))*(1. + 1.4*u), dist*.0026);
  wp += across * position.y * hw;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.);

  float pulse = .5 + .5*sin(uPh + aInst.w*40. + aInst.z*9.);
  pulse = pulse*pulse*(3. - 2.*pulse);
  float win = 1. - smoothstep(.55, .95, length(pw0 - uOff)/(62.*NN*.5));
  vAlpha = amp * (.2 + .8*pulse) * win * smoothstep(20., 55., dist) * smoothstep(0., .14, u) * (1. - smoothstep(.5, 1., u));
  vUv = vec2(u, position.y);
  vSeed = aInst.w;
  vWorld = wp;
}
`;

export const DRIFT_FRAG = /* glsl */ `
${COMMON}
${SKY}
varying vec2 vUv;
varying float vAlpha;
varying float vSeed;
varying vec3 vWorld;
void main(){
  float across = 1. - abs(vUv.y);
  across = across*across*(3. - 2.*across);
  // looping scroll: two layers cross-faded over the period
  float lp = uPh/6.2831853;
  vec2 fb = vec2(vUv.x*6. + vSeed*30., vUv.y*2.2 + vSeed*9.);
  float fn = mix(vnoise(fb - vec2(lp*7., 0.)), vnoise(fb - vec2((lp - 1.)*7., 0.)), lp);
  float fil = smoothstep(.2, .85, fn);
  float a = vAlpha * across * (.3 + .7*fil) * .8;
  if(a < .003) discard;
  vec3 V = cameraPosition - vWorld;
  float dist = length(V); V /= dist;
  vec3 L = normalize(uSunDir);
  float k = dayK();
  float sunUp = smoothstep(-.05, .06, L.y);
  float glow = 1. + 1.1*pow(max(dot(-V, L), 0.), 5.);   // forward-scattered backlight
  vec3 col = sunColor(k) * 1.05 * glow * sunUp + vec3(.17,.25,.46)*.12*k;
  float fogD = 1. - exp(-pow(dist*.0017, 1.3));
  col = mix(col, skyFog(normalize(vec3(-V.x, .015, -V.z))), fogD);
  gl_FragColor = vec4(finish(col), a);
}
`;
