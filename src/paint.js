// Keep the tribute model's lettering and tire details while neutralizing
// just the green paint on the wheels, cage and interior trim.
function graphiteTrim(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <map_fragment>',
    `
    #include <map_fragment>
    vec3 c=diffuseColor.rgb;
    float green=smoothstep(.008,.045,c.g-max(c.r,c.b));
    diffuseColor.rgb=mix(c, vec3(.97,.98,1.)*(.055+.52*c.g), green);
  `,
  )
}

export function finishPorsche(m) {
  if (m.map) m.onBeforeCompile = graphiteTrim
  if (m.name.includes('Wheel1G')) {
    m.metalness = 0.68
    m.roughness = 0.32
    m.envMapIntensity = 1.75
  }
  if (m.name.endsWith('Paint_Material')) m.envMapIntensity = 1.8
  if (m.name.endsWith('Window_Material') || m.name === 'RED_GLASS') {
    m.vertexColors = false
    m.transmission = 0
    m.depthWrite = false
    m.roughness = 0.09
    m.opacity = 0.38
    m.envMapIntensity = 2.4
    if (m.name === 'RED_GLASS') {
      m.emissive.set('#ff1004')
      m.opacity = 0.72
      m.emissiveIntensity = 1.25
    }
  }
}

export function finishMustang(m) {
  if (m.name === 'Carpaint_Flakes_Ruby') {
    m.color.set('#595b5d')
    m.metalness = 0.84
    m.roughness = 0.127
    m.envMapIntensity = 1.56
  }
  if (m.name === 'Material_205') {
    m.color.set('#646566')
    m.metalness = 0.73
    m.roughness = 0.31
  }
  if (m.name === 'MainMat') {
    m.emissive.set('#fff2da')
    m.emissiveIntensity = 30
  }
  if (m.name === 'Glass_Clear' || m.name === 'tintedglass') {
    m.depthWrite = false
    m.color.set('#151718')
    m.opacity = 0.65
    m.metalness = 0.15
    m.roughness = 0.075
    m.envMapIntensity = 2.5
  }
  if (m.name === 'redglass' || m.name === 'reddrk') {
    m.emissive.set('#fa1002')
    m.emissiveIntensity = 0.75
    m.opacity = 0.78
  }
}
