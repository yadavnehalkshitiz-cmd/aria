'use client';

import { cn } from '@/lib/utils';
import type { Message } from '@/types';
import { Bot, User, AlertCircle, Wrench, Copy, Check } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useState, useCallback } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
  streamingContent?: string;
  className?: string;
}

// Parse code blocks from text
function parseContent(content: string): Array<{ type: 'text' | 'code'; content: string; language?: string }> {
  const parts: Array<{ type: 'text' | 'code'; content: string; language?: string }> = [];
  const codeBlockRegex = /```(\w*)\n([\s\S]*?)```/g;
  
  let lastIndex = 0;
  let match;
  
  while ((match = codeBlockRegex.exec(content)) !== null) {
    // Add text before code block
    if (match.index > lastIndex) {
      const textContent = content.slice(lastIndex, match.index).trim();
      if (textContent) {
        parts.push({ type: 'text', content: textContent });
      }
    }
    
    // Add code block
    const language = match[1] || 'text';
    const code = match[2].trim();
    parts.push({ type: 'code', content: code, language });
    
    lastIndex = match.index + match[0].length;
  }
  
  // Add remaining text
  if (lastIndex < content.length) {
    const remainingContent = content.slice(lastIndex).trim();
    if (remainingContent) {
      parts.push({ type: 'text', content: remainingContent });
    }
  }
  
  // If no code blocks found, return the whole content as text
  if (parts.length === 0 && content.trim()) {
    parts.push({ type: 'text', content: content.trim() });
  }
  
  return parts;
}

// Language mapping for syntax highlighter
const languageMap: Record<string, string> = {
  'js': 'javascript',
  'ts': 'typescript',
  'py': 'python',
  'rb': 'ruby',
  'sh': 'bash',
  'shell': 'bash',
  'yml': 'yaml',
  'md': 'markdown',
  '': 'text',
};

