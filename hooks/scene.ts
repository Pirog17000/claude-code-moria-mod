// Michael Susha aka Pirog, 2026
// The cavern as dense directional ASCII: a brightness field is sampled on a tight
// character grid. Edges become strokes along their direction, flat stone becomes
// dithered density ramps that differ by material. Built once as one SVG string.

const CW = 9
const CH = 15
const COLS = 178
const ROWS = 61
const W = COLS * CW
const H = ROWS * CH
const PX = 4

let seed = 7919
const rnd = (): number => {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff
  return seed / 0x7fffffff
}

const hash = (x: number, y: number): number => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
const noise = (x: number, y: number): number => {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  let fx = x - ix
  let fy = y - iy
  fx = fx * fx * (3 - 2 * fx)
  fy = fy * fy * (3 - 2 * fy)
  const a = hash(ix, iy)
  const b = hash(ix + 1, iy)
  const c = hash(ix, iy + 1)
  const d = hash(ix + 1, iy + 1)
  return a + (b - a) * fx + (c - a + (a - b + d - c) * fx) * fy
}

// Jagged ceiling and floor, one height for each 16 point step.
const STEP = 16
const STEPS = Math.ceil(W / STEP) + 1
const ceiling: number[] = []
const floor: number[] = []
for (let c = 0; c <= STEPS; c++) {
  const edge = Math.abs(c - STEPS / 2) / (STEPS / 2)
  const spike = c % 2 === 0 ? 0.25 : 1
  ceiling.push(18 + spike * (rnd() * 60 + edge * edge * 130 * rnd()))
  floor.push(H - 24 - rnd() * 28 - edge * edge * 70)
}
const lerpAt = (heights: number[], x: number): number => {
  const f = Math.min(STEPS - 0.001, Math.max(0, x / STEP))
  const i = Math.floor(f)
  return heights[i]! + (heights[i + 1]! - heights[i]!) * (f - i)
}

const NEAR = [45, 1449]
const NEAR_W = 108
const MID = [207, 540, 873, 1206]
const MID_W = 81
const DECK_TOP = 195
const DECK_BOTTOM = 225
const SPAN = 225

const ROCK = 0
const PILLAR = 1
const DECK = 2
const BRICK = 3
const NICHE = 4

// Stone brightness at a point, 0 to 1. Leaves the material in `mat` and how far
// across a pillar the point is in `across`.
let mat = ROCK
let across = 0
const stone = (x: number, y: number): number => {
  const roof = lerpAt(ceiling, x) + 14 * noise(x / 23, 1.5)
  if (y < roof || y > lerpAt(floor, x) - 10 * noise(x / 19, 7.5)) {
    mat = ROCK
    return 0.22
  }
  for (const nx of NEAR) {
    if (x >= nx - 9 && x < nx + NEAR_W + 9 && ((y >= 210 && y < 240) || (y >= 720 && y < 750))) {
      mat = BRICK
      return 0.6
    }
    if (x >= nx && x < nx + NEAR_W) {
      if (x >= nx + 36 && x < nx + 72 && y >= 255 && y < 705) {
        mat = NICHE
        return 0.04
      }
      mat = PILLAR
      across = (x - nx) / NEAR_W
      return 0.5 - 0.3 * Math.abs(across - 0.4)
    }
  }
  if (y >= DECK_TOP && y < DECK_BOTTOM) {
    mat = y < DECK_TOP + CH ? DECK : BRICK
    return y < DECK_TOP + CH ? 0.62 : 0.5
  }
  if (y >= DECK_BOTTOM && y < 660) {
    const fade = 1 - (y - DECK_BOTTOM) / 435
    const t = (((x + 18) % SPAN) + SPAN) % SPAN
    if (t < 36) {
      mat = BRICK
      return 0.44 * fade
    }
    const u = (t - 36) / (SPAN - 36)
    if (y < DECK_BOTTOM + 8 + 100 * Math.pow(Math.abs(2 * u - 1), 1.6)) {
      mat = BRICK
      return 0.4 * fade
    }
  }
  for (const mx of MID) {
    if (y >= 90 && y < 120 && x >= mx - 18 && x < mx + MID_W + 18) {
      if (y >= 94 && y < 116 && x >= mx + 9 && x < mx + 72) {
        mat = NICHE
        return 0.04
      }
      mat = BRICK
      return 0.36
    }
    if (x >= mx && x < mx + MID_W) {
      mat = PILLAR
      across = (x - mx) / MID_W
      return 0.27 * Math.min(1, y / 110) * (1 - y / 1300)
    }
  }
  const far = (((x - 36) % 171) + 171) % 171
  if (y < 620 && far < 36) {
    mat = PILLAR
    across = far / 36
    return 0.16 * (1 - y / 620)
  }
  return 0
}

