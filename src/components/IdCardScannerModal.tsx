import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  Upload,
  X,
  CheckCircle2,
  Loader2,
  ScanLine,
  Sparkles,
  RotateCcw,
  AlertCircle,
  IdCard,
} from 'lucide-react';
import { ParsedIdCardData, scanIdCardImage } from '../utils/idCardOcr';

interface IdCardScannerModalProps {
  isOpen: boolean;
  initialMode?: 'camera' | 'upload';
  onClose: () => void;
  onApplyExtracted: (data: ParsedIdCardData) => void;
}

export const IdCardScannerModal: React.FC<IdCardScannerModalProps> = ({
  isOpen,
  initialMode = 'upload',
  onClose,
  onApplyExtracted,
}) => {
  const [mode, setMode] = useState<'upload' | 'camera'>(initialMode);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<ParsedIdCardData | null>(null);

  // Editable extracted fields before applying
  const [editName, setEditName] = useState('');
  const [editDob, setEditDob] = useState('');
  const [editAge, setEditAge] = useState<number | ''>('');
  const [editGender, setEditGender] = useState<'Male' | 'Female' | ''>('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setErrorMsg(null);
    } else {
      stopCamera();
      setPreviewUrl(null);
      setExtracted(null);
      setIsScanning(false);
      setProgress(0);
    }
    return () => stopCamera();
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!isOpen || mode !== 'camera' || previewUrl) {
      stopCamera();
      return;
    }

    let cancelled = false;
    const startCamera = async () => {
      setErrorMsg(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setErrorMsg('Live camera is not supported in this browser. Please upload an ID card photo.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch {
        if (!cancelled) {
          setErrorMsg('Camera access was denied or unavailable. You can upload an ID card photo instead.');
        }
      }
    };

    startCamera();
    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [isOpen, mode, previewUrl]);

  const processImage = async (input: File | string, displayUrl: string) => {
    setPreviewUrl(displayUrl);
    setIsScanning(true);
    setProgress(0);
    setErrorMsg(null);
    setExtracted(null);

    try {
      const parsed = await scanIdCardImage(input, (pct) => setProgress(pct));
      setExtracted(parsed);
      setEditName(parsed.fullName || '');
      setEditDob(parsed.dateOfBirth || '');
      setEditAge(parsed.age ?? '');
      setEditGender(parsed.gender || '');
      setEditPhone(parsed.phoneNumber || '');
      setEditAddress(parsed.address || '');
    } catch {
      setErrorMsg('Could not read text clearly from this image. Please try a clearer, well-lit photo.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    processImage(file, url);
  };

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/png');
    stopCamera();
    processImage(dataUrl, dataUrl);
  };

  const handleReset = () => {
    setPreviewUrl(null);
    setExtracted(null);
    setErrorMsg(null);
    setProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleApply = () => {
    if (!extracted) return;
    onApplyExtracted({
      ...extracted,
      fullName: editName.trim() || undefined,
      dateOfBirth: editDob || undefined,
      age: editAge !== '' ? Number(editAge) : undefined,
      gender: editGender || undefined,
      phoneNumber: editPhone.trim() || undefined,
      address: editAddress.trim() || undefined,
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/15 text-orange-400 border border-orange-500/30 flex items-center justify-center">
              <IdCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                <span>Auto-Fill from ID Card</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-300 font-bold uppercase">
                  OCR Smart Scan
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Capture or upload Aadhaar, Voter ID, or PAN to auto-fill Name, DOB, Age & Gender
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-5 sm:px-6 pt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              handleReset();
              setMode('upload');
            }}
            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold border flex items-center justify-center gap-2 transition-all cursor-pointer ${
              mode === 'upload'
                ? 'bg-orange-500 text-white border-orange-500 shadow-md shadow-orange-500/20'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>Upload ID Photo</span>
          </button>

          <button
            type="button"
            onClick={() => {
              handleReset();
              setMode('camera');
            }}
            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold border flex items-center justify-center gap-2 transition-all cursor-pointer ${
              mode === 'camera'
                ? 'bg-orange-500 text-white border-orange-500 shadow-md shadow-orange-500/20'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>Capture with Camera</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-2.5 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {!previewUrl ? (
            mode === 'upload' ? (
              <label className="block border-2 border-dashed border-slate-700 hover:border-orange-500/70 bg-slate-950/60 rounded-2xl p-8 text-center cursor-pointer transition-all group">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="w-14 h-14 mx-auto rounded-2xl bg-orange-500/10 border border-orange-500/30 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                  <Upload className="w-7 h-7 text-orange-400" />
                </div>
                <p className="text-sm font-bold text-white">
                  Click to choose an ID Card image
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Supports Aadhaar Card, Voter ID, PAN Card (JPG, PNG, WEBP)
                </p>
              </label>
            ) : (
              <div className="space-y-3">
                <div className="relative rounded-2xl overflow-hidden bg-black border border-slate-800 aspect-video flex items-center justify-center">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  {/* Alignment Guide */}
                  <div className="absolute inset-4 border-2 border-dashed border-orange-400/70 rounded-xl pointer-events-none flex items-end justify-center pb-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-black/60 text-orange-300">
                      Align ID Card inside frame
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCapturePhoto}
                    className="flex-1 py-3 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold rounded-xl shadow-lg shadow-orange-500/20 flex items-center justify-center gap-2 cursor-pointer text-sm"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Capture ID Photo</span>
                  </button>
                  <label className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    Mobile Camera
                  </label>
                </div>
              </div>
            )
          ) : (
            <div className="space-y-4">
              {/* Image Preview + Scanning Progress */}
              <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 max-h-52 flex items-center justify-center">
                <img
                  src={previewUrl}
                  alt="Captured ID Card"
                  className="max-h-52 w-auto object-contain"
                />
                {isScanning && (
                  <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 p-4">
                    <div className="flex items-center gap-2 text-orange-400 font-bold text-sm">
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Reading ID Card... {progress}%</span>
                    </div>
                    <div className="w-48 h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-200"
                        style={{ width: `${Math.max(8, progress)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Extracted Editable Preview */}
              {extracted && !isScanning && (
                <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Detected: {extracted.idType}</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-orange-400 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Scan Another</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-slate-400 font-semibold mb-1">Full Name</label>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="Not detected — enter manually"
                        className="w-full bg-slate-900 border border-slate-800 focus:border-orange-500 rounded-xl px-3 py-2 text-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-semibold mb-1">Gender</label>
                      <select
                        value={editGender}
                        onChange={(e) => setEditGender(e.target.value as any)}
                        className="w-full bg-slate-900 border border-slate-800 focus:border-orange-500 rounded-xl px-3 py-2 text-white focus:outline-none"
                      >
                        <option value="">Auto / Keep Existing</option>
                        <option value="Male">Male (পুরুষ)</option>
                        <option value="Female">Female (মহিলা)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-400 font-semibold mb-1">Date of Birth</label>
                      <input
                        type="date"
                        value={editDob}
                        onChange={(e) => setEditDob(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 focus:border-orange-500 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-semibold mb-1">Age (Years)</label>
                      <input
                        type="number"
                        value={editAge}
                        onChange={(e) => setEditAge(e.target.value === '' ? '' : Number(e.target.value))}
                        placeholder="Auto-calculated"
                        className="w-full bg-slate-900 border border-slate-800 focus:border-orange-500 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
                      />
                    </div>
                    {editPhone && (
                      <div>
                        <label className="block text-slate-400 font-semibold mb-1">Phone Number</label>
                        <input
                          type="text"
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 focus:border-orange-500 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
                        />
                      </div>
                    )}
                    <div className={editPhone ? '' : 'sm:col-span-2'}>
                      <label className="block text-slate-400 font-semibold mb-1">Address / City</label>
                      <input
                        type="text"
                        value={editAddress}
                        onChange={(e) => setEditAddress(e.target.value)}
                        placeholder="Optional"
                        className="w-full bg-slate-900 border border-slate-800 focus:border-orange-500 rounded-xl px-3 py-2 text-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-800 bg-slate-950/80 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
          >
            Cancel
          </button>
          {extracted && !isScanning && (
            <button
              type="button"
              onClick={handleApply}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-extrabold shadow-md shadow-orange-500/20 flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Apply to Registration Form</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