// Code block component with copy functionality
function CodeBlock({ code, language }: { code: string; language: string }) {
  const [copied, setCopied] = useState(false);
  
  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  }, [code]);
  
  const normalizedLanguage = languageMap[language] || language || 'text';
  
  return (
    <div className="relative group my-2 rounded-lg overflow-hidden border border-border">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-muted/50 border-b border-border">
        <span className="text-xs font-medium text-muted-foreground uppercase">
          {normalizedLanguage}
        </span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-2 py-1 text-xs text-muted-foreground hover:text-foreground transition-colors rounded hover:bg-muted"
          title="Copy code"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-green-500" />
              <span className="text-green-500">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      
      {/* Code */}
      <SyntaxHighlighter
        language={normalizedLanguage}
        style={oneDark}
        customStyle={{
          margin: 0,
          padding: '1rem',
          fontSize: '0.875rem',
          lineHeight: '1.5',
          background: 'var(--background)',
        }}
        showLineNumbers={code.split('\n').length > 3}
        lineNumberStyle={{
          minWidth: '2.5em',
          paddingRight: '1em',
          color: 'var(--muted-foreground)',
          opacity: 0.5,
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

// Text content with inline code support
function TextContent({ content }: { content: string }) {
  // Parse inline code
  const parts = content.split(/(`[^`]+`)/g);
  
  return (
    <span className="whitespace-pre-wrap break-words">
      {parts.map((part, index) => {
        if (part.startsWith('`') && part.endsWith('`')) {
          const code = part.slice(1, -1);
          return (
            <code
              key={index}
              className="px-1.5 py-0.5 rounded bg-muted font-mono text-sm"
            >
              {code}
            </code>
          );
        }
        return <span key={index}>{part}</span>;
      })}
    </span>
  );
}

export function MessageBubble({
  message,
  isStreaming,
  streamingContent,
  className
}: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const isAssistant = message.role === 'assistant';
  const isError = message.content.startsWith('Error:');
  const hasTools = message.toolCalls && message.toolCalls.length > 0;

  const content = isStreaming && streamingContent ? streamingContent : message.content;
  const parsedContent = parseContent(content);
  const hasCodeBlocks = parsedContent.some(p => p.type === 'code');

  return (
    <div
      className={cn(
        'flex gap-3 p-4',
        isUser ? 'flex-row-reverse' : 'flex-row',
        className
      )}
    >
      {/* Avatar */}
      <div
        className={cn(
          'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center',
          isUser
            ? 'bg-primary text-primary-foreground'
            : isError
              ? 'bg-destructive/10 text-destructive'
              : 'bg-muted'
        )}
      >
        {isUser ? (
          <User className="w-4 h-4" />
        ) : isError ? (
          <AlertCircle className="w-4 h-4" />
        ) : (
          <Bot className="w-4 h-4" />
        )}
      </div>

      {/* Message content */}
      <div
        className={cn(
          'flex flex-col gap-1 max-w-[80%]',
          isUser ? 'items-end' : 'items-start'
        )}
      >
        {/* Role label */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            {isUser ? 'You' : 'Aria'}
          </span>
          <span className="text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(message.timestamp), { addSuffix: true })}
          </span>
        </div>

        {/* Tool calls indicator */}
        {hasTools && (
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs mb-1">
            <Wrench className="w-3 h-3" />
            <span>Used tools: {message.toolCalls?.map(t => t.name).join(', ')}</span>
          </div>
        )}

        {/* Content bubble */}
        <div
          className={cn(
            'px-4 py-2.5 rounded-2xl',
            isUser
              ? 'bg-primary text-primary-foreground rounded-tr-sm'
              : isError
                ? 'bg-destructive/10 text-destructive rounded-tl-sm'
                : hasCodeBlocks
                  ? 'bg-muted/50 rounded-tl-sm max-w-full'
                  : 'bg-muted rounded-tl-sm'
          )}
        >
          <div className="text-sm leading-relaxed">
            {parsedContent.map((part, index) => (
              part.type === 'code' ? (
                <CodeBlock key={index} code={part.content} language={part.language || 'text'} />
              ) : (
                <TextContent key={index} content={part.content} />
              )
            ))}
            {isStreaming && (
              <span className="inline-block w-2 h-4 ml-1 bg-current animate-pulse" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Streaming message placeholder
export function StreamingMessage({ className }: { className?: string }) {
  return (
    <div className={cn('flex gap-3 p-4', className)}>
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center">
        <Bot className="w-4 h-4" />
      </div>
      <div className="flex flex-col gap-2">
        <div className="h-3 w-16 bg-muted rounded animate-pulse" />
        <div className="px-4 py-2.5 rounded-2xl rounded-tl-sm bg-muted">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-current rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="w-2 h-2 bg-current rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <div className="w-2 h-2 bg-current rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </div>
      </div>
    </div>
  );
}

// Empty state
export function EmptyState({ className }: { className?: string }) {
  return (
    <div className={cn(
      'flex flex-col items-center justify-center gap-4 p-8 text-center',
      className
    )}>
      <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
        <Bot className="w-8 h-8 text-muted-foreground" />
      </div>
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">Hello, I'm Aria</h2>
        <p className="text-muted-foreground max-w-sm">
          Your local AI coding assistant. I can help you write, debug, and explain code 
          in 30+ programming languages. I also have voice capabilities!
        </p>
      </div>
      <div className="flex flex-wrap gap-2 justify-center max-w-lg">
        {[
          'Write a Python function to sort a list',
          'Debug this JavaScript code',
          'Explain React hooks',
          'Create a FastAPI endpoint',
          'What is async/await in Rust?',
          'Generate a Dockerfile for Node.js'
        ].map((suggestion) => (
          <button
            key={suggestion}
            className="px-3 py-1.5 text-sm bg-muted hover:bg-muted/80 rounded-full transition-colors"
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}
