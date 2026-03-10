# 🤖 Aria - Local AI Voice & Code Agent

A powerful, privacy-focused AI assistant that runs **100% locally** on your laptop. Features voice input/output, code execution, and intelligent tools - all powered by Ollama with the Qwen3:8b model.

## ✨ Features

### 🎤 Voice Capabilities
- **Speech Recognition** - Voice-to-text using Web Speech API (free, browser-native)
- **Speech Synthesis** - Text-to-speech with multiple voice options
- **Push-to-Talk Mode** - Hold mic button while speaking
- **Always-Listening Mode** - Continuous voice monitoring
- **Multi-language Support** - 9+ languages (EN, ZH, JA, KO, ES, FR, DE)

### 💻 Programming Support (30+ Languages)
- **Core Languages**: Python, Java, C, C++, C#, Rust, Go, Swift, Kotlin
- **Web Development**: JavaScript, TypeScript, HTML, CSS, PHP
- **Frontend Frameworks**: React, Next.js, Vue, Angular, Svelte
- **Backend Frameworks**: Node.js, FastAPI, Django, Spring Boot
- **Mobile Development**: Flutter, React Native, Swift, Kotlin
- **AI/ML**: PyTorch, TensorFlow, LangChain, HuggingFace
- **DevOps**: Docker, Kubernetes, Terraform

### 🛠️ Built-in Tools
- **Calculator** - Evaluate mathematical expressions
- **Web Search** - Search the web for current information
- **DateTime** - Get time in any timezone
- **Weather** - Weather information
- **Memory** - Store and recall information
- **Code Execution** - Run Python, JS, TS, Bash, Ruby, Go code
- **Code Analysis** - Detect bugs, security issues, and style problems

### 🎨 Modern UI
- Dark mode default with theme toggle
- Real-time streaming responses
- Syntax highlighting for code blocks
- Voice waveform visualization
- Copy-to-clipboard for code
- Responsive design

## 🚀 Quick Start

### 1. Install Ollama

**macOS / Linux:**
```bash
curl -fsSL https://ollama.com/install.sh | sh
```

**Windows:**
Download from: https://ollama.com/download

### 2. Start Ollama
```bash
ollama serve
```

### 3. Download the Model
```bash
ollama pull qwen3:8b
```

### 4. Run the Application
```bash
# Install dependencies
bun install

# Start development server
bun run dev
```

Open **http://localhost:3000** in your browser.

## 📋 Requirements

| Requirement | Minimum | Recommended |
|-------------|---------|-------------|
| RAM | 8GB | 16GB+ |
| Storage | 10GB free | 20GB+ free |
| CPU | 4 cores | 8+ cores |
| GPU | Not required | Apple Silicon / NVIDIA |

## 🎯 Usage Examples

### Voice Commands
```
"What time is it in Tokyo?"
"Calculate 15% of 850"
"Search for latest AI news"
"Remember my birthday is June 15"
```

### Code Examples
```
"Write a Python function to sort a list"
"Debug this JavaScript code: [code]"
"Explain how React hooks work"
"Run this code: print('Hello!')"
"Check this code for security issues"
```

## 🔒 Privacy

- **100% Local** - All AI processing runs on your machine
- **No Cloud** - No data sent to external servers
- **Voice in Browser** - Voice processing stays local
- **Your Data** - Conversations stay on your device

## 🛠️ Configuration

Access settings via the ⚙️ icon to configure:
- Ollama URL and model selection
- Voice input/output settings
- Speech rate and pitch
- Listening mode (push-to-talk / always-listening)
- Custom system prompts

## 📁 Project Structure

```
src/
├── app/
│   ├── page.tsx           # Main chat UI
│   ├── layout.tsx         # Root layout
│   └── api/chat/route.ts  # Backend API
├── components/
│   ├── ChatInterface.tsx  # Main chat component
│   ├── VoiceButton.tsx    # Voice input button
│   ├── MessageBubble.tsx  # Chat messages
│   ├── SettingsPanel.tsx  # Configuration panel
│   └── ui/                # UI components
├── hooks/
│   ├── useVoiceRecognition.ts
│   ├── useSpeechSynthesis.ts
│   └── useAgent.ts
├── lib/
│   ├── agent/             # Agent framework
│   │   ├── index.ts       # Main agent class
│   │   ├── tools.ts       # Tool implementations
│   │   └── prompts.ts     # System prompts
│   └── ollama.ts          # Ollama client
└── types/
    └── index.ts           # TypeScript types
```

## 🔧 Troubleshooting

| Problem | Solution |
|---------|----------|
| "Ollama not connected" | Run `ollama serve` in terminal |
| "No models available" | Run `ollama pull qwen3:8b` |
| Microphone not working | Allow microphone in browser |
| Slow responses | Try a smaller model like `gemma2:2b` |

## 📜 License

MIT License - Feel free to use and modify!

---

Built with ❤️ for privacy-conscious developers. Powered by Ollama and Qwen3:8b.
