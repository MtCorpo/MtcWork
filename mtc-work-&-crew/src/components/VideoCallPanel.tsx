import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneOff,
  PhoneCall,
  Users,
  AlertCircle,
} from 'lucide-react';

type CallPhase = 'IDLE' | 'CALLING' | 'RINGING' | 'CONNECTING' | 'CONNECTED';

interface RtcPeerPresence {
  peerId: string;
  name: string;
  joinedAt: string;
}

interface IncomingSignal {
  id: string;
  jobId: string;
  fromPeerId: string;
  fromName: string;
  toPeerId?: string;
  type: 'CALL_INVITE' | 'OFFER' | 'ANSWER' | 'ICE' | 'HANGUP' | 'REJECT';
  payload?: unknown;
  sentAt: string;
}

interface VideoCallPanelProps {
  jobId: string;
  partnerName: string;
  myDisplayName: string;
  isOpen: boolean;
  onRequestOpen: () => void;
  onClosePanel: () => void;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const VideoCallPanel: React.FC<VideoCallPanelProps> = ({
  jobId,
  partnerName,
  myDisplayName,
  isOpen,
  onRequestOpen,
  onClosePanel,
}) => {
  const [peerId] = useState(
    () => `peer_${Math.random().toString(36).slice(2, 10)}`
  );
  const [onlinePeers, setOnlinePeers] = useState<RtcPeerPresence[]>([]);
  const [phase, setPhase] = useState<CallPhase>('IDLE');
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [callMode, setCallMode] = useState<'VIDEO' | 'AUDIO'>('VIDEO');
  const [callerName, setCallerName] = useState<string>(partnerName);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remotePeerIdRef = useRef<string | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);

