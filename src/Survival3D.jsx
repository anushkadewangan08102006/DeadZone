import React, { useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei/core/ContactShadows.js'
import { Sparkles } from '@react-three/drei/core/Sparkles.js'
import * as THREE from 'three'

const GEO = {
  torso: new THREE.CylinderGeometry(.28,.34,.72,7), head: new THREE.IcosahedronGeometry(.22,1), helmet: new THREE.SphereGeometry(.25,8,5),
  leg: new THREE.CylinderGeometry(.1,.13,.53,6), arm: new THREE.CylinderGeometry(.085,.105,.48,6), foot: new THREE.BoxGeometry(.17,.1,.3),
  backpack: new THREE.BoxGeometry(.36,.48,.22), rifle: new THREE.BoxGeometry(.105,.105,.78), stock: new THREE.BoxGeometry(.15,.19,.24),
  zombieBody: new THREE.CylinderGeometry(.27,.34,.76,6), zombieHead: new THREE.IcosahedronGeometry(.24,1), zombieArm: new THREE.CylinderGeometry(.085,.12,.58,5),
  eye: new THREE.SphereGeometry(.035,6,4), bullet: new THREE.IcosahedronGeometry(.09,1), pickup: new THREE.BoxGeometry(.36,.28,.27),
  trunk: new THREE.CylinderGeometry(.14,.2,1.35,6), canopy: new THREE.ConeGeometry(1.15,2.15,6), rock: new THREE.DodecahedronGeometry(.55,0),
  barrel: new THREE.CylinderGeometry(.3,.34,.85,8), crate: new THREE.BoxGeometry(.92,.82,.92), lamp: new THREE.CylinderGeometry(.09,.12,2.6,5),
  muzzle: new THREE.IcosahedronGeometry(.14,1),
}
const MAT = {
  player:new THREE.MeshStandardMaterial({color:'#78835b',roughness:.92}), pants:new THREE.MeshStandardMaterial({color:'#343a32',roughness:1}),
  skin:new THREE.MeshStandardMaterial({color:'#b39a7e',roughness:.95}), helmet:new THREE.MeshStandardMaterial({color:'#424a36',roughness:.86}),
  pack:new THREE.MeshStandardMaterial({color:'#4b513a',roughness:1}), gun:new THREE.MeshStandardMaterial({color:'#272d2a',metalness:.55,roughness:.44}),
  boot:new THREE.MeshStandardMaterial({color:'#171d1a',roughness:1}),
  zombie:[new THREE.MeshStandardMaterial({color:'#687755',roughness:1}),new THREE.MeshStandardMaterial({color:'#66534b',roughness:1}),new THREE.MeshStandardMaterial({color:'#596c69',roughness:1})],
  rot:new THREE.MeshStandardMaterial({color:'#748b53',roughness:1}), eye:new THREE.MeshBasicMaterial({color:'#f06b4e'}),
  leaf:new THREE.MeshStandardMaterial({color:'#273a29',roughness:1}), leaf2:new THREE.MeshStandardMaterial({color:'#34472f',roughness:1}),
  bark:new THREE.MeshStandardMaterial({color:'#514535',roughness:1}), rock:new THREE.MeshStandardMaterial({color:'#53584c',roughness:1}),
  metal:new THREE.MeshStandardMaterial({color:'#3a443b',metalness:.5,roughness:.7}), rust:new THREE.MeshStandardMaterial({color:'#704638',metalness:.18,roughness:.82}),
  concrete:new THREE.MeshStandardMaterial({color:'#343b33',roughness:1}), window:new THREE.MeshStandardMaterial({color:'#bd7651',emissive:'#8c3d2d',emissiveIntensity:.45}),
  road:new THREE.MeshStandardMaterial({color:'#343b32',roughness:.97}), stripe:new THREE.MeshStandardMaterial({color:'#a39c67',roughness:.9}),
  bullet:new THREE.MeshBasicMaterial({color:'#ffd079'}), glow:new THREE.MeshBasicMaterial({color:'#9dce64'}), muzzle:new THREE.MeshBasicMaterial({color:'#ffc76b'}),
  ground:new THREE.MeshStandardMaterial({color:'#46503d',roughness:1}),
}

const TREE_SITES=[[-20,-10],[-18,5],[-20,16],[20,10],[21,-5],[14,22],[-13,22],[-8,-23],[7,-23],[24,21],[-24,-22],[12,-16],[24,1],[-24,1],[-14,-4],[14,5],[-12,13],[13,-13]]
const ROCK_SITES=[[-11,-13],[12,-11],[-14,12],[10,15],[1,-22],[23,14],[-22,19],[17,-21]]
const CRATE_SITES=[[-8,7],[8,-8],[-5,-18],[16,4],[-16,-2],[5,20]]
const BARREL_SITES=[[-9,8],[9,-9],[-5,-17],[15,4],[-15,-3],[6,20]]
const BUILDINGS=[[-22,-21],[22,-21],[-22,21],[22,21]]
const OBSTACLES=[...BUILDINGS.map(([x,z])=>({x,z,r:4.1})),...TREE_SITES.map(([x,z])=>({x,z,r:.7})),...ROCK_SITES.map(([x,z])=>({x,z,r:.7})),...CRATE_SITES.map(([x,z])=>({x,z,r:.7}))]
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))

