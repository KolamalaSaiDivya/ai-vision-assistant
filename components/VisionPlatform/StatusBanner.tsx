'use client';

import React from 'react';

interface StatusBannerProps {
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  visible: boolean;
  className?: string;
}

export const StatusBanner = React.forwardRef<HTMLDivElement, StatusBannerProps>(
  ({ message, type, visible, className }, ref) => {
    if (!visible) return null;

    const bgColor = {
      info: 'bg-blue-900/80',
      warning: 'bg-yellow-900/80',
      error: 'bg-red-900/80',
      success: 'bg-green-900/80',
    }[type];

    const textColor = {
      info: 'text-blue-200',
      warning: 'text-yellow-200',
      error: 'text-red-200',
      success: 'text-green-200',
    }[type];

    const borderColor = {
      info: 'border-blue-600/30',
      warning: 'border-yellow-600/30',
      error: 'border-red-600/30',
      success: 'border-green-600/30',
    }[type];

    return (
      <div
        ref={ref}
        className={`fixed bottom-4 left-4 right-4 z-40 ${bgColor} backdrop-blur border ${borderColor} rounded px-4 py-3 ${textColor} text-sm font-mono transition-all duration-300 ${className || ''}`}
      >
        {message}
      </div>
    );
  }
);

StatusBanner.displayName = 'StatusBanner';