const ember = (x: number, y: number): number => {
  const dx = (x - W / 2) / 800
  const dy = (y - (H + 30)) / 330
  return Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy)) * 0.5
}

// Density ramps, dark to bright; each step offers a few glyphs of like weight.
const RAMP_ROCK = ['.', ",'`", ':;', '^"~', '+rt', 'xvzc', '%$k', '#W']
const RAMP_PILLAR = ['.', ':', 'i!', 'l|', 'I1', '[]', 'HN', '#M']
const RAMP_EMBER = ['.', "'`", ',:', ';^', 'o~', '+x', '%', '#']
const pick = (ramp: readonly string[], v: number, full: number, r: number): string => {
  const set = ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor((v / full) * ramp.length)))]!
  return set[Math.floor(r * set.length)]!
}

// Own angular rune glyphs in a 10 by 16 box.
const RUNES = [
  'M5 0V16M5 3L10 7M5 8L10 12',
  'M2 0V16M2 0L9 5L2 10',
  'M5 0V16M0 5L10 11',
  'M1 16L5 0L9 16',
  'M1 0V16M9 0V16M1 4L9 12',
  'M5 0V16M0 6L5 1L10 6',
  'M1 2L9 14M9 2L1 14',
  'M5 0L10 8L5 16L0 8Z',
  'M2 0V16M2 8L9 2M2 8L9 14',
  'M5 0V16M1 11L5 16L9 11',
  'M2 16V0L8 4L2 8L8 12',
  'M0 4L5 0L10 4M5 0V16M2 12H8',
]
const rune = (x: number, y: number, scale: number): string =>
  `<path transform="translate(${x} ${y}) scale(${scale})" d="${RUNES[Math.floor(rnd() * RUNES.length)]}"/>`

const runes = (): string => {
  let out = ''
  NEAR.forEach((nx, i) => {
    let marks = ''
    for (let y = 262; y < 690; y += 30) {
      marks += rune(nx + 40, y, 1) + rune(nx + 58, y, 1)
    }
    out += `<g class="ru" style="animation-delay:-${i * 6}s" stroke="#d4a83a" opacity="0.75"><use href="#r${i}" stroke-width="6" opacity="0.22"/><g id="r${i}">${marks}</g></g>`
  })
  let small = ''
  for (const mx of MID) {
    for (let i = 0; i < 4; i++) {
      small += rune(mx + 13 + i * 15, 99, 0.8)
    }
  }
  return (
    out +
    `<g class="ru" style="animation-delay:-3s" stroke="#a37f2a" opacity="0.5"><use href="#r2" stroke-width="6" opacity="0.22"/><g id="r2">${small}</g></g>`
  )
}

const INK = ['#171c2d', '#262e47', '#3e4a6c', '#6774a2', '#6a240c', '#b8481b', '#8a6c24']
const LAYERS = INK.length

