import type { OllamaModel, OllamaChatRequest, OllamaChatResponse, OllamaTool } from '@/types';

const DEFAULT_OLLAMA_URL = 'http://localhost:11434';

export class OllamaClient {
  private baseUrl: string;

  constructor(baseUrl: string = DEFAULT_OLLAMA_URL) {
    this.baseUrl = baseUrl;
  }

  async checkConnection(): Promise<{ connected: boolean; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      
      if (response.ok) {
        return { connected: true };
      }
      return { connected: false, error: `HTTP ${response.status}: ${response.statusText}` };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      return { connected: false, error: errorMessage };
    }
  }

  async listModels(): Promise<OllamaModel[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      
      if (!response.ok) {
        throw new Error(`Failed to list models: ${response.statusText}`);
      }
      
      const data = await response.json();
      return data.models || [];
    } catch (error) {
      console.error('Error listing models:', error);
      return [];
    }
  }

  async chat(
    request: OllamaChatRequest,
    tools?: OllamaTool[]
  ): Promise<Response> {
    const body: Record<string, unknown> = {
      model: request.model,
      messages: request.messages,
      stream: request.stream ?? true,
    };

    if (tools && tools.length > 0) {
      body.tools = tools;
    }

    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(`Ollama chat failed: ${response.statusText}`);
    }

    return response;
  }

  async *chatStream(
    request: OllamaChatRequest,
    tools?: OllamaTool[]
  ): AsyncGenerator<OllamaChatResponse, void, unknown> {
    const response = await this.chat(request, tools);
    const reader = response.body?.getReader();
    
    if (!reader) {
      throw new Error('No response body');
    }

    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        
        for (const line of lines) {
          if (line.trim()) {
            try {
              yield JSON.parse(line);
            } catch (e) {
              console.error('Failed to parse JSON:', line);
            }
          }
        }
      }
      
      // Process any remaining buffer
      if (buffer.trim()) {
        try {
          yield JSON.parse(buffer);
        } catch (e) {
          console.error('Failed to parse final JSON:', buffer);
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  async chatComplete(
    request: OllamaChatRequest,
    tools?: OllamaTool[]
  ): Promise<OllamaChatResponse> {
    const response = await this.chat({ ...request, stream: false }, tools);
    return response.json();
  }

  async pullModel(modelName: string): Promise<Response> {
    const response = await fetch(`${this.baseUrl}/api/pull`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: modelName, stream: false }),
    });

    if (!response.ok) {
      throw new Error(`Failed to pull model: ${response.statusText}`);
    }

    return response;
  }
}

export const getOllamaSetupInstructions = (): string => {
  return `
## Ollama Setup Instructions

### 1. Install Ollama
\`\`\`bash
# macOS/Linux
curl -fsSL https://ollama.com/install.sh | sh

# Or download from https://ollama.com/download
\`\`\`

### 2. Start Ollama
\`\`\`bash
ollama serve
\`\`\`

### 3. Pull a Model
\`\`\`bash
# Recommended models (pick one):
ollama pull llama3.2      # Best general purpose (4.7GB)
ollama pull mistral       # Fast and capable (4.1GB)
ollama pull gemma2:2b     # Lightweight (1.6GB)
ollama pull phi3          # Very fast, small (2.2GB)
\`\`\`

### 4. Verify Installation
\`\`\`bash
ollama list
\`\`\`

### Troubleshooting
- Make sure Ollama is running on port 11434
- Check if the model is downloaded: \`ollama list\`
- Try a smaller model if you have limited RAM
`.trim();
};

// Singleton instance
let ollamaInstance: OllamaClient | null = null;

export function getOllamaClient(baseUrl?: string): OllamaClient {
  if (!ollamaInstance || (baseUrl && ollamaInstance['baseUrl'] !== baseUrl)) {
    ollamaInstance = new OllamaClient(baseUrl);
  }
  return ollamaInstance;
}
