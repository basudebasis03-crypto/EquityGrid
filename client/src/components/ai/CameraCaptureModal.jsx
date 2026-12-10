import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, RefreshCw, Trash2, Upload, X } from 'lucide-react';

export const CameraCaptureModal = ({ open, onClose, onCapture, onFallbackFile }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [cameraState, setCameraState] = useState('initializing'); // initializing | streaming | preview | error
  const [errorText, setErrorText] = useState('');
  const [capturedDataUrl, setCapturedDataUrl] = useState('');

  const stopStream = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const startCamera = async () => {
    stopStream();
    setCapturedDataUrl('');
    setErrorText('');
    setCameraState('initializing');

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraState('error');
      setErrorText(
        'Camera capture is unavailable in this browser or requires a secure HTTPS / localhost origin. Use Upload Image instead.'
      );
      return;
    }

    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraState('streaming');
    } catch (err) {
      setCameraState('error');
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setErrorText('Camera permission was denied. Allow camera access in browser settings or upload an image file.');
      } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
        setErrorText('No camera hardware was detected on this device. Please upload a chart screenshot instead.');
      } else {
        setErrorText(err?.message || 'Unable to initialize camera hardware.');
      }
    }
  };

  useEffect(() => {
    if (!open) {
      stopStream();
      setCapturedDataUrl('');
      return undefined;
    }
    startCamera();
    return () => stopStream();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const handleSnapPhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/png');
    stopStream();
    setCapturedDataUrl(dataUrl);
    setCameraState('preview');
  };

  const handleConfirm = () => {
    if (!capturedDataUrl) return;
    onCapture({
      dataUrl: capturedDataUrl,
      mimeType: 'image/png',
      name: `camera-capture-${new Date().toISOString().slice(11, 19).replace(/:/g, '-')}.png`,
    });
    onClose();
  };

  const handleRemovePreview = () => {
    setCapturedDataUrl('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Capture Financial Chart or Document Photo"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050914]/75 backdrop-blur-xs p-4"
    >
      <div className="eg-glass-card w-full max-w-xl border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#CBD5E1] dark:border-[#1E2E4D]">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
            <span className="font-pixel text-xs text-[#0F172A] dark:text-[#F1F5F9]">
              CAMERA CAPTURE
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close camera modal"
            className="btn-bubble p-1.5 border border-[#CBD5E1] dark:border-[#1E2E4D] text-[#475569] dark:text-[#94A3B8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 flex flex-col gap-3">
          <div className="relative rounded-xl overflow-hidden bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] aspect-video flex items-center justify-center">
            {cameraState === 'preview' && capturedDataUrl ? (
              <img
                src={capturedDataUrl}
                alt="Captured camera preview"
                className="w-full h-full object-contain"
              />
            ) : cameraState === 'error' ? (
              <div className="p-6 text-center flex flex-col items-center gap-3">
                <p className="text-xs text-[#F1F5F9] max-w-sm leading-relaxed">{errorText}</p>
                {onFallbackFile && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onFallbackFile();
                    }}
                    className="btn-bubble btn-bubble-cyan px-4 py-2 border text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Image Instead</span>
                  </button>
                )}
              </div>
            ) : (
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            )}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
              Snap stock charts, printed annual report tables, or earnings slides for OCR + AI analysis.
            </span>

            <div className="flex items-center gap-2 ml-auto">
              {cameraState === 'streaming' && (
                <button
                  type="button"
                  onClick={handleSnapPhoto}
                  className="btn-bubble btn-bubble-cyan px-4 py-2 border text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Capture Photo</span>
                </button>
              )}

              {cameraState === 'preview' && (
                <>
                  <button
                    type="button"
                    onClick={startCamera}
                    className="btn-bubble px-3 py-2 border border-[#CBD5E1] dark:border-[#1E2E4D] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retake</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRemovePreview}
                    className="btn-bubble px-3 py-2 border border-[#CBD5E1] dark:border-[#1E2E4D] text-xs font-medium text-[#475569] dark:text-[#94A3B8] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirm}
                    className="btn-bubble btn-bubble-cyan px-4 py-2 border text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Attach to Research</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};