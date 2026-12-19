import { IAuditLogService, IFileStorageService, SchoolOperationContext, SignedUrlResult, StoredFileMetadata, UploadFileInput } from '@driveflow/contracts';
export declare class FileValidationError extends Error {
    constructor(message: string);
}
export interface MalwareScannerHook {
    scan(content: Uint8Array, filename: string): Promise<'CLEAN' | 'QUARANTINED'>;
}
export declare function sniffContentType(bytes: Uint8Array): string;
export declare class PrivateFileStorageService implements IFileStorageService {
    private readonly auditLog;
    private readonly signingSecret;
    private readonly maxBytes;
    private readonly malwareScanner;
    private readonly files;
    constructor(auditLog: IAuditLogService, signingSecret?: string, maxBytes?: number, malwareScanner?: MalwareScannerHook);
    uploadPrivateFile(ctx: SchoolOperationContext, input: UploadFileInput): Promise<StoredFileMetadata>;
    getSignedDownloadUrl(ctx: SchoolOperationContext, fileId: string, ttlSeconds?: number): Promise<SignedUrlResult>;
    verifySignedUrl(storageKey: string, expiresEpoch: number, sig: string, nowEpoch?: number): boolean;
    deletePrivateFile(ctx: SchoolOperationContext, fileId: string, reason: string): Promise<void>;
}
//# sourceMappingURL=file-storage.service.d.ts.map