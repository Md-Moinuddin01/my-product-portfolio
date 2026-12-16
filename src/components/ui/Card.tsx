import React from 'react';
import { cn } from '@/lib/utils';

export function Card({
  children,
  className = '',
  hover = false,
}: {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <div className={cn('surface-3d rounded-xl p-5', hover && 'surface-3d-hover', className)}>
      {children}
    </div>
  );
}
