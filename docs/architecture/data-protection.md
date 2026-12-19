# Data Protection Baseline

**Named Owner:** Platform Security & Compliance Lead (Phase 1 Baseline; enforced by each owning phase).

## Rules by Data Class
- **Audit Logs (`AuditLog`)**: Append-only; retained per statutory minimum (7 years); never store passwords, OTPs, tokens, secrets, or raw document contents.
- **Financial & Payment Records (Phase 10/15)**: Retained per tax/accounting law (minimum 7 years); cannot be hard-deleted on erasure requests (anonymize personal identifiers instead).
- **Minors' Data & Guardian Consent (Phase 4)**: Requires verified guardian linkage/consent before processing; subject to school-scoped access controls.
- **Identity Documents, Signatures & Uploaded Files (`StoredFile`)**: Stored private-by-default with school-scoped keys, malware scanning, short-lived signed URLs, and audited deletion/retention.
- **Local Offline Data (`OfflineRequestQueue`)**: Restricted to explicitly approved actions (`SOS_REQUEST`, `SESSION_NOTE`); no financial payloads; cleared/confirmed upon sync.
- **Logs & Events**: Must use `PiiSafeLogger` and reference record IDs rather than embedding PII in event payloads or error messages.
- **Exports & Backups**: Encrypted at rest; subject to school-level authorization and retention expiry.
