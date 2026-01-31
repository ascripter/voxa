# scripts/setup.ps1
Write-Host ">>> Setting up vox∴ink Environment..." -ForegroundColor Cyan

# 1. Check/Install Ollama
if (-not (Get-Command ollama -ErrorAction SilentlyContinue)) {
    Write-Host "Downloading Ollama..."
    Invoke-WebRequest -Uri https://ollama.com/download/OllamaSetup.exe -OutFile ollama_setup.exe
    Start-Process ollama_setup.exe -Wait
    Remove-Item ollama_setup.exe
}
Write-Host "Pulling Qwen2.5 model (this may take a while)..."
ollama pull qwen2.5:7b

# 2. Python Setup
Write-Host "Installing Python dependencies..."
pip install fastapi "uvicorn[standard]" sounddevice numpy scipy faster-whisper sentence-transformers lancedb pynput httpx pydantic python-dotenv pyinstaller datamodel-code-generator langchain langchain-openai langchain-anthropic langchain-google-genai langchain-community

# 3. Frontend Setup
Write-Host "Installing Node dependencies..."
npm install

Write-Host ">>> Setup Complete! Run 'npm run dev' to start." -ForegroundColor Green
Write-Host ">>> Then in another terminal, run 'npm run backend' to start the backend." -ForegroundColor Green
