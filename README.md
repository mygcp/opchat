# opchat

Chat SPA that connects to any OpenAI-compatible LLM API. All data stored in IndexedDB. No backend required.

**Stack:** React 19 + TypeScript + Bun + IndexedDB

---

## English

### Requirements

- [Bun](https://bun.sh) runtime

### Installation

```bash
git clone https://github.com/mygcp/opchat
cd chat-ai-local
bun install
```

### Development

```bash
bun run dev
```

Server starts at `http://localhost:3000`

### Production Build

```bash
bun run build
```

Output goes to `dist/` directory.

### Testing

```bash
bun test
```

### Usage

1. Open the app in your browser
2. Create a profile with your LLM API URL and key
3. Start chatting

