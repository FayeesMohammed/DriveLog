import crypto from 'node:crypto';
const BREACHED_PASSWORD_DENYLIST = new Set([
    'password123',
    '1234567890',
    'qwerty12345',
    'drivelog123',
    'letmein1234',
    'admin123456',
    'welcome1234',
]);
export class PasswordPolicyError extends Error {
    constructor(message) {
        super(message);
        this.name = 'PasswordPolicyError';
    }
}
export class PasswordService {
    validatePassword(password) {
        if (password.length < 10) {
            throw new PasswordPolicyError('Password must be at least 10 characters long');
        }
        if (BREACHED_PASSWORD_DENYLIST.has(password.toLowerCase())) {
            throw new PasswordPolicyError('Password is in the breached/common password denylist');
        }
    }
    hashPassword(password) {
        this.validatePassword(password);
        const salt = crypto.randomBytes(16).toString('hex');
        const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
        return `scrypt$16384$${salt}$${derived}`;
    }
    verifyPassword(password, storedHash) {
        const parts = storedHash.split('$');
        if (parts.length === 4 && parts[0] === 'scrypt') {
            const [, costStr, salt, expectedHex] = parts;
            const N = Number(costStr);
            const derived = crypto.scryptSync(password, salt, 64, { N, r: 8, p: 1 });
            const expected = Buffer.from(expectedHex, 'hex');
            const valid = derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
            return { valid, needsRehash: N < 16384 };
        }
        // Legacy SHA-256 fallback for migration compatibility (always triggers rehash on login)
        if (storedHash.startsWith('legacy_sha256$')) {
            const expected = storedHash.slice('legacy_sha256$'.length);
            const actual = crypto.createHash('sha256').update(password).digest('hex');
            const valid = crypto.timingSafeEqual(Buffer.from(actual), Buffer.from(expected));
            return { valid, needsRehash: valid };
        }
        return { valid: false, needsRehash: false };
    }
}
//# sourceMappingURL=password.service.js.map