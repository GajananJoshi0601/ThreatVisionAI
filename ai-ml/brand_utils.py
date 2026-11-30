# brand_utils.py

import os
import time
import logging
import cv2
import torch
import torch.nn.functional as F
from PIL import Image
from transformers import CLIPProcessor, CLIPModel
from ultralytics import YOLO

from ocr_utils import get_ocr_results, ocr_reader

logger = logging.getLogger(__name__)

DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

print(f"[BRAND] Device: {DEVICE}", flush=True)

BRANDS = [
    "Apple", "Google", "Microsoft", "Samsung",
    "Nike", "Adidas", "Puma",
    "Coca Cola", "Pepsi",
    "BMW", "Mercedes",
    "Louis Vuitton", "Gucci", "Prada",
    "Rolex",
]

CLIP_NAME = "openai/clip-vit-base-patch32"

clip_model = CLIPModel.from_pretrained(CLIP_NAME).to(DEVICE)
clip_model.eval()

clip_processor = CLIPProcessor.from_pretrained(CLIP_NAME)

yolo_model = YOLO("yolov8n.pt")
if DEVICE == "cuda":
    yolo_model.to("cuda")

_CLIP_TEXT_FEATURES = None


def _get_clip_text_features():
    """Calculate and cache projected CLIP text embeddings."""
    global _CLIP_TEXT_FEATURES

    if _CLIP_TEXT_FEATURES is None:
        text_inputs = clip_processor(
            text=BRANDS,
            padding=True,
            return_tensors="pt",
        )

        text_inputs = {
            key: value.to(DEVICE)
            for key, value in text_inputs.items()
        }

        with torch.inference_mode():
            text_output = clip_model.text_model(**text_inputs)

            # The text model returns a model-output object,
            # not necessarily a tensor directly.
            pooled = text_output.pooler_output
            features = clip_model.text_projection(pooled)

            _CLIP_TEXT_FEATURES = F.normalize(
                features.float(), p=2, dim=-1
            )

    return _CLIP_TEXT_FEATURES


def brand_inference(image_path):
    """
    Detect brands using CLIP similarity, OCR text and YOLO.

    Returns:
        detected_brands: [(brand, confidence, source), ...]
        brand_bboxes: [{"type": ..., "bbox": ..., "label": ...}]
    """
    total_start = time.perf_counter()

    try:
        image_path = os.path.abspath(os.path.normpath(image_path))

        if not os.path.isfile(image_path):
            logger.error("Image does not exist: %s", image_path)
            return [], []

        with Image.open(image_path) as source:
            image = source.convert("RGB")

        image_cv = cv2.imread(image_path)
        if image_cv is None:
            logger.error("Cannot read image: %s", image_path)
            return [], []

        detected_brands = []
        seen = set()
        brand_bboxes = []

        # ---------------- CLIP ----------------
        start = time.perf_counter()

        try:
            image_inputs = clip_processor(
                images=image,
                return_tensors="pt",
            )

            image_inputs = {
                key: value.to(DEVICE)
                for key, value in image_inputs.items()
            }

            text_features = _get_clip_text_features()

            with torch.inference_mode():
                vision_output = clip_model.vision_model(
                    **image_inputs
                )

                pooled_image = vision_output.pooler_output
                image_features = clip_model.visual_projection(
                    pooled_image
                )

                image_features = F.normalize(
                    image_features.float(), p=2, dim=-1
                )

                # CLIP similarity logits, using the model's
                # learned temperature.
                logits = (
                    clip_model.logit_scale.exp()
                    * image_features
                    @ text_features.T
                )

                probabilities = logits.softmax(dim=-1)[0].tolist()

            for brand, probability in zip(BRANDS, probabilities):
                if probability >= 0.70 and brand not in seen:
                    detected_brands.append(
                        (brand, round(float(probability), 3), "CLIP")
                    )
                    seen.add(brand)

        except Exception as exc:
            logger.warning("CLIP inference failed: %s", exc)

        print(
            f"[PERF] Brand CLIP: "
            f"{time.perf_counter() - start:.2f} seconds",
            flush=True,
        )

        # ---------------- OCR ----------------
        start = time.perf_counter()

        try:
            # Uses the OCR cache populated by ocr_utils.
            results = get_ocr_results(image_path)

            if ocr_reader:
                for item in results:
                    if len(item) < 3:
                        continue

                    bbox, detected_text, confidence = item

                    if confidence < 0.7:
                        continue

                    normalized_text = detected_text.casefold()

                    for brand in BRANDS:
                        if (
                            brand.casefold() in normalized_text
                            and brand not in seen
                        ):
                            detected_brands.append(
                                (
                                    brand,
                                    round(float(confidence), 3),
                                    "OCR",
                                )
                            )
                            seen.add(brand)

                            xs = [point[0] for point in bbox]
                            ys = [point[1] for point in bbox]
                            x, y = min(xs), min(ys)
                            width = max(xs) - x
                            height = max(ys) - y

                            brand_bboxes.append({
                                "type": "brand_text",
                                "bbox": [x, y, width, height],
                                "label": f"Brand: {brand}",
                            })

        except Exception as exc:
            logger.warning("OCR brand matching failed: %s", exc)

        print(
            f"[PERF] Brand OCR matching: "
            f"{time.perf_counter() - start:.2f} seconds",
            flush=True,
        )

        # ---------------- YOLO ----------------
        start = time.perf_counter()

        try:
            results = yolo_model(image_path, verbose=False)

            for result in results:
                for box in result.boxes:
                    class_id = int(box.cls.item())
                    label = result.names.get(class_id, "").casefold()
                    confidence = float(box.conf.item())

                    if confidence < 0.7:
                        continue

                    for brand in BRANDS:
                        if (
                            brand.casefold() in label
                            and brand not in seen
                        ):
                            detected_brands.append(
                                (
                                    brand,
                                    round(confidence, 3),
                                    "Logo",
                                )
                            )
                            seen.add(brand)

                            x, y, width, height = (
                                box.xywh.tolist()[0]
                            )

                            brand_bboxes.append({
                                "type": "brand_logo",
                                "bbox": [x, y, width, height],
                                "label": f"Brand Logo: {brand}",
                            })

        except Exception as exc:
            logger.warning("YOLO logo detection failed: %s", exc)

        print(
            f"[PERF] Brand YOLO: "
            f"{time.perf_counter() - start:.2f} seconds",
            flush=True,
        )

        print(
            f"[PERF] Brand total: "
            f"{time.perf_counter() - total_start:.2f} seconds",
            flush=True,
        )

        return detected_brands, brand_bboxes

    except Exception as exc:
        logger.error(
            "Brand inference failed for %s: %s",
            image_path,
            exc,
            exc_info=True,
        )
        return [], []
