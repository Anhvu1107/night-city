'use strict';

function dice(seed){
  return (a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

// RGB stores light leaking out of the offices. Alpha is the glass mask.
// A shared floor plan keeps neighbouring bays on curved walls in alignment.
function officeLights(){
  const surface=document.createElement('canvas'),r=dice(181);
  surface.width=surface.height=2048;
  const c=surface.getContext('2d');
  for(let y=0;y<2048;y+=32){
    const occupancy=r()**1.7*.77+.08;
    let on,shade,b,blind;
    for(let x=0;x<2048;x+=16){
      if(x===0||r()<.52){
        on=r()<occupancy;
        b=on?r(.35,1):r(.004,.06);
        shade=r()<.18?'#ffbb78':r()<.4?'#fff0cf':r()<.5?'#caecff':'#ecf7ff';
        blind=r()<.28?r(3,17):0;
      }
      c.fillStyle='#03070d';c.globalAlpha=r(.76,.98);
      c.fillRect(x+1,y+2,14,24);
      c.globalAlpha=b*r(.48,1);
      c.fillStyle=shade;c.fillRect(x+1,y+6,13,20-blind);
      if(!on)continue;
      c.globalAlpha=.7*b;
      c.fillStyle='#fff6df';c.fillRect(x+1,y+19-blind,13,r(2,5));
      c.fillStyle='#120f18';
      c.fillRect(x+1,y+3,14,r(2,8));
      if(r()<.44)c.fillRect(x+Math.floor(r(2,10)),y+2,Math.floor(r(2,6)),r(6,18));
      if(r()<.31)c.fillRect(x+7,y+2,1,24);
      if(r()<.27){
        c.fillStyle='#c5f6ff';c.globalAlpha=.75;
        c.fillRect(x+4,y+8,6,3);
      }
    }
  }
  return surface;
}
function makeCity(){
  const mesh=[],wires=[],leds=[],r=dice(447),tau=Math.PI*2;
  const ink=[.009,.014,.038], steel=[.037,.052,.105],ice=[.12,.79,1],rose=[1,.105,.408],
    peach=[1,.49,.21],gold=[1,.78,.46],violet=[.52,.23,1],snow=[.81,.91,1];
  const mul=(c,m)=>c.map(v=>v*m),choose=a=>a[Math.floor(r(0,a.length))];
  const neon=[ice,rose,violet,[.13,.35,1],gold,snow];
  function quad(a,b,c,d,color,win=0,w=0,h=0,u=0,v=0){
    const V=(p,i,j)=>mesh.push(...p,...color,u+i/128,v+j/64,win);
    V(a,0,0);V(b,w,0);V(c,w,h);V(a,0,0);V(c,w,h);V(d,0,h);
  }
  function beam(a,b,c,width=1,power=1,style=0){
    wires.push(...a,...b,...c,width,power,style);
  }
  function lamp(p,c,radius=2,power=1){
    beam(p,p,c,radius,power,1);beam(p,p,c,radius*5.4,power*.18,2);
  }
  function luminous(a,b,c,size,power=1){
    beam(a,b,c,size,power);beam(a,b,c,size*4,.18*power);beam(a,b,c,size*12,.038*power);
  }
  function chase(a,b,c,size,power,mode=4,route){
    const target=route?leds:wires;
    function layer(width,level){
      target.push(...a,...b,...c,width,level,mode);
      if(route)target.push(...route);
    }
    layer(size,power);layer(size*4,power*.22);layer(size*13,power*.047);
  }
  // Store unwrapped arrival times along a strip. Phase and delay are in
  // cycles; a continuous path keeps the same delay through all its joints.
  const trail=5,wash=6,pair=7,sliver=8;
  function lightRun(style,seconds,rest,phase){
    const period=Math.abs(seconds)+rest;
    const arrival=u=>(seconds<0?1-u:u)*Math.abs(seconds)/period-phase;
    return (a,b,c,size,power,from,to,delay=0)=>{
      chase(a,b,c,size,power,style,[arrival(from)+delay,arrival(to)+delay,1/period]);
    };
  }
  function box(x,y,z,w,h,d,color){
    const a=x-w/2,b=x+w/2,s=z-d/2,t=z+d/2,k=y+h;
    quad([a,y,s],[b,y,s],[b,k,s],[a,k,s],color);
    quad([a,y,t],[a,y,s],[a,k,s],[a,k,t],mul(color,.5));
    quad([b,y,s],[b,y,t],[b,k,t],[b,k,s],mul(color,.7));
    quad([a,k,s],[b,k,s],[b,k,t],[a,k,t],mul(color,1.6));
    quad([a,y,t],[b,y,t],[b,y,s],[a,y,s],mul(color,.5));
  }
  // Stacked plans in metres. Each pair of rings defines a curtain wall,
  // including slanted or twisting glass, a setback, or a service storey.
  const rectangle=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
  const round=Array.from({length:24},(_,i)=>[.5*Math.cos(tau*i/24),.5*Math.sin(tau*i/24)]);
  const bevel=[[-.37,-.5],[.37,-.5],[.5,-.37],[.5,.37],[.37,.5],[-.37,.5],[-.5,.37],[-.5,-.37]];
  function tower(x,z,w,d,angle,plan,glass,brightness,spacing=1.68,pitch=3.22){
    const floor=r(0,64)|0,bay=r(0,128)|0;
    function ring(y,k=1,turn=0,dx=0,dz=0,slope=0){
      const co=Math.cos(angle+turn),si=Math.sin(angle+turn);
      return plan.map(([a,b])=>[x+dx+(co*a*w+si*b*d)*k,y+slope*a,z+dz+(co*b*d-si*a*w)*k]);
    }
    function each(A,fn){A.forEach((p,i)=>fn(p,A[(i+1)%A.length],i))}
    function wall(A,B,level=1,metal=glass){
      let u=bay;
      const rows=Math.max(1,Math.round((B[0][1]-A[0][1])/pitch));
      each(A,(a,b,i)=>{
        const j=(i+1)%A.length;
        const width=Math.hypot(a[0]-b[0],a[2]-b[2]);
        const cells=Math.max(1,Math.round(width/spacing));
        quad(a,b,B[j],B[i],metal,brightness*level,cells,rows,u/128,(floor+Math.round(a[1]/pitch))/64);
        u+=cells;
      });
    }
    function band(A,c,b=.75,radius=.74){
      each(A,(p,q)=>luminous(p,q,c,radius,b));
    }
    function fins(A,B,n,c,power=.45,thickness=.38){
      each(A,(p,q,i)=>{
        const s=B[i],t=B[(i+1)%B.length];
        for(let j=0;j<n;j++){
          const f=j/n;
          beam(p.map((v,k)=>v+(q[k]-v)*f),s.map((v,k)=>v+(t[k]-v)*f),c,thickness,power);
        }
      });
    }
    function roof(A){
      const mid=[0,0,0];
      for(const p of A)for(let i=0;i<3;i++)mid[i]+=p[i]/A.length;
      each(A,(p,q)=>quad(p,q,mid,mid,steel));
    }
    return {ring,wall,band,fins,roof};
  }
  const slate=[.03,.061,.099],azure=[.027,.12,.177],bronze=[.122,.084,.059],opal=[.075,.092,.153];
  const cool=[.36,.72,1],warm=[1,.61,.29],ruby=[1,.03,.02];
  function beacon(x,y,z,h=6){
    box(x,y,z,.37,h,.37,steel);
    beam([x,y,z-.24],[x,y+h,z-.24],snow,.46,.47);
    lamp([x,y+h,z],ruby,1.63,1.7);
  }
  function block(x,z,w,h,trim=choose(neon)){
    const front=z<550,faceted=r()<.26,detail=z<650;
    const depth=w*r(.57,.97),incline=r(-.67,.68);
    const plan=faceted?bevel:rectangle;
    const c=choose([slate,opal,slate,azure,bronze]);
    const t=tower(x,z,w,depth,incline,plan,c,r(.62,1.4),r(1.25,1.98),r(2.64,3.52));
    const {ring,wall,band,fins,roof}=t;
    const a=ring(0),b=ring(h);
    wall(a,b);roof(b);
    if(detail){
      const edge=ring(h,1.013);
      if(r()<.42)band(edge,trim,r(.38,.98),r(.41,.84));
      if(front&&h>45){
        const lower=ring(3,1.024),upper=ring(h,1.024);
        // Keep lighting independent of the generator for buildings and traffic.
        const light=dice(Math.imul(Math.round(x*100),73856093)^Math.imul(Math.round(z*100),19349663));
        const run=light()<.39?null:lightRun(light()<.52?wash:trail,
          (light()<.5?-1:1)*light(2.9,6.4),light(2.1,5.6),light());
        const step=faceted?2:1;
        for(let j=0;j<upper.length;j+=step){
          // The four corners take turns, including the wrap from last to first.
          if(run)run(lower[j],upper[j],trim,.75,.68,0,1,j/upper.length);
          else luminous(lower[j],upper[j],trim,.75,.5);
        }
      }
      if(r()<.26)fins(ring(2,1.01),edge,faceted?1:3,trim,.26,.44);
      if(front&&r()<.46){
        const stride=choose([3.2,4,8.5]);
        for(let y=3;y<h;y+=stride)band(ring(y,1.009),trim,.21,.45);
      }
      const crown=r(1.6,5);
      box(x,h,z,w*.54,crown,depth*.53,steel);
      if(front&&h>40){
        for(let j=-2;j<=2;j++){
          const p=[x+w*j*.086,h+crown*.43,z-depth*.27];
          beam(p,[p[0]+w*.06,p[1],p[2]],gold,.65,.51);
        }
      }
      for(let k=0;k<3;k++)box(x+r(-.2,.2)*w,h+crown,z,r(1,4),r(.7,2.2),r(1.5,3),ink);
      if(h>74&&r()<.66)beacon(x+.16*w,h+crown,z,r(2,8));
    }
  }

  // A cluster of linked glass shafts, with a lit observatory and a needle.
  function spire(x,z,h){
    // Keep the footprint order stable for the window generator. Each shaft
    // has its own signed travel time, idle time and starting phase.
    const shafts=[
      [-14,  8,24,.77, -4.70,5.50,.11],
      [ 13, 10,21,.85,  3.72,3.13,.59],
      [  0,  0,23,  1,  5.83,5.79,.46],
      [-14, -9,15,.62,  3.35,3.10,.09],
      [ 12,-11,14,.72,  4.81,3.82,.86],
      [ -1,-15,15,.86, -4.24,3.57,.78]
    ];
    for(const [dx,dz,w,k,travel,rest,phase] of shafts){
      const top=k*h;
      const {ring,wall,band,fins,roof}=tower(x+dx,z+dz,w,w*.94,-.29,bevel,azure,1.14,1.34,3.12);
      wall(ring(0),ring(top));roof(ring(top));
      const crown=k===1?snow:ice;
      const foot=ring(7,1.04),rim=ring(top,1.04);
      const sweep=lightRun(sliver,travel,rest,phase);
      // Opposite edges are half a cycle apart. Keep the narrow bevels dim
      // and steady so neighbouring strips don't merge into a bright wall.
      for(const i of [0,1])sweep(foot[i],rim[i],ice,1.1,1.04,0,1,i*.5);
      for(const i of [2,7])luminous(foot[i],rim[i],cool,.8,.42);
      fins(ring(3,1.025),ring(top,1.025),1,cool,.35,.63);
      fins(ring(top-12,1.035),ring(top,1.035),3,crown,.68,.6);
      band(ring(top,1.04),snow,1,.84);
      for(let y=16;y<top-8;y+=25.5)band(ring(y,1.034),cool,.67,.54);
      box(x+dx,top,z+dz,w*.46,2,w*.45,steel);
    }
    for(let i=0;i<4;i++){
      const y=h+2+i*3.4;
      box(x,y,z,10-2*i,3.4,9-2*i,azure);
      luminous([x-5+i,y,z-4.6+i],[x+5-i,y,z-4.6+i],ice,.83,1);
    }
    beacon(x,h+15,z,19);
    luminous([x,h+13,z-.4],[x,h+30,z-.4],snow,.83,1.14);
  }

  // A twisting triangular tower with gently rounded corners.
  function helix(x,z,h){
    const outline=round.map(([a,b],i)=>{
      const f=1+.126*Math.sin(3*tau*i/round.length);
      return [a*f,b*f];
    });
    const {ring,wall,band,fins,roof}=tower(x,z,62,48,-.8,outline,opal,1.06,1.85,h/48);
    const shell=(f,k=1)=>ring(f*h,k*(1-.43*f),f*1.85,7*f,0,16*f**5);
    const fall=lightRun(wash,-6.35,3.85,.64);
    for(let i=0;i<24;i++){
      const a=i/24,b=(i+1)/24;
      wall(shell(a),shell(b),i===23?.13:1);
      const c=i>20?rose:violet;
      fins(shell(a,1.012),shell(b,1.012),1,c,i>21?.89:.3,.53);
      band(shell(b,1.018),c,i%5===3?.81:.28,.51);
      const bottom=shell(a,1.025),top=shell(b,1.025);
      for(const j of [0,4,8,12,16,20])fall(bottom[j],top[j],rose,1.18,1.07,a,b,j/24);
    }
    roof(shell(1));band(shell(1,1.03),[1,.54,.75],1.35,1.17);
    const p=shell(1)[0];beacon(...p,3);
  }

  // Rounded terraced hotel with warm recessed balcony strips and a rooftop lantern.
  function hotel(x,z,w,h,tint){
    const {ring,wall,band,roof}=tower(x,z,w,w*.66,.25,round,bronze,1.09,1.8,3.2);
    const k=f=>1-.21*f+.078*Math.sin(f*6);
    for(let i=0;i<4;i++){
      const a=i/4,b=(i+1)/4;
      wall(ring(h*a,k(a)),ring(h*b,k(b)));
      const rows=Math.round(h/13);
      for(let j=1;j<=rows;j++){
        const f=a+.25*j/rows;
        band(ring(f*h,k(f)+.023),tint,j===rows?.93:.26,j===rows?.74:.52);
      }
    }
    // Curved marquee at the hotel sky bar. UVs continue across glass facets.
    const low=ring(h-14,k(1)+.063),high=ring(h-5,k(1)+.063);
    const orbit=lightRun(wash,x<0?10.4:tint===cool?-13.7:8.9,0,.18);
    for(let i=0;i<low.length;i++){
      const j=(i+1)%low.length;
      quad(low[i],low[j],high[j],high[i],tint,x<0?-29:-30,16,64,i/8,0);
      orbit(high[i],high[j],tint,1,.85,i/high.length,(i+1)/high.length);
    }
    roof(ring(h,k(1)));
    wall(ring(h,.56),ring(h+5,.56),1.6);
    band(ring(h+5,.61),gold,1.2,.78);
  }
  function prism(x,z,w,h,tint){
    const {ring,wall,band,fins,roof}=tower(x,z,w,.77*w,.31,rectangle,slate,1,1.74,3.56);
    const cap=ring(h,.73,0,0,0,-24);
    wall(ring(0),ring(h-18,.77));wall(ring(h-18,.77),cap,.24,azure);roof(cap);
    fins(ring(1,1.017),ring(h,.744,0,0,0,-24),8,cool,.35,.49);
    band(ring(h,.75,0,0,0,-24),snow,.98,1.06);
    const trace=x<0?lightRun(trail,-5.2,3.4,.77):lightRun(pair,3.7,3.1,.16);
    for(let f=0;f<4;f++){
      const e=(f+1)%4;
      let p=ring(2,1.02)[f];
      for(let i=1;i<=5;i++){
        const q=ring(2+(h-20)*i/5,1.02-.23*i/5)[i%2===0?f:e];
        trace(p,q,tint,1.12,.9,(i-1)/5,i/5,f/4);p=q;
      }
    }
  }

  // Silhouettes recede into the valley at the centre of the frame.
  for(let row=0;row<4;row++){
    for(let x=-1150;x<1150;){
      const w=r(13,46),z=r(610,700)+row*135;
      const spread=Math.min(1,Math.abs(x)/370);
      block(x,z,w,r(52,102)+spread*r(29,96));
      x+=w+r(2,12);
    }
  }
  for(let x=-800;x<800;){
    const w=r(16,39);
    block(x,r(527,570),w,r(32,78)+Math.min(1,Math.abs(x)/225)*r(6,66));
    x+=w+r(4,14);
  }
  spire(-246,474,174);
  helix(257,478,163);
  prism(-366,470,44,138,cool);
  prism(163,479,40,119,ice);
  hotel(-160,469,55,113,warm);
  hotel(377,478,49,119,cool);
  hotel(87,478,40,73,warm);
  for(const building of [
    [-463,473,39,92],[-408,489,26,88],[-321,471,32,73,gold],
    [-299,464,17,92,ice],[-212,479,32,85,violet],[-116,473,25,61],
    [-81,471,25,80,peach],[-52,464,24,38],[-14,488,21,43,ice],
    [28,473,35,53],[59,478,17,42],[124,480,21,80,rose],[200,477,23,84],
    [229,467,25,106,gold],[319,471,28,98],[346,469,18,76],[430,479,41,162]
  ])block(...building);
  for(let x=-640;x<640;){
    const w=r(9,26);
    block(x,r(426,433),w,r(9,31)+Math.min(1,Math.abs(x)/180)*r(0,30),choose([warm,ice,snow,peach]));
    x+=w+4;
  }
  // A second, more distant row bridges gaps between the nearby towers.
  for(const [x,z,w,h] of [
    [-492,769,48,180],[-401,697,31,186],[-302,655,20,154],
    [-257,755,41,128],[-185,667,26,146],[-150,747,25,113],[-103,667,18,91],
    [-47,778,41,111],[47,713,25,88],[85,699,35,124],[195,767,32,154],
    [307,704,31,170],[485,722,39,191]
  ]){
    block(x,z,w,h,snow);
    beacon(x,h,z,9);
  }
  // Illuminated sky lobbies, antennas and parapets break up the distant roofline.
  for(const [x,z,w,h] of [[-337,590,22,134],[-117,580,17,105],[-17,622,25,94],[85,620,21,98],[288,577,19,131]]){
    const {ring,wall,band,fins,roof}=tower(x,z,w,w*.8,.47,bevel,slate,.92,1.38,2.9);
    wall(ring(1),ring(h));roof(ring(h));
    wall(ring(h,.82),ring(h+5,.82),1.65);
    fins(ring(h-6,1.02),ring(h,1.02),2,gold,.43,.45);
    band(ring(h+5,.84),warm,.93,.7);
    for(const side of [-1,1])beacon(x+side*w*.25,h+5,z,side===1?7:3);
  }
  box(0,-1,415,1360,4,10,ink);
  for(let x=-615;x<615;x+=r(2,5.7)){
    lamp([x,r(2.6,5.4),409],choose([peach,gold,snow,ice]),r(1.6,3.1),r(.64,1.5));
  }
  // Lamp posts and the dark canopy of a riverside walk.
  for(let x=-490;x<491;x+=5){
    const y=r(3.8,6.9),w=r(1.9,4.1);
    box(x,1,406,.28,y,.32,ink);
    for(let i=0;i<7;i++){
      const a=i*Math.PI/7,b=(i+1)*Math.PI/7;
      quad([x-w,y-1,406],[x+w,y-1,406],
        [x+w*Math.cos(a),y+Math.sin(a)*r(1.3,2.9),405.8],
        [x+w*Math.cos(b),y+Math.sin(b)*r(1.3,2.9),405.8],ink);
    }
    if(x%10===0)lamp([x,5,405],gold,2.6,1.85);
  }
  waterfrontAds({quad,box,beam,lamp,chase,rand:dice(347)});
  // The suspension bridge approaches the camera at an angle.
  const road=(x,y,z=0)=>[x,y,239-x*.52+z], deck=11.5;
  const girder=[.058,.043,.075],coral=[1,.33,.31],pink=[1,.17,.48];
  const arc=x=>x< -68 ? 15+36*((x+172)/104)**2 :
    x>50 ? 15+36*((x-154)/104)**2 : 16+35*((x+9)/59)**2;
  quad(road(-340,deck,-5),road(220,deck,-5),road(220,deck,5),road(-340,deck,5),steel);
  quad(road(-340,deck-2,-5),road(220,deck-2,-5),road(220,deck,-5),road(-340,deck,-5),girder);
  for(let i=-330;i<220;i+=3){
    beam(road(i,9.6,-5.1),road(i+1.5,11.3,-5.1),peach,.36,.68);
    beam(road(i+1.5,11.3,-5.1),road(i+3,9.6,-5.1),peach,.36,.68);
  }
  for(const x of [-68,50]){
    const z=road(x,0)[2];
    box(x,-1,z,9,3.6,20,steel);
    box(x,2.5,z,6,2.4,16,girder);
    for(const dz of [-6,6]){
      box(x,3,z+dz,4.3,6.3,4,[.125,.051,.084]);
      box(x,3,z+dz,3.7,50,3.5,[.23,.076,.105]);
      box(x,52.6,z+dz,3.9,1,3.7,steel);
      for(const dx of [-1.74,1.74])
        luminous([x+dx,4,z+dz-1.8],[x+dx,53,z+dz-1.8],coral,.87,.88);
      for(let rib=-1;rib<=1;rib++){
        const l=x+rib*.83;
        box(l,10,z+dz-1.8,.23,42,.24,[.135,.055,.061]);
        beam([l,12,z+dz-1.96],[l,52,z+dz-1.96],peach,.44,.21);
      }
      box(x,52.8,z+dz,2.9,1.2,3,steel);
      lamp([x,54.4,z+dz],rose,3.1,1.33);
      lamp([x,4,z+dz-2],ice,5,1.7);
      for(let i=0;i<9;i++)beam([x-1.7,6+i*5.2,z+dz-1.82],[x+1.7,6+i*5.2,z+dz-1.82],coral,.5,.5);
    }
    for(let y of [7,27,39,48.5]){
      box(x,y,z,3,2,12,girder);
      luminous([x-1.6,y,z-6],[x-1.6,y,z+6],pink,.7,.8);
    }
  }
  for(const z of [-4.7,4.7]){
    for(let x=-172;x<154;x+=1){
      const p=road(x,arc(x),z),q=road(x+1,arc(x+1),z);
      chase(p,q,z<0?pink:coral,z<0?1.14:.85,.94);
      if(x%3===0){
        beam(p,road(x,deck,z),z<0?coral:pink,.45,z<0?.66:.42);
        lamp(p,gold,1.46,.86);
      }
    }
  }
  for(let x=-320;x<200;x+=17){
    if(Math.min(Math.abs(x+68),Math.abs(x-50))>6&&(x< -68||x>50)){
      box(x,-1,road(x,0)[2],1.85,11,8,steel);
      const z=road(x,0)[2];
      box(x,0,z,3.5,1.4,9,steel);
      box(x,8,z,3.5,1.5,8.9,girder);
      luminous(road(x-1.6,8.4,-4.55),road(x+1.6,8.4,-4.55),violet,.98,.96);
      lamp(road(x,7.83,-4.7),violet,5,.74);
    }
  }
  for(let x=-315;x<200;x+=7){
    beam(road(x,deck,-5.1),road(x,14.6,-5.1),steel,.8,.94);
    lamp(road(x,14.6,-5.2),gold,2.33,1.51);
  }
  for(const [y,c] of [[9.5,violet],[11.3,rose],[11.7,gold]])
    chase(road(-334,y,-5.3),road(211,y,-5.3),c,.81,.85);
  const cars=Array.from({length:107},(_,i)=>[r(0,464),r(4.5,10.1)*(i%2?1:-1)]);
  function traffic(time,add){
    for(const [start,speed] of cars){
      const x=((start+speed*time)%464+464)%464-282;
      const p=road(x,12,speed>0?-2:2);
      const tint=speed>0?snow:[1,.08,.025];
      add(p,road(x+speed*.16,12,speed>0?-2:2),tint,.78,.93,0);
      add(p,p,tint,4.2,.72,1);
    }
  }
  return {mesh:new Float32Array(mesh),wires:new Float32Array(wires),leds:new Float32Array(leds),traffic};
}
