import crypto from 'node:crypto';
import {
  AuditAction,
  IAuditLogService,
  IFileStorageService,
  SchoolOperationContext,
  SignedUrlResult,
  StoredFileMetadata,
  UploadFileInput,
} from '@driveflow/contracts';
import {
  assertSchoolContext,
  TenantAuthorizationError,
} from '../tenant/tenant-context.service.js';

export class FileValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FileValidationError';
  }
}

export interface MalwareScannerHook {
  scan(content: Uint8Array, filename: string): Promise<'CLEAN' | 'QUARANTINED'>;
}

const ALLOWED_EXTENSIONS = new Set(['pdf', 'png', 'jpg', 'jpeg', 'webp']);
const DEFAULT_MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export function sniffContentType(bytes: Uint8Array): string {
  if (bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    return 'application/pdf';
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'image/png';
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return 'application/octet-stream';
}

export class PrivateFileStorageService implements IFileStorageService {
  private readonly files = new Map<string, StoredFileMetadata & { content: Uint8Array }>();

  constructor(
    private readonly auditLog: IAuditLogService,
    private readonly signingSecret: string = 'dev-signing-secret',
    private readonly maxBytes: number = DEFAULT_MAX_BYTES,
    private readonly malwareScanner: MalwareScannerHook = {
      scan: async () => 'CLEAN',
    },
  ) {}

  async uploadPrivateFile(
    ctx: SchoolOperationContext,
    input: UploadFileInput,
  ): Promise<StoredFileMetadata> {
    assertSchoolContext(ctx);
    if (input.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Upload schoolId does not match context');
    }
    if (input.content.byteLength === 0 || input.content.byteLength > this.maxBytes) {
      throw new FileValidationError(
        `File size ${input.content.byteLength} exceeds allowed limit (${this.maxBytes} bytes)`,
      );
    }

    const ext = input.originalFilename.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      throw new FileValidationError(`Disallowed file extension: .${ext}`);
    }

    const detectedContentType = sniffContentType(input.content);
    if (detectedContentType === 'application/octet-stream') {
      throw new FileValidationError('Unable to verify allowed file magic bytes');
    }

    const scanStatus = await this.malwareScanner.scan(
      input.content,
      input.originalFilename,
    );
    if (scanStatus === 'QUARANTINED') {
      throw new FileValidationError('File failed malware scan');
    }

    const fileId = `file_${crypto.randomUUID()}`;
    const storageKey = `schools/${ctx.schoolId}/${input.branchId ?? 'school-wide'}/${fileId}`;
    const metadata: StoredFileMetadata = {
      fileId,
      schoolId: ctx.schoolId,
      storageKey,
      detectedContentType,
      sizeBytes: input.content.byteLength,
      scanStatus,
      createdAt: new Date().toISOString(),
    };

    this.files.set(fileId, { ...metadata, content: input.content });

    await this.auditLog.record({
      ctx,
      action: AuditAction.FILE_UPLOADED,
      entityType: 'StoredFile',
      entityId: fileId,
      afterMetadata: {
        detectedContentType,
        sizeBytes: metadata.sizeBytes,
        scanStatus,
      },
    });

    return metadata;
  }

  async getSignedDownloadUrl(
    ctx: SchoolOperationContext,
    fileId: string,
    ttlSeconds: number = 300,
  ): Promise<SignedUrlResult> {
    assertSchoolContext(ctx);
    const file = this.files.get(fileId);
    if (!file || file.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('File not found or cross-school access denied');
    }
    const clampedTtl = Math.min(Math.max(ttlSeconds, 30), 900);
    const expiresEpoch = Math.floor(Date.now() / 1000) + clampedTtl;
    const payload = `${file.storageKey}:${expiresEpoch}`;
    const sig = crypto
      .createHmac('sha256', this.signingSecret)
      .update(payload)
      .digest('hex');

    await this.auditLog.record({
      ctx,
      action: AuditAction.FILE_ACCESSED,
      entityType: 'StoredFile',
      entityId: fileId,
      afterMetadata: { expiresEpoch },
    });

    return {
      url: `https://storage.drivelog.internal/${file.storageKey}?expires=${expiresEpoch}&sig=${sig}`,
      expiresAt: new Date(expiresEpoch * 1000).toISOString(),
    };
  }

  verifySignedUrl(storageKey: string, expiresEpoch: number, sig: string, nowEpoch: number = Math.floor(Date.now() / 1000)): boolean {
    if (nowEpoch > expiresEpoch) {
      return false;
    }
    const expected = crypto
      .createHmac('sha256', this.signingSecret)
      .update(`${storageKey}:${expiresEpoch}`)
      .digest('hex');
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  }

  async deletePrivateFile(
    ctx: SchoolOperationContext,
    fileId: string,
    reason: string,
  ): Promise<void> {
    assertSchoolContext(ctx);
    const file = this.files.get(fileId);
    if (!file || file.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('File not found or cross-school delete denied');
    }
    this.files.delete(fileId);
    await this.auditLog.record({
      ctx,
      action: AuditAction.FILE_DELETED,
      entityType: 'StoredFile',
      entityId: fileId,
      reason,
    });
  }
}
