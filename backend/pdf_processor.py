import PyPDF2
from pathlib import Path
import re

class PDFProcessor:
    def __init__(self):
        pass
    
    def extract_text_with_pages(self, pdf_path: str) -> dict:
        """Extract text from PDF with page information"""
        pages_text = {}
        
        with open(pdf_path, 'rb') as file:
            pdf_reader = PyPDF2.PdfReader(file)
            num_pages = len(pdf_reader.pages)
            
            for page_num in range(num_pages):
                page = pdf_reader.pages[page_num]
                text = page.extract_text()
                pages_text[page_num + 1] = text
        
        return pages_text, num_pages
    
    def create_chunks(self, pages_text: dict, chunk_size: int = 500) -> list:
        """Create text chunks from pages with metadata"""
        chunks = []
        
        for page_num, text in pages_text.items():
            # Clean text
            text = re.sub(r'\s+', ' ', text).strip()
            
            # Split into chunks
            words = text.split()
            for i in range(0, len(words), chunk_size):
                chunk_text = ' '.join(words[i:i + chunk_size])
                if chunk_text:
                    chunks.append({
                        'text': chunk_text,
                        'page': page_num
                    })
        
        return chunks

pdf_processor = PDFProcessor()
