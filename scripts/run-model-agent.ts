import 'dotenv/config';
import { MODEL_ORDER } from '../src/data/models';
import type { BikeModelId } from '../src/types/studio';
import { isGeminiConfigured } from '../server/agent/geminiClient';
import { auditAllBikeModels } from '../server/agent/geometryAudit';
import { runModelRepairAgent } from '../server/agent/modelRepairAgent';

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const runGemini = args.includes('--gemini');
  const repair = args.includes('--repair');
  const modelArgIdx = args.indexOf('--model');
  const requestedModel = modelArgIdx !== -1 ? args[modelArgIdx + 1] : null;
  const models: BikeModelId[] =
    requestedModel && (MODEL_ORDER as string[]).includes(requestedModel)
      ? [requestedModel as BikeModelId]
      : [...MODEL_ORDER];

  console.log('=== E-Bike 3D Model Agentic Audit ===');
  const audits = auditAllBikeModels();
  let totalIssues = 0;

  for (const id of models) {
    const report = audits[id];
    totalIssues += report.criticalCount + report.warningCount;
    console.log(
      `[${id.toUpperCase()}] parts=${report.partCount} meshes=${report.totalMeshes} critical=${report.criticalCount} warning=${report.warningCount} passed=${report.passed}`
    );
    for (const f of report.findings) {
      console.log(`  - (${f.severity.toUpperCase()}) [${f.partId}] ${f.message}`);
      console.log(`    Fix: ${f.suggestedFix}`);
    }
  }

  if (runGemini) {
    if (!isGeminiConfigured()) {
      console.error('GEMINI_API_KEY is not set; skipping Gemini Vision/Tool loop.');
      process.exitCode = 2;
      return;
    }
    console.log('\n=== Running Gemini Multi-Turn Tool-Calling Agent ===');
    const run = await runModelRepairAgent({
      modelIds: models,
      mode: repair ? 'observe_and_repair' : 'observe_only',
    });
    console.log(`Run ${run.runId} status=${run.status} toolSteps=${run.toolLogs.length}`);
    for (const log of run.toolLogs) {
      console.log(`  Step ${log.step}: ${log.toolName} (${log.durationMs}ms) -> ${log.summary}`);
    }
    console.log(`Summary:\n${run.summary}`);
  }

  if (args.includes('--strict') && totalIssues > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
