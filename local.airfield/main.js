import {prepare,equipment,props} from './hardware.js'
import {hangar,levels} from './hangar.js'

// Only use a renderer we know is already loaded. Private export names can
// change even when the Three.js package and model files remain identical.
export default async function setup(api){
  const path=new URL('./assets/',document.baseURI).href
  const url=path+'boot-BXxf1g9f.js'
  const loaded=performance.getEntriesByName(url).length ||
    [...document.querySelectorAll('link[rel="modulepreload"],script[src]')].some(el=>(el.src||el.href)===url)
  if(!loaded){
    api.warn('Airfield Graphics requires Steam build 27749666. Graphics disabled.')
    return
  }
  let T,core,assets
  try{
    const [game,three,{GLTFLoader}]=await Promise.all([
      import(url),import(path+'three-BqrrMk75.js'),import(path+'GLTFLoader-CmijxN9h.js')
    ])
    // Resolve the full Three.js namespace, never the shifting single-letter class exports.
    T=Object.values(three).find(ns=>ns?.CanvasTexture&&ns?.MeshStandardMaterial&&ns?.WebGLRenderer)
    core={preload:game.o,prop:game.u,Builder:game.Ei,recipe:game.Gj,dialog:game.$a}
    if(!T || !game.Bo?.heavyLander || game.Bo!==api.getTable('CRAFT') ||
       !Object.values(core).every(fn=>typeof fn==='function'))throw Error('Incompatible game renderer')
    assets=await prepare(api,T,core,new GLTFLoader())
  }catch(err){
    api.warn('Airfield Graphics disabled',String(err))
    return
  }
  const gear=equipment(T,assets.kits)
  let game,deck,elapsed=0
  const change=level=>{gear.level=level;field(game);deck?.()}
  const viewer=hangar(api,T,core,assets,gear,change)
  function actor(root){
    if(!root)return
    const type=gear.identify(root)
    if(type)return gear.equip(root,type)
    for(const child of root.children||[]){
      const fitted=actor(child)
      if(fitted)return fitted
    }
  }
  function field(g){
    if(!g)return
    actor(g.ship?.hullProp)
    const plane=g.scene?.children.find(obj=>obj.name===props.albatross)
    if(plane)gear.equip(plane,'albatross')
    for(const b of g.fob?.structures||[]){
      if(b.kind!==props.warehouse||!b.built||b.wrecked||b.removed||!b.g)continue
      const mesh=b.g.getObjectByName('prop:'+props.warehouse)
      if(mesh)gear.equip(mesh,'warehouse')
    }
  }
  api.registerSystem({
    name:'graphics',
    init(g){game=g;deck=null;elapsed=0;viewer.close()},
    siteLoaded:field,liveRestore:field,
    update(g,dt){
      if((elapsed+=dt)<.12)return
      elapsed=0;field(g)
    },
    shipView(view){
      const checked=new WeakMap()
      const scan=()=>{
        for(const [id,record] of view.dock?.models||[]){
          const root=record.g
          if(!root||checked.get(root)===gear.level)continue
          const fit=actor(root)
          if(!fit&&gear.level&&(record.kind==='kestrel'||record.kind==='heavy'))continue
          // Ship view batches the original materials before mod callbacks.
          // Rebuild only this aircraft's batch once, leaving the painted hull
          // alongside its own fittings so all three levels stay switchable.
          const batch=view.ibatch,key='dock:'+id,owner=batch?.owners?.get(key)
          if(fit&&owner?.srcs?.some(mesh=>fit.parts.some(p=>p.obj===mesh))){
            if(!root.visible)continue
            const skip=new Set([...(record.blink||[]),fit.hardware.parent])
            batch.add(key,root,view.ship,{dyn:true,skip,vis:owner.vis,cast:owner.cast})
          }
          checked.set(root,gear.level)
        }
        const plane=view.ship?.children?.find(obj=>obj.name===props.albatross)
        if(plane)gear.equip(plane,'albatross')
      }
      deck=scan
      return {update:scan,dispose(){if(deck===scan)deck=null}}
    },
    shipTabs(g){
      return g===game&&g?.campaign?.ship?[{key:api.id+':graphics',label:'Graphics',icon:'lander',group:'trade',order:1.2,modal:viewer.open}]:[]
    },
    key(g,e){
      if(!e.altKey||e.code!=='KeyG'||e.repeat||viewer.active)return
      change((gear.level+1)%3)
      g.alert?.('Airfield Graphics · '+levels[gear.level],'info',2)
      return true
    }
  })
  api.log('Airfield Graphics ready · Trade > Graphics')
}
