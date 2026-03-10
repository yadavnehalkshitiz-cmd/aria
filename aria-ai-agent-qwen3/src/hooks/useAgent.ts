'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Message, AgentStatus, AppSettings, OllamaModel } from '@/types';

// Default settings
const defaultSettings: AppSettings = {
  model: 'qwen3:8b',
  ollamaUrl: 'http://localhost:11434',
  systemPrompt: '',
  voice: {
    enabled: true,
    voiceURI: '',
    rate: 1,
    pitch: 1,
    volume: 1,
    language: 'en-US'
  },
  recognition: {
    enabled: true,
    continuous: false,
    language: 'en-US',
    interimResults: true
  },
  listeningMode: 'push-to-talk',
  theme: 'dark'
};

// Settings store with persistence
interface SettingsStore {
  settings: AppSettings;
  updateSettings: (updates: Partial<AppSettings>) => void;
  resetSettings: () => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      settings: defaultSettings,
      updateSettings: (updates) =>
        set((state) => ({
          settings: { ...state.settings, ...updates }
        })),
      resetSettings: () => set({ settings: defaultSettings })
    }),
    {
      name: 'aria-agent-settings'
    }
  )
);

// Agent hook return type
export interface UseAgentReturn {
  messages: Message[];
  status: AgentStatus;
  error: string | null;
  models: string[];
  isConnected: boolean;
  isStreaming: boolean;
  streamingContent: string;
  settings: AppSettings;
  sendMessage: (content: string) => Promise<void>;
  clearMessages: () => void;
  checkConnection: () => Promise<void>;
  fetchModels: () => Promise<void>;
  updateSettings: (updates: Partial<AppSettings>) => void;
  exportConversation: () => string;
  importConversation: (data: string) => boolean;
}

export function useAgent(): UseAgentReturn {
  const { settings, updateSettings } = useSettingsStore();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<AgentStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [models, setModels] = useState<string[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  
  const abortControllerRef = useRef<AbortController | null>(null);

  // Check Ollama connection
  const checkConnection = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/chat?action=check&ollamaUrl=${encodeURIComponent(settings.ollamaUrl)}`
      );
      const data = await response.json();
      
      if (data.connected) {
        setIsConnected(true);
        setModels(data.models || []);
        setError(null);
      } else {
        setIsConnected(false);
        setError('Ollama is not running. Please start Ollama first.');
      }
    } catch (err) {
      setIsConnected(false);
      setError('Failed to connect to Ollama');
    }
  }, [settings.ollamaUrl]);

  // Fetch available models
  const fetchModels = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/chat?action=models&ollamaUrl=${encodeURIComponent(settings.ollamaUrl)}`
      );
      const data = await response.json();
      
      if (data.models) {
        setModels(data.models.map((m: OllamaModel) => m.name));
      }
    } catch (err) {
      console.error('Failed to fetch models:', err);
    }
  }, [settings.ollamaUrl]);

  // Send message to agent
  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || status === 'thinking') return;

    // Add user message
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: content.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setStatus('thinking');
    setError(null);
    setIsStreaming(true);
    setStreamingContent('');

    // Create abort controller for this request
    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          messages: messages.slice(-20), // Last 20 messages for context
          model: settings.model,
          ollamaUrl: settings.ollamaUrl,
          systemPrompt: settings.systemPrompt,
          voiceMode: settings.voice.enabled
        }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to get response');
      }

      // Handle streaming response
      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response body');

      const decoder = new TextDecoder();
      let fullContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              
              if (data.error) {
                throw new Error(data.error);
              }

              if (data.content) {
                fullContent = data.content;
                setStreamingContent(fullContent);
              }

              if (data.done) {
                // Add assistant message
                const assistantMessage: Message = {
                  id: `assistant-${Date.now()}`,
                  role: 'assistant',
                  content: fullContent,
                  timestamp: new Date()
                };

                setMessages(prev => [...prev, assistantMessage]);
                setStatus('idle');
                setIsStreaming(false);
                setStreamingContent('');
              }
            } catch (e) {
              // Skip invalid JSON
              if (e instanceof SyntaxError) continue;
              throw e;
            }
          }
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        // Request was aborted, that's fine
        return;
      }

      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMessage);
      setStatus('error');
      
      // Add error message to chat
      const errorMessageObj: Message = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: `Error: ${errorMessage}`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessageObj]);
    } finally {
      setIsStreaming(false);
      setStreamingContent('');
      setStatus('idle');
    }
  }, [messages, settings, status]);

  // Clear messages
  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
    setStatus('idle');
  }, []);

  // Abort current request
  const abortRequest = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  // Export conversation
  const exportConversation = useCallback(() => {
    const exportData = {
      exportedAt: new Date().toISOString(),
      messages,
      settings
    };
    return JSON.stringify(exportData, null, 2);
  }, [messages, settings]);

  // Import conversation
  const importConversation = useCallback((data: string): boolean => {
    try {
      const importData = JSON.parse(data);
      if (importData.messages && Array.isArray(importData.messages)) {
        setMessages(importData.messages);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  // Initial connection check
  useEffect(() => {
    checkConnection();
  }, [checkConnection]);

  return {
    messages,
    status,
    error,
    models,
    isConnected,
    isStreaming,
    streamingContent,
    settings,
    sendMessage,
    clearMessages,
    checkConnection,
    fetchModels,
    updateSettings,
    exportConversation,
    importConversation
  };
}
