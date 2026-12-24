import sign from '../dist/sign.js'

const assert = (condition, message) => {
    if (!condition) throw new Error(`❌ ${message}`)
    console.log(`✓ ${message}`)
}
const same = (actual, expected, message) => assert(JSON.stringify(actual) === JSON.stringify(expected), message)
const take = (fn, n) => Array.from({ length: n }, () => fn())

// Signature used in README examples: snapshots below keep README honest
const S = '3a56b77b838576747087ec8286086a83'

// Seeded PRNG (mulberry32) for test inputs: reproducible and independent of the code under test
const mulberry32 = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const rnd = mulberry32(42)
const randInt = (n) => Math.floor(rnd() * n)
const randHex = (n) => Array.from({ length: n }, () => randInt(16).toString(16)).join('')
const randStr = (n) => String.fromCharCode(...Array.from({ length: n }, () => 32 + randInt(95)))

// Chi-square over 64 buckets (values 0..63), df = 63, p = 0.001
const CHI2_CRIT = 103.442
const chi2 = (buckets) => {
    const counts = new Array(64).fill(0)
    for (const b of buckets) counts[b]++
    const expected = buckets.length / 64
    return counts.reduce((sum, o) => sum + (o - expected) ** 2 / expected, 0)
}
const uniform = (buckets, message) => {
    const x = chi2(buckets)
    assert(x < CHI2_CRIT, `${message} (χ²=${x.toFixed(1)})`)
}
const N = 64000
const signatures = Array.from({ length: 50000 }, () => randHex(32))

console.log('\n🧪 Testing sign module\n')

console.log('generate():')
assert(sign.generate().length === 32, 'Default generates 32 hex chars (16 bytes)')
assert(sign.generate(32).length === 64, 'Custom length generates 64 hex chars (32 bytes)')
assert(sign.generate(0) === '', 'Zero length gives empty string')
assert(/^[0-9a-f]+$/.test(sign.generate()), 'Output is lowercase hexadecimal')
assert(new Set(take(sign.generate, 1000)).size === 1000, 'Signatures are unique')

console.log('\nfrom():')
assert(sign.from('user-1') === '90d68650', 'README example value (stable)')
assert(sign.from(12345) === sign.from('12345') && sign.from(12345n) === sign.from('12345'), 'Number and bigint equal their string')
assert(sign.from(12345) !== sign.from(54321), 'Different numbers give different signatures')
assert(Array.from({ length: 10000 }, (_, i) => sign.from(`user-${i}`)).every(sign.check), 'Output is a valid signature')

console.log('\ncheck():')
assert(sign.check(S) && sign.check('ABCDEF'), 'Hex strings pass (any case)')
assert(['', 'invalid', 'gg12', '0x12', 'ab ', '12\n'].every((s) => !sign.check(s)), 'Empty, non-hex, prefixed, whitespace fail')

console.log('\nhash32():')
const vectors = [['', 0], ['cat', 974185772], ['dog', 3925312010], ['Привет', 1490076180], ['🐱', 957775285]]
assert(vectors.every(([s, h]) => sign.hash32(s) === h), 'Snapshot values are stable')
const sets = {
    // length >= 4 keeps inputs distinct: repeated short strings would land in the same bucket
    'random strings': Array.from({ length: N }, () => sign.hash32(randStr(4 + randInt(21)))),
    'suffix-only cat-0..cat-63999': Array.from({ length: N }, (_, i) => sign.hash32(`cat-${i}`)),
}
for (const [name, hashes] of Object.entries(sets)) {
    assert(hashes.every((h) => Number.isInteger(h) && h >= 0 && h < 2 ** 32), `Unsigned 32-bit: ${name}`)
    uniform(hashes.map((h) => h >>> 26), `Uniform high bits, ${name}`)
    uniform(hashes.map((h) => h & 63), `Uniform low bits, ${name}`)
}

// Avalanche: changing one character flips each output bit with probability ~1/2
const flips = new Array(32).fill(0)
const T = 10000
for (let t = 0; t < T; t++) {
    const s = randStr(16)
    const pos = randInt(16)
    const c = 32 + ((s.charCodeAt(pos) - 32 + 1 + randInt(94)) % 95)
    const diff = sign.hash32(s) ^ sign.hash32(s.slice(0, pos) + String.fromCharCode(c) + s.slice(pos + 1))
    for (let b = 0; b < 32; b++) flips[b] += (diff >>> b) & 1
}
const rates = flips.map((f) => f / T)
const [lo, hi] = [Math.min(...rates), Math.max(...rates)]
assert(lo > 0.45 && hi < 0.55, `Avalanche: per-bit flip rate ${lo.toFixed(3)}..${hi.toFixed(3)}`)

