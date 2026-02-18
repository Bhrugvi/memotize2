import openpyxl
from pathlib import Path

class ExcelProcessor:
    def __init__(self):
        pass
    
    def extract_questions(self, excel_path: str) -> list:
        """Extract questions from Excel file"""
        questions = []
        
        workbook = openpyxl.load_workbook(excel_path)
        sheet = workbook.active
        
        # Assume questions are in first column
        for row in sheet.iter_rows(min_row=1, values_only=True):
            if row[0] and isinstance(row[0], str) and row[0].strip():
                question = row[0].strip()
                if question and len(question) > 3:  # Basic validation
                    questions.append(question)
        
        return questions

excel_processor = ExcelProcessor()