function resolveWorld(x,z,radius=.44){
  x=clamp(x,-27,27);z=clamp(z,-27,27)
  for(const o of OBSTACLES){const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz),min=o.r+radius;if(d<min){const a=d||.001;x=o.x+dx/a*min;z=o.z+dz/a*min}}
  return [clamp(x,-27,27),clamp(z,-27,27)]
}

function Building({x,z}){
  return <group position={[x,0,z]}>
    <mesh position={[0,2.5,0]} castShadow receiveShadow><boxGeometry args={[7,5,7]}/><meshStandardMaterial color="#343a33" roughness={1}/></mesh>
    <mesh position={[0,5.05,0]} castShadow><boxGeometry args={[7.3,.18,7.3]}/><meshStandardMaterial color="#242b25" roughness={1}/></mesh>
    <mesh position={[0,.34,3.54]}><boxGeometry args={[2.1,.68,.12]}/><primitive object={MAT.metal} attach="material"/></mesh>
    {[-2.1,2.1].map((wx,i)=><mesh key={i} position={[wx,3.1,3.56]}><boxGeometry args={[.85,.8,.04]}/><primitive object={MAT.window} attach="material"/></mesh>)}
    <mesh position={[-3.53,1.2,0]}><boxGeometry args={[.04,2.4,1.25]}/><primitive object={MAT.window} attach="material"/></mesh>
  </group>
}
function Tree({x,z,index}){
  const s=.8+(index%4)*.12
  return <group position={[x,0,z]} scale={s}>
    <mesh position={[0,.68,0]} castShadow><primitive object={GEO.trunk} attach="geometry"/><primitive object={MAT.bark} attach="material"/></mesh>
    <mesh position={[0,1.8,0]} castShadow><primitive object={GEO.canopy} attach="geometry"/><primitive object={index%2?MAT.leaf:MAT.leaf2} attach="material"/></mesh>
    <mesh position={[.22,2.52,-.05]} scale={.68} castShadow><primitive object={GEO.canopy} attach="geometry"/><primitive object={MAT.leaf} attach="material"/></mesh>
  </group>
}
function Rock({x,z,index}){return <mesh position={[x,.28,z]} rotation={[index*.23,index*.71,index*.16]} scale={[.85+(index%3)*.14,.68+(index%2)*.2,1]} castShadow><primitive object={GEO.rock} attach="geometry"/><primitive object={MAT.rock} attach="material"/></mesh>}
function Props(){
  return <>
    {BUILDINGS.map(([x,z],i)=><Building key={`b${i}`} x={x} z={z}/>)}
    {TREE_SITES.map(([x,z],i)=><Tree key={`t${i}`} x={x} z={z} index={i}/>)}
    {ROCK_SITES.map(([x,z],i)=><Rock key={`r${i}`} x={x} z={z} index={i}/>)}
    {CRATE_SITES.map(([x,z],i)=><group key={`c${i}`} position={[x,0,z]}>
      <mesh position={[0,.42,0]} castShadow receiveShadow><primitive object={GEO.crate} attach="geometry"/><primitive object={MAT.metal} attach="material"/></mesh>
      <mesh position={[0,.43,0]}><boxGeometry args={[.96,.1,.12]}/><primitive object={MAT.rust} attach="material"/></mesh>
    </group>)}
    {BARREL_SITES.map(([x,z],i)=><group key={`d${i}`} position={[x+.9,0,z+.4]}>
      <mesh position={[0,.43,0]} castShadow><primitive object={GEO.barrel} attach="geometry"/><primitive object={MAT.rust} attach="material"/></mesh>
      {[.22,.58].map((y,j)=><mesh key={j} position={[0,y,0]}><cylinderGeometry args={[.315,.315,.045,8]}/><primitive object={MAT.metal} attach="material"/></mesh>)}
    </group>)}
    {[-1,1].map((side)=><group key={side} position={[side*27.8,0,0]}>
      <mesh position={[0,1.3,0]} castShadow><primitive object={GEO.lamp} attach="geometry"/><primitive object={MAT.metal} attach="material"/></mesh>
      <mesh position={[0,2.7,0]}><sphereGeometry args={[.14,7,5]}/><meshBasicMaterial color={side<0?'#c14d3d':'#a9c974'} toneMapped={false}/></mesh>
      <pointLight position={[0,2.7,0]} color={side<0?'#c34a3b':'#9fbd70'} intensity={3} distance={8}/>
    </group>)}
  </>
}

