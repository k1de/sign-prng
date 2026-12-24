# sign-prng

Random hex signatures, reproducible random sequences seeded by them, and a uniform 32-bit hash for selection by key.

No dependencies, no BigInt. Methods use no imports or outer-scope variables and call each other only via `sign.*`, so they keep working after `toString()` + `eval` when rebuilt as an object named `sign`.

```bash
npm install sign-prng
```

## API

| Method | Returns |
| --- | --- |
| `generate(bytesLength = 16)` | Cryptographically random hex signature (`crypto.getRandomValues`) |
| `from(id)` | Signature of an identifier (string, number or bigint): the same `id` always gives the same hex signature, `hash32(String(id))` in hex |
| `check(signature)` | `true` for a non-empty hex string (any case) |
| `hash32(input)` | Uniform unsigned 32-bit hash: MurmurHash3 x86_32 over UTF-16 code units |
| `getMod(signature, max)` | Deterministic integer from 0 to `max` (the first value of `getIntFn`) |
| `getMatRandomFn(signature)` | Deterministic generator of numbers in [0, 1) (splitmix32, period 2³²) |
| `getIntFn(signature, max = 1)` | Deterministic generator of integers from 0 to `max` |

`signature` is any string; `max` is a number in [0, 2³²) (fractions are floored), otherwise `RangeError`. The same signature always gives the same results.

```javascript
import sign from 'sign-prng'

const signature = '3a56b77b838576747087ec8286086a83'

sign.generate() // => random, e.g. "3a56b77b838576747087ec8286086a83"
sign.from('user-1') // => "90d68650"
sign.check(signature) // => true
sign.hash32('cat') // => 974185772
sign.getMod(signature, 100) // => 42

const random = sign.getMatRandomFn(signature)
random() // => 0.4226745970081538
random() // => 0.5883715345989913

const getInt = sign.getIntFn(signature, 100)
getInt() // => 42
getInt() // => 59
```

## Selection by key

`hash32` is uniform across all 32 bits, even for keys that differ only in the last character. Use it whenever a hash decides something: picking from a pool, sharding, bucketing. Rendezvous hashing:

```javascript
const pick = (signature, options) => {
    let best
    let max = -1
    for (const option of options) {
        const weight = sign.hash32(`${signature}:${option}`)
        if (weight > max) [max, best] = [weight, option]
    }
    return best
}

pick(signature, ['cat', 'dog', 'fox']) // => "cat"
pick(signature, ['cat', 'dog', 'fox', 'owl']) // => "cat" (adding an option moves only ~1/n of signatures)
```

## License

ISC