// Own stroke font: each glyph is a few polylines in a 9 by 15 cell.
const SHAPES: Record<string, number[][]> = {
  '.': [[4, 11, 5, 11]],
  "'": [[4, 3, 4, 5]],
  '`': [[3, 3, 5, 5]],
  ',': [[5, 10, 3, 13]],
  ':': [[4, 5, 5, 5], [4, 10, 5, 10]],
  ';': [[4, 5, 5, 5], [5, 10, 3, 13]],
  '!': [[4, 3, 4, 8], [4, 11, 4, 12]],
  i: [[4, 4, 4, 5], [4, 7, 4, 12]],
  '|': [[4, 1, 4, 14]],
  l: [[3, 3, 4, 3, 4, 12]],
  I: [[2, 3, 6, 3], [4, 3, 4, 12], [2, 12, 6, 12]],
  '1': [[2, 5, 4, 3, 4, 12]],
  '[': [[6, 1, 3, 1, 3, 14, 6, 14]],
  ']': [[2, 1, 5, 1, 5, 14, 2, 14]],
  H: [[2, 3, 2, 12], [6, 3, 6, 12], [2, 7, 6, 7]],
  N: [[2, 12, 2, 3, 6, 12, 6, 3]],
  M: [[1, 12, 1, 3, 4, 8, 7, 3, 7, 12]],
  W: [[1, 3, 2, 12, 4, 7, 6, 12, 7, 3]],
  '#': [[3, 3, 3, 12], [6, 3, 6, 12], [1, 6, 8, 6], [1, 10, 8, 10]],
  '-': [[1, 8, 8, 8]],
  _: [[0, 13, 9, 13]],
  '=': [[0, 6, 9, 6], [0, 10, 9, 10]],
  '~': [[1, 8, 3, 6, 5, 9, 7, 7]],
  '/': [[1, 14, 8, 1]],
  '\\': [[1, 1, 8, 14]],
  '^': [[2, 7, 4, 3, 6, 7]],
  '"': [[3, 3, 3, 5], [5, 3, 5, 5]],
  '+': [[1, 8, 7, 8], [4, 5, 4, 11]],
  x: [[2, 6, 6, 12], [6, 6, 2, 12]],
  v: [[2, 6, 4, 12, 6, 6]],
  z: [[2, 6, 6, 6, 2, 12, 6, 12]],
  c: [[6, 6, 2, 6, 2, 12, 6, 12]],
  r: [[2, 12, 2, 6, 6, 6]],
  t: [[4, 3, 4, 12, 6, 12], [2, 6, 6, 6]],
  k: [[2, 3, 2, 12], [6, 6, 2, 9, 6, 12]],
  o: [[2, 6, 6, 6, 6, 12, 2, 12, 2, 6]],
  '%': [[1, 12, 7, 3], [2, 3, 2, 5], [6, 10, 6, 12]],
  $: [[6, 4, 2, 4, 2, 7, 6, 7, 6, 11, 2, 11], [4, 2, 4, 13]],
}
const num = (v: number): string => (v < 0 ? String(v) : ' ' + v)
type Glyph = { sx: number; sy: number; ex: number; ey: number; body: string }
const FONT: Record<string, Glyph> = {}
for (const name of Object.keys(SHAPES)) {
  const lines = SHAPES[name]!
  let body = ''
  let px = lines[0]![0]!
  let py = lines[0]![1]!
  for (const line of lines) {
    if (line[0] !== px || line[1] !== py) {
      body += `m${line[0]! - px}${num(line[1]! - py)}`
      px = line[0]!
      py = line[1]!
    }
    for (let i = 2; i < line.length; i += 2) {
      const dx = line[i]! - px
      const dy = line[i + 1]! - py
      body += dy === 0 ? `h${dx}` : dx === 0 ? `v${dy}` : `l${dx}${num(dy)}`
      px = line[i]!
      py = line[i + 1]!
    }
  }
  FONT[name] = { sx: lines[0]![0]!, sy: lines[0]![1]!, ex: px, ey: py, body }
}

