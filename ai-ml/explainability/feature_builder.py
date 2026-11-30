# feature_builder.py

def build_features(ai_output: dict, input_type: str) -> dict:
    features = {
        # common
        "face_count": 0,
        "sensitive_documents": 0,
        "external_links": 0,
        "embedded_images": 0,
        "exif_present": 0,
        "gps_present": 0,
        "ocr_sensitive_count": 0,

        # url specific
        "url_redirects": 0,
        "url_malicious": 0,
        "url_suspicious": 0,
        "url_phishing": 0,
    }

    # =========================
    # URL FEATURES
    # =========================
    if input_type == "url":
        if ai_output.get("is_shortened"):
            features["url_redirects"] = 1

        vt_stats = ai_output.get("vt_stats", {})
        features["url_malicious"] = vt_stats.get("malicious", 0)
        features["url_suspicious"] = vt_stats.get("suspicious", 0)

        threats = ai_output.get("threats", [])
        if any("phishing" in t.lower() for t in threats):
            features["url_phishing"] = 1

        features["risk_score_raw"] = ai_output.get("risk_score", 0)

    # =========================
    # IMAGE FEATURES
    # =========================
    elif input_type == "image":
        features["face_count"] = ai_output.get("face_count", 0)
        exif = ai_output.get("exif", {})
        if exif.get("status") == "success":
            features["exif_present"] = 1
            meta = exif.get("data", {})
            if "google_maps_url" in meta:
                features["gps_present"] = 1
        features["ocr_sensitive_count"] = len(ai_output.get("ocr_sensitive_data", []))
        for doc in ai_output.get("documents", []):
            if doc.get("tier") == "HIGH":
                features["sensitive_documents"] += 1

    # =========================
    # DOCUMENT FEATURES
    # =========================
    elif input_type == "document":
        details = ai_output.get("details", {})
        features["external_links"] = len(details.get("links", []))
        features["embedded_images"] = details.get("embedded_images_count", 0)
        features["ocr_sensitive_count"] = len(details.get("sensitive_data", []))
        for img in details.get("image_analysis", []):
            for doc in img.get("documents", []):
                if doc.get("tier") == "HIGH":
                    features["sensitive_documents"] += 1
        for img in details.get("image_analysis", []):
            features["face_count"] += img.get("face_count", 0)

    return features
