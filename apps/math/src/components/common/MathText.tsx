import React, { useMemo } from 'react';
import katex from 'katex';

interface MathTextProps {
  text: string;
  className?: string;
  as?: 'div' | 'span' | 'p';
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatPlainSegment(str: string): string {
  const escaped = escapeHtml(str);
  // Bold **...** and line breaks \n
  return escaped
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br />');
}

function renderRichMathHtml(source: string): string {
  // Split out $$...$$ blocks and $...$ inline math
  const tokenRegex = /(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g;
  const parts = source.split(tokenRegex);

  return parts
    .map((part) => {
      if (!part) return '';
      if (part.startsWith('$$') && part.endsWith('$$')) {
        const expr = part.slice(2, -2).trim();
        try {
          const rendered = katex.renderToString(expr, {
            displayMode: true,
            throwOnError: false,
            strict: false,
          });
          return `<span class="math-block-scroll">${rendered}</span>`;
        } catch {
          return `<code>${escapeHtml(expr)}</code>`;
        }
      }
      if (part.startsWith('$') && part.endsWith('$') && part.length > 1) {
        const expr = part.slice(1, -1).trim();
        try {
          return katex.renderToString(expr, {
            displayMode: false,
            throwOnError: false,
            strict: false,
          });
        } catch {
          return `<code>${escapeHtml(expr)}</code>`;
        }
      }
      return formatPlainSegment(part);
    })
    .join('');
}

export const MathText: React.FC<MathTextProps> = ({
  text,
  className = '',
  as: Tag = 'div',
}) => {
  const html = useMemo(() => renderRichMathHtml(text), [text]);
  return (
    <Tag
      className={`math-rich-text ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};
