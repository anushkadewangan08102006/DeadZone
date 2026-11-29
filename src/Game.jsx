import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { sounds } from './game/sound.js'

const Survival3D=lazy(()=>import('./Survival3D.jsx'))

const API = import.meta.env.VITE_API_URL || 'http://localhost:3001'
const guestId = () => {
  let id = localStorage.getItem('deadzone_guest_id')
  if (!id) { id = globalThis.crypto?.randomUUID?.() || `guest-${Date.now()}-${Math.random().toString(36).slice(2)}`; localStorage.setItem('deadzone_guest_id', id) }
  return id
}
const newGame = () => ({
  player:{x:0,y:0,z:0,yaw:0,health:100,moving:false}, zombies:[],bullets:[],pickups:[],particles:[],score:0,elapsed:0,spawnClock:1.25,
  ammo:12,reserve:48,reloadUntil:0,reloading:false,ended:false,changed:true,nextId:0,muzzleUntil:0,
})

export default function Game() {
  const arenaRef=useRef(null),cursorRef=useRef(null),gameRef=useRef(null),keys=useRef({}),aim=useRef({x:0,y:0}),input=useRef({firing:false})
  const [guest]=useState(guestId)
  const [screen,setScreen]=useState('start'),[hud,setHud]=useState({score:0,health:100,wave:1,ammo:12,reserve:48,reloading:false}),[best,setBest]=useState(()=>Number(localStorage.getItem('deadzone_best_score')||0)),[saveState,setSaveState]=useState('')
  const screenRef=useRef(screen);screenRef.current=screen

  const reload=useCallback(()=>{
    const g=gameRef.current
    if(!g||screenRef.current!=='playing'||g.reloadUntil||g.ammo>=12||g.reserve<=0)return
    g.reloadUntil=performance.now()+1150;g.reloading=true;g.changed=true;sounds.reload()
  },[])
  const start=useCallback(()=>{
    gameRef.current=newGame();keys.current={};input.current.firing=false;setHud({score:0,health:100,wave:1,ammo:12,reserve:48,reloading:false});setSaveState('');setScreen('playing');sounds.startAmbience()
  },[])

  useEffect(()=>{
    const down=e=>{
      const key=e.key.toLowerCase()
      if(['w','a','s','d','r',' '].includes(key))e.preventDefault()
      keys.current[key]=true
      if(key==='r')reload()
    }
    const up=e=>{keys.current[e.key.toLowerCase()]=false}
    const release=()=>{input.current.firing=false}
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('pointerup',release);window.addEventListener('blur',release)
    return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('pointerup',release);window.removeEventListener('blur',release);sounds.stopAmbience()}
  },[reload])

  const handlePointerMove=e=>{
    const rect=arenaRef.current?.getBoundingClientRect();if(!rect)return
    const x=e.clientX-rect.left,y=e.clientY-rect.top
    aim.current={x:(x/rect.width)*2-1,y:1-(y/rect.height)*2}
    if(cursorRef.current){cursorRef.current.style.left=`${x}px`;cursorRef.current.style.top=`${y}px`}
  }
  const handlePointerDown=e=>{if(e.button===0&&screenRef.current==='playing'){input.current.firing=true;e.preventDefault()}}
  const gameOver=score=>{input.current.firing=false;setScreen('over');submitScore(score)}

  async function submitScore(score){
    const prior=Number(localStorage.getItem('deadzone_best_score')||0),localBest=Math.max(prior,score)
    if(localBest>prior){localStorage.setItem('deadzone_best_score',String(localBest));setBest(localBest)}
    const syncedBest=Number(localStorage.getItem('deadzone_cloud_best_score')||0)
    if(localBest<=syncedBest){setSaveState('Personal best unchanged');return}
    setSaveState('Saving personal best…')
    try{
      const res=await fetch(`${API}/api/scores`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({guestId:guest,score:localBest})})
      if(!res.ok)throw new Error('Score service unavailable')
      const data=await res.json(),dbBest=Math.max(localBest,data.highScore||0)
      setBest(dbBest);localStorage.setItem('deadzone_best_score',String(dbBest));localStorage.setItem('deadzone_cloud_best_score',String(dbBest));setSaveState(dbBest>prior?'New personal best saved':'Personal best synchronized')
    }catch{setSaveState(localBest>prior?'New local personal best · cloud save unavailable':'Cloud save unavailable · run saved locally')}
  }

  const events={
    onShot:()=>sounds.shot(),onHurt:()=>sounds.hurt(),onKill:()=>sounds.kill(),onPickup:()=>sounds.pickup(),
    onEmpty:()=>{},
  }
  input.current.keys=keys.current
  Object.assign(input.current,events)

  return <main className="shell">
    <header className="topbar"><a className="brand" href="#top"><span className="brand-mark">D</span><span>DEADZONE<small>FIELD OPERATIONS</small></span></a><div className="status"><i/> SURVIVAL MODE <b>● LIVE</b></div><div className="top-meta">SECTOR 07 <span> / </span> DAY {String(hud.wave).padStart(2,'0')}</div></header>
    <section className="intro"><div><div className="eyebrow">THE OUTBREAK IS HERE <span>///</span></div><h1>DEADZONE</h1><p>One survivor. No backup. Make every bullet count.</p></div><div className="objective"><span className="objective-icon">✳</span><div><b>MISSION OBJECTIVE</b><small>ELIMINATE THREATS · SURVIVE</small></div></div></section>
    <section className="game-frame">
      <div className="hud">
        <div className="hud-block"><small>ELIMINATIONS</small><strong>{String(hud.score).padStart(4,'0')}</strong></div>
        <div className="health"><div className="health-head"><small>VITALS</small><b>{Math.ceil(hud.health)}%</b></div><div className="bar"><i style={{width:`${hud.health}%`}}/></div></div>
        <div className="hud-block ammo-block"><small>MAG / RESERVE</small><strong className="ammo-count">{String(hud.ammo).padStart(2,'0')} <em>/ {String(hud.reserve).padStart(2,'0')}</em>{hud.reloading&&<span className="reload-tag">RELOADING</span>}</strong></div>
        <div className="hud-block align-right"><small>THREAT LEVEL</small><strong className="wave">WAVE {String(hud.wave).padStart(2,'0')}</strong></div>
      </div>
      <div className="arena arena-3d" ref={arenaRef} onPointerMove={handlePointerMove} onPointerDown={handlePointerDown} onContextMenu={e=>e.preventDefault()}>
        <Suspense fallback={<div className="scene-loader">LOADING SECTOR 07 <i>▰▰▱▱▱</i></div>}><Survival3D gameRef={gameRef} active={screen==='playing'} inputRef={input} aimRef={aim} onHud={setHud} onGameOver={gameOver}/></Suspense>
        {screen==='playing'&&<div ref={cursorRef} className="aim-reticle" aria-hidden="true"><i/><b/><span/></div>}
        {screen!=='playing'&&<div className="overlay"><div className="overlay-card"><div className="stamp">{screen==='start'?'THIRD-PERSON SURVIVAL':'SIGNAL LOST'}</div><div className="skull">{screen==='start'?'✳':'☠'}</div><h2>{screen==='start'?'SURVIVE THE\nDEADZONE':'YOU WERE\nOVERRUN'}</h2><p>{screen==='start'?'The quarantine perimeter is breached. Keep moving, conserve ammo, and hold the line.':'The zone has claimed another survivor. Regroup and deploy again.'}</p>{screen==='over'&&<div className="run-score">RUN SCORE <b>{hud.score}</b><span>BEST {best}</span></div>}<button onClick={start}>{screen==='start'?'DEPLOY':'REDEPLOY'} <span>→</span></button>{screen==='over'&&<small className="save-note">{saveState}</small>}</div></div>}
      </div>
      <div className="controls"><div><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><span>MOVE</span></div><div><span className="mouse-icon">⊙</span><span>AIM</span><span className="mouse-icon click">●</span><span>FIRE</span><kbd>R</kbd><span>RELOAD</span></div><div className="best">AMMO DROPS <b>SCAVENGE THE ZONE</b></div></div>
    </section>
    <footer><span>DEADZONE RESPONSE UNIT <b>•</b> KEEP MOVING, STAY ALIVE</span><span>LOW-LIGHT OPERATIONS <i>▰▰▰▱▱</i></span></footer>
  </main>
}