const cave = (): string => {
  const out: string[] = INK.map(() => 'M0 0')
  const penX: number[] = INK.map(() => 0)
  const penY: number[] = INK.map(() => 0)
  const bands: string[] = INK.map(() => '')
  const flush = (): void => {
    for (let k = 0; k < LAYERS; k++) {
      if (out[k] !== 'M0 0') {
        bands[k] += `<path d="${out[k]}"/>`
      }
      out[k] = 'M0 0'
      penX[k] = 0
      penY[k] = 0
    }
  }
  for (let row = 0; row < ROWS; row++) {
    if (row % 6 === 0) {
      flush()
    }
    for (let col = 0; col < COLS; col++) {
      const x = col * CW + CW / 2
      const y = row * CH + CH / 2
      const left = stone(x - 5, y)
      const right = stone(x + 5, y)
      const up = stone(x, y - 5)
      const down = stone(x, y + 5)
      const here = stone(x, y)
      const r1 = hash(col, row)
      const r2 = hash(col + 977, row + 131)
      const glow = ember(x, y)
      const top = Math.max(here, left, right, up, down)
      let glyph = ''
      let layer = 0
      if (top === 0) {
        const g = glow + (r1 - 0.5) * 0.08
        if (g > 0.05 && (g > 0.13 || r2 > 0.45)) {
          glyph = pick(RAMP_EMBER, g, 0.46, r2)
          layer = g > 0.25 ? 5 : 4
        } else if (noise(x / 90, y / 60) > 0.6 && r1 > 0.72) {
          glyph = ".`'"[Math.floor(r2 * 3)]!
        }
      } else {
        const gx = right - left
        const gy = down - up
        const ax = Math.abs(gx)
        const ay = Math.abs(gy)
        if (ax + ay > 0.07) {
          if (ax > 2.4 * ay) {
            glyph = top > 0.45 ? (gx > 0 ? '[' : ']') : ax < 0.12 ? '!' : '|'
          } else if (ay > 2.4 * ax) {
            glyph = top > 0.55 ? '=' : gy > 0 ? '_' : '-'
          } else if (ax + ay < 0.16) {
            glyph = gx * gy > 0 ? ',' : '`'
          } else {
            glyph = gx * gy > 0 ? '/' : '\\'
          }
        } else if (here >= 0.05) {
          const tex = 0.7 + 0.6 * noise(x / 38, y / 38)
          let v = here * tex + (r1 - 0.5) * 0.05
          if (mat === PILLAR) {
            v *= 0.72 + 0.28 * Math.cos(across * Math.PI * 8)
            glyph = pick(RAMP_PILLAR, v, 0.5, r2)
          } else if (mat === DECK) {
            glyph = r2 > 0.85 ? '#' : '='
          } else if (mat === BRICK && v > 0.1) {
            glyph = (col + (row & 1) * 2) % 4 === 0 ? '|' : r2 > 0.9 ? '.' : '_'
          } else {
            glyph = pick(RAMP_ROCK, v, 0.34, r2)
          }
          if (mat !== DECK && mat !== BRICK && Math.abs(noise(x / 70 + 9, y / 45 + 3) - 0.5) < 0.012) {
            glyph = '~-'[Math.floor(r2 * 2)]!
            layer = 6
          }
        }
        if (glyph !== '' && layer === 0) {
          const lit = top + (r1 - 0.5) * 0.07
          layer = lit < 0.17 ? 0 : lit < 0.3 ? 1 : lit < 0.46 ? 2 : 3
          if (glow > 0.2 && layer < 2) {
            layer = glow > 0.32 ? 5 : 4
          }
        }
      }
      const f = FONT[glyph]
      if (f !== undefined) {
        const ax = col * CW + f.sx
        const ay = row * CH + f.sy
        out[layer] += `m${ax - penX[layer]!}${num(ay - penY[layer]!)}` + f.body
        penX[layer] = col * CW + f.ex
        penY[layer] = row * CH + f.ey
      }
    }
  }
  flush()
  let all = ''
  for (let k = 0; k < LAYERS; k++) {
    all +=
      k < 4
        ? `<g stroke="${INK[k]}">${bands[k]}</g>`
        : `<g${k < 6 ? ' class="em"' : ''} stroke="${INK[k]}"><use href="#w${k}" stroke-width="5.5" opacity="0.2"/><g id="w${k}">${bands[k]}</g></g>`
  }
  return all
}

