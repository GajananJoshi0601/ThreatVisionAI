# consequence_graph.py

import uuid


def _id(name):
    return name.lower().replace(" ", "_").replace("/", "_")


def build_consequence_graph(ai_output, input_type="file"):
    """
    Builds a dynamic consequence graph from AI output.
    Enforces strict deduplication of signal nodes.
    """

    nodes = []
    edges = []

    # ---------------- ROOT ----------------
    root_label = "Uploaded Image / Document"
    if input_type == "url":
        root_label = "Analyzed Digital Link"

    root_id = "root_node"
    nodes.append({
        "id": root_id,
        "label": root_label,
        "type": "root",
        "level": 0
    })

    # Track created signals to avoid duplicates
    signal_nodes = {}

    def add_node(parent_id, key, label, node_type, level, evidence=None):
        if key in signal_nodes:
            return signal_nodes[key]

        node_id = f"{_id(label)}_{str(uuid.uuid4())[:6]}"
        node_data = {
            "id": node_id,
            "label": label,
            "type": node_type,
            "level": level
        }
        
        # Add evidence if provided
        if evidence:
            node_data["evidence"] = evidence
        
        nodes.append(node_data)

        edges.append({
            "from": parent_id,
            "to": node_id
        })

        signal_nodes[key] = node_id
        return node_id

    # =====================================================
    # LEVEL 1 — SIGNALS
    # =====================================================

    # ---------------- URL RULES ----------------
    if input_type == "url":
        if ai_output.get("is_shortened"):
            add_node(root_id, "redirect", "Deceptive Redirect Found", "signal", 1)

        vt_stats = ai_output.get("vt_stats")
        if vt_stats and vt_stats.get("malicious", 0) > 0:
            add_node(root_id, "malware", "Known Malicious Domain", "signal", 1)

        threats = ai_output.get("threats", [])
        if any("phishing" in t.lower() for t in threats):
            add_node(root_id, "phishing_signal", "Phishing Indicators Detected", "signal", 1)

    # ---------------- IMAGE RULES ----------------
    if input_type == "image":

        # Sensitive documents in image
        for doc in ai_output.get("documents", []):
            if doc.get("tier") == "HIGH":
                evidence = {
                    "type": "visual_classification",
                    "classifier": "CLIP",
                    "confidence": doc.get("confidence", 0),
                    "raw_label": doc.get("raw_label", ""),
                    "risk_reason": doc.get("risk_reason", ""),
                    "source": "image_visual"
                }
                add_node(
                    root_id,
                    f"doc_{doc['document']}",
                    f"{doc['document']} Detected",
                    "signal",
                    1,
                    evidence=evidence
                )

        # OCR sensitive text
        ocr_sensitive_data = ai_output.get("ocr_sensitive_data", [])
        if ocr_sensitive_data:
            evidence = {
                "type": "ocr_extraction",
                "detected_items": ocr_sensitive_data,
                "count": len(ocr_sensitive_data),
                "source": "image_ocr",
                "raw_text": ai_output.get("ocr_text", "")
            }
            add_node(
                root_id,
                "ocr",
                "Sensitive Text Detected",
                "signal",
                1,
                evidence=evidence
            )

        # Face
        if ai_output.get("face_count", 0) > 0:
            add_node(
                root_id,
                "face",
                "Human Face Detected",
                "signal",
                1
            )

        # Geo-location (from EXIF or inference)
        if ai_output.get("geo_locations"):
            add_node(
                root_id,
                "metadata_location",
                "Location Metadata Found",
                "signal",
                1
            )

        # ---------------- METADATA SIGNALS ----------------
        exif = ai_output.get("exif", {})
        exif_data = exif.get("data", {}) if isinstance(exif, dict) else {}

        if exif and exif.get("status") != "no_exif":

            # Camera make / model
            if exif_data.get("exif"):
                add_node(
                    root_id,
                    "metadata_camera",
                    "Camera Information Found",
                    "signal",
                    1
                )

            # Timestamp
            if exif_data.get("exif", {}).get("DateTime"):
                add_node(
                    root_id,
                    "metadata_time",
                    "Capture Time Metadata Found",
                    "signal",
                    1
                )

    # ---------------- DOCUMENT RULES ----------------
    if input_type == "document":
        details = ai_output.get("details", {})

        # Sensitive structured data
        for item in details.get("sensitive_data", []):
            dtype = item.get("type")
            value = item.get("value", "")
            if dtype:
                evidence = {
                    "type": "regex_pattern",
                    "pattern": dtype,
                    "matched_value": value,
                    "source": "document_text"
                }
                add_node(
                    root_id,
                    f"sensitive_{dtype}",
                    f"{dtype} Detected",
                    "signal",
                    1,
                    evidence=evidence
                )

        # External links
        if details.get("links"):
            add_node(
                root_id,
                "links",
                "External Links Found",
                "signal",
                1
            )

        # Embedded images
        if details.get("embedded_images_count", 0) > 0:
            add_node(
                root_id,
                "embedded_images",
                "Embedded Images Found",
                "signal",
                1
            )

        # Face inside document images
        for img_idx, img in enumerate(details.get("image_analysis", [])):
            if img.get("face_count", 0) > 0:
                evidence = {
                    "type": "face_detection",
                    "face_count": img.get("face_count", 0),
                    "source": f"embedded_image_{img_idx}",
                    "embedded_image_index": img_idx
                }
                add_node(
                    root_id,
                    "face",
                    "Human Face Detected (Document Image)",
                    "signal",
                    1,
                    evidence=evidence
                )
                break

        # Sensitive documents inside images
        for img_idx, img in enumerate(details.get("image_analysis", [])):
            for doc_idx, doc in enumerate(img.get("documents", [])):
                if doc.get("tier") == "HIGH":
                    evidence = {
                        "type": "visual_classification",
                        "classifier": "CLIP",
                        "confidence": doc.get("confidence", 0),
                        "raw_label": doc.get("raw_label", ""),
                        "risk_reason": doc.get("risk_reason", ""),
                        "source": f"embedded_image_{img_idx}_doc_{doc_idx}",
                        "embedded_image_index": img_idx
                    }
                    add_node(
                        root_id,
                        f"doc_{doc['document']}",
                        f"{doc['document']} Detected",
                        "signal",
                        1,
                        evidence=evidence
                    )

    # =====================================================
    # LEVEL 2 — RISKS
    # =====================================================
    risk_nodes = {}

    def add_risk(parent_key, risk_key, label):
        if parent_key in signal_nodes and risk_key not in risk_nodes:
            node_id = f"{_id(label)}_{str(uuid.uuid4())[:6]}"
            nodes.append({
                "id": node_id,
                "label": label,
                "type": "risk",
                "level": 2
            })
            edges.append({
                "from": signal_nodes[parent_key],
                "to": node_id
            })
            risk_nodes[risk_key] = node_id

    # Phishing / Malware Risks
    if "redirect" in signal_nodes:
        add_risk("redirect", "obscuration", "Identity / URL Obscuration")
    if "malware" in signal_nodes:
        add_risk("malware", "system_compromise", "Endpoint / System Compromise")
    if "phishing_signal" in signal_nodes:
        add_risk("phishing_signal", "credential_theft_risk", "Credential Theft Vulnerability")

    # Dynamic risk mapping for all sensitive signals
    sensitive_types = [
        "EMAIL", "PHONE", "AADHAAR", "PAN", "CREDIT_CARD", "DEBIT_CARD"
    ]

    # Dynamically add document risks for all detected document types
    for k in signal_nodes:
        if k.startswith("doc_"):
            doc_label = k[4:]  # Remove 'doc_' prefix
            add_risk(k, f"identity_{doc_label.lower()}", f"Identity / Financial Exposure ({doc_label.title()})")

    # Add sensitive data risks for all detected sensitive types
    for stype in sensitive_types:
        s_key = f"sensitive_{stype}"
        if s_key in signal_nodes:
            add_risk(s_key, f"data_leak_{stype.lower()}", f"Sensitive {stype.title()} Leakage Risk")

    # Privacy
    if "face" in signal_nodes:
        add_risk("face", "privacy", "Personal Privacy Violation")

    # Phishing
    if "links" in signal_nodes:
        add_risk("links", "phishing", "Phishing or Malicious Redirect")

    # Metadata risks
    if "metadata_camera" in signal_nodes:
        add_risk("metadata_camera", "fingerprinting", "Device / Profile Fingerprinting")

    if "metadata_location" in signal_nodes:
        add_risk("metadata_location", "location_tracking", "Location Tracking Risk")

    if "metadata_time" in signal_nodes:
        add_risk("metadata_time", "profiling", "Behavioral Profiling Risk")

    # =====================================================
    # LEVEL 3 — CONSEQUENCES
    # =====================================================
    def add_consequence(parent_id, label):
        node_id = f"{_id(label)}_{str(uuid.uuid4())[:6]}"
        nodes.append({
            "id": node_id,
            "label": label,
            "type": "consequence",
            "level": 3
        })
        edges.append({
            "from": parent_id,
            "to": node_id
        })

    # Consequences for URL threats
    if "obscuration" in risk_nodes:
        add_consequence(risk_nodes["obscuration"], "Phishing Victimization")
    if "system_compromise" in risk_nodes:
        add_consequence(risk_nodes["system_compromise"], "Ransomware / Data Theft")
    if "credential_theft_risk" in risk_nodes:
        add_consequence(risk_nodes["credential_theft_risk"], "Financial Loss")

    # Consequences for each identity risk
    for k in risk_nodes:
        if k.startswith("identity_"):
            add_consequence(risk_nodes[k], "Identity Theft")
            add_consequence(risk_nodes[k], "Financial Fraud")

    # Consequences for each sensitive data leak
    for stype in sensitive_types:
        r_key = f"data_leak_{stype.lower()}"
        if r_key in risk_nodes:
            add_consequence(risk_nodes[r_key], "Account Compromise")
            add_consequence(risk_nodes[r_key], f"{stype.title()} Misuse")

    if "privacy" in risk_nodes:
        add_consequence(risk_nodes["privacy"], "Reputation Damage")

    if "fingerprinting" in risk_nodes:
        add_consequence(risk_nodes["fingerprinting"], "Cross-Platform Tracking")

    if "location_tracking" in risk_nodes:
        add_consequence(risk_nodes["location_tracking"], "Targeted Surveillance")
        add_consequence(risk_nodes["location_tracking"], "Stalking Risk")

    if "profiling" in risk_nodes:
        add_consequence(risk_nodes["profiling"], "Pattern-of-Life Analysis")

    if "phishing" in risk_nodes:
        add_consequence(risk_nodes["phishing"], "Credential Theft")

    # =====================================================
    return {
        "nodes": nodes,
        "edges": edges
    }
