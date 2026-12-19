import fs from 'node:fs';
import path from 'node:path';
import {
  ALLOWED_PERMISSION_VERBS,
  CANONICAL_PERMISSIONS,
  DEPRECATED_AND_REMOVED_PERMISSIONS,
  PERMISSION_BY_KEY,
  PermissionAudience,
} from '../../packages/contracts/dist/index.js';
import { SYSTEM_ROLE_PRESETS } from '../../apps/api/dist/index.js';

let failed = false;
const seen = new Set();

for (const p of CANONICAL_PERMISSIONS) {
  if (seen.has(p.key)) {
    console.error(`ERROR: Duplicate permission key ${p.key}`);
    failed = true;
  }
  seen.add(p.key);

  if (!p.key.startsWith('CAN_')) {
    console.error(`ERROR: Permission ${p.key} violates CAN_<ACTION>_<RESOURCE> naming`);
    failed = true;
  }
  const verb = p.key.split('_')[1];
  if (!ALLOWED_PERMISSION_VERBS.has(verb)) {
    console.error(`ERROR: Permission ${p.key} uses disallowed verb '${verb}'`);
    failed = true;
  }
  if (!p.description || !p.module || !p.risk || !p.owningPhase) {
    console.error(`ERROR: Permission ${p.key} missing required metadata`);
    failed = true;
  }
}

// Check presets for ★ keys, platform keys, or deprecated/removed keys
const deprecatedSet = new Set(DEPRECATED_AND_REMOVED_PERMISSIONS.map((d) => d.oldKey));
for (const preset of Object.values(SYSTEM_ROLE_PRESETS)) {
  for (const grant of preset.grants) {
    const def = PERMISSION_BY_KEY.get(grant.permissionKey);
    if (!def) {
      console.error(`ERROR: Preset ${preset.key} references unregistered key ${grant.permissionKey}`);
      failed = true;
      continue;
    }
    if (deprecatedSet.has(grant.permissionKey)) {
      console.error(`ERROR: Preset ${preset.key} references deprecated/removed key ${grant.permissionKey}`);
      failed = true;
    }
    if (def.audience === PermissionAudience.PLATFORM) {
      console.error(`ERROR: School preset ${preset.key} includes platform key ${grant.permissionKey}`);
      failed = true;
    }
  }
}

// Check that generated permission-registry.md is up to date
const docPath = path.join(process.cwd(), 'docs', 'architecture', 'permission-registry.md');
if (!fs.existsSync(docPath)) {
  console.error('ERROR: docs/architecture/permission-registry.md missing');
  failed = true;
} else {
  const doc = fs.readFileSync(docPath, 'utf8');
  for (const p of CANONICAL_PERMISSIONS) {
    if (!doc.includes(`\`${p.key}\``)) {
      console.error(`ERROR: Generated permission-registry.md missing ${p.key}`);
      failed = true;
    }
  }
}

if (failed) process.exit(1);
console.log(`CI Permission Registry Check PASSED (${CANONICAL_PERMISSIONS.length} canonical keys)`);
