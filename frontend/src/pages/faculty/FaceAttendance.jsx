import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Webcam from 'react-webcam';
import toast from 'react-hot-toast';
import { attendanceAPI, facultyAPI, qrAPI } from '../../api/endpoints';
import { formatTime } from '../../utils/helpers';

const CAPTURE_INTERVAL_MS = 3000;

const TAB_CONFIG = {
  face: { label: '🎯 Face Recognition', key: 'face' },
  qr: { label: '📱 QR Code', key: 'qr' },
  manual: { label: '📝 Manual', key: 'manual' },
};

export default function FaceAttendance() {
  const { id: sessionId } = useParams();
  const navigate = useNavigate();
  const webcamRef = useRef(null);
  const intervalRef = useRef(null);
  const qrGeneratingRef = useRef(false);

  const [session, setSession] = useState(null);
  const [isActive, setIsActive] = useState(false);
  const [markedStudents, setMarkedStudents] = useState([]);
  const [classStudents, setClassStudents] = useState([]);
  const [lastResult, setLastResult] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [qrData, setQrData] = useState(null);
  const [qrTimer, setQrTimer] = useState(0);
  const [activeTab, setActiveTab] = useState('face');
  const [markingStudent, setMarkingStudent] = useState(null);

  const method = session?.attendanceMethod || 'face';
  const availableTabs = method === 'manual'
    ? [TAB_CONFIG.manual]
    : method === 'qr'
    ? [TAB_CONFIG.qr]
    : [TAB_CONFIG.face, TAB_CONFIG.qr];

  const refreshRoster = useCallback(async () => {
    try {
      const res = await attendanceAPI.getSessionStatus(sessionId);
      setMarkedStudents(res.data.data.records);
    } catch {
      // Ignore polling errors
    }
  }, [sessionId]);

  useEffect(() => {
    const fetchSession = async () => {
      try {
        const res = await facultyAPI.getSessionRecords(sessionId);
        const sessionData = res.data.data.session;
        setSession(sessionData);
        setMarkedStudents(res.data.data.records || []);
        setActiveTab(sessionData.attendanceMethod === 'qr' ? 'qr' : sessionData.attendanceMethod === 'manual' ? 'manual' : 'face');
        if (sessionData.status === 'active') setIsActive(true);

        if (sessionData.attendanceMethod === 'manual' && sessionData.class?._id) {
          const studentsRes = await facultyAPI.searchStudents({ class: sessionData.class._id, limit: 200 });
          setClassStudents(studentsRes.data.data || []);
        }
      } catch {
        toast.error('Session not found');
        navigate('/faculty/sessions');
      }
    };
    fetchSession();
    return () => clearInterval(intervalRef.current);
  }, [sessionId, navigate]);

  useEffect(() => {
    if (!isActive) return;
    refreshRoster();
    const pollInterval = setInterval(refreshRoster, 5000);
    return () => clearInterval(pollInterval);
  }, [isActive, refreshRoster]);

  const beginCapture = useCallback(() => {
    clearInterval(intervalRef.current);
    intervalRef.current = setInterval(async () => {
      if (!webcamRef.current || processing) return;
      const imageData = webcamRef.current.getScreenshot();
      if (!imageData) return;

      setProcessing(true);
      try {
        const res = await attendanceAPI.markByFace({ sessionId, imageData });
        const data = res.data;
        if (data.data?.recognized && !data.data?.alreadyMarked) {
          setLastResult({ recognized: true, message: data.message });
          toast.success(data.message);
          refreshRoster();
        } else if (data.data?.alreadyMarked) {
          setLastResult({ recognized: true, message: data.message, alreadyMarked: true });
        } else {
          setLastResult({ recognized: false, message: data.message });
        }
      } catch {
        // Silent fail on individual frame errors
      } finally {
        setProcessing(false);
      }
    }, CAPTURE_INTERVAL_MS);
  }, [sessionId, processing, refreshRoster]);

  const generateQR = useCallback(async () => {
    if (qrGeneratingRef.current) return;
    qrGeneratingRef.current = true;
    try {
      const res = await qrAPI.generate(sessionId);
      setQrData(res.data.data);
      setQrTimer(res.data.data.validSeconds || 30);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate QR');
    } finally {
      qrGeneratingRef.current = false;
    }
  }, [sessionId]);

  const startSession = async () => {
    try {
      await facultyAPI.startSession(sessionId);
      setIsActive(true);
      if (method === 'face') {
        toast.success('Session started — face recognition active');
        beginCapture();
      } else if (method === 'qr') {
        toast.success('Session started — generating QR code');
        setActiveTab('qr');
        await generateQR();
      } else {
        toast.success('Session started — mark students manually');
        setActiveTab('manual');
        if (session?.class?._id) {
          const studentsRes = await facultyAPI.searchStudents({ class: session.class._id, limit: 200 });
          setClassStudents(studentsRes.data.data || []);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start session');
    }
  };

  const stopSession = async () => {
    clearInterval(intervalRef.current);
    try {
      await facultyAPI.stopSession(sessionId);
      setIsActive(false);
      setQrData(null);
      setQrTimer(0);
      toast.success('Session completed — absent students marked automatically');
      navigate('/faculty/sessions');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to stop session');
    }
  };

  const markStudent = async (studentId, status) => {
    setMarkingStudent(studentId);
    try {
      await attendanceAPI.markManually({ sessionId, studentId, status });
      toast.success(`Marked ${status}`);
      refreshRoster();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to mark attendance');
    } finally {
      setMarkingStudent(null);
    }
  };

  // Auto-generate QR when switching to QR tab on an active session
  useEffect(() => {
    if (isActive && activeTab === 'qr' && !qrData) {
      generateQR();
    }
  }, [isActive, activeTab, qrData, generateQR]);

  // QR countdown + auto-rotate when expired
  useEffect(() => {
    if (qrTimer <= 0) return;
    const timer = setInterval(() => {
      setQrTimer((prev) => {
        if (prev <= 1) {
          if (isActive && activeTab === 'qr') generateQR();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [qrTimer, isActive, activeTab, generateQR]);

  if (!session) return null;

  const getStudentStatus = (studentId) => {
    const record = markedStudents.find((r) => r.student?._id === studentId);
    return record?.status || null;
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="card flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            {session.subject?.name} — {session.class?.name}
          </h2>
          <p className="text-gray-500 text-sm">
            {new Date(session.date).toLocaleDateString()} • {method.toUpperCase()} attendance
          </p>
        </div>
        <div className="flex items-center gap-3">
          {!isActive ? (
            <button onClick={startSession} className="btn-primary">
              ▶ Start Attendance
            </button>
          ) : (
            <button onClick={stopSession} className="btn-danger">
              ⏹ Stop Session
            </button>
          )}
          {isActive && (
            <span className="flex items-center gap-2 text-sm text-green-600 font-medium">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              Active
            </span>
          )}
        </div>
      </div>

      {availableTabs.length > 1 && (
        <div className="flex gap-2">
          {availableTabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                activeTab === tab.key
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card">
          {activeTab === 'face' && (
            <>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Live Camera Feed</h3>
              <div className="rounded-xl overflow-hidden bg-black relative">
                <Webcam
                  ref={webcamRef}
                  audio={false}
                  screenshotFormat="image/jpeg"
                  className="w-full"
                  videoConstraints={{ facingMode: 'user', width: 640, height: 480 }}
                />
                {processing && (
                  <div className="absolute top-3 right-3 bg-blue-600 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                    <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
                    Scanning
                  </div>
                )}
              </div>
              {lastResult && (
                <div className={`mt-3 p-3 rounded-xl text-sm ${
                  lastResult.recognized
                    ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400'
                    : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                }`}>
                  {lastResult.recognized ? '✅' : '👁'} {lastResult.message}
                </div>
              )}
              {!isActive && (
                <div className="mt-3 p-3 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-400 rounded-xl text-sm text-center">
                  Click &quot;Start Attendance&quot; to begin face scanning
                </div>
              )}
            </>
          )}

          {activeTab === 'qr' && (
            <>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-3">QR Code</h3>
              {!isActive ? (
                <p className="text-gray-400 text-sm text-center py-10">Start the session to generate QR codes</p>
              ) : (
                <div className="text-center">
                  {qrData ? (
                    <>
                      <img
                        src={qrData.imageDataUrl}
                        alt="Attendance QR Code"
                        className={`mx-auto rounded-xl border border-gray-200 dark:border-gray-700 mb-3 transition-opacity ${
                          qrTimer <= 0 ? 'opacity-40' : 'opacity-100'
                        }`}
                      />
                      <div className={`text-2xl font-bold mb-2 ${qrTimer > 10 ? 'text-green-600' : 'text-red-500'}`}>
                        {qrTimer}s
                      </div>
                      <p className="text-xs text-gray-400">
                        {qrTimer > 0 ? 'QR auto-refreshes when timer reaches 0' : 'Refreshing QR...'}
                      </p>
                      {qrData.code && (
                        <p className="text-xs text-gray-500 mt-2 font-mono">Code: SAT:{qrData.code}</p>
                      )}
                    </>
                  ) : (
                    <div className="py-10">
                      <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                      <p className="text-gray-400 text-sm">Generating QR code...</p>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {activeTab === 'manual' && (
            <>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Manual Attendance</h3>
              {!isActive ? (
                <p className="text-gray-400 text-sm text-center py-10">Start the session to mark students</p>
              ) : classStudents.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-10">No students found in this class</p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {classStudents.map((student) => {
                    const status = getStudentStatus(student._id);
                    return (
                      <div key={student._id} className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl">
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{student.user?.name}</p>
                          <p className="text-xs text-gray-400">{student.rollNumber}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {status && <span className={`badge-${status}`}>{status}</span>}
                          <button
                            onClick={() => markStudent(student._id, 'present')}
                            disabled={markingStudent === student._id}
                            className="text-xs btn-primary py-1 px-2"
                          >
                            Present
                          </button>
                          <button
                            onClick={() => markStudent(student._id, 'absent')}
                            disabled={markingStudent === student._id}
                            className="text-xs btn-secondary py-1 px-2"
                          >
                            Absent
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        <div className="card">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
            Attendance Roster
            <span className="ml-2 text-sm text-gray-400 font-normal">
              ({markedStudents.filter((r) => r.status === 'present').length} present)
            </span>
          </h3>
          {markedStudents.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-8">No students marked yet</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {markedStudents.map((r) => (
                <div key={r._id} className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{r.student?.user?.name || 'Unknown'}</p>
                    <p className="text-xs text-gray-400">{r.student?.rollNumber} • {r.markedBy}</p>
                  </div>
                  <div className="text-right">
                    <span className={`badge-${r.status}`}>{r.status}</span>
                    <p className="text-xs text-gray-400 mt-0.5">{formatTime(r.markedAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
