import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import type { CatalogManifest, InteractiveVisual, QuestionItem, UnitDataset } from '../src/types/question';
import { buildScope, collectVariables } from '../src/lib/expr';

const DATA_DIR = path.resolve(process.cwd(), 'public/data');

function validateLatexSegments(text: string, context: string, errors: string[]) {
  // Match $$...$$ first, then $...$
  const blockRegex = /\$\$([\s\S]*?)\$\$/g;
  let cleaned = text.replace(blockRegex, (_, math: string) => {
    try {
      katex.renderToString(math.trim(), { displayMode: true, throwOnError: true });
    } catch (err) {
      errors.push(`${context} [display math]: ${(err as Error).message} in $$${math}$$`);
    }
    return '';
  });

  const inlineRegex = /\$([^$\n]+?)\$/g;
  let match: RegExpExecArray | null;
  while ((match = inlineRegex.exec(cleaned)) !== null) {
    try {
      katex.renderToString(match[1].trim(), { displayMode: false, throwOnError: true });
    } catch (err) {
      errors.push(`${context} [inline math]: ${(err as Error).message} in $${match[1]}$`);
    }
  }

  // Check unmatched single $
  const remainingDollars = cleaned.replace(inlineRegex, '').match(/\$/g);
  if (remainingDollars && remainingDollars.length > 0) {
    errors.push(`${context}: Unmatched '$' delimiter detected in text: "${text.slice(0, 80)}..."`);
  }
}

