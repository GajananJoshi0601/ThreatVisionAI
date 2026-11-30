
import logging
import time

from exif_utils import extract_exif_data
from face_utils import detect_faces
from scene_utils import scene_understanding
from geo_utils import geo_inference
from brand_utils import brand_inference
from document_utils import document_inference
from qr_utils import detect_qr_barcode
from ocr_utils import extract_ocr_text
from reverse_utils import reverse_image_search
from privacy_utils import privacy_zone_detection
from caption_utils import analyze_caption
from risk_utils import assess_risk

logger = logging.getLogger(__name__)


def _timed_step(name, function, *args):
    """Run one analysis step and print its elapsed time."""
    start = time.perf_counter()

    try:
        return function(*args)
    finally:
        elapsed = time.perf_counter() - start
        print(
            f"[PERF] {name}: {elapsed:.2f} seconds",
            flush=True
        )


def process_image(image_path, caption=""):
    total_start = time.perf_counter()

    exif_result = _timed_step(
        "EXIF extraction", extract_exif_data, image_path
    )

    (
        face_count,
        face_confidences,
        face_bboxes,
        demographics,
        face_roles,
    ) = _timed_step("Face analysis", detect_faces, image_path)

    (
        scene_description,
        scene_objects,
        object_bboxes,
    ) = _timed_step("Scene understanding", scene_understanding, image_path)

    geo_locations = _timed_step(
        "Geolocation", geo_inference, image_path
    )

    brands, brand_bboxes = _timed_step(
        "Brand detection", brand_inference, image_path
    )

    documents = _timed_step(
        "Document detection", document_inference, image_path
    )

    qr_bboxes, barcode_bboxes = _timed_step(
        "QR/barcode detection", detect_qr_barcode, image_path
    )

    (
        ocr_text,
        ocr_sensitive_data,
        ocr_document_signals,
    ) = _timed_step("OCR and sensitive text", extract_ocr_text, image_path)

    reverse_search = _timed_step(
        "Reverse image search", reverse_image_search, image_path
    )

    caption_tone, caption_intent, caption_risks = _timed_step(
        "Caption analysis", analyze_caption, caption
    )

    privacy_zones = _timed_step(
        "Privacy-zone detection",
        privacy_zone_detection,
        scene_objects,
        ocr_sensitive_data,
        image_path,
        qr_bboxes,
        barcode_bboxes,
        documents,
        brand_bboxes,
    )

    risk_assessment = _timed_step(
        "Risk assessment",
        assess_risk,
        exif_result,
        face_count,
        demographics,
        face_roles,
        scene_description,
        scene_objects,
        geo_locations,
        ocr_sensitive_data,
        ocr_document_signals,
        reverse_search,
        caption_risks,
        privacy_zones,
        brands,
        documents,
        qr_bboxes,
        barcode_bboxes,
    )

    result = {
        "exif": exif_result,
        "face_count": face_count,
        "face_confidences": face_confidences,
        "face_bboxes": face_bboxes,
        "demographics": demographics,
        "face_roles": face_roles,
        "scene_description": scene_description,
        "scene_objects": scene_objects,
        "object_bboxes": object_bboxes,
        "geo_locations": geo_locations,
        "brands": brands,
        "brand_bboxes": brand_bboxes,
        "documents": documents,
        "qr_bboxes": qr_bboxes,
        "barcode_bboxes": barcode_bboxes,
        "ocr_text": ocr_text,
        "ocr_sensitive_data": ocr_sensitive_data,
        "ocr_document_signals": ocr_document_signals,
        "reverse_search": reverse_search,
        "caption_tone": caption_tone,
        "caption_intent": caption_intent,
        "caption_risks": caption_risks,
        "privacy_zones": privacy_zones,
        "risk_assessment": risk_assessment,
    }

    print(
        f"[PERF] TOTAL image analysis: "
        f"{time.perf_counter() - total_start:.2f} seconds",
        flush=True,
    )

    return result
