const sign = {

    /**
     * Generates a random signature as a hexadecimal string of specified length.
     * @param bytesLength - Length of the generated signature in bytes (default 16).
     * @returns Generated signature as a string.
     */
    generate: (bytesLength: number = 16): string => {
        const buf = new Uint8Array(bytesLength)
        for (let i = 0; i < buf.length; i++) {
            buf[i] = Math.floor(Math.random() * 256)
        }
        return Array.from(buf)
            .map((byte) => byte.toString(16).padStart(2, '0'))
            .join('')
    },

    /**
     * Checks if the given string is a valid hexadecimal signature.
     * @param signature - Signature to validate.
     * @returns true if the signature is valid, otherwise false.
     */
    check: (signature: string): boolean => {
        try {
            BigInt('0x' + signature)
            return true
        } catch (e) {
            return false
        }
    },

    /**
     * Returns a function that generates pseudo-random numbers based on the given signature.
     * @param signature - Source signature for generating pseudo-random numbers.
     * @returns Function that returns a pseudo-random number between 0 and 1.
     */
    getMatRandomFn: (signature: string): (() => number) => {
        let signMem = signature
        const max = 2580

        const randomEmu = (seed: number) => {
            const a = 1664525
            const c = 1013904223
            const m = Math.pow(2, 32)
            seed = (a * seed + c) % m
            return seed / m
        }

        return () => {
            signMem = sign.sha(signMem)
            const seed = sign.getMod(signMem, max)
            return randomEmu(seed)
        }
    },

    /**
     * Returns a function that generates an integer based on the given signature and maximum value.
     * @param signature - Source signature for generating integers.
     * @param max - Maximum value for generation (default 1).
     * @returns Function that returns an integer from 0 to max.
     */
    getIntFn: (signature: string, max: number = 1): (() => number) => {
        let signMem = signature

        return () => {
            signMem = sign.sha(signMem)
            return sign.getMod(signMem, max)
        }
    },

    /**
     * Calculates the remainder of dividing the given signature by the maximum value.
     * @param signature - Signature in hexadecimal format.
     * @param max - Maximum value for calculating the remainder.
     * @returns Remainder of dividing the signature by max.
     */
    getMod: (signature: string, max: number): number => {
        max = parseInt(max.toString())
        const bnSignature = BigInt('0x' + signature)
        const bnDivisor = BigInt(max + 1)
        return Number(bnSignature % bnDivisor)
    },

    /**
     * Calculates a hash of the string using a simple algorithm.
     * @param str - Input string for hashing.
     * @returns Hash of the string as a hexadecimal string.
     */
    sha: (str: string): string => {
        let hash = 0
        for (let i = 0; i < str.length; i++) {
            hash = str.charCodeAt(i) + (hash << 6) + (hash << 16) - hash
        }
        return Math.abs(hash).toString(16)
    }
}

export default sign
