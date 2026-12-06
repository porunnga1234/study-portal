import React from 'react';
import { Delete } from 'lucide-react';

interface ChemMiniKeyboardProps {
  presets?: string[];
  onInsert: (token: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  disabled?: boolean;
}

const DEFAULT_KEYS = [
  '→',
  '⇄',
  '+',
  'e⁻',
  'H⁺',
  'OH⁻',
  'H₂O',
  'O₂',
  'H₂',
  '²⁺',
  '²⁻',
  '₂',
  '₃',
  '₄',
  '×10',
];

export const ChemMiniKeyboard: React.FC<ChemMiniKeyboardProps> = ({
  presets,
  onInsert,
  onBackspace,
  onClear,
  disabled = false,
}) => {
  const keys =
    presets && presets.length > 0
      ? Array.from(new Set([...presets, '→', '+', 'e⁻']))
      : DEFAULT_KEYS;

  return (
    <div className="chem-keyboard" aria-label="化学専用ミニ入力バー">
      <div className="chem-keyboard-keys">
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            className="chem-key-btn mono"
            onClick={() => onInsert(k)}
            disabled={disabled}
          >
            {k}
          </button>
        ))}
      </div>
      <div className="chem-keyboard-actions">
        <button
          type="button"
          className="chem-key-util"
          onClick={onBackspace}
          disabled={disabled}
          title="1文字削除"
        >
          <Delete size={14} />
          <span>1字消す</span>
        </button>
        <button
          type="button"
          className="chem-key-util"
          onClick={onClear}
          disabled={disabled}
        >
          クリア
        </button>
      </div>
    </div>
  );
};
