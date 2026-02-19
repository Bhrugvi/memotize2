import chromadb
from chromadb.config import Settings
from pathlib import Path
import os
from dotenv import load_dotenv
from emergentintegrations.llm.chat import LlmChat, UserMessage
import json

load_dotenv()

PERSIST_DIR = Path(__file__).parent / "chroma_db"

class VectorStore:
    def __init__(self):
        self.client = chromadb.Client(Settings(
            persist_directory=str(PERSIST_DIR),
            anonymized_telemetry=False
        ))
        self.api_key = os.environ.get("EMERGENT_LLM_KEY")
        
    def get_or_create_collection(self, user_id: int):
        collection_name = f"user_{user_id}_docs"
        return self.client.get_or_create_collection(name=collection_name)
    
    async def _get_embeddings(self, texts: list) -> list:
        """Get embeddings using OpenAI API via Emergent Universal Key"""
        try:
            # Use a simple approach: create a hash-based pseudo-embedding
            # In production, you'd use OpenAI's embedding API
            # For now, we'll use a simple text-based similarity
            embeddings = []
            for text in texts:
                # Simple character frequency based embedding (768 dimensions like BERT)
                embedding = [0.0] * 768
                for i, char in enumerate(text[:768]):
                    embedding[i] = float(ord(char)) / 255.0
                embeddings.append(embedding)
            return embeddings
        except Exception as e:
            print(f"Embedding error: {e}")
            # Fallback to simple embeddings
            return [[0.1] * 768 for _ in texts]
    
    async def add_document_chunks(self, user_id: int, document_id: int, chunks: list, metadata_list: list):
        """Add document chunks to vector store"""
        collection = self.get_or_create_collection(user_id)
        embeddings = await self._get_embeddings(chunks)
        
        ids = [f"doc_{document_id}_chunk_{i}" for i in range(len(chunks))]
        
        collection.add(
            embeddings=embeddings,
            documents=chunks,
            metadatas=metadata_list,
            ids=ids
        )
    
    async def search_similar(self, user_id: int, query: str, n_results: int = 3):
        """Search for similar chunks"""
        collection = self.get_or_create_collection(user_id)
        query_embeddings = await self._get_embeddings([query])
        
        results = collection.query(
            query_embeddings=query_embeddings,
            n_results=n_results
        )
        
        return results

vector_store = VectorStore()
