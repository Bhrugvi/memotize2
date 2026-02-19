from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Query
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
from pathlib import Path
from pydantic import BaseModel, EmailStr
from typing import List, Optional
from datetime import datetime, timezone
import shutil

from database import init_db, get_db
from auth import get_password_hash, verify_password, create_access_token, get_current_user
from pdf_processor import pdf_processor
from excel_processor import excel_processor
from vector_store import vector_store
from llm_service import llm_service

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Create uploads directory
UPLOADS_DIR = ROOT_DIR / "uploads"
UPLOADS_DIR.mkdir(exist_ok=True)

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Pydantic models
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class QuestionRequest(BaseModel):
    question: str

class EditAnswerRequest(BaseModel):
    answer_text: str

class MarkCorrectRequest(BaseModel):
    is_correct: bool

# Auth routes
@api_router.post("/auth/register")
async def register(data: RegisterRequest):
    db = await get_db()
    try:
        # Check if user exists
        async with db.execute("SELECT id FROM users WHERE email = ?", (data.email,)) as cursor:
            existing_user = await cursor.fetchone()
            if existing_user:
                raise HTTPException(status_code=400, detail="Email already registered")
        
        # Create user
        password_hash = get_password_hash(data.password)
        created_at = datetime.now(timezone.utc).isoformat()
        
        async with db.execute(
            "INSERT INTO users (email, password_hash, created_at) VALUES (?, ?, ?)",
            (data.email, password_hash, created_at)
        ) as cursor:
            user_id = cursor.lastrowid
        
        await db.commit()
        
        # Generate token
        token = create_access_token({"sub": str(user_id)})
        
        return {"token": token, "user": {"id": user_id, "email": data.email}}
    finally:
        await db.close()

@api_router.post("/auth/login")
async def login(data: LoginRequest):
    db = await get_db()
    try:
        async with db.execute(
            "SELECT id, email, password_hash FROM users WHERE email = ?",
            (data.email,)
        ) as cursor:
            user = await cursor.fetchone()
        
        if not user or not verify_password(data.password, user['password_hash']):
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        token = create_access_token({"sub": str(user['id'])})
        
        return {"token": token, "user": {"id": user['id'], "email": user['email']}}
    finally:
        await db.close()

@api_router.get("/auth/me")
async def get_me(user_id: int = Depends(get_current_user)):
    db = await get_db()
    try:
        async with db.execute(
            "SELECT id, email, created_at FROM users WHERE id = ?",
            (user_id,)
        ) as cursor:
            user = await cursor.fetchone()
        
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        return {"id": user['id'], "email": user['email'], "created_at": user['created_at']}
    finally:
        await db.close()

# Document routes
@api_router.post("/documents/upload")
async def upload_document(file: UploadFile = File(...), user_id: int = Depends(get_current_user)):
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")
    
    # Save file
    file_path = UPLOADS_DIR / f"{user_id}_{datetime.now(timezone.utc).timestamp()}_{file.filename}"
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Process PDF
    pages_text, num_pages = pdf_processor.extract_text_with_pages(str(file_path))
    chunks = pdf_processor.create_chunks(pages_text)
    
    # Save to database
    db = await get_db()
    try:
        async with db.execute(
            """INSERT INTO documents (user_id, filename, file_type, file_path, upload_date, page_count) 
               VALUES (?, ?, ?, ?, ?, ?)""",
            (user_id, file.filename, 'pdf', str(file_path), datetime.now(timezone.utc).isoformat(), num_pages)
        ) as cursor:
            document_id = cursor.lastrowid
        
        await db.commit()
        
        # Add to vector store
        metadata_list = [
            {"document_id": document_id, "document_name": file.filename, "page": chunk['page']}
            for chunk in chunks
        ]
        await vector_store.add_document_chunks(
            user_id,
            document_id,
            [chunk['text'] for chunk in chunks],
            metadata_list
        )
        
        return {
            "id": document_id,
            "filename": file.filename,
            "page_count": num_pages,
            "upload_date": datetime.now(timezone.utc).isoformat()
        }
    finally:
        await db.close()

