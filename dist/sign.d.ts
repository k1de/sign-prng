declare const sign: {
    /**
     * Generates a random signature as a hexadecimal string of specified length.
     * @param bytesLength - Length of the generated signature in bytes (default 16).
     * @returns Generated signature as a string.
     */
    generate: (bytesLength?: number) => string;
    /**
     * Checks if the given string is a valid hexadecimal signature.
     * @param signature - Signature to validate.
     * @returns true if the signature is valid, otherwise false.
     */
    check: (signature: string) => boolean;
    /**
     * Returns a function that generates pseudo-random numbers based on the given signature.
     * @param signature - Source signature for generating pseudo-random numbers.
     * @returns Function that returns a pseudo-random number between 0 and 1.
     */
    getMatRandomFn: (signature: string) => (() => number);
    /**
     * Returns a function that generates an integer based on the given signature and maximum value.
     * @param signature - Source signature for generating integers.
     * @param max - Maximum value for generation (default 1).
     * @returns Function that returns an integer from 0 to max.
     */
    getIntFn: (signature: string, max?: number) => (() => number);
    /**
     * Calculates the remainder of dividing the given signature by the maximum value.
     * @param signature - Signature in hexadecimal format.
     * @param max - Maximum value for calculating the remainder.
     * @returns Remainder of dividing the signature by max.
     */
    getMod: (signature: string, max: number) => number;
    /**
     * Calculates a hash of the string using a simple algorithm.
     * @param str - Input string for hashing.
     * @returns Hash of the string as a hexadecimal string.
     */
    sha: (str: string) => string;
};
export default sign;
