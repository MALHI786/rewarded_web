# Chatbot Setup Guide (n8n + Ollama)

This guide explains how to set up the RewardsMarket AI chatbot using **n8n** (workflow automation) and **Ollama** (local LLM).

## Prerequisites

- Node.js 18+ installed
- n8n installed locally
- Ollama installed locally with llama3.2 model

---

## 1. Install & Start Ollama

### Install Ollama

Download from: https://ollama.com/download

Or via command line:

```bash
# Windows (PowerShell as Admin)
winget install Ollama.Ollama

# macOS
brew install ollama

# Linux
curl -fsSL https://ollama.com/install.sh | sh
```

### Pull the Llama 3.2 Model

```bash
ollama pull llama3.2
```

### Start Ollama Server

```bash
ollama serve
```

Ollama runs on `http://localhost:11434` by default.

### Test Ollama

```bash
curl http://localhost:11434/api/generate -d '{
  "model": "llama3.2",
  "prompt": "Hello, how are you?",
  "stream": false
}'
```

---

## 2. Install & Start n8n

### Install n8n

```bash
npm install -g n8n
```

### Start n8n

```bash
n8n start
```

n8n runs on `http://localhost:5678` by default.

Open your browser and go to `http://localhost:5678` to access the n8n editor.

---

## 3. Import the Chatbot Workflow

1. Open n8n in your browser: `http://localhost:5678`
2. Click **"+ Create new workflow"** or use the menu
3. Click the **three dots menu (⋮)** → **Import from File**
4. Select the file: `docs/n8n-chatbot-workflow.json` from this repository
5. Click **Save** to save the workflow
6. Click **Activate** (toggle in top-right) to enable the webhook

### Alternative: Create Workflow Manually

If import doesn't work, create the workflow manually:

1. **Webhook Node**
   - HTTP Method: POST
   - Path: `chat`
   - Response Mode: "Using 'Respond to Webhook' node"
   - Add CORS headers (see below)

2. **HTTP Request Node** (Ollama API)
   - Method: POST
   - URL: `http://localhost:11434/api/generate`
   - Body Type: JSON
   - Body:
     ```json
     {
       "model": "llama3.2",
       "prompt": "You are a helpful assistant for RewardsMarket... User: {{ $json.body.message }}",
       "stream": false
     }
     ```

3. **Respond to Webhook Node**
   - Response Body: `{{ { response: $json.response } }}`

### CORS Configuration

In the Webhook node, add these response headers:

| Header | Value |
|--------|-------|
| Access-Control-Allow-Origin | * |
| Access-Control-Allow-Methods | POST, OPTIONS |
| Access-Control-Allow-Headers | Content-Type |

---

## 4. Test the Webhook

Once the workflow is active, test it:

```bash
curl -X POST http://localhost:5678/webhook/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "How do I earn credits?"}'
```

Expected response:

```json
{
  "response": "To earn credits on RewardsMarket, you can complete various offers such as..."
}
```

---

## 5. Configure Frontend Environment

Create `.env.local` in the `frontend` folder:

```bash
cd frontend
cp .env.example .env.local
```

Edit `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
NEXT_PUBLIC_N8N_WEBHOOK_URL=http://localhost:5678/webhook/chat
```

---

## 6. Run the Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` - you should see a chat bubble in the bottom-right corner.

---

## 7. Production Deployment

For production, you have several options:

### Option A: n8n Cloud

1. Sign up at https://n8n.io/cloud
2. Import your workflow
3. Update `NEXT_PUBLIC_N8N_WEBHOOK_URL` to your n8n cloud webhook URL

### Option B: Self-hosted n8n with Tunnel

Use ngrok or Cloudflare Tunnel to expose your local n8n:

```bash
# Install ngrok
ngrok http 5678
```

This gives you a public URL like `https://abc123.ngrok.io`. Update your frontend env:

```env
NEXT_PUBLIC_N8N_WEBHOOK_URL=https://abc123.ngrok.io/webhook/chat
```

### Option C: Deploy n8n on a Server

Deploy n8n on a VPS (DigitalOcean, AWS, etc.) with Ollama:

```bash
# Docker Compose example
docker-compose -f docker-compose.n8n.yml up -d
```

---

## 8. Customizing the Chatbot

### Change the AI Prompt

Edit the HTTP Request node in n8n and modify the prompt:

```
You are a helpful assistant for RewardsMarket, a platform where users can:
- Earn credits by completing sponsored offers (surveys, app installs, etc.)
- Use credits to boost marketplace listings
- Withdraw earnings (in production mode)

Be friendly, helpful, and concise. If you don't know something, say so.

User: {user_message}
Assistant:
```

### Use a Different Model

Change the model in the Ollama API call:

```json
{
  "model": "mistral",  // or "codellama", "phi", etc.
  "prompt": "...",
  "stream": false
}
```

### Add Context/Memory

For conversation memory, you can:
1. Store conversation history in a database (via n8n database nodes)
2. Pass previous messages in the prompt
3. Use n8n's built-in variables for session management

---

## Troubleshooting

### "Connection refused" error

- Make sure Ollama is running: `ollama serve`
- Make sure n8n is running: `n8n start`
- Check the URLs match your local setup

### CORS errors

- Ensure CORS headers are configured in the n8n Webhook node
- For development, you can use a browser extension to disable CORS

### Slow responses

- Ollama runs on CPU by default; responses may take 10-30 seconds
- For faster responses, use a GPU or a smaller model like `phi`

### n8n webhook not working

1. Make sure the workflow is **Activated** (toggle in top-right)
2. Check the webhook URL: `http://localhost:5678/webhook/chat`
3. Check n8n logs for errors

---

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Frontend      │────▶│      n8n        │────▶│    Ollama       │
│   (Next.js)     │◀────│   (Webhook)     │◀────│  (llama3.2)     │
└─────────────────┘     └─────────────────┘     └─────────────────┘
     :3000                   :5678                   :11434
```

---

## Summary of URLs

| Service | Local URL | Purpose |
|---------|-----------|---------|
| Frontend | http://localhost:3000 | Web application |
| Backend API | http://localhost:3001 | NestJS API |
| n8n | http://localhost:5678 | Workflow automation |
| n8n Webhook | http://localhost:5678/webhook/chat | Chatbot endpoint |
| Ollama | http://localhost:11434 | Local LLM server |

---

## Need Help?

- n8n Documentation: https://docs.n8n.io
- Ollama Documentation: https://ollama.com/docs
- Llama 3.2 Model: https://ollama.com/library/llama3.2