function PlayerModel({gameRef,active}){
  const root=useRef(),leftArm=useRef(),rightArm=useRef(),muzzle=useRef()
  useFrame(({clock})=>{
    const g=gameRef.current,p=g?.player,time=clock.elapsedTime
    if(!root.current)return
    root.current.position.set(p?.x??0,active?Math.sin(time*9)*.025:0,p?.z??0);root.current.rotation.y=p?.yaw??0
    const moving=!!(active&&g&&g.moving),swing=moving?Math.sin(time*10)*.55:Math.sin(time*1.4)*.035
    if(leftArm.current)leftArm.current.rotation.x=swing
    if(rightArm.current)rightArm.current.rotation.x=-swing*.6
    if(muzzle.current)muzzle.current.visible=!!(g&&performance.now()<g.muzzleUntil)
  })
  return <group ref={root}>
    <mesh position={[0,.98,0]} castShadow><primitive object={GEO.torso} attach="geometry"/><primitive object={MAT.player} attach="material"/></mesh>
    <mesh position={[0,1.55,0]} castShadow><primitive object={GEO.head} attach="geometry"/><primitive object={MAT.skin} attach="material"/></mesh>
    <mesh position={[0,1.72,0]} castShadow><primitive object={GEO.helmet} attach="geometry"/><primitive object={MAT.helmet} attach="material"/></mesh>
    <mesh position={[0,1.83,0]}><cylinderGeometry args={[.22,.22,.08,8]}/><primitive object={MAT.helmet} attach="material"/></mesh>
    <mesh position={[0,1.03,-.25]} castShadow><primitive object={GEO.backpack} attach="geometry"/><primitive object={MAT.pack} attach="material"/></mesh>
    {[-1,1].map((side)=><group key={side} position={[side*.18,.57,0]}>
      <mesh position={[0,-.04,0]} castShadow><primitive object={GEO.leg} attach="geometry"/><primitive object={MAT.pants} attach="material"/></mesh>
      <mesh position={[0,-.31,.06]} castShadow><primitive object={GEO.foot} attach="geometry"/><primitive object={MAT.boot} attach="material"/></mesh>
    </group>)}
    <group ref={leftArm} position={[-.31,1.34,0]}><mesh position={[0,-.16,.05]} rotation={[.15,0,-.08]} castShadow><primitive object={GEO.arm} attach="geometry"/><primitive object={MAT.player} attach="material"/></mesh></group>
    <group ref={rightArm} position={[.31,1.34,0]}><mesh position={[0,-.14,.18]} rotation={[-.17,0,.08]} castShadow><primitive object={GEO.arm} attach="geometry"/><primitive object={MAT.player} attach="material"/></mesh>
      <mesh position={[0,-.23,.51]} castShadow><primitive object={GEO.rifle} attach="geometry"/><primitive object={MAT.gun} attach="material"/></mesh>
      <mesh position={[0,-.24,.15]} castShadow><primitive object={GEO.stock} attach="geometry"/><primitive object={MAT.gun} attach="material"/></mesh>
      <mesh ref={muzzle} position={[0,-.23,.96]}><primitive object={GEO.muzzle} attach="geometry"/><primitive object={MAT.muzzle} attach="material"/></mesh>
    </group>
  </group>
}

