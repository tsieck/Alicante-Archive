/* Weather and a camera path around the stopped train. The particles use the same
   world axes as the model so that the wind keeps its direction during an orbit. */
window.buildStorm = function buildStorm(scene,train) {
  const T=THREE;
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  let seed=1884;
  function rand() {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  }

  const positions = new Float32Array(34000*3);
  for(let i=0;i<positions.length;i++) positions[i]=rand()*54;
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  const weather=new T.ShaderMaterial({
    uniforms:{elapsed:{value:0},strength:{value:1}, scale:{value:1}},
    transparent:true,depthWrite:false,
    vertexShader:`
      uniform float elapsed, strength, scale;
      varying float alpha;
      void main() {
        float n=fract(position.x * .713+position.y);
        float t=elapsed;
        vec3 p=position + vec3((2.3+n*.93)*t+1.4*sin(.81*t+n),-(1.8+1.5*n)*t,.45*sin(t+position.x)+t*.4);
        vec3 delta=mod(p-cameraPosition+27.,54.)-27.;
        vec4 eye=viewMatrix*vec4(delta+cameraPosition,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(scale*(20.+n*44.)/max(1.,-eye.z),1.52,7.5);
        alpha=strength*(.42+.55*n)*smoothstep(1.,4.,-eye.z)*(1.-smoothstep(19.,27.,length(delta)));
      }`,
    fragmentShader:`
      varying float alpha;
      void main() {
        vec2 p=gl_PointCoord-.5;
        p.x-=p.y*.44;
        float a=1.-smoothstep(.08,.49,length(p*vec2(1.39,1.)));
        gl_FragColor=vec4(.97,.99,1.,a*alpha);
      }`
  });
  const snow=new T.Points(geometry,weather);
  snow.frustumCulled=false;
  snow.renderOrder=2;
  scene.add(snow);

  function haze(steam) {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=128;
    const ctx=canvas.getContext('2d');
    for(let i=0;i<(steam?42:1);i++) {
      const x=64+(steam?rand()-.5:0)*56, y=64+(steam?rand()-.5:0)*56;
      const g=ctx.createRadialGradient(x,y,0,x,y,steam?14+rand()*23:64);
      g.addColorStop(0,steam?'#fff5':'#ffff');
      g.addColorStop(.32,steam?'#fff2':'#fff5');
      g.addColorStop(1,'#fff0');
      ctx.fillStyle=g;
      ctx.fillRect(0,0,128,128);
    }
    return new T.CanvasTexture(canvas);
  }
  const steam=haze(true), glow=haze(false);
  const clouds=[];
  for (const stack of train.stacks) {
    for (let j=0;j<10;j++) {
      const material=new T.SpriteMaterial({map:steam,color:0xdfebf3,depthWrite:false,rotation:rand()*6});
      const sprite=new T.Sprite(material);
      clouds.push({sprite,stack,phase:j/10,offset:rand()});
      scene.add(sprite);
    }
  }
  for(const p of train.headlamps) {
    const lamp=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xffb34b,depthWrite:false,
      blending:T.AdditiveBlending,opacity:.73}));
    lamp.position.copy(p);
    lamp.scale.setScalar(2.15);
    scene.add(lamp);
  }

  // Pools of lantern light on the snow, including the face of the leading lamp.
  for (const [x,y,z,power] of [[-10.3,2.35,17.2,21],[0,1.9,1.75,13],[11,2,-2.4,11]]) {
    const light=new T.PointLight(0xffae57,power,6);
    light.position.set(x,y,z);
    scene.add(light);
  }

  function wind(time, distance, pixelsPerDegree) {
    weather.uniforms.scale.value=Math.max(.71,Math.min(1.56,pixelsPerDegree/12));
    weather.uniforms.elapsed.value=time;
    weather.uniforms.strength.value=Math.min(1,145/distance);
    for (const {sprite,stack,phase,offset} of clouds) {
      const t=(time*.23+phase)%1;
      const gust=.9+.18*Math.sin(time*.63+stack.x);
      sprite.position.copy(stack);
      sprite.position.x+=t*t*11.5*gust;
      sprite.position.y+=.1+t*(7+offset);
      sprite.position.z+=t*(offset*1.2+Math.sin(t*6+time*.74));
      sprite.scale.setScalar(1.1+7*t);
      sprite.material.opacity=.65*(1-t)**1.35;
    }
  }

  // Travel beside the consist, never along the rails through a stationary car.
  function tour(fraction) {
    const d=1.6+fraction*(9*train.pitch-7);
    const centre=train.rail(d);
    const tangent=train.rail(d+.5).sub(centre).normalize();
    const side=v(-tangent.z,0,tangent.x);
    const eye=centre.clone().addScaledVector(side,8.7+1.7*Math.sin(fraction*Math.PI))
      .addScaledVector(tangent,-5.3+6.4*fraction);
    eye.y+=4.65+1.5*Math.sin(fraction*2*Math.PI);
    centre.y+=1.94;
    centre.addScaledVector(tangent,2.1);
    const vehicle=Math.floor(d/train.pitch)+1;
    return {eye,centre,label:vehicle<=7?'Engine '+vehicle+' of 7':'Coach '+(vehicle-7)+' of 2'};
  }
  return {wind,tour};
};
