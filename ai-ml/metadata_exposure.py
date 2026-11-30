# metadata_exposure.py
# --------------------------------------------
# Computes metadata exposure score for images
# and documents in an explainable way.
# --------------------------------------------

def _level_from_score(score: int) -> str:
    if score <= 20:
        return "LOW"
    elif score <= 50:
        return "MODERATE"
    elif score <= 75:
        return "HIGH"
    return "CRITICAL"


def calculate_metadata_exposure(ai_output: dict, input_type: str):
    """
    Calculate metadata exposure score (0–100)
    for image or document analysis output.
    """

    score = 0
    signals = []

    # ==================================================
    # IMAGE METADATA EXPOSURE
    # ==================================================
    if input_type == "image":

        # ---------- EXIF ----------
        exif = ai_output.get("exif", {})
        if exif and exif.get("status") != "no_exif":
            score += 20
            signals.append("Camera metadata (EXIF) present")

            exif_data = exif.get("data", {}).get("exif", {})
            if exif_data.get("Make") or exif_data.get("Model"):
                score += 10
                signals.append("Device make/model exposed")

            if exif_data.get("DateTimeOriginal") or exif_data.get("DateTime"):
                score += 10
                signals.append("Image timestamp detected")

            if any(k.lower().startswith("gps") for k in exif_data.keys()):
                score += 30
                signals.append("GPS location embedded in metadata")

        # ---------- GEO INFERENCE ----------
        if ai_output.get("geo_locations"):
            score += 20
            signals.append("Location inferred from image content")

        # ---------- REVERSE SEARCH ----------
        reverse_search = ai_output.get("reverse_search", {})
        if reverse_search.get("found"):
            score += 10
            signals.append("Image reuse detected (reverse search)")

        # ---------- BRAND PROFILING ----------
        if ai_output.get("brands"):
            score += 5
            signals.append("Brand logos detected (profiling risk)")

        # ---------- CAPTION CONTEXT ----------
        if ai_output.get("caption_risks"):
            score += 5
            signals.append("Caption context may enable social engineering")

    # ==================================================
    # DOCUMENT METADATA EXPOSURE
    # ==================================================
    elif input_type == "document":
        details = ai_output.get("details", {})

        # ---------- EXTERNAL LINKS ----------
        if details.get("links"):
            score += 25
            signals.append("External links found in document")

        # ---------- EMBEDDED IMAGES ----------
        embedded_count = details.get("embedded_images_count", 0)
        if embedded_count > 0:
            score += 15
            signals.append("Embedded images may contain hidden metadata")

        # ---------- IMAGE METADATA INSIDE DOCUMENT ----------
        for img in details.get("image_analysis", []):
            img_risk = img.get("risk", {})
            if "metadata" in str(img_risk).lower():
                score += 20
                signals.append("Metadata detected inside embedded images")
                break

        # ---------- GEO IN EMBEDDED IMAGES ----------
        for img in details.get("image_analysis", []):
            if img.get("risk", {}).get("risk_level") in ("HIGH", "CRITICAL"):
                score += 10
                signals.append("High-risk embedded image metadata")
                break

    # ==================================================
    # FINAL NORMALIZATION
    # ==================================================
    score = min(score, 100)

    return {
        "score": score,
        "level": _level_from_score(score),
        "signals": signals
    }
