
import logging
import os
import time

from document_loader import detect_document_type
from document_text_extractor import extract_document_text
from document_image_extractor import (
    extract_images_from_pdf,
    extract_images_from_docx,
    extract_images_from_pptx,
)
from document_link_extractor import extract_links
from risk_engine import assess_document_risk, detect_sensitive_text
from image_pipeline import process_image

logger = logging.getLogger(__name__)


def process_document(file_path):
    """
    Process a document and analyze its embedded images.

    Preserves the existing response structure and records
    timing information for the major processing stages.
    """
    total_start = time.perf_counter()
    logger.info("[PERF] Document analysis started")

    try:
        # 1. Detect document type
        stage_start = time.perf_counter()
        doc_info = detect_document_type(file_path)

        logger.info(
            f"[PERF] Document type detection: "
            f"{time.perf_counter() - stage_start:.2f}s"
        )

        if not doc_info["valid"]:
            logger.warning(f"Document rejected: {doc_info['reason']}")
            return {
                "type": "document",
                "risk": {
                    "level": "UNKNOWN",
                    "score": 0,
                    "reasons": [doc_info["reason"]],
                },
                "details": {
                    "error": doc_info["reason"],
                },
            }

        doc_type = doc_info["doc_type"]

        # 2. Extract document text
        stage_start = time.perf_counter()

        try:
            text_blocks = extract_document_text(file_path, doc_type)
        except Exception as e:
            logger.error(f"Text extraction failed: {e}", exc_info=True)
            text_blocks = []

        logger.info(
            f"[PERF] Text extraction: "
            f"{time.perf_counter() - stage_start:.2f}s"
        )

        # 3. Detect sensitive information in extracted text
        stage_start = time.perf_counter()

        try:
            sensitive_data = detect_sensitive_text(text_blocks)
        except Exception as e:
            logger.error(
                f"Sensitive text detection failed: {e}",
                exc_info=True,
            )
            sensitive_data = []

        logger.info(
            f"[PERF] Sensitive text detection: "
            f"{time.perf_counter() - stage_start:.2f}s"
        )

        # 4. Extract embedded images
        stage_start = time.perf_counter()

        try:
            if doc_type == "pdf":
                embedded_images = extract_images_from_pdf(file_path)
            elif doc_type == "docx":
                embedded_images = extract_images_from_docx(file_path)
            elif doc_type == "pptx":
                embedded_images = extract_images_from_pptx(file_path)
            else:
                embedded_images = []
        except Exception as e:
            logger.error(
                f"Embedded image extraction failed: {e}",
                exc_info=True,
            )
            embedded_images = []

        logger.info(
            f"[PERF] Embedded-image extraction: "
            f"{time.perf_counter() - stage_start:.2f}s | "
            f"Images found: {len(embedded_images)}"
        )

        # 5. Analyze each embedded image
        image_analysis = []
        image_total_start = time.perf_counter()

        for img in embedded_images:
            img_path = img.get("path") or img.get("image_path")

            if not img_path or not os.path.exists(img_path):
                image_analysis.append({
                    "image_path": img_path,
                    "analysis_status": "missing",
                    "face_count": 0,
                    "qr_detected": False,
                    "ocr_sensitive": [],
                })
                continue

            image_start = time.perf_counter()

            try:
                logger.info(
                    f"[PERF] Starting embedded-image analysis: "
                    f"{os.path.basename(img_path)}"
                )

                img_result = process_image(img_path, caption="")

                image_analysis.append({
                    "image_path": img_path,
                    "analysis_status": "success",
                    "risk": img_result.get("risk_assessment", {}),
                    "documents": img_result.get("documents", []),
                    "ocr_sensitive": img_result.get(
                        "ocr_sensitive_data", []
                    ),
                    "face_count": img_result.get("face_count", 0),
                    "qr_detected": bool(img_result.get("qr_bboxes")),
                })

            except Exception as e:
                logger.error(
                    f"Embedded image analysis failed for {img_path}: {e}",
                    exc_info=True,
                )

                image_analysis.append({
                    "image_path": img_path,
                    "analysis_status": "failed",
                    "error": str(e),
                    "face_count": 0,
                    "qr_detected": False,
                    "ocr_sensitive": [],
                })

            finally:
                logger.info(
                    f"[PERF] Embedded-image analysis time: "
                    f"{time.perf_counter() - image_start:.2f}s | "
                    f"{os.path.basename(img_path)}"
                )

        logger.info(
            f"[PERF] All embedded-image analyses: "
            f"{time.perf_counter() - image_total_start:.2f}s"
        )

        # 6. Extract links
        stage_start = time.perf_counter()

        try:
            links = extract_links(file_path)
        except Exception as e:
            logger.error(f"Link extraction failed: {e}", exc_info=True)
            links = []

        logger.info(
            f"[PERF] Link extraction: "
            f"{time.perf_counter() - stage_start:.2f}s"
        )

        # 7. Assemble result using the existing field names
        result = {
            "document_type": doc_type.upper(),
            "pages": len(text_blocks),
            "text_blocks": text_blocks,
            "sensitive_data": sensitive_data,
            "links": links,
            "embedded_images_count": len(embedded_images),
            "embedded_image_objects": embedded_images,
            "image_analysis": image_analysis,
        }

        # 8. Assess document risk
        stage_start = time.perf_counter()

        risk = assess_document_risk(result)

        logger.info(
            f"[PERF] Risk assessment: "
            f"{time.perf_counter() - stage_start:.2f}s"
        )

        logger.info(
            f"[PERF] TOTAL document processing: "
            f"{time.perf_counter() - total_start:.2f}s"
        )

        return {
            "type": "document",
            "risk": risk,
            "details": result,
        }

    except Exception:
        logger.exception("Unexpected document processing failure")
        logger.info(
            f"[PERF] Document processing failed after: "
            f"{time.perf_counter() - total_start:.2f}s"
        )
        raise
