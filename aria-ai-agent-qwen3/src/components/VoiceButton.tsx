/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Mic, MicOff, Square } from 'lucide-react';

interface VoiceButtonProps {
  isListening: boolean;
  isSupported: boolean;
  isDisabled?: boolean;
  mode: 'push-to-talk' | 'always-listening';
  onStart: () => void;
  onStop: () => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function VoiceButton({
  isListening,
  isSupported,
  isDisabled,
  mode,
  onStart,
  onStop,
  className,
  size = 'lg'
}: VoiceButtonProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // This is a valid pattern for detecting client-side mount
    // to avoid hydration mismatch
    setMounted(true);
  }, []);

  const sizeClasses = {
    sm: 'w-10 h-10',
    md: 'w-12 h-12',
    lg: 'w-16 h-16'
  };

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-7 h-7'
  };

  // Render placeholder during SSR to avoid hydration mismatch
  if (!mounted) {
    return (
      <div
        className={cn(
          'flex items-center justify-center rounded-full',
          'bg-muted text-muted-foreground',
          sizeClasses[size],
          className
        )}
      >
        <Mic className={iconSizes[size]} />
      </div>
    );
  }

  if (!isSupported) {
    return (
      <div
        className={cn(
          'flex items-center justify-center rounded-full',
          'bg-muted text-muted-foreground cursor-not-allowed',
          sizeClasses[size],
          className
        )}
        title="Voice not supported in this browser"
      >
        <MicOff className={iconSizes[size]} />
      </div>
    );
  }

  if (mode === 'push-to-talk') {
    return (
      <button
        type="button"
        disabled={isDisabled}
        onMouseDown={onStart}
        onMouseUp={onStop}
        onMouseLeave={onStop}
        onTouchStart={onStart}
        onTouchEnd={onStop}
        className={cn(
          'relative flex items-center justify-center rounded-full transition-all',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          isListening
            ? 'bg-red-500 text-white shadow-lg shadow-red-500/25 scale-110'
            : 'bg-primary text-primary-foreground hover:bg-primary/90',
          sizeClasses[size],
          className
        )}
        title="Hold to talk"
      >
        {isListening ? (
          <>
            {/* Pulse animation */}
            <div className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-25" />
            <Mic className={cn(iconSizes[size], 'relative z-10')} />
          </>
        ) : (
          <Mic className={iconSizes[size]} />
        )}
      </button>
    );
  }

  // Always-listening mode (toggle)
  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={isListening ? onStop : onStart}
      className={cn(
        'relative flex items-center justify-center rounded-full transition-all',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        isListening
          ? 'bg-red-500 text-white shadow-lg shadow-red-500/25'
          : 'bg-primary text-primary-foreground hover:bg-primary/90',
        sizeClasses[size],
        className
      )}
      title={isListening ? 'Click to stop' : 'Click to start listening'}
    >
      {isListening ? (
        <>
          <div className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-25" />
          <Square className={cn(iconSizes[size], 'relative z-10')} />
        </>
      ) : (
        <Mic className={iconSizes[size]} />
      )}
    </button>
  );
}

// Small voice toggle for settings
export function VoiceToggle({
  enabled,
  onToggle,
  className
}: {
  enabled: boolean;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={cn(
        'flex items-center justify-center w-10 h-10 rounded-full transition-colors',
        enabled
          ? 'bg-primary text-primary-foreground'
          : 'bg-muted text-muted-foreground hover:bg-muted/80',
        className
      )}
      title={enabled ? 'Voice enabled' : 'Voice disabled'}
    >
      {enabled ? (
        <Mic className="w-4 h-4" />
      ) : (
        <MicOff className="w-4 h-4" />
      )}
    </button>
  );
}
