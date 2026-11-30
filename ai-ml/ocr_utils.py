
# ocr_utils.py

import os
import logging
import cv2
import re
import spacy
import easyocr

logger = logging.getLogger(__name__)

# ===================== INITIALIZATION =====================

try:
    ocr_reader = easyocr.Reader(["en"], gpu=False)
    logger.info("EasyOCR initialized successfully")
except Exception as e:
    logger.error("EasyOCR initialization failed: %s", e)
    ocr_reader = None

nlp = spacy.load("en_core_web_sm")

# Cache raw OCR detections so brand detection and text analysis
# can reuse the same results for the same unchanged image.
_OCR_CACHE = {}
_MAX_CACHE_ENTRIES = 64


def get_ocr_results(image_path):
    """
    Return EasyOCR detections in detail=1 format:
    [(bbox, text, confidence), ...]

    Results are reused while the file remains unchanged.
    """
    if not ocr_reader:
        return []

    try:
        image_path = os.path.abspath(os.path.normpath(image_path))

        if not os.path.isfile(image_path):
            return []

        stat = os.stat(image_path)
        cache_key = (
            image_path,
            stat.st_mtime_ns,
            stat.st_size,
        )

        if cache_key in _OCR_CACHE:
            return _OCR_CACHE[cache_key]

        img = cv2.imread(image_path)
        if img is None:
            return []

        results = ocr_reader.readtext(
    img,
    detail=1,
    paragraph=False,
    canvas_size=1280,
    mag_ratio=1.0,
    batch_size=1,
    workers=0,
)

        # Prevent unbounded cache growth.
        if len(_OCR_CACHE) >= _MAX_CACHE_ENTRIES:
            _OCR_CACHE.clear()

        _OCR_CACHE[cache_key] = results
        return results

    except Exception as e:
        logger.error("OCR detection failed: %s", e, exc_info=True)
        return []


# ===================== OCR NOISE FILTER =====================

STOCK_WATERMARKS = {
    "alamy", "istock", "shutterstock", "getty",
    "depositphotos", "dreamstime", "123rf"
}

GENERIC_WORDS = {
    "www", "http", "https", "image", "photo",
    "stock", "com", "id", "img"
}

MIN_TEXT_LENGTH = 4


def is_ocr_noise(text: str) -> bool:
    if not text:
        return True

    t = text.strip().lower()

    if len(t) < MIN_TEXT_LENGTH:
        return True

    if not any(c.isalpha() for c in t):
        return True

    if any(w in t for w in STOCK_WATERMARKS):
        return True

    if t in GENERIC_WORDS:
        return True

    letters = [c for c in t if c.isalpha()]
    if letters:
        vowel_ratio = sum(
            c in "aeiou" for c in letters
        ) / len(letters)

        if vowel_ratio < 0.25:
            return True

    return False


# ===================== DOCUMENT KEYWORDS =====================

DOCUMENT_KEYWORDS = {
    "AADHAAR": [
        "aadhaar", "uidai", "unique identification",
        "government of india"
    ],
    "PAN": [
        "pan", "permanent account number",
        "income tax department", "epan"
    ],
    "PASSPORT": [
        "passport", "republic of india",
        "place of issue", "nationality"
    ],
    "BANK_CARD": [
        "credit card", "debit card", "valid thru",
        "expiry", "cvv"
    ],
    "BANK_ACCOUNT": [
        "account number", "ifsc", "bank",
        "branch", "statement"
    ],
    "TICKET": [
        "ticket", "boarding pass", "pnr",
        "flight", "train"
    ]
}


# ===================== REGEX PATTERNS =====================

PATTERNS = {
    "AADHAAR": r"\b\d{4}\s?\d{4}\s?\d{4}\b",
    "PAN": r"\b[A-Z]{5}\d{4}[A-Z]\b",
    "PHONE": r"(\+91|0)?[ -]?\d{10}",
    "PINCODE": r"\b\d{6}\b",
    "CARD_NUMBER": r"\b\d{4}[\s\-]?\d{4}[\s\-]?\d{4}[\s\-]?\d{4}\b",
    "LICENSE_PLATE": r"\b[A-Z]{2}\d{2}[A-Z]{2}\d{4}\b"
}


# ===================== MAIN FUNCTION =====================

def extract_ocr_text(image_path):
    """
    Return:
        text, sensitive_data, document_signals

    Existing return format is preserved.
    """
    if not ocr_reader:
        return "", [], []

    try:
        raw_results = get_ocr_results(image_path)

        clean_texts = []

        for item in raw_results:
            if len(item) < 2:
                continue

            detected_text = item[1]

            if not is_ocr_noise(detected_text):
                clean_texts.append(detected_text)

        text = " ".join(clean_texts)
        text_lower = text.lower()

        sensitive_data = []
        document_signals = []

        # NLP entities
        if text.strip():
            doc = nlp(text)

            for ent in doc.ents:
                if (
                    ent.label_ in ["PERSON", "GPE"]
                    and not is_ocr_noise(ent.text)
                ):
                    sensitive_data.append(
                        (ent.text, ent.label_)
                    )

                elif (
                    ent.label_ == "ORG"
                    and len(ent.text) >= 8
                    and not is_ocr_noise(ent.text)
                    and len(ent.text.split()) >= 2
                ):
                    sensitive_data.append(
                        (ent.text, ent.label_)
                    )

        # Regex-based sensitive information detection
        for label, pattern in PATTERNS.items():
            for match in re.findall(pattern, text):
                sensitive_data.append((match, label))

        # Document keyword detection
        for doc_type, keywords in DOCUMENT_KEYWORDS.items():
            for keyword in keywords:
                if keyword in text_lower:
                    document_signals.append({
                        "document_type": doc_type,
                        "evidence": keyword,
                        "source": "ocr_text"
                    })
                    break

        logger.debug("OCR text: %s", text)
        logger.debug("OCR sensitive data: %s", sensitive_data)
        logger.debug(
            "OCR document signals: %s", document_signals
        )

        return text, sensitive_data, document_signals

    except Exception as e:
        logger.error("OCR processing failed: %s", e, exc_info=True)
        return "", [], []
