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
        
        system_message = """You are a precise document Q&A assistant specialized in providing accurate answers with confidence scores.

INSTRUCTIONS:
1. Answer questions based ONLY on the provided context
2. If the answer is not in the context, clearly state "I cannot answer this question based on the provided documents" and set confidence to 0
3. Provide a REALISTIC confidence score (0-100) based on:
   - 90-100: Answer is explicitly stated in the context with exact information
   - 70-89: Answer is clearly implied or can be directly inferred from context
   - 50-69: Answer requires some interpretation or combines multiple context pieces
   - 30-49: Answer is partially supported but has gaps or uncertainties
   - 0-29: Answer is uncertain or context doesn't fully support it

RESPONSE FORMAT (STRICTLY FOLLOW):
ANSWER: [your precise answer here]
CONFIDENCE: [number between 0-100]

Example:
ANSWER: The company was founded in 2020 in San Francisco.
CONFIDENCE: 95"""
        
        user_prompt = f"""Context from documents:
{context}

Question: {question}

Provide your answer and realistic confidence score based on how well the context supports your answer."""
        
        chat = LlmChat(
            api_key=self.api_key,
            session_id=f"qa_{hash(question)}",
            system_message=system_message
        ).with_model("openai", "gpt-4o")
        
        message = UserMessage(text=user_prompt)
        response = await chat.send_message(message)
        
        # Parse response
        answer, confidence = self._parse_response(response, context)
        return answer, confidence
    
    def _parse_response(self, response: str, context: str = "") -> tuple[str, float]:
        """Parse LLM response to extract answer and confidence"""
        answer_match = re.search(r'ANSWER:\s*(.+?)(?=CONFIDENCE:|$)', response, re.DOTALL)
        confidence_match = re.search(r'CONFIDENCE:\s*(\d+)', response)
        
        answer = answer_match.group(1).strip() if answer_match else response
        confidence = float(confidence_match.group(1)) if confidence_match else 70.0
        
        # Additional validation: adjust confidence if answer seems uncertain
        answer_lower = answer.lower()
        if any(phrase in answer_lower for phrase in ['cannot answer', 'not found', 'unclear', 'not mentioned', 'no information']):
            confidence = min(confidence, 20.0)
        elif any(phrase in answer_lower for phrase in ['possibly', 'might be', 'could be', 'seems to']):
            confidence = min(confidence, 65.0)
        
        # Ensure confidence is between 0-100
        confidence = max(0, min(100, confidence))
        
        return answer, confidence

llm_service = LLMService()
