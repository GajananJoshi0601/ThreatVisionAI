import os
import json
import time
import logging
from pathlib import Path
from PIL import Image
from dotenv import load_dotenv

# Gemini imports retained for future use:
# from google import genai
# from google.genai import types

logger = logging.getLogger(__name__)

# ===================== ENV =====================
BASE_DIR = Path(__file__).resolve().parent
ENV_PATH = BASE_DIR / ".env"

load_dotenv(dotenv_path=ENV_PATH)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

# ===================== GEMINI TEMPORARILY DISABLED =====================
# Keep this section for future use.
#
# if not GEMINI_API_KEY:
#     raise RuntimeError(
#         "GEMINI_API_KEY not found. "
#         "Ensure .env exists in ai-ml directory."
#     )
#
# client = genai.Client(api_key=GEMINI_API_KEY)

# ===================== RATE LIMIT CONTROL =====================
LAST_GEMINI_CALL = 0
GEMINI_COOLDOWN = 45  # seconds


# ===================== MAIN =====================
def gemini_place_detection(image_path):
    """
    Gemini landmark detection is temporarily disabled.
    Returns None so the rest of the pipeline can continue.
    """

    # TEMPORARILY DISABLED:
    # The original Gemini request is preserved below for future use.
    #
    # global LAST_GEMINI_CALL
    #
    # if time.time() - LAST_GEMINI_CALL < GEMINI_COOLDOWN:
    #     logger.info("Gemini skipped (cooldown active)")
    #     return None
    #
    # try:
    #     LAST_GEMINI_CALL = time.time()
    #
    #     img = Image.open(image_path).convert("RGB")
    #
    #     prompt = """
    # You are a geographic landmark expert.
    #
    # Identify the real-world landmark ONLY if:
    # - The landmark is globally recognizable
    # - Confidence is above 90%
    # - The landmark cannot be confused with similar places
    #
    # Respond ONLY in JSON:
    # {
    #   "location": "<landmark, city, country>",
    #   "confidence": <float 0-1>
    # }
    #
    # If unsure or ambiguous:
    # { "location": null, "confidence": 0 }
    # """
    #
    #     response = client.models.generate_content(
    #         model="gemini-2.5-flash",
    #         contents=[prompt, img],
    #         config=types.GenerateContentConfig(
    #             response_mime_type="application/json"
    #         )
    #     )
    #
    #     if not response.text:
    #         return None
    #
    #     data = json.loads(response.text)
    #     location = data.get("location")
    #     confidence = float(data.get("confidence", 0))
    #
    #     if location and confidence >= 0.90:
    #         return {
    #             "location": location,
    #             "source": "gemini_vision",
    #             "confidence": round(confidence, 2),
    #             "status": "confirmed"
    #         }
    #
    # except Exception as e:
    #     logger.warning(f"Gemini place detection failed: {e}")

    logger.info("Gemini place detection is disabled.")
    return None