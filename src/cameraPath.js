// Orbit in unwrapped degrees, radius in metres, eye height and vertical FOV.
// Repeating both endpoints gives the opening and closing shots zero velocity
// and acceleration. Keep the entire control polygon outside the car.
const start = [3, 6.12, 0.55, 45]
const finish = [453.41, 6.25, 0.616, 48.95]
const shots = [
  start,
  start,
  start,
  [29, 3.15, 0.68, 52],
  [70, 3.33, 0.82, 55],
  [92, 3.92, 1.02, 52],
  [114, 4.1, 1.14, 49],
  [141, 3.79, 1.11, 51],
  [182, 2.96, 0.84, 54],
  [210, 2.84, 0.75, 56],
  [237, 2.74, 0.94, 54],
  [265, 2.98, 1.16, 51],
  [301, 2.9, 1.28, 49],
  [353, 3.21, 1.31, 49],
  [414, 4.87, 1.12, 49],
  finish,
  finish,
  finish,
]

// A uniform cubic B-spline keeps velocity and acceleration continuous across
// keys. All channels share the same parameter, including the lens change.
export function sampleTour(progress, out) {
  const count = shots.length - 3
  const u = Math.max(0, Math.min(1, progress)) * count
  const i = Math.min(Math.floor(u), count - 1)
  const t = u - i,
    t2 = t * t,
    t3 = t2 * t
  const a = (1 - t) ** 3,
    b = 4 - 6 * t2 + 3 * t3,
    c = 1 + 3 * t + 3 * t2 - 3 * t3
  for (let k = 0; k < 4; k++) {
    out[k] = (a * shots[i][k] + b * shots[i + 1][k] + c * shots[i + 2][k] + t3 * shots[i + 3][k]) / 6
  }
  return out
}
