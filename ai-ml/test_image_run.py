
import time

from image_pipeline import process_image
from explainability.feature_builder import build_features
from explainability.risk_score_model import compute_risk_score
from explainability.shap_explainer import explain_risk


def timed_step(name, function, *args):
    start = time.perf_counter()
    result = function(*args)
    elapsed = time.perf_counter() - start
    print(f"{name}: {elapsed:.2f} seconds")
    return result


total_start = time.perf_counter()

# Step 1: Image processing (OCR, models, etc.)
ai_output = timed_step(
    "Image processing",
    process_image,
    "photo.jpg"
)

# Step 2: Feature extraction
features = timed_step(
    "Feature building",
    build_features,
    ai_output,
    "image"
)

# Step 3: Risk scoring
risk = timed_step(
    "Risk scoring",
    compute_risk_score,
    features
)

# Step 4: Feature impact explanation
explanation_data = timed_step(
    "Feature explanations",
    explain_risk,
    features,
    compute_risk_score
)

print("\n--- RISK ---")
print(risk)

print("\n--- FEATURE IMPACT EXPLANATION ---")
print(explanation_data)

print(f"\nTOTAL TIME: {time.perf_counter() - total_start:.2f} seconds")
