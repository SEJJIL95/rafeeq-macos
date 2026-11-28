let context: AudioContext | undefined;
export function unlockAudio() {
  context ||= new AudioContext();
  return context.state === 'suspended' ? context.resume() : Promise.resolve();
}
export async function playChime() {
  await unlockAudio();
  const ctx = context!;
  if (ctx.state !== 'running') throw new Error('Audio requires interaction');
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.connect(ctx.destination);
  master.gain.setValueAtTime(.0001, now);
  master.gain.linearRampToValueAtTime(.095, now + .05);
  master.gain.exponentialRampToValueAtTime(.0001, now + 2.5);
  [432, 864, 540].forEach((frequency, i) => {
    const oscillator = ctx.createOscillator(), gain = ctx.createGain();
    oscillator.type = 'sine'; oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime([.75,.28,.2][i],now);
    gain.gain.exponentialRampToValueAtTime(.0008,now + [2.4,1.6,1.8][i]);
    oscillator.connect(gain); gain.connect(master);
    oscillator.start(now); oscillator.stop(now + 2.6);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  });
  setTimeout(() => master.disconnect(), 2800);
}

export async function playStrictChime(kind:'entry'|'prepare',strength:'gentle'|'clear'='gentle'){
 await unlockAudio();const ctx=context!;if(ctx.state!=='running')throw new Error('Audio requires interaction');
 const frequencies=kind==='prepare'?[660,880]:[540];
 frequencies.forEach((frequency,i)=>{const at=ctx.currentTime+i*.22,oscillator=ctx.createOscillator(),gain=ctx.createGain();oscillator.type='sine';oscillator.frequency.value=frequency;gain.gain.setValueAtTime(.0001,at);gain.gain.linearRampToValueAtTime(strength==='clear'?.075:.035,at+.03);gain.gain.exponentialRampToValueAtTime(.0001,at+.45);oscillator.connect(gain);gain.connect(ctx.destination);oscillator.start(at);oscillator.stop(at+.5);oscillator.onended=()=>{oscillator.disconnect();gain.disconnect()}});
}
