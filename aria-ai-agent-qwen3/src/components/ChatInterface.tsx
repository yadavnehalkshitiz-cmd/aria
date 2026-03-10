'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send, Square, Loader2 } from 'lucide-react';
import type { Message, AgentStatus } from '@/types';
import { MessageBubble, StreamingMessage, EmptyState } from './MessageBubble';
import { VoiceButton } from './VoiceButton';
import { VoiceVisualizer } from './VoiceVisualizer';
import { AgentStatusIndicator, ConnectionStatus } from './AgentStatus';
import { SettingsPanel, HelpDialog } from './SettingsPanel';
import { useVoiceRecognition } from '@/hooks/useVoiceRecognition';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import { useAgent, useSettingsStore } from '@/hooks/useAgent';

export function ChatInterface() {
  const { settings, updateSettings } = useSettingsStore();
  const {
    messages,
    status,
    error,
    models,
    isConnected,
    isStreaming,
    streamingContent,
    sendMessage,
    clearMessages,
    checkConnection,
    fetchModels,
    exportConversation
  } = useAgent();

  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Voice recognition
  const {
    isListening,
    transcript,
    isSupported: voiceSupported,
    start: startListening,
    stop: stopListening,
    reset: resetTranscript
  } = useVoiceRecognition({
    continuous: settings.listeningMode === 'always-listening',
    interimResults: true,
    lang: settings.recognition.language,
    onResult: (text, isFinal) => {
      if (isFinal) {
        setInput(prev => prev + text);
      }
    }
  });

  // Speech synthesis
  const {
    speak,
    cancel: cancelSpeech,
    isSpeaking,
    voices,
    setVoice,
    isSupported: ttsSupported
  } = useSpeechSynthesis({
    voiceURI: settings.voice.voiceURI,
    rate: settings.voice.rate,
    pitch: settings.voice.pitch,
    volume: settings.voice.volume,
    onEnd: () => {
      // Auto-resume listening if in always-listening mode
      if (settings.listeningMode === 'always-listening' && settings.recognition.enabled) {
        setTimeout(() => startListening(), 500);
      }
    }
  });

  // Scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingContent]);

  // Speak assistant messages
  useEffect(() => {
    if (
      settings.voice.enabled &&
      ttsSupported &&
      messages.length > 0 &&
      messages[messages.length - 1].role === 'assistant' &&
      !isStreaming
    ) {
      const lastMessage = messages[messages.length - 1];
      // Stop listening while speaking
      if (isListening) {
        stopListening();
      }
      speak(lastMessage.content);
    }
  }, [messages, isStreaming, settings.voice.enabled]);

  // Handle send message
  const handleSend = useCallback(async () => {
    const message = input.trim();
    if (!message || status === 'thinking') return;

    setInput('');
    resetTranscript();
    
    // Stop any ongoing speech
    if (isSpeaking) {
      cancelSpeech();
    }
    
    await sendMessage(message);
  }, [input, status, sendMessage, resetTranscript, isSpeaking, cancelSpeech]);

  // Handle key press
  const handleKeyPress = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }, [handleSend]);

  // Handle voice input
  const handleVoiceStart = useCallback(() => {
    if (isSpeaking) {
      cancelSpeech();
    }
    setInput('');
    resetTranscript();
    startListening();
  }, [isSpeaking, cancelSpeech, resetTranscript, startListening]);

  const handleVoiceStop = useCallback(() => {
    stopListening();
    // Small delay to ensure transcript is captured
    setTimeout(() => {
      if (input.trim()) {
        sendMessage(input.trim());
        setInput('');
        resetTranscript();
      }
    }, 100);
  }, [stopListening, input, sendMessage, resetTranscript]);

  // Determine current agent status
  const getAgentStatus = (): AgentStatus => {
    if (isListening) return 'listening';
    if (isSpeaking) return 'speaking';
    if (status === 'thinking' || isStreaming) return 'thinking';
    if (error) return 'error';
    return 'idle';
  };

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
            <span className="text-white font-bold text-lg">A</span>
          </div>
          <div>
            <h1 className="font-semibold">Aria</h1>
            <p className="text-xs text-muted-foreground">Local AI Voice & Code Assistant</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <AgentStatusIndicator
            status={getAgentStatus()}
            isConnected={isConnected}
            modelName={settings.model}
          />
          <HelpDialog />
          <SettingsPanel
            models={models}
            voices={voices}
            isConnected={isConnected}
            onCheckConnection={checkConnection}
            onExport={exportConversation}
            onClear={clearMessages}
          />
        </div>
      </header>

      {/* Connection Status (when not connected) */}
      {!isConnected && (
        <div className="px-4 py-2">
          <ConnectionStatus
            isConnected={isConnected}
            models={models}
            currentModel={settings.model}
            onCheckConnection={checkConnection}
          />
        </div>
      )}

      {/* Messages Area */}
      <ScrollArea ref={scrollRef} className="flex-1 px-4">
        {messages.length === 0 ? (
          <EmptyState className="h-full" />
        ) : (
          <div className="py-4 space-y-1">
            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))}
            {isStreaming && !streamingContent && (
              <StreamingMessage />
            )}
            {isStreaming && streamingContent && (
              <MessageBubble
                message={{
                  id: 'streaming',
                  role: 'assistant',
                  content: streamingContent,
                  timestamp: new Date()
                }}
                isStreaming
                streamingContent={streamingContent}
              />
            )}
          </div>
        )}
      </ScrollArea>

      {/* Voice Visualizer */}
      {(isListening || isSpeaking) && (
        <div className="px-4 py-2">
          <VoiceVisualizer
            isListening={isListening}
            isSpeaking={isSpeaking}
            className="h-12 rounded-lg bg-muted/50"
          />
        </div>
      )}

      {/* Input Area */}
      <div className="p-4 border-t bg-background">
        <div className="flex items-end gap-3 max-w-4xl mx-auto">
          {/* Voice Button */}
          {settings.recognition.enabled && (
            <VoiceButton
              isListening={isListening}
              isSupported={voiceSupported}
              isDisabled={!isConnected}
              mode={settings.listeningMode}
              onStart={handleVoiceStart}
              onStop={handleVoiceStop}
              size="md"
            />
          )}

          {/* Text Input */}
          <div className="flex-1 relative">
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={
                isListening
                  ? 'Listening...'
                  : status === 'thinking'
                    ? 'Thinking...'
                    : 'Type a message...'
              }
              disabled={status === 'thinking' || !isConnected}
              className="pr-12 h-12 rounded-full"
            />
          </div>

          {/* Send Button */}
          <Button
            onClick={handleSend}
            disabled={!input.trim() || status === 'thinking' || !isConnected}
            size="icon"
            className="h-12 w-12 rounded-full"
          >
            {status === 'thinking' ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </Button>
        </div>

        {/* Quick tips */}
        <div className="mt-3 text-center">
          <p className="text-xs text-muted-foreground">
            {settings.listeningMode === 'push-to-talk'
              ? 'Hold the mic button to talk, or type your message'
              : 'Click the mic to start/stop listening, or type your message'}
          </p>
        </div>
      </div>
    </div>
  );
}