const sparks = (): string => {
  let out = ''
  for (let i = 0; i < 18; i++) {
    const col = 20 + Math.floor(rnd() * 138)
    const row = 20 + Math.floor(rnd() * 32)
    const f = FONT['+.:'[i % 3]!]!
    out +=
      `<g class="sp" style="animation-delay:-${i % 7}s" opacity="0.5"><circle cx="${col * CW + 4}" cy="${row * CH + 8}" r="8" fill="url(#lamp)" stroke="none"/>` +
      `<path d="M${col * CW + f.sx} ${row * CH + f.sy}${f.body}" stroke="#e8c35c"/></g>`
  }
  return out
}

// Pixel sprites: one string for each row, the feet on the last row, each letter
// a color of the walker's own palette.
type Palette = Record<string, string>
const sprite = (rows: readonly string[], left: number, palette: Palette): string => {
  let out = ''
  for (const key of Object.keys(palette)) {
    let d = ''
    rows.forEach((line, r) => {
      for (let c = 0; c < line.length; c++) {
        if (line[c] === key) {
          d += `M${left + c * PX} ${(r - rows.length) * PX}h${PX}v${PX}h-${PX}z`
        }
      }
    })
    if (d !== '') {
      out += `<path d="${d}" fill="${palette[key]}"/>`
    }
  }
  return out
}

const SKIN = '#edbd94'
const CLOAK = '#56924a'
const CLOAK_SHADE = '#3d6f38'
const TROUSERS = '#8a5c34'

// The tall one: grey pointed hat and robe, white beard, a hand on the staff.
const TALL = [
  '...H....',
  '...H....',
  '..HHH...',
  'HHHHHHH.',
  '..GGF...',
  '..GWW...',
  '.GGWWG..',
  '.GGWGGGF',
  '.GDGGG..',
  '.GDGGG..',
  '.GDGGG..',
  'GGDGGG..',
  'GGDGGGG.',
  'GGGGGGG.',
]
const TALL_INK: Palette = { H: '#7f8aa3', G: '#a3a8b2', D: '#7f848f', W: '#f4f3ec', F: SKIN }
const STAFF = ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S']
const STAFF_INK: Palette = { S: '#a17a44' }

// The small ones: hair, a face, a green cloak, a hand, trousers and bare feet.
const PLAIN = ['.HH..', '.HF..', 'CCCC.', 'cCVCF', 'cCVC.', '.PP..', '.P.P.', '.F.F.']
const BEARER = ['.HH..', '.HF..', 'CCCC.', 'cCRCF', 'cCVC.', '.PP..', '.P.P.', '.F.F.']
const LADEN = ['..HH..', '..HF..', 'KKCCC.', 'KKCVCF', 'NKCVC.', '..PP..', '..P.P.', '..F.F.']
const SCARFED = ['.HH..', '.HF..', 'CSSC.', 'cCVCF', 'cCVC.', '.PP..', '.P.P.', '.F.F.']
const small = (hair: string, vest: string, extra: Palette): Palette => ({
  H: hair,
  F: SKIN,
  C: CLOAK,
  c: CLOAK_SHADE,
  V: vest,
  P: TROUSERS,
  ...extra,
})

const walker = (x: number, delay: number, body: string): string =>
  `<g transform="translate(${x} 0)"><g class="b" style="animation-delay:-${delay}s">${body}</g></g>`