// Rendezvous: each option wins ~1/n of 50 000 signatures, within ±1 percentage point
const pick = (key, options) => {
    let best
    let max = -1
    for (const option of options) {
        const w = sign.hash32(`${key}:${option}`)
        if (w > max) [max, best] = [w, option]
    }
    return best
}
const pools = {
    '5 options': ['cat', 'dog', 'fox', 'owl', 'bee'],
    '14 options': ['cat', 'dog', 'fox', 'owl', 'bee', 'cow', 'pig', 'hen', 'eel', 'ant', 'bat', 'elk', 'yak', 'emu'],
    'suffix-only cat1..cat5': ['cat1', 'cat2', 'cat3', 'cat4', 'cat5'],
}
for (const [name, options] of Object.entries(pools)) {
    const wins = Object.fromEntries(options.map((o) => [o, 0]))
    for (const s of signatures) wins[pick(s, options)]++
    const dev = Math.max(...options.map((o) => Math.abs(wins[o] / signatures.length - 1 / options.length)))
    assert(dev <= 0.01, `Rendezvous ${name} (max deviation ${(dev * 100).toFixed(2)}pp)`)
}
same([pick(S, ['cat', 'dog', 'fox']), pick(S, ['cat', 'dog', 'fox', 'owl'])], ['cat', 'cat'], 'README rendezvous example')

console.log('\ngetMod():')
assert(sign.getMod(S, 100) === 42, 'README example returns 42')
const mods = signatures.map((s) => sign.getMod(s, 63))
assert(mods.every((m) => Number.isInteger(m) && m >= 0 && m <= 63), 'Integers within [0, max]')
uniform(mods, 'Uniform across signatures')
assert(signatures.every((s, i) => sign.getIntFn(s, 63)() === mods[i]), 'Equals the first value of getIntFn')

console.log('\ngetMatRandomFn():')
same(take(sign.getMatRandomFn(S), 2), [0.4226745970081538, 0.5883715345989913], 'README example values (deterministic)')
assert(take(sign.getMatRandomFn(S), N).every((r) => r >= 0 && r < 1), 'Values within [0, 1)')
// Pairs of consecutive draws (8 x 8 cells): catches sequential patterns a plain histogram misses
const random = sign.getMatRandomFn(S)
uniform(take(() => Math.floor(random() * 8) * 8 + Math.floor(random() * 8), N), 'Uniform consecutive pairs')

console.log('\ngetIntFn():')
same(take(sign.getIntFn(S, 100), 3), [42, 59, 63], 'README example values (deterministic)')
same(take(sign.getIntFn(S), 8), [0, 1, 1, 1, 1, 1, 0, 1], 'Default max = 1')
same([take(sign.getIntFn(S, 100.9), 3), take(sign.getIntFn(S, '100'), 3)], [[42, 59, 63], [42, 59, 63]], 'Fractional or string max is floored')
const rangeError = (fn) => {
    try {
        fn()
    } catch (e) {
        return e instanceof RangeError
    }
    return false
}
assert(
    [-1, -0.5, 2 ** 32, Infinity, NaN, 'abc'].every((m) => rangeError(() => sign.getIntFn(S, m)) && rangeError(() => sign.getMod(S, m))),
    'Invalid max throws RangeError in getIntFn and getMod'
)
assert(
    sign.getMod(S, 0) === 0 && sign.getMod(S, -0) === 0 && sign.getMod(S, 2 ** 32 - 0.5) === sign.getMod(S, 2 ** 32 - 1),
    'Boundary max -0, 0, 2^32 - 0.5 and 2^32 - 1 accepted'
)
const ints = take(sign.getIntFn(S, 100), 10000)
assert(ints.every((n) => Number.isInteger(n) && n >= 0 && n <= 100), 'Integers within [0, max]')
assert(Math.min(...ints) === 0 && Math.max(...ints) === 100, 'Both bounds are reachable')
uniform(take(sign.getIntFn(S, 63), N), 'Uniform sequence')

console.log('\ntoString() + eval:')
const hash32Copy = (0, eval)(`(${sign.hash32})`)
assert(vectors.every(([s, h]) => hash32Copy(s) === h), 'hash32 works standalone')
const source = Object.entries(sign).map(([name, fn]) => `${name}: ${fn}`).join(',\n')
const copy = new Function(`const sign = {${source}}\nreturn sign`)()
same(
    [copy.generate().length, copy.from('user-1'), copy.check(S), copy.getMod(S, 100), take(copy.getIntFn(S, 100), 3), copy.getMatRandomFn(S)()],
    [32, '90d68650', true, 42, [42, 59, 63], 0.4226745970081538],
    'All methods rebuilt from strings work without the module'
)

console.log('\n✅ All tests passed!\n')
