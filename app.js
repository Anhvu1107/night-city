'use strict';
const $=s=>document.querySelector(s), stage=$('#stage'),canvas=$('#scene'),ctx=canvas.getContext('2d',{alpha:false});
const buttons=[...document.querySelectorAll('#modes button')];
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let W,H,shore,city,show,mode='random',paused=motion.matches,auto=!paused;
let time=0,prev=0,next=.26,index=0,raf=0,wide=false,muted=true,quietId,resizeTimer;
const seq=[
  [.38,.237,.84,2,.48],[.73,.29,.87,3,.44],[.245,.325,.68,0,.23],
  [.535,.285,1.12,1,.64],[.65,.37,.73,5,.43],[.36,.337,1.02,3,.43],
  [.56,.167,.61,2,.36],[.475,.386,.82,4,.55],[.70,.31,.82,0,.35],
  [.297,.24,.9,1,.41],[.542,.298,1.14,2,.52],[.38,.41,.61,5,.32],
  [.665,.207,.71,1,.41],[.441,.26,1.03,0,.61]
];
function paintIcons(){

  const font={
    N:'10001 11001 11101 10111 10011 10001 10001',
    I:'11111 00100 00100 00100 00100 00100 11111',
    G:'01111 11000 11000 11011 11001 11001 01111',
    H:'11001 11001 11001 11111 11001 11001 11001',
    T:'11111 11111 00110 00110 00110 00110 00110',
    C:'01111 11000 11000 11000 11000 11000 01111',
    Y:'10001 10001 11011 01110 00100 00100 00100'
  };

  function pixelWriter(svg){
    const shapes=[];
    return {
      pixel(x,y,w,h,color){
        shapes.push('<rect x="'+Math.round(x)+'" y="'+Math.round(y)+'" width="'+w+'" height="'+h+'" fill="'+color+'"/>');
      },
      draw(){ svg.innerHTML=shapes.join('') }
    };
  }
  const logoArt=pixelWriter(document.getElementById('logo')),pixel=logoArt.pixel;
  for(let j=-13;j<=11;j++){
    const w=Math.round(Math.sqrt(184-j*j));
    if(j<2||j%3!==1)pixel(15-w,15+j,w*2,1,['#ffdc89','#ff9e81','#ff6793','#fa40b6','#aa37ff'][Math.floor((j+13)/5)]);
  }
  for(let [x,y,w] of [[0,20,6],[5,14,5],[9,18,6],[14,9,5],[18,16,5],[23,12,4],[26,21,5]]){
    pixel(x,y,w,28-y,'#120d40');pixel(x,y,1,28-y,'#5edfff');
    for(let j=y+2;j<26;j+=3)pixel(x+2,j,1,1,'#7addee');
  }
  pixel(16,5,1,5,'#26114c');pixel(0,28,31,2,'#b778ff');
  let x=39;
  for(const ch of 'NIGHT CITY'){
    if(ch===' '){x+=6;continue}
    const pink=x>100;
    const rows=font[ch].split(' ');
    for(let offset of [2,0])rows.forEach((row,y)=>{
      for(let i=0;i<row.length;i++)if(row[i]==='1'){
        pixel(x+i*2+Math.floor((6-y)/3),8+y*2+offset,2,2,offset?(pink?'#832079':'#635da1'):(pink?(y<3?'#ff82d8':'#ff4abb'):(y<4?'#fffaff':'#dedbff')));
      }
    });
    x+=13;
  }
  logoArt.draw();
  buttons.forEach(b=>{
    const el=b.querySelector('svg');
    let a=pixelWriter(el),type=b.dataset.type;
    let tone=({random:'#a78bff',heart:'#ff4d9a',peony:'#ffab41',ring:'#40eaff',willow:'#59ffd0'})[type];
    b.style.setProperty('--glow',tone+'66');
    function pix(x,y,w=1,h=1,col=tone){a.pixel(x,y,w,h,col)}
    if(type==='random'){
      const rows=['  wwwwwww  ',' wpppppppw ',' wpwwppppw ',' wpwwppppw ',' wpppwwppw ',' wpppwwppw ',' wppppwwpw ',' wppppwwpw ','  wwwwwwv  ','   vvvvv   '];
      rows.forEach((row,y)=>[...row].forEach((p,x)=>{if(p!==' ')pix(x*2+1,1+y*2,2,2,({w:'#f7deff',p:'#a065ed',v:'#6227c2'})[p])}));
    }else if(type==='heart'){
      const rows=[' 11   11 ','1221 1111','121111111','111111111',' 1111111 ','  11111  ','   111   ','    1    '];
      rows.forEach((row,y)=>[...row].forEach((p,x)=>{if(p!==' ')pix(3+2*x,4+2*y,2,2,p==='1'?(y>4?'#ff2779':tone):'#ffd5ef')}));
    }else if(type==='ring'){
      for(let i=0;i<16;i++){let ang=i*Math.PI/8;pix(10+Math.cos(ang)*8.5,10+Math.sin(ang)*8.5,2,2,i%2?tone:'#b4ffff')}
      pix(10,9,2,4,'#73ceff');pix(9,10,4,2,'#70daff');
    }else if(type==='peony'){
      for(let i=0;i<12;i++){let ang=i*Math.PI/6;
        for(let j of [4,5,7,10])pix(11+Math.cos(ang)*j,11+Math.sin(ang)*j,j===7?2:1,j===7?2:1,j<6?'#ffe4a1':tone)}
      pix(10,10,3,3,'#fff5d6');
    }else{
      for(let j=-3;j<=3;j++){
        for(let i=0;i<12;i++){
          const f=i/11;
          pix(11+j*3*f,8+f*(12-Math.abs(j)*18*(1-f)),1,i>8?1:2,i<4?'#baffed':tone);
        }
      }
      pix(10,5,3,3,'#d5fff4');
    }
    a.draw();
  });
}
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
  if(!stage.clientWidth||!stage.clientHeight)return;
  const previous=show?.snapshot();
  const ratio=stage.clientWidth/stage.clientHeight;
  H=Math.round(Math.min(630,Math.max(480,stage.clientHeight*.665),Math.sqrt(685000/ratio)));
  W=Math.round(H*ratio);shore=Math.round(H*(ratio<.9?.715:.752));
  canvas.width=W;canvas.height=H;
  city=makeCity(W,H,shore);show=makeShow(ctx,W,H,shore,effect);
  if(previous)show.restore(previous);else show.intro();
  prev=0;render(0);
}
function render(dt){
  time+=dt;
  if(auto&&dt>0&&time>next){
    let [x,y,size,col,wait]=seq[index%seq.length];
    let type=mode;
    if(type==='random')type=['peony','peony','ring','peony','peony','willow','peony','peony','heart','peony','willow','peony','ring','peony'][index%14];
    const narrow=W/H<1.1;
    if(narrow)x=.5+(x-.5)*1.06;
    show.fire(x,y+(narrow?.062:0)+.026*Math.sin(index*2.13),type,size*(narrow?.89:1),col);
    index++;next=time+wait*(narrow?1.35:1.09);
  }
  city.skyFrame(ctx,time);
  show.skyFrame(time,dt);
  city.cityFrame(ctx,time);
  show.reflect(time);
  ctx.drawImage(city.shade,0,0);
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
paintIcons();setup();changePause(paused);state('#auto',auto);
