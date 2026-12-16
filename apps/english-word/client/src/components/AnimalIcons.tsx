import React from 'react';
import type { AnimalId } from '@shared/types';

export const ANIMAL_OPTIONS: Array<{ id: AnimalId; label: string; subtitle: string; accent: string }> = [
  { id: 'owl', label: 'フクロウ', subtitle: 'Owl Key', accent: '#0f766e' },
  { id: 'fox', label: 'キツネ', subtitle: 'Fox Key', accent: '#c2410c' },
  { id: 'bear', label: 'クマ', subtitle: 'Bear Key', accent: '#92400e' },
  { id: 'cat', label: 'ネコ', subtitle: 'Cat Key', accent: '#0369a1' },
];

export const AnimalIllustration: React.FC<{ animal: AnimalId; className?: string }> = ({
  animal,
  className = 'h-12 w-12',
}) => {
  switch (animal) {
    case 'owl':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M16 20L12 10L24 15C26.5 14.3 29.2 14 32 14C34.8 14 37.5 14.3 40 15L52 10L48 20C51.5 24.5 53 30.2 53 36C53 48 44 55 32 55C20 55 11 48 11 36C11 30.2 12.5 24.5 16 20Z"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="23.5" cy="31" r="7.5" fill="white" className="dark:fill-slate-900" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="40.5" cy="31" r="7.5" fill="white" className="dark:fill-slate-900" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="23.5" cy="31" r="3" fill="currentColor" />
          <circle cx="40.5" cy="31" r="3" fill="currentColor" />
          <path d="M29 38L32 43L35 38H29Z" fill="currentColor" />
          <path d="M22 48C25 46 28.5 45.5 32 45.5C35.5 45.5 39 46 42 48" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'fox':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 12L25 22H39L52 12L50 32C50 44 41 53 32 55C23 53 14 44 14 32L12 12Z"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M14 34C20 35 26 40 32 53C38 40 44 35 50 34" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="24" cy="31" r="2.6" fill="currentColor" />
          <circle cx="40" cy="31" r="2.6" fill="currentColor" />
          <path d="M28.5 43.5L32 47.5L35.5 43.5H28.5Z" fill="currentColor" />
          <path d="M17 17L22 21M47 17L42 21" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'bear':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="17" cy="18" r="7" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="2.4" />
          <circle cx="47" cy="18" r="7" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="2.4" />
          <path
            d="M12 35C12 22.8 20.5 15 32 15C43.5 15 52 22.8 52 35C52 46.8 43.5 54 32 54C20.5 54 12 46.8 12 35Z"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeWidth="2.4"
          />
          <ellipse cx="32" cy="41.5" rx="10" ry="7.5" fill="white" className="dark:fill-slate-900" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="23.5" cy="30" r="2.6" fill="currentColor" />
          <circle cx="40.5" cy="30" r="2.6" fill="currentColor" />
          <path d="M29 38.5H35L32 42L29 38.5Z" fill="currentColor" />
          <path d="M32 42V45M29 45.5C30.5 46.5 33.5 46.5 35 45.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'cat':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M14 14L25 22C27.2 21.3 29.6 21 32 21C34.4 21 36.8 21.3 39 22L50 14L50 35C50 46 42 54 32 54C22 54 14 46 14 35V14Z"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="34" r="2.6" fill="currentColor" />
          <circle cx="40" cy="34" r="2.6" fill="currentColor" />
          <path d="M29.5 40H34.5L32 42.8L29.5 40Z" fill="currentColor" />
          <path d="M27.5 45.5C29.5 47 31 46 32 44.5C33 46 34.5 47 36.5 45.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M9 36H17M10 41H17M47 36H55M47 41H54" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
};
