import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// The original shell is nearly circular except at the ramp opening.
// Project along the circumference so stains run vertically across UV islands.
function weather(shader, stone) {
  shader.uniforms.stone = { value: stone }
  shader.vertexShader =
    'varying vec3 site;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nsite=(modelMatrix*vec4(position,1.)).xyz;',
    )
  shader.fragmentShader =
    'uniform sampler2D stone; varying vec3 site;\n' +
    shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
   vec2 radial=site.xz-vec2(.35,-.5);
   float arc=atan(radial.x,radial.y)*10.7;
   vec2 p=vec2(arc+.6*max(length(radial)-10.75,0.),site.y);
   // Horizontal faces use a top-down projection instead of stretching the wall grain.
   vec3 face=normalize(cross(dFdx(site),dFdy(site)));
   if(abs(face.y)>.72)p=site.xz;
   float grit=texture2D(stone,p*.39).r;
   float seep=texture2D(stone,p*vec2(.65,.054)).g;
   float blot=texture2D(stone,p*.094).g;
   vec2 joint=abs(fract(p/vec2(2.8,1.38)+.5)-.5)*vec2(2.8,1.38);
   float gap=min(joint.x,joint.y);
   float dirt=clamp((.45-seep)*3.4+(.39-blot)*3.4+.4-grit,0.,1.);
   float wet=max(exp(-gap*4.),exp(-site.y*1.6));
   // Broad colonies with ragged edges, restricted to damp patches.
   float patchNoise=texture2D(stone,p*vec2(.075,.14),3.).r;
   float fleck=texture2D(stone,p*vec2(.19,.34)).r;
   float colony=smoothstep(.43,.58,.32+(.39-patchNoise)*2.9+(.42-fleck)*.78);
   float moss=colony*smoothstep(.38,.85,wet*.63+dirt*.39+.36*(.45-grit));
   float seam=smoothstep(.006,.021,gap+.01*(grit-.4));
   float hole=smoothstep(.017,.031,length((fract(p/vec2(.7,.69))-.5)*vec2(.7,.69)));
   vec3 cement=vec3(.86,.84,.78)*clamp(.29+(grit-.32)*1.32,.07,.7);
   diffuseColor.rgb=mix(cement,vec3(.085,.1,.048)*(.57+grit),moss);
   diffuseColor.rgb*=(1.-.63*dirt)*(.1+.9*seam)*(.25+.75*hole)*(1.-wet*.36);
   float angle=atan(radial.x,radial.y);
   if((angle> -2.78 && angle<-.11)||(angle>.1 && angle<1.94)){
     diffuseColor.rgb*=1.-.62*exp(-abs(site.y-2.51)*4.);
   }
   diffuseColor.rgb*=.53+.47*smoothstep(.12,3.3,site.y);
 `,
    )
}

export function finishRoom(room, stone, walls) {
  walls.flipY = false
  walls.channel = 1
  walls.colorSpace = T.SRGBColorSpace
  room.traverse((child) => {
    if (!child.isMesh) return
    const m = child.material
    if (['base.001', 'concrete'].includes(m.name)) {
      m.metalness = 0
      m.roughness = 0.91
      m.lightMap = walls
      m.lightMapIntensity = 4.5
      m.envMapIntensity = 0.045
      m.onBeforeCompile = (shader) => weather(shader, stone)
    }
    if (m.name === 'light-glow') {
      m.emissive.set('#e0f2ff')
      m.emissiveIntensity = 16
    }
    if (m.name === 'circlular-lights') m.emissiveIntensity = 2.7
  })
}

export function services() {
  const batch = []
  const steel = 0xaaa99e,
    rust = 0xc6401e,
    dark = 0x282928
  const at = (a, h, r = 9.13) => new T.Vector3(0.35 + r * Math.sin(a), h, -0.5 + r * Math.cos(a))
  function add(g, color) {
    const c = new T.Color(color)
    const colors = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    batch.push(g)
  }
  function box(a, y, r, w, h, d, color) {
    const p = at(a, y, r)
    add(new T.BoxGeometry(w, h, d).rotateY(a).translate(...p.toArray()), color)
  }
  function conduit(points, r, color, n = 24) {
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points), n, r, 10), color)
  }
  for (const [start, end] of [
    [-2.72, -0.17],
    [0.16, 1.88],
  ]) {
    for (const [height, r, color, turn] of [
      [2.82, 0.084, rust, 0.045],
      [2.58, 0.05, steel, 0.022],
      [2.43, 0.029, dark, 0],
    ]) {
      const points = Array.from({ length: 32 }, (_, i) => at(start + ((end + turn - start) * i) / 31, height))
      points.unshift(
        at(start - 0.02 - turn, 0.04),
        at(start - 0.02 - turn, height - 0.22),
        at(start - 0.014 - turn, height - 0.06),
      )
      points.push(
        at(end + turn + 0.016, height - 0.07),
        at(end + turn + 0.021, height - 0.24),
        at(end + turn + 0.021, 0.03),
      )
      conduit(points, r, color, 90)
      for (let a = start; a < end; a += 0.205) {
        const collar = new T.CylinderGeometry(r * 1.32, r * 1.32, 0.08, 12).rotateZ(Math.PI / 2).rotateY(a)
        add(collar.translate(...at(a, height).toArray()), dark)
      }
    }
    for (let a = start; a < end; a += 0.41) box(a, 2.63, 9.31, 0.066, 0.71, 0.43, dark)
  }
  for (const a of [-2.61, -2.49, -0.62, 1.23]) {
    box(a, 1.41, 9.33, 0.98, 1.29, 0.36, dark)
    box(a, 1.41, 9.13, 0.94, 1.24, 0.072, steel)
    box(a + 0.031, 1.4, 9.07, 0.055, 0.23, 0.07, dark)
    for (let i = 0; i < 6; i++) box(a, 1.9 - i * 0.032, 9.08, 0.48, 0.012, 0.04, dark)
    box(a, 1.43, 9.085, 0.16, 0.16, 0.032, 0xe6ab26)
    for (const edge of [-0.044, 0.044]) {
      for (const y of [0.92, 1.91]) box(a + edge, y, 9.08, 0.035, 0.046, 0.045, dark)
    }
    for (const y of [1.07, 1.69]) box(a - 0.05, y, 9.1, 0.052, 0.19, 0.09, dark)
    box(a, 1.43, 9.061, 0.026, 0.104, 0.019, dark)
    for (const offset of [-0.022, 0, 0.022]) {
      conduit([at(a + offset, 0.8), at(a + offset, 0.5), at(a + offset, 0.02)], 0.024, dark, 3)
    }
  }
  // Sagging cable bundles on the underside of the gallery.
  for (const [a, b] of [
    [-2.64, -2.11],
    [-2.11, -1.45],
    [0.32, 0.96],
    [1.11, 1.71],
  ]) {
    for (const end of [a, b]) box(end, 3.98, 8.9, 0.12, 0.26, 0.4, steel)
    for (let k = 0; k < 3; k++) {
      const points = Array.from({ length: 12 }, (_, i) => {
        const f = i / 11,
          sag = 4 * f * (1 - f)
        return at(a + (b - a) * f, 4.04 - sag * (0.54 + k * 0.3), 8.81 - 0.35 * sag + k * 0.09)
      })
      conduit(points, 0.014 + k * 0.004, dark)
    }
  }
  return new T.Mesh(
    mergeGeometries(batch),
    new T.MeshStandardMaterial({
      vertexColors: true,
      envMapIntensity: 0.22,
      metalness: 0.39,
      roughness: 0.59,
    }),
  )
}
