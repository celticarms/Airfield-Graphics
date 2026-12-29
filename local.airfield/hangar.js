// Local inspection window. Render on demand, never run a second simulation.
const labels={albatross:'Albatross',mule:'Mule',kestrel:'Kestrel',warehouse:'Bulk Warehouse'}
const titles={albatross:'A-06   /   Heavy lift',mule:'HL-2   /   Freight',kestrel:'K-01   /   Utility',warehouse:'Cold store   /   Supply'}
export const levels=['Original','Enhanced','Ultra']
const order=['albatross','mule','kestrel','warehouse']
export function hangar(api,T,core,assets,gear,change){
  let dialog,renderer,stage,canvas,scene,cam,host,now,first,next,drag
  const enabled=order.filter(k=>assets.kits[k])
  let kind=enabled[0],split=true,yaw=.93,tilt=.52,zoom=1,version=0
  const button=(key,k,label)=>'<button class="ui-btn ui-btn--sm" data-'+key+'="'+k+'">'+label+'</button>'
  const bar='display:flex;flex-wrap:wrap;gap:7px;align-items:center'
  function html(){return `<div data-flight-finish style="display:grid;gap:12px">
    <div style="${bar}">${enabled.map(k=>button('subject',k,labels[k])).join('')}
      <span style="flex:1"></span>${button('compare','both','Compare')}${button('compare','single','Full view')}</div>
    <div data-stage style="height:clamp(205px,47vh,500px);position:relative;border:1px solid #536878;background:#0c161f;overflow:hidden">
      <div data-floor style="position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(ellipse at 48% 50%,#394b58 0%,#192836 54%,#0c151e 95%)"></div>
      <div data-render style="position:absolute;inset:0"></div>
      <div data-caption style="position:absolute;inset:0;pointer-events:none;color:#e1edf3;font-weight:700;letter-spacing:2px;font-size:13px"></div>
    </div>
    <div style="${bar}"><span class="ui-label">Visual quality</span>
      ${levels.map((x,i)=>button('finish',i,x)).join('')}<span style="flex:1"></span>
      ${button('angle','normal','Reset view')}${button('angle','light','Night')}</div>
    <small style="line-height:1.45">Drag to rotate · Scroll to zoom · Alt+G cycles quality in the field. Quality applies to the live models for this session.</small>
  </div>`}
  let dusk=false,key,fill,edge
  function reset(){
    yaw=kind==='warehouse'?.78:.94
    tilt=kind==='warehouse'?.67:kind==='albatross'?.58:.49
    zoom=1
  }
  function refresh(){
    if(!host)return
    for(const [key,val] of Object.entries({subject:kind,compare:split?'both':'single',finish:gear.level})){
      for(const b of host.querySelectorAll('[data-'+key+']')){
        const yes=b.getAttribute('data-'+key)===String(val)
        b.classList.toggle('ui-btn--primary',yes)
        b.setAttribute('aria-pressed',String(yes))
      }
    }
    const night=host.querySelector('[data-angle="light"]')
    night.innerText=dusk?'Daylight':'Night'
    const panel=host.querySelector('[data-floor]')
    panel.style.backgroundSize=split?'50% 100%':'100% 100%'
    panel.style.opacity=dusk?.39:1
    const badge=(text,left,color)=>'<span style="position:absolute;left:calc('+left+'% + 17px);top:15px;border-left:3px solid '+color+';padding-left:9px">'+text+'</span>'
    const current=levels[gear.level].toUpperCase()
    stage.innerHTML=(split?badge('ORIGINAL',0,'#98b0ba')+'<span style="position:absolute;left:50%;height:100%;border-left:1px solid #48606a"></span>':'')+
      badge(current,split?50:0,'#ffbf54')+'<span style="position:absolute;left:18px;bottom:15px;color:#a6bfc7">'+titles[kind].toUpperCase()+'</span>'
  }
  function draw(){
    if(!first||!next||!renderer||!host?.isConnected)return
    const width=canvas.clientWidth,height=canvas.clientHeight
    if(!height||!width)return
    const ratio=Math.min(2,2500/width)
    const w=Math.floor(width*ratio/2)*2,h=Math.round(height*ratio)
    if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false)
    const pane=split?w/2:w
    const [mid,span]=({albatross:[2.47,22.7],mule:[3.49,27.6],kestrel:[1.74,16.65],warehouse:[4.15,42.5]})[kind]
    const heightLimit=kind==='warehouse'?span*.84:span*(.46+.42*Math.sin(tilt))
    const size=Math.max(span*h/pane,heightLimit)/zoom
    Object.assign(cam,{left:-size*pane/h/2,right:size*pane/h/2,top:size/2,bottom:-size/2})
    cam.updateProjectionMatrix()
    cam.position.set(70*Math.cos(yaw)*Math.cos(tilt),mid+70*Math.sin(tilt),70*Math.sin(yaw)*Math.cos(tilt))
    cam.lookAt(0,mid,0)
    fill.intensity=dusk?.54:1.63;key.intensity=dusk?.44:2.21;edge.intensity=dusk?1.2:2.04
    renderer.setScissorTest(true)
    const part=(offset,stock)=>{
      first.visible=stock;next.visible=!stock
      renderer.setViewport(offset,0,pane,h)
      renderer.setScissor(offset,0,pane,h)
      renderer.render(scene,cam)
    }
    if(split)part(0,true)
    part(split?pane:0,false)
    renderer.setScissorTest(false)
  }
  async function select(name){
    const token=++version
    kind=name;reset();refresh()
    delete stage.dataset.ready
    const waiting=host.querySelector('[data-render]')
    waiting.style.visibility='hidden'
    const base=await assets.sample(name)
    if(token!==version||!host)return
    first?.removeFromParent();next?.removeFromParent()
    first=base;next=first.clone(true)
    scene.add(first,next)
    gear.equip(next,kind)
    draw()
    waiting.style.visibility='visible'
    stage.dataset.ready=name
  }
  function fail(e){
    api.warn('Graphics preview',String(e))
    if(stage)stage.textContent='Preview unavailable on this build.'
  }
  function attach(body){
    host=body;stage=body.querySelector('[data-caption]')
    try{
      renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
      canvas=renderer.domElement
      canvas.style.cssText='width:100%;height:100%;display:block;cursor:grab;touch-action:none'
      canvas.tabIndex=0;canvas.setAttribute('aria-label','Drag to rotate, use arrow keys or scroll to zoom')
      body.querySelector('[data-render]').appendChild(canvas)
      scene=new T.Scene();cam=new T.OrthographicCamera(-1,1,1,-1,.1,180)
      key=new T.DirectionalLight(0xffedcc,2.21);key.position.set(11,18,7)
      fill=new T.HemisphereLight(0xdeecff,0x91a7b9,1.63)
      edge=new T.DirectionalLight(0x96dafe,2.04);edge.position.set(-12,9,-8)
      scene.add(key,fill,edge)
      canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,tilt]}
      canvas.onpointermove=e=>{
        if(!drag)return
        yaw=drag[2]+(e.clientX-drag[0])*.012
        tilt=Math.max(.03,Math.min(1.53,drag[3]+(e.clientY-drag[1])*.01))
        draw()
      }
      canvas.onlostpointercapture=()=>{drag=null}
      canvas.onwheel=e=>{e.preventDefault();zoom=Math.min(2.3,Math.max(.68,zoom*Math.exp(-e.deltaY*.0012)));draw()}
      canvas.onkeydown=e=>{
        if(!e.key.startsWith('Arrow'))return
        e.preventDefault();e.stopPropagation()
        if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=e.key==='ArrowRight'?.16:-.16
        else tilt=Math.max(.03,Math.min(1.53,tilt+(e.key==='ArrowUp'?.12:-.12)))
        draw()
      }
      for(const b of body.querySelectorAll('[data-subject]'))b.onclick=()=>select(b.dataset.subject).catch(fail)
      for(const b of body.querySelectorAll('[data-compare]'))b.onclick=()=>{split=b.dataset.compare==='both';refresh();draw()}
      for(const b of body.querySelectorAll('[data-finish]'))b.onclick=()=>{change(+b.dataset.finish);gear.equip(next,kind);refresh();draw()}
      for(const b of body.querySelectorAll('[data-angle]'))b.onclick=()=>{if(b.dataset.angle==='light')dusk=!dusk;else reset();refresh();draw()}
      window.addEventListener('resize',draw)
      select(kind).catch(fail)
    }catch(e){fail(e)}
  }
  function clear(){
    ++version;window.removeEventListener('resize',draw)
    renderer?.dispose();renderer?.forceContextLoss()
    host=first=next=scene=cam=key=fill=edge=stage=canvas=renderer=drag=dialog=null
  }
  return {open(){
    if(!dialog?.open)dialog=core.dialog({id:'airfield-graphics',title:'Airfield Graphics',icon:'lander',width:1240,html,after:attach,onClose:clear})
    return dialog
  },get active(){return !!dialog?.open},close(){dialog?.close()}}
}
