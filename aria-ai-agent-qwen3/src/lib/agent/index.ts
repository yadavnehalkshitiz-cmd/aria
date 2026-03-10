import type { Message, ToolCall, ToolResult, OllamaChatResponse } from '@/types';
import { OllamaClient, getOllamaSetupInstructions } from '@/lib/ollama';
import { getOllamaTools, executeTool, getToolNames } from './tools';
import { getSystemPrompt, ERROR_MESSAGES } from './prompts';

export interface AgentConfig {
  model: string;
  ollamaUrl: string;
  systemPrompt?: string;
  voiceMode?: boolean;
  maxToolCalls?: number;
}

export interface AgentResponse {
  content: string;
  toolCalls?: ToolCall[];
  toolResults?: ToolResult[];
  done: boolean;
  error?: string;
}

export class Agent {
  private client: OllamaClient;
  private config: AgentConfig;
  private conversationHistory: Message[] = [];

  constructor(config: AgentConfig) {
    this.config = config;
    this.client = new OllamaClient(config.ollamaUrl);
  }

  async checkConnection(): Promise<{ connected: boolean; error?: string; models?: string[] }> {
    const connection = await this.client.checkConnection();
    
    if (!connection.connected) {
      return { connected: false, error: connection.error };
    }
    
    const models = await this.client.listModels();
    return { 
      connected: true, 
      models: models.map(m => m.name) 
    };
  }

  setHistory(messages: Message[]): void {
    this.conversationHistory = [...messages];
  }

  clearHistory(): void {
    this.conversationHistory = [];
  }

  async *processMessage(
    userMessage: string,
    existingMessages?: Message[]
  ): AsyncGenerator<AgentResponse, void, unknown> {
    // Build messages array
    const messages = existingMessages || this.conversationHistory;
    
    // Add system prompt
    const systemMessage = {
      id: 'system',
      role: 'system' as const,
      content: getSystemPrompt({
        voiceMode: this.config.voiceMode,
        customPrompt: this.config.systemPrompt
      }),
      timestamp: new Date()
    };

    // Add user message
    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: userMessage,
      timestamp: new Date()
    };

    const allMessages = [systemMessage, ...messages, userMsg];
    const ollamaMessages = allMessages.map(m => ({
      role: m.role,
      content: m.content
    }));

    // Get tools for Ollama
    const tools = getOllamaTools();
    
    try {
      // Stream the response
      let fullContent = '';
      let toolCalls: ToolCall[] = [];
      let currentToolCall: Partial<ToolCall> | null = null;
      
      for await (const chunk of this.client.chatStream(
        { model: this.config.model, messages: ollamaMessages },
        tools
      )) {
        const response = chunk as OllamaChatResponse;
        
        if (response.message) {
          // Accumulate content
          if (response.message.content) {
            fullContent += response.message.content;
            
            yield {
              content: fullContent,
              done: false
            };
          }
          
          // Handle tool calls
          if (response.message.tool_calls) {
            for (const tc of response.message.tool_calls) {
              // Check if this is a continuation of an existing tool call
              const existingCall = toolCalls.find(t => t.id === tc.id);
              
              if (existingCall) {
                // Merge arguments
                existingCall.arguments = {
                  ...existingCall.arguments,
                  ...tc.function.arguments
                };
              } else {
                // New tool call
                toolCalls.push({
                  id: tc.id,
                  name: tc.function.name,
                  arguments: tc.function.arguments
                });
              }
            }
          }
        }
        
        if (response.done) {
          break;
        }
      }

      // Execute tool calls if any
      const toolResults: ToolResult[] = [];
      
      if (toolCalls.length > 0) {
        yield {
          content: fullContent,
          toolCalls,
          done: false
        };
        
        // Execute each tool call
        for (const tc of toolCalls) {
          try {
            const result = await executeTool(tc.name, tc.arguments);
            toolResults.push({
              toolCallId: tc.id,
              name: tc.name,
              result
            });
          } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            toolResults.push({
              toolCallId: tc.id,
              name: tc.name,
              result: `Error: ${errorMessage}`,
              error: true
            });
          }
        }
        
        // If we have tool results, get final response
        if (toolResults.length > 0 && !fullContent) {
          // Add tool results to messages and continue
          const toolMessages = toolResults.map(tr => ({
            role: 'tool' as const,
            content: tr.result,
            name: tr.name
          }));
          
          // Continue conversation with tool results
          const continueMessages = [
            ...ollamaMessages,
            { role: 'assistant' as const, content: '', tool_calls: toolCalls.map(tc => ({
              id: tc.id,
              type: 'function' as const,
              function: { name: tc.name, arguments: tc.arguments }
            }))},
            ...toolMessages.map(tm => ({ role: tm.role, content: tm.content }))
          ];
          
          // Get final response after tool execution
          for await (const chunk of this.client.chatStream(
            { model: this.config.model, messages: continueMessages },
            tools
          )) {
            const response = chunk as OllamaChatResponse;
            
            if (response.message?.content) {
              fullContent += response.message.content;
              
              yield {
                content: fullContent,
                toolCalls,
                toolResults,
                done: false
              };
            }
            
            if (response.done) {
              break;
            }
          }
        }
      }

      // Final response
      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: fullContent,
        timestamp: new Date(),
        toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
        toolResults: toolResults.length > 0 ? toolResults : undefined
      };

      // Update history
      if (!existingMessages) {
        this.conversationHistory.push(userMsg);
        this.conversationHistory.push(assistantMessage);
      }

      yield {
        content: fullContent,
        toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
        toolResults: toolResults.length > 0 ? toolResults : undefined,
        done: true
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      // Check if it's a connection error
      if (errorMessage.includes('fetch') || errorMessage.includes('ECONNREFUSED')) {
        yield {
          content: ERROR_MESSAGES.ollama_not_running,
          done: true,
          error: 'ollama_connection'
        };
      } else {
        yield {
          content: `I encountered an error: ${errorMessage}. Please try again.`,
          done: true,
          error: 'unknown'
        };
      }
    }
  }

  // Get available tools
  getAvailableTools(): string[] {
    return getToolNames();
  }

  // Get setup instructions
  getSetupInstructions(): string {
    return getOllamaSetupInstructions();
  }
}

// Factory function
export function createAgent(config: AgentConfig): Agent {
  return new Agent(config);
}
