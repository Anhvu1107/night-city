'use strict';

// World units are metres. +Z points into the harbour and Y is height above water.
function waterfront(canvas) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
  if (!gl) throw Error('Cần trình duyệt có WebGL 2 để xem cảnh 3D.');
  const header=`#version 300 es
    precision highp float;
    uniform vec4 lens; // focal length / height, aspect, horizon, eye height
    uniform vec3 eye;  // x, z, time
    uniform vec2 resolution;
    uniform sampler2D grain;
    uniform sampler2D frame;
    uniform sampler2D facade;
    float noise2(vec2 p){return texture(grain,p/256.).r;}
    vec4 project(vec3 p){
      float d=max(.1,p.z-eye.y);
      vec2 a=vec2((p.x-eye.x)/lens.y,p.y-lens.w)*lens.x;
      return vec4(2.*a+vec2(0.,2.*lens.z-1.)*d,d-2.,d);
    }
  `;
  const quad=`
    out vec2 uv;
    void main(){
      uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`;
  function program(vert,frag){
    const p=gl.createProgram();
    for(const [kind,code] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,'out vec4 pixel;\n'+frag]]){
      const shader=gl.createShader(kind);
      gl.shaderSource(shader,header+code);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(p,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    gl.useProgram(p);
    const loc=name=>gl.getUniformLocation(p,name);
    ['grain','facade','frame','adverts'].forEach((name,i)=>gl.uniform1i(loc(name),i));
    const l=loc('lens'),e=loc('eye'),r=loc('resolution');
    const sources=loc('sparks[0]');
    return (lights)=>{
      gl.useProgram(p);gl.uniform4fv(l,lens);gl.uniform3fv(e,eye);gl.uniform2f(r,w,h);
      if(sources&&lights)gl.uniform4fv(sources,lights);
    };
  }

  const sky=program(quad,`
    in vec2 uv;
    float field(vec2 p){
      mat2 m=mat2(1.84,1.02,-1.02,1.84);
      float v=0.,a=.51;
      for(int i=0;i<6;i++){v+=a*noise2(p);p=m*p;a*=.5;}
      return v;
    }
    void main(){
      vec2 s=vec2((uv.x-.5)*lens.y,uv.y-lens.z);
      float alt=max(s.y,0.);
      vec3 col=mix(vec3(.075,.135,.237),vec3(.006,.025,.064),smoothstep(.01,.69,alt));
      float haze=exp(-alt*8.);
      col+=mix(vec3(.37,.198,.216),vec3(.078,.22,.35),smoothstep(-.45,.68,s.x))*haze;
      col+=vec3(.42,.10,.135)*exp(-length(vec2(s.x+.19,alt*2.55))*2.75);
      vec2 g=s*vec2(245.,245.);
      vec2 id=floor(g);
      float seed=noise2(id+.5);
      vec2 offset=texture(grain,(id+.5)/256.).gb;
      float star=1.-smoothstep(.005,.19,length(fract(g)-.14-.72*offset));
      col+=vec3(.66,.8,1.)*star*smoothstep(.973,1.,seed)*smoothstep(.09,.3,alt)*(.8+.2*sin(seed*3000.+eye.z));
      vec2 moon=s-vec2(.336*lens.y,.462);
      float radius=.016*min(1.,lens.y+.22),d=length(moon)/radius;
      col+=vec3(.30,.47,.86)*(.32*exp(-d*.39)+.34*exp(-d*1.12));
      float peaks=field(moon*290.+8.);
      col=mix(col,vec3(.93,.97,1.)*(.348+.64*peaks),1.-smoothstep(.96,1.02,d));
      vec2 p=vec2(s.x,alt)*vec2(3.6,14.1)+vec2(24.1-eye.z*.007,12.8);
      float clouds=field(p+field(p*.63)*1.25);
      float bank=smoothstep(.43,.79,clouds);
      col=mix(col,col*.39+vec3(.038,.026,.07),bank*.95);
      col+=vec3(.285,.24,.365)*bank*exp(-alt*3.)+vec3(.17,.22,.34)*bank*exp(-d*.18)*smoothstep(.9,1.3,d);
      float wisps=field(vec2(p.x*2.1,p.y*2.55)+vec2(4.,1.3)+clouds*2.7);
      float cloudLight=smoothstep(.48,.72,wisps)*bank;
      col+=cloudLight*vec3(.22,.185,.165)*exp(-alt*2.7);
      col+=vec3(.19,.086,.039)*exp(-alt*10.)*smoothstep(.1,.8,clouds);
      pixel=vec4(col,0.);
    }`);
  const masonry=program(`
    layout(location=0)in vec3 pos;
    layout(location=1)in vec3 color;
    layout(location=2)in vec3 windows;
    out vec3 tint,tex,world;
    void main(){world=pos;tint=color;tex=windows;gl_Position=project(pos);}`,`
    in vec3 tint,tex,world;
    uniform highp sampler2DArray adverts;
    uniform vec4 sparks[5];
    vec3 glazing(vec3 normal,vec3 view){
      // Reflect the sky, the opposite bank and the current shells into each
      // panel. Derivatives give the surface normal even on the twisted tower.
      vec4 pane=texture(facade,tex.xy,-.68);
      vec2 cell=floor(tex.xy*vec2(128.,64.));
      vec3 variation=textureLod(grain,(cell+.5)/256.,0.).rgb;
      vec3 ray=reflect(-view,normal);
      float fresnel=pow(1.-abs(dot(normal,view)),3.);
      float az=atan(ray.x,ray.z)*.159155+.5;
      float column=az*94.+.13*variation.g;
      vec3 stripe=textureLod(grain,vec2(floor(column),14.)/256.,0.).rgb;
      float h=ray.y+world.y*.0011;
      float mask=smoothstep(.01,.04,stripe.y*.34-h);
      vec3 ref=mix(vec3(.17,.26,.43),vec3(.018,.063,.132),smoothstep(-.1,.58,h));
      ref+=vec3(.11,.042,.027)*exp(-abs(h)*4.);
      ref*=.22+.73*stripe.z;
      ref=mix(ref,vec3(.021,.031,.047)+vec3(.16,.10,.071)*variation.r*stripe.x,mask);
      float ribbon=pow(max(0.,1.-abs(fract(column)-.48)*2.),6.);
      ref+=ribbon*vec3(.18,.29,.44)*stripe.x*stripe.x;
      float litSide=.48+.52*abs(dot(normal,normalize(vec3(.65,.12,-1.))));
      vec3 body=tint*(.12+.59*litSide);
      float glazingMask=.24+.76*pane.a;
      body+=ref*glazingMask*(.39+.55*fresnel);
      vec3 room=pow(pane.rgb,vec3(1.23));
      vec3 tone=mix(vec3(.75,.886,1.),vec3(1.,.76,.55),smoothstep(.035,.117,tint.r));
      body+=room*tone*(tex.z*1.56)*litSide;
      // Thin coloured highlights in the glass between the occupied rooms.
      float slat=1.-smoothstep(.12,.32,abs(fract(tex.y*64.)-.33));
      float glint=smoothstep(.86,1.,variation.g)*slat;
      body+=glint*mix(vec3(.42,.69,1.),vec3(1.,.49,.17),variation.b)*.54;
      float lx=gl_FragCoord.x/resolution.x;
      for(int i=0;i<5;i++){
        float alignment=(lx-sparks[i].x)*lens.y+.165*normal.x;
        float flare=exp(-abs(alignment)*13.)*glazingMask;
        body+=sparks[i].yzw*flare*(.055+.15*ribbon)*smoothstep(0.,88.,world.y);
      }
      return body;
    }
    void main(){
      vec3 n=normalize(cross(dFdx(world),dFdy(world)));
      vec3 view=normalize(vec3(eye.x,lens.w,eye.y)-world);
      vec3 c=tint;
      if(tex.z<0.){
        float id=round(-tex.z-1.);
        vec2 coord=vec2(tex.x,1.-tex.y);
        float t=eye.z,phase=id*1.78;
        bool ticker=id>27.5&&id<31.5;
        if(ticker){
          // The two eastern hotels share artwork but have different marquees.
          float speed=id<28.5?.158:(world.x>250.?.196:.123);
          coord.x+=t*speed+phase;
        }
        vec3 poster=texture(adverts,vec3(coord,id),-.62).rgb;
        // Large LED walls use a slow, staggered wipe to switch artwork.
        if(id<7.5||id>31.5){
          float clock=mod(t+id*1.13,18.);
          float cut=smoothstep(8.,9.,clock-tex.x)-smoothstep(15.,16.,clock-tex.x);
          float other=id<7.5?32.+mod(id+1.,4.):mod(id+4.,8.);
          poster=mix(poster,texture(adverts,vec3(coord,other),-.62).rgb,cut);
        }
        float sweep=fract(t*(.064+.035*fract(id*.317))+phase-tex.x*.38-tex.y*.09);
        float band=ticker?0.:smoothstep(.76,.91,sweep)*(1.-smoothstep(.91,1.,sweep));
        float wave=.97;
        float stripe=.964+.036*cos(world.y*3.25);
        // A short sequence, then steady light until the next pass.
        if(id>7.5&&id<15.5){
          bool neon=id<11.5;
          float row=neon?floor(tex.y*4.):floor(coord.y*3.);
          float age=mod(t+phase,neon?5.6:7.9)-row*(neon?.31:.48);
          wave=.82+.51*smoothstep(0.,.28,age)*(1.-smoothstep(.28,1.16,age));
        }
        vec3 ad=poster*stripe*wave*(.9+band*.26)+tint*(.044+.12*band);
        if(ticker)ad*=.73;
        else if(id>15.5&&id<27.5)ad*=world.y<14.?.47:.83;
        else ad*=.91;
        pixel=vec4(ad,1.);
        return;
      }
      if(tex.z>0.){
        c=glazing(n,view);
      }else if(world.z<406.){
        float pool=.41+.28*cos((world.y-5.)*.52)+.75*exp(-.09*abs(world.y-12.));
        c*=.74+pool*abs(n.z);
        c+=vec3(.09,.021,.045)*exp(-.17*abs(world.y-11.));
      }
      float fog=1.-exp(-max(0.,world.z-425.)*.00305);
      vec3 mist=mix(vec3(.185,.152,.248),vec3(.096,.169,.275),smoothstep(-260.,250.,world.x));
      mist+=vec3(.31,.144,.095)*exp(-world.y*.022);
      c=mix(c,mist,fog);
      c+=vec3(.042,.03,.052)*exp(-world.y*.046)*smoothstep(320.,465.,world.z);
      c*=1.-.23*smoothstep(365.,425.,world.z)*(1.-smoothstep(0.,14.,world.y));
      pixel=vec4(c,step(0.,world.y));
    }`);
  // Screen-space ribbons for sub-metre cables and sparks. Endpoints remain in 3D.
  const filaments=program(`
    layout(location=0)in vec3 a;
    layout(location=1)in vec3 b;
    layout(location=2)in vec3 light;
    layout(location=3)in vec3 shape;
    layout(location=4)in vec3 route; // arrivals at A, B and cycles/second
    out vec3 color;
    out vec2 st;
    flat out float mode;
    out float run;
    void main(){
      vec4 p=project(a),q=project(b);
      vec2 axis=(q.xy/q.w-p.xy/p.w)*resolution;
      vec2 dir=length(axis)<.001?vec2(1.,0.):normalize(axis);
      float f=float(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4);
      float side=gl_VertexID==0||gl_VertexID==1||gl_VertexID==3?-1.:1.;
      st=vec2(f*2.-1.,side); mode=shape.z;
      vec4 v=mix(p,q,f);
      float radius=shape.x*resolution.y/900.;
      vec2 delta=vec2(-dir.y,dir.x)*side;
      // Interpolate before wrapping so a pulse never breaks at a joint.
      run=mode>4.5?eye.z*route.z-mix(route.x,route.y,f):mix(a.x,b.x,f)*.01684;
      if(mode>0.5&&mode<3.5)delta+=dir*st.x;
      v.xy+=delta*max(.76,radius)*2.*v.w/resolution;
      gl_Position=v; color=light*shape.y*min(1.,radius/.74);
    }`,`
    in vec3 color;
    in vec2 st;
    flat in float mode;
    in float run;
    float tracer(float time){
      float age=fract(time+.05)-.05;
      return smoothstep(-.05,0.,age)*(1.-smoothstep(0.,.205,age));
    }
    void main(){
      float r=st.y*st.y;
      if(mode>4.5){
        float pulse=tracer(run);
        if(mode==6.)pulse=1.-smoothstep(0.,.19,abs(fract(run+.5)-.5));
        if(mode==7.)pulse+=.58*tracer(run-.18);
        float level=.57+1.65*pulse;
        if(mode==8.){
          // A compact head and a soft tail read separately on closely spaced fins.
          float age=fract(run+.025)-.025;
          pulse=smoothstep(-.025,0.,age)*(1.-smoothstep(0.,.108,age));
          level=.34+2.24*pulse;
        }
        // Keep the original neon colour between passes. Only hot cores whiten.
        float peak=max(color.r,max(color.g,color.b));
        vec3 lit=mix(color,vec3(peak),.37*pulse);
        pixel=vec4(lit*level*max(0.,1.-r),0.);
        return;
      }
      if(mode==4.){
        // The suspension cables and deck share one continuous travelling wave.
        float travel=run-eye.z*.38;
        float tail=tracer(-travel);
        vec3 hue=.52+.48*cos(6.283185*(travel*.37+vec3(.0,.33,.66)));
        vec3 led=mix(color,hue*max(color.r,max(color.g,color.b)),.49);
        pixel=vec4(led*(.55+2.05*tail)*max(0.,1.-r),0.);
        return;
      }
      if(mode>.5)r+=st.x*st.x;
      float m=max(0.,1.-r);
      if(mode>2.5){
        vec2 t=gl_FragCoord.xy/resolution.y*27.-vec2(eye.z*.18,eye.z*.07);
        m*=m*(.55*noise2(t)+.28*noise2(t*2.36)+.17*noise2(t*6.2));
      }else if(mode>1.5){m=m*m*m;}
      else if(mode>.5){m=m*(.24+.76*exp(-6.*r));}
      pixel=vec4(color*m,0.);
    }`);

  const compose=program(quad,`
    in vec2 uv;
    uniform vec4 sparks[5]; // Horizontal position and reflected radiance of active shells
    vec3 lit(vec2 p,float level){
      vec3 a=textureLod(frame,p,level).rgb;
      return a*a;
    }
    vec3 glow(vec2 p){
      vec3 a=lit(p,2.),b=lit(p,3.6),c=lit(p,5.5);
      return .64*max(a-.034,0.)+.55*max(b-.026,0.)+.39*max(c-.021,0.);
    }
    vec3 river(float dist,float line){
      float f=dist/line;
      float t=eye.z;
      // Project the camera ray onto the river. Several wave trains move independently.
      vec2 p=vec2((uv.x-.5)*lens.y,.84)/(dist+.092);
      p*=vec2(5.8,27.);
      p.x+=eye.x*.23;
      vec2 n=texture(grain,(p+vec2(t*.32,-t*.72))/256.).rg-.5;
      n+=.61*(texture(grain,(p*2.75+vec2(t*.6,t*1.24))/256.).gb-.5);
      n+=.29*(texture(grain,(p*6.5-vec2(t*1.21,t*2.12))/256.).rb-.5);
      n.y+=.14*sin(p.x*1.83+p.y*.74+t*1.5+n.x*3.);
      vec2 q=vec2(uv.x,line+dist*1.22);
      q.x+=n.x*(.006+.029*f)/lens.y;
      q.y+=n.y*(.019+.44*pow(f,.85));
      q.y=max(line+.002,q.y);
      float blur=.82+1.08*f;
      vec3 mirror=textureLod(frame,q,blur).rgb;
      vec3 broad=textureLod(frame,q,3.8).rgb;
      vec3 light=mirror*.73+mirror*mirror*.56+broad*.29+glow(q);
      float crest=smoothstep(-.38,.86,n.y+.3*n.x);
      vec3 water=vec3(.004,.019,.046)+vec3(.028,.052,.087)*crest;
      // Rough water spreads the reflected light vertically beneath each shell.
      float sparkle=pow(max(0.,(crest-.48)*1.96),2.)*smoothstep(.01,.2,f);
      for(int i=0;i<5;i++){
        float x=((uv.x-sparks[i].x)*lens.y+n.x*.09*f)/(.043+.095*f);
        water+=sparks[i].yzw*(.013+.47*sparkle)/(1.+x*x);
      }
      return water+light*(.87-.45*f)*(.37+.94*crest);
    }
    void main(){
      float line=lens.z-lens.w*lens.x/(410.-eye.y);
      vec4 scene=textureLod(frame,uv,0.);
      // Alpha stores the visibility of geometry above the surface. The nearest
      // piers intersect the water several metres in front of the far shore.
      vec3 col;
      if(uv.y<line && scene.a<.5)col=river(line-uv.y,line);
      else col=scene.rgb+glow(uv)*.59*(1.-.61*smoothstep(.61,.94,min(scene.r,min(scene.g,scene.b))));
      vec2 v=(uv-.5)*vec2(1.04,1.);
      col*=1.05-dot(v,v)*.53;
      // Roll off hot highlights instead of clipping the whole light to white.
      col=mix(col,.81+.19*(1.-exp(-max(col-.81,0.)*5.25)),step(.81,col));
      col+=.013*(noise2(gl_FragCoord.xy)-.5);
      pixel=vec4(col,1.);
    }`);

  function tex(i,repeat=true){
    gl.activeTexture(gl.TEXTURE0+i);
    const o=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,o);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D,key,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
    return o;
  }
  tex(0);
  const bytes=Uint8Array.from({length:256*256*4},()=>Math.random()*256);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
  gl.generateMipmap(gl.TEXTURE_2D);
  tex(1);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,officeLights());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY,gl.createTexture());
  neonArtwork(gl);
  const image=tex(2,false),fb=gl.createFramebuffer(),depth=gl.createRenderbuffer();
  let w,h;
  const lens=new Float32Array(4),eye=new Float32Array(3);
  const city=makeCity();
  function batch(n,instanced){
    const id=gl.createVertexArray(),buf=gl.createBuffer();
    gl.bindVertexArray(id);
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    for(let i=0;i<n;i++){
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,3,gl.FLOAT,false,n*12,i*12);
      if(instanced)gl.vertexAttribDivisor(i,1);
    }
    return (data,dynamic=false)=>{
      gl.bindVertexArray(id);
      if(data){
        gl.bindBuffer(gl.ARRAY_BUFFER,buf);
        gl.bufferData(gl.ARRAY_BUFFER,data,dynamic?gl.STREAM_DRAW:gl.STATIC_DRAW);
      }
    };
  }
  const buildings=batch(3,false),cables=batch(4,true),strips=batch(5,true),dust=batch(4,true);
  buildings(city.mesh);cables(city.wires);strips(city.leds);
  function resize(){
    let W=canvas.clientWidth,H=canvas.clientHeight;
    if(!W||!H)return;
    const scale=Math.min(2,Math.max(1.62,devicePixelRatio),Math.sqrt(2900000/(W*H)),4096/Math.max(W,H));
    w=canvas.width=Math.round(W*scale);h=canvas.height=Math.round(H*scale);
    const aspect=w/h;
    // A fixed upper focal limit keeps the camera wide on landscape screens.
    // On a nearly square window leave room around both signature towers.
    const focal=Math.min(1.035,Math.max(.44+.315*aspect,.725*aspect));
    lens.set([focal,aspect,aspect<.8?.38:.344,11]);
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,image);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,image,0);
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    gl.viewport(0,0,w,h);
  }
  let pointer=0;
  function render(time,show,dt){
    if(!w)return;
    eye[0]+=(pointer*10+Math.sin(time*.105)*3.5-eye[0])*(1-Math.exp(-2.8*dt));
    eye[1]=2.2*Math.sin(time*.13);eye[2]=time;
    const dynamic=show.update(time,city.traffic);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.bindVertexArray(null);
    sky();gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST);
    masonry(show.lights);buildings();gl.drawArrays(gl.TRIANGLES,0,city.mesh.length/9);
    gl.depthMask(false);gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ZERO,gl.ONE);
    filaments();cables();gl.drawArraysInstanced(gl.TRIANGLES,0,6,city.wires.length/12);
    strips();gl.drawArraysInstanced(gl.TRIANGLES,0,6,city.leds.length/15);
    dust(dynamic,true);gl.drawArraysInstanced(gl.TRIANGLES,0,6,dynamic.length/12);
    gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.depthMask(true);
    gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.generateMipmap(gl.TEXTURE_2D);
    compose(show.lights);gl.drawArrays(gl.TRIANGLES,0,3);
  }
  return {resize,render,lens,eye,look(value){pointer=value}};
}
