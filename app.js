'use strict';
const $=s=>document.querySelector(s), stage=$('#stage'),canvas=$('#scene');
const buttons=[...document.querySelectorAll('#modes button')];
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let city,show,mode='random',paused=motion.matches,auto=!paused;
let time=0,prev=0,next=.26,index=0,raf=0,wide=false,muted=true,quietId,resizeTimer;
const seq=[
  [.38,.237,.84,2,.48],[.73,.29,.87,3,.44],[.245,.325,.68,0,.23],
  [.535,.285,1.12,1,.64],[.65,.37,.73,5,.43],[.36,.337,1.02,3,.43],
  [.56,.167,.61,2,.36],[.475,.386,.82,4,.55],[.70,.31,.82,0,.35],
  [.297,.24,.9,1,.41],[.542,.298,1.14,2,.52],[.38,.41,.61,5,.32],
  [.665,.207,.71,1,.41],[.441,.26,1.03,0,.61]
];
let ac,bus,noise;
function initAudio(){
  if(!ac){
    ac=new (window.AudioContext||window.webkitAudioContext)();
    bus=ac.createGain();bus.gain.value=.32;
    const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-15;
    bus.connect(limiter).connect(ac.destination);
    noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);
    let a=noise.getChannelData(0);
    for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
  }
  ac.resume().catch(()=>{});
}
function effect(kind,pan,size){
  if(muted||paused||!ac)return;
  const t=ac.currentTime+(kind==='boom'?.076:0),out=ac.createStereoPanner();
  out.pan.value=(pan-.5)*1.46;out.connect(bus);
  function puff(freq,end,vol,dur,delay,q){
    const src=ac.createBufferSource(),amp=ac.createGain(),filter=ac.createBiquadFilter(),s=t+delay;
    src.buffer=noise;src.playbackRate.value=.89+Math.random()*.19;
    filter.type=kind==='rise'?'bandpass':'lowpass';filter.Q.value=q;
    filter.frequency.setValueAtTime(freq,s);filter.frequency.exponentialRampToValueAtTime(end,s+dur);
    amp.gain.setValueAtTime(.00001,s);amp.gain.exponentialRampToValueAtTime(vol*size,s+.009);
    amp.gain.exponentialRampToValueAtTime(.00001,s+dur);
    src.connect(filter).connect(amp).connect(out);
    src.start(s,Math.random()*.19);src.stop(s+dur+.01);
  }
  if(kind==='rise')puff(780,2550,.085,.63,0,7);
  else{
    puff(1150,62,1.38,1.23,0,1.3);
    puff(160,50,1.89,1.53,.024,1.6);
    puff(410,73,.33,1.31,.22,.65);
    for(let j=0;j<7;j++)puff(5200,1250,.048,.12,.11+Math.random()*.65,.5);
  }
}
function setup(){
  city.resize();
  if(!show){
    show=makeShow(city,effect);
    show.intro();
  }
  prev=0;render(0);
}
function render(dt){
  time+=dt;
  if(auto&&dt>0&&time>next){
    let [x,y,size,col,wait]=seq[index%seq.length];
    let type=mode;
    if(type==='random')type=['peony','peony','ring','peony','peony','willow','peony','peony','heart','peony','willow','peony','ring','peony'][index%14];
    const narrow=city.lens[1]<1.1;
    if(narrow)x=.5+(x-.5)*.9;
    show.fire(x,y+(narrow?.062:0)+.026*Math.sin(index*2.13),type,size*(narrow?.89:1),col);
    index++;next=time+wait*(narrow?1.94:1.66);
  }
  city.render(time,show,dt);
}
function tick(now){
  if(paused||document.hidden){raf=0;return}
  if(!prev||now-prev>=1000/60-1){
    render(prev?Math.min(.08,(now-prev)/1000):0);
    prev=now;
  }
  raf=requestAnimationFrame(tick);
}
function run(){
  prev=0;
  if(!raf&&!paused&&!document.hidden)raf=requestAnimationFrame(tick);
  if(ac)bus.gain.setTargetAtTime(paused||document.hidden||muted?0:.32,ac.currentTime,.018);
}
function state(id,active,label,key){
  const b=$(id);b.setAttribute('aria-pressed',String(active));
  if(label){b.setAttribute('aria-label',label);b.title=label+' ('+key+')'}
}
function changePause(v){
  paused=v;state('#pause',paused,paused?'Tiếp tục':'Tạm dừng','P');run();
}
function setAuto(v){
  auto=v;state('#auto',auto);
  if(auto){next=time+.02;if(paused)changePause(false)}
}
function launch(x,y){
  if(paused)changePause(false);
  $('#hint').classList.add('away');
  const horizon=.46-.19*Math.abs(x-.5);
  show.fire(x,y>horizon?horizon:y,mode,.89+Math.random()*.2);
}
function pickMode(b){
  mode=b.dataset.type;
  buttons.forEach(item=>item.setAttribute('aria-pressed',String(item===b)));
  launch(.44+Math.random()*.12,.265+Math.random()*.04);
  next=time+.98;
}
buttons.forEach(b=>b.onclick=()=>pickMode(b));
$('#pause').onclick=()=>changePause(!paused);
$('#auto').onclick=()=>setAuto(!auto);
$('#sound').onclick=()=>{
  try{initAudio();muted=!muted;run();state('#sound',!muted,muted?'Bật âm thanh':'Tắt âm thanh','M');
    if(!muted&&!paused&&!auto)launch(.5,.26);
  }catch{$('#sound').title='Trình duyệt chưa hỗ trợ âm thanh'}
};
function reveal(){
  stage.classList.remove('quiet');clearTimeout(quietId);
  if(wide&&!paused)quietId=setTimeout(()=>stage.classList.add('quiet'),2650);
}
function wideState(value){
  wide=value;state('#wide',wide,wide?'Thu nhỏ':'Toàn màn hình','F');reveal();
}
document.addEventListener('fullscreenchange',()=>wideState(!!document.fullscreenElement));
$('#wide').onclick=async()=>{
  $('#wide').blur();
  if(document.fullscreenElement)await document.exitFullscreen();
  else if(wide)wideState(false);
  else{try{await stage.requestFullscreen()}catch{wideState(true)}}
};
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  const box=canvas.getBoundingClientRect();
  launch((e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height);
});
stage.addEventListener('click',e=>{if(e.detail&&e.target.closest('button'))e.target.closest('button').blur()});
document.addEventListener('pointermove',reveal,{passive:true});
document.addEventListener('pointerdown',reveal,{passive:true});
document.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
  reveal();const key=e.key.toLowerCase();
  if((key===' '&&e.target.tagName!=='BUTTON')||(key==='enter'&&e.target===canvas)){e.preventDefault();launch(.2+Math.random()*.6,.18+Math.random()*.21)}
  if(key==='escape'&&wide&&!document.fullscreenElement)wideState(false);
  const command=({a:'#auto',f:'#wide',p:'#pause',m:'#sound'})[key];
  if(command)$(command).click();
  if(/^[1-5]$/.test(key))pickMode(buttons[Number(key)-1]);
});
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(setup,120)});
document.addEventListener('visibilitychange',run);
canvas.addEventListener('pointermove',e=>{
  if(!motion.matches)city.look(e.clientX/canvas.clientWidth-.5);
});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();changePause(true)});
canvas.addEventListener('webglcontextrestored',()=>{city=waterfront(canvas);show=null;setup()});
try{
  city=waterfront(canvas);
  setup();changePause(paused);state('#auto',auto);
}catch(error){
  console.error(error);
  stage.innerHTML='<p class="error">Không thể mở cảnh 3D. Hãy bật tăng tốc đồ họa trên trình duyệt và tải lại trang.</p>';
}
