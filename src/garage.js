import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// All coordinates are in metres. Batch by surface so each pipe clamp and
// shutter slat costs vertices only, including in the mirrored view.
export function garage(concrete) {
  const room = new T.Group()
  // A small atlas keeps stencilled bay numbers in the shutter draw call.
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.font = '900 190px Arial'
  ctx.textAlign = 'center'
  for (let i = 0; i < 4; i++) ctx.fillText('0' + (5 + i), 128 + i * 256, 196)
  const stencil = new T.CanvasTexture(canvas)
  room.userData.stencil = stencil
  const groups = { masonry: [], metal: [], lights: [] }
  let side = 0
  function add(g, x, y, z, tint, type) {
    const c = Array.isArray(tint) ? new T.Color(...tint) : new T.Color(tint)
    const colors = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    g.translate(x, y, z).rotateY((side * Math.PI) / 2)
    groups[type].push(g)
  }
  const dark = 0x343533,
    steel = 0x787773,
    red = 0x993222
  function box(x, y, z, w, h, d, tint = dark, type = 'metal') {
    add(new T.BoxGeometry(w, h, d), x, y, z, tint, type)
  }
  function pipe(x, y, z, len, r, c, vertical = false) {
    const g = new T.CylinderGeometry(r, r, len, 16)
    if (!vertical) g.rotateZ(Math.PI / 2)
    add(g, x, y, z, c, 'metal')
  }
  for (side = 0; side < 4; side++) {
    box(0, 2.6, -8.13, 16.2, 5.2, 0.24, 0xbcbab0, 'masonry')
    box(0, 0.1, -7.94, 16, 0.2, 0.14, 0x484844)
    for (const x of [-7.7, -5.5, 0.5, 6.5]) {
      box(x, 2.6, -7.76, 0.55, 5.2, 0.52, 0xd4cfc2, 'masonry')
      box(x, 0.47, -7.73, 0.6, 0.94, 0.56, 0x454747)
      box(x, 0.89, -7.73, 0.605, 0.09, 0.57, 0xd59332)
      box(x, 4.95, 0, 0.45, 0.48, 16, 0x969289, 'masonry')
    }
    if (side === 0 || side === 1) {
      box(3.5, 3.45, -7.96, 5.2, 2.2, 0.08)
      box(3.5, 3.45, -7.91, 5, 2, 0.02, side === 0 ? [4.4, 2.72, 1.35] : [2.4, 3.1, 3.9], 'lights')
      for (let i = 0; i <= 10; i++) box(1 + i * 0.5, 3.45, -7.84, i % 5 === 0 ? 0.12 : 0.035, 2.08, 0.12)
      for (let i = 0; i < 5; i++) box(3.5, 2.45 + i * 0.5, -7.84, 5.1, 0.045, 0.12)
      box(3.5, 2.36, -7.77, 5.35, 0.12, 0.44, steel)
    }
    box(-2.5, 1.69, -7.97, 4.7, 3.38, 0.1)
    for (let i = 0; i < 38; i++)
      box(-2.5, 0.045 + i * 0.088, -7.91, 4.48, 0.074, 0.06, [0x5a6262, 0x585753, 0x484e51, 0x554a40][side])
    for (const x of [-4.8, -0.2]) box(x, 1.68, -7.82, 0.18, 3.36, 0.24, 0x40413e)
    box(-2.5, 3.49, -7.78, 4.9, 0.35, 0.38)
    box(-2.5, 3.43, -7.56, 1.5, 0.072, 0.055, [5, 6, 7], 'lights')
    // Supply and return lines, collars, wall brackets and a descending riser.
    for (const [y, r, c] of [
      [4.34, 0.095, side === 2 ? steel : red],
      [4.07, 0.06, steel],
      [3.89, 0.034, dark],
      [1.38, 0.048, red],
      [1.19, 0.035, steel],
    ]) {
      const top = y > 3
      const z = top ? -7.28 : -7.68
      pipe(top ? 0 : 3.74, y, z, top ? 14.7 : 5.03, r, c)
      for (let x = top ? -6.9 : 1.5; x < 7; x += 1.65) {
        pipe(x, y, z, 0.061, r * 1.33, dark)
        pipe(x + 0.045, y, z, 0.022, r * 1.36, steel)
        box(x, y, z - 0.13, 0.046, 0.045, 0.24)
      }
    }
    for (const x of [-6.5, -6.23, 1.02]) {
      const c = x === -6.5 ? red : steel
      pipe(x, 2.35, -7.46, 4.7, 0.077, c, true)
      for (const y of [0.27, 1.7, 1.79, 2.87, 4.5]) pipe(x, y, -7.46, 0.064, 0.108, dark, true)
      if (x < 0) {
        add(new T.TorusGeometry(0.14, 0.017, 6, 18), x, 1.42, -7.25, red, 'metal')
        box(x, 1.42, -7.25, 0.28, 0.025, 0.025, red)
        box(x, 1.42, -7.35, 0.025, 0.28, 0.21, red)
      }
    }
    add(
      new T.TorusGeometry(0.22, 0.048, 10, 16, Math.PI / 2).rotateZ(Math.PI / 2),
      1.24,
      1.16,
      -7.68,
      red,
      'metal',
    )
    pipe(1.02, 0.58, -7.68, 1.16, 0.048, red, true)
    box(5.46, 1.55, -7.57, 0.64, 0.92, 0.38, 0x929084)
    box(5.46, 1.55, -7.37, 0.56, 0.84, 0.04, 0x787968)
    for (let i = 0; i < 6; i++) box(5.46, 1.82 - i * 0.027, -7.34, 0.31, 0.013, 0.02)
    box(5.64, 1.45, -7.33, 0.045, 0.045, 0.04, [1.5, 0.04, 0.01], 'lights')
  }
  side = 0
  box(0, 5.28, 0, 16, 0.16, 16, 0x565655, 'masonry')
  for (const x of [-4, -1.75, 1.75, 4]) {
    for (const z of [-4, 0, 4]) {
      box(x, 3.94, z, 0.23, 0.085, 2.9)
      for (const dx of [-0.065, 0.065]) box(x + dx, 3.89, z, 0.052, 0.043, 2.8, [13, 14, 16], 'lights')
      for (const dz of [-1, 1]) pipe(x, 4.55, z + dz, 1.2, 0.013, dark, true)
    }
  }
  for (const [type, batch] of Object.entries(groups)) {
    const mat =
      type === 'lights'
        ? new T.MeshBasicMaterial({ vertexColors: true })
        : new T.MeshStandardMaterial({
            vertexColors: true,
            metalness: type === 'metal' ? 0.36 : 0,
            roughness: 0.64,
          })
    mat.customProgramCacheKey = () => type
    if (type !== 'lights')
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.stone = { value: concrete }
        shader.uniforms.numbers = { value: stencil }
        shader.vertexShader =
          'varying vec3 vPlace;\n' +
          shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPlace=position;')
        shader.fragmentShader =
          'uniform sampler2D stone,numbers; varying vec3 vPlace;\n' +
          shader.fragmentShader.replace(
            '#include <color_fragment>',
            `
       #include <color_fragment>
       vec2 p=vec2(vPlace.x+vPlace.z,vPlace.y);
       float occlusion=smoothstep(.0,1.1,p.y);
       vec2 local=abs(vPlace.xz);
       float along=local.x>local.y?vPlace.z:vPlace.x;
       float glow=exp(-length(vec2((abs(along)-2.5)*.85,(p.y-3.32)*1.7)));
       diffuseColor.rgb*=vec3(.39,.47,.51)*(.22+.78*occlusion)+glow*vec3(.95,1.24,1.53);
       float grit=texture2D(stone,p*.34).g;
       float drip=texture2D(stone,p*vec2(.97,.071)).r;
       float damp=texture2D(stone,p*.108).r;
        ${
          type === 'metal'
            ? `
       vec2 wall=local.x>local.y?vec2(-vPlace.z*sign(vPlace.x),vPlace.y):vec2(-vPlace.x*sign(vPlace.z),vPlace.y);
       vec2 label=(wall-vec2(-3.77,2.42))/1.5+.5;
       if(max(local.x,local.y)>7.8 && all(greaterThan(label,vec2(0))) && all(lessThan(label,vec2(1)))){
         float bay=local.x>local.y?(vPlace.x<0.?1.:3.):(vPlace.z<0.?0.:2.);
         float paint=texture2D(numbers,vec2((label.x+bay)*.25,label.y)).a;
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.32,.235),paint*smoothstep(.26,.53,grit));
       }
       diffuseColor.rgb*=clamp(.83+(grit-.35)*1.95+(drip-.35)*2.2,.28,1.2);
       `
            : `
       float wear=clamp(.42+2.1*(grit-.34)+1.6*(drip-.34)+1.1*(damp-.34),.075,1.);
       vec2 seam=abs(fract(p/vec2(2.,1.2)+.5)-.5);
       float form=smoothstep(.001,.006,min(seam.x,seam.y));
       float tie=smoothstep(.018,.025,length((fract(p/vec2(1.,.6))-.5)*vec2(1.,.6)));
       diffuseColor.rgb*=wear*(.52+.48*form)*(.3+.7*tie)*smoothstep(-.14,.65,p.y);
       if(p.y<1.07+grit*.08) diffuseColor.rgb*=vec3(.22,.28,.28);
       if(abs(p.y-1.16)<.045 && grit>.29) diffuseColor.rgb*=vec3(1.6,.73,.12);
       diffuseColor.rgb*=.45+.55*smoothstep(0.,.7,5.2-p.y);
       `
        }
     `,
          )
      }
    room.add(new T.Mesh(mergeGeometries(batch), mat))
  }
  return room
}