function ZombieModel({id,gameRef,index}){
  const root=useRef(),arms=useRef([]),body=useRef()
  useFrame(({clock})=>{
    const g=gameRef.current,z=g?.zombies.find(item=>item.id===id),time=clock.elapsedTime+(index%7)*.7
    if(!z){if(root.current)root.current.visible=false;return}
    if(!root.current)return
    root.current.visible=true;root.current.position.set(z.x,.035+Math.sin(time*7)*.035,z.z);root.current.rotation.y=z.yaw
    if(body.current)body.current.rotation.z=z.hitFlash>performance.now()?Math.sin(time*38)*.12:0
    arms.current.forEach((arm,i)=>{if(arm)arm.rotation.x=Math.sin(time*(z.attacking?14:7)+i*Math.PI)*.48-(z.attacking?.45:0)})
  })
  const cloth=MAT.zombie[index%MAT.zombie.length]
  return <group ref={root}>
    <group ref={body}>
      <mesh position={[0,1.02,0]} castShadow><primitive object={GEO.zombieBody} attach="geometry"/><primitive object={cloth} attach="material"/></mesh>
      <mesh position={[0,1.61,.03]} castShadow><primitive object={GEO.zombieHead} attach="geometry"/><primitive object={MAT.rot} attach="material"/></mesh>
      <mesh position={[-.09,1.64,.235]}><primitive object={GEO.eye} attach="geometry"/><primitive object={MAT.eye} attach="material"/></mesh>
      <mesh position={[.09,1.64,.235]}><primitive object={GEO.eye} attach="geometry"/><primitive object={MAT.eye} attach="material"/></mesh>
      {[-1,1].map((side,i)=><group key={side} ref={node=>arms.current[i]=node} position={[side*.31,1.31,.04]} rotation={[0,0,side*.1]}>
        <mesh position={[0,-.23,.1]} rotation={[-.22,0,side*.12]} castShadow><primitive object={GEO.zombieArm} attach="geometry"/><primitive object={MAT.rot} attach="material"/></mesh>
      </group>)}
    </group>
  </group>
}