const company = (): string =>
  `<g transform="translate(360 ${DECK_TOP})"><g class="co">` +
  '<ellipse class="lamp" cx="20" cy="-40" rx="170" ry="110" fill="url(#lamp)" opacity="0.8"/>' +
  `<path d="M-140 2h216v${PX}h-216z" fill="#d4a83a" opacity="0.3"/>` +
  walker(0, 0, sprite(TALL, -12, TALL_INK) + sprite(STAFF, 20, STAFF_INK)) +
  // dark hair, a maroon waistcoat and a gold point on the chest
  walker(-44, 0.3, sprite(BEARER, 0, small('#6e4526', '#9a3530', { R: '#ffd75a' }))) +
  // sandy hair, a big pack with a pan
  walker(-72, 0.6, sprite(LADEN, -8, small('#d9a04a', '#dccda4', { K: '#94683a', N: '#bfc3cc' }))) +
  walker(-100, 0.15, sprite(PLAIN, 0, small('#b07a3c', '#dcb640', {}))) +
  walker(-128, 0.45, sprite(SCARFED, 0, small('#96643a', '#6f8fb0', { S: '#8fb4da' }))) +
  `<path class="lamp" d="M16 -68h${PX * 3}v${PX * 3}h-${PX * 3}z" fill="#ffe9a8" opacity="0.5"/>` +
  `<path d="M20 -64h${PX}v${PX}h-${PX}z" fill="#fffbe8"/>` +
  '</g></g>'

const STYLE =
  '@keyframes march{0%{transform:translateX(0);animation-timing-function:steps(50)}24%{transform:translateX(200px);animation-timing-function:steps(120)}43%{transform:translateX(680px);animation-timing-function:steps(100)}92%,100%{transform:translateX(1080px)}}' +
  '@keyframes fade{0%{opacity:0;animation-timing-function:steps(4)}2%{opacity:1}90%{opacity:1;animation-timing-function:steps(4)}92%,100%{opacity:0}}' +
  '@keyframes hop{0%{transform:translateY(0)}50%,100%{transform:translateY(-4px)}}' +
  '@keyframes glow{from{opacity:.4}to{opacity:.95}}' +
  '@keyframes twinkle{from{opacity:.08}to{opacity:.7}}' +
  '.co{animation:march 124s linear infinite,fade 124s linear infinite}' +
  '.b{animation:hop .9s steps(1) infinite}' +
  '.ru{animation:glow 9s steps(7) infinite alternate}' +
  '.lamp{animation:glow 5s steps(5) infinite alternate}' +
  '.em{animation:glow 15s steps(9) infinite alternate}' +
  '.sp{animation:twinkle 7s steps(5) infinite alternate}'

const DEFS =
  '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0c14"/><stop offset="0.45" stop-color="#06070c"/><stop offset="1" stop-color="#020203"/></linearGradient>' +
  '<radialGradient id="haze" cx="0.5" cy="0.28" r="0.6"><stop offset="0" stop-color="#1b2540" stop-opacity="0.4"/><stop offset="1" stop-color="#1b2540" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="ember" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#8a2a0a" stop-opacity="0.3"/><stop offset="1" stop-color="#8a2a0a" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="lamp" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffe9a8" stop-opacity="0.5"/><stop offset="0.4" stop-color="#d4a83a" stop-opacity="0.15"/><stop offset="1" stop-color="#d4a83a" stop-opacity="0"/></radialGradient>'

export const SCENE =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
  `<style>${STYLE}</style><defs>${DEFS}</defs>` +
  `<rect width="${W}" height="${H}" fill="url(#sky)"/>` +
  `<rect width="${W}" height="${H}" fill="url(#haze)"/>` +
  `<ellipse cx="${W / 2}" cy="${H + 30}" rx="800" ry="320" fill="url(#ember)"/>` +
  `<g fill="none" stroke-width="1.4" stroke-linejoin="round">${cave()}${sparks()}</g>` +
  `<g fill="none" stroke-width="1.5" stroke-linecap="square">${runes()}</g>` +
  company() +
  '</svg>'
