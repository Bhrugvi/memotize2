import chromadb
from chromadb.config import Settings
from pathlib import Path
import os
from dotenv import load_dotenv

load_dotenv()

PERSIST_DIR = Path(__file__).parent / "chroma_db"

# Ensure directory exists
PERSIST_DIR.mkdir(exist_ok=True)

class VectorStore:
    def __init__(self):
        # Use PersistentClient for proper persistence
        self.client = chromadb.PersistentClient(path=str(PERSIST_DIR))
        self.api_key = os.environ.get("EMERGENT_LLM_KEY")
        print(f"ChromaDB initialized at: {PERSIST_DIR}")
        
    def get_or_create_collection(self, user_id: int):
        collection_name = f"user_{user_id}_docs"
        collection = self.client.get_or_create_collection(name=collection_name)
        print(f"Using collection: {collection_name}, count: {collection.count()}")
        return collection
    
    async def _get_embeddings(self, texts: list) -> list:
        """Get embeddings using simple character-based approach"""
        try:
            embeddings = []
            for text in texts:
                # Simple character frequency based embedding (768 dimensions)
                embedding = [0.0] * 768
                text_lower = text.lower()[:768]
                for i, char in enumerate(text_lower):
                    embedding[i] = float(ord(char)) / 255.0
                # Add some variation based on text length and content
                text_len_factor = min(len(text) / 1000.0, 1.0)
                for i in range(min(len(text_lower), 768)):
                    embedding[i] += text_len_factor * 0.1
                embeddings.append(embedding)
            return embeddings
        except Exception as e:
            print(f"Embedding error: {e}")
            return [[0.1] * 768 for _ in texts]
    
    async def add_document_chunks(self, user_id: int, document_id: int, chunks: list, metadata_list: list):
        """Add document chunks to vector store"""
        try:
            collection = self.get_or_create_collection(user_id)
            embeddings = await self._get_embeddings(chunks)
            
            ids = [f"doc_{document_id}_chunk_{i}\" for i in range(len(chunks))]
            
            collection.add(
                embeddings=embeddings,
                documents=chunks,
                metadatas=metadata_list,
                ids=ids
            )
            print(f"Added {len(chunks)} chunks for document {document_id}. Total in collection: {collection.count()}")
        except Exception as e:
            print(f"Error adding to vector store: {e}")
            raise
    
    async def search_similar(self, user_id: int, query: str, n_results: int = 3):
        """Search for similar chunks"""
        try:
            collection = self.get_or_create_collection(user_id)
            count = collection.count()
            print(f"Searching in collection with {count} documents")
            
            if count == 0:
                return {'documents': [[]], 'metadatas': [[]], 'distances': [[]]}
            
            query_embeddings = await self._get_embeddings([query])
            
            results = collection.query(
                query_embeddings=query_embeddings,
                n_results=min(n_results, count)
            )
            
            print(f"Search returned {len(results.get('documents', [[]])[0])} results")
            return results
        except Exception as e:
            print(f"Error searching vector store: {e}")
            return {'documents': [[]], 'metadatas': [[]], 'distances': [[]]}

vector_store = VectorStore()
