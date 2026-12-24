const sign = {
    /**
     * Generates a cryptographically random signature as a hexadecimal string.
     * @param bytesLength - Length of the signature in bytes (default 16).
     * @returns Hexadecimal string of 2 * bytesLength characters.
     */
    generate: (bytesLength = 16) => {
        const bytes = crypto.getRandomValues(new Uint8Array(bytesLength));
        return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    },
    /**
     * Derives a signature from an identifier: the same identifier always gives the same signature.
     * @param id - Identifier (user name, account id); numbers are converted to strings.
     * @returns hash32 of the identifier as a hexadecimal string.
     */
    from: (id) => sign.hash32(String(id)).toString(16),
    /**
     * Checks if the given string is a valid hexadecimal signature.
     * @param signature - Signature to validate.
     * @returns true if the signature is a non-empty hexadecimal string, otherwise false.
     */
    check: (signature) => /^[0-9a-f]+$/i.test(signature),
    /**
     * Computes a uniform 32-bit hash: MurmurHash3 x86_32 (seed 0) over the string's UTF-16LE code units.
     * Use it to select or distribute by key (rendezvous hashing, sharding, bucketing).
     * @param input - String to hash.
     * @returns Unsigned 32-bit integer in [0, 2^32).
     */
    hash32: (input) => {
        const len = input.length;
        let h = 0;
        let i = 0;
        let k;
        for (; i + 1 < len; i += 2) {
            k = input.charCodeAt(i) | (input.charCodeAt(i + 1) << 16);
            k = Math.imul(k, 0xcc9e2d51);
            k = Math.imul((k << 15) | (k >>> 17), 0x1b873593);
            h ^= k;
            h = (h << 13) | (h >>> 19);
            h = (Math.imul(h, 5) + 0xe6546b64) | 0;
        }
        if (len & 1) {
            k = Math.imul(input.charCodeAt(i), 0xcc9e2d51);
            h ^= Math.imul((k << 15) | (k >>> 17), 0x1b873593);
        }
        h ^= len * 2;
        h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
        h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
        return (h ^ (h >>> 16)) >>> 0;
    },
    /**
     * Maps the signature to a deterministic integer: the first value of getIntFn(signature, max).
     * @param signature - Source signature (any string).
     * @param max - Maximum value, 0 <= max < 2^32 (fractions are floored), otherwise RangeError.
     * @returns Integer from 0 to max.
     */
    getMod: (signature, max) => sign.getIntFn(signature, max)(),
    /**
     * Returns a deterministic pseudo-random number generator seeded by the signature
     * (splitmix32: period 2^32, every 32-bit value appears once per period).
     * @param signature - Source signature (any string).
     * @returns Function that returns a pseudo-random number in [0, 1).
     */
    getMatRandomFn: (signature) => {
        let state = sign.hash32(signature);
        return () => {
            state = (state + 0x9e3779b9) | 0;
            let z = Math.imul(state ^ (state >>> 16), 0x85ebca6b);
            z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
            return ((z ^ (z >>> 16)) >>> 0) / 4294967296;
        };
    },
    /**
     * Returns a deterministic integer generator seeded by the signature.
     * @param signature - Source signature (any string).
     * @param max - Maximum value, 0 <= max < 2^32 (fractions are floored, default 1), otherwise RangeError.
     * @returns Function that returns an integer from 0 to max.
     */
    getIntFn: (signature, max = 1) => {
        const range = Math.floor(max) + 1;
        if (!(range >= 1 && range <= 4294967296))
            throw new RangeError('max must be in [0, 2^32)');
        const random = sign.getMatRandomFn(signature);
        return () => Math.floor(random() * range);
    }
};
export default sign;
