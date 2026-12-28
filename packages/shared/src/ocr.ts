import { Region } from './types';
import { formatUkPlate } from './validation';

export interface OcrExtractionResult {
  found: boolean;
  region: Region;
  identifier: string | null;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  rawSnippet: string;
}

// Standard UK plate patterns: Current (AB12 CDE), Prefix (A123 BCD), Suffix (ABC 123D), Northern Ireland
const UK_PLATE_PATTERNS = [
  /\b([A-Z]{2}[0-9]{2}\s?[A-Z]{3})\b/,
  /\b([A-Z][0-9]{1,3}\s?[A-Z]{3})\b/,
  /\b([A-Z]{3}\s?[0-9]{1,3}[A-Z])\b/,
  /\b([A-Z]{2,3}\s?[0-9]{2,4})\b/,
];

/**
 * Normalizes common OCR misreads inside a 17-character US VIN candidate:
 * ISO 3779 forbids I, O, Q in real VINs—OCR frequently misreads 1/0 as I/O/Q.
 */
function repairVinCandidate(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .replace(/I/g, '1')
    .replace(/[OQ]/g, '0');
}

/**
 * Extracts and cleans a US 17-char VIN or UK registration plate from raw camera OCR text.
 */
export function extractVehicleIdentifierFromText(
  rawText: string,
  preferredRegion: Region
): OcrExtractionResult {
  const upper = rawText.toUpperCase();
  const compact = upper.replace(/[\r\n]+/g, ' ').trim();

  if (preferredRegion === 'US') {
    // 1. Direct 17-char VIN token match (allowing spaces/hyphens inside label text)
    const labelMatch = compact.match(/VIN[:#\s-]*([A-Z0-9\s-]{17,21})/);
    if (labelMatch) {
      const candidate = repairVinCandidate(labelMatch[1]).slice(0, 17);
      if (candidate.length === 17) {
        return {
          found: true,
          region: 'US',
          identifier: candidate,
          confidence: 'HIGH',
          rawSnippet: labelMatch[0],
        };
      }
    }

    // 2. Scan alphanumeric runs of length 17
    const tokens = compact.match(/[A-Z0-9]{17}/g);
    if (tokens && tokens.length > 0) {
      const repaired = repairVinCandidate(tokens[0]);
      if (repaired.length === 17) {
        return {
          found: true,
          region: 'US',
          identifier: repaired,
          confidence: 'HIGH',
          rawSnippet: tokens[0],
        };
      }
    }

    // 3. Fallback: strip spaces/dashes and look for 17-char VIN with digits & letters
    const stripped = compact.replace(/[\s-]+/g, '');
    const fuzzy = stripped.match(/[A-HJ-NPR-Z0-9IOQ]{17}/);
    if (fuzzy && /[0-9]/.test(fuzzy[0]) && /[A-Z]/.test(fuzzy[0])) {
      return {
        found: true,
        region: 'US',
        identifier: repairVinCandidate(fuzzy[0]),
        confidence: 'MEDIUM',
        rawSnippet: fuzzy[0],
      };
    }

    return {
      found: false,
      region: 'US',
      identifier: null,
      confidence: 'LOW',
      rawSnippet: compact.slice(0, 120),
    };
  }

  // UK Plate extraction: check standard UK formats first, then explicit REG/PLATE label (personalized/dateless/sandbox plates)
  for (let i = 0; i < UK_PLATE_PATTERNS.length; i += 1) {
    const match = compact.match(UK_PLATE_PATTERNS[i]);
    if (match && match[1]) {
      const normalized = match[1].replace(/\s+/g, '');
      return {
        found: true,
        region: 'UK',
        identifier: formatUkPlate(normalized),
        confidence: i === 0 ? 'HIGH' : 'MEDIUM',
        rawSnippet: match[1],
      };
    }
  }

  const labeledUk = compact.match(/(?:REG|REGISTRATION|PLATE|VRM)[:#\s-]+([A-Z0-9]{2,8})\b/);
  if (labeledUk && labeledUk[1] && /[0-9]/.test(labeledUk[1]) && /[A-Z]/.test(labeledUk[1])) {
    const normalized = labeledUk[1].replace(/\s+/g, '');
    return {
      found: true,
      region: 'UK',
      identifier: formatUkPlate(normalized),
      confidence: 'HIGH',
      rawSnippet: labeledUk[0],
    };
  }

  return {
    found: false,
    region: 'UK',
    identifier: null,
    confidence: 'LOW',
    rawSnippet: compact.slice(0, 120),
  };
}
