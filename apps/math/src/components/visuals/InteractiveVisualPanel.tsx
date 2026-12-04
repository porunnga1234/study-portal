import React, { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Sliders } from 'lucide-react';
import type { InteractiveVisual } from '../../types/question';
import { buildScope, evaluate } from '../../lib/expr';
import { MathText } from '../common/MathText';
import { FunctionGraphView } from './FunctionGraphView';
import { NormalDistView } from './NormalDistView';
import { Vector2DView } from './Vector2DView';
import { Vector3DView } from './Vector3DView';

interface Props {
  visual: InteractiveVisual;
}

function initValues(visual: InteractiveVisual): Record<string, number> {
  const obj: Record<string, number> = {};
  for (const p of visual.params ?? []) obj[p.name] = p.value;
  return obj;
}

const TYPE_BADGE: Record<InteractiveVisual['type'], string> = {
  function_graph: '動かせるグラフ',
  normal_dist: '動かせる分布グラフ',
  vector_2d: '動かせる平面ベクトル',
  vector_3d: '3D空間図形',
};

export const InteractiveVisualPanel: React.FC<Props> = ({ visual }) => {
  const [values, setValues] = useState<Record<string, number>>(() => initValues(visual));
  const [resetSignal, setResetSignal] = useState(0);

  useEffect(() => {
    setValues(initValues(visual));
    setResetSignal((n) => n + 1);
  }, [visual]);

  const scope = useMemo(
    () => buildScope(visual.params, visual.vars, values),
    [visual.params, visual.vars, values],
  );

  const readoutValues = useMemo(
    () =>
      (visual.readouts ?? []).map((r) => {
        const val = evaluate(r.expr, scope);
        const digits = r.digits ?? 2;
        return {
          label: r.label,
          text: Number.isFinite(val) ? Number(val.toFixed(digits)).toString() : '-',
        };
      }),
    [visual.readouts, scope],
  );

  const handleReset = () => {
    setValues(initValues(visual));
    setResetSignal((n) => n + 1);
  };

  return (
    <div className="visual-card">
      <div className="visual-card-header">
        <div className="visual-card-title-wrap">
          <span className="visual-type-badge">
            <Sliders size={12} />
            {TYPE_BADGE[visual.type]}
          </span>
          <h4 className="visual-card-title">
            <MathText text={visual.title} as="span" />
          </h4>
        </div>
        <button
          type="button"
          className="visual-reset-btn"
          onClick={handleReset}
          title="初期状態に戻す"
        >
          <RotateCcw size={13} />
          リセット
        </button>
      </div>

      {/* Main SVG viewport */}
      {visual.type === 'function_graph' && <FunctionGraphView visual={visual} scope={scope} />}
      {visual.type === 'normal_dist' && <NormalDistView visual={visual} scope={scope} />}
      {visual.type === 'vector_2d' && (
        <Vector2DView visual={visual} scope={scope} resetSignal={resetSignal} />
      )}
      {visual.type === 'vector_3d' && (
        <Vector3DView visual={visual} scope={scope} resetSignal={resetSignal} />
      )}

      {/* Readouts */}
      {readoutValues.length > 0 && (
        <div className="visual-readouts">
          {readoutValues.map((r, i) => (
            <div key={i} className="visual-readout-chip">
              <span className="visual-readout-label">
                <MathText text={r.label} as="span" />
              </span>
              <strong className="visual-readout-val">{r.text}</strong>
            </div>
          ))}
        </div>
      )}

      {/* Parameter Sliders */}
      {visual.params && visual.params.length > 0 && (
        <div className="visual-sliders">
          {visual.params.map((p) => {
            const val = values[p.name] ?? p.value;
            return (
              <label key={p.name} className="visual-slider-row">
                <span className="visual-slider-label">
                  <MathText text={p.label ?? `$${p.name}$`} as="span" />
                  <strong className="visual-slider-val">
                    {Number(val.toFixed(3)).toString()}
                  </strong>
                </span>
                <input
                  type="range"
                  className="visual-range-input"
                  min={p.min}
                  max={p.max}
                  step={p.step}
                  value={val}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, [p.name]: Number(e.target.value) }))
                  }
                />
              </label>
            );
          })}
        </div>
      )}

      {/* Observation prompt */}
      {visual.description && (
        <div className="visual-desc">
          <MathText text={visual.description} />
        </div>
      )}
    </div>
  );
};
