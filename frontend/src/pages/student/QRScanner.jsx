import { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import toast from 'react-hot-toast';
import { qrAPI } from '../../api/endpoints';

const SCANNER_ID = 'qr-scanner-region';

export default function QRScanner() {
  const [token, setToken] = useState('');
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const scannerRef = useRef(null);

  const submitToken = async (rawToken) => {
    const value = rawToken.trim();
    if (!value) {
      toast.error('Please enter or scan a QR code');
      return;
    }

    setScanning(true);
    setResult(null);
    try {
      const res = await qrAPI.scan(value);
      setResult({ success: true, message: res.data.message });
      toast.success(res.data.message);
      setToken('');
    } catch (err) {
      const msg = err.response?.data?.message || 'QR scan failed';
      setResult({ success: false, message: msg });
      toast.error(msg);
    } finally {
      setScanning(false);
    }
  };

  const handleScan = async (e) => {
    e.preventDefault();
    await submitToken(token);
  };

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        await scannerRef.current.clear();
      } catch {
        // Scanner may already be stopped
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  const startCamera = async () => {
    setCameraError('');
    try {
      const scanner = new Html5Qrcode(SCANNER_ID);
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        async (decodedText) => {
          await stopCamera();
          setToken(decodedText);
          await submitToken(decodedText);
        },
        () => {}
      );
      setCameraActive(true);
    } catch {
      setCameraError('Unable to access camera. Use manual token entry below or allow camera permissions.');
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  return (
    <div className="max-w-md mx-auto space-y-6 animate-fade-in">
      <div className="card text-center">
        <div className="text-6xl mb-4">📷</div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">QR Attendance Scanner</h2>
        <p className="text-gray-500 text-sm">
          Scan the QR code displayed by your faculty. The code refreshes every 30 seconds.
        </p>
      </div>

      <div className="card">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Camera Scanner</h3>
        <div
          id={SCANNER_ID}
          className={`rounded-xl overflow-hidden bg-black min-h-[240px] ${cameraActive ? '' : 'hidden'}`}
        />
        {!cameraActive ? (
          <button onClick={startCamera} disabled={scanning} className="btn-primary w-full">
            📷 Open Camera Scanner
          </button>
        ) : (
          <button onClick={stopCamera} className="btn-secondary w-full mt-3">
            Stop Camera
          </button>
        )}
        {cameraError && (
          <p className="text-sm text-red-500 mt-3">{cameraError}</p>
        )}
      </div>

      <div className="card">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Manual Token Entry</h3>
        <form onSubmit={handleScan} className="space-y-4">
          <div>
            <label className="label">QR Token</label>
            <textarea
              value={token}
              onChange={(e) => setToken(e.target.value)}
              rows={3}
              placeholder="Paste token if camera scan is unavailable (e.g. SAT:ABCD1234)"
              className="input resize-none font-mono text-xs"
            />
          </div>
          <button type="submit" disabled={scanning || !token.trim()} className="btn-primary w-full">
            {scanning ? (
              <span className="flex items-center gap-2 justify-center">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Marking Attendance...
              </span>
            ) : (
              '📋 Mark Attendance'
            )}
          </button>
        </form>
      </div>

      {result && (
        <div
          className={`card border-2 text-center animate-fade-in ${
            result.success
              ? 'border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20'
              : 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20'
          }`}
        >
          <div className="text-4xl mb-2">{result.success ? '✅' : '❌'}</div>
          <p className={`font-semibold ${result.success ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>
            {result.message}
          </p>
        </div>
      )}

      <div className="card bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800">
        <h4 className="font-semibold text-yellow-800 dark:text-yellow-300 mb-2">How it works</h4>
        <ol className="text-sm text-yellow-700 dark:text-yellow-400 space-y-1 list-decimal list-inside">
          <li>Faculty starts an attendance session and displays the QR code</li>
          <li>Open the camera scanner and point it at the QR code</li>
          <li>Attendance is marked automatically when the code is read</li>
          <li>Each QR code expires in 30 seconds — scan quickly!</li>
        </ol>
      </div>
    </div>
  );
}
