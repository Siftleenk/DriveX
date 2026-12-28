export class Sound{
  c=new AudioContext();n:AudioBuffer;eg=this.gain();f=this.c.createBiquadFilter();o:OscillatorNode[];wind;tyre;road;
  constructor(){
    this.n=this.c.createBuffer(1,this.c.sampleRate*2,this.c.sampleRate);
    const d=this.n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    this.f.connect(this.eg);
    this.o=['sawtooth','square','sawtooth'].map(t=>{const o=this.c.createOscillator();o.type=t as OscillatorType;o.connect(this.f);o.start();return o});
    this.wind=this.noise('lowpass',600);this.tyre=this.noise('bandpass',1800);this.road=this.noise('lowpass',140);
  }
  gain(){const g=this.c.createGain();g.gain.value=0;g.connect(this.c.destination);return g}
  noise(type:BiquadFilterType,hz:number){const s=this.c.createBufferSource(),f=this.c.createBiquadFilter(),g=this.gain();s.buffer=this.n;s.loop=true;f.type=type;f.frequency.value=hz;s.connect(f).connect(g);s.start();return{g,f}}
  update(kmh:number,steer:number,on:boolean){
    const t=this.c.currentTime,gear=Math.min(5,Math.floor(kmh/55)),rpm=on?(kmh-gear*55)/55:0;
    const hz=45+gear*9+rpm*75;
    this.o.forEach((o,i)=>o.frequency.setTargetAtTime(hz*[1,.5,1.51][i],t,.05));
    this.f.frequency.setTargetAtTime(300+hz*8,t,.05);
    this.eg.gain.setTargetAtTime(on?.09:.025,t,.1);
    this.wind.g.gain.setTargetAtTime(on?(kmh/300)**2*.35:0,t,.2);
    this.road.g.gain.setTargetAtTime(on?Math.min(.25,kmh/600):0,t,.2);
    this.tyre.g.gain.setTargetAtTime(on&&Math.abs(steer)>.6?.08:0,t,.05);
  }
  tick(){const t=this.c.currentTime,o=this.c.createOscillator(),g=this.gain();o.frequency.value=520;g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+.08);o.connect(g);o.start(t);o.stop(t+.08);o.onended=()=>g.disconnect()}
  coin(){const t=this.c.currentTime,o=this.c.createOscillator(),g=this.gain();o.type='square';o.frequency.setValueAtTime(988,t);o.frequency.setValueAtTime(1319,t+.07);g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g);o.start(t);o.stop(t+.3);o.onended=()=>g.disconnect()}
  burst(hz:number,vol:number,len:number){const{g,f}=this.noise('lowpass',hz),t=this.c.currentTime;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);f.frequency.exponentialRampToValueAtTime(80,t+len);setTimeout(()=>g.disconnect(),len*1000+100)}
}
