declare const sign: {
    /**
     * Generates a cryptographically random signature as a hexadecimal string.
     * @param bytesLength - Length of the signature in bytes (default 16).
     * @returns Hexadecimal string of 2 * bytesLength characters.
     */
    generate: (bytesLength?: number) => string;
    /**
     * Derives a signature from an identifier: the same identifier always gives the same signature.
     * @param id - Identifier (user name, account id); numbers are converted to strings.
     * @returns hash32 of the identifier as a hexadecimal string.
     */
    from: (id: string | number | bigint) => string;
    /**
     * Checks if the given string is a valid hexadecimal signature.
     * @param signature - Signature to validate.
     * @returns true if the signature is a non-empty hexadecimal string, otherwise false.
     */
    check: (signature: string) => boolean;
    /**
     * Computes a uniform 32-bit hash: MurmurHash3 x86_32 (seed 0) over the string's UTF-16LE code units.
     * Use it to select or distribute by key (rendezvous hashing, sharding, bucketing).
     * @param input - String to hash.
     * @returns Unsigned 32-bit integer in [0, 2^32).
     */
    hash32: (input: string) => number;
    /**
     * Maps the signature to a deterministic integer: the first value of getIntFn(signature, max).
     * @param signature - Source signature (any string).
     * @param max - Maximum value, 0 <= max < 2^32 (fractions are floored), otherwise RangeError.
     * @returns Integer from 0 to max.
     */
    getMod: (signature: string, max: number) => number;
    /**
     * Returns a deterministic pseudo-random number generator seeded by the signature
     * (splitmix32: period 2^32, every 32-bit value appears once per period).
     * @param signature - Source signature (any string).
     * @returns Function that returns a pseudo-random number in [0, 1).
     */
    getMatRandomFn: (signature: string) => (() => number);
    /**
     * Returns a deterministic integer generator seeded by the signature.
     * @param signature - Source signature (any string).
     * @param max - Maximum value, 0 <= max < 2^32 (fractions are floored, default 1), otherwise RangeError.
     * @returns Function that returns an integer from 0 to max.
     */
    getIntFn: (signature: string, max?: number) => (() => number);
};
export default sign;
