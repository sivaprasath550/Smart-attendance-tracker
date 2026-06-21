import { useState, useRef, useCallback, useEffect } from 'react';
import Webcam from 'react-webcam';
import toast from 'react-hot-toast';
import api from '../../api/axios';

const CAPTURE_COUNT = 5;
const CAPTURE_INTERVAL_MS = 800;

export default function StudentFaceRegister() {
  const webcamRef = useRef(null);
  const [status, setStatus] = useState(null); // { faceRegistered }
  const [capturing, setCapturing] = useState(false);
  const [capturedImages, setCapturedImages] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    api.get('/face/status')
      .then(r => setStatus(r.data.data))
      .catch(() => setStatus({ faceRegistered: false }));
  }, []);

  const captureSequence = useCallback(async () => {
    if (!webcamRef.current) return;
    setCapturing(true);
    setCapturedImages([]);
    setProgress(0);

    const frames = [];
    for (let i = 0; i < CAPTURE_COUNT; i++) {
      await new Promise(r => setTimeout(r, CAPTURE_INTERVAL_MS));
      const imageSrc = webcamRef.current.getScreenshot();
      if (imageSrc) {
        frames.push(imageSrc);
        setProgress(Math.round(((i + 1) / CAPTURE_COUNT) * 100));
      }
    }

    setCapturedImages(frames);
    setCapturing(false);
    toast.success(`${frames.length} photos captured! Click Submit to register.`);
  }, []);

  const handleSubmit = async () => {
    if (capturedImages.length < 3) {
      toast.error('Please capture at least 3 photos first');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/face/register', { images: capturedImages });
      toast.success(res.data.message || 'Face registered successfully!');
      setStatus({ faceRegistered: true });
      setCapturedImages([]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetake = () => {
    setCapturedImages([]);
    setProgress(0);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div className="card">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-1">Face Registration</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Register your face so faculty can mark your attendance automatically using the camera.
        </p>
      </div>

      {/* Status banner */}
      {status?.faceRegistered && (
        <div className="flex items-center gap-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-4">
          <span className="text-2xl">✅</span>
          <div>
            <p className="font-semibold text-green-700 dark:text-green-400">Face Already Registered</p>
            <p className="text-sm text-green-600 dark:text-green-300">
              Your face is registered. You can re-register below to update your photos.
            </p>
          </div>
        </div>
      )}

      {/* Instructions */}
      <div className="card bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
        <h3 className="font-semibold text-blue-700 dark:text-blue-400 mb-2">Instructions</h3>
        <ul className="space-y-1 text-sm text-blue-600 dark:text-blue-300">
          <li>• Sit in a well-lit area facing the camera directly</li>
          <li>• Remove glasses or masks if possible</li>
          <li>• Keep a neutral expression — look straight at the camera</li>
          <li>• The system will auto-capture {CAPTURE_COUNT} photos in sequence</li>
          <li>• Ensure only your face is visible in the frame</li>
        </ul>
      </div>

      {/* Webcam */}
      <div className="card">
        <div className="relative rounded-xl overflow-hidden bg-gray-900 aspect-video">
          <Webcam
            ref={webcamRef}
            screenshotFormat="image/jpeg"
            screenshotQuality={0.85}
            videoConstraints={{ width: 640, height: 480, facingMode: 'user' }}
            onUserMedia={() => setCameraReady(true)}
            onUserMediaError={() => toast.error('Camera not accessible')}
            className="w-full h-full object-cover"
            mirrored
          />

          {/* Overlay guide frame */}
          {cameraReady && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className={`w-48 h-56 border-4 rounded-2xl transition-colors ${
                capturing ? 'border-green-400 animate-pulse' : 'border-white/40'
              }`} />
            </div>
          )}

          {/* Capturing progress */}
          {capturing && (
            <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-4 py-3">
              <div className="flex items-center justify-between text-white text-sm mb-1">
                <span>Capturing photos...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full bg-white/20 rounded-full h-2">
                <div
                  className="bg-green-400 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {!cameraReady && (
            <div className="absolute inset-0 flex items-center justify-center text-white">
              <div className="text-center">
                <div className="text-4xl mb-2">📷</div>
                <p>Starting camera...</p>
              </div>
            </div>
          )}
        </div>

        {/* Captured thumbnails */}
        {capturedImages.length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Captured Photos ({capturedImages.length}/{CAPTURE_COUNT})
            </p>
            <div className="flex gap-2 flex-wrap">
              {capturedImages.map((img, i) => (
                <img
                  key={i}
                  src={img}
                  alt={`capture ${i + 1}`}
                  className="w-16 h-16 rounded-lg object-cover border-2 border-green-400"
                />
              ))}
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="mt-5 flex gap-3 flex-wrap">
          {capturedImages.length === 0 ? (
            <button
              onClick={captureSequence}
              disabled={!cameraReady || capturing}
              className="btn-primary flex items-center gap-2"
            >
              {capturing ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Capturing...
                </>
              ) : (
                <>📷 Start Capture</>
              )}
            </button>
          ) : (
            <>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="btn-primary flex items-center gap-2"
              >
                {submitting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Registering...
                  </>
                ) : (
                  <>✅ Submit & Register</>
                )}
              </button>
              <button onClick={handleRetake} disabled={submitting} className="btn-secondary">
                🔄 Retake Photos
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
