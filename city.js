'use strict';
// All scenery is drawn on a pixel grid. The horizon, bridge and skyline
// share one world space with the shells and their reflections.
function makeCity(W,H,shore) {
  const PI=Math.PI, S=H/500, slim=W/H<1.04;
  let seed=713, rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const r=(a,b)=>a+(b-a)*rnd(), int=(a,b)=>Math.floor(r(a,b)), pick=a=>a[int(0,a.length)], I=Math.round;
  function layer(w=W,h=H) {
    const el=document.createElement('canvas'); el.width=w;el.height=h;
    return el.getContext('2d');
  }
  const sky=layer(), town=layer(), light=layer(), shadow=layer(), foreground=layer();
  let c=sky;
  const rect=(x,y,w,h,color,alpha=1)=>{
    c.globalAlpha=alpha; c.fillStyle=color; c.fillRect(I(x),I(y),I(w)||1,I(h)||1);
  };
  function line(x,y,a,b,color,alpha=1,width=1) {
    const n=Math.max(1,Math.abs(I(a-x)),Math.abs(I(b-y)));
    for(let j=0;j<=n;j++)rect(x+j*(a-x)/n,y+j*(b-y)/n,width,width,color,alpha);
  }
  function grad(y1,y2,steps){
    const g=c.createLinearGradient(0,y1,0,y2);
    for(const [i,color] of steps)g.addColorStop(i,color);
    return g;
  }
  function halo(x,y,w,h,color,brightness=1){
    c.save();c.translate(x,y);c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(.38,color+'75');g.addColorStop(1,color+'00');
    c.fillStyle=g;c.globalAlpha=brightness;c.fillRect(-1,-1,2,2);c.restore();
  }
  const stars=[], lamps=[], beacons=[], ripples=[];
  function neon(x,y,w,h,col,core=col,blur=5,strength=.26) {
    rect(x,y,w,h,col);
    if(core!==col)rect(x,y,w,h,core,.74);
    const old=c;c=light;
    if(w>h || h<3) {
      rect(x-1,y-1,w+2,h+2,col,.23);
      halo(x+w/2,y+h/2,w*.79+blur,h*.5+blur,col,strength);
    } else {
      rect(x-1,y-1,w+2,h+2,col,.18);
      halo(x+w/2,y+h/2,w*.5+blur,h*.74+blur,col,strength);
    }
    c=old;
  }
  const pink='#ff329e', ice='#29eafa', violet='#a552ff', blue='#375bff', amber='#ffab68';
  rect(0,0,W,H,grad(0,shore,[[0,'#05051d'],[.23,'#0b0c35'],[.5,'#201456'],[.69,'#45238b'],[.88,'#a245ab'],[1,'#ff77a8']]));
  halo(.47*W,shore,W*.54,H*.33,'#ff5a9c',.58);
  halo(.12*W,shore*.79,W*.29,H*.36,'#1544ef',.57);
  halo(.88*W,shore*.85,W*.27,H*.33,'#4942ff',.45);
  // Thin, wind-stretched banks of clouds with stepped pixel edges.
  const grid=Float32Array.from({length:65536},rnd);
  const val=(x,y)=>grid[(x&255)+((y&255)<<8)];
  function noise(x,y){
    let i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
    a=a*a*(3-2*a);b=b*b*(3-2*b);
    return ((1-a)*val(i,j)+a*val(i+1,j))*(1-b)+((1-a)*val(i,j+1)+a*val(i+1,j+1))*b;
  }
  for(let y=I(.22*H);y<shore;y++){
    let v=y/H;
    for(let x=0;x<W;x+=2){
      let u=x/85, f=y/13+x*.0014;
      let k=noise(u,f)*.54+noise(u*2,f*2)*.26+noise(u*5,f*5)*.14+noise(u*18,f*13)*.06;
      let a=k-.69+(v-.35)*.38+.16*Math.abs(x/W-.5);
      if(a>.02)rect(x,y,2,1,v>.56?'#ff86c1':'#7844cb',Math.min(.35,Math.ceil(a*19)*.05));
      else if(a<-.29&&y>H*.34)rect(x,y,2,1,'#160d50',.15);
    }
  }
  for(let i=0;i<W*H/405;i++){
    const x=int(0,W),y=int(0,shore*.89), b=rnd()**3, color=pick(['#b3caff','#e0cdfa','#feacfa','#a0c7ff']);
    rect(x,y,1,1,color,.19+b*.65);
    if(b>.83){
      halo(x,y,3,3,color,.21);
      if(rnd()<.22){rect(x-1,y,3,1,color,.61);rect(x,y-1,1,3,color,.61);rect(x,y,1,1,'#ffffff')}
      stars.push([x,y,r(0,7)]);
    }
  }
  // A small crescent over the eastern bank.
  const mx=I(W*(slim?.85:.865)),my=I(H*(slim?.159:.179)),mr=I(H*(slim?.024:.029));
  halo(mx,my,mr*3.7,mr*3.7,'#9a79ff',.36);halo(mx,my,mr*1.75,mr*1.75,'#aa92ff',.38);
  for(let j=-mr;j<=mr;j++)for(let i=-mr;i<=mr;i++){
    if(i*i+j*j<mr*mr&&(i-mr*.49)**2+(j+mr*.35)**2>(mr*.91)**2)
      rect(mx+i,my+j,1,1,j>mr*.71?'#ffd9ee':'#fff4dd');
  }
  c.globalAlpha=1;
  c=town;
  const dark='#080921';
  // Receding districts. Lighting density, hue and contrast vary with distance.
  for(let depth=0;depth<3;depth++){
    let x=-4;
    while(x<W){
      const w=int(4+depth,14+depth*4), dist=Math.abs(x/W-.5)*2;
      let h=I((r(27,74)-depth*5)*(0.75+dist*.6)*S), y=shore-h;
      let col=[pick(['#8142a3','#773fa4','#633699']),pick(['#50278b','#553097','#4b288a']),pick(['#291871','#34217b','#362077'])][depth];
      rect(x,y,w,h,col);
      if(rnd()<.6)rect(x+w*.2,y-int(2,8),w*.52,10,col);
      if(rnd()<.4){rect(x+2,y-9,1,10,col);rect(x+2,y-10,1,1,'#ff9eaf')}
      for(let j=1;j<h;j+=int(2,4)){
        for(let i=1;i<w-1;i+=3)if(rnd()<.48)rect(x+i,y+j,1,1,pick(['#ff96cb','#bf7be4','#93c5fc']),r(.14,.67));
      }
      x+=w+int(-1,3);
    }
  }
  const palette=[
    [blue,'#74bcff','#4881ff','#3b56bb','#94e0ff'],
    [pink,'#ff9bd5','#da47bf','#8b4aaf','#ffce9a'],
    [ice,'#acfff9','#45c5f8','#426dde','#d8f7ff'],
    [violet,'#e1b6ff','#a56bfc','#524afa','#ff9dfc']
  ];
  function mast(x,y,h,beacon=true){
    x=I(x);y=I(y);h=I(h);
    rect(x-1,y-I(.57*h),3,I(h*.57),dark);
    rect(x,y-h,1,h,'#52407b');
    rect(x,y-h*.65,1,2,'#ffc5cf');
    if(beacon){neon(x,y-h,1,1,'#ff1749','#ff6286',4);beacons.push([x,y-h,r(0,6)])}
  }
  function block(x,y,w,h,theme,kind,far=false,trim=true){
    x=I(x);y=I(y);w=I(w);h=I(h);
    let [accent,frost,lit,cool,hot]=palette[theme];
    let side=I(w*r(.19,.36));
    const base=far?pick(['#181453','#171359','#221455']):pick(['#070626','#090b2f','#0c0c36','#0b0b2a']);
    rect(x,y,w,h,base);
    rect(x+1,y+1,w-side-1,h-1,grad(y,y+h,[[0,cool+'65'],[.46,cool+'24'],[1,cool+'08']]));
    rect(x+w-side,y,side,h,'#060824',.63);
    rect(x,y,w,1,lit,.72);
    rect(x,y,1,h,cool,.74);
    rect(x+w-side-1,y,1,h,lit,.41);
    let step=kind===0?3:kind===1?4:kind===2?5:4;
    let start=int(2,5);
    for(let j=start;j<h-1;j+=step){
      let row=rnd(), cap=kind===0?1:kind===2?2:int(1,3);
      if(kind===0||kind===3)rect(x+1,y+j,w-2,1,cool,.26);
      if(row<.09)continue;
      const space=kind===1?3:kind===2?4:3;
      for(let i=2;i<w-1;i+=space){
        if(i===w-side-1)continue;
        let a=rnd();
        let tone=a<.35?cool:a<.68?lit:a<.83?frost:a<.95?hot:'#ffbc76';
        let bw=kind===1?1:2;
        if(row>.89&&i<w-side)tone=lit;
        let strength=r(.36,1)*(i>=w-side?.62:1)*(far?.79:1);
        if(rnd()>(row>.9?.15:.58)){
          rect(x+i,y+j,bw,cap,tone,strength);
          if(strength>.74&&rnd()<.12)lamps.push([x+i,y+j,tone,r(0,6)]);
        }else rect(x+i,y+j,bw,cap,cool,.17);
      }
    }
    if(trim){
      if(kind===0||kind===3){
        neon(x,y+1,w-side,1,accent,frost,4);
        if(h>52)neon(x,y+5,w-side,1,accent,lit);
      }else{
        neon(x+w-side-1,y,1,h,accent,frost,4);
        neon(x,y,w-side,1,accent,frost,5);
        if(kind===2)neon(x+1,y,1,h,accent,lit,4);
      }
      if(kind===3&&h>60){for(let j=16;j<h-8;j+=16)neon(x,y+j,w-side,1,accent,lit,4,.15)}
    }
  }
  function roof(x,y,w,theme){
    let rw=I(w*r(.35,.74)),rh=int(3,9),rx=x+int(1,Math.max(2,w-rw-1));
    rect(rx,y-rh,rw,rh,dark);
    rect(rx+1,y-rh+1,rw-1,1,palette[theme][2],.62);
    if(rnd()<.66)mast(rx+I(rw*.66),y-rh,int(8,22));
    if(rnd()<.42)rect(rx+1,y-rh-3,2,4,dark);
  }
  function district(far){
    let x=-9;
    while(x<W){
      let dist=Math.abs(x/W-.5)*2;
      const bw=int(far?12:16,far?27:37),th=int(0,4);
      const h=I((far?r(33,85):r(15,52))*S*(.51+dist*1.29)),y=shore-h;
      roof(x,y,bw,th);
      block(x,y,bw,h,th,int(0,4),far,rnd()>(far?.62:.38));
      x+=bw+int(-3,4);
    }
  }
  district(true);
  function bake(){
    town.globalAlpha=1;town.globalCompositeOperation='lighter';
    town.drawImage(light.canvas,0,0);town.globalCompositeOperation='source-over';
    light.clearRect(0,0,W,H);
  }
  bake();
  // Stepped glass tower and an illuminated observation deck on opposite banks.
  function steps(cx,h,w){
    const y=shore-h, left=cx-I(w/2);
    let parts=[[0,.34,1,3],[.75,.39,.95,0],[.17,.186,.87,3],[.59,.22,.8,1],[.34,.08,.76,2]];
    for(let [pos,top,base,th] of parts){
      const x=I(left+w*pos), yy=I(y+h*top), bw=I(w*.25),bh=shore-yy;
      block(x,yy,bw,bh,th,1,false,false);
      let accent=th===1?pink:th===2?ice:violet;
      for(let a=1;a<bw;a+=3){
        let hh=I(bh*r(.4,.95));
        rect(x+a,yy,1,hh,accent,.68);
        if(a===1||a===bw-2)neon(x+a,yy,1,hh,accent,th===1?'#ff9ada':'#a4eeff',5);
      }
      neon(x,yy,bw,1,accent,'#dfffff',6);
      for(let j=3;j<bh*.32;j+=4)rect(x,yy+j,bw,1,palette[th][1],.78);
      if(th===2){
        rect(x+2,yy-7,bw-4,7,'#2853a5');
        neon(x+2,yy-7,1,7,ice,'#b8ffff');
        neon(x+bw-3,yy-7,1,7,ice,'#d9fcff');
        const p=x+I(bw/2);
        mast(p,yy-7,I(h*.15));
        neon(p,yy-I(h*.114),1,I(h*.114),ice,'#eaffff',6);
      }
    }
    neon(left+I(.35*w),y+h*.56,1,h*.44,pink,'#fe64bd');
  }
  function deck(cx,h,w){
    let y=shore-h;
    for(let j=0;j<h;j++){
      let p=j/h, a=I(w*(.16+.32*Math.sin(Math.min(1,p*2.3)*1.6))),x=cx-a;
      rect(x,y+j,a*2,1,'#100936');
      rect(x+2,y+j,a,1,'#2d1967');
      rect(x+a*1.35,y+j,a*.5,1,'#301455');
      if(j%3===1){
        for(let i=2;i<2*a-1;i+=3)rect(x+i,y+j,2,1,pick(['#9e40d8','#ff74c2','#7a70eb','#ffc2b2']),r(.27,.92));
      }
      if(j%13===4)rect(x,y+j,a*2,1,'#ee4fbc',.84);
      rect(x,y+j,1,1,'#ef55ff');
      rect(cx+a-1,y+j,1,1,'#ff4e95');
      rect(cx+1,y+j,1,1,'#fa9eff');
    }
    halo(cx,y+I(.23*h),w*1.4,h*.6,pink,.14);
    neon(cx,y,1,h,pink,'#ffa9e2');
    const dy=y+I(h*.265);
    for(let j=0;j<6;j++)rect(cx-w*.39+j,dy+j,w*1.21-j*3,1,'#160e3c');
    neon(cx-w*.4,dy,I(w*1.28),2,pink,'#ffcef2',9,.65);
    neon(cx-w*.36,dy+4,I(w*1.05),1,violet,'#ffa3fb');
    neon(cx-w*.17,y,w*.34,1,pink,'#ffcfed');
    mast(cx,y,I(h*.16));neon(cx,y-I(h*.11),1,h*.11,pink,'#ff8ff1');
  }
  const k=Math.min(1.33,Math.max(.76,S*(slim?.74:1)));
  const towerX=I(W*(slim?.87:.789)),deckX=I(W*(slim?.133:.193));
  steps(towerX,I(H*(slim?.294:.361)),I(42*k));
  deck(deckX,I(H*(slim?.249:.305)),I(34*k));
  bake();
  district(false);bake();
  // Hand-placed silhouettes frame the open river.
  function high(px,sy,width,th,kind){
    let x=I(px*W-width/2), h=I(sy*H),y=shore-h;
    roof(x,y,width,th);block(x,y,width,h,th,kind);
    return {x,y,w:width,h};
  }
  if(!slim){
    high(.261,.171,32,0,2); high(.223,.138,31,1,0);
    high(.709,.16,33,3,0); high(.754,.128,20,2,1);
    high(.88,.22,39,0,2); high(.12,.208,36,0,3);
    high(.068,.27,33,2,1);high(.95,.303,39,1,2);
    high(.985,.19,37,3,3);
  }
  const b1=high(slim?.006:.038,slim?.18:.227,slim?33:46,3,0);
  const b2=high(slim?.99:.923,slim?.16:.172,slim?34:45,0,3);
  bake();
  // Neon marquees built from individual pixels.
  function sign(x,y,pattern,color,glint,scale=1){
    const w=pattern[0].length*scale,h=pattern.length*scale;
    rect(x-3,y-3,w+6,h+6,'#070521');
    rect(x-2,y-2,w+4,h+4,color,.2);
    for(let j=0;j<pattern.length;j++)for(let i=0;i<pattern[j].length;i++){
      if(pattern[j][i]==='1')rect(x+i*scale,y+j*scale,scale,scale,glint);
    }
    c=light;halo(x+w/2,y+h/2,w*1.3,h,color,.56);c=town;
  }
  if(!slim){
    const heart=['01100110','11111111','11111111','01111110','00111100','00011000'];
    sign(b1.x+8,b1.y+9,heart,pink,'#ff63ae',3);
    const neonLetters=[
      ['10001','11001','11001','10101','10011','10011','10001'],
      ['11111','10000','10000','11110','10000','10000','11111'],
      ['01110','10001','10001','10001','10001','10001','01110']
    ];
    let x=b2.x+6,y=b2.y-16;
    rect(x-5,y-5,20,74,dark);
    neon(x-4,y-4,18,1,pink,'#ff7ab7');
    neon(x-4,y+68,18,1,pink,'#ff7ab7');
    neon(x-4,y-4,1,72,pink,'#ff7ab7');
    neon(x+13,y-4,1,72,pink,'#ff7ab7');
    [0,1,2,0].forEach((n,i)=>sign(x,y+17*i,neonLetters[n],pink,'#ff98d4',2));
  }
  bake();
  // Store a row of street lights before drawing the suspension bridge.
  rect(0,shore-6,W,6,'#0d0726');
  for(let x=0;x<W;x+=int(2,7)){
    rect(x,shore-int(5,12),int(2,7),7,dark);
    const color=pick(['#ffe3a9','#ff7aa8','#71dfff','#ffbe90','#b681fb']);
    neon(x,shore-int(2,5),int(1,4),1,color,color,4,.33);
  }
  const mid=I(W*.488), span=I(Math.min(W*(slim?.405:.304),H*.68)), yRoad=shore-I(H*.046);
  const west=mid-I(span/2), east=west+span, rise=I(span*.153);
  const start=west-I(span*.57), end=east+I(span*.56);
  function pier(x){rect(x-4,yRoad+2,8,shore-yRoad,'#0b0829');rect(x-5,yRoad+4,10,3,'#25154b');rect(x-3,yRoad+6,1,shore-yRoad-6,'#663379')}
  for(let x of [west,east]){
    pier(x);
    rect(x-2,yRoad-rise-3,5,rise+5,'#1b1146');
    neon(x-2,yRoad-rise-3,1,rise+5,violet,'#d7beff',5);
    neon(x+2,yRoad-rise-3,1,rise+5,pink,'#ffa7f0',4);
    neon(x-1,yRoad-rise-4,3,1,'#ff416a','#ffd9ce');
    beacons.push([x,yRoad-rise-4,1]);
  }
  for(let x=start;x<=end;x++){
    let f=x<west?(x-west)/(west-start):x>east?(x-east)/(end-east):2*(x-west)/span-1;
    const d=x<west||x>east?(1-Math.abs(f))**2:f*f;
    const y=I(yRoad-3-(rise-2)*d);
    if(x%4===0)rect(x,y,1,yRoad-y,'#ed8eff',.79);
    rect(x,y,1,1,'#ffb7ff');
    if(x%3===0)neon(x,y,1,1,'#ff39c0','#fff0d3',4,.52);
    if(x%23===0){rect(x,yRoad-4,1,5,'#653882');neon(x,yRoad-4,1,1,amber,'#fff1bc',3,.55)}
  }
  [start+8,end-8].forEach(pier);
  rect(start,yRoad,end-start,5,dark);
  neon(start,yRoad,end-start,1,pink,'#ff9dcc',6,.43);
  neon(start,yRoad+3,end-start,1,blue,'#74bdff',4,.36);
  for(let x=start;x<end;x+=4)rect(x,yRoad+2,2,1,'#b958ff',.73);
  for(let x=0;x<W;x+=int(1,7))rect(x,shore-1,int(1,8),1,pick(['#494799','#a63da5','#259ad6','#ffba86']));
  bake();
  // Break the reflection into short, displaced ribbons on the water.
  c=shadow;
  const water=H-shore;
  rect(0,shore,W,water,grad(shore,H,[[0,'#301658'],[.38,'#150e3a'],[1,'#05061d']]));
  const mirror=layer(W,water);
  mirror.save();mirror.scale(1,-1);mirror.drawImage(town.canvas,0,0,W,shore,0,-I(shore*.92),W,I(shore*.92));mirror.restore();
  for(let y=0;y<water;y++){
    let f=y/water;
    for(let j=0;j<W;){
      const len=int(3,14+f*24),ox=I(r(-1,1)*(2+f*19)),oy=I(r(-1,1)*(2+f*7));
      c.globalAlpha=r(.31,.85)*(1-.84*f);
      c.drawImage(mirror.canvas,j+ox,y+oy,W-j<len?W-j:len,1,j,shore+y,W-j<len?W-j:len,1);
      j+=len;
    }
    for(let i=0;i<W/17;i++){
      let x=int(0,W),l=int(1,10+f*14);
      rect(x,shore+y,l,1,rnd()<.65?'#090622':'#613697',r(.12,.61)*(1-f*.84));
    }
  }
  for(let i=0;i<W*.38;i++){
    let x=int(0,W),col=pick([violet,blue,pink,'#9e67f8','#4862fa']);
    if(Math.abs(x-towerX)<18||Math.abs(x-deckX)<12||x<W*.125)col=pick([ice,pink,blue]);
    let h=I(r(.09,.94)*water);
    halo(x,shore,7,h,col,.086);
    for(let j=0;j<10;j++){
      let y=rnd()**1.6*h,f=y/water,xx=x+r(-1,1)*(f*14+2),ww=int(1,4+f*12);
      if(j<4)ripples.push([xx,shore+I(y),ww,col,r(0,7),r(.14,.76)*(1-.82*f)]);
      else rect(xx,shore+y,ww,1,col,r(.06,.65)*(1-.87*f));
    }
  }
  c.globalAlpha=1;
  c=foreground;
  rect(0,shore,W,water,grad(shore,H,[[0,'#05031b00'],[.47,'#04021718'],[1,'#020116be']]));
  function skyFrame(ctx,t){
    ctx.drawImage(sky.canvas,0,0);
    for(const [x,y,p] of stars){
      ctx.globalAlpha=.35+.32*Math.sin(2*t+p);ctx.fillStyle='#fff';ctx.fillRect(x,y,1,1);
    }
    ctx.globalAlpha=1;
    let p=(t+4)%14;
    if(p<1.24){
      let x=W*(.68-p*.19),y=H*(.055+p*.139);
      for(let j=0;j<37;j++){ctx.globalAlpha=(1-j/37)*Math.sin(PI*p/1.24);ctx.fillStyle='#bddfff';ctx.fillRect(I(x+j*1.3),I(y-j*H/W*.96),2,1)}
    }
    ctx.globalAlpha=1;
  }
  function cityFrame(ctx,t){
    ctx.drawImage(town.canvas,0,0);
    for(let [x,y,color,p] of lamps){
      ctx.fillStyle=color;ctx.globalAlpha=.31+.3*Math.sin(t*1.46+p);ctx.fillRect(x,y,1,1);
    }
    for(let [x,y,p] of beacons){
      ctx.globalAlpha=Math.max(0,Math.cos(t*2.6+p))**6;
      ctx.fillStyle='#ff3465';ctx.fillRect(x-1,y,3,1);ctx.fillStyle='#fff';ctx.fillRect(x,y,1,1);
    }
    ctx.globalAlpha=1;
    for(let j=0;j<14;j++){
      const p=(j*.171+(j%2?1:-1)*t*.08+1000)%1;
      const x=I(start+(end-start)*p);
      ctx.fillStyle=j%2?'#fff8aa':'#ff576d';ctx.fillRect(x,yRoad-1,3,1);
    }
    ctx.drawImage(shadow.canvas,0,0);
    ctx.globalCompositeOperation='lighter';
    for(let [x,y,w,col,p,a] of ripples){
      ctx.globalAlpha=a*(.56+.44*Math.sin(p+t*2.7));
      ctx.fillStyle=col;ctx.fillRect(I(x+Math.sin(t*1.82+p)*w*.68),y,w,1);
    }
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  }
  return {skyFrame,cityFrame,shade:foreground.canvas};
}
