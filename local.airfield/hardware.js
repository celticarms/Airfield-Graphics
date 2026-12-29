import {coated} from './finish.js'

export const props={mule:'dropHeavyLander',kestrel:'dropKestrelHull',warehouse:'local.freight:bulkWarehouse',albatross:'local.freight:albatross'}
export const token='local.airfield:hardware'
const lampPoints={
  mule:[[7.13,5.68,5.29,.99],[5.68,5.87,6.7,.65]],
  kestrel:[[7.068,1.48,.42,.54],[-.92,3.24,4.52,.47]],
  albatross:[[8.37,2.34,1.33,.99],[2.33,3.49,8.57,.83],[-3.97,3.49,8.57,.66]],
  warehouse:[[12.13,5.82,3.15,1.39],[12.13,5.82,8.55,1.39],[-13.16,8.89,11.2,.86],[9.2,8.89,11.2,.86]]
}
function glows(T){
  const c=document.createElement('canvas');c.width=c.height=64
  const ctx=c.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32)
  for(const [r,a] of [[0,.98],[.12,.59],[.3,.22],[.61,.072],[1,0]])gradient.addColorStop(r,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64)
  const texture=new T.CanvasTexture(c),cache=new Map()
  function lens(color){
    if(!cache.has(color))cache.set(color,new T.SpriteMaterial({map:texture,color,opacity:.86,transparent:true,blending:2,depthWrite:false,toneMapped:false}))
    return cache.get(color)
  }
  return kind=>{
    const group=new T.Group()
    group.name='local.airfield:lamps'
    for(const [x,y,z,size] of lampPoints[kind])for(const s of [-1,1]){
      const color=kind==='warehouse'?(x>11?0xffd295:0xff492d):
        (z<5.4&&x>4?0xb2f6ff:s>0?0x4cffaa:0xff342a)
      const obj=new T.Sprite(lens(color))
      obj.position.set(x,y,z*s);obj.scale.setScalar(size)
      obj.raycast=()=>{}
      group.add(obj)
    }
    return group
  }
}

export async function prepare(api,T,core,loader){
  const freight=api.mods.has('local.freight')
  const supported=Object.keys(props).filter(k=>freight||k==='mule'||k==='kestrel')
  const kits={},load=async url=>{
    const res=await fetch(url)
    if(!res.ok)throw Error('Cannot load '+url)
    return (await loader.parseAsync(await res.arrayBuffer(),'')).scene
  }
  const lamps=glows(T)
  await Promise.all(supported.map(async kind=>{
    const template=await load(api.url+'models/'+kind+'.glb')
    template.name=token
    template.traverse(o=>{
      if(!o.isMesh)return
      if(o.material.name==='Airfield optics')o.material=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
      else {o.castShadow=true;o.receiveShadow=true}
    })
    const halo=lamps(kind)
    template.add(halo)
    kits[kind]=template
  }))
  const craft=api.getTable('CRAFT')
  const compareCache=new Map()
  async function buildSample(kind){
    if(kind==='albatross'){
      const m=await load(new URL('../local.freight/models/albatross.glb',api.url))
      m.name=props[kind]
      m.getObjectByName('SupplyPallet').visible=false
      return m
    }
    const id=props[kind]
    await core.preload([id])
    if(kind==='warehouse'){
      const model=core.prop(id,[28,10,24])
      // The game keeps the warehouse atlas in its own WebGL context. Create
      // a private material from Port Freight's registered construction recipe
      // for both sides of the inspection window. Leave the world atlas alone.
      const source=model.material.map
      if(source?.atlasThumb){
        const builder=new core.Builder(id)
        core.recipe(id).build(builder)
        const {geometry}=builder.bake()
        const map=new T.CanvasTexture(builder.cv)
        map.colorSpace=source.colorSpace
        map.magFilter=source.magFilter
        map.minFilter=source.minFilter
        model.geometry=geometry
        model.material=model.material.clone()
        model.material.map=map
      }
      return model
    }
    const row=craft[kind==='mule'?'heavyLander':'kestrel']
    const model=core.prop(id,row.bbox)
    // The inspection scene includes the optional freight fittings in both views.
    // Use the installed meshes. The original hull always comes from the game.
    if(freight&&globalThis.__sys?.get('mod:local.freight:fittings')){
      const trim=await load(new URL('../local.freight/models/'+kind+'.glb',api.url))
      const ray=new T.Raycaster()
      model.updateMatrixWorld(true)
      for(const mount of [...trim.children]){
        const axis=/^(Rib|Locker|Cheek)/.test(mount.name)?'z':'y'
        const start=mount.position.clone(),sign=axis==='y'?1:Math.sign(start.z)
        const dir=new T.Vector3()
        start[axis]=35*sign;dir[axis]=-sign
        ray.set(start,dir)
        const contact=ray.intersectObject(model,true)[0]
        if(!contact)mount.removeFromParent()
        else mount.position[axis]=contact.point[axis]
      }
      trim.name='local.freight:fittings'
      const group=new T.Group();group.add(model,trim);return group
    }
    return model
  }
  async function sample(kind){
    if(!compareCache.has(kind))compareCache.set(kind,buildSample(kind))
    return (await compareCache.get(kind)).clone(true)
  }
  return {kits,sample}
}

export function equipment(T,kits){
  const seen=new WeakMap(),coats=new WeakMap()
  const quality={value:1}
  let level=2
  function paint(base,kind){
    if(!coats.has(base))coats.set(base,new Map())
    const group=coats.get(base)
    if(!group.has(kind))group.set(kind,coated(T,base,kind,quality))
    return group.get(kind)
  }
  function equip(root,kind,tier=level){
    if(!root||!kits[kind]||!root.traverse)return
    let rec=seen.get(root)
    if(!rec){
      if(!tier||root.children.some(o=>o.name===token))return
      const parts=[],hardware=kits[kind].clone(true)
      // No added picking surfaces or collision shapes.
      hardware.traverse(obj=>{if(obj.isMesh||obj.isSprite)obj.raycast=()=>{}})
      root.traverse(obj=>{
        if(!obj.isMesh||!obj.material||Array.isArray(obj.material))return
        if(kind!=='albatross'&&obj.name!=='prop:'+props[kind])return
        const base=obj.material,finish=paint(base,kind)
        if(finish!==base)parts.push({obj,base,finish})
      })
      if(!parts.length)return
      root.add(hardware)
      rec={hardware,halos:hardware.getObjectByName('local.airfield:lamps'),parts}
      seen.set(root,rec)
    }
    if(rec.tier!==tier){
      rec.hardware.visible=tier>0
      rec.halos.visible=tier===2
      for(const {obj,base,finish} of rec.parts){
        if(obj.material===base||obj.material===finish)obj.material=tier?finish:base
      }
      rec.tier=tier
    }
    return rec
  }
  function identify(root){
    const id=root?.userData?.propId||root?.name?.replace(/^prop:/,'')
    if(id===props.mule)return 'mule'
    if(id===props.kestrel)return 'kestrel'
    if(id===props.albatross)return 'albatross'
    if(id===props.warehouse)return 'warehouse'
  }
  return {equip,identify,get level(){return level},set level(v){
    if(![0,1,2].includes(v))return
    level=v;quality.value=v===2?1:0
  }}
}
