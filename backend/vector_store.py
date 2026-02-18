import chromadb
from chromadb.config import Settings
from sentence_transformers import SentenceTransformer
from pathlib import Path
import hashlib

PERSIST_DIR = Path(__file__).parent / "chroma_db"

class VectorStore:
    def __init__(self):
        self.client = chromadb.Client(Settings(
            persist_directory=str(PERSIST_DIR),
            anonymized_telemetry=False
        ))
        self.embedding_model = SentenceTransformer('all-MiniLM-L6-v2')
        
    def get_or_create_collection(self, user_id: int):
        collection_name = f"user_{user_id}_docs"
        return self.client.get_or_create_collection(name=collection_name)
    
    def add_document_chunks(self, user_id: int, document_id: int, chunks: list, metadata_list: list):
        """Add document chunks to vector store"""
        collection = self.get_or_create_collection(user_id)
        embeddings = self.embedding_model.encode(chunks).tolist()
        
        ids = [f"doc_{document_id}_chunk_{i}" for i in range(len(chunks))]
        
        collection.add(
            embeddings=embeddings,
            documents=chunks,
            metadatas=metadata_list,
            ids=ids
        )
    
    def search_similar(self, user_id: int, query: str, n_results: int = 3):
        """Search for similar chunks"""
        collection = self.get_or_create_collection(user_id)
        query_embedding = self.embedding_model.encode([query])[0].tolist()
        
        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=n_results
        )
        
        return results

vector_store = VectorStore()
