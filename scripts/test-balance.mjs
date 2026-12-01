import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

function findTests(dir, pattern) {
  const names = [];
  function walk(path) {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const p = join(path, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (pattern.test(entry.name)) names.push(p);
    }
  }
  walk(dir);
  return names;
}
function countTests(paths) {
  return paths.reduce((sum, path) => {
    const source = readFileSync(path, 'utf8');
    return (
      sum +
      (source.match(/\b(?:it|test)(?:\.each\([^)]*\))?\s*\(/g) || []).length
    );
  }, 0);
}
const backendUnit = findTests('backend/src', /(?<!\.int)\.test\.ts$/);
const backendIntegration = findTests('backend/src', /\.int\.test\.ts$/);
const frontendUnit = findTests('frontend/src', /\.test\.tsx?$/);
const unit = countTests(backendUnit) + countTests(frontendUnit);
const integration = countTests(backendIntegration);
console.log(
  `Unit/UI test declarations: ${unit} (${backendUnit.length + frontendUnit.length} files)`,
);
console.log(
  `Integration test declarations: ${integration} (${backendIntegration.length} files)`,
);
console.log('Playwright E2E and Postman tests are counted separately.');
if (unit <= integration) {
  console.error(
    'Unit/UI test declarations must outnumber integration declarations.',
  );
  process.exitCode = 1;
}
