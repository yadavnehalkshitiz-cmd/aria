'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

interface VoiceVisualizerProps {
  isListening: boolean;
  isSpeaking: boolean;
  audioLevel?: number;
  className?: string;
}

export function VoiceVisualizer({
  isListening,
  isSpeaking,
  audioLevel = 0.5,
  className
}: VoiceVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let bars: number[] = [];
    const barCount = 32;
    const targetBars: number[] = Array(barCount).fill(0);

    // Initialize bars
    for (let i = 0; i < barCount; i++) {
      bars.push(0);
    }

    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;
      
      ctx.clearRect(0, 0, width, height);

      const barWidth = width / barCount - 2;
      const centerY = height / 2;

      for (let i = 0; i < barCount; i++) {
        // Generate target values
        if (isListening || isSpeaking) {
          const noise = Math.random() * 0.3;
          const wave = Math.sin(Date.now() / 200 + i * 0.3) * 0.2;
          const centerBoost = 1 - Math.abs(i - barCount / 2) / (barCount / 2) * 0.3;
          targetBars[i] = (audioLevel + noise + wave) * centerBoost;
        } else {
          targetBars[i] = 0;
        }

        // Smooth transition
        bars[i] += (targetBars[i] - bars[i]) * 0.15;

        const barHeight = bars[i] * (height * 0.8);
        const x = i * (barWidth + 2);

        // Gradient color based on state
        let color: string;
        if (isSpeaking) {
          color = `rgba(34, 197, 94, ${0.5 + bars[i] * 0.5})`;
        } else if (isListening) {
          color = `rgba(239, 68, 68, ${0.5 + bars[i] * 0.5})`;
        } else {
          color = `rgba(156, 163, 175, ${0.3 + bars[i] * 0.3})`;
        }

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(x, centerY - barHeight / 2, barWidth, barHeight, 4);
        ctx.fill();
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isListening, isSpeaking, audioLevel]);

  return (
    <div className={cn('relative', className)}>
      <canvas
        ref={canvasRef}
        width={200}
        height={60}
        className="w-full h-full"
      />
      {(isListening || isSpeaking) && (
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={cn(
            'text-xs font-medium px-2 py-1 rounded-full',
            isSpeaking ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
          )}>
            {isSpeaking ? 'Speaking...' : 'Listening...'}
          </span>
        </div>
      )}
    </div>
  );
}

// Simple pulsing indicator
export function VoiceIndicator({
  isActive,
  type = 'listening',
  size = 'md',
  className
}: {
  isActive: boolean;
  type?: 'listening' | 'speaking' | 'thinking';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizeClasses = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-6 h-6'
  };

  const colorClasses = {
    listening: 'bg-red-500',
    speaking: 'bg-green-500',
    thinking: 'bg-amber-500'
  };

  return (
    <div className={cn('relative', sizeClasses[size], className)}>
      <div
        className={cn(
          'absolute inset-0 rounded-full',
          colorClasses[type],
          isActive && 'animate-ping'
        )}
        style={{ opacity: isActive ? 0.75 : 0 }}
      />
      <div
        className={cn(
          'absolute inset-0 rounded-full',
          colorClasses[type]
        )}
      />
    </div>
  );
}
