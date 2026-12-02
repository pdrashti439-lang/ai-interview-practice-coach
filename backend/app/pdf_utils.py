from pypdf import PdfReader
from io import BytesIO


def extract_text_from_pdf(pdf_bytes):
    try:
        pdf_file = BytesIO(pdf_bytes)
        reader = PdfReader(pdf_file)

        extracted_text = ""

        for page in reader.pages:
            text = page.extract_text()

            if text:
                extracted_text += text + "\n"

        return extracted_text.strip()

    except Exception as error:
        raise ValueError(f"Could not read PDF: {error}")