function BulletModel({id,gameRef}){
  const root=useRef()
  useFrame(()=>{const b=gameRef.current?.bullets.find(item=>item.id===id);if(!root.current)return;if(!b){root.current.visible=false;return}root.current.visible=true;root.current.position.set(b.x,.92,b.z);root.current.rotation.y=Math.atan2(b.vx,b.vz)})
  return <group ref={root}><mesh><primitive object={GEO.bullet} attach="geometry"/><primitive object={MAT.bullet} attach="material"/></mesh><pointLight intensity={.7} distance={1.5} color="#ffb34f"/></group>
}
function PickupModel({id,gameRef}){
  const root=useRef()
  useFrame(({clock})=>{const item=gameRef.current?.pickups.find(p=>p.id===id);if(!root.current)return;if(!item){root.current.visible=false;return}root.current.visible=true;root.current.position.set(item.x,.7+Math.sin(clock.elapsedTime*3+id)*.11,item.z);root.current.rotation.y=clock.elapsedTime*1.2})
  return <group ref={root}><mesh><primitive object={GEO.pickup} attach="geometry"/><primitive object={MAT.glow} attach="material"/></mesh><pointLight intensity={.7} distance={2.5} color="#8bbb56"/></group>
}
function ImpactModel({id,gameRef}){
  const ref=useRef()
  useFrame(()=>{const p=gameRef.current?.particles.find(item=>item.id===id);if(!ref.current)return;if(!p){ref.current.visible=false;return}ref.current.visible=true;ref.current.position.set(p.x,p.y,p.z);ref.current.scale.setScalar(Math.max(.01,p.life*1.5))})
  return <mesh ref={ref}><primitive object={GEO.bullet} attach="geometry"/><meshBasicMaterial color="#b8493b"/></mesh>
}

