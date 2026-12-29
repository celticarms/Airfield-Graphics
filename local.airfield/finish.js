// The standard material still handles the game's shadow maps, fog and exposure.
// Coordinates are local to the part, so the finish moves with the aircraft.
const surface = `
varying vec3 afPos;
uniform float afQuality;
float afInterval(float p,float w) {
  return 1.-smoothstep(w,w+max(.003,fwidth(p)),abs(p));
}
float afPanel(float p){
  float g=abs(fract(p+.5)-.5);
  float d=max(fwidth(p),.0005);
  return (1.-smoothstep(.006,.013+d,g))*(1.-smoothstep(.025,.115,d));
}
`
const paint = `
vec3 afInk = diffuseColor.rgb;
vec3 pAf = afPos;
float afY = dot(afInk,vec3(.22,.68,.10));
float afGlass = 0.;
#ifdef AF_MULE
  // Bronze load decks, slate pressure hull and a pair of longitudinal rescue stripes.
  vec3 hullAf = vec3(.095,.158,.205);
  float lineAf = afInterval(abs(pAf.z)-2.58,.23);
  float beltAf = afInterval(pAf.y-4.2,.23);
  float padAf = step(4.13,abs(pAf.z))*smoothstep(4.1,5.25,pAf.y);
  float aftAf = (1.-smoothstep(-8.2,-7.85,pAf.x))*(1.-afInterval(pAf.x+9.,.65));
  float trimAf = max(max(lineAf*smoothstep(5.36,5.92,pAf.y),beltAf),max(padAf,aftAf));
  hullAf=mix(hullAf,vec3(.99,.32,.034),trimAf);
  hullAf=mix(hullAf,vec3(.89,.91,.80),afInterval(abs(pAf.z)-2.02,.086));
  afGlass=step(8.7,pAf.x)*step(4.93,pAf.y)*(1.-smoothstep(.028,.062,afY));
  afInk=mix(afInk,hullAf*clamp(afY*6.5,.16,1.4),.84*(1.-smoothstep(.29,.64,afY)));
#elif defined(AF_KESTREL)
  // Blue-green reconnaissance enamel. Keep the original insignia and cockpit.
  vec3 hullAf = mix(vec3(.035,.225,.255),vec3(.097,.353,.38),smoothstep(.4,3.,pAf.y));
  float bladeAf=afInterval(pAf.x+3.89-abs(pAf.z)*.17,.35);
  float stripeAf=max(afInterval(pAf.x-2.39,.162),afInterval(pAf.y-1.49,.108));
  hullAf=mix(hullAf,vec3(.86,.89,.83),max(bladeAf,stripeAf));
  hullAf=mix(hullAf,vec3(1.,.37,.043),max(afInterval(pAf.x+3.23-abs(pAf.z)*.17,.143),afInterval(pAf.y-.64,.18)));
  afGlass=step(3.3,pAf.x)*step(1.7,pAf.y)*(1.-smoothstep(.021,.048,afY));
  float idAf=smoothstep(.05,.25,afInk.r-afInk.b);
  afInk=mix(afInk,hullAf*clamp(afY*6.,.11,1.34),.86*(1.-idAf)*(1.-smoothstep(.34,.62,afY)));
#elif defined(AF_WAREHOUSE)
  float railAf=afInterval(pAf.y-3.76,.104);
  float dockAf=afInterval(pAf.y-1.19,.304);
  vec3 paintAf=mix(vec3(.046,.145,.216),vec3(.156,.255,.326),smoothstep(.6,8.,pAf.y));
  float neutralAf=1.-smoothstep(.06,.19,max(afInk.r,afInk.b)-min(afInk.g,afInk.r));
  vec3 sideAf=mix(vec3(.017,.60,.60),vec3(1.,.415,.025),step(0.,pAf.z));
  afInk=mix(afInk,paintAf*clamp(afY*5.8,.14,1.5),.66*neutralAf*(1.-smoothstep(.28,.64,afY)));
  afInk=mix(afInk,sideAf,max(railAf,dockAf)*.83);
#elif defined(AF_IVORY)
  float bandAf = afInterval(pAf.x-3.12,.404);
  float tileAf=afInterval(pAf.x+3.96,.21);
  afInk=mix(vec3(.81,.86,.865),vec3(.023,.155,.213),max(bandAf,tileAf));
#elif defined(AF_GLASS)
  afGlass=1.;
#elif defined(AF_GOLD)
  afInk=vec3(.995,.264,.017);
#endif
// Triplanar seams with derivative filtering to avoid shimmer at tactical zoom.
#if defined(AF_IVORY) || defined(AF_MULE) || defined(AF_KESTREL) || defined(AF_WAREHOUSE)
  vec3 axesAf=abs(normalize(cross(dFdx(pAf),dFdy(pAf))));
  vec3 uvAf=pAf*vec3(.74,1.21,.87)+vec3(.19,.31,.27);
  #ifdef AF_WAREHOUSE
    uvAf*=.47;
  #endif
  float lineworkAf=dot(vec3(afPanel(uvAf.x),afPanel(uvAf.y),afPanel(uvAf.z)),1.-smoothstep(vec3(.6),vec3(.97),axesAf));
  float dustAf=(fract(sin(dot(floor(pAf*58.),vec3(21.1,14.3,71.7)))*176.0)-.5)*(1.-smoothstep(.012,.069,length(fwidth(pAf))));
  afInk*=clamp(1.-.43*lineworkAf+.086*dustAf,.38,1.13);
#endif
diffuseColor.rgb=mix(afInk,vec3(.017,.117,.218),afGlass);
`
const finish = `
  vec3 viewAf=normalize(vViewPosition);
  float edgeAf=pow(1.-clamp(dot(viewAf,normal),0.,1.),3.);
  vec3 specAf=reflect(-viewAf,normal);
  float sheenAf=pow(max(0.,dot(specAf,normalize(vec3(-.53,.62,.58)))),12.);
  float skyAf=smoothstep(-.36,.36,specAf.y);
  vec3 coatAf=mix(vec3(.011,.019,.031),vec3(.17,.32,.44),skyAf);
  float windowAf=exp(-abs(specAf.y-.255)*15.)+0.32*exp(-abs(specAf.y-.41)*75.);
  outgoingLight+=afQuality*(coatAf*(.055+.51*edgeAf)+sheenAf*vec3(.114,.137,.17));
  outgoingLight=mix(outgoingLight,vec3(.003,.009,.031)+coatAf*.24+
    vec3(.22,.52,.71)*(windowAf+.7*edgeAf+.27*sheenAf),afGlass*.88);
`
const styles={'Armoured glass':'GLASS','Sensor crystal':'GLASS','Porcelain enamel':'IVORY','Marigold':'GOLD'}
export function coated(T,base,kind,quality){
  if(!base||base.transparent||base.isShaderMaterial||(!base.isMeshLambertMaterial&&!base.isMeshStandardMaterial))return base
  const role=kind==='albatross'?styles[base.name]||'METAL':kind.toUpperCase()
  const mat=base.isMeshStandardMaterial?base.clone():new T.MeshStandardMaterial({
    map:base.map,color:base.color,vertexColors:base.vertexColors,side:base.side,
    alphaTest:base.alphaTest,flatShading:base.flatShading,fog:base.fog,metalness:.16,roughness:.43
  })
  mat.name='local.airfield:'+role
  if(role==='GLASS'){mat.roughness=.14;mat.metalness=.4}
  const program=base.customProgramCacheKey?.()||''
  mat.customProgramCacheKey=()=>mat.name+'/2/'+program
  mat.onBeforeCompile=(shader,renderer)=>{
    shader.uniforms.afQuality=quality
    shader.vertexShader='varying vec3 afPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nafPos=position;')
    shader.fragmentShader='#define AF_'+role+'\n'+surface+shader.fragmentShader
      .replace('#include <map_fragment>','#include <map_fragment>\n'+paint)
      .replace('#include <opaque_fragment>',finish+'\n#include <opaque_fragment>')
    // Preserve native mesh motion (notably the refrigeration fans), edge
    // shading and visibility effects on the live material.
    base.onBeforeCompile?.(shader,renderer)
  }
  return mat
}
