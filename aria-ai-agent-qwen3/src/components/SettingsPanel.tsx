'use client';

import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Settings, 
  Bot, 
  Mic, 
  Volume2, 
  Moon, 
  Sun, 
  RefreshCw,
  HelpCircle,
  ExternalLink,
  Download,
  Upload,
  Trash2
} from 'lucide-react';
import type { AppSettings } from '@/types';
import { useSettingsStore } from '@/hooks/useAgent';

interface SettingsPanelProps {
  models: string[];
  voices: SpeechSynthesisVoice[];
  isConnected: boolean;
  onCheckConnection: () => void;
  onExport: () => void;
  onClear: () => void;
  className?: string;
}

export function SettingsPanel({
  models,
  voices,
  isConnected,
  onCheckConnection,
  onExport,
  onClear,
  className
}: SettingsPanelProps) {
  const { settings, updateSettings, resetSettings } = useSettingsStore();
  const [isOpen, setIsOpen] = useState(false);

  // Group voices by language
  const voicesByLanguage = voices.reduce((acc, voice) => {
    const lang = voice.lang.split('-')[0].toUpperCase();
    if (!acc[lang]) acc[lang] = [];
    acc[lang].push(voice);
    return acc;
  }, {} as Record<string, SpeechSynthesisVoice[]>);

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className={className}>
          <Settings className="w-5 h-5" />
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Settings
          </SheetTitle>
          <SheetDescription>
            Configure your AI voice agent
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="h-[calc(100vh-8rem)] mt-6">
          <div className="space-y-6 pr-4">
            {/* Model Settings */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium flex items-center gap-2">
                <Bot className="w-4 h-4" />
                Model Settings
              </h3>
              
              <div className="space-y-2">
                <Label htmlFor="ollama-url">Ollama URL</Label>
                <div className="flex gap-2">
                  <Input
                    id="ollama-url"
                    value={settings.ollamaUrl}
                    onChange={(e) => updateSettings({ ollamaUrl: e.target.value })}
                    placeholder="http://localhost:11434"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={onCheckConnection}
                    title="Check connection"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  {isConnected ? (
                    <span className="text-green-500">Connected to Ollama</span>
                  ) : (
                    <span className="text-red-500">Not connected</span>
                  )}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="model">Model</Label>
                <Select
                  value={settings.model}
                  onValueChange={(value) => updateSettings({ model: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a model" />
                  </SelectTrigger>
                  <SelectContent>
                    {models.length > 0 ? (
                      models.map((model) => (
                        <SelectItem key={model} value={model}>
                          {model}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value={settings.model} disabled>
                        No models available
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="system-prompt">System Prompt</Label>
                <Textarea
                  id="system-prompt"
                  value={settings.systemPrompt}
                  onChange={(e) => updateSettings({ systemPrompt: e.target.value })}
                  placeholder="Leave empty for default prompt..."
                  rows={4}
                />
              </div>
            </div>

            {/* Voice Settings */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium flex items-center gap-2">
                <Mic className="w-4 h-4" />
                Voice Input
              </h3>

              <div className="flex items-center justify-between">
                <Label htmlFor="voice-enabled">Enable Voice Input</Label>
                <Switch
                  id="voice-enabled"
                  checked={settings.recognition.enabled}
                  onCheckedChange={(checked) => 
                    updateSettings({ 
                      recognition: { ...settings.recognition, enabled: checked } 
                    })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label>Listening Mode</Label>
                <Select
                  value={settings.listeningMode}
                  onValueChange={(value: 'push-to-talk' | 'always-listening') => 
                    updateSettings({ listeningMode: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="push-to-talk">Push to Talk</SelectItem>
                    <SelectItem value="always-listening">Always Listening</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Recognition Language</Label>
                <Select
                  value={settings.recognition.language}
                  onValueChange={(value) => 
                    updateSettings({ 
                      recognition: { ...settings.recognition, language: value } 
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en-US">English (US)</SelectItem>
                    <SelectItem value="en-GB">English (UK)</SelectItem>
                    <SelectItem value="zh-CN">Chinese (Simplified)</SelectItem>
                    <SelectItem value="zh-TW">Chinese (Traditional)</SelectItem>
                    <SelectItem value="ja">Japanese</SelectItem>
                    <SelectItem value="ko">Korean</SelectItem>
                    <SelectItem value="es-ES">Spanish</SelectItem>
                    <SelectItem value="fr-FR">French</SelectItem>
                    <SelectItem value="de-DE">German</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Speech Output Settings */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium flex items-center gap-2">
                <Volume2 className="w-4 h-4" />
                Speech Output
              </h3>

              <div className="flex items-center justify-between">
                <Label htmlFor="tts-enabled">Enable Speech Output</Label>
                <Switch
                  id="tts-enabled"
                  checked={settings.voice.enabled}
                  onCheckedChange={(checked) => 
                    updateSettings({ 
                      voice: { ...settings.voice, enabled: checked } 
                    })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label>Voice</Label>
                <Select
                  value={settings.voice.voiceURI}
                  onValueChange={(value) => 
                    updateSettings({ 
                      voice: { ...settings.voice, voiceURI: value } 
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a voice" />
                  </SelectTrigger>
                  <SelectContent className="max-h-64">
                    {Object.entries(voicesByLanguage).map(([lang, langVoices]) => (
                      <div key={lang}>
                        <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                          {lang}
                        </div>
                        {langVoices.map((voice) => (
                          <SelectItem key={voice.voiceURI} value={voice.voiceURI}>
                            {voice.name}
                          </SelectItem>
                        ))}
                      </div>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Speed: {settings.voice.rate.toFixed(1)}x</Label>
                <Slider
                  value={[settings.voice.rate]}
                  onValueChange={([value]) => 
                    updateSettings({ voice: { ...settings.voice, rate: value } })
                  }
                  min={0.5}
                  max={2}
                  step={0.1}
                />
              </div>

              <div className="space-y-2">
                <Label>Pitch: {settings.voice.pitch.toFixed(1)}</Label>
                <Slider
                  value={[settings.voice.pitch]}
                  onValueChange={([value]) => 
                    updateSettings({ voice: { ...settings.voice, pitch: value } })
                  }
                  min={0.5}
                  max={2}
                  step={0.1}
                />
              </div>
            </div>

            {/* Data Management */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium flex items-center gap-2">
                <Download className="w-4 h-4" />
                Data
              </h3>

              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={onExport}>
                  <Download className="w-4 h-4 mr-2" />
                  Export Chat
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={onClear}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Clear Chat
                </Button>
              </div>

              <Button 
                variant="ghost" 
                size="sm" 
                onClick={resetSettings}
                className="text-muted-foreground"
              >
                Reset All Settings
              </Button>
            </div>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}

// Help dialog
export function HelpDialog({ className }: { className?: string }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className={className}>
          <HelpCircle className="w-5 h-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Setup Guide</DialogTitle>
          <DialogDescription>
            Get started with your local AI voice assistant
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="ollama" className="mt-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="ollama">Ollama</TabsTrigger>
            <TabsTrigger value="coding">Coding</TabsTrigger>
            <TabsTrigger value="voice">Voice</TabsTrigger>
            <TabsTrigger value="usage">Tools</TabsTrigger>
          </TabsList>

          <TabsContent value="ollama" className="space-y-4 mt-4">
            <div className="space-y-2">
              <h4 className="font-medium">1. Install Ollama</h4>
              <div className="bg-muted p-3 rounded-md font-mono text-sm overflow-x-auto">
                <code>curl -fsSL https://ollama.com/install.sh | sh</code>
              </div>
              <p className="text-sm text-muted-foreground">
                Or download from{' '}
                <a 
                  href="https://ollama.com/download" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-primary hover:underline inline-flex items-center gap-1"
                >
                  ollama.com/download
                  <ExternalLink className="w-3 h-3" />
                </a>
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">2. Start Ollama</h4>
              <div className="bg-muted p-3 rounded-md font-mono text-sm">
                <code>ollama serve</code>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">3. Download a Model</h4>
              <div className="bg-muted p-3 rounded-md font-mono text-sm space-y-1">
                <code className="block">ollama pull llama3.2</code>
                <code className="block text-muted-foreground"># or: ollama pull mistral</code>
                <code className="block text-muted-foreground"># or: ollama pull gemma2:2b</code>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">4. Verify Installation</h4>
              <div className="bg-muted p-3 rounded-md font-mono text-sm">
                <code>ollama list</code>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">Recommended Coding Models</h4>
              <div className="bg-muted p-3 rounded-md font-mono text-sm space-y-1">
                <code className="block">ollama pull codellama</code>
                <code className="block text-muted-foreground"># or: ollama pull deepseek-coder</code>
                <code className="block text-muted-foreground"># or: ollama pull starcoder2</code>
              </div>
              <p className="text-xs text-muted-foreground">
                These models are optimized for code generation and understanding.
              </p>
            </div>
          </TabsContent>

          <TabsContent value="coding" className="space-y-4 mt-4">
            <div className="space-y-2">
              <h4 className="font-medium">Supported Languages</h4>
              <div className="grid grid-cols-3 gap-2 text-sm">
                {['Python', 'JavaScript', 'TypeScript', 'Java', 'C', 'C++', 'C#', 'Rust', 'Go', 'Swift', 'Kotlin', 'Ruby', 'PHP', 'SQL', 'Bash'].map((lang) => (
                  <div key={lang} className="px-2 py-1 bg-muted rounded text-center text-xs">
                    {lang}
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">Frameworks & Libraries</h4>
              <div className="text-sm text-muted-foreground space-y-1">
                <p><strong>Frontend:</strong> React, Next.js, Vue, Angular, Svelte</p>
                <p><strong>Backend:</strong> Node.js, FastAPI, Django, Spring Boot</p>
                <p><strong>Mobile:</strong> Flutter, React Native, Swift, Kotlin</p>
                <p><strong>AI/ML:</strong> PyTorch, TensorFlow, LangChain, HuggingFace</p>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">Code Examples</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li><code className="text-xs bg-muted px-1 rounded">"Write a Python function to..."</code></li>
                <li><code className="text-xs bg-muted px-1 rounded">"Debug this JavaScript code..."</code></li>
                <li><code className="text-xs bg-muted px-1 rounded">"Explain how React hooks work"</code></li>
                <li><code className="text-xs bg-muted px-1 rounded">"Convert this Python to Rust"</code></li>
                <li><code className="text-xs bg-muted px-1 rounded">"Create a Dockerfile for..."</code></li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">Code Execution</h4>
              <p className="text-sm text-muted-foreground">
                I can execute code in Python, JavaScript, TypeScript, Bash, Ruby, and Go. 
                Just ask me to run your code!
              </p>
              <div className="bg-muted p-3 rounded-md text-sm font-mono">
                <p className="text-muted-foreground text-xs mb-2"># Example:</p>
                <code>"Run this Python code: print('Hello!')"</code>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="voice" className="space-y-4 mt-4">
            <div className="space-y-2">
              <h4 className="font-medium">Browser Permissions</h4>
              <p className="text-sm text-muted-foreground">
                When you first use voice features, your browser will ask for microphone permission.
                Click "Allow" to enable voice input.
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">Listening Modes</h4>
              <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                <li><strong>Push to Talk:</strong> Hold the microphone button while speaking</li>
                <li><strong>Always Listening:</strong> Click to start/stop continuous listening</li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">Supported Browsers</h4>
              <p className="text-sm text-muted-foreground">
                Voice features work best in Chrome, Edge, and Safari. Firefox has limited support.
              </p>
            </div>
          </TabsContent>

          <TabsContent value="usage" className="space-y-4 mt-4">
            <div className="space-y-2">
              <h4 className="font-medium">General Tools</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li><strong>Calculator:</strong> "What is 15% of 850?"</li>
                <li><strong>Web Search:</strong> "Search for latest AI news"</li>
                <li><strong>DateTime:</strong> "What time is it in Tokyo?"</li>
                <li><strong>Weather:</strong> "What's the weather in Paris?"</li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">Memory Tools</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li><strong>Store:</strong> "Remember my favorite color is blue"</li>
                <li><strong>Recall:</strong> "What's my favorite color?"</li>
                <li><strong>List:</strong> "What do you remember about me?"</li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">Code Tools</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li><strong>Execute:</strong> "Run this Python code: print('Hi')"</li>
                <li><strong>Analyze:</strong> "Check this code for bugs"</li>
                <li><strong>Generate:</strong> "Write a function to sort a list"</li>
                <li><strong>Explain:</strong> "Explain what this code does"</li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">Tips</h4>
              <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                <li>Be specific about what you need</li>
                <li>For code, specify the language</li>
                <li>I can use multiple tools together</li>
                <li>Ask for explanations if you need more detail</li>
              </ul>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
