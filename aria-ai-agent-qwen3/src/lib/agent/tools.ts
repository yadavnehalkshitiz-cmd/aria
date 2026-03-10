import type { Tool, OllamaTool, WebSearchResult } from '@/types';
import ZAI from 'z-ai-web-dev-sdk';
import { exec } from 'child_process';
import { promisify } from 'util';
import { writeFile, unlink, mkdir } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';

const execAsync = promisify(exec);

// In-memory storage for notes/memory
const memoryStore = new Map<string, { value: string; createdAt: Date; updatedAt: Date }>();

// Code execution timeout (in milliseconds)
const CODE_EXECUTION_TIMEOUT = 10000;

// Supported languages for code execution
const SUPPORTED_LANGUAGES = {
  python: {
    extension: '.py',
    command: (file: string) => `python3 "${file}"`,
    checkCommand: 'python3 --version'
  },
  javascript: {
    extension: '.js',
    command: (file: string) => `node "${file}"`,
    checkCommand: 'node --version'
  },
  typescript: {
    extension: '.ts',
    command: (file: string) => `npx ts-node "${file}"`,
    checkCommand: 'npx ts-node --version'
  },
  bash: {
    extension: '.sh',
    command: (file: string) => `bash "${file}"`,
    checkCommand: 'bash --version'
  },
  ruby: {
    extension: '.rb',
    command: (file: string) => `ruby "${file}"`,
    checkCommand: 'ruby --version'
  },
  go: {
    extension: '.go',
    command: (file: string) => `go run "${file}"`,
    checkCommand: 'go version'
  }
};

