# 🚀 Memotize with Ollama - Local Setup Guide

This guide will help you set up Memotize to run completely locally using Ollama instead of cloud APIs.

## Prerequisites

- **Docker** (for Ollama)
- **Node.js** v16+
- **Python** 3.9+
- **Git**

## Step 1: Install Ollama

### Option A: Using Docker (Recommended)

```bash
# Pull Ollama Docker image
docker pull ollama/ollama

# Run Ollama container
docker run -d -v ollama:/root/.ollama -p 11434:11434 --name ollama ollama/ollama

# Pull a model (e.g., llama2)
docker exec -it ollama ollama pull llama2

# Or use a smaller model for faster responses
docker exec -it ollama ollama pull mistral
```

### Option B: Direct Installation

Visit https://ollama.ai and download the installer for your OS.

```bash
# After installation, pull a model
ollama pull llama2

# Or smaller/faster models:
ollama pull mistral
ollama pull phi
```

### Verify Ollama is Running

```bash
curl http://localhost:11434/api/tags
```

You should see a list of available models.

## Step 2: Clone and Setup Memotize

```bash
# Clone repository
git clone <your-repo-url>
cd memotize

# Backend setup
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Frontend setup
cd ../frontend
yarn install  # or: npm install
```

## Step 3: Configure Environment Variables

### Backend Configuration (`backend/.env`):

```env
# Database (uses SQLite - no setup needed)
MONGO_URL="mongodb://localhost:27017"
DB_NAME="test_database"

# Security
JWT_SECRET_KEY=your-secret-key-change-in-production
CORS_ORIGINS=http://localhost:3000

# Ollama Configuration
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=llama2

# Alternative models you can use:
# OLLAMA_MODEL=mistral
# OLLAMA_MODEL=phi
# OLLAMA_MODEL=llama3
```

### Frontend Configuration (`frontend/.env`):

```env
REACT_APP_BACKEND_URL=http://localhost:8001
```

## Step 4: Start the Application

### Terminal 1 - Backend:
```bash
cd backend
source venv/bin/activate
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### Terminal 2 - Frontend:
```bash
cd frontend
yarn start
```

## Step 5: Test Your Setup

1. Open browser to `http://localhost:3000`
2. Register a new account
3. Upload a PDF document
4. Ask a question
5. Verify you get an AI-generated response

## Troubleshooting

### Ollama Not Responding

```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# Restart Ollama (Docker)
docker restart ollama

# Check Ollama logs (Docker)
docker logs ollama

# Test model directly
curl http://localhost:11434/api/generate -d '{
  "model": "llama2",
  "prompt": "Why is the sky blue?",
  "stream": false
}'
```

### Slow Response Times

- Use smaller models: `mistral` or `phi` instead of `llama2`
- Reduce context size in `pdf_processor.py` (decrease `chunk_size`)
- Use GPU acceleration if available (see Ollama docs)

### Documents Not Found After Upload

The app now uses **persistent ChromaDB storage**. Documents are saved to `backend/chroma_db/` and persist across restarts.

If you still see "No documents found":
1. Check backend logs for ChromaDB errors
2. Verify the `chroma_db` folder exists in backend/
3. Try re-uploading a document and check console output

```bash
# Check ChromaDB directory
ls -la backend/chroma_db/

# View backend logs for debug info
tail -f backend/logs/app.log
```

## Performance Tips

### 1. Choose the Right Model

| Model | Size | Speed | Quality | Best For |
|-------|------|-------|---------|----------|
| **phi** | ~2GB | ⚡⚡⚡ | Good | Quick responses, testing |
| **mistral** | ~4GB | ⚡⚡ | Better | Balanced performance |
| **llama2** | ~7GB | ⚡ | Best | Production quality |
| **llama3** | ~8GB | ⚡ | Excellent | Latest, high quality |

### 2. GPU Acceleration

If you have an NVIDIA GPU:

```bash
# Install Ollama with GPU support
docker run -d --gpus=all -v ollama:/root/.ollama -p 11434:11434 ollama/ollama

# Or use CUDA directly (Linux)
export OLLAMA_GPU_OVERRIDE=1
```

### 3. Optimize Response Time

Edit `backend/llm_service.py`:

```python
# Reduce timeout if needed
timeout=aiohttp.ClientTimeout(total=30)  # instead of 60

# Add temperature for faster responses
"temperature": 0.7,
"top_p": 0.9
```

## Advanced Configuration

### Custom Models

```bash
# Pull specific model versions
ollama pull llama2:13b
ollama pull codellama
ollama pull vicuna

# Update .env
OLLAMA_MODEL=llama2:13b
```

### Production Deployment

For production, consider:

1. **Dedicated Ollama Server:**
   ```bash
   # Run on separate machine
   OLLAMA_URL=http://ollama-server:11434
   ```

2. **Load Balancing:**
   - Run multiple Ollama instances
   - Use nginx for load balancing

3. **Monitoring:**
   - Track response times
   - Monitor GPU/CPU usage
   - Log all queries for analysis

## Comparing with Cloud APIs

### Advantages of Local Ollama:
- ✅ **Privacy**: All data stays on your machine
- ✅ **Cost**: No per-request fees
- ✅ **Offline**: Works without internet
- ✅ **Customizable**: Use any open-source model

### Disadvantages:
- ❌ **Hardware**: Requires decent CPU/GPU
- ❌ **Speed**: Slower than cloud APIs
- ❌ **Quality**: May not match GPT-4o quality

## Model Recommendations

### For Development/Testing:
```env
OLLAMA_MODEL=phi
```

### For Production (Good Balance):
```env
OLLAMA_MODEL=mistral
```

### For Best Quality:
```env
OLLAMA_MODEL=llama3
```

## Switching Back to Cloud API

If you want to use Emergent Universal Key again:

1. Edit `backend/llm_service.py` - restore the Emergent integration code
2. Update `backend/.env`:
   ```env
   EMERGENT_LLM_KEY=your_key_here
   ```
3. Restart backend

## Support

- **Ollama Docs**: https://github.com/ollama/ollama
- **Model Library**: https://ollama.ai/library
- **Issues**: https://github.com/your-repo/issues

---

**Happy Memotizing! 🚀**
