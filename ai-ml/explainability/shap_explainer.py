
# This is the new file that i have added here by replacing the SHAP with the feature importance

# shap_explainer.py

FEATURE_ORDER = [
    "face_count",
    "sensitive_documents",
    "ocr_sensitive_count",
    "gps_present",
    "exif_present",
    "external_links",
    "embedded_images",
]


def explain_risk(features: dict, risk_score_fn):
    """
    Lightweight, SHAP-free explanation for a rule-based risk score.

    Measures each feature's contribution by comparing:
      1. The original risk score.
      2. The risk score when that feature is set to zero.

    Positive impact means the feature increases risk.
    Negative impact means the feature decreases risk.

    Assumes risk_score_fn returns:
        {"score": numeric_value, ...}
    """

    # Normalize the input features to the expected feature order.
    clean_features = {
        feature: features.get(feature, 0)
        for feature in FEATURE_ORDER
    }

    # Calculate the original risk score.
    original_result = risk_score_fn(clean_features.copy())
    original_score = float(original_result["score"])

    explanations = []

    for feature in FEATURE_ORDER:
        # Create an independent copy for this comparison.
        modified_features = clean_features.copy()

        # Remove one feature's contribution.
        modified_features[feature] = 0

        modified_result = risk_score_fn(modified_features)
        modified_score = float(modified_result["score"])

        # Positive impact means removing the feature reduced risk.
        impact = original_score - modified_score

        explanations.append({
            "feature": feature,
            "value": clean_features[feature],
            "impact": round(impact, 2),
        })

    return {
        "base_value": round(original_score, 2),
        "explanations": explanations,
    }
