import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const schemaPath = path.join(root, 'packages', 'db', 'prisma', 'schema.prisma');
const ownershipPath = path.join(root, 'docs', 'architecture', 'database-ownership.md');

if (!fs.existsSync(schemaPath) || !fs.existsSync(ownershipPath)) {
  console.error('ERROR: Missing schema.prisma or database-ownership.md');
  process.exit(1);
}

const schema = fs.readFileSync(schemaPath, 'utf8');
const ownership = fs.readFileSync(ownershipPath, 'utf8');

// Parse migratable entities marked in database-ownership.md under "## Migratable Entities (F-30)"
const sectionMatch = ownership.split('## Migratable Entities (F-30)')[1];
if (!sectionMatch) {
  console.error('ERROR: Missing "## Migratable Entities (F-30)" section in database-ownership.md');
  process.exit(1);
}

const nextHeading = sectionMatch.indexOf('\n## ');
const sectionBody = nextHeading === -1 ? sectionMatch : sectionMatch.slice(0, nextHeading);

// Extract model names that are marked as "Implemented" in the table
const lines = sectionBody.split('\n').filter((l) => l.startsWith('|') && !l.includes('---') && !l.includes('Entity'));
let failed = false;

for (const line of lines) {
  const cols = line.split('|').map((c) => c.trim()).filter(Boolean);
  if (cols.length < 3) continue;
  const [entityName, , status] = cols;
  if (status.toUpperCase() === 'IMPLEMENTED') {
    const modelRegex = new RegExp(`model\\s+${entityName}\\s*\\{([\\s\\S]*?)\\n\\}`, 'm');
    const match = schema.match(modelRegex);
    if (!match) {
      console.error(`ERROR: Migratable entity '${entityName}' marked IMPLEMENTED but not found in schema.prisma`);
      failed = true;
      continue;
    }
    const body = match[1];
    if (!body.includes('provenance') || !body.includes('migrationBatchId')) {
      console.error(`ERROR: Migratable entity '${entityName}' is missing 'provenance' or 'migrationBatchId'`);
      failed = true;
    }
  }
}

if (failed) {
  process.exit(1);
}
console.log('CI Provenance Check PASSED');
