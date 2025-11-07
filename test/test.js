import sign from '../dist/sign.js'

const assert = (condition, message) => {
    if (!condition) throw new Error(`❌ ${message}`)
    console.log(`✓ ${message}`)
}

console.log('\n🧪 Testing sign module\n')

// Test generate()
console.log('generate():')
const sig1 = sign.generate()
const sig2 = sign.generate(32)
assert(sig1.length === 32, 'Default generates 32 hex chars (16 bytes)')
assert(sig2.length === 64, 'Custom length generates 64 hex chars (32 bytes)')
assert(sig1 !== sig2, 'Each call generates unique signature')
assert(/^[0-9a-f]+$/.test(sig1), 'Output is valid hexadecimal')

// Test check()
console.log('\ncheck():')
const validSig = 'a1ace80f9fabed1bc4b2d28bd5081afc'
assert(sign.check(validSig) === true, 'Valid signature passes')
assert(sign.check('invalid') === false, 'Invalid signature fails')
assert(sign.check('') === false, 'Empty string fails')
assert(sign.check('gg12') === false, 'Non-hex chars fail')

// Test getMod()
console.log('\ngetMod():')
const mod1 = sign.getMod(validSig, 100)
const mod2 = sign.getMod(validSig, 100)
assert(mod1 === mod2, 'Same inputs produce same result')
assert(mod1 >= 0 && mod1 <= 100, 'Result is within range [0, max]')
assert(Number.isInteger(mod1), 'Result is an integer')

// Test sha()
console.log('\nsha():')
const hash1 = sign.sha('test')
const hash2 = sign.sha('test')
const hash3 = sign.sha('different')
assert(hash1 === hash2, 'Same input produces same hash')
assert(hash1 !== hash3, 'Different inputs produce different hashes')
assert(/^[0-9a-f]+$/.test(hash1), 'Hash is valid hexadecimal')

// Test getIntFn()
console.log('\ngetIntFn():')
const intFn = sign.getIntFn(validSig, 100)
const int1 = intFn()
const int2 = intFn()
assert(Number.isInteger(int1), 'Returns integer')
assert(int1 >= 0 && int1 <= 100, 'Result is within range')
assert(int1 !== int2, 'Consecutive calls return different values')

// Test determinism
const intFn2 = sign.getIntFn(validSig, 100)
const int3 = intFn2()
assert(int1 === int3, 'Same signature produces same sequence')

// Test getMatRandomFn()
console.log('\ngetMatRandomFn():')
const randFn = sign.getMatRandomFn(validSig)
const rand1 = randFn()
const rand2 = randFn()
assert(typeof rand1 === 'number', 'Returns number')
assert(rand1 >= 0 && rand1 <= 1, 'Result is between 0 and 1')
assert(rand1 !== rand2, 'Consecutive calls return different values')

// Test determinism
const randFn2 = sign.getMatRandomFn(validSig)
const rand3 = randFn2()
assert(rand1 === rand3, 'Same signature produces same sequence')

console.log('\n✅ All tests passed!\n')
