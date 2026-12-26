// The economic replay has its own illustration. All dimensions below are
// in the miniature's coordinates. No scene, model or texture is loaded.
export function quay({ built, catchCount, harvest, day }) {
  const mesh = []
  const tri = (color, a, b, c) => mesh.push([color, a, b, c])
  function quad(color, a, b, c, d) {
    tri(color, a, b, c)
    tri(color, c, d, a)
  }
  function box(x, y, z, w, h, d, color) {
    const l = x - w / 2,
      r = x + w / 2,
      f = z + d / 2,
      b = z - d / 2,
      t = y + h
    const a = [l, y, b],
      e = [r, y, b],
      g = [r, y, f],
      i = [l, y, f]
    const A = [l, t, b],
      E = [r, t, b],
      G = [r, t, f],
      I = [l, t, f]
    quad(color, A, E, G, I)
    quad(color, a, A, E, e)
    quad(color, g, G, I, i)
    quad(color, i, I, A, a)
    quad(color, e, E, G, g)
  }
  function round(x, y, z, r, h, top, color, N = 9, ratio = 1) {
    const point = (j, R, H) => [
      x + R * Math.cos((2 * Math.PI * j) / N),
      y + H,
      z + ratio * R * Math.sin((2 * Math.PI * j) / N),
    ]
    for (let i = 0; i < N; i++) {
      const c = Array.isArray(color) ? color[i % color.length] : color
      const a = point(i, r, 0),
        b = point(i + 1, r, 0),
        d = point(i, top, h),
        e = point(i + 1, top, h)
      tri(c, a, b, d)
      if (top) {
        tri(c, d, b, e)
        tri(c, d, e, [x, y + h, z])
      }
    }
  }
  let seed = 147
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const cream = 0xffeed0,
    plaster = 0xffdea6,
    stripe = 0xe65737,
    sienna = 0xc76542,
    clay = 0xee8051
  const pine = 0x32755b,
    olive = 0x809851,
    ocean = 0x247388,
    ink = 0x204754,
    paint = 0xfff8ec
  const sand = 0xe9c999,
    pier = 0xa66942,
    wood = 0xb17b4d
  function cypress(x, y, z, s = 1) {
    round(x, y, z, 0.078 * s, 0.49 * s, 0.07 * s, pier, 6)
    round(x, y + 0.22 * s, z, 0.17 * s, 0.55 * s, 0.33 * s, pine, 7)
    round(x, y + 0.76 * s, z, 0.33 * s, 1.56 * s, 0.028 * s, 0x337955, 7)
  }
  function tree(x, y, z, s = 1) {
    round(x, y, z, 0.09 * s, 0.83 * s, 0.064 * s, wood, 6)
    round(x, y + 0.58 * s, z, 0.38 * s, 0.42 * s, 0.67 * s, olive, 8)
    round(x, y + 0.99 * s, z, 0.67 * s, 0.35 * s, 0.43 * s, 0x93aa4c, 8)
    for (let i = 0; i < 5; i++) {
      const a = i * 2.7
      round(
        x + 0.58 * s * Math.cos(a),
        y + 1.06 * s,
        z + 0.58 * s * Math.sin(a),
        s * 0.096,
        0.143 * s,
        0.07 * s,
        0xffbb27,
        6,
      )
    }
  }
  function roof(x, y, z, w, d) {
    const l = x - w / 2,
      r = x + w / 2,
      b = z - d / 2,
      f = z + d / 2,
      peak = y + d * 0.235
    for (const v of [f, b]) quad(clay, [l, y, v], [r, y, v], [r, peak, z], [l, peak, z])
    for (const v of [l, r]) tri(sienna, [v, y, b], [v, peak, z], [v, y, f])
    box(x, peak - 0.02, z, w + 0.06, 0.093, 0.11, sienna)
    for (const v of [b, f]) box(x, y - 0.07, v, w, 0.095, 0.082, sienna)
    for (let i = l + 0.06; i < r; i += 0.168) {
      quad(
        0xe2774c,
        [i, y + 0.008, f],
        [i + 0.035, y + 0.008, f],
        [i + 0.035, peak + 0.008, z],
        [i, peak + 0.008, z],
      )
    }
  }
  function house(x, y, z, w, h, d, walls, shutters = pine, shop = false) {
    const f = z + d / 2,
      r = x + w / 2
    box(x, y, z, w, h, d, walls)
    box(x, y, z, w + 0.05, 0.14, d + 0.05, sand)
    roof(x, y + h, z, w + 0.25, d + 0.25)
    box(x + w * 0.24, y + h + 0.13, z - 0.23, 0.22, 0.59, 0.22, walls)
    box(x + w * 0.24, y + h + 0.69, z - 0.23, 0.29, 0.098, 0.29, sienna)
    const floors = h > 2.9 ? 3 : h > 1.82 ? 2 : 1,
      columns = w > 2.2 ? 3 : 2
    for (let j = 0; j < floors; j++) {
      const Y = y + (h * (j + 0.5)) / floors - 0.204
      for (let i = 0; i < columns; i++) {
        const X = x + w * ((i + 0.5) / columns - 0.5)
        if (j === 0 && i === 0) {
          box(X, y, f, 0.38, 0.76, 0.05, shutters)
          box(X, y + 0.76, f, 0.45, 0.049, 0.12, cream)
        } else {
          box(X, Y, f, 0.32, 0.45, 0.046, ink)
          for (const s of [-1, 1]) box(X + s * 0.205, Y, f + 0.035, 0.117, 0.45, 0.052, shutters)
          box(X, Y - 0.049, f, 0.46, 0.046, 0.16, cream)
          if (j === 1 && i === 1) {
            box(X, Y - 0.046, f + 0.124, 0.46, 0.113, 0.121, sienna)
            box(X, Y + 0.058, f + 0.143, 0.49, 0.09, 0.133, 0xd54744)
          }
        }
      }
      for (const s of [-1, 1]) {
        box(r, Y, z + s * d * 0.232, 0.04, 0.45, 0.25, ink)
        box(r + 0.012, Y, z + s * d * 0.232 + 0.151, 0.052, 0.45, 0.145, shutters)
      }
    }
    if (shop)
      for (let k = 0; k < 11; k++) {
        const c = k % 2 ? paint : stripe,
          X = x - w / 2 + 0.03 + (k * (w - 0.06)) / 11,
          U = X + (w - 0.06) / 11
        quad(c, [X, y + 1.02, f], [U, y + 1.02, f], [U, y + 0.83, f + 0.58], [X, y + 0.83, f + 0.58])
        quad(
          c,
          [X, y + 0.83, f + 0.58],
          [U, y + 0.83, f + 0.58],
          [U, y + 0.71, f + 0.58],
          [X, y + 0.71, f + 0.58],
        )
      }
  }
  function parasol(x, y, z, color) {
    round(x, y, z, 0.035, 1.16, 0.031, wood, 6)
    round(x, y + 0.99, z, 0.66, 0.28, 0.039, [color, paint], 12)
    round(x, y + 1.27, z, 0.052, 0.05, 0.052, cream)
    round(x, y, z, 0.058, 0.42, 0.058, pier)
    round(x, y + 0.39, z, 0.36, 0.078, 0.36, paint)
    for (const dx of [-0.47, 0.47]) round(x + dx, y, z, 0.13, 0.28, 0.16, sienna, 6)
  }
  function boat(x, z, s, sail, flag = 0x187e82) {
    round(x, 0.014, z, 0.78 * s, 0.24 * s, 1 * s, flag, 10, 0.4)
    round(x, 0.25 * s, z, 1 * s, 0.08 * s, 1.02 * s, cream, 10, 0.4)
    round(x, 0.335 * s, z, 0.85 * s, 0.012 * s, 0.85 * s, pier, 10, 0.34)
    if (sail) {
      round(x, 0.33 * s, z, 0.033 * s, 2.52 * s, 0.028 * s, pier, 6)
      tri(
        paint,
        [x - 0.02 * s, 2.78 * s, z],
        [x - 0.03 * s, 0.59 * s, z],
        [x - 1.11 * s, 0.67 * s, z + 0.21 * s],
      )
      tri(
        0xffe6a3,
        [x + 0.095 * s, 2.44 * s, z],
        [x + 0.09 * s, 0.58 * s, z],
        [x + 0.84 * s, 0.72 * s, z - 0.19 * s],
      )
      tri(stripe, [x, 2.84 * s, z], [x + 0.47 * s, 2.72 * s, z], [x, 2.6 * s, z])
    } else {
      box(x - 0.17 * s, 0.34 * s, z, 0.76 * s, 0.49 * s, 0.54 * s, cream)
      box(x - 0.18 * s, 0.55 * s, z, 0.53 * s, 0.21 * s, 0.57 * s, ink)
      box(x - 0.18 * s, 0.84 * s, z, 0.86 * s, 0.079 * s, 0.62 * s, flag)
    }
  }
  // White surf, a quay of irregular stones and a terraced hill.
  for (let i = 0; i < 420; i++) {
    const x = (rand() - 0.5) * 29,
      z = (rand() - 0.5) * 28
    if (Math.abs(x) < 6.55 && Math.abs(z) < 3.6) continue
    box(
      x,
      0.004,
      z,
      rand() * 0.36 + 0.052,
      0.004,
      rand() * 0.024 + 0.015,
      [0xb1e5d7, 0x91dad6, 0xc3ecdd][i % 3],
    )
  }
  for (let i = 0; i < 65; i++) {
    const a = i * 0.098,
      r = 1 + rand() * 0.064
    round(
      Math.cos(a) * 6.93 * r,
      0.01,
      Math.sin(a) * 4.01 * r,
      0.37 + rand() * 0.28,
      0.14 + rand() * 0.4,
      0.26 + rand() * 0.22,
      [0xdbbc91, 0xf2d6ae, 0xcaa783][i % 3],
      7,
    )
  }
  round(0, 0.01, 0, 7.44, 0.63, 7.14, 0xd9ae7e, 28, 0.575)
  round(0, 0.63, 0, 7.2, 0.09, 7.23, 0xaab76a, 28, 0.565)
  box(-0.12, 0.15, 1.04, 10.96, 0.575, 5.04, sand)
  box(-0.12, 0.725, 1.04, 11.02, 0.089, 5.11, cream)
  box(-0.28, 0.705, -1.7, 9.81, 0.67, 3.54, 0xc9a478)
  box(-0.28, 1.374, -1.7, 9.91, 0.094, 3.65, 0xacb662)
  for (let i = 0; i < 22; i++)
    box(-5.38 + i * 0.501, 0.34, 3.604, 0.482, 0.389, 0.106, i % 3 ? sand : plaster)
  for (let j = 0; j < 8; j++) box(0.48, 0.815, 1.35 - j * 0.182, 1.49, (j + 1) * 0.082, 0.182, 0xf1d3a6)
  // Village landmarks surround the square.
  house(-3.94, 1.47, -1.42, 1.96, 2.09, 1.73, 0xf2a566, pine)
  house(-1.61, 1.47, -1.88, 2.12, 2.97, 1.88, 0xffcf80, ocean)
  house(0.76, 1.47, -2.16, 2.29, 1.88, 1.81, cream, pine)
  house(3.43, 1.47, -1.32, 1.8, 2.02, 1.86, 0xf8a073, ocean)
  // Bell tower and its open lantern.
  const X = 1.98,
    Z = -1.24
  box(X, 1.47, Z, 1.17, 3.59, 1.18, cream)
  box(X, 4.84, Z, 1.37, 0.19, 1.37, plaster)
  for (const a of [-0.48, 0.48]) for (const b of [-0.48, 0.48]) box(X + a, 5, Z + b, 0.2, 0.96, 0.2, cream)
  round(X, 5.21, Z, 0.284, 0.436, 0.115, 0x996543, 10)
  box(X, 5.88, Z, 1.38, 0.13, 1.38, plaster)
  round(X, 6, Z, 0.945, 0.94, 0.096, 0x35867f, 8)
  round(X, 6.93, Z, 0.115, 0.18, 0.011, 0xe9a33e, 8)
  for (const side of [-1, 1]) {
    box(X, 4.08, Z + side * 0.596, 0.47, 0.47, 0.042, 0x305b65)
    box(X, 4.14, Z + side * 0.623, 0.35, 0.35, 0.024, 0xffefbd)
    box(X, 4.28, Z + side * 0.644, 0.04, 0.16, 0.035, ink)
    box(X + 0.056, 4.28, Z + side * 0.642, 0.155, 0.04, 0.035, ink)
  }
  house(-3.4, 0.816, 0.66, 2.66, 1.74, 1.61, 0xffde9d, pine, true)
  house(3.56, 0.816, 0.82, 2.39, 1.86, 1.52, 0xffe8c1, ocean, true)
  parasol(3.01, 0.818, 2.59, 0x008d8b)
  parasol(4.54, 0.818, 2.55, 0xed7040)
  for (const [x, y, z, s] of [
    [-5.67, 0.72, -1.32, 0.93],
    [-5.19, 0.73, -1.78, 1.37],
    [-2.86, 1.48, -0.21, 0.81],
    [0.21, 1.47, -0.42, 1.21],
    [4.84, 0.82, -0.79, 1.22],
    [5.16, 0.82, 0.22, 1.17],
    [5.74, 0.72, 0.28, 1.44],
    [6.02, 0.72, -0.83, 0.77],
    [-6.3, 0.72, 0.46, 1.3],
    [-0.35, 1.47, -2.76, 1.2],
  ])
    cypress(x, y, z, s)
  for (const [x, y, z, s] of [
    [-5.36, 0.826, 1.77, 0.91],
    [-1.28, 0.817, 0.76, 0.95],
    [1.84, 0.816, 1.09, 0.77],
    [5.91, 0.72, 1.23, 0.9],
    [-6.01, 0.72, 1.11, 0.8],
    [-1.2, 1.47, -3.22, 0.93],
  ])
    tree(x, y, z, s)
  // One red crate per unit harvested today and one blue crate per fish.
  function crates(n, x, z, c) {
    for (let i = 0; i < n; i++) {
      const X = x + (i % 5) * 0.326,
        Z = z - (Math.floor(i / 5) % 2) * 0.27,
        Y = 0.819 + Math.floor(i / 10) * 0.245
      box(X, Y, Z, 0.305, 0.178, 0.244, wood)
      box(X, Y + 0.177, Z, 0.271, 0.075, 0.217, c)
    }
  }
  crates(harvest, -4.58, 2.97, 0xe64b2e)
  crates(catchCount, 3.28, 3.42, 0x4595bc)
  if (built) {
    for (const i of [-1.17, 1.17]) box(i + 0.03, 0.815, 2.45, 0.14, 0.42, 0.76, pier)
    box(0.03, 1.21, 2.45, 3.25, 0.114, 0.86, pier)
    box(0.03, 1.31, 2.45, 3.22, 0.04, 0.89, paint)
    for (let i = -1.42; i < 1.6; i += 0.32) box(i, 1.344, 2.45, 0.099, 0.011, 0.9, stripe)
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const x = -1.22 + i * 0.62
        box(x, 0.817, 2.45 + s * 0.678, 0.33, 0.287, 0.33, sienna)
        box(x, 0.98, 2.45 + s * 0.844, 0.33, 0.386, 0.083, pier)
        round(x, 1.356, 2.45 + s * 0.234, 0.126, 0.024, 0.126, paint, 9)
      }
    for (const x of [-0.89, 0.18, 0.95]) round(x, 1.356, 2.45, 0.078, 0.247, 0.043, pine, 7)
  }
  for (const x of [-3.02, 2.41]) {
    for (let i = 0; i < 12; i++) box(x, 0.337, 3.61 + i * 0.172, 0.93, 0.14, 0.16, wood)
    for (const s of [-0.43, 0.43])
      for (const z of [4.23, 5.41]) round(x + s, 0.01, z, 0.072, 0.63, 0.072, pier, 7)
  }
  boat(-4.83, 4.54, 0.99, true, 0xd95235)
  boat(3.79, 4.94, 0.822, false, 0x297493)
  boat(-7.48 - day * 0.018, -2.16, 0.7, true)
  boat(7.98, -2.8 + day * 0.031, 0.872, true, 0xcf603c)
  return mesh
}
