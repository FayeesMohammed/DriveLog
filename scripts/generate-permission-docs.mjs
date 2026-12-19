import fs from 'node:fs';
import path from 'node:path';
import {
  CANONICAL_PERMISSIONS,
  DEPRECATED_AND_REMOVED_PERMISSIONS,
} from '../packages/contracts/dist/index.js';

const lines = [
  '# Canonical Permission Registry (Generated)',
  '',
  '> **DO NOT EDIT MANUALLY.** Generated from `@driveflow/contracts` (`packages/contracts/src/permission-registry.ts`).',
  '',
  'Legend: `†` Sensitive, `‡` Requires Separation of Duties, `★` Not assignable to custom roles.',
  '',
  '| Key | Module | Owning Phase | Audience | Scopes | Risk | Flags |',
  '| --- | --- | --- | --- | --- | --- | --- |',
];

for (const p of CANONICAL_PERMISSIONS) {
  const flags = [
    p.sensitive ? '†' : '',
    p.requiresSeparationOfDuties ? '‡' : '',
    !p.assignableToCustomRoles ? '★' : '',
  ]
    .filter(Boolean)
    .join('');
  lines.push(
    `| \`${p.key}\` | ${p.module} | ${p.owningPhase} | ${p.audience} | ${p.allowedScopeKinds.join(', ')} | ${p.risk} | ${flags || '—'} |`,
  );
}

lines.push('', '## Deprecated & Removed Keys', '');
lines.push('| Old Key | Status | Replaced By | Note |');
lines.push('| --- | --- | --- | --- |');
for (const d of DEPRECATED_AND_REMOVED_PERMISSIONS) {
  lines.push(
    `| \`${d.oldKey}\` | ${d.status} | ${d.replacedBy ? `\`${d.replacedBy}\`` : 'None'} | ${d.note} |`,
  );
}
lines.push('');

const outPath = path.join(process.cwd(), 'docs', 'architecture', 'permission-registry.md');
fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
console.log(`Generated ${outPath} (${CANONICAL_PERMISSIONS.length} active keys)`);