function GameEngine({gameRef,active,inputRef,aimRef,onHud,onGameOver}){
  const {camera,raycaster}=useThree(),hudTime=useRef(0),aimPlane=useMemo(()=>new THREE.Plane(new THREE.Vector3(0,1,0),0),[]),aimPoint=useMemo(()=>new THREE.Vector3(),[]),shotClock=useRef(0),attackSound=useRef(0)
  useFrame((_,rawDt)=>{
    const g=gameRef.current
    const p=g?.player
    const dt=Math.min(rawDt,.045)
    if(!p){camera.position.lerp(new THREE.Vector3(0,3.4,9),.04);camera.lookAt(0,1,0);return}
    // Keep the camera low enough for third-person play, with a steeper pitch
    // so the survivor and the nearby arena stay in view on shorter canvases.
    const desiredCamera=new THREE.Vector3(p.x-Math.sin(p.yaw)*9,p.y+5.2,p.z-Math.cos(p.yaw)*9)
    if(g){camera.position.lerp(desiredCamera,1-Math.exp(-dt*4.2));camera.lookAt(p.x,p.y+1.15,p.z)}
    else {camera.position.lerp(new THREE.Vector3(0,3.4,9),.045);camera.lookAt(0,1,0)}
    if(!active||!g||g.ended)return
    g.elapsed+=dt
    raycaster.setFromCamera(new THREE.Vector2(aimRef.current.x,aimRef.current.y),camera)
    if(raycaster.ray.intersectPlane(aimPlane,aimPoint)){p.yaw=Math.atan2(aimPoint.x-p.x,aimPoint.z-p.z)}
    const k=inputRef.current.keys,forward=(k.w?1:0)-(k.s?1:0),side=(k.d?1:0)-(k.a?1:0),length=Math.hypot(forward,side)||1
    const fx=Math.sin(p.yaw),fz=Math.cos(p.yaw),rx=Math.cos(p.yaw),rz=-Math.sin(p.yaw)
    const speed=6.2,moveX=(fx*forward+rx*side)/length*speed*dt,moveZ=(fz*forward+rz*side)/length*speed*dt
    p.moving=Math.abs(forward)+Math.abs(side)>0
    ;[p.x,p.z]=resolveWorld(p.x+moveX,p.z+moveZ,.48)
    const now=performance.now()
    if(g.reloadUntil&&now>=g.reloadUntil){const need=12-g.ammo,loaded=Math.min(need,g.reserve);g.ammo+=loaded;g.reserve-=loaded;g.reloadUntil=0;g.reloading=false;g.changed=true}
    if(inputRef.current.firing&&!g.reloadUntil&&now-shotClock.current>235){
      shotClock.current=now
      if(g.ammo>0){g.ammo--;g.muzzleUntil=now+75;g.bullets.push({id:++g.nextId,x:p.x+fx*.62,z:p.z+fz*.62,vx:fx*24,vz:fz*24,life:1.4});g.changed=true;inputRef.current.onShot?.()}
      else if(g.reserve>0){inputRef.current.onEmpty?.()}
    }
    g.spawnClock-=dt
    const wave=Math.floor(g.score/100)+1
    if(g.zombies.length<24&&g.spawnClock<=0){
      const a=Math.random()*Math.PI*2,d=19+Math.random()*8,[sx,sz]=resolveWorld(p.x+Math.sin(a)*d,p.z+Math.cos(a)*d,.48)
      g.zombies.push({id:++g.nextId,x:sx,z:sz,yaw:0,hp:wave>=4&&Math.random()<.22?2:1,speed:(1.25+Math.random()*.35+Math.min(wave-1,10)*.105),attack:0,hitFlash:0,phase:Math.random()*5,attacking:false})
      g.spawnClock=Math.max(1.15,2.65-(wave-1)*.13);g.changed=true
    }
    for(const z of g.zombies){
      const dx=p.x-z.x,dz=p.z-z.z,dist=Math.hypot(dx,dz)||.001;z.yaw=Math.atan2(dx,dz);z.attacking=dist<1.35
      if(dist>1.02){const step=z.speed*dt;[z.x,z.z]=resolveWorld(z.x+dx/dist*step,z.z+dz/dist*step,.43)}
      else {z.attack-=dt;if(z.attack<=0){p.health-=9;z.attack=.82;if(now-attackSound.current>350){attackSound.current=now;inputRef.current.onHurt?.()}}}
      // Zombies push apart so the crowd cannot stack into one hitbox.
      for(const other of g.zombies){if(other.id<=z.id)continue;const ox=z.x-other.x,oz=z.z-other.z,od=Math.hypot(ox,oz);if(od>0&&od<.72){z.x+=ox/od*.018;z.z+=oz/od*.018;other.x-=ox/od*.018;other.z-=oz/od*.018}}
    }
    for(const b of g.bullets){
      const x0=b.x,z0=b.z,x1=x0+b.vx*dt,z1=z0+b.vz*dt
      b.x=x1;b.z=z1;b.life-=dt
      for(const z of g.zombies){
        // Test the whole traveled segment so fast bullets cannot tunnel
        // through a zombie between rendered frames.
        const sx=x1-x0,sz=z1-z0,den=sx*sx+sz*sz
        const t=den?clamp(((z.x-x0)*sx+(z.z-z0)*sz)/den,0,1):0
        if(Math.hypot(x0+sx*t-z.x,z0+sz*t-z.z)<.63){
          b.life=0;z.hp--;z.hitFlash=now+100
          if(z.hp<=0){g.score+=10;inputRef.current.onKill?.();for(let i=0;i<4;i++)g.particles.push({id:++g.nextId,x:z.x+(Math.random()-.5)*.5,y:.9+Math.random()*.7,z:z.z+(Math.random()-.5)*.5,life:.48});if(Math.random()<.42)g.pickups.push({id:++g.nextId,x:z.x,z:z.z})}
          break
        }
      }
    }
    g.bullets=g.bullets.filter(b=>b.life>0&&Math.abs(b.x)<30&&Math.abs(b.z)<30)
    g.zombies=g.zombies.filter(z=>z.hp>0)
    for(const particle of g.particles){particle.life-=dt;particle.y+=dt*.2}g.particles=g.particles.filter(item=>item.life>0)
    for(const pickup of g.pickups){if(Math.hypot(p.x-pickup.x,p.z-pickup.z)<1){pickup.life=0;g.reserve=Math.min(120,g.reserve+18);g.changed=true;inputRef.current.onPickup?.()}}
    g.pickups=g.pickups.filter(item=>item.life!==0)
    if(p.health<=0){p.health=0;g.ended=true;g.changed=true;onHud({score:g.score,health:0,wave,ammo:g.ammo,reserve:g.reserve,reloading:false});onGameOver(g.score);return}
    hudTime.current+=dt
    if(hudTime.current>.12||g.changed){hudTime.current=0;g.changed=false;onHud({score:g.score,health:p.health,wave,ammo:g.ammo,reserve:g.reserve,reloading:g.reloading})}
  })
  return null
}

