import { Vector3 } from 'three'

// Extract the five luminous strips once in world space. This avoids rendering
// the scene to six cubemap faces every time the camera moves.
export function tubeReflections(room) {
  const starts = [],
    spans = []
  room.updateWorldMatrix(true, true)
  room.traverse((mesh) => {
    if (mesh.material?.name !== 'light-glow') return
    mesh.geometry.computeBoundingBox()
    const box = mesh.geometry.boundingBox
    const center = box.getCenter(new Vector3())
    const start = mesh.localToWorld(center.clone().setX(box.min.x))
    const end = mesh.localToWorld(center.setX(box.max.x))
    starts.push(start)
    spans.push(end.sub(start))
  })
  return (shader) => {
    shader.uniforms.tubeStart = { value: starts }
    shader.uniforms.tubeSpan = { value: spans }
    shader.fragmentShader =
      `
      uniform vec3 tubeStart[${starts.length}];
      uniform vec3 tubeSpan[${starts.length}];
    ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 eye = normalize(vViewPosition);
      vec3 ray = inverseTransformDirection(reflect(-eye, normal), viewMatrix);
      vec3 origin = cameraPosition - inverseTransformDirection(eye,viewMatrix) * length(vViewPosition);
      float shine = 0.0;
      for(int i=0; i<${starts.length}; i++){
        vec3 a = tubeStart[i] - origin;
        vec3 axis = tubeSpan[i];
        // Closest point on the finite tube to the reflected camera ray.
        vec3 perpendicular = axis - ray * dot(axis,ray);
        float t = clamp(-dot(a,perpendicular)/max(dot(perpendicular,perpendicular),0.0001),0.0,1.0);
        vec3 delta = a + t * axis;
        float depth = dot(delta,ray);
        float width = 0.018 + 0.010 * max(depth,0.0);
        float d = length(delta - depth * ray) / width;
        float aa = min(fwidth(d),2.0);
        shine += step(0.0,depth) * exp(-d*d/(1.0+aa*aa)) / (1.0+aa);
      }
      float fresnel = pow(1.0-clamp(dot(eye,normal),0.0,1.0), 4.0);
      #ifdef PUDDLES
        // Only the wet parts of the floor mirror the fixtures.
        outgoingLight += vec3(0.88,0.95,1.0) * shine * water * visibility * (0.52 + 1.45 * fresnel);
      #else
      outgoingLight += vec3(0.88,0.95,1.0) * shine * (0.68+1.1*fresnel);
      // Broad, warm reflection of the illuminated perimeter near the horizon.
      float band = smoothstep(0.015,0.19,ray.y) * (1.0-smoothstep(0.19,0.36,ray.y));
      outgoingLight += vec3(1.0,0.84,0.67)*band*(0.045+0.09*fresnel);
      #endif
      #include <opaque_fragment>
    `,
      )
  }
}
