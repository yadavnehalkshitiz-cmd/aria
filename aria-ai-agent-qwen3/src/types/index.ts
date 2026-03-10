// Message types
export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  timestamp: Date;
  toolCalls?: ToolCall[];
  toolResults?: ToolResult[];
}

// Tool types
export interface Tool {
  name: string;
  description: string;
  parameters: Record<string, {
    type: string;
    description: string;
    required?: boolean;
    enum?: string[];
  }>;
  execute: (params: Record<string, unknown>) => Promise<string>;
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface ToolResult {
  toolCallId: string;
  name: string;
  result: string;
  error?: boolean;
}

// Agent status types
export type AgentStatus = 'idle' | 'listening' | 'thinking' | 'speaking' | 'error';

// Voice types
export interface VoiceSettings {
  enabled: boolean;
  voiceURI: string;
  rate: number;
  pitch: number;
  volume: number;
  language: string;
}

export interface VoiceRecognitionSettings {
  enabled: boolean;
  continuous: boolean;
  language: string;
  interimResults: boolean;
}

// Ollama types
export interface OllamaModel {
  name: string;
  modified_at: string;
  size: number;
  digest: string;
  details?: {
    format: string;
    family: string;
    parameter_size: string;
    quantization_level: string;
  };
}

export interface OllamaChatRequest {
  model: string;
  messages: Array<{
    role: 'user' | 'assistant' | 'system' | 'tool';
    content: string;
    tool_calls?: ToolCall[];
  }>;
  stream?: boolean;
  tools?: OllamaTool[];
}

export interface OllamaTool {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: {
      type: 'object';
      properties: Record<string, unknown>;
      required?: string[];
    };
  };
}

export interface OllamaChatResponse {
  model: string;
  created_at: string;
  message: {
    role: 'assistant';
    content: string;
    tool_calls?: Array<{
      id: string;
      type: 'function';
      function: {
        name: string;
        arguments: Record<string, unknown>;
      };
    }>;
  };
  done: boolean;
}

// Settings types
export interface AppSettings {
  model: string;
  ollamaUrl: string;
  systemPrompt: string;
  voice: VoiceSettings;
  recognition: VoiceRecognitionSettings;
  listeningMode: 'push-to-talk' | 'always-listening';
  theme: 'light' | 'dark' | 'system';
}

// Memory/Notes types
export interface Memory {
  id: string;
  key: string;
  value: string;
  createdAt: Date;
  updatedAt: Date;
}

// Conversation types
export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
}

// API request/response types
export interface ChatAPIRequest {
  messages: Message[];
  model: string;
  systemPrompt: string;
  stream?: boolean;
}

export interface ChatAPIResponse {
  message: Message;
  done: boolean;
}

// Error types
export interface AgentError {
  type: 'ollama_connection' | 'microphone' | 'tts' | 'tool_execution' | 'unknown';
  message: string;
  details?: string;
}

// Web Search result type
export interface WebSearchResult {
  url: string;
  name: string;
  snippet: string;
  host_name: string;
  rank: number;
  date: string;
  favicon: string;
}
