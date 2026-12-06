import React from 'react';
import type { SvgDiagramConfig } from '../types/chemistry';

interface SvgDiagramProps {
  config?: SvgDiagramConfig | null;
}

export const SvgDiagram: React.FC<SvgDiagramProps> = ({ config }) => {
  if (!config) return null;

  const renderDiagram = () => {
    switch (config.type) {
      case 'volta_cell':
        return (
          <svg viewBox="0 0 360 155" className="diagram-svg" aria-label="ボルタ電池の図">
            <rect x="75" y="45" width="210" height="92" rx="6" fill="var(--diag-glass)" stroke="var(--diag-stroke)" strokeWidth="2" />
            <rect x="77" y="72" width="206" height="63" rx="4" fill="var(--diag-sol-blue)" />
            <path d="M125 22 L125 14 L235 14 L235 22" fill="none" stroke="var(--diag-stroke)" strokeWidth="2" />
            <circle cx="180" cy="14" r="10" fill="var(--surface-card)" stroke="var(--accent-blue)" strokeWidth="2" />
            <text x="180" y="18" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--accent-blue)">V</text>
            <rect x="115" y="22" width="20" height="92" rx="2" fill="#94A3B8" stroke="var(--diag-stroke)" strokeWidth="1.5" />
            <rect x="225" y="22" width="20" height="92" rx="2" fill="#D97706" stroke="var(--diag-stroke)" strokeWidth="1.5" />
            <text x="125" y="65" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F172A">Zn</text>
            <text x="235" y="65" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFF">Cu</text>
            <text x="102" y="34" textAnchor="end" fontSize="10" fontWeight="700" fill="var(--accent-blue)">(－)</text>
            <text x="258" y="34" textAnchor="start" fontSize="10" fontWeight="700" fill="var(--accent-red)">(＋)</text>
            <text x="180" y="112" textAnchor="middle" fontSize="11" fill="var(--text-secondary)">希 H₂SO₄</text>
          </svg>
        );

      case 'daniell_cell': {
        const left = config.leftMetal || 'Zn';
        const right = config.rightMetal || 'Cu';
        return (
          <svg viewBox="0 0 360 160" className="diagram-svg" aria-label="ダニエル電池の図">
            <rect x="55" y="46" width="250" height="96" rx="6" fill="var(--diag-glass)" stroke="var(--diag-stroke)" strokeWidth="2" />
            <rect x="57" y="74" width="122" height="66" fill="var(--diag-sol-clear)" />
            <rect x="181" y="74" width="122" height="66" fill="var(--diag-sol-blue)" />
            <line x1="180" y1="46" x2="180" y2="142" stroke="var(--accent-amber)" strokeWidth="4" strokeDasharray="5 3" />
            <text x="180" y="62" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="var(--accent-amber)">素焼き板</text>
            <path d="M105 22 L105 14 L255 14 L255 22" fill="none" stroke="var(--diag-stroke)" strokeWidth="2" />
            <circle cx="180" cy="14" r="10" fill="var(--surface-card)" stroke="var(--accent-blue)" strokeWidth="2" />
            <text x="180" y="18" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--accent-blue)">e⁻→</text>
            <rect x="95" y="22" width="20" height="90" rx="2" fill="#94A3B8" stroke="var(--diag-stroke)" strokeWidth="1.5" />
            <rect x="245" y="22" width="20" height="90" rx="2" fill="#D97706" stroke="var(--diag-stroke)" strokeWidth="1.5" />
            <text x="105" y="62" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F172A">{left}</text>
            <text x="255" y="62" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFF">{right}</text>
            <text x="118" y="128" textAnchor="middle" fontSize="10" fill="var(--text-secondary)">ZnSO₄aq</text>
            <text x="242" y="128" textAnchor="middle" fontSize="10" fill="var(--text-secondary)">CuSO₄aq</text>
          </svg>
        );
      }

      case 'lead_acid_battery':
        return (
          <svg viewBox="0 0 360 155" className="diagram-svg" aria-label="鉛蓄電池の図">
            <rect x="75" y="45" width="210" height="92" rx="6" fill="var(--diag-glass)" stroke="var(--diag-stroke)" strokeWidth="2" />
            <rect x="77" y="72" width="206" height="63" rx="4" fill="var(--diag-sol-clear)" />
            <path d="M125 22 L125 14 L235 14 L235 22" fill="none" stroke="var(--diag-stroke)" strokeWidth="2" />
            <rect x="115" y="22" width="22" height="92" rx="2" fill="#64748B" stroke="var(--diag-stroke)" strokeWidth="1.5" />
            <rect x="223" y="22" width="22" height="92" rx="2" fill="#78350F" stroke="var(--diag-stroke)" strokeWidth="1.5" />
            <text x="126" y="65" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFF">Pb</text>
            <text x="234" y="65" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFF">PbO₂</text>
            <text x="105" y="34" textAnchor="end" fontSize="10" fontWeight="700" fill="var(--accent-blue)">(－)</text>
            <text x="255" y="34" textAnchor="start" fontSize="10" fontWeight="700" fill="var(--accent-red)">(＋)</text>
            <text x="180" y="114" textAnchor="middle" fontSize="11" fill="var(--text-secondary)">希 H₂SO₄aq (約2.0V)</text>
          </svg>
        );

      case 'fuel_cell':
        return (
          <svg viewBox="0 0 360 155" className="diagram-svg" aria-label="燃料電池の図">
            <rect x="95" y="38" width="170" height="96" rx="6" fill="var(--diag-glass)" stroke="var(--diag-stroke)" strokeWidth="2" />
            <rect x="135" y="40" width="90" height="92" fill="var(--diag-sol-blue)" />
            <rect x="120" y="38" width="15" height="96" fill="#475569" />
            <rect x="225" y="38" width="15" height="96" fill="#475569" />
            <text x="64" y="88" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--accent-blue)">H₂ →</text>
            <text x="296" y="88" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--accent-red)">← O₂</text>
            <text x="180" y="88" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--text-primary)">{config.electrolyte || 'KOHaq'}</text>
            <text x="127" y="28" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--accent-blue)">負極</text>
            <text x="232" y="28" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--accent-red)">正極</text>
          </svg>
        );

      case 'electrolysis_cell':
      case 'copper_refining': {
        const anode = config.type === 'copper_refining' ? '粗銅' : (config.anode || 'Pt');
        const cathode = config.type === 'copper_refining' ? '純銅' : (config.cathode || 'Pt');
        const sol = config.type === 'copper_refining' ? 'CuSO₄aq' : (config.solution || '電解液');
        return (
          <svg viewBox="0 0 360 160" className="diagram-svg" aria-label="電解槽の図">
            <rect x="75" y="52" width="210" height="92" rx="6" fill="var(--diag-glass)" stroke="var(--diag-stroke)" strokeWidth="2" />
            <rect x="77" y="78" width="206" height="64" rx="4" fill="var(--diag-sol-blue)" />
            <path d="M125 32 L125 18 L166 18" fill="none" stroke="var(--diag-stroke)" strokeWidth="2" />
            <path d="M194 18 L235 18 L235 32" fill="none" stroke="var(--diag-stroke)" strokeWidth="2" />
            <line x1="173" y1="8" x2="173" y2="28" stroke="var(--accent-red)" strokeWidth="3" />
            <line x1="187" y1="13" x2="187" y2="23" stroke="var(--accent-blue)" strokeWidth="3" />
            <text x="163" y="13" textAnchor="end" fontSize="9.5" fontWeight="700" fill="var(--accent-red)">＋</text>
            <text x="197" y="13" textAnchor="start" fontSize="9.5" fontWeight="700" fill="var(--accent-blue)">－</text>
            <rect x="113" y="32" width="24" height="86" rx="2" fill="#64748B" stroke="var(--diag-stroke)" strokeWidth="1.5" />
            <rect x="223" y="32" width="24" height="86" rx="2" fill="#64748B" stroke="var(--diag-stroke)" strokeWidth="1.5" />
            <text x="125" y="72" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#FFF">{anode}</text>
            <text x="235" y="72" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#FFF">{cathode}</text>
            <text x="102" y="45" textAnchor="end" fontSize="10" fontWeight="700" fill="var(--accent-red)">陽極</text>
            <text x="258" y="45" textAnchor="start" fontSize="10" fontWeight="700" fill="var(--accent-blue)">陰極</text>
            <text x="180" y="122" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--text-primary)">{sol}</text>
          </svg>
        );
      }

      case 'series_electrolysis':
      case 'parallel_electrolysis':
      case 'three_daniell_cells':
        return (
          <svg viewBox="0 0 360 145" className="diagram-svg" aria-label="直列・並列回路の図">
            <rect x="36" y="48" width="128" height="82" rx="6" fill="var(--diag-glass)" stroke="var(--diag-stroke)" strokeWidth="2" />
            <rect x="196" y="48" width="128" height="82" rx="6" fill="var(--diag-glass)" stroke="var(--diag-stroke)" strokeWidth="2" />
            <rect x="38" y="74" width="124" height="54" fill="var(--diag-sol-blue)" />
            <rect x="198" y="74" width="124" height="54" fill="var(--diag-sol-clear)" />
            <path d="M70 48 L70 18 L290 18 L290 48" fill="none" stroke="var(--diag-stroke)" strokeWidth="2" />
            <line x1="130" y1="48" x2="130" y2="34" stroke="var(--diag-stroke)" strokeWidth="2" />
            <line x1="230" y1="48" x2="230" y2="34" stroke="var(--diag-stroke)" strokeWidth="2" />
            <line x1="130" y1="34" x2="230" y2="34" stroke="var(--diag-stroke)" strokeWidth="2" strokeDasharray={config.type === 'parallel_electrolysis' ? '4 2' : undefined} />
            <text x="100" y="102" textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--text-primary)">
              {config.cellA || config.cell1 || '槽 A'}
            </text>
            <text x="260" y="102" textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--text-primary)">
              {config.cellB || config.cell2 || '槽 B'}
            </text>
            <text x="180" y="13" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--accent-blue)">
              {config.type === 'parallel_electrolysis' ? '並列回路（電流分配）' : '直列回路（電子 e⁻ の物質量が等しい）'}
            </text>
          </svg>
        );

      case 'ion_exchange_membrane':
      case 'ion_exchange_membrane_283':
        return (
          <svg viewBox="0 0 360 155" className="diagram-svg" aria-label="陽イオン交換膜法の図">
            <rect x="55" y="42" width="250" height="96" rx="6" fill="var(--diag-glass)" stroke="var(--diag-stroke)" strokeWidth="2" />
            <rect x="57" y="68" width="121" height="68" fill="var(--diag-sol-clear)" />
            <rect x="182" y="68" width="121" height="68" fill="var(--diag-sol-blue)" />
            <line x1="180" y1="42" x2="180" y2="138" stroke="var(--accent-emerald)" strokeWidth="4" strokeDasharray="6 3" />
            <text x="180" y="34" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--accent-emerald)">陽イオン交換膜 (Na⁺通過)</text>
            <text x="115" y="102" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--accent-red)">陽極室: Cl₂↑</text>
            <text x="242" y="102" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--accent-blue)">陰極室: H₂↑ / NaOH</text>
            <text x="180" y="88" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--accent-emerald)">Na⁺ →</text>
          </svg>
        );

      case 'lead_battery_electrolysis_284':
        return (
          <svg viewBox="0 0 360 145" className="diagram-svg" aria-label="鉛蓄電池を電源とした電気分解">
            <rect x="35" y="44" width="125" height="84" rx="6" fill="var(--diag-glass)" stroke="var(--diag-stroke)" strokeWidth="2" />
            <rect x="200" y="44" width="125" height="84" rx="6" fill="var(--diag-glass)" stroke="var(--diag-stroke)" strokeWidth="2" />
            <path d="M70 44 L70 18 L290 18 L290 44" fill="none" stroke="var(--diag-stroke)" strokeWidth="2" />
            <text x="97" y="90" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--text-primary)">電源：鉛蓄電池</text>
            <text x="262" y="90" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--accent-blue)">電解槽</text>
          </svg>
        );

      case 'energy_diagram':
        return (
          <svg viewBox="0 0 360 165" className="diagram-svg" aria-label="反応経路と活性化エネルギー図">
            <line x1="42" y1="140" x2="330" y2="140" stroke="var(--diag-stroke)" strokeWidth="1.5" />
            <line x1="42" y1="20" x2="42" y2="140" stroke="var(--diag-stroke)" strokeWidth="1.5" />
            <path d="M55 82 Q 115 82, 175 30 Q 235 82, 305 112" fill="none" stroke="var(--accent-blue)" strokeWidth="2.5" />
            <path d="M55 82 Q 125 82, 175 56 Q 225 82, 305 112" fill="none" stroke="var(--accent-emerald)" strokeWidth="2" strokeDasharray="5 3" />
            <line x1="55" y1="82" x2="185" y2="82" stroke="var(--text-muted)" strokeWidth="1" strokeDasharray="3 3" />
            <text x="85" y="75" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--text-primary)">{config.reactant || '反応物'}</text>
            <text x="175" y="23" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--accent-red)">{config.peak || '遷移状態'}</text>
            <text x="275" y="105" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--text-primary)">{config.product || '生成物'}</text>
            <text x="175" y="154" textAnchor="middle" fontSize="9.5" fill="var(--text-muted)">反応の進行（破線：触媒あり）</text>
          </svg>
        );

      default:
        return null;
    }
  };

  const rendered = renderDiagram();
  if (!rendered) return null;

  return <div className="diagram-wrapper">{rendered}</div>;
};