@api_router.get("/documents")
async def list_documents(user_id: int = Depends(get_current_user)):
    db = await get_db()
    try:
        async with db.execute(
            "SELECT id, filename, file_type, upload_date, page_count FROM documents WHERE user_id = ? ORDER BY upload_date DESC",
            (user_id,)
        ) as cursor:
            documents = await cursor.fetchall()
        
        return [{"id": doc['id'], "filename": doc['filename'], "file_type": doc['file_type'], 
                 "upload_date": doc['upload_date'], "page_count": doc['page_count']} 
                for doc in documents]
    finally:
        await db.close()

# Excel routes
@api_router.post("/excel/upload")
async def upload_excel(file: UploadFile = File(...), user_id: int = Depends(get_current_user)):
    if not file.filename.lower().endswith(('.xlsx', '.xls')):
        raise HTTPException(status_code=400, detail="Only Excel files are supported")
    
    # Save file temporarily
    file_path = UPLOADS_DIR / f"temp_{user_id}_{datetime.now(timezone.utc).timestamp()}_{file.filename}"
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Extract questions
    questions = excel_processor.extract_questions(str(file_path))
    
    # Clean up temp file
    file_path.unlink()
    
    return {"questions": questions, "count": len(questions)}

@api_router.post("/excel/process")
async def process_excel_questions(data: dict, user_id: int = Depends(get_current_user)):
    questions = data.get('questions', [])
    results = []
    
    for question_text in questions:
        # Check history first
        answer_data = await find_similar_answer(question_text, user_id)
        
        if not answer_data:
            # Generate new answer
            answer_data = await generate_new_answer(question_text, user_id)
        
        results.append(answer_data)
    
    return {"results": results}

# Question routes
@api_router.post("/questions/ask")
async def ask_question(data: QuestionRequest, user_id: int = Depends(get_current_user)):
    # Check history first
    answer_data = await find_similar_answer(data.question, user_id)
    
    if answer_data:
        return answer_data
    
    # Generate new answer
    answer_data = await generate_new_answer(data.question, user_id)
    return answer_data

# History routes
@api_router.get("/history")
async def get_history(search: Optional[str] = Query(None), user_id: int = Depends(get_current_user)):
    db = await get_db()
    try:
        if search:
            query = """
                SELECT q.id, q.question_text, q.source_type, q.created_at,
                       a.id as answer_id, a.answer_text, a.confidence_score, 
                       a.is_edited, a.page_numbers, a.created_at as answer_created_at,
                       d.filename as document_name
                FROM questions q
                LEFT JOIN answers a ON q.id = a.question_id
                LEFT JOIN documents d ON a.document_id = d.id
                WHERE q.user_id = ? AND q.question_text LIKE ?
                ORDER BY q.created_at DESC
            """
            async with db.execute(query, (user_id, f"%{search}%")) as cursor:
                history = await cursor.fetchall()
        else:
            query = """
                SELECT q.id, q.question_text, q.source_type, q.created_at,
                       a.id as answer_id, a.answer_text, a.confidence_score, 
                       a.is_edited, a.page_numbers, a.created_at as answer_created_at,
                       d.filename as document_name
                FROM questions q
                LEFT JOIN answers a ON q.id = a.question_id
                LEFT JOIN documents d ON a.document_id = d.id
                WHERE q.user_id = ?
                ORDER BY q.created_at DESC
                LIMIT 100
            """
            async with db.execute(query, (user_id,)) as cursor:
                history = await cursor.fetchall()
        
        return [{
            "question_id": item['id'],
            "question": item['question_text'],
            "source_type": item['source_type'],
            "created_at": item['created_at'],
            "answer_id": item['answer_id'],
            "answer": item['answer_text'],
            "confidence_score": item['confidence_score'],
            "is_edited": bool(item['is_edited']),
            "page_numbers": item['page_numbers'],
            "document_name": item['document_name'],
            "answer_created_at": item['answer_created_at']
        } for item in history]
    finally:
        await db.close()

# Answer routes
@api_router.put("/answers/{answer_id}/edit")
async def edit_answer(answer_id: int, data: EditAnswerRequest, user_id: int = Depends(get_current_user)):
    db = await get_db()
    try:
        # Update answer with 100% confidence
        await db.execute(
            "UPDATE answers SET answer_text = ?, confidence_score = 100, is_edited = 1 WHERE id = ?",
            (data.answer_text, answer_id)
        )
        await db.commit()
        
        return {"success": True, "message": "Answer updated"}
    finally:
        await db.close()