function World({gameRef,active,inputRef,aimRef,onHud,onGameOver}){
  const g=gameRef.current
  const zombieList=g?.zombies||[],bulletList=g?.bullets||[],pickupList=g?.pickups||[],particleList=g?.particles||[]
  return <>
    <color attach="background" args={['#151c16']}/><fog attach="fog" args={['#151c16',24,59]}/>
    <ambientLight intensity={1.05} color="#c2cfb2"/><hemisphereLight args={['#b3c5aa','#303727',.9]}/>
    <directionalLight castShadow position={[-9,17,-7]} intensity={2.5} color="#e0e2c5" shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-32} shadow-camera-right={32} shadow-camera-top={32} shadow-camera-bottom={-32} shadow-bias={-.00025}/>
    <pointLight position={[0,8,0]} intensity={2} distance={36} color="#93a97b"/>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.06,0]} receiveShadow><planeGeometry args={[60,60]}/><primitive object={MAT.ground} attach="material"/></mesh>
    <mesh position={[0,-.025,0]} receiveShadow><boxGeometry args={[12,.035,58]}/><primitive object={MAT.road} attach="material"/></mesh>
    {Array.from({length:15},(_,i)=><mesh key={i} position={[0,-.002,-27+i*3.8]}><boxGeometry args={[.08,.014,1.8]}/><primitive object={MAT.stripe} attach="material"/></mesh>)}
    <gridHelper args={[60,60,'#58634c','#394238']} position={[0,-.045,0]}/>
    <mesh position={[0,.12,-29.7]}><boxGeometry args={[60,.24,.45]}/><primitive object={MAT.concrete} attach="material"/></mesh>
    <mesh position={[0,.12,29.7]}><boxGeometry args={[60,.24,.45]}/><primitive object={MAT.concrete} attach="material"/></mesh>
    <mesh position={[-29.7,.12,0]}><boxGeometry args={[.45,.24,60]}/><primitive object={MAT.concrete} attach="material"/></mesh>
    <mesh position={[29.7,.12,0]}><boxGeometry args={[.45,.24,60]}/><primitive object={MAT.concrete} attach="material"/></mesh>
    <Props/>
    <ContactShadows position={[0,-.025,0]} opacity={.19} scale={55} blur={2.5} far={8} resolution={256} color="#030605"/>
    <Sparkles count={34} scale={[52,7,52]} size={1.8} speed={.16} color="#a8ca79" opacity={.32} noise={1.4}/>
    <PlayerModel gameRef={gameRef} active={active}/>
    {zombieList.map((z,i)=><ZombieModel key={z.id} id={z.id} index={i} gameRef={gameRef}/>)}
    {bulletList.map(b=><BulletModel key={b.id} id={b.id} gameRef={gameRef}/>)}
    {pickupList.map(item=><PickupModel key={item.id} id={item.id} gameRef={gameRef}/>)}
    {particleList.map(item=><ImpactModel key={item.id} id={item.id} gameRef={gameRef}/>)}
    <GameEngine gameRef={gameRef} active={active} inputRef={inputRef} aimRef={aimRef} onHud={onHud} onGameOver={onGameOver}/>
  </>
}

export default function Survival3D({gameRef,active,inputRef,aimRef,onHud,onGameOver}){
  return <Canvas shadows dpr={[1,1.5]} gl={{antialias:true,alpha:false,powerPreference:'high-performance'}} camera={{position:[0,5.2,9],fov:62,near:.1,far:82}}>
    <World gameRef={gameRef} active={active} inputRef={inputRef} aimRef={aimRef} onHud={onHud} onGameOver={onGameOver}/>
  </Canvas>
}
