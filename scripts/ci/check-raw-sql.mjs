import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dbOwnershipPath = path.join(root, 'docs', 'architecture', 'database-ownership.md');
const migrationsDir = path.join(root, 'packages', 'db', 'prisma', 'migrations');
const appSrcDirs = [path.join(root, 'apps', 'api', 'src')];

const RAW_SQL_PATTERNS = [
  /\$queryRaw/i,
  /\$executeRaw/i,
  /\$queryRawUnsafe/i,
  /\$executeRawUnsafe/i,
];

let failed = false;

// 1. Check application services for forbidden raw SQL
for (const dir of appSrcDirs) {
  if (!fs.existsSync(dir)) continue;
  const walk = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.ts')) {
        const content = fs.readFileSync(full, 'utf8');
        for (const pat of RAW_SQL_PATTERNS) {
          if (pat.test(content)) {
            console.error(`ERROR: Forbidden raw SQL pattern ${pat} in ${full}`);
            failed = true;
          }
        }
      }
    }
  };
  walk(dir);
}

// 2. Check migrations containing SQL against database-ownership.md
if (!fs.existsSync(dbOwnershipPath)) {
  console.error('ERROR: docs/architecture/database-ownership.md not found');
  process.exit(1);
}
const ownershipDoc = fs.readFileSync(dbOwnershipPath, 'utf8');

if (fs.existsSync(migrationsDir)) {
  for (const mig of fs.readdirSync(migrationsDir, { withFileTypes: true })) {
    if (!mig.isDirectory()) continue;
    const sqlPath = path.join(migrationsDir, mig.name, 'migration.sql');
    if (fs.existsSync(sqlPath)) {
      if (!ownershipDoc.includes(mig.name)) {
        console.error(
          `ERROR: Migration '${mig.name}' contains raw SQL but is not registered in docs/architecture/database-ownership.md`,
        );
        failed = true;
      }
    }
  }
}

if (failed) {
  process.exit(1);
}
console.log('CI Raw-SQL Check PASSED');
