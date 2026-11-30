import { useState, useEffect } from "react";

type MetadataExposure = {
  score?: number;
  level?: string;
  signals?: string[];
};

type ExifData = {
  status: string;
  data?: {
    filename: string;
    format: string;
    size: [number, number];
    mode: string;
    exif: Record<string, string>;
    raw_exif: Record<string, string>;
    google_maps_url?: string;
    gps_coords?: any;
  };
};

export default function MetadataExposer({
  metadataExposure,
  analysisData,
}: {
  metadataExposure?: MetadataExposure | null;
  analysisData?: any;
}) {
  /* ----------------------------------------
     CASE 1: Backend has NOT sent metadata yet
  ----------------------------------------- */
  if (metadataExposure == null) {
    return (
      <div className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white p-6
                      dark:border-gray-800 dark:bg-white/[0.03]">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
          Metadata Exposer
        </h3>
        <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
          No metadata analysis available yet.
        </p>
      </div>
    );
  }

  const [showPopup, setShowPopup] = useState(false);
  
  useEffect(() => {
    if (showPopup) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }

    return () => {
      document.body.style.overflow = "unset";
    };
  }, [showPopup]);
  
  const score = metadataExposure.score ?? 0;
  const level = metadataExposure.level ?? "LOW";
  const isSafe = score === 0;

  // Extract EXIF data from analysis
  const exifData: ExifData | null = analysisData?.ai_output?.exif || null;
  const hasExifData = exifData && exifData.status === "success" && exifData.data;

  // Extract GPS data
  const gpsData = hasExifData ? exifData.data?.gps_coords : null;
  const hasGps = !!gpsData;

  // Extract camera info
  const cameraMake = hasExifData ? exifData.data?.exif?.Make : null;
  const cameraModel = hasExifData ? exifData.data?.exif?.Model : null;
  const hasCameraInfo = !!(cameraMake || cameraModel);

  // Extract timestamp
  const timestamp = hasExifData ? exifData.data?.exif?.DateTime : null;
  const hasTimestamp = !!timestamp;

  // Extract other metadata
  const fileSize = hasExifData ? `${exifData.data?.size?.[0]}x${exifData.data?.size?.[1]}` : null;
  const fileFormat = hasExifData ? exifData.data?.format : null;

  // Extract document-specific metadata
  const documentDetails = analysisData?.ai_output?.details || {};
  const externalLinks = documentDetails.links || [];
  const embeddedImagesCount = documentDetails.embedded_images_count || 0;
  const imageAnalysis = documentDetails.image_analysis || [];

  // Check for sensitive data in embedded images
  const hasEmbeddedImageMetadata = imageAnalysis.some((img: any) =>
    img.risk && img.risk.risk_level && ['HIGH', 'CRITICAL'].includes(img.risk.risk_level)
  );

  const hasEmbeddedImageRisks = imageAnalysis.some((img: any) =>
    img.risk && img.risk.metadata
  );

  const inputType = analysisData?.input_type || "unknown";

  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white p-6
                    dark:border-gray-800 dark:bg-white/[0.03]">
      <div 
        className="flex items-center justify-between cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 p-2 -m-2 rounded-lg transition-colors"
        onClick={() => setShowPopup(true)}
      >
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
          Metadata Exposer
        </h3>

        <div className="flex items-center gap-2">
          {!isSafe && (
            <span className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
              {score}%
            </span>
          )}
          <svg
            className="w-5 h-5 text-gray-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {/* ----------------------------------------
         CASE 2: SAFE — score = 0
      ----------------------------------------- */}
      {isSafe ? (
        <div className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700
                        dark:bg-green-500/10 dark:text-green-400">
          ✅ No metadata exposure detected.
          This file does not reveal sensitive metadata.
        </div>
      ) : (
        <>
          {/* ----------------------------------------
             CASE 3: RISK PRESENT — score > 0
          ----------------------------------------- */}
          <div className="mt-4 w-full bg-gray-200 rounded-full h-3 dark:bg-gray-700">
            <div
              className="bg-indigo-500 h-3 rounded-full transition-all"
              style={{ width: `${score}%` }}
            />
          </div>

          <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
            Metadata exposure level:{" "}
            <span className="font-medium text-gray-700 dark:text-gray-300">{level}</span>
          </p>
        </>
      )}

      {/* ----------------------------------------
         METADATA DETAILS MODAL
      ----------------------------------------- */}
      {showPopup && (
        <div
          className="fixed inset-0 z-40 bg-black bg-opacity-50 flex items-center justify-center z-60 p-4"
          onClick={() => setShowPopup(false)}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h4 className="text-xl font-semibold text-gray-800 dark:text-white">
                  Detailed Metadata Information
                </h4>
                <button
                  onClick={() => setShowPopup(false)}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 text-2xl"
                >
                  &times;
                </button>
              </div>

              {/* Privacy Warning */}
              <div className="mb-6 p-4 bg-yellow-50 dark:bg-yellow-500/20 rounded-lg border border-yellow-200 dark:border-yellow-800/50">
                <div className="flex items-start">
                  <svg className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <p className="text-sm text-yellow-800 dark:text-yellow-200">
                    <strong>Privacy Risk:</strong> This file contains metadata that could reveal personal information
                    about your device, location, and when the file was created.
                  </p>
                </div>
              </div>

              {/* File Information */}
              <div className="mb-6">
                <h5 className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-3 border-b border-gray-200 dark:border-gray-700 pb-1">
                  Device Information
                </h5>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  {fileFormat && (
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">File Format:</span>
                      <span className="font-medium text-gray-800 dark:text-gray-200">{fileFormat}</span>
                    </div>
                  )}
                  {fileSize && (
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Dimensions:</span>
                      <span className="font-medium text-gray-800 dark:text-gray-200">{fileSize}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Camera Information */}
              {hasCameraInfo && (
                <div className="mb-6">
                  <h5 className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-3 border-b border-gray-200 dark:border-gray-700 pb-1">
                    Device Details
                  </h5>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    {cameraMake && (
                      <div className="flex justify-between">
                        <span className="text-gray-500 dark:text-gray-400">Manufacturer:</span>
                        <span className="font-medium text-gray-800 dark:text-gray-200">{cameraMake.replace(/\u0000/g, '').trim()}</span>
                      </div>
                    )}
                    {cameraModel && (
                      <div className="flex justify-between">
                        <span className="text-gray-500 dark:text-gray-400">Model:</span>
                        <span className="font-medium text-gray-800 dark:text-gray-200">{cameraModel.replace(/\u0000/g, '').trim()}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Timestamp */}
              {hasTimestamp && (
                <div className="mb-6">
                  <h5 className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-3 border-b border-gray-200 dark:border-gray-700 pb-1">
                    Timing Information
                  </h5>
                  <div className="text-sm">
                    <span className="text-gray-500 dark:text-gray-400">Captured:</span>
                    <span className="ml-2 font-medium text-gray-800 dark:text-gray-200">{timestamp.replace(/\u0000/g, '').trim()}</span>
                  </div>
                </div>
              )}

              {/* GPS Location */}
              {hasGps && (
                <div className="mb-6">
                  <h5 className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-3 border-b border-gray-200 dark:border-gray-700 pb-1">
                    Location Information
                  </h5>
                  <div className="text-sm">
                    <div className="flex justify-between mb-2">
                      <span className="text-gray-500 dark:text-gray-400">Geographic Coordinates:</span>
                      <span className="font-medium text-red-600 dark:text-red-400">Present</span>
                    </div>
                    {exifData?.data?.google_maps_url && (
                      <a
                        href={exifData.data.google_maps_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 text-sm underline inline-block mb-2"
                      >
                        View Location on Google Maps
                      </a>
                    )}
                    <p className="mt-2 text-sm text-red-700 dark:text-red-300">
                      ⚠️ This image contains GPS location data that reveals where it was taken.
                    </p>
                  </div>
                </div>
              )}

              {/* Clean EXIF Data Display */}
              {hasExifData && (
                <div>
                  <h5 className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-3 border-b border-gray-200 dark:border-gray-700 pb-1">
                    Additional Technical Data
                  </h5>
                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                    <div className="grid grid-cols-1 gap-2 text-sm">
                      {Object.entries(exifData.data?.exif || {}).map(([key, value]) => {
                        // Skip keys that are already displayed elsewhere
                        if (['Make', 'Model', 'DateTime', 'DateTimeOriginal'].includes(key)) {
                          return null;
                        }
                        // Clean up the values (remove null characters)
                        const cleanValue = typeof value === 'string' ? value.replace(/\u0000/g, '').trim() : String(value);
                        // Skip empty values
                        if (!cleanValue) return null;
                        // Format the key nicely
                        const formattedKey = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                        return (
                          <div key={key} className="flex justify-between">
                            <span className="text-gray-500 dark:text-gray-400">{formattedKey}:</span>
                            <span className="font-medium text-gray-800 dark:text-gray-200 truncate max-w-[60%]">{cleanValue}</span>
                          </div>
                        );
                      }).filter(Boolean)}
                    </div>
                  </div>
                </div>
              )}

              {/* Document-Specific Metadata */}
              {inputType === "document" && (
                <>
                  {/* External Links */}
                  {externalLinks.length > 0 && (
                    <div className="mb-6">
                      <h5 className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-3 border-b border-gray-200 dark:border-gray-700 pb-1">
                        External Links
                      </h5>
                      <div className="text-sm">
                        <div className="flex justify-between mb-2">
                          <span className="text-gray-500 dark:text-gray-400">Number of external links:</span>
                          <span className="font-medium text-red-600 dark:text-red-400">{externalLinks.length}</span>
                        </div>
                        <div className="mt-2 text-red-700 dark:text-red-300 text-xs">
                          ⚠️ These links could lead to malicious websites or reveal browsing habits.
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Embedded Images */}
                  {embeddedImagesCount > 0 && (
                    <div className="mb-6">
                      <h5 className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-3 border-b border-gray-200 dark:border-gray-700 pb-1">
                        Embedded Images
                      </h5>
                      <div className="text-sm">
                        <div className="flex justify-between mb-2">
                          <span className="text-gray-500 dark:text-gray-400">Number of embedded images:</span>
                          <span className="font-medium text-orange-600 dark:text-orange-400">{embeddedImagesCount}</span>
                        </div>
                        <div className="mt-2 text-orange-700 dark:text-orange-300 text-xs">
                          ⚠️ These images may contain their own metadata or sensitive information.
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Embedded Image Risks */}
                  {hasEmbeddedImageRisks && (
                    <div className="mb-6">
                      <h5 className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-3 border-b border-gray-200 dark:border-gray-700 pb-1">
                        Embedded Image Metadata Risks
                      </h5>
                      <div className="text-sm text-red-700 dark:text-red-300">
                        ⚠️ Some embedded images contain sensitive metadata that could pose privacy risks.
                      </div>
                    </div>
                  )}

                  {/* High-Risk Embedded Images */}
                  {hasEmbeddedImageMetadata && (
                    <div className="mb-6">
                      <h5 className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-3 border-b border-gray-200 dark:border-gray-700 pb-1">
                        High-Risk Embedded Images
                      </h5>
                      <div className="text-sm text-red-700 dark:text-red-300">
                        ⚠️ Some embedded images have been identified as having high privacy/security risks.
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* No EXIF Data Message */}
              {!hasExifData && inputType !== "document" && (
                <div className="text-sm text-gray-500 dark:text-gray-400 italic">
                  No EXIF metadata found in this file.
                </div>
              )}

              {/* Document with no specific risks */}
              {inputType === "document" && externalLinks.length === 0 && embeddedImagesCount === 0 && !hasEmbeddedImageRisks && !hasEmbeddedImageMetadata && (
                <div className="text-sm text-gray-500 dark:text-gray-400 italic">
                  Document has no specific metadata risks detected.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