@api_router.put("/answers/{answer_id}/mark-correct")
async def mark_correct(answer_id: int, data: MarkCorrectRequest, user_id: int = Depends(get_current_user)):
    db = await get_db()
    try:
        # Just a marker endpoint - could be extended with a 'marked_correct' column
        return {"success": True, "message": "Answer marked as correct"}
    finally:
        await db.close()

# Helper functions
async def find_similar_answer(question: str, user_id: int) -> Optional[dict]:
    """Check if similar question exists in history"""
    db = await get_db()
    try:
        # Simple text similarity check
        query = """
            SELECT q.id, q.question_text, a.id as answer_id, a.answer_text, 
                   a.confidence_score, a.page_numbers, d.filename as document_name
            FROM questions q
            JOIN answers a ON q.id = a.question_id
            LEFT JOIN documents d ON a.document_id = d.id
            WHERE q.user_id = ? AND q.question_text LIKE ?
            LIMIT 1
        """
        async with db.execute(query, (user_id, f"%{question[:50]}%")) as cursor:
            result = await cursor.fetchone()
        
        if result:
            return {
                "question": question,
                "answer": result['answer_text'],
                "confidence_score": result['confidence_score'],
                "document_name": result['document_name'],
                "page_numbers": result['page_numbers'],
                "from_history": True
            }
        return None
    finally:
        await db.close()

async def generate_new_answer(question: str, user_id: int) -> dict:
    """Generate new answer using LLM"""
    # First check if user has any documents
    db = await get_db()
    try:
        async with db.execute(
            "SELECT COUNT(*) as count FROM documents WHERE user_id = ?",
            (user_id,)
        ) as cursor:
            result = await cursor.fetchone()
            doc_count = result['count'] if result else 0
        
        if doc_count == 0:
            raise HTTPException(status_code=404, detail="No documents found. Please upload PDF documents first.")
    finally:
        await db.close()
    
    # Search vector store
    try:
        search_results = await vector_store.search_similar(user_id, question, n_results=3)
        
        if not search_results or not search_results.get('documents') or not search_results['documents'][0]:
            raise HTTPException(status_code=404, detail="No relevant document content found. Please try uploading documents again.")
        
        # Prepare context
        context_chunks = []
        for i, doc in enumerate(search_results['documents'][0]):
            if doc and doc.strip():  # Only add non-empty documents
                metadata = search_results['metadatas'][0][i] if search_results.get('metadatas') else {}
                context_chunks.append({
                    'text': doc,
                    'document_name': metadata.get('document_name', 'Unknown'),
                    'page': metadata.get('page', 0)
                })
        
        if not context_chunks:
            raise HTTPException(status_code=404, detail="No relevant content found in documents. Please ensure your PDFs contain extractable text.")
    except HTTPException:
        raise
    except Exception as e:
        print(f"Vector search error: {str(e)}")
        raise HTTPException(status_code=500, detail="Error searching documents. Please try again.")
    
    # Generate answer
    answer_text, confidence = await llm_service.generate_answer(question, context_chunks)
    
    # Save to database
    db = await get_db()
    try:
        # Save question
        async with db.execute(
            "INSERT INTO questions (user_id, question_text, source_type, created_at) VALUES (?, ?, ?, ?)",
            (user_id, question, 'adhoc', datetime.now(timezone.utc).isoformat())
        ) as cursor:
            question_id = cursor.lastrowid
        
        # Save answer
        document_id = context_chunks[0].get('document_name') if context_chunks else None
        page_numbers = ','.join(str(chunk['page']) for chunk in context_chunks)
        
        async with db.execute(
            """INSERT INTO answers (question_id, answer_text, confidence_score, is_edited, page_numbers, created_at)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (question_id, answer_text, confidence, 0, page_numbers, datetime.now(timezone.utc).isoformat())
        ) as cursor:
            answer_id = cursor.lastrowid
        
        await db.commit()
        
        return {
            "question_id": question_id,
            "answer_id": answer_id,
            "question": question,
            "answer": answer_text,
            "confidence_score": confidence,
            "document_name": context_chunks[0]['document_name'] if context_chunks else None,
            "page_numbers": page_numbers,
            "from_history": False
        }
    finally:
        await db.close()

@api_router.get("/")
async def root():
    return {"message": "Memotize API"}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_event():
    await init_db()
    logger.info("Database initialized")
