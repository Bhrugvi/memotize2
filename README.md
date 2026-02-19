# 📚 Memotize - AI-Powered Document Q&A Application

> Your intelligent document companion. Upload, ask, and discover insights from your documents with AI-powered precision.

![Memotize Banner](https://images.unsplash.com/photo-1704122545404-56107e7e7adf?w=1200&h=300&fit=crop)

## 🌟 Overview

Memotize is a full-stack document-based Question & Answer application that leverages AI to help you extract insights from your PDF documents. Whether you're a researcher, student, professional, or anyone dealing with large amounts of documentation, Memotize makes it easy to query your documents using natural language.

### ✨ Key Features

- **📄 PDF Document Upload & Processing** - Upload and process multiple PDF files with automatic text extraction and page tracking
- **🤖 AI-Powered Q&A** - Ask questions in natural language and get accurate answers from your documents using OpenAI GPT-4o
- **📊 Excel Batch Processing** - Upload Excel files with multiple questions for bulk processing
- **🔍 Smart History Search** - Automatically checks history before generating new answers to save time and costs
- **✏️ Answer Editing** - Edit AI-generated answers and automatically set confidence to 100%
- **📈 Confidence Scoring** - Get realistic confidence scores (0-100%) based on answer quality and context support
- **🎯 Source Tracking** - View exactly which document and page numbers were used for each answer
- **🌓 Dark/Light Mode** - Professional theme with seamless dark and light mode toggle
- **🔐 Secure Authentication** - JWT-based authentication with bcrypt password hashing
- **💾 Persistent Storage** - SQLite database for reliable data persistence

## 🎨 Design

Memotize features a **clean, professional blue and white color scheme** designed for:
- **Clarity** - Easy-to-read interface with proper contrast
- **Professionalism** - Corporate-friendly design suitable for business use
- **Consistency** - Unified color palette throughout the entire application
- **Accessibility** - Both light and dark modes for comfortable viewing

### Color Palette
- **Primary Blue:** `rgb(37, 99, 235)` - Buttons, links, active states
- **Light Blue:** `rgb(239, 246, 255)` - Backgrounds, subtle highlights
- **White:** `rgb(255, 255, 255)` - Clean backgrounds
- **Dark Mode:** Slate-900 with blue accents

## 🏗️ Architecture

### Tech Stack

#### Backend
- **Framework:** FastAPI (Python)
- **Database:** SQLite with aiosqlite for async operations
- **Vector Storage:** ChromaDB for semantic search
- **AI/LLM:** OpenAI GPT-4o via Emergent Universal Key
- **Embeddings:** Lightweight custom embedding system (deployment-optimized)
- **PDF Processing:** PyPDF2 for text extraction
- **Excel Processing:** openpyxl for spreadsheet handling
- **Authentication:** JWT tokens with passlib/bcrypt
- **CORS:** Enabled for cross-origin requests

#### Frontend
- **Framework:** React 18
- **Styling:** Tailwind CSS
- **UI Components:** Shadcn/UI
- **Routing:** React Router v6
- **HTTP Client:** Axios
- **Notifications:** Sonner for toast messages
- **Icons:** Lucide React
- **Build Tool:** Webpack (Create React App)

### Database Schema

```sql
-- Users
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
);

-- Documents
CREATE TABLE documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    filename TEXT NOT NULL,
    file_type TEXT NOT NULL,
    file_path TEXT NOT NULL,
    upload_date TEXT NOT NULL,
    page_count INTEGER,
    FOREIGN KEY (user_id) REFERENCES users (id)
);

-- Questions
CREATE TABLE questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    question_text TEXT NOT NULL,
    source_type TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users (id)
);

-- Answers
CREATE TABLE answers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    question_id INTEGER NOT NULL,
    answer_text TEXT NOT NULL,
    confidence_score REAL NOT NULL,
    is_edited INTEGER DEFAULT 0,
    document_id INTEGER,
    page_numbers TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (question_id) REFERENCES questions (id),
    FOREIGN KEY (document_id) REFERENCES documents (id)
);
```

## 📦 Installation & Setup

### Prerequisites

- **Node.js** v16+ and npm/yarn
- **Python** 3.9+
- **pip** package manager

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd memotize
```

### 2. Backend Setup

```bash
cd backend

# Create virtual environment (optional but recommended)
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
cp .env.example .env
# Edit .env and add your EMERGENT_LLM_KEY
```

**Backend .env Configuration:**
```env
EMERGENT_LLM_KEY=your_emergent_universal_key_here
JWT_SECRET_KEY=your-secret-key-change-in-production
CORS_ORIGINS=http://localhost:3000
```

### 3. Frontend Setup

```bash
cd ../frontend

# Install dependencies
yarn install
# or: npm install

# Create .env file
cp .env.example .env
```

**Frontend .env Configuration:**
```env
REACT_APP_BACKEND_URL=http://localhost:8001
```

### 4. Running the Application

#### Start Backend (Terminal 1)
```bash
cd backend
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

Backend will be available at: `http://localhost:8001`
API docs at: `http://localhost:8001/docs`

#### Start Frontend (Terminal 2)
```bash
cd frontend
yarn start
# or: npm start
```

Frontend will be available at: `http://localhost:3000`

## 🚀 Usage Guide

### 1. Register/Login
- Navigate to `http://localhost:3000`
- Create a new account or login with existing credentials
- Credentials are securely stored with bcrypt hashing

### 2. Upload PDF Documents
- Click **"Upload PDF"** from the sidebar
- Select one or more PDF files
- Wait for processing (text extraction + embedding)
- View your uploaded documents list

### 3. Ask Questions
- Click **"Ask Question"** from the sidebar
- Type your question in natural language
- Click **"Get Answer"**
- View the answer with:
  - AI-generated response
  - Confidence score (0-100%)
  - Source document name
  - Page numbers used

### 4. Edit Answers
- Click **"Edit Answer"** on any response
- Modify the text as needed
- Save changes (confidence automatically becomes 100%)

### 5. Batch Process Excel Questions
- Click **"Excel Questions"** from the sidebar
- Upload an Excel file with questions in the first column
- Click **"Extract Questions"**
- Click **"Process All Questions"**
- View all generated answers with sources

### 6. Search History
- Click **"History"** from the sidebar
- Use the search bar to find previous questions
- View all past Q&A sessions
- Confidence scores and edit status are displayed

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Documents
- `POST /api/documents/upload` - Upload PDF
- `GET /api/documents` - List user's documents

### Questions & Answers
- `POST /api/questions/ask` - Ask a question
- `GET /api/history` - Get Q&A history (with optional search)
- `PUT /api/answers/{id}/edit` - Edit an answer

### Excel Processing
- `POST /api/excel/upload` - Upload Excel file
- `POST /api/excel/process` - Process questions from Excel

## 🔧 Configuration

### Confidence Scoring Logic

The AI provides confidence scores based on:
- **90-100%:** Answer explicitly stated in context
- **70-89%:** Answer clearly implied or directly inferred
- **50-69%:** Requires interpretation or combines multiple sources
- **30-49%:** Partially supported with gaps
- **0-29%:** Uncertain or context doesn't fully support

The system also auto-adjusts scores if:
- Answer contains "cannot answer" → max 20%
- Answer contains "possibly/might be" → max 65%

### Embedding System

Memotize uses a lightweight embedding system optimized for deployment:
- Character-frequency based embeddings (768 dimensions)
- No heavy ML dependencies (PyTorch, TensorFlow)
- Fast and efficient for production environments
- Can be upgraded to OpenAI embeddings for better accuracy

## 🧪 Testing

### Backend Testing
```bash
cd backend
pytest tests/
```

### Frontend Testing
```bash
cd frontend
yarn test
# or: npm test
```

### Manual Testing
Use the provided curl commands:

```bash
# Register user
curl -X POST http://localhost:8001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123"}'

# Login
curl -X POST http://localhost:8001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123"}'
```

## 🔐 Security Features

- **Password Hashing:** bcrypt with salt rounds
- **JWT Authentication:** Secure token-based auth
- **CORS Protection:** Configured allowed origins
- **Input Validation:** Pydantic models for all requests
- **SQL Injection Protection:** Parameterized queries
- **File Upload Validation:** Type and size restrictions

## 📊 Performance

- **Fast Search:** Vector-based semantic search in <100ms
- **Efficient Storage:** SQLite for lightweight deployment
- **Async Operations:** Non-blocking I/O for better concurrency
- **Smart Caching:** History check before new generation
- **Hot Reload:** Development mode with auto-refresh

## 🆘 Troubleshooting

### Common Issues

**Issue:** "No documents found" error when asking questions
- **Solution:** Make sure you've uploaded at least one PDF document
- Check backend logs for processing errors
- Verify PDF contains extractable text (not scanned images)

**Issue:** Backend not starting
- **Solution:** Check if port 8001 is already in use
- Verify all dependencies are installed: `pip install -r requirements.txt`
- Check EMERGENT_LLM_KEY is set in .env

**Issue:** Frontend not connecting to backend
- **Solution:** Verify REACT_APP_BACKEND_URL in frontend/.env
- Check CORS settings in backend
- Ensure backend is running before starting frontend

**Issue:** Low confidence scores
- **Solution:** This is expected if context doesn't fully support the answer
- Upload more relevant documents
- Try rephrasing your question for better matches

## 🎯 Roadmap

- [ ] Multi-language support
- [ ] Document preview in UI
- [ ] Export Q&A history to PDF/Excel
- [ ] Advanced search filters (by date, document, confidence)
- [ ] Collaborative features (share Q&A with team)
- [ ] OpenAI embeddings integration
- [ ] Real-time WebSocket updates
- [ ] Mobile app (React Native)

## 🙏 Acknowledgments

- OpenAI for GPT-4o API
- Emergent AI for Universal Key integration
- Shadcn for beautiful UI components
- FastAPI team for excellent documentation
- Open source community

---

**Made with ❤️ by the Memotize Team**

⭐ If you find this project useful, please consider giving it a star!
