"""
PDF Processing Module for Pathwise AI
Extracts text from resume PDFs using PyMuPDF (fitz)
"""

import fitz  # PyMuPDF
from typing import Optional
import re


class PDFProcessor:
    """Handles PDF text extraction and preprocessing"""
    
    @staticmethod
    def extract_text_from_pdf(pdf_bytes: bytes) -> str:
        """
        Extract text from PDF bytes
        
        Args:
            pdf_bytes: Raw PDF file bytes
            
        Returns:
            Extracted and cleaned text from the PDF
            
        Raises:
            ValueError: If PDF is corrupted or cannot be processed
        """
        pdf_document = None
        try:
            # Open PDF from bytes
            pdf_document = fitz.open(stream=pdf_bytes, filetype="pdf")
            
            # Extract text from all pages
            text_content = []
            for page_num in range(pdf_document.page_count):
                page = pdf_document[page_num]
                text_content.append(page.get_text("text"))
            
            # Combine all pages
            full_text = "\n\n".join(text_content)
            
            # Clean and preprocess the text while preserving line structure
            cleaned_text = PDFProcessor._clean_text(full_text)
            
            if not cleaned_text.strip():
                raise ValueError("PDF appears to be empty or contains no extractable text")
            
            return cleaned_text
            
        except Exception as e:
            raise ValueError(f"Failed to process PDF: {str(e)}")
        finally:
            if pdf_document is not None:
                pdf_document.close()
    
    @staticmethod
    def _clean_text(text: str) -> str:
        """
        Clean and normalize extracted text while preserving line and section structure
        
        Args:
            text: Raw extracted text
            
        Returns:
            Cleaned text
        """
        # Normalize line endings
        text = text.replace("\r\n", "\n").replace("\r", "\n")

        # Remove special characters that might confuse the AI while keeping newlines and standard punctuation
        text = re.sub(r"[^\w\s\.\,\-\@\+\#\(\)\/\:\;\&\*\|]", "", text)

        # Collapse horizontal whitespace per line and strip leading/trailing spaces on each line
        lines = [re.sub(r"[ \t]+", " ", line).strip() for line in text.split("\n")]
        text = "\n".join(lines)

        # Collapse excessive blank lines
        text = re.sub(r"\n{3,}", "\n\n", text)

        return text.strip()
    
    @staticmethod
    def validate_pdf(pdf_bytes: bytes) -> bool:
        """
        Validate if the file is a proper PDF
        
        Args:
            pdf_bytes: Raw file bytes
            
        Returns:
            True if valid PDF, False otherwise
        """
        try:
            pdf_document = fitz.open(stream=pdf_bytes, filetype="pdf")
            is_valid = pdf_document.page_count > 0
            pdf_document.close()
            return is_valid
        except:
            return False
