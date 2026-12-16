import React from 'react';
import { cn } from '@/lib/utils';

export function Logo({ className = '', showText = true }: { className?: string; showText?: boolean }) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[#FFD600]/30 bg-gradient-to-br from-[#1C1C1C] to-[#0D0D0D] shadow-[0_0_20px_-6px_rgba(255,214,0,0.45)]">
        <svg viewBox="0 0 36 36" className="h-6 w-6" role="img" aria-label="PromiseTrace AI geometric logo">
          <defs>
            <linearGradient id="pt-yellow" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFD600" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
          {/* 3D isometric conversation bubble outline */}
          <path
            d="M7 9.5C7 7.567 8.567 6 10.5 6H25.5C27.433 6 29 7.567 29 9.5V21.5C29 23.433 27.433 25 25.5 25H16.5L10.5 30V25C8.567 25 7 23.433 7 21.5V9.5Z"
            fill="rgba(255, 214, 0, 0.08)"
            stroke="url(#pt-yellow)"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          {/* Connected commitment nodes inside bubble */}
          <line x1="12.5" y1="13" x2="18" y2="18" stroke="#FFD600" strokeWidth="1.5" strokeOpacity="0.8" />
          <line x1="18" y1="18" x2="23.5" y2="12.5" stroke="#F5F5F5" strokeWidth="1.5" strokeOpacity="0.85" />
          <circle cx="12.5" cy="13" r="2.1" fill="#F5F5F5" />
          <circle cx="18" cy="18" r="2.4" fill="#FFD600" />
          <circle cx="23.5" cy="12.5" r="2.1" fill="#22C55E" />
        </svg>
      </div>
      {showText && (
        <div className="flex flex-col leading-none">
          <span className="text-[15px] font-bold tracking-tight text-[#F5F5F5]">
            PromiseTrace <span className="text-[#FFD600]">AI</span>
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A1A1AA]">
            Commitment NLP
          </span>
        </div>
      )}
    </div>
  );
}
