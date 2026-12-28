import { extractVehicleIdentifierFromText, OcrExtractionResult, Region } from '@carcheck/shared';

interface OcrSpaceResponse {
  ParsedResults?: { ParsedText?: string }[];
  IsErroredOnProcessing?: boolean;
  ErrorMessage?: string[];
}

/**
 * Extracts a US VIN or UK Plate from either raw recognized text or a base64 camera snapshot.
 * If OCR_SPACE_API_KEY is configured in backend/.env, images are decoded via OCR.space Engine 2
 * (optimized for license plates & serial numbers). Otherwise falls back gracefully to text parsing.
 */
export async function runVehicleOcr(params: {
  region: Region;
  rawText?: string;
  imageBase64?: string;
}): Promise<OcrExtractionResult & { provider: 'CLIENT_TEXT' | 'OCR_SPACE_API' | 'UNCONFIGURED' }> {
  if (params.rawText && params.rawText.trim().length > 0) {
    const extracted = extractVehicleIdentifierFromText(params.rawText, params.region);
    return { ...extracted, provider: 'CLIENT_TEXT' };
  }

  const ocrApiKey = process.env.OCR_SPACE_API_KEY;
  if (params.imageBase64 && ocrApiKey) {
    const base64Payload = params.imageBase64.startsWith('data:')
      ? params.imageBase64
      : `data:image/jpeg;base64,${params.imageBase64}`;

    const form = new URLSearchParams();
    form.set('base64Image', base64Payload);
    form.set('OCREngine', '2');
    form.set('scale', 'true');
    form.set('language', 'eng');

    const res = await fetch('https://api.ocr.space/parse/image', {
      method: 'POST',
      headers: {
        apikey: ocrApiKey,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    });

    if (res.ok) {
      const json = (await res.json()) as OcrSpaceResponse;
      const text = json.ParsedResults?.[0]?.ParsedText || '';
      const extracted = extractVehicleIdentifierFromText(text, params.region);
      return { ...extracted, provider: 'OCR_SPACE_API' };
    }
  }

  return {
    found: false,
    region: params.region,
    identifier: null,
    confidence: 'LOW',
    rawSnippet:
      'Set OCR_SPACE_API_KEY in backend/.env for cloud image OCR, or use on-device text capture.',
    provider: 'UNCONFIGURED',
  };
}
