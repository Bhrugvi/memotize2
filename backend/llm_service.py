from emergentintegrations.llm.chat import LlmChat, UserMessage
import os
from dotenv import load_dotenv
import re

load_dotenv()

class LLMService:
    def __init__(self):
        self.api_key = os.environ.get("EMERGENT_LLM_KEY")
        
    async def generate_answer(self, question: str, context_chunks: list) -> tuple[str, float]:
        """Generate answer from context using LLM"""
        # Prepare context
        context = "\n\n".join([
            f"[Document: {chunk['document_name']}, Page: {chunk['page']}]\n{chunk['text']}"
            for chunk in context_chunks
        ])
        
        system_message = """You are a precise document Q&A assistant. 
        Answer questions based ONLY on the provided context. 
        If the answer is not in the context, say so clearly.
        After your answer, provide a confidence score from 0-100.
        Format your response as:
        ANSWER: [your answer]
        CONFIDENCE: [score]"""
        
        user_prompt = f"""Context:
{context}

Question: {question}

Provide your answer and confidence score."""
        
        chat = LlmChat(
            api_key=self.api_key,
            session_id=f"qa_{hash(question)}",
            system_message=system_message
        ).with_model("openai", "gpt-4o")
        
        message = UserMessage(text=user_prompt)
        response = await chat.send_message(message)
        
        # Parse response
        answer, confidence = self._parse_response(response)
        return answer, confidence
    
    def _parse_response(self, response: str) -> tuple[str, float]:
        """Parse LLM response to extract answer and confidence"""
        answer_match = re.search(r'ANSWER:\s*(.+?)(?=CONFIDENCE:|$)', response, re.DOTALL)
        confidence_match = re.search(r'CONFIDENCE:\s*(\d+)', response)
        
        answer = answer_match.group(1).strip() if answer_match else response
        confidence = float(confidence_match.group(1)) if confidence_match else 75.0
        
        # Ensure confidence is between 0-100
        confidence = max(0, min(100, confidence))
        
        return answer, confidence

llm_service = LLMService()