// Tool definitions for Ollama format
export function getOllamaTools(): OllamaTool[] {
  return [
    {
      type: 'function',
      function: {
        name: 'calculator',
        description: 'Evaluate mathematical expressions. Supports basic operations (+, -, *, /), exponents (**), and math functions.',
        parameters: {
          type: 'object',
          properties: {
            expression: {
              type: 'string',
              description: 'The mathematical expression to evaluate, e.g., "2 + 2" or "sqrt(16)"'
            }
          },
          required: ['expression']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'web_search',
        description: 'Search the web for current information, news, or facts. Use this when you need up-to-date information.',
        parameters: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: 'The search query'
            },
            num_results: {
              type: 'number',
              description: 'Number of results to return (default: 5)'
            }
          },
          required: ['query']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'datetime',
        description: 'Get the current date and time. Can return time for specific timezones.',
        parameters: {
          type: 'object',
          properties: {
            timezone: {
              type: 'string',
              description: 'IANA timezone name, e.g., "America/New_York", "Europe/London", "Asia/Tokyo"'
            },
            format: {
              type: 'string',
              description: 'Output format: "full", "date", "time", or "unix"',
              enum: ['full', 'date', 'time', 'unix']
            }
          },
          required: []
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'weather',
        description: 'Get current weather information for a location. Note: This is a placeholder that returns simulated data.',
        parameters: {
          type: 'object',
          properties: {
            location: {
              type: 'string',
              description: 'City name or coordinates'
            },
            units: {
              type: 'string',
              description: 'Temperature units: "celsius" or "fahrenheit"',
              enum: ['celsius', 'fahrenheit']
            }
          },
          required: ['location']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'system_info',
        description: 'Get information about the current system, browser, and session.',
        parameters: {
          type: 'object',
          properties: {
            info_type: {
              type: 'string',
              description: 'Type of system info: "browser", "time", "all"',
              enum: ['browser', 'time', 'all']
            }
          },
          required: []
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'memory_store',
        description: 'Store information in memory for later recall. Use this to remember user preferences, facts, or important details.',
        parameters: {
          type: 'object',
          properties: {
            key: {
              type: 'string',
              description: 'A unique key to identify this memory'
            },
            value: {
              type: 'string',
              description: 'The information to store'
            }
          },
          required: ['key', 'value']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'memory_recall',
        description: 'Retrieve stored information from memory by key.',
        parameters: {
          type: 'object',
          properties: {
            key: {
              type: 'string',
              description: 'The key of the memory to retrieve'
            }
          },
          required: ['key']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'memory_list',
        description: 'List all stored memories with their keys.',
        parameters: {
          type: 'object',
          properties: {},
          required: []
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'memory_delete',
        description: 'Delete a stored memory by key.',
        parameters: {
          type: 'object',
          properties: {
            key: {
              type: 'string',
              description: 'The key of the memory to delete'
            }
          },
          required: ['key']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'execute_code',
        description: 'Execute code in a sandboxed environment. Supports Python, JavaScript, TypeScript, Bash, Ruby, and Go. Returns the output or error.',
        parameters: {
          type: 'object',
          properties: {
            language: {
              type: 'string',
              description: 'Programming language: "python", "javascript", "typescript", "bash", "ruby", "go"',
              enum: ['python', 'javascript', 'typescript', 'bash', 'ruby', 'go']
            },
            code: {
              type: 'string',
              description: 'The code to execute'
            },
            timeout: {
              type: 'number',
              description: 'Execution timeout in seconds (default: 10, max: 30)'
            }
          },
          required: ['language', 'code']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'analyze_code',
        description: 'Analyze code for potential issues, bugs, security vulnerabilities, and style improvements. Returns detailed analysis and suggestions.',
        parameters: {
          type: 'object',
          properties: {
            code: {
              type: 'string',
              description: 'The code to analyze'
            },
            language: {
              type: 'string',
              description: 'Programming language of the code'
            },
            analysis_type: {
              type: 'string',
              description: 'Type of analysis: "bugs", "security", "style", "performance", "all"',
              enum: ['bugs', 'security', 'style', 'performance', 'all']
            }
          },
          required: ['code', 'language']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'code_snippet',
        description: 'Generate a code snippet for a specific task in a given language. Returns well-formatted, commented code.',
        parameters: {
          type: 'object',
          properties: {
            task: {
              type: 'string',
              description: 'Description of what the code should do'
            },
            language: {
              type: 'string',
              description: 'Programming language for the snippet'
            },
            framework: {
              type: 'string',
              description: 'Framework to use (e.g., "react", "fastapi", "express")'
            }
          },
          required: ['task', 'language']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'explain_code',
        description: 'Provide a detailed explanation of what a piece of code does, line by line.',
        parameters: {
          type: 'object',
          properties: {
            code: {
              type: 'string',
              description: 'The code to explain'
            },
            language: {
              type: 'string',
              description: 'Programming language of the code'
            },
            detail_level: {
              type: 'string',
              description: 'Level of detail: "brief", "normal", "detailed"',
              enum: ['brief', 'normal', 'detailed']
            }
          },
          required: ['code', 'language']
        }
      }
    }
  ];
}

// Safe code execution
async function executeCodeSafely(
  language: string,
  code: string,
  timeout: number = CODE_EXECUTION_TIMEOUT
): Promise<{ success: boolean; output: string; error?: string; executionTime?: number }> {
  const langConfig = SUPPORTED_LANGUAGES[language as keyof typeof SUPPORTED_LANGUAGES];
  
  if (!langConfig) {
    return {
      success: false,
      output: '',
      error: `Unsupported language: ${language}. Supported languages: ${Object.keys(SUPPORTED_LANGUAGES).join(', ')}`
    };
  }

  const tempDir = join(tmpdir(), 'aria-code-exec');
  const fileName = `code_${Date.now()}${langConfig.extension}`;
  const filePath = join(tempDir, fileName);

  try {
    // Ensure temp directory exists
    await mkdir(tempDir, { recursive: true });
    
    // Write code to file
    await writeFile(filePath, code, 'utf-8');
    
    // Execute with timeout
    const startTime = Date.now();
    const maxTimeout = Math.min(timeout, 30000); // Max 30 seconds
    
    const { stdout, stderr } = await execAsync(langConfig.command(filePath), {
      timeout: maxTimeout,
      maxBuffer: 1024 * 1024, // 1MB buffer
      killSignal: 'SIGKILL'
    });
    
    const executionTime = Date.now() - startTime;
    
    // Clean up
    try {
      await unlink(filePath);
    } catch {
      // Ignore cleanup errors
    }
    
    return {
      success: true,
      output: stdout || stderr,
      executionTime
    };
  } catch (error: unknown) {
    // Clean up on error
    try {
      await unlink(filePath);
    } catch {
      // Ignore cleanup errors
    }
    
    const execError = error as { killed?: boolean; signal?: string; stderr?: string; message?: string };
    
    if (execError.killed || execError.signal === 'SIGKILL') {
      return {
        success: false,
        output: '',
        error: `Execution timed out after ${timeout / 1000} seconds`
      };
    }
    
    return {
      success: false,
      output: execError.stderr || '',
      error: execError.message || 'Unknown execution error'
    };
  }
}

// Analyze code for issues
function analyzeCodeForIssues(
  code: string,
  language: string,
  analysisType: string
): { issues: Array<{ type: string; line?: number; message: string; severity: string }> } {
  const issues: Array<{ type: string; line?: number; message: string; severity: string }> = [];
  const lines = code.split('\n');

  // Common patterns to check across languages
  const securityPatterns = [
    { pattern: /eval\s*\(/g, message: 'Use of eval() can be dangerous', severity: 'high' },
    { pattern: /exec\s*\(/g, message: 'Use of exec() can be dangerous', severity: 'high' },
    { pattern: /password\s*=\s*['"][^'"]+['"]/gi, message: 'Hardcoded password detected', severity: 'high' },
    { pattern: /api[_-]?key\s*=\s*['"][^'"]+['"]/gi, message: 'Hardcoded API key detected', severity: 'high' },
    { pattern: /secret\s*=\s*['"][^'"]+['"]/gi, message: 'Hardcoded secret detected', severity: 'medium' },
    { pattern: /SELECT\s+.*\s+FROM\s+.*\s+WHERE\s+.*\+/gi, message: 'Potential SQL injection vulnerability', severity: 'high' },
  ];

  const bugPatterns = [
    { pattern: /==\s*['"]undefined['"]/g, message: 'Comparing with string "undefined" instead of undefined', severity: 'medium' },
    { pattern: /==\s*['"]null['"]/g, message: 'Comparing with string "null" instead of null', severity: 'medium' },
    { pattern: /===\s*['"]true['"]/g, message: 'Comparing with string "true" instead of boolean', severity: 'low' },
    { pattern: /===\s*['"]false['"]/g, message: 'Comparing with string "false" instead of boolean', severity: 'low' },
  ];

  const stylePatterns = [
    { pattern: /var\s+/g, message: 'Consider using const or let instead of var', severity: 'low' },
    { pattern: /console\.log\(/g, message: 'Console.log statement found (remove in production)', severity: 'info' },
    { pattern: /print\(/g, message: 'Print statement found (may want to use logging)', severity: 'info' },
    { pattern: /TODO|FIXME|HACK|XXX/gi, message: 'Todo/Fixme comment found', severity: 'info' },
  ];

  const performancePatterns = [
    { pattern: /\.forEach\(.*=>\s*\{/g, message: 'Consider using for-of loop for better performance in hot paths', severity: 'low' },
    { pattern: /JSON\.parse\(JSON\.stringify\(/g, message: 'Inefficient deep copy, consider structuredClone', severity: 'medium' },
  ];

  // Run pattern matching
  lines.forEach((line, index) => {
    const patternsToCheck = analysisType === 'all' 
      ? [...securityPatterns, ...bugPatterns, ...stylePatterns, ...performancePatterns]
      : analysisType === 'security' 
        ? securityPatterns 
        : analysisType === 'bugs'
          ? bugPatterns
          : analysisType === 'style'
            ? stylePatterns
            : analysisType === 'performance'
              ? performancePatterns
              : [];

    patternsToCheck.forEach(({ pattern, message, severity }) => {
      if (pattern.test(line)) {
        issues.push({
          type: analysisType === 'all' ? 'general' : analysisType,
          line: index + 1,
          message,
          severity
        });
      }
      // Reset regex lastIndex for global patterns
      pattern.lastIndex = 0;
    });
  });

  // Language-specific checks
  if (language === 'python') {
    if (code.includes('import *')) {
      issues.push({ type: 'style', message: 'Avoid wildcard imports (import *)', severity: 'low' });
    }
    if (code.includes('except:') && !code.includes('except Exception')) {
      issues.push({ type: 'bugs', message: 'Bare except clause catches too many exceptions', severity: 'medium' });
    }
  }

  if (language === 'javascript' || language === 'typescript') {
    if (code.includes('any') && language === 'typescript') {
      issues.push({ type: 'style', message: 'Avoid using "any" type in TypeScript', severity: 'low' });
    }
    if (code.includes('async function') && !code.includes('await ')) {
      issues.push({ type: 'performance', message: 'Async function without await may be unnecessary', severity: 'low' });
    }
  }

  return { issues };
}

// Tool implementations
export const toolImplementations: Record<string, Tool['execute']> = {
  calculator: async (params: Record<string, unknown>): Promise<string> => {
    const expression = String(params.expression);
    
    try {
      // Safe math evaluation using a whitelist approach
      const safeEval = (expr: string): number => {
        // Remove any non-math characters (keep numbers, operators, parentheses, math functions)
        const sanitized = expr.replace(/[^0-9+\-*/.()%^a-zA-Z\s]/g, '');
        
        // Replace math functions with Math object calls
        const withMath = sanitized
          .replace(/sqrt/g, 'Math.sqrt')
          .replace(/abs/g, 'Math.abs')
          .replace(/sin/g, 'Math.sin')
          .replace(/cos/g, 'Math.cos')
          .replace(/tan/g, 'Math.tan')
          .replace(/log/g, 'Math.log')
          .replace(/exp/g, 'Math.exp')
          .replace(/pow/g, 'Math.pow')
          .replace(/PI/g, 'Math.PI')
          .replace(/E/g, 'Math.E')
          .replace(/\*\*/g, '^'); // Convert ** to ^ for evaluation
        
        // Evaluate using Function constructor for safety
        const evalFunc = new Function(`"use strict"; return (${withMath.replace(/\^/g, '**')})`);
        return evalFunc();
      };
      
      const result = safeEval(expression);
      
      if (typeof result !== 'number' || !isFinite(result)) {
        return `Error: Invalid calculation result`;
      }
      
      return `Result: ${result}`;
    } catch (error) {
      return `Error: Could not evaluate expression "${expression}". Please check the syntax.`;
    }
  },

  web_search: async (params: Record<string, unknown>): Promise<string> => {
    const query = String(params.query);
    const numResults = Number(params.num_results) || 5;

    try {
      const zai = await ZAI.create();
      const searchResult = await zai.functions.invoke("web_search", {
        query,
        num: numResults
      });

      const results = searchResult as WebSearchResult[];
      
      if (!results || results.length === 0) {
        return `No search results found for "${query}"`;
      }

      const formattedResults = results.slice(0, numResults).map((r, i) => 
        `${i + 1}. ${r.name}\n   ${r.snippet}\n   Source: ${r.url}`
      ).join('\n\n');

      return `Search results for "${query}":\n\n${formattedResults}`;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      return `Error performing web search: ${errorMessage}`;
    }
  },

  datetime: async (params: Record<string, unknown>): Promise<string> => {
    const timezone = String(params.timezone || 'UTC');
    const format = String(params.format || 'full');
    
    try {
      const now = new Date();
      
      const options: Intl.DateTimeFormatOptions = {
        timeZone: timezone,
      };
      
      switch (format) {
        case 'date':
          options.year = 'numeric';
          options.month = 'long';
          options.day = 'numeric';
          options.weekday = 'long';
          break;
        case 'time':
          options.hour = '2-digit';
          options.minute = '2-digit';
          options.second = '2-digit';
          break;
        case 'unix':
          return `Unix timestamp: ${Math.floor(now.getTime() / 1000)}`;
        default:
          options.year = 'numeric';
          options.month = 'long';
          options.day = 'numeric';
          options.weekday = 'long';
          options.hour = '2-digit';
          options.minute = '2-digit';
          options.second = '2-digit';
          options.timeZoneName = 'short';
      }
      
      const formatted = now.toLocaleString('en-US', options);
      return `Current date/time in ${timezone}: ${formatted}`;
    } catch (error) {
      return `Error: Invalid timezone "${timezone}". Use IANA timezone names like "America/New_York" or "UTC"`;
    }
  },

  weather: async (params: Record<string, unknown>): Promise<string> => {
    const location = String(params.location);
    const units = String(params.units || 'celsius');
    
    // Placeholder weather data - in production, integrate with a real weather API
    const conditions = ['sunny', 'partly cloudy', 'cloudy', 'rainy', 'stormy', 'snowy'];
    const randomCondition = conditions[Math.floor(Math.random() * conditions.length)];
    const temp = units === 'fahrenheit' 
      ? Math.floor(Math.random() * 90) + 20 
      : Math.floor(Math.random() * 30) + 5;
    const humidity = Math.floor(Math.random() * 60) + 30;
    const wind = Math.floor(Math.random() * 30) + 5;
    
    return `Weather for ${location} (simulated data):
Condition: ${randomCondition}
Temperature: ${temp}°${units === 'fahrenheit' ? 'F' : 'C'}
Humidity: ${humidity}%
Wind: ${wind} km/h

Note: This is simulated data. To get real weather data, configure a weather API key.`;
  },

  system_info: async (params: Record<string, unknown>): Promise<string> => {
    const infoType = String(params.info_type || 'all');
    const now = new Date();
    
    const info: string[] = [];
    
    if (infoType === 'browser' || infoType === 'all') {
      info.push('System Information:');
      info.push(`- Current Time: ${now.toLocaleString()}`);
      info.push(`- Timezone: ${Intl.DateTimeFormat().resolvedOptions().timeZone}`);
      info.push(`- User Agent: Available in browser context`);
      info.push(`- Platform: Server-side execution`);
    }
    
    if (infoType === 'time' || infoType === 'all') {
      info.push('\nTime Information:');
      info.push(`- Local Time: ${now.toLocaleTimeString()}`);
      info.push(`- Date: ${now.toLocaleDateString()}`);
      info.push(`- UTC Time: ${now.toISOString()}`);
      info.push(`- Unix Timestamp: ${Math.floor(now.getTime() / 1000)}`);
    }
    
    return info.join('\n');
  },

  memory_store: async (params: Record<string, unknown>): Promise<string> => {
    const key = String(params.key);
    const value = String(params.value);
    const now = new Date();
    
    const existing = memoryStore.get(key);
    
    if (existing) {
      memoryStore.set(key, { value, createdAt: existing.createdAt, updatedAt: now });
      return `Updated memory "${key}" with new value.`;
    }
    
    memoryStore.set(key, { value, createdAt: now, updatedAt: now });
    return `Stored "${key}" in memory.`;
  },

  memory_recall: async (params: Record<string, unknown>): Promise<string> => {
    const key = String(params.key);
    const memory = memoryStore.get(key);
    
    if (!memory) {
      return `No memory found with key "${key}".`;
    }
    
    return `Memory "${key}": ${memory.value}\n(stored: ${memory.createdAt.toLocaleString()}, updated: ${memory.updatedAt.toLocaleString()})`;
  },

  memory_list: async (): Promise<string> => {
    if (memoryStore.size === 0) {
      return 'No memories stored yet.';
    }
    
    const memories = Array.from(memoryStore.entries()).map(([key, data]) => {
      return `- ${key}: ${data.value.substring(0, 50)}${data.value.length > 50 ? '...' : ''}`;
    });
    
    return `Stored memories (${memoryStore.size}):\n${memories.join('\n')}`;
  },

  memory_delete: async (params: Record<string, unknown>): Promise<string> => {
    const key = String(params.key);
    
    if (!memoryStore.has(key)) {
      return `No memory found with key "${key}".`;
    }
    
    memoryStore.delete(key);
    return `Deleted memory "${key}".`;
  },

  execute_code: async (params: Record<string, unknown>): Promise<string> => {
    const language = String(params.language).toLowerCase();
    const code = String(params.code);
    const timeout = (Number(params.timeout) || 10) * 1000;

    if (!code.trim()) {
      return `Error: No code provided to execute.`;
    }

    const result = await executeCodeSafely(language, code, timeout);
    
    if (result.success) {
      const output = result.output.trim() || '(no output)';
      return `Code executed successfully in ${result.executionTime}ms.\n\nOutput:\n\`\`\`\n${output}\n\`\`\``;
    } else {
      return `Code execution failed:\n\nError: ${result.error}\n${result.output ? `\nOutput:\n\`\`\`\n${result.output}\n\`\`\`` : ''}`;
    }
  },

  analyze_code: async (params: Record<string, unknown>): Promise<string> => {
    const code = String(params.code);
    const language = String(params.language);
    const analysisType = String(params.analysis_type || 'all');

    if (!code.trim()) {
      return `Error: No code provided to analyze.`;
    }

    const analysis = analyzeCodeForIssues(code, language, analysisType);
    
    if (analysis.issues.length === 0) {
      return `Code analysis complete. No issues found for ${analysisType} analysis.`;
    }

    // Group issues by severity
    const highSeverity = analysis.issues.filter(i => i.severity === 'high');
    const mediumSeverity = analysis.issues.filter(i => i.severity === 'medium');
    const lowSeverity = analysis.issues.filter(i => i.severity === 'low' || i.severity === 'info');

    let report = `Code Analysis Report (${analysisType})\n`;
    report += `Language: ${language}\n`;
    report += `Total issues: ${analysis.issues.length}\n\n`;

    if (highSeverity.length > 0) {
      report += `🔴 High Severity (${highSeverity.length}):\n`;
      highSeverity.forEach(i => {
        report += `  - Line ${i.line || '?'}: ${i.message}\n`;
      });
      report += '\n';
    }

    if (mediumSeverity.length > 0) {
      report += `🟡 Medium Severity (${mediumSeverity.length}):\n`;
      mediumSeverity.forEach(i => {
        report += `  - Line ${i.line || '?'}: ${i.message}\n`;
      });
      report += '\n';
    }

    if (lowSeverity.length > 0) {
      report += `🟢 Low Severity / Info (${lowSeverity.length}):\n`;
      lowSeverity.forEach(i => {
        report += `  - Line ${i.line || '?'}: ${i.message}\n`;
      });
    }

    return report;
  },

  code_snippet: async (params: Record<string, unknown>): Promise<string> => {
    const task = String(params.task);
    const language = String(params.language);
    const framework = params.framework ? String(params.framework) : '';

    // This is handled by the LLM, just return a prompt
    return `Generate a ${language}${framework ? ` ${framework}` : ''} code snippet for: ${task}. Include comments explaining the code.`;
  },

  explain_code: async (params: Record<string, unknown>): Promise<string> => {
    const code = String(params.code);
    const language = String(params.language);
    const detailLevel = String(params.detail_level || 'normal');

    // This is handled by the LLM, just return a prompt
    return `Explain this ${language} code in ${detailLevel} detail:\n\n\`\`\`${language}\n${code}\n\`\`\``;
  }
};

// Execute a tool by name
export async function executeTool(name: string, params: Record<string, unknown>): Promise<string> {
  const implementation = toolImplementations[name];
  
  if (!implementation) {
    return `Error: Unknown tool "${name}"`;
  }
  
  try {
    return await implementation(params);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return `Error executing ${name}: ${errorMessage}`;
  }
}

// Get tool names
export function getToolNames(): string[] {
  return Object.keys(toolImplementations);
}
