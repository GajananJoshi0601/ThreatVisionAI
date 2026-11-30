# risk_score_model.py

def compute_risk_score(features: dict):
    """
    Explainable risk scoring (0–100)
    Face impact intentionally kept LOW
    """

    WEIGHTS = {
        "face_count": 5,                 # ⬅️ REDUCED (was 15)
        "sensitive_documents": 30,       # HIGH impact
        "ocr_sensitive_count": 25,       # HIGH impact
        "gps_present": 25,               # VERY HIGH
        "exif_present": 10,
        "external_links": 10,
        "embedded_images": 5,
    }

    score = 0
    contributions = {}

    for feature, weight in WEIGHTS.items():
        value = features.get(feature, 0)

        if feature == "face_count":
            # 👇 Cap face contribution HARD
            contribution = min(value, 1) * weight

        elif feature in {"gps_present", "exif_present"}:
            contribution = weight if value else 0

        else:
            contribution = min(value * weight, weight)

        contributions[feature] = contribution
        score += contribution

    score = min(score, 100)

    if score >= 70:
        level = "HIGH"
    elif score >= 35:
        level = "MODERATE"
    else:
        level = "LOW"

    return {
        "score": score,
        "level": level,
        "contributions": contributions
    }
