export declare class PasswordPolicyError extends Error {
    constructor(message: string);
}
export declare class PasswordService {
    validatePassword(password: string): void;
    hashPassword(password: string): string;
    verifyPassword(password: string, storedHash: string): {
        valid: boolean;
        needsRehash: boolean;
    };
}
//# sourceMappingURL=password.service.d.ts.map