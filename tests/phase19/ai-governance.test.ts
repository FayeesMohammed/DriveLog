import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('Phase 19: AI Scope Audit & Governance Gate', () => {
  it('verifies NO_APPROVED_AI_SCOPE decision record and zero unapproved AI SDK dependencies', () => {
    const repoRoot = process.cwd();
    const decisionPath = path.join(
      repoRoot,
      'docs',
      'architecture',
      'phase19-decision-record.json',
    );
    const decision = JSON.parse(fs.readFileSync(decisionPath, 'utf8')) as {
      phase: number;
      decision: string;
      approvedFeatures: unknown[];
      externalAiProvidersEnabled: boolean;
      schoolAiDefaultFlag: boolean;
      deterministicFallbackVerified: boolean;
    };

    assert.equal(decision.phase, 19);
    assert.equal(decision.decision, 'NO_APPROVED_AI_SCOPE');
    assert.equal(decision.approvedFeatures.length, 0);
    assert.equal(decision.externalAiProvidersEnabled, false);
    assert.equal(decision.schoolAiDefaultFlag, false);
    assert.equal(decision.deterministicFallbackVerified, true);

    const pkgPaths = [
      path.join(repoRoot, 'package.json'),
      path.join(repoRoot, 'packages', 'contracts', 'package.json'),
      path.join(repoRoot, 'packages', 'db', 'package.json'),
      path.join(repoRoot, 'apps', 'api', 'package.json'),
      path.join(repoRoot, 'apps', 'web', 'package.json'),
    ];
    const forbidden = /openai|anthropic|langchain|@google\/generative-ai|vertexai|cohere/i;
    for (const p of pkgPaths) {
      const content = fs.readFileSync(p, 'utf8');
      assert.equal(
        forbidden.test(content),
        false,
        `Unexpected unapproved AI SDK dependency in ${p}`,
      );
    }
  });
});
