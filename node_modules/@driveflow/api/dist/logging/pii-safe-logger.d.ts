export declare function redactString(input: string): string;
export declare function redactValue(value: unknown, keyHint?: string): unknown;
export interface LogEntry {
    readonly level: 'INFO' | 'WARN' | 'ERROR';
    readonly message: string;
    readonly correlationId: string;
    readonly schoolId?: string | null;
    readonly branchId?: string | null;
    readonly timestamp: string;
    readonly metadata?: Record<string, unknown>;
}
export declare class PiiSafeLogger {
    private readonly sink;
    constructor(sink?: (entry: LogEntry) => void);
    log(level: 'INFO' | 'WARN' | 'ERROR', message: string, context: {
        correlationId: string;
        schoolId?: string | null;
        branchId?: string | null;
        metadata?: Record<string, unknown>;
    }): LogEntry;
}
//# sourceMappingURL=pii-safe-logger.d.ts.map