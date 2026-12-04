import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import type { CatalogManifest } from '../src/types/question';
import type { MockTestPaper, MockTestRound } from '../src/types/mockTest';
import {
  generateComprehensiveMockTest,
  generateUnitMockTest,
} from '../src/services/mockTest/mockTestEngine';
import { buildScope, collectVariables } from '../src/lib/expr';

function validateText(text: string, ctx: string, errors: string[]) {
  if (text.includes('NaN') || text.includes('undefined') || text.includes('Infinity')) {
    errors.push(`${ctx}: suspicious token (NaN/undefined/Infinity) in "${text.slice(0, 120)}"`);
  }

  const blockRegex = /\$\$([\s\S]*?)\$\$/g;
  const cleaned = text.replace(blockRegex, (_, math: string) => {
    try {
      katex.renderToString(math.trim(), { displayMode: true, throwOnError: true, strict: false });
    } catch (err) {
      errors.push(`${ctx} [display math]: ${(err as Error).message} in $$${math}$$`);
    }
    return '';
  });

  const inlineRegex = /\$([^$\n]+?)\$/g;
  let match: RegExpExecArray | null;
  while ((match = inlineRegex.exec(cleaned)) !== null) {
    try {
      katex.renderToString(match[1].trim(), { displayMode: false, throwOnError: true, strict: false });
    } catch (err) {
      errors.push(`${ctx} [inline math]: ${(err as Error).message} in $${match[1]}$`);
    }
  }

  const remaining = cleaned.replace(inlineRegex, '').match(/\$/g);
  if (remaining && remaining.length > 0) {
    errors.push(`${ctx}: unmatched '$' delimiter in "${text.slice(0, 120)}"`);
  }
}

function validatePaper(paper: MockTestPaper, errors: string[]) {
  const pCtx = `[${paper.testId}]`;
  if (paper.totalPoints !== 100) {
    errors.push(`${pCtx}: totalPoints=${paper.totalPoints}, expected 100`);
  }
  const qSum = paper.questions.reduce((acc, q) => acc + q.points, 0);
  if (qSum !== 100) {
    errors.push(`${pCtx}: sum of question points=${qSum}, expected 100`);
  }

  for (const q of paper.questions) {
    const qCtx = `${pCtx} Q${q.questionNumber}(${q.unitId})`;
    const rSum = q.rubric.reduce((acc, r) => acc + r.points, 0);
    if (rSum !== q.points) {
      errors.push(`${qCtx}: rubric sum=${rSum} != question.points=${q.points}`);
    }
    validateText(q.title, `${qCtx}.title`, errors);
    validateText(q.statement, `${qCtx}.statement`, errors);
    if (q.supplementNote) validateText(q.supplementNote, `${qCtx}.supplementNote`, errors);
    validateText(q.finalAnswer, `${qCtx}.finalAnswer`, errors);
    validateText(q.strategy, `${qCtx}.strategy`, errors);
    q.solutionSteps.forEach((s, idx) => {
      validateText(s.heading, `${qCtx}.step[${idx}].heading`, errors);
      validateText(s.body, `${qCtx}.step[${idx}].body`, errors);
    });
    q.tipsAndPitfalls.forEach((t, idx) => {
      validateText(t, `${qCtx}.tip[${idx}]`, errors);
    });
    q.rubric.forEach((r, idx) => {
      validateText(r.description, `${qCtx}.rubric[${idx}]`, errors);
    });

    if (q.interactiveVisual) {
      const v = q.interactiveVisual;
      const scope = buildScope(v.params, v.vars);
      for (const [k, val] of Object.entries(scope)) {
        if (!Number.isFinite(val)) {
          errors.push(`${qCtx}.visual: non-finite var ${k}=${val}`);
        }
      }
      if (v.type === 'function_graph') {
        v.curves.forEach((c, i) => {
          try {
            collectVariables(c.expr);
          } catch (e) {
            errors.push(`${qCtx}.visual.curve[${i}]: ${(e as Error).message}`);
          }
        });
      }
    }
  }
}

function main() {
  const catalogPath = path.resolve(process.cwd(), 'public/data/catalog.json');
  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf-8')) as CatalogManifest;
  const errors: string[] = [];
  let paperCount = 0;
  let questionCount = 0;

  const rounds: MockTestRound[] = [1, 2, 3];
  for (const unit of catalog.units) {
    for (const r of rounds) {
      const paper = generateUnitMockTest(unit, r);
      validatePaper(paper, errors);
      paperCount++;
      questionCount += paper.questions.length;
    }
    // Also test 3 random seeds per unit
    for (let s = 1; s <= 3; s++) {
      const paper = generateUnitMockTest(unit, 'random', 100000 + s * 7919);
      validatePaper(paper, errors);
      paperCount++;
      questionCount += paper.questions.length;
    }
  }

  for (const subj of ['math2', 'mathB', 'mathC', 'all'] as const) {
    for (let s = 1; s <= 3; s++) {
      const paper = generateComprehensiveMockTest(catalog, subj, 'random', 200000 + s * 3571);
      validatePaper(paper, errors);
      paperCount++;
      questionCount += paper.questions.length;
    }
  }

  if (errors.length > 0) {
    console.error(`\n❌ Mock test validation failed with ${errors.length} error(s):`);
    for (const e of errors.slice(0, 30)) console.error('  -', e);
    process.exit(1);
  }
  console.log(
    `✅ Mock test validation passed! ${paperCount} generated papers, ${questionCount} questions verified across all 15 units + comprehensive exams (0 KaTeX/math/rubric errors).`
  );
}

main();
