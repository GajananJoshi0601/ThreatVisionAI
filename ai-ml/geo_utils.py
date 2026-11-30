import os
import logging

from exif_utils import extract_exif_data, convert_decimal_degrees
# Gemini retained for future use:
# from gemini_utils import gemini_place_detection

from geopy.geocoders import Nominatim

logger = logging.getLogger(__name__)

GPS_CONFIDENCE = 0.97


def geo_inference(image_path):
    """
    GEO POLICY:
    1. EXIF GPS is the primary location source.
    2. Gemini visual inference is temporarily disabled.
    3. Return no location when GPS is unavailable.

    Note:
    Reverse geocoding uses Nominatim, which requires a network request.
    """

    try:
        image_path = os.path.normpath(image_path)

        if not os.path.exists(image_path):
            return []

        # =====================================================
        # 1. EXIF GPS
        # =====================================================
        exif_data = extract_exif_data(image_path)

        if (
            exif_data.get("status") == "success"
            and "gps_coords" in exif_data.get("data", {})
        ):
            try:
                gps = exif_data["data"]["gps_coords"]

                lat = convert_decimal_degrees(
                    gps["lat"][0][0] / gps["lat"][0][1],
                    gps["lat"][1][0] / gps["lat"][1][1],
                    gps["lat"][2][0] / gps["lat"][2][1],
                    gps["lat_ref"],
                )

                lon = convert_decimal_degrees(
                    gps["lon"][0][0] / gps["lon"][0][1],
                    gps["lon"][1][0] / gps["lon"][1][1],
                    gps["lon"][2][0] / gps["lon"][2][1],
                    gps["lon_ref"],
                )

                if lat is not None and lon is not None:
                    # Reverse geocoding is optional and can take time.
                    # Keep a short timeout so it cannot wait indefinitely.
                    geolocator = Nominatim(
                        user_agent="threatvisionai",
                        timeout=3,
                    )

                    location = geolocator.reverse(
                        (lat, lon),
                        language="en",
                    )

                    if location and location.address:
                        return [{
                            "location": location.address,
                            "source": "exif_gps",
                            "confidence": GPS_CONFIDENCE,
                            "status": "confirmed",
                        }]

                    # Preserve the coordinates if address lookup fails.
                    return [{
                        "location": f"{lat}, {lon}",
                        "source": "exif_gps",
                        "confidence": GPS_CONFIDENCE,
                        "status": "confirmed",
                    }]

            except Exception as e:
                logger.warning("EXIF GPS processing failed: %s", e)

        # =====================================================
        # 2. GEMINI VISUAL INFERENCE — TEMPORARILY DISABLED
        # =====================================================
        # Uncomment the import at the top and the code below
        # when you want to restore Gemini landmark detection.
        #
        # gemini_result = gemini_place_detection(image_path)
        #
        # if gemini_result:
        #     return [{
        #         "location": gemini_result["location"],
        #         "source": "visual_analysis",
        #         "confidence": gemini_result["confidence"],
        #         "status": "likely",
        #     }]

        # =====================================================
        # 3. NO LOCATION FOUND
        # =====================================================
        logger.info("No location inferred for %s", image_path)
        return []

    except Exception as e:
        logger.error("Geo inference error: %s", e, exc_info=True)
        return []