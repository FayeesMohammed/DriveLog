export declare class DecimalFormatError extends Error {
    constructor(message: string);
}
/**
 * Parses a decimal string (e.g. "450.00" or "12.5") into exact integer minor units (cents/paise).
 * Never uses IEEE 754 floating-point arithmetic.
 */
export declare function parseDecimalToMinor(value: string): bigint;
export declare function formatMinorToDecimal(minor: bigint): string;
//# sourceMappingURL=decimal.d.ts.map