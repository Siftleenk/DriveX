import {useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createGame,Stats,Mode} from './game';
import {startHands} from './hands';
import {Sound} from './audio';
import './style.css';
type Phase='load'|'home'|'name'|'menu'|'ready'|'count'|'run'|'paused'|'over';
type Profile={name:string,best:number};
const KEY='gesturedrive.profile';
const load=():Profile=>{try{const p=JSON.parse(localStorage.getItem(KEY)||'{}');return{name:String(p.name||''),best:Number(p.best)||0}}catch{return{name:'',best:0}}};
const save=(p:Profile)=>{try{localStorage.setItem(KEY,JSON.stringify(p))}catch{}};
const TIPS=["Welcome! Let's get driving.",'Turn your hands slightly LEFT.','Now turn slightly RIGHT.','Keep your hands steady to drive straight.',"Perfect! You're ready. Enjoy the ride!"];
const MODES:[Mode,string,string,string][]=[['free','Free Ride','Drive your way. Enjoy the journey.','Relax, explore the road and enjoy the thrill of driving. No scores. No competition. Just you and the road.'],['coin','Coin Rush','Collect more. Drive faster. Beat yourself.','Collect golden coins, increase your speed and beat your personal high score.']];
function App(){
  const root=useRef<HTMLDivElement>(null),video=useRef<HTMLVideoElement>(null),game=useRef<ReturnType<typeof createGame>>();
  const [phase,setPhase]=useState<Phase>('load'),[s,setS]=useState<Stats>({speed:0,dist:0,coins:0,near:false});
  const [count,setCount]=useState(3),[seen,setSeen]=useState(false),[cam,setCam]=useState(true),[msg,setMsg]=useState('');
  const [me,setMe]=useState(load),[draft,setDraft]=useState(me.name),[tip,setTip]=useState(-1),[record,setRecord]=useState(false);
  const m=useRef({mode:'free' as Mode,tut:0,started:false,best:me.best,record:false,phase:phase as Phase,angle:null as number|null,at:0,steer:0,held:0,left:3,keys:new Set<string>(),touch:0,snd:null as Sound|null,keyboard:false,hud:0});
  const [sel,setSel]=useState(0),[motion,setMotion]=useState(false),[denied,setDenied]=useState(false),[shook,setShook]=useState(0),[mute,setMute]=useState(false);
  const go=(p:Phase)=>{m.current.phase=p;setPhase(p)};
  useEffect(()=>{
    const d=m.current;
    game.current=createGame(root.current!,(st,dt)=>{
      const fresh=d.angle!==null&&performance.now()-d.at<400;
      const key=(d.keys.has('arrowright')||d.keys.has('d')?1:0)-(d.keys.has('arrowleft')||d.keys.has('a')?1:0)||d.touch;
      let target=0;
      if(key)target=key;else if(d.angle!==null&&performance.now()-d.at<600){const a=Math.abs(d.angle);target=Math.sign(d.angle)*Math.min(1,Math.max(0,a-.08)/.6)}
      game.current?.brake(d.keys.has('arrowdown')||d.keys.has('s'));
      d.steer+=(target-d.steer)*(1-Math.exp(-dt*9));game.current?.steer(d.steer);
      if(d.phase==='ready'){d.held=fresh?d.held+dt:0;if(d.held>.6||(d.keyboard&&key)){d.left=3;go('count')}}
      else if(d.phase==='count'){
        if(!d.keyboard&&performance.now()-d.at>800){d.held=0;go('ready')}
        else{d.left-=dt;setCount(Math.ceil(d.left));if(d.left<=0){d.record=false;setRecord(false);game.current!.start(d.mode);go('run')}}}
      if(d.phase==='run'&&d.tut<15){d.tut+=dt;setTip(d.tut<15?Math.floor(d.tut/3):-1)}
      d.snd?.update(d.phase==='run'?st.speed:0,d.steer,d.phase==='run');
      if((d.hud+=dt)>.1){d.hud=0;setS(st);setSeen(fresh)}
    },st=>{setS(st);go('over');d.snd?.burst(2500,.9,1.4)},near=>d.snd?.burst(near?1800:700,near?.3:.12,.5),n=>{d.snd?.coin();if(n>d.best){d.best=n;d.record=true;setRecord(true);setMe(p=>{const q={...p,best:n};save(q);return q})}});
    const down=(e:KeyboardEvent)=>d.keys.add(e.key.toLowerCase()),up=(e:KeyboardEvent)=>d.keys.delete(e.key.toLowerCase());
    addEventListener('keydown',down);addEventListener('keyup',up);
    return()=>{removeEventListener('keydown',down);removeEventListener('keyup',up);game.current?.dispose()};
  },[]);
  const begin=async(mode:Mode)=>{
    const d=m.current;d.mode=mode;d.held=0;go('ready');
    if(d.started)return;d.started=true;
    audio();
    try{await startHands(video.current!,a=>{if(a!==null){d.angle=a;d.at=performance.now()}})}
    catch{d.keyboard=true;setCam(false);setMsg('Camera or hand tracking unavailable. Press an arrow key, or touch a side of the screen.')}
  };
  const muted=useRef(false);
  function audio(){const d=m.current;try{d.snd??=new Sound();if(!muted.current)d.snd.c.resume()}catch{}return d.snd}
  const toggleMute=()=>{muted.current=!muted.current;setMute(muted.current);const c=audio()?.c;muted.current?c?.suspend():c?.resume()};
  const pick=(i:number)=>{setSel(i);audio()?.tick()};
  const enableMotion=async()=>{audio();try{const E=DeviceMotionEvent as any;if(!E.requestPermission||await E.requestPermission()==='granted')setMotion(true);else setDenied(true)}catch{setDenied(true)}};
  useEffect(()=>{if(phase!=='load')return;const t=setTimeout(()=>go(me.name?'menu':'name'),1200);return()=>clearTimeout(t)},[phase]);
  useEffect(()=>{if(phase!=='menu')return;
    const key=(e:KeyboardEvent)=>{const k=e.key.toLowerCase();
      if(k==='arrowleft'||k==='w')pick(0);else if(k==='arrowright'||k==='s')pick(1);
      else if(k==='enter'&&!e.repeat&&!(e.target as HTMLElement).closest('button:not(.card)')){e.preventDefault();begin(MODES[sel][0])}};
    addEventListener('keydown',key);return()=>removeEventListener('keydown',key)},[phase,sel]);
  const shake=useRef({last:[0,0,0],peak:0,cool:0,armed:0,sel:0});shake.current.sel=sel;
  useEffect(()=>{if(phase!=='menu'||!motion)return;const h=shake.current;h.armed=0;h.cool=Date.now()+800;h.last=[];
    const on=(e:DeviceMotionEvent)=>{const a=e.accelerationIncludingGravity;if(!a)return;const v=[a.x||0,a.y||0,a.z||0],now=Date.now();
      const jolt=h.last.length?Math.hypot(...v.map((n,i)=>n-h.last[i])):0;h.last=v;if(jolt<14||now<h.cool)return;
      if(now-h.peak>500){h.peak=now;return}
      if(now-h.peak<80)return;
      h.cool=now+1000;h.peak=0;navigator.vibrate?.(60);setShook(n=>n+1);
      if(now<h.armed)begin(MODES[h.sel][0]);else{h.armed=now+4000;pick(1-h.sel)}};
    addEventListener('devicemotion',on);return()=>removeEventListener('devicemotion',on)},[phase,motion]);
  const submit=(e:React.FormEvent)=>{e.preventDefault();const name=draft.trim();if(!name)return;const p={...me,name};save(p);setMe(p);go('menu')};
  const menu=()=>{game.current!.pause(false);game.current!.idle();setTip(-1);go('menu')};
  const pause=(p:boolean)=>{game.current!.pause(p);go(p?'paused':'run')};
  const coin=m.current.mode==='coin';
  const touch=(e:React.PointerEvent)=>{m.current.touch=e.clientX<innerWidth/2?-1:1},release=()=>{m.current.touch=0};
  return <main>
    <div ref={root} className="view" onPointerDown={touch} onPointerUp={release} onPointerCancel={release} onPointerLeave={release}/>
    <video ref={video} playsInline muted className={cam&&!['load','home','name','menu'].includes(phase)?(seen?'seen':''):'off'}/>
    {(phase==='load'||phase==='home')&&<section className="panel"><h1 className="logo">DRIVE<span>X</span></h1><p>FEEL THE ROAD. OWN THE RUSH.</p>{phase==='load'?<div className="bar"/>:<button onClick={()=>go('menu')}>Start engine</button>}</section>}
    {!['load','home','menu','name'].includes(phase)&&<div className="brand">DRIVE<span>X</span></div>}
    <button className="mute" onClick={toggleMute}>{mute?'Sound off':'Sound on'}</button>
    {phase==='name'&&<section className="panel"><h2>What should we call you?</h2><form onSubmit={submit}><input autoFocus maxLength={20} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Enter your racing name"/><button>Let's ride</button></form></section>}
    {phase==='menu'&&<section className="panel"><div className="logo small">DRIVE<span>X</span></div><p className="tag">FEEL THE ROAD. OWN THE RUSH.</p><h2>Welcome back, {me.name}!</h2><button className="link" onClick={()=>{setDraft(me.name);go('name')}}>Change name</button>
      <p className="tag">USE ← → TO SELECT | ENTER TO PLAY</p>{'ontouchstart' in window&&'DeviceMotionEvent' in window&&(motion?<p key={shook} className="tag pop">SHAKE TO CHOOSE YOUR RIDE</p>:<button className="link" onClick={enableMotion}>{denied?'Motion blocked. Tap a card, or allow motion and retry':'Enable motion controls'}</button>)}
      <div className="cards">{MODES.map(([k,title,tag,text],i)=><button key={k} aria-pressed={sel===i} onMouseEnter={()=>setSel(i)} className={'card '+k+(sel===i?' on':'')} onClick={()=>begin(k)}><i/><b>{title}</b><strong>{tag}</strong><span>{text}</span></button>)}</div></section>}
    {phase==='ready'&&<section><p>{msg||'Show your hands to start'}</p><small>{msg?'':seen?'Both hands found. Hold still.':'Hold them like a steering wheel'}</small><br/><button className="link" onClick={menu}>Change mode</button></section>}
    {phase==='count'&&<section><h1>{count}</h1></section>}
    {phase==='run'&&<>{coin&&<header><span key={s.coins} className="pop">● {s.coins} coins{s.coins>0&&<u>+1</u>}</span><span>Score {s.coins}</span><span>Best {me.best}</span></header>}
      {tip>=0&&<div key={tip} className="tip" role="status">{TIPS[tip]}</div>}
      <footer><b>{s.speed}</b> km/h</footer>{s.near&&<em>Near miss</em>}<nav><button onClick={()=>pause(true)}>Pause</button><button onClick={()=>setCam(!cam)}>{cam?'Hide':'Show'} camera</button></nav></>}
    {phase==='paused'&&<section className="over"><h2>Paused</h2><button onClick={()=>pause(false)}>Resume</button><button className="link" onClick={menu}>Exit to modes</button></section>}
    {phase==='over'&&<section className="over"><h1>{coin?'Game over':'Ride over'}</h1>{coin&&<><p>{s.coins} coins. Personal best {me.best}.</p><p className={record?'record':''}>{record?'New personal record!':'No new record this run.'}</p></>}<button onClick={()=>{m.current.held=0;game.current!.idle();go('ready')}}>Play again</button><button className="link" onClick={menu}>Change mode</button><button className="link" onClick={()=>{menu();go('home')}}>Return to home</button></section>}
  </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
