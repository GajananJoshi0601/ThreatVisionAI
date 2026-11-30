import requests
import logging
import os
import re
from urllib.parse import urlparse
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

# VirusTotal API Key (Get a free one at virustotal.com)
VT_API_KEY = os.getenv("VIRUSTOTAL_API_KEY")

def extract_urls(text):
    """Utility to find URLs in text."""
    return re.findall(r'https?://(?:[-\w.]|(?:%[\da-fA-F]{2}))+', text)

def analyze_link(url):
    """
    Analyzes a URL for redirects, domain spoofing, and malicious intent.
    """
    result = {
        "url": url,
        "final_url": url,
        "is_shortened": False,
        "threats": [],
        "risk_score": 0,
        "vt_stats": None,
        "details": {}
    }

    try:
        # 1. Basic Heuristics
        domain = urlparse(url).netloc
        if not domain:
            result["threats"].append("Invalid or malformed URL")
            result["risk_score"] = 100
            return result

        # Typosquatting/Phishing keywords
        suspicious_keywords = ["secure-", "login-", "update-", "verify-", "g00gle", "paypa1", "offic3"]
        if any(kw in domain.lower() for kw in suspicious_keywords):
            result["threats"].append("Potential phishing/typosquatting domain")
            result["risk_score"] += 40

        # 2. Follow Redirects (Unshorten)
        try:
            response = requests.head(url, allow_redirects=True, timeout=5)
            result["final_url"] = response.url
            if len(response.history) > 0:
                result["is_shortened"] = True
                result["details"]["redirect_count"] = len(response.history)
        except Exception:
            result["threats"].append("URL unreachable or timed out")
            result["risk_score"] += 20

        # 3. VirusTotal Check
        if VT_API_KEY:
            vt_result = check_virustotal(result["final_url"])
            if vt_result:
                result["vt_stats"] = vt_result
                malicious = vt_result.get("malicious", 0)
                suspicious = vt_result.get("suspicious", 0)

                if malicious > 0:
                    result["threats"].append(f"Flagged as MALICIOUS by {malicious} engines")
                    result["risk_score"] += (malicious * 15)
                elif suspicious > 0:
                    result["threats"].append(f"Flagged as SUSPICIOUS by {suspicious} engines")
                    result["risk_score"] += (suspicious * 5)
        else:
            result["details"]["note"] = "VirusTotal API Key missing - Deep scan skipped"

        # Normalize Risk Score (0-100)
        result["risk_score"] = min(result["risk_score"], 100)

    except Exception as e:
        logger.error(f"Link analysis failed: {e}")
        result["threats"].append(f"Analysis Error: {str(e)}")

    return result

def check_virustotal(url):
    import base64
    try:
        url_id = base64.urlsafe_b64encode(url.encode()).decode().strip("=")
        headers = {"x-apikey": VT_API_KEY}
        vt_url = f"https://www.virustotal.com/api/v3/urls/{url_id}"

        response = requests.get(vt_url, headers=headers)
        if response.status_code == 200:
            return response.json()["data"]["attributes"]["last_analysis_stats"]
    except Exception as e:
        logger.warning(f"VT Check Error: {e}")
    return None