function validateVisual(q: QuestionItem, ctx: string, errors: string[]) {
  const v = q.interactiveVisual as InteractiveVisual | undefined;
  if (!v) return;
  const vctx = `${ctx} interactiveVisual`;
  const allowed = ['function_graph', 'normal_dist', 'vector_2d', 'vector_3d'];
  if (!allowed.includes(v.type)) {
    errors.push(`${vctx}: unknown type "${(v as { type: string }).type}"`);
    return;
  }
  if (!v.title) errors.push(`${vctx}: title is required`);
  validateLatexSegments(v.title, `${vctx}.title`, errors);
  if (v.description) validateLatexSegments(v.description, `${vctx}.description`, errors);

  const known = new Set<string>();
  for (const p of v.params ?? []) {
    if (!/^[A-Za-z_][A-Za-z_0-9]*$/.test(p.name)) errors.push(`${vctx}: bad param name "${p.name}"`);
    if (!(p.min < p.max) || p.step <= 0) errors.push(`${vctx}: param ${p.name} has invalid min/max/step`);
    if (p.value < p.min || p.value > p.max) errors.push(`${vctx}: param ${p.name} value out of range`);
    if (p.label) validateLatexSegments(p.label, `${vctx}.param.${p.name}.label`, errors);
    known.add(p.name);
  }
  const checkExpr = (expr: unknown, where: string, extra: string[] = []) => {
    if (typeof expr !== 'string') {
      errors.push(`${vctx}.${where}: expression must be a string`);
      return;
    }
    try {
      const vars = collectVariables(expr);
      for (const name of vars) {
        if (!known.has(name) && !extra.includes(name)) {
          errors.push(`${vctx}.${where}: undefined variable "${name}" in "${expr}"`);
        }
      }
    } catch (err) {
      errors.push(`${vctx}.${where}: ${(err as Error).message}`);
    }
  };
  for (const vv of v.vars ?? []) {
    checkExpr(vv.expr, `vars.${vv.name}`);
    known.add(vv.name);
  }
  // 現在値で一度評価して有限値か確認
  const scope = buildScope(v.params, v.vars);
  for (const [k, val] of Object.entries(scope)) {
    if (!Number.isFinite(val)) errors.push(`${vctx}: var "${k}" evaluates to ${val} at default params`);
  }
  for (const r of v.readouts ?? []) {
    validateLatexSegments(r.label, `${vctx}.readout.label`, errors);
    checkExpr(r.expr, `readout(${r.label})`);
  }

  if (v.type === 'function_graph') {
    if (!(v.xRange?.[0] < v.xRange?.[1])) errors.push(`${vctx}: invalid xRange`);
    if (!(v.yRange?.[0] < v.yRange?.[1])) errors.push(`${vctx}: invalid yRange`);
    if (!v.curves?.length) errors.push(`${vctx}: at least one curve is required`);
    v.curves?.forEach((c, i) => {
      checkExpr(c.expr, `curves[${i}]`, ['x']);
      validateLatexSegments(c.label, `${vctx}.curves[${i}].label`, errors);
      c.domain?.forEach((d, j) => checkExpr(d, `curves[${i}].domain[${j}]`));
    });
    v.shades?.forEach((s, i) => {
      checkExpr(s.upper, `shades[${i}].upper`, ['x']);
      checkExpr(s.lower, `shades[${i}].lower`, ['x']);
      checkExpr(s.from, `shades[${i}].from`);
      checkExpr(s.to, `shades[${i}].to`);
      if (s.label) validateLatexSegments(s.label, `${vctx}.shades[${i}].label`, errors);
    });
    v.points?.forEach((pt, i) => {
      checkExpr(pt.x, `points[${i}].x`);
      checkExpr(pt.y, `points[${i}].y`);
    });
    v.verticalLines?.forEach((l, i) => checkExpr(l.x, `verticalLines[${i}].x`));
  } else if (v.type === 'normal_dist') {
    checkExpr(v.mean, 'mean');
    checkExpr(v.sd, 'sd');
    checkExpr(v.lower, 'lower');
    checkExpr(v.upper, 'upper');
    if (!['between', 'tails', 'upper', 'lower'].includes(v.region)) errors.push(`${vctx}: invalid region`);
    if (v.binomial) {
      checkExpr(v.binomial.n, 'binomial.n');
      checkExpr(v.binomial.p, 'binomial.p');
    }
    if (v.marker) checkExpr(v.marker.x, 'marker.x');
  } else if (v.type === 'vector_2d') {
    if (!Array.isArray(v.a) || v.a.length !== 2 || !Array.isArray(v.b) || v.b.length !== 2) {
      errors.push(`${vctx}: a and b must be [x, y]`);
    }
    if (v.point) {
      checkExpr(v.point.alpha, 'point.alpha');
      checkExpr(v.point.beta, 'point.beta');
    }
    v.extraPoints?.forEach((pt, i) => {
      checkExpr(pt.alpha, `extraPoints[${i}].alpha`);
      checkExpr(pt.beta, `extraPoints[${i}].beta`);
    });
    v.regions?.forEach((r, i) => {
      if (!['polygon', 'segment', 'line'].includes(r.kind)) errors.push(`${vctx}: regions[${i}] invalid kind`);
      if (!Array.isArray(r.coords) || r.coords.length < 2) errors.push(`${vctx}: regions[${i}] needs >= 2 coords`);
      if (r.label) validateLatexSegments(r.label, `${vctx}.regions[${i}].label`, errors);
    });
  } else if (v.type === 'vector_3d') {
    const names = new Set<string>();
    if (!v.points?.length) errors.push(`${vctx}: points required`);
    v.points?.forEach((pt) => {
      names.add(pt.name);
      if (!Array.isArray(pt.coord) || pt.coord.length !== 3) errors.push(`${vctx}: point ${pt.name} coord must have 3 exprs`);
      pt.coord?.forEach((c, j) => checkExpr(c, `points.${pt.name}[${j}]`));
    });
    v.segments?.forEach((s, i) => {
      if (!names.has(s.from) || !names.has(s.to)) errors.push(`${vctx}: segments[${i}] refers to unknown point`);
    });
    v.polygons?.forEach((pg, i) => {
      pg.vertices.forEach((n) => {
        if (!names.has(n)) errors.push(`${vctx}: polygons[${i}] refers to unknown point "${n}"`);
      });
    });
    v.spheres?.forEach((s, i) => {
      s.center.forEach((c, j) => checkExpr(c, `spheres[${i}].center[${j}]`));
      checkExpr(s.radius, `spheres[${i}].radius`);
    });
    v.circles?.forEach((c, i) => {
      c.center.forEach((e, j) => checkExpr(e, `circles[${i}].center[${j}]`));
      c.normal.forEach((e, j) => checkExpr(e, `circles[${i}].normal[${j}]`));
      checkExpr(c.radius, `circles[${i}].radius`);
    });
  }
}

