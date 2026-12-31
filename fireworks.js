'use strict';
// Analytic drag + gravity keeps the shape stable at different frame rates.
function makeShow(ctx, W, H, shore, sound) {
  const PI=Math.PI, T=PI*2, R=Math.random, I=Math.round, r=(a,b)=>a+R()*(b-a);
  const types=['peony','ring','peony','willow','peony','heart'];
  const colors=[
    ['#ff1897','#ff69bb','#ffd3eb'],['#008dff','#26eaff','#c7ffff'],
    ['#ff6d24','#ffbd45','#fff5ae'],['#8531ff','#b485ff','#fff0ff'],
    ['#00da96','#42ffcc','#d1fff2'],['#ff1e61','#ff5868','#ffe8bc'],
    ['#493cff','#7397ff','#e6eaff']
  ];
  const radius=Math.min(H*.215,W*.298), gravity=radius*.435;
  const flares=[], rockets=[], haze=[], spots=[];
  let nextColor=0;
  function glowSheet(rgb){
    const b=document.createElement('canvas');b.width=b.height=100;const g=b.getContext('2d');
    const fill=g.createRadialGradient(50,50,0,50,50,50);
    [ [0,'ff'],[.065,'b0'],[.22,'57'],[.5,'23'],[1,'00'] ].forEach(([s,o])=>fill.addColorStop(s,rgb+o));
    g.fillStyle=fill;g.fillRect(0,0,100,100);return b;
  }
  for(let a of colors){haze.push(glowSheet(a[0]));spots.push(glowSheet(a[1]))}
  const bloom=(x,y,w,h,src,a)=>{
    if(a<=.006)return;
    ctx.globalAlpha=Math.min(a,1);ctx.drawImage(src,I(x-w),I(y-h),I(w*2),I(h*2));
  };
  function burst(x,y,type,col,size,age=0){
    const willow=type==='willow',heart=type==='heart', ring=type==='ring';
    const rad=radius*size, wind=r(-.061,.061)*rad, turn=r(0,T);
    const dots=[];
    function star(dx,dy,k,hue,inner,tail=1,life=1){
      const speed=rad*(1+r(-.022,.022));
      const drag=willow?1.48:r(1.88,2.16);
      dots.push({dx:dx*speed*k,dy:dy*speed*k,drag,hue,
        life:life*(willow?r(1.85,2.7):r(1.19,1.95)), phase:R()*T,
        steps:I((willow?24:ring||heart?7:12)*tail),inner,pow:r(.7,1.15)});
    }
    if(heart){
      col=0;
      let n=136;
      for(let i=0;i<n;i++){
        let a=T*i/n;
        const u=Math.sin(a)**3,v=-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)+2)/16;
        star(u,v,1,i%7===0?5:0,false,.84,1.15);
        if(i%2===0)star(u,v,.77,3,true,.66,.91);
      }
    }else if(ring){
      const a=r(.87,1);
      for(let i=0;i<106;i++){
        let b=i*T/106+turn;
        star(Math.cos(b),Math.sin(b)*a,1,col,false,.65,1.1);
        if(i%2===0)star(Math.cos(b),Math.sin(b)*a,.7,(col+2)%7,true,.62,.95);
      }
    }else{
      const n=willow?93:132;
      for(let i=0;i<n;i++){
        let a=turn+i*2.3999632297+r(-.022,.022);
        let u=Math.sqrt(1-(i/n*2-1)**2), k=willow?r(.52,1):(.3+.72*u)*r(.88,1.045);
        let tone=willow?(i%8===0?2:col):i%13===0?(col===2?0:2):col;
        star(Math.cos(a),Math.sin(a)*(willow?.89:1),k,tone,false,willow?1:r(.7,1.52));
      }
    }
    const core=col===2?5:col===0?3:col===1?6:2;
    if(!heart){
      const n=ring?22:46;
      for(let i=0;i<n;i++){
        const a=turn+i*T/n;
        star(Math.cos(a),Math.sin(a),r(.12,.46),core,true,.7,.72);
      }
    }
    flares.push({x,y,age,dots,col,wind,rad,willow,heart,ring,max:willow?2.78:2.28});
    if(flares.length>13)flares.shift();
    if(age===0)sound('boom',x/W,size);
  }
  function choose(type,col) {
    if(type==='random')type=types[Math.floor(R()*types.length)];
    if(col===undefined)col=nextColor=(nextColor+1+Math.floor(R()*5))%7;
    if(type==='heart')col=0;
    return [type,col];
  }
  function fire(u,v,mode='random',size=r(.74,1.04),col,age=0){
    const [type,tint]=choose(mode,col);
    const x=Math.min(W-2,Math.max(2,u*W)),y=Math.min(shore-H*.055,Math.max(.025*H,v*H));
    const sx=x+r(-.57,.57)*radius;
    const dur=.45+.45*(shore-y)/H;
    rockets.push({x,y,sx,dur,age,size,type,col:tint,seed:R()*8});
    if(rockets.length>14)rockets.shift();
    if(!age)sound('rise',x/W,size);
  }
  function intro(){
    const small=W/H<1.16;
    if(small){
      burst(W*.65,H*.361,'peony',0,1.02,.61);
      burst(W*.29,H*.228,'peony',1,.61,.51);
      burst(W*.25,H*.469,'peony',2,.51,.34);
    }else{
      burst(W*.482,H*.286,'peony',0,1.17,.67);
      burst(W*.302,H*.368,'peony',1,.76,.56);
      burst(W*.68,H*.344,'peony',2,.88,.49);
      burst(W*.60,H*.165,'ring',3,.43,.59);
    }
    fire(.55,.32,'peony',.87,4,.29);
  }
  function launchTrail(o) {
    const f=o.age/o.dur, d=shore-o.y;
    for(let j=23;j>=0;j--){
      const z=f-j*.014;if(z<0)continue;
      const y=I(shore-d*(z*1.62-.62*z*z)),x=I(o.x+(o.sx-o.x)*(1-z)+Math.sin(z*13+o.seed)*.57);
      const strength=(1-j/24)**1.8;
      if(j===0)bloom(x,y,9,12,spots[o.col],1);
      ctx.fillStyle=j<6?'#fffddd':colors[o.col][1];
      ctx.globalAlpha=strength;
      ctx.fillRect(x,y,1,Math.max(2,I(d*.021*(1.62-1.24*z))));
      ctx.globalAlpha=strength*.62;ctx.fillStyle=colors[o.col][1];
      ctx.fillRect(x+I(2*Math.sin(o.seed+j*8)),y+I(j*.5),1,2);
    }
  }
  function drawFlare(o,t){
    let age=o.age,k=age/o.max;
    const {x,y,rad,col,wind,willow}=o;
    const g=gravity*(willow?1.08:o.heart?.41:.68);
    const grow=1-Math.exp(-2.4*age), flash=Math.exp(-age*6);
    const drift=age*wind, fall=age*age*g*.5;
    bloom(x+drift,y+fall,rad*(1.4*grow+.67),rad*(1.42*grow+.65),haze[col],.44*(1-k)+flash*.65);
    bloom(x+drift,y+fall,rad*.32,rad*.32,spots[col],flash*1.45);
    for(const s of o.dots){
      let progress=age/s.life;
      if(progress>=1)continue;
      const strength=Math.min(1,(1-progress)*(willow?2.55:2.2))*s.pow;
      const fade=progress<.48?1:.7+.3*Math.sin(41*t+s.phase*9);
      const hue=colors[s.hue], a=strength*fade;
      const hx=x+drift+s.dx*(1-Math.exp(-s.drag*age)),
            hy=y+fall+s.dy*(1-Math.exp(-s.drag*age));
      const span=Math.min(age, (willow?.84:.46)*(s.steps/(willow?24:12)));
      const steps=Math.max(2,I(s.steps*Math.min(1,age/.18)*(flares.length>6?.68:1)));
      let px=hx,py=hy;
      const decay=Math.exp(-s.drag*age), stepFactor=Math.exp(s.drag*span/steps);
      let stepExp=decay;
      ctx.fillStyle=hue[1];
      for(let j=1;j<=steps;j++){
        let f=j/steps,at=age-f*span;
        stepExp*=stepFactor;
        const dx=x+wind*at+s.dx*(1-stepExp);
        const dy=y+g*.5*at*at+s.dy*(1-stepExp);
        const flicker=(Math.sin(s.phase*17+j*1.71+age*21)+1)*.5;
        const b=a*(1-f)*(.31+flicker*.72);
        if(j===I(steps*.43))ctx.fillStyle=hue[0];
        if(b>.06){
          ctx.globalAlpha=Math.min(1,b);
          ctx.fillRect(I(dx),I(dy),1,1);
          if(Math.abs(dx-px)+Math.abs(dy-py)>2.6&&flicker>.46)ctx.fillRect(I((dx+px)*.5),I((dy+py)*.5),1,1);
          if(flicker>.82&&j>2){ctx.globalAlpha=b*.76;ctx.fillRect(I(dx+Math.cos(j*2)*f*5),I(dy+4*f),1,1)}
        }
        px=dx;py=dy;
      }
      const unit=s.inner?3.2:5.9;
      bloom(hx+.5,hy+.5,unit,unit,spots[s.hue],a*(s.inner?.46:.66));
      ctx.globalAlpha=Math.min(1,a*1.18);
      ctx.fillStyle=progress<.7?hue[2]:hue[1];
      const top=s.pow>1.035&&age<1.35;
      ctx.fillRect(I(hx),I(hy),top?2:1,top?2:1);
      if(top&&Math.sin(24*t+s.phase*12)>.8){
        ctx.globalAlpha=.53*a;ctx.fillRect(I(hx)-1,I(hy),4,1);ctx.fillRect(I(hx),I(hy)-1,1,4);
      }
    }
  }
  function skyFrame(t,dt){
    ctx.globalCompositeOperation='lighter';
    for(let i=rockets.length-1;i>=0;i--){
      let o=rockets[i];o.age+=dt;
      if(o.age>=o.dur){burst(o.x,o.y,o.type,o.col,o.size);rockets.splice(i,1)}
      else launchTrail(o);
    }
    for(let i=flares.length-1;i>=0;i--){
      const o=flares[i];o.age+=dt;
      if(o.age>o.max){flares.splice(i,1);continue}
      drawFlare(o,t);
    }
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }
  function reflect(t){
    ctx.save();ctx.beginPath();ctx.rect(0,shore,W,H-shore);ctx.clip();
    ctx.globalCompositeOperation='lighter';
    for(const o of flares){
      const v=(1-o.age/o.max)**1.4, rad=o.rad*(.25+.58*(1-Math.exp(-o.age*3)));
      const x=o.x+o.wind*o.age,depth=H-shore;
      bloom(x,shore+depth*.15,rad*1.7,depth*1.32,haze[o.col],.64*v);
      for(let j=0;j<145;j++){
        const f=(j/145)**1.32,xx=x+rad*Math.sin(j*422.5)*Math.sin(j*3.133+1.2)+Math.cos(t*3+j*81)*8;
        ctx.fillStyle=colors[o.col][j%3?1:0];
        ctx.globalAlpha=(.5+.49*Math.sin(t*4.5+j*23.2))*v*(1-f)*.58;
        ctx.fillRect(I(xx),I(shore+depth*f),I(2+Math.sin(2*t+j)**2*(3+f*17)),1);
      }
    }
    ctx.restore();
  }
  // Move a live show to a new resolution without relaunching its shells.
  function snapshot(){return {W,H,radius,rockets,flares,nextColor}}
  function restore(old){
    const k=radius/old.radius;
    for(let o of old.rockets){
      o.x*=W/old.W;o.y*=H/old.H;o.sx*=W/old.W;rockets.push(o);
    }
    for(let o of old.flares){
      o.x*=W/old.W;o.y*=H/old.H;o.rad*=k;o.wind*=k;
      for(let p of o.dots){p.dx*=k;p.dy*=k}
      flares.push(o);
    }
    nextColor=old.nextColor;
  }
  return {intro,fire,skyFrame,reflect,snapshot,restore};
}
