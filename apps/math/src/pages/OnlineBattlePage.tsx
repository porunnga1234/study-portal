import React, { useEffect, useRef } from 'react';
import katex from 'katex';
import type { QuestionItem } from '../types/question';

interface OnlineBattlePageProps {
  questions: QuestionItem[];
}

declare global {
  interface Window {
    StudyPortalBattle?: {
      mount: (el: HTMLElement, config: Record<string, unknown>) => () => void;
    };
  }
}

function renderLatexInElement(el: HTMLElement) {
  const targets = el.querySelectorAll('.spb-math-target');
  targets.forEach((node) => {
    const raw = node.textContent || '';
    if (!raw.includes('$')) return;
    const html = raw
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\$\$([\s\S]+?)\$\$/g, (_, tex: string) => {
        try {
          return katex.renderToString(tex, { displayMode: true, throwOnError: false });
        } catch {
          return tex;
        }
      })
      .replace(/\$([^$\n]+?)\$/g, (_, tex: string) => {
        try {
          return katex.renderToString(tex, { displayMode: false, throwOnError: false });
        } catch {
          return tex;
        }
      });
    node.innerHTML = html;
  });
}

export const OnlineBattlePage: React.FC<OnlineBattlePageProps> = ({ questions }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const questionsRef = useRef(questions);
  questionsRef.current = questions;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !window.StudyPortalBattle) return;

    const cleanup = window.StudyPortalBattle.mount(el, {
      subjectId: 'math',
      scopes: [
        { id: 'all', label: '全範囲（数II・数B・数C）' },
        { id: 'math2', label: '数学II（微分・積分）' },
        { id: 'mathB', label: '数学B（確率分布と統計）' },
        { id: 'mathC', label: '数学C（ベクトル）' },
      ],
      renderMath: renderLatexInElement,
      getQuestions: (scopeId: string, count: number) => {
        const list = questionsRef.current.filter((q) => {
          if (!Array.isArray(q.choices)) return false;
          if (scopeId === 'all') return true;
          return q.subjectId === scopeId;
        });
        const pool = list.length > 0 ? list : questionsRef.current;
        const picked = [...pool].sort(() => Math.random() - 0.5).slice(0, count);
        return picked.map((q) => {
          const choices = q.choices.map((c, idx) => ({
            id: c.id || `opt_${idx}`,
            text: c.text,
            isCorrect: c.isCorrect,
            feedback: c.feedback,
          }));
          const correctChoice = choices.find((c) => c.isCorrect) ?? choices[0];
          return {
            id: q.id,
            prompt: `【例題 ${q.exampleNumber}：${q.title}】\n${q.problemStatement}\n\n▶ ${q.focusPrompt}`,
            options: choices.map((c) => ({ id: c.id, text: c.text })),
            correctId: correctChoice?.id || 'opt_0',
            explanation: q.approachCore?.chartSummary || correctChoice?.feedback || '',
          };
        });
      },
    });

    return cleanup;
  }, []);

  return (
    <main className="main-container" style={{ paddingTop: '20px', paddingBottom: '48px' }}>
      <div ref={containerRef} />
    </main>
  );
};
