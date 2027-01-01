'use strict';

function makeShow(view,sound){
  const random=Math.random,tau=Math.PI*2;
  const range=(lo,hi)=>lo+(hi-lo)*random();
  const colors=[[1,.55,.17],[1,.095,.31],[.13,.64,1],[.66,.34,1],[.14,1,.66],[1,.78,.45]];
  const white=[1,.94,.82],amber=[1,.49,.095];
  const shells=[],{eye,lens}=view;
  const lights=new Float32Array(20);
  let now=0,cursor=0;
  const vertices=new Float32Array(12*60000);
  function add(a,b,color,width,brightness,mode=0){
    if(brightness<.006||cursor+12>vertices.length)return;
    vertices[cursor++]=a[0];vertices[cursor++]=a[1];vertices[cursor++]=a[2];
    vertices[cursor++]=b[0];vertices[cursor++]=b[1];vertices[cursor++]=b[2];
    vertices[cursor++]=color[0];vertices[cursor++]=color[1];vertices[cursor++]=color[2];
    vertices[cursor++]=width;vertices[cursor++]=brightness;vertices[cursor++]=mode;
  }
  function star(p,c,w,b){
    add(p,p,c,w*4,b*.22,2);
    add(p,p,c,w,b,1);
    add(p,p,white,w*.44,b*.78,1);
  }
  function fire(u,v,mode,size=1,index,age=-.86){
    if(mode==='random') mode=['peony','willow','ring','heart','peony'][Math.floor(random()*5)];
    const z=range(148,207),dist=z-eye[1];
    const x=eye[0]+(u-.5)*lens[1]*dist/lens[0];
    const y=lens[3]+(1-v-lens[2])*dist/lens[0];
    const willow=mode==='willow',shaped=mode==='heart'||mode==='ring';
    const color=mode==='heart'?colors[1]:willow?colors[0]:colors[index??Math.floor(range(0,6))];
    const alt=willow?colors[5]:[white,colors[5],colors[3],white,colors[2],colors[0]][index??0];
    const radius=dist/lens[0]*.194*size*Math.min(1,.79*lens[1]+.21);
    const sparks=[],count=willow?164:shaped?134:238;
    const tilt=range(-.29,.29);
    for(let i=0;i<count;i++){
      const f=i/count;
      // Ease away from the cusps so heart-shaped shells don't concentrate light there.
      const t=(mode==='heart'?f+.045*Math.sin(f*tau*2):f)*tau;
      let dx,dy,dz;
      if(mode==='heart'){
        dx=Math.pow(Math.sin(t),3);
        dy=(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+3)/16;
        dz=dx*tilt+range(-.04,.04);
      }else if(mode==='ring'){
        dx=Math.cos(t);dy=Math.sin(t);dz=dy*tilt;
      }else{
        dz=1-2*(i+.5)/count;
        const angle=i*2.399963+range(-.071,.071);
        dx=Math.sqrt(1-dz*dz)*Math.cos(angle);
        dy=Math.sqrt(1-dz*dz)*Math.sin(angle);
      }
      const inner=!shaped&&i%5===2;
      const speed=radius*(shaped?range(.983,1.017):inner?range(.31,.56):range(.80,1.16));
      sparks.push({vx:dx*speed,vy:dy*speed,vz:dz*speed,
        life:willow?range(1.78,2.85):shaped?range(1.18,1.59):range(1.34,2.17),
        drag:shaped?2.15:willow?range(1.3,1.75):range(1.62,2.27),
        tone:inner||random()<.125?alt:color,seed:range(0,120),weight:range(.49,1.57),
        trail:willow?range(.65,1.02):shaped?.13:range(.21,.66)});
    }
    const s={x,y,z,ox:x+range(-6,6),oz:z+range(-3,6),time:now-age,heard:age>=0,
      color,willow,shaped,sparks,size,gravity:(willow?7.1:4.65)*dist/180};
    if(shells.length>=12)shells.shift();
    shells.push(s);
    if(age<0)sound('rise',u,size);
  }
  function rocket(s,t){
    const k=Math.min(1,Math.max(0,1+t/.86));
    return [s.ox+(s.x-s.ox)*k+Math.sin(k*5.8)*.24,
      2+(s.y-2)*(1.51*k-.51*k*k),s.oz+(s.z-s.oz)*k];
  }
  function position(s,a,t){
    const k=1-Math.exp(-a.drag*t);
    return [s.x+a.vx*k+.68*t*t,s.y+a.vy*k-s.gravity*t*t*.65,s.z+a.vz*k];
  }
  function paint(s,t){
    const scale=lens[0]*900/(s.z-eye[1]),tail=Math.exp(-Math.max(0,t)*3.7);
    if(t<.62){
      let p=rocket(s,t);
      if(t<0)star(p,amber,4.4,2.4);
      for(let j=1;j<53;j++){
        const a=Math.min(t,0)-j*.009;
        if(a<-.86)break;
        let q=rocket(s,a);
        add(p,q,amber,1.25,tail*(1-j/53)**2*1.34);
        if(j%2===0){
          const f=j/53;
          q[0]+=Math.sin(j*44.7)*f*.75;
          star(q,colors[5],1.12,(1-f)*tail);
        }
        p=q;
      }
    }
    if(t<0)return;
    if(!s.heard){
      s.heard=true;sound('boom',Math.max(0,Math.min(1,.5+(s.x-eye[0])*lens[0]/(s.z-eye[1])/lens[1])),s.size);
    }
    const center=[s.x,s.y,s.z],flash=Math.exp(-t*12);
    add(center,center,s.color,225*s.size,flash*.58+.064*tail,2);
    star(center,white,5+24*flash,flash*2.85);
    for(let j=0;j<12;j++){
      const a=s.sparks[j*9],p=position(s,a,t*.46);
      p[0]+=t*1.55;p[1]+=t*t*1.53;
      const c=s.color.map(x=>.35+.65*x);
      add(p,p,c,(3+6*t)*scale,.16*Math.exp(-t*1.05)+flash*.11,3);
    }
    for(const a of s.sparks){
      const age=t/a.life;
      if(age>=1)continue;
      const flick=.5+.5*Math.cos(a.seed+t*29);
      const b=Math.min(1,(1-age)*2.15)*(.85+.15*flick)*a.weight;
      const width=(s.willow?1.21:1.02)*(.62+.38*a.weight)*Math.min(1.18,scale/5.3);
      let p=position(s,a,t);
      if(p[1]<1)continue;
      const glow=s.willow?.62+.55*flick:1;
      star(p,a.tone,width*(s.shaped?2.27:1.79),b*1.19*glow);
      const n=s.willow?13:s.shaped?3:6;
      for(let j=1;j<=n;j++){
        const dt=a.trail*j/n;
        const q=position(s,a,Math.max(0,t-dt));
        const fade=(1-(j-.7)/n)**1.58;
        const scatter=Math.sin(a.seed*36.7+j*45.2+t*7);
        add(p,q,a.tone,width*(1.14-.36*j/n),b*fade*(s.shaped?.34:.96));
        if(scatter>-.05&&!s.shaped){
          const spark=[q[0]+dt*scatter*1.32,q[1]-dt*dt*3.6,q[2]];
          add(spark,spark,white,width*1.35,(.77+scatter)*Math.sqrt(fade)*b,1);
        }
        p=q;
        if(t<=dt)break;
      }
    }
  }
  function update(time,traffic){
    now=time;cursor=0;
    lights.fill(0);
    let count=0;
    traffic(time,add);
    for(let i=shells.length-1;i>=0;i--){
      const age=now-shells[i].time;
      if(age>3.1)shells.splice(i,1);
      else{
        const s=shells[i];
        paint(s,age);
        if(age>=0&&count<5){
          const strength=s.size*(.75+Math.exp(-age*6))*Math.min(1,Math.max(0,1.67-age));
          lights[count*4]=.5+(s.x-eye[0])*lens[0]/(s.z-eye[1])/lens[1];
          for(let j=0;j<3;j++)lights[count*4+j+1]=s.color[j]*strength;
          count++;
        }
      }
    }
    return vertices.subarray(0,cursor);
  }
  function intro(){
    if(lens[1]<.85){
      fire(.45,.285,'peony',1.12,0,.87);fire(.73,.42,'peony',.61,1,.44);
    }else{
      fire(.385,.259,'willow',1.23,0,.93);
      fire(.649,.314,'peony',.91,1,.53);
      fire(.542,.185,'peony',.48,2,.86);
    }
  }
  return {fire,update,intro,lights};
}
