import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

export function wetFloor(stone, normal, ground) {
  const floor = new Reflector(new T.PlaneGeometry(24, 32), {
    textureWidth: 896,
    textureHeight: 512,
    multisample: 0,
    shader: {
      uniforms: Reflector.ReflectorShader.uniforms,
      vertexShader: `
      uniform mat4 textureMatrix;
      varying vec4 projected;
      varying vec3 world;
      varying vec2 lightUV;
      void main(){
        lightUV=uv;
        projected=textureMatrix*vec4(position,1.);
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      uniform sampler2D tDiffuse,stone,bump,ground;
      varying vec4 projected;
      varying vec3 world;
      varying vec2 lightUV;
      float hash(vec2 p){
        vec3 p3=fract(p.xyx*.1031);
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
          mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 p=world.xz;
        vec3 base=texture2D(stone,p*.31).rgb;
        vec2 slope=texture2D(bump,p*.34).rg-.5;
        vec3 irradiance=texture2D(ground,lightUV).rgb*2.05;
        vec2 q=p*vec2(.78,1.8)+vec2(5.2,3.);
        float level=.63*noise(q)+.23*noise(q*2.7)+.1*noise(q*6.7)+.04*noise(q*19.)+.1*(base.g-.4);
        float runoff=noise(p*vec2(.68,14.)+.45*noise(p*3.));
        level+=.118*(runoff-.5);
        // A low spot in the slab collects a thin trail across the front of the bay.
        float lowSpot=length((p-vec2(.45,2.12))*vec2(.78,3.9));
        level=max(level,.785-.22*lowSpot+.19*(runoff-.5)+.17*(noise(q*4.)-.5));
        float water=smoothstep(.648,.666,level);
        float damp=smoothstep(.49,.67,level);
        vec2 joint=abs(fract(p/3.+.5)-.5);
        float seam=smoothstep(.0006,.0022,min(joint.x,joint.y));
        vec3 albedo=base*(.55+.65*noise(p*1.5))*(.55+.45*seam);
        // Worn paint along the two edges of the bay.
        if((abs(abs(p.x)-3.1)<.06 && abs(p.y)<4.6 || abs(length(p)-6.9)<.075) && base.g>.28)albedo=vec3(1.45,.84,.085);
        float pool=1.-smoothstep(1.7,6.25,length(p));
        vec3 dry=mix(.09,1.38,pool)*albedo*irradiance*.26*(1.+slope.y*.8)*(1.-.45*damp);
        float fresnel=pow(1.-abs(normalize(cameraPosition-world).y),5.);
        vec2 uv=projected.xy/projected.w;
        vec3 mirror=texture2D(tDiffuse,uv+slope*mix(.048,.0028,water)).rgb;
        // Keep small specular highlights from sparkling on dry concrete.
        mirror=mix(min(mirror,vec3(.9)),mirror,water);
        float spec=smoothstep(.01,.41,irradiance.g)*mix(.009+.019*damp,.13+.74*fresnel,water);
        vec3 color=mix(dry,mirror,spec*mix(.35,1.,pool));
        // Bring the far floor into the same fog as the foot of the walls.
        float fog=smoothstep(3.5,27.,distance(cameraPosition,world));
        color=mix(color,vec3(.033,.04,.047),fog*smoothstep(4.,9.,length(p)));
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    },
  })
  Object.assign(floor.material.uniforms, {
    stone: { value: stone },
    bump: { value: normal },
    ground: { value: ground },
  })
  // Atmosphere uses layer 1. The mirror sees only the static scene on
  // layer 0, so its texture remains valid while the camera is stationary.
  const reflect = floor.onBeforeRender
  const view = new T.Matrix4(),
    projection = new T.Matrix4()
  floor.onBeforeRender = function (renderer, scene, camera, ...rest) {
    if (view.equals(camera.matrixWorld) && projection.equals(camera.projectionMatrix)) return
    view.copy(camera.matrixWorld)
    projection.copy(camera.projectionMatrix)
    reflect.call(this, renderer, scene, camera, ...rest)
  }
  floor.rotation.x = -Math.PI / 2
  floor.position.set(0, 0.014275, -5)
  return floor
}