function validateDataset(dataset: UnitDataset, label: string, errors: string[], seenQuestionIds: Set<string>) {
  let count = 0;
  for (const q of dataset.questions) {
    count++;
    const ctx = `[${label} / ${q.id}]`;
    if (seenQuestionIds.has(q.id)) {
      errors.push(`${ctx}: Duplicate question ID "${q.id}"`);
    }
    seenQuestionIds.add(q.id);

    const required: (keyof QuestionItem)[] = [
      'id', 'exampleNumber', 'category', 'title', 'difficulty', 'sourcePages',
      'problemStatement', 'focusPrompt', 'choices', 'approachCore', 'practiceSolution',
      'alternativeApproaches', 'tags',
    ];
    for (const key of required) {
      if (q[key] === undefined) errors.push(`${ctx}: missing field "${key}"`);
    }
    if (!['basic', 'important', 'exercise'].includes(q.category)) errors.push(`${ctx}: invalid category`);
    if (!(q.difficulty >= 1 && q.difficulty <= 5)) errors.push(`${ctx}: difficulty must be 1-5`);
    if (!q.choices || !q.approachCore || !q.practiceSolution) continue;

    if (q.choices.length !== 4) {
      errors.push(`${ctx}: Must have exactly 4 choices, got ${q.choices.length}`);
    }
    const correctCount = q.choices.filter((c) => c.isCorrect).length;
    if (correctCount !== 1) {
      errors.push(`${ctx}: Must have exactly 1 correct choice, got ${correctCount}`);
    }

    validateLatexSegments(q.problemStatement, `${ctx} problemStatement`, errors);
    validateLatexSegments(q.focusPrompt, `${ctx} focusPrompt`, errors);
    validateLatexSegments(q.approachCore.chartSummary, `${ctx} chartSummary`, errors);
    validateLatexSegments(q.approachCore.pointerDetail, `${ctx} pointerDetail`, errors);
    q.approachCore.triggerSignals.forEach((s, idx) =>
      validateLatexSegments(s, `${ctx} triggerSignal[${idx}]`, errors)
    );

    for (const c of q.choices) {
      validateLatexSegments(c.text, `${ctx} choice.${c.id}.text`, errors);
      validateLatexSegments(c.feedback, `${ctx} choice.${c.id}.feedback`, errors);
      if (!c.isCorrect && !c.trapType) {
        errors.push(`${ctx} choice.${c.id}: Incorrect choice missing trapType`);
      }
    }

    validateLatexSegments(q.practiceSolution.finalAnswer, `${ctx} finalAnswer`, errors);
    q.practiceSolution.solutionSteps.forEach((st, idx) =>
      validateLatexSegments(st, `${ctx} solutionStep[${idx}]`, errors)
    );
    q.practiceSolution.scoringCheckpoints.forEach((cp, idx) =>
      validateLatexSegments(cp, `${ctx} checkpoint[${idx}]`, errors)
    );
    if (q.practiceSolution.reviewNotes) {
      validateLatexSegments(q.practiceSolution.reviewNotes, `${ctx} reviewNotes`, errors);
    }

    for (const alt of q.alternativeApproaches) {
      validateLatexSegments(alt.firstStep, `${ctx} alt.${alt.id}.firstStep`, errors);
      validateLatexSegments(alt.explanation, `${ctx} alt.${alt.id}.explanation`, errors);
      alt.fullSteps?.forEach((st, idx) =>
        validateLatexSegments(st, `${ctx} alt.${alt.id}.step[${idx}]`, errors)
      );
    }

    validateVisual(q, ctx, errors);
  }
  return count;
}

function main() {
  const errors: string[] = [];
  const seenQuestionIds = new Set<string>();

  // 単体ファイル検証モード: tsx scripts/validate-data.ts --file path/to/unit.json
  const fileArgIdx = process.argv.indexOf('--file');
  if (fileArgIdx !== -1) {
    const files = process.argv.slice(fileArgIdx + 1).filter((a) => !a.startsWith('--'));
    let total = 0;
    for (const f of files) {
      const dataset = JSON.parse(fs.readFileSync(path.resolve(f), 'utf-8')) as UnitDataset;
      total += validateDataset(dataset, path.basename(f), errors, seenQuestionIds);
    }
    report(errors, `✅ ${files.length} file(s), ${total} questions verified (0 errors).`);
    return;
  }

  const catalogPath = path.join(DATA_DIR, 'catalog.json');
  if (!fs.existsSync(catalogPath)) {
    console.error('Missing catalog.json at', catalogPath);
    process.exit(1);
  }

  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf-8')) as CatalogManifest;
  let totalQuestions = 0;
  let availableUnits = 0;
  let visuals = 0;

  for (const unit of catalog.units) {
    if (!unit.available || !unit.file) continue;
    availableUnits++;
    const filePath = path.join(DATA_DIR, unit.file);
    if (!fs.existsSync(filePath)) {
      errors.push(`Unit ${unit.unitId}: file not found -> ${unit.file}`);
      continue;
    }

    const dataset = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as UnitDataset;
    if (dataset.unitId !== unit.unitId) {
      errors.push(`Unit ID mismatch: catalog=${unit.unitId} vs file=${dataset.unitId}`);
    }
    if (dataset.questions.length !== unit.plannedQuestionCount) {
      errors.push(
        `Unit ${unit.unitId}: plannedQuestionCount=${unit.plannedQuestionCount} but file has ${dataset.questions.length}`
      );
    }
    visuals += dataset.questions.filter((q) => q.interactiveVisual).length;
    totalQuestions += validateDataset(dataset, unit.unitId, errors, seenQuestionIds);
  }

  report(
    errors,
    `✅ Validation passed! ${availableUnits}/${catalog.units.length} active units, ${totalQuestions} questions verified, ${visuals} interactive visuals (0 schema or KaTeX errors).`
  );
}

function report(errors: string[], okMessage: string) {
  if (errors.length > 0) {
    console.error(`\n❌ Validation failed with ${errors.length} error(s):`);
    for (const e of errors) console.error('  -', e);
    process.exit(1);
  }
  console.log(okMessage);
}

main();
