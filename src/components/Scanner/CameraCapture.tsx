import { useEffect, useRef, useState } from 'react';

interface CameraCaptureProps {
  labels: {
    capture: string;
    cancel: string;
    cameraError: string;
  };
  onCapture: (image: Blob) => void;
  onCancel: () => void;
}

export function CameraCapture({ labels, onCapture, onCancel }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch {
        if (!cancelled) setError(true);
      }
    }

    start();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')!.drawImage(video, 0, 0);
    canvas.toBlob((blob) => blob && onCapture(blob), 'image/jpeg', 0.92);
  };

  if (error) {
    return (
      <div className="bg-red-50 border-2 border-red-300 rounded-lg p-6 text-center">
        <p className="text-xl text-red-900 mb-4">{labels.cameraError}</p>
        <button
          onClick={onCancel}
          className="px-8 py-4 rounded-lg bg-gray-700 text-white text-xl font-bold"
        >
          {labels.cancel}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="w-full rounded-lg bg-black"
      />
      <div className="flex gap-4">
        <button
          onClick={handleCapture}
          className="flex-1 px-6 py-5 rounded-lg bg-medical-700 hover:bg-medical-800 text-white text-2xl font-bold focus:outline-none focus:ring-4 focus:ring-medical-500"
        >
          📸 {labels.capture}
        </button>
        <button
          onClick={onCancel}
          className="px-6 py-5 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-900 text-xl font-bold focus:outline-none focus:ring-4 focus:ring-gray-400"
        >
          {labels.cancel}
        </button>
      </div>
    </div>
  );
}
