import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { extractVehicleIdentifierFromText, Region } from '@carcheck/shared';
import { extractVehicleOcr } from '../services/api';
import { colors } from '../theme';

interface Props {
  visible: boolean;
  region: Region;
  onClose: () => void;
  onDetected: (identifier: string) => void;
}

// Lazy-load expo-camera so Web/environments without native camera stay crash-free
function getExpoCamera(): any | null {
  try {
    return require('expo-camera');
  } catch {
    return null;
  }
}

export function ScannerModal({ visible, region, onClose, onDetected }: Props) {
  const expoCamera = getExpoCamera();
  const CameraView = expoCamera?.CameraView;
  const cameraRef = useRef<any>(null);

  const [permissionGranted, setPermissionGranted] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleRequestCamera = async () => {
    setStatusMsg(null);
    if (!expoCamera?.Camera?.requestCameraPermissionsAsync) {
      setStatusMsg('Live camera API unavailable in this browser—use Paste/OCR Extractor below.');
      return;
    }
    try {
      const res = await expoCamera.Camera.requestCameraPermissionsAsync();
      if (res.granted) {
        setPermissionGranted(true);
        setCameraActive(true);
      } else {
        setStatusMsg('Camera permission denied. Enable camera access or paste VIN/plate text below.');
      }
    } catch {
      setStatusMsg('Camera unavailable here—use Smart Text/Listing Extractor below.');
    }
  };

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    const parsed = extractVehicleIdentifierFromText(data, region);
    if (parsed.found && parsed.identifier) {
      setCameraActive(false);
      onDetected(parsed.identifier);
      onClose();
    }
  };

  const handleSnapOcr = async () => {
    if (!cameraRef.current?.takePictureAsync) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        base64: true,
        quality: 0.6,
      });
      if (photo?.base64) {
        const res = await extractVehicleOcr({ region, imageBase64: photo.base64 });
        if (res.found && res.identifier) {
          setCameraActive(false);
          onDetected(res.identifier);
          onClose();
          return;
        }
        setStatusMsg(res.rawSnippet || 'No VIN/Plate detected in frame. Move closer and retry.');
      }
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Could not capture photo.');
    } finally {
      setBusy(false);
    }
  };

  const handleExtractFromText = () => {
    const res = extractVehicleIdentifierFromText(pastedText, region);
    if (res.found && res.identifier) {
      setPastedText('');
      setStatusMsg(null);
      onDetected(res.identifier);
      onClose();
    } else {
      setStatusMsg(
        region === 'US'
          ? 'No valid 17-character VIN found in text. Try pasting the full ad description or door-jamb text.'
          : 'No valid UK registration plate found (e.g., AB12 CDE).'
      );
    }
  };

  const handleDemoCameraCapture = () => {
    const sample =
      region === 'US'
        ? 'MFD BY HONDA MOTOR CO. VIN: 1HGCM82633A004352 GVWR 4200LB'
        : 'AUTO TRADER LISTING - 2016 VW GOLF REG: CLOCK99 - FULL HISTORY';
    setPastedText(sample);
    const res = extractVehicleIdentifierFromText(sample, region);
    if (res.found && res.identifier) {
      setStatusMsg(`Detected ${res.identifier} (${res.confidence} confidence)`);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <ScrollView
          style={styles.sheetScroll}
          contentContainerStyle={styles.sheet}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.eyebrow}>
            {region === 'US' ? 'VIN BARCODE & OCR SCANNER' : 'UK PLATE OCR SCANNER'}
          </Text>
          <Text style={styles.title}>
            {region === 'US'
              ? 'Scan Windshield VIN Barcode or Sticker'
              : 'Scan UK License Plate or Ad Text'}
          </Text>

          {/* Live Camera Viewport (Native iOS/Android & supported Webcams) */}
          {cameraActive && permissionGranted && CameraView ? (
            <View style={styles.cameraWrap}>
              <CameraView
                ref={cameraRef}
                style={styles.camera}
                facing="back"
                barcodeScannerSettings={
                  region === 'US'
                    ? { barcodeTypes: ['code39', 'code128', 'pdf417', 'qr'] }
                    : undefined
                }
                onBarcodeScanned={region === 'US' ? handleBarcodeScanned : undefined}
              />
              <View style={styles.reticle}>
                <Text style={styles.reticleText}>
                  {region === 'US' ? 'Align 17-char VIN / Barcode inside frame' : 'Align UK Plate'}
                </Text>
              </View>
              <TouchableOpacity disabled={busy} onPress={handleSnapOcr} style={styles.snapBtn}>
                {busy ? (
                  <ActivityIndicator color="#061424" />
                ) : (
                  <Text style={styles.snapBtnText}>Capture & Run OCR</Text>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity onPress={handleRequestCamera} style={styles.enableCamBtn}>
              <Text style={styles.enableCamTitle}>
                📷 Open Live Camera ({Platform.OS === 'web' ? 'Webcam / Mobile' : 'Barcode + OCR'})
              </Text>
              <Text style={styles.enableCamSub}>
                {region === 'US'
                  ? 'Auto-reads Code39/PDF417 door-jamb VIN barcodes & windshield text'
                  : 'Captures front/rear UK registration plates via OCR'}
              </Text>
            </TouchableOpacity>
          )}

          {/* Smart Text / Listing Paste Extractor (works everywhere, zero friction) */}
          <View style={styles.pasteBox}>
            <View style={styles.pasteHeader}>
              <Text style={styles.label}>Smart Listing / OCR Text Extractor</Text>
              <TouchableOpacity onPress={handleDemoCameraCapture}>
                <Text style={styles.demoLink}>Load Sample Scan</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              value={pastedText}
              onChangeText={setPastedText}
              multiline
              numberOfLines={3}
              placeholder={
                region === 'US'
                  ? 'Paste a dealer listing or photo text containing a VIN (fixes I/O/Q OCR typos automatically)...'
                  : 'Paste an AutoTrader/FB Marketplace description to auto-extract the UK plate...'
              }
              placeholderTextColor={colors.textDim}
              style={styles.textArea}
            />
            <TouchableOpacity onPress={handleExtractFromText} style={styles.extractBtn}>
              <Text style={styles.extractBtnText}>
                Extract {region === 'US' ? 'VIN' : 'UK Plate'} & Fill
              </Text>
            </TouchableOpacity>
          </View>

          {statusMsg ? <Text style={styles.statusMsg}>{statusMsg}</Text> : null}

          <TouchableOpacity
            onPress={() => {
              setCameraActive(false);
              onClose();
            }}
            style={styles.closeBtn}
          >
            <Text style={styles.closeText}>Close Scanner</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.86)',
    justifyContent: 'center',
    padding: 16,
  },
  sheetScroll: {
    maxHeight: '90%',
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  title: { color: colors.text, fontSize: 18, fontWeight: '800', marginTop: 4, marginBottom: 14 },
  cameraWrap: {
    height: 220,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#000',
    marginBottom: 14,
    position: 'relative',
  },
  camera: { flex: 1 },
  reticle: {
    position: 'absolute',
    top: '32%',
    left: 16,
    right: 16,
    height: 56,
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(56,189,248,0.1)',
  },
  reticleText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  snapBtn: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 99,
  },
  snapBtnText: { color: '#061424', fontSize: 12, fontWeight: '800' },
  enableCamBtn: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  enableCamTitle: { color: colors.primary, fontSize: 14, fontWeight: '800', textAlign: 'center' },
  enableCamSub: { color: colors.textMuted, fontSize: 11, textAlign: 'center', marginTop: 4 },
  pasteBox: {
    backgroundColor: colors.bg,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
  },
  pasteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: { color: colors.textMuted, fontSize: 12, fontWeight: '700' },
  demoLink: { color: colors.primary, fontSize: 11, fontWeight: '700' },
  textArea: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    padding: 10,
    minHeight: 68,
    textAlignVertical: 'top',
    fontSize: 12,
    marginBottom: 10,
  },
  extractBtn: {
    backgroundColor: colors.success,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  extractBtnText: { color: '#052E16', fontSize: 13, fontWeight: '800' },
  statusMsg: {
    color: colors.warning,
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 8,
  },
  closeBtn: { paddingVertical: 8 },
  closeText: { color: colors.textDim, fontSize: 13, fontWeight: '600', textAlign: 'center' },
});