  const sendSignal = useCallback(
    async (
      type: IncomingSignal['type'],
      payload?: unknown,
      toPeerId?: string
    ): Promise<number> => {
      try {
        const res = await fetch(`/api/chat/${encodeURIComponent(jobId)}/rtc/signal`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fromPeerId: peerId,
            fromName: myDisplayName,
            toPeerId,
            type,
            payload,
          }),
        });
        if (!res.ok) return 0;
        const data = (await res.json()) as { delivered?: number };
        return Number(data.delivered || 0);
      } catch {
        return 0;
      }
    },
    [jobId, peerId, myDisplayName]
  );

  const cleanupMedia = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
    remotePeerIdRef.current = null;
    pendingIceRef.current = [];
    setElapsedSec(0);
    setPhase('IDLE');
  }, []);

  const ensureLocalMedia = useCallback(async (mode: 'VIDEO' | 'AUDIO') => {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Przeglądarka nie obsługuje połączeń audio/wideo.');
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: mode === 'VIDEO' ? { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } : false,
    });
    localStreamRef.current = stream;
    setMicEnabled(true);
    setCamEnabled(mode === 'VIDEO');
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = stream;
    }
    return stream;
  }, []);

  const createPeerConnection = useCallback(
    (stream: MediaStream, targetPeerId?: string) => {
      const pc = new RTCPeerConnection(RTC_CONFIG);
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          void sendSignal('ICE', ev.candidate.toJSON(), targetPeerId || remotePeerIdRef.current || undefined);
        }
      };

      pc.ontrack = (ev) => {
        const [remoteStream] = ev.streams;
        if (remoteVideoRef.current && remoteStream) {
          remoteVideoRef.current.srcObject = remoteStream;
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          setPhase('CONNECTED');
          setErrorText(null);
        } else if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          cleanupMedia();
        }
      };

      pcRef.current = pc;
      return pc;
    },
    [sendSignal, cleanupMedia]
  );

  const flushPendingIce = useCallback(async (pc: RTCPeerConnection) => {
    const queue = pendingIceRef.current.splice(0, pendingIceRef.current.length);
    for (const candidate of queue) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // Ignore stale ICE candidates
      }
    }
  }, []);

  // Live timer during CONNECTED call
  useEffect(() => {
    if (phase !== 'CONNECTED') return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  // Attach local stream whenever localVideoRef mounts
  useEffect(() => {
    if (isOpen && localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
  }, [isOpen, phase]);

  // Subscribe to SSE signaling stream
  useEffect(() => {
    const url = `/api/chat/${encodeURIComponent(jobId)}/rtc/stream?peerId=${encodeURIComponent(peerId)}&name=${encodeURIComponent(myDisplayName)}`;
    const es = new EventSource(url);

    es.addEventListener('presence', (ev) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data) as { peers?: RtcPeerPresence[] };
        const others = (data.peers || []).filter((p) => p.peerId !== peerId);
        setOnlinePeers(others);
      } catch {
        // Ignore malformed event
      }
    });

    es.addEventListener('signal', (ev) => {
      void (async () => {
        try {
          const msg = JSON.parse((ev as MessageEvent).data) as IncomingSignal;
          if (msg.fromPeerId === peerId) return;

          if (msg.type === 'CALL_INVITE') {
            const payload = msg.payload as { mode?: 'VIDEO' | 'AUDIO' } | undefined;
            remotePeerIdRef.current = msg.fromPeerId;
            setCallerName(msg.fromName || partnerName);
            setCallMode(payload?.mode === 'AUDIO' ? 'AUDIO' : 'VIDEO');
            setErrorText(null);
            setPhase('RINGING');
            onRequestOpen();
            return;
          }

          if (msg.type === 'OFFER') {
            remotePeerIdRef.current = msg.fromPeerId;
            setCallerName(msg.fromName || partnerName);
            const sdp = msg.payload as RTCSessionDescriptionInit;
            if (!pcRef.current) {
              const stream = localStreamRef.current || (await ensureLocalMedia(callMode));
              createPeerConnection(stream, msg.fromPeerId);
            }
            const pc = pcRef.current!;
            await pc.setRemoteDescription(new RTCSessionDescription(sdp));
            await flushPendingIce(pc);
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await sendSignal('ANSWER', answer, msg.fromPeerId);
            setPhase('CONNECTING');
            return;
          }

          if (msg.type === 'ANSWER') {
            const pc = pcRef.current;
            if (pc && msg.payload) {
              await pc.setRemoteDescription(new RTCSessionDescription(msg.payload as RTCSessionDescriptionInit));
              await flushPendingIce(pc);
              setPhase('CONNECTING');
            }
            return;
          }

          if (msg.type === 'ICE') {
            const candidate = msg.payload as RTCIceCandidateInit;
            const pc = pcRef.current;
            if (pc && pc.remoteDescription) {
              try {
                await pc.addIceCandidate(new RTCIceCandidate(candidate));
              } catch {
                // Ignore stale ICE
              }
            } else if (candidate) {
              pendingIceRef.current.push(candidate);
            }
            return;
          }

          if (msg.type === 'REJECT') {
            setErrorText(`${msg.fromName || partnerName} odrzucił(a) połączenie.`);
            cleanupMedia();
            return;
          }

          if (msg.type === 'HANGUP') {
            cleanupMedia();
          }
        } catch {
          setErrorText('Nie udało się nawiązać połączenia wideo.');
        }
      })();
    });

    return () => {
      es.close();
      cleanupMedia();
    };
  }, [jobId, peerId, myDisplayName, partnerName, callMode, onRequestOpen, ensureLocalMedia, createPeerConnection, flushPendingIce, sendSignal, cleanupMedia]);

  const startCall = async (mode: 'VIDEO' | 'AUDIO') => {
    setErrorText(null);
    setCallMode(mode);
    onRequestOpen();
    try {
      const stream = await ensureLocalMedia(mode);
      const targetPeer = onlinePeers[0]?.peerId;
      remotePeerIdRef.current = targetPeer || null;
      const pc = createPeerConnection(stream, targetPeer);
      setPhase('CALLING');

      const deliveredInvite = await sendSignal('CALL_INVITE', { mode }, targetPeer);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await sendSignal('OFFER', offer, targetPeer);

      if (deliveredInvite === 0) {
        setErrorText(
          `Wysłano zaproszenie. ${partnerName} nie ma jeszcze otwartego tego czatu na żywo — gdy dołączy, połączenie ruszy automatycznie.`
        );
      }
    } catch (err) {
      setErrorText(
        err instanceof Error
          ? err.message
          : 'Brak dostępu do kamery lub mikrofonu. Zezwól na dostęp w przeglądarce.'
      );
      cleanupMedia();
    }
  };

  const acceptIncomingCall = async () => {
    setErrorText(null);
    try {
      const stream = await ensureLocalMedia(callMode);
      if (!pcRef.current) {
        createPeerConnection(stream, remotePeerIdRef.current || undefined);
      }
      setPhase('CONNECTING');
    } catch (err) {
      setErrorText(
        err instanceof Error
          ? err.message
          : 'Brak dostępu do kamery/mikrofonu.'
      );
      await sendSignal('REJECT', undefined, remotePeerIdRef.current || undefined);
      cleanupMedia();
    }
  };

  const rejectIncomingCall = async () => {
    await sendSignal('REJECT', undefined, remotePeerIdRef.current || undefined);
    cleanupMedia();
    onClosePanel();
  };

  const hangUp = async () => {
    await sendSignal('HANGUP', undefined, remotePeerIdRef.current || undefined);
    cleanupMedia();
    onClosePanel();
  };

  const toggleMic = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !micEnabled;
    stream.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
    setMicEnabled(next);
  };

  const toggleCam = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !camEnabled;
    stream.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
    setCamEnabled(next);
  };

  if (!isOpen && phase !== 'RINGING') {
    return null;
  }

  return (
    <div className="bg-slate-950 text-white border-b border-slate-800 px-3 py-2.5 space-y-2 shrink-0">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              phase === 'CONNECTED'
                ? 'bg-emerald-400 animate-pulse'
                : phase === 'CALLING' || phase === 'RINGING' || phase === 'CONNECTING'
                  ? 'bg-amber-400 animate-pulse'
                  : onlinePeers.length > 0
                    ? 'bg-emerald-400'
                    : 'bg-slate-500'
            }`}
          />
          <div className="min-w-0">
            <div className="text-[11px] font-extrabold truncate">
              {phase === 'CONNECTED'
                ? `Rozmowa na żywo • ${formatDuration(elapsedSec)}`
                : phase === 'RINGING'
                  ? `Połączenie przychodzące: ${callerName}`
                  : phase === 'CALLING'
                    ? `Łączenie z: ${partnerName}...`
                    : phase === 'CONNECTING'
                      ? 'Nawiązywanie połączenia audio/wideo...'
                      : `Rozmowa na żywo (Wideo / Głos)`}
            </div>
            <div className="text-[9.5px] text-slate-400 flex items-center gap-1">
              <Users className="w-2.5 h-2.5" />
              <span>
                {onlinePeers.length > 0
                  ? `Online w pokoju: ${onlinePeers.length + 1} os.`
                  : 'Oczekiwanie na drugą stronę w tym czacie'}
              </span>
            </div>
          </div>
        </div>

        {phase === 'IDLE' && (
          <button
            type="button"
            onClick={onClosePanel}
            className="text-[10px] font-bold text-slate-300 hover:text-white px-2 py-1 rounded-lg bg-slate-800 cursor-pointer"
          >
            Zamknij
          </button>
        )}
      </div>

      {/* Video surfaces */}
      {(phase === 'CALLING' || phase === 'CONNECTING' || phase === 'CONNECTED') && (
        <div className="relative rounded-xl overflow-hidden bg-slate-900 border border-slate-800 h-44">
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
          {phase !== 'CONNECTED' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/70 text-center px-4">
              <Video className="w-7 h-7 text-sky-400 mb-1.5" />
              <div className="text-xs font-bold">
                {phase === 'CALLING' ? 'Dzwonimy...' : 'Łączenie strumienia wideo...'}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                {partnerName}
              </div>
            </div>
          )}
          {callMode === 'VIDEO' && (
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className="absolute bottom-2 right-2 w-24 h-28 object-cover rounded-lg border-2 border-white/40 bg-slate-800 shadow-lg"
            />
          )}
        </div>
      )}

      {errorText && (
        <div className="flex items-start gap-1.5 rounded-lg bg-amber-950/60 border border-amber-700/60 px-2.5 py-1.5 text-[10px] text-amber-200 leading-snug">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{errorText}</span>
        </div>
      )}

      {/* Controls */}
      {phase === 'IDLE' && (
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => void startCall('VIDEO')}
            className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Video className="w-3.5 h-3.5" />
            <span>Rozmowa wideo</span>
          </button>
          <button
            type="button"
            onClick={() => void startCall('AUDIO')}
            className="py-2 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>Rozmowa głosowa</span>
          </button>
        </div>
      )}

      {phase === 'RINGING' && (
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => void acceptIncomingCall()}
            className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>Odbierz</span>
          </button>
          <button
            type="button"
            onClick={() => void rejectIncomingCall()}
            className="py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <PhoneOff className="w-3.5 h-3.5" />
            <span>Odrzuć</span>
          </button>
        </div>
      )}

      {(phase === 'CALLING' || phase === 'CONNECTING' || phase === 'CONNECTED') && (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={toggleMic}
            aria-label={micEnabled ? 'Wycisz mikrofon' : 'Włącz mikrofon'}
            className={`p-2.5 rounded-full cursor-pointer ${
              micEnabled ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-amber-500 text-slate-950'
            }`}
          >
            {micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          </button>
          {callMode === 'VIDEO' && (
            <button
              type="button"
              onClick={toggleCam}
              aria-label={camEnabled ? 'Wyłącz kamerę' : 'Włącz kamerę'}
              className={`p-2.5 rounded-full cursor-pointer ${
                camEnabled ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-amber-500 text-slate-950'
              }`}
            >
              {camEnabled ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => void hangUp()}
            aria-label="Zakończ rozmowę"
            className="px-4 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <PhoneOff className="w-4 h-4" />
            <span>Rozłącz</span>
          </button>
        </div>
      )}
    </div>
  );
};
