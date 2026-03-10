'use client';

import { cn } from '@/lib/utils';
import { VoiceIndicator } from './VoiceVisualizer';
import type { AgentStatus } from '@/types';
import { 
  Bot, 
  Mic, 
  Volume2, 
  Loader2, 
  AlertCircle, 
  Wifi, 
  WifiOff,
  CircleDot
} from 'lucide-react';

interface AgentStatusProps {
  status: AgentStatus;
  isConnected: boolean;
  modelName?: string;
  className?: string;
}

export function AgentStatusIndicator({
  status,
  isConnected,
  modelName,
  className
}: AgentStatusProps) {
  const statusConfig = {
    idle: {
      label: 'Ready',
      icon: Bot,
      color: 'text-muted-foreground',
      bgColor: 'bg-muted',
      showIndicator: false
    },
    listening: {
      label: 'Listening',
      icon: Mic,
      color: 'text-red-500',
      bgColor: 'bg-red-500/10',
      showIndicator: true,
      indicatorType: 'listening' as const
    },
    thinking: {
      label: 'Thinking',
      icon: Loader2,
      color: 'text-amber-500',
      bgColor: 'bg-amber-500/10',
      showIndicator: true,
      indicatorType: 'thinking' as const,
      animate: true
    },
    speaking: {
      label: 'Speaking',
      icon: Volume2,
      color: 'text-green-500',
      bgColor: 'bg-green-500/10',
      showIndicator: true,
      indicatorType: 'speaking' as const
    },
    error: {
      label: 'Error',
      icon: AlertCircle,
      color: 'text-destructive',
      bgColor: 'bg-destructive/10',
      showIndicator: false
    }
  };

  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <div className={cn(
      'flex items-center gap-3 px-4 py-2 rounded-full border',
      config.bgColor,
      'backdrop-blur-sm',
      className
    )}>
      {/* Connection indicator */}
      <div className="flex items-center gap-1.5">
        {isConnected ? (
          <Wifi className="w-3.5 h-3.5 text-green-500" />
        ) : (
          <WifiOff className="w-3.5 h-3.5 text-red-500" />
        )}
      </div>

      {/* Status indicator */}
      <div className="flex items-center gap-2">
        {config.showIndicator && (
          <VoiceIndicator
            isActive={status !== 'idle'}
            type={config.indicatorType}
            size="sm"
          />
        )}
        
        <Icon className={cn(
          'w-4 h-4',
          config.color,
          config.animate && 'animate-spin'
        )} />
        
        <span className={cn(
          'text-sm font-medium',
          config.color
        )}>
          {config.label}
        </span>
      </div>

      {/* Model name */}
      {modelName && (
        <>
          <div className="w-px h-4 bg-border" />
          <span className="text-xs text-muted-foreground font-mono">
            {modelName}
          </span>
        </>
      )}
    </div>
  );
}

// Connection status card
export function ConnectionStatus({
  isConnected,
  models,
  currentModel,
  onCheckConnection,
  className
}: {
  isConnected: boolean;
  models: string[];
  currentModel?: string;
  onCheckConnection?: () => void;
  className?: string;
}) {
  return (
    <div className={cn(
      'flex flex-col gap-2 p-4 rounded-lg border',
      isConnected ? 'bg-green-500/5 border-green-500/20' : 'bg-red-500/5 border-red-500/20',
      className
    )}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {isConnected ? (
            <>
              <CircleDot className="w-4 h-4 text-green-500" />
              <span className="text-sm font-medium text-green-600 dark:text-green-400">
                Ollama Connected
              </span>
            </>
          ) : (
            <>
              <WifiOff className="w-4 h-4 text-red-500" />
              <span className="text-sm font-medium text-red-600 dark:text-red-400">
                Ollama Not Connected
              </span>
            </>
          )}
        </div>
        
        {onCheckConnection && (
          <button
            onClick={onCheckConnection}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Refresh
          </button>
        )}
      </div>
      
      {isConnected && models.length > 0 && (
        <div className="text-xs text-muted-foreground">
          <span>Available models: </span>
          <span className="font-mono">{models.join(', ')}</span>
        </div>
      )}
      
      {!isConnected && (
        <p className="text-xs text-muted-foreground">
          Start Ollama with <code className="px-1 py-0.5 bg-muted rounded text-xs">ollama serve</code>
        </p>
      )}
    </div>
  );
}
