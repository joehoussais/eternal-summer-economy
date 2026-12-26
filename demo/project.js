// A small orthographic renderer for the ledger illustration. The two depth
// buffers see the same triangles from the reader and from the sun.
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const sub = (a, b) => a.map((v, i) => v - b[i])
function normal(a, b, c) {
  const [x, y, z] = sub(b, a),
    [u, v, w] = sub(c, a)
  const n = [y * w - z * v, z * u - x * w, x * v - y * u]
  const size = Math.hypot(...n) || 1
  return n.map((t) => t / size)
}

function basis(angle, elevation) {
  const c = Math.cos(angle),
    s = Math.sin(angle),
    u = Math.sin(elevation),
    v = Math.cos(elevation)
  return [
    [c, 0, -s],
    [-s * u, v, -c * u],
    [s * v, u, c * v],
  ]
}

// Affine depth interpolation. Triangles keep their shape at every angle.
function raster(w, h, buffer, colors, ink, [x, y, z], [x2, y2, z2], [x3, y3, z3]) {
  const x0 = Math.max(0, Math.ceil(Math.min(x, x2, x3))),
    x1 = Math.min(w - 1, Math.floor(Math.max(x, x2, x3)))
  const y0 = Math.max(0, Math.ceil(Math.min(y, y2, y3))),
    y1 = Math.min(h - 1, Math.floor(Math.max(y, y2, y3)))
  const ax = x2 - x,
    ay = y2 - y,
    bx = x3 - x,
    by = y3 - y,
    area = ax * by - ay * bx
  if (Math.abs(area) < 1e-7) return
  const ux = by / area,
    uy = -bx / area,
    vx = -ay / area,
    vy = ax / area
  for (let j = y0; j <= y1; j++) {
    let u = (x0 - x) * ux + (j - y) * uy,
      v = (x0 - x) * vx + (j - y) * vy
    for (let i = x0; i <= x1; i++, u += ux, v += vx) {
      if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue
      const d = z + u * (z2 - z) + v * (z3 - z),
        p = i + j * w
      if (d > buffer[p]) {
        buffer[p] = d
        if (colors) colors[p] = ink
      }
    }
  }
}

export function paint(triangles, w, h, angle = 0.39, quick = false) {
  const [r, t, n] = basis(angle, 0.54),
    sun = basis(-0.98, 0.93)
  const scale = Math.min(w / 18.5, h / 12.5),
    cy = h * 0.5 + scale * 1.52
  const size = quick ? 384 : 1024,
    k = size / 22
  const shadow = new Float32Array(size * size).fill(-100)
  const zbuffer = new Float32Array(w * h).fill(-100)
  const inks = new Uint32Array(w * h),
    pixels = new Uint8ClampedArray(4 * w * h)
  const screen = (p) => [w / 2 + scale * dot(r, p), cy - scale * dot(t, p), dot(n, p)]
  const light = (p) => [size / 2 + k * dot(sun[0], p), size / 2 - k * dot(sun[1], p), dot(sun[2], p)]
  for (const [color, a, b, c] of triangles) {
    const face = normal(a, b, c)
    const dir = dot(face, n) >= 0 ? 1 : -1
    const lightness = 0.77 + 0.24 * Math.max(0, dot(face, sun[2]) * dir) + 0.065 * dir * face[1]
    const tint = (channel) => Math.min(255, Math.round(channel * lightness))
    const rgb = (tint(color >> 16) << 16) | (tint((color >> 8) & 255) << 8) | tint(color & 255)
    raster(w, h, zbuffer, inks, rgb, screen(a), screen(b), screen(c))
    raster(size, size, shadow, null, 0, light(a), light(b), light(c))
  }
  // Recover a position at each visible pixel, including the horizontal sea.
  const blur = quick ? 1 : 2,
    offset = Math.max(1, Math.floor(scale * 0.085))
  const neighbors = [offset, -offset, offset * w, -offset * w]
  let random = 126
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const p = j * w + i,
        u = (i - w / 2) / scale,
        v = (cy - j) / scale
      const wet = zbuffer[p] === -100
      const d = wet ? (-v * t[1]) / n[1] : zbuffer[p]
      const x = r[0] * u + t[0] * v + n[0] * d,
        y = t[1] * v + n[1] * d,
        z = r[2] * u + t[2] * v + n[2] * d
      const a = ~~(size / 2 + k * (x * sun[0][0] + z * sun[0][2]))
      const b = ~~(size / 2 - k * (x * sun[1][0] + y * sun[1][1] + z * sun[1][2]))
      const height = x * sun[2][0] + y * sun[2][1] + z * sun[2][2] + (quick ? 0.15 : 0.074)
      let shade = 0
      if (a > blur && b > blur && a < size - blur && b < size - blur) {
        const o = a + b * size
        shade =
          (+(shadow[o - blur] > height) +
            (shadow[o + blur] > height) +
            (shadow[o - size * blur] > height) +
            (shadow[o + size * blur] > height)) *
          0.25
      }
      random = (Math.imul(random, 1664525) + 1013904223) >>> 0
      let noise = (random / 4294967296 - 0.5) * 6
      let red, green, blue
      if (wet) {
        const dist = Math.sqrt(x * x + z * z * 1.6)
        const shoal = Math.max(0, Math.min(1, (9 - dist) * 0.24))
        const wave = Math.sin(x * 0.91 + z * 2) + Math.sin(z * 12 + x * 0.86) + Math.cos(z * 5.2 - x * 0.43)
        const gleam = wave > 2.79 ? 42 : wave * 2
        red = 51 + shoal * 65 + gleam
        green = 153 + shoal * 55 + gleam
        blue = 178 + shoal * 22 + gleam
        noise *= 0.55
      } else {
        const color = inks[p]
        red = color >> 16
        green = (color >> 8) & 255
        blue = color & 255
        if (!quick)
          for (const step of neighbors) {
            const rise = zbuffer[p + step] - d
            if (rise > 0.125 && rise < 1.6) shade += 0.14
          }
      }
      pixels[p * 4] = red * (1 - 0.29 * shade) + noise
      pixels[p * 4 + 1] = green * (1 - 0.226 * shade) + noise
      pixels[p * 4 + 2] = blue * (1 - 0.108 * shade) + noise + 5 * shade
      pixels[p * 4 + 3] = 255
    }
  return pixels
}
