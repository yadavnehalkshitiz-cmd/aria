import { NextRequest, NextResponse } from 'next/server';
import { createAgent } from '@/lib/agent';
import { getOllamaClient } from '@/lib/ollama';
import type { Message } from '@/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Check Ollama connection and list models
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const action = searchParams.get('action');

  const ollamaUrl = searchParams.get('ollamaUrl') || 'http://localhost:11434';
  const client = getOllamaClient(ollamaUrl);

  try {
    if (action === 'models') {
      const models = await client.listModels();
      return NextResponse.json({ success: true, models });
    }

    if (action === 'check') {
      const result = await client.checkConnection();
      if (result.connected) {
        const models = await client.listModels();
        return NextResponse.json({ 
          success: true, 
          connected: true,
          models: models.map(m => m.name)
        });
      }
      return NextResponse.json({ 
        success: false, 
        connected: false,
        error: result.error 
      });
    }

    // Default: check connection
    const result = await client.checkConnection();
    return NextResponse.json(result);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}

// Chat endpoint with streaming
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const {
      message,
      messages = [],
      model = 'qwen3:8b',
      ollamaUrl = 'http://localhost:11434',
      systemPrompt,
      voiceMode = false
    } = body;

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    // Create agent with config
    const agent = createAgent({
      model,
      ollamaUrl,
      systemPrompt,
      voiceMode
    });

    // Check connection first
    const connectionCheck = await agent.checkConnection();
    if (!connectionCheck.connected) {
      return NextResponse.json({
        error: 'ollama_not_running',
        message: 'Ollama is not running. Please start Ollama first.',
        setup: agent.getSetupInstructions()
      }, { status: 503 });
    }

    // Create a TransformStream for streaming response
    const encoder = new TextEncoder();
    const stream = new TransformStream();
    const writer = stream.writable.getWriter();

    // Process message and stream response
    (async () => {
      try {
        const existingMessages = messages as Message[];
        
        for await (const response of agent.processMessage(message, existingMessages)) {
          const data = JSON.stringify({
            content: response.content,
            toolCalls: response.toolCalls,
            toolResults: response.toolResults,
            done: response.done,
            error: response.error
          });
          
          await writer.write(encoder.encode(`data: ${data}\n\n`));
          
          if (response.done) {
            break;
          }
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        await writer.write(encoder.encode(`data: ${JSON.stringify({ error: errorMessage, done: true })}\n\n`));
      } finally {
        await writer.close();
      }
    })();

    return new Response(stream.readable, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
