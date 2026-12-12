// Original synthesized game cues. No samples, network requests or external assets.
export type Cue="pick"|"win"|"loss"|"close"|"champion"|"start";
let context:AudioContext|undefined;
let enabled=false;
let last=0;
export function soundEnabled(){return enabled}
export function setSoundEnabled(value:boolean){enabled=value;if(value)unlockSound();else if(context)void context.suspend().catch(()=>{});}
export function unlockSound(){if(!enabled||typeof window==="undefined")return;try{context??=new AudioContext();if(context.state==="suspended")void context.resume().catch(()=>{});}catch{}}
export function playCue(cue:Cue){
 if(!enabled||!context||context.state!=="running")return;
 const ctx=context,t=ctx.currentTime;
 if(t-last<.13&&cue!=="champion")return;last=t;
 const tone=(freq:number,end:number,delay:number,duration:number,volume:number,type:OscillatorType="sine")=>{
 const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t+delay);o.frequency.exponentialRampToValueAtTime(end,t+delay+duration);g.gain.setValueAtTime(.001,t+delay);g.gain.exponentialRampToValueAtTime(volume,t+delay+.012);g.gain.exponentialRampToValueAtTime(.001,t+delay+duration);o.connect(g).connect(ctx.destination);o.start(t+delay);o.stop(t+delay+duration+.01);
 };
 const noise=(duration:number,volume:number,frequency:number)=>{
 const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1);
 const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=b;filter.type="bandpass";filter.frequency.value=frequency;filter.Q.value=.7;g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.001,t+duration);src.connect(filter).connect(g).connect(ctx.destination);src.start(t);
 };
 switch(cue){
 case "pick":noise(.09,.12,1800);tone(145,55,0,.14,.15);break;
 case "start":tone(95,55,0,.2,.14);noise(.22,.07,650);break;
 case "win":noise(.19,.07,900);tone(440,660,0,.12,.045,"triangle");break;
 case "loss":tone(165,90,0,.18,.06,"triangle");break;
 case "close":tone(800,440,0,.16,.06,"triangle");noise(.2,.08,1500);break;
 case "champion":noise(.85,.12,850);[261.63,329.63,392,523.25].forEach((n,i)=>tone(n,n,i*.12,.38,.065,"triangle"));break;
 }
}
