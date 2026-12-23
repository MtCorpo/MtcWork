import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Send,
  Camera,
  BadgeDollarSign,
  CheckCircle2,
  Star,
  MapPin,
  ArrowLeft,
  Check,
  RefreshCw,
  ZoomIn,
  CalendarClock,
  Clock,
  Wallet,
  Video,
} from 'lucide-react';
import { ChatMessage, ChatThread, JobItem } from '../types/jobs';
import { VideoCallPanel } from './VideoCallPanel';

interface ChatNegotiationModalProps {
  job: JobItem | null;
  thread: ChatThread | null;
  partnerAvgRating: string;
  partnerReviewCount: number;
  onClose: () => void;
  onSendMessage: (
    jobId: string,
    payload: {
      text?: string;
      imageUrl?: string;
      imageCaption?: string;
      proposalAmountPln?: number;
      proposalNote?: string;
      timingLabel?: string;
      timingNote?: string;
    }
  ) => void;
  onAcceptProposal: (jobId: string, messageId: string, amountPln: number) => void;
  onFinalizeBasePrice: (jobId: string, amountPln: number) => void;
  onAcceptTimingProposal: (jobId: string, messageId: string, timingLabel: string) => void;
  onFinalizeTiming: (jobId: string, timingLabel: string) => void;
  onMarkCompleted: (jobId: string) => void;
  onOpenReview: (job: JobItem) => void;
  onOpenProfile: (name: string, role: string) => void;
  onOpenSettle?: (job: JobItem, agreedAmountPln: number) => void;
  myDisplayName?: string;
  onOpenTerms?: () => void;
}

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Nie udało się odczytać pliku'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Nieprawidłowy format obrazu'));
      img.onload = () => {
        const maxDim = 560;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

const TIMING_PRESETS = [
  'Dziś 15:00–20:00',
  'Dziś noc 21:00–05:00',
  'Jutro 08:00–16:00',
  'Weekend (do ustalenia)',
];

export const ChatNegotiationModal: React.FC<ChatNegotiationModalProps> = ({
  job,
  thread,
  partnerAvgRating,
  partnerReviewCount,
  onClose,
  onSendMessage,
  onAcceptProposal,
  onFinalizeBasePrice,
  onAcceptTimingProposal,
  onFinalizeTiming,
  onMarkCompleted,
  onOpenReview,
  onOpenProfile,
  onOpenSettle,
  myDisplayName = 'Użytkownik MTC',
  onOpenTerms,
}) => {
  const [messageText, setMessageText] = useState('');
  const [showProposalForm, setShowProposalForm] = useState(false);
  const [showTimingForm, setShowTimingForm] = useState(false);
  const [showVideoCall, setShowVideoCall] = useState(false);
  const [proposalAmount, setProposalAmount] = useState('');
  const [proposalNote, setProposalNote] = useState('');
  const [timingLabel, setTimingLabel] = useState('');
  const [timingNote, setTimingNote] = useState('');
  const [pendingImage, setPendingImage] = useState<{ url: string; name: string } | null>(null);
  const [imageCaption, setImageCaption] = useState('');
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (job) {
      setProposalAmount(String(job.finalizedAmountPln ?? job.baseAmountPln));
      setTimingLabel(thread?.agreedTimingLabel || job.whenLabel || 'Dziś po 16:00');
    }
  }, [job?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [thread?.messages.length]);

  if (!job || !thread) return null;

  const isPriceFinalized = thread.negotiationStatus === 'FINALIZED';
  const isTimingFinalized = thread.timingStatus === 'FINALIZED';
  const currentPrice = thread.agreedAmountPln ?? job.baseAmountPln;
  const currentTiming = thread.agreedTimingLabel || job.whenLabel || 'Do ustalenia';

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      setPendingImage({ url: compressed, name: file.name });
    } catch {
      // Fallback ignored cleanly
    } finally {
      e.target.value = '';
    }
  };

  const handleSendTextOrPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim() && !pendingImage) return;

    onSendMessage(job.id, {
      text: messageText.trim() || undefined,
      imageUrl: pendingImage?.url,
      imageCaption: pendingImage ? imageCaption.trim() || 'Zdjęcie miejsca pracy' : undefined,
    });

    setMessageText('');
    setPendingImage(null);
    setImageCaption('');
  };

  const handleSubmitProposal = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(proposalAmount);
    if (!Number.isFinite(numeric) || numeric <= 0) return;

    onSendMessage(job.id, {
      proposalAmountPln: Math.round(numeric),
      proposalNote: proposalNote.trim() || undefined,
    });

    setProposalNote('');
    setShowProposalForm(false);
  };

  const handleSubmitTiming = (e: React.FormEvent) => {
    e.preventDefault();
    if (!timingLabel.trim()) return;

    onSendMessage(job.id, {
      timingLabel: timingLabel.trim(),
      timingNote: timingNote.trim() || undefined,
    });

    setTimingNote('');
    setShowTimingForm(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chat-header-title"
    >
      <div className="w-full max-w-[430px] h-full bg-white dark:bg-[#111827] flex flex-col shadow-2xl border-x border-slate-200 dark:border-[#283548]">
        {/* Chat Header */}
        <header className="bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-[#283548] px-3 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Powrót do zleceń"
              className="min-w-[38px] min-h-[38px] rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2
                  id="chat-header-title"
                  className="font-extrabold text-xs text-slate-900 dark:text-slate-50 truncate"
                >
                  {job.title}
                </h2>
              </div>
              <div className="flex items-center gap-1.5 text-[10.5px] text-slate-600 dark:text-slate-400 truncate">
                <button
                  type="button"
                  onClick={() => onOpenProfile(job.counterpartyName, job.counterpartyRole)}
                  className="font-bold text-blue-700 dark:text-sky-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>{job.counterpartyName}</span>
                  <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 tabular-nums">
                    <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500" />
                    {partnerAvgRating} ({partnerReviewCount})
                  </span>
                </button>
                <span>&bull;</span>
                <span className="inline-flex items-center gap-0.5 truncate">
                  <MapPin className="w-2.5 h-2.5 shrink-0" />
                  {job.city}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setShowVideoCall((prev) => !prev)}
              aria-label="Rozmowa wideo na żywo"
              className={`text-[10px] font-extrabold px-2 py-1.5 rounded-lg inline-flex items-center gap-1 cursor-pointer transition ${
                showVideoCall
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#0284c7] hover:bg-[#0369a1] text-white'
              }`}
            >
              <Video className="w-3 h-3" />
              <span>Wideo</span>
            </button>
            {job.status === 'ACCEPTED' && (
              <button
                type="button"
                onClick={() => onMarkCompleted(job.id)}
                className="text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 px-2 py-1.5 rounded-lg cursor-pointer"
              >
                Zakończ
              </button>
            )}
            {(job.status === 'ACCEPTED' || job.status === 'COMPLETED' || job.isUserPosted) && (
              <button
                type="button"
                onClick={() => onOpenReview(job)}
                className="text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 px-1.5 py-1.5 rounded-lg inline-flex items-center gap-0.5 cursor-pointer"
              >
                <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
              </button>
            )}
            {onOpenSettle && (
              <button
                type="button"
                onClick={() => onOpenSettle(job, currentPrice)}
                className="text-[10px] font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white px-2 py-1.5 rounded-lg inline-flex items-center gap-1 cursor-pointer"
              >
                <Wallet className="w-3 h-3" />
                <span>Rozlicz</span>
              </button>
            )}
          </div>
        </header>

        {/* Live WebRTC Video / Audio Call Panel */}
        <VideoCallPanel
          jobId={job.id}
          partnerName={job.counterpartyName}
          myDisplayName={myDisplayName}
          isOpen={showVideoCall}
          onRequestOpen={() => setShowVideoCall(true)}
          onClosePanel={() => setShowVideoCall(false)}
        />

        {/* Pinned Negotiation, Price & Timings Finalization Bar */}
        <div
          className={`px-3 py-2.5 border-b shrink-0 space-y-2 ${
            isPriceFinalized && isTimingFinalized
              ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60'
              : 'bg-slate-50 dark:bg-[#1e293b] border-slate-200 dark:border-[#283548]'
          }`}
        >
          {/* Price Row */}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                {isPriceFinalized ? 'Uzgodniona stawka' : 'Negocjacja stawki'}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span
                  className={`text-sm font-extrabold tabular-nums ${
                    isPriceFinalized
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-900 dark:text-slate-50'
                  }`}
                >
                  {currentPrice} ZŁ
                </span>
                {isPriceFinalized ? (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-3 h-3" />
                    Cena OK
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                    (bazowo: {job.baseAmountPln} zł)
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowProposalForm((prev) => !prev);
                  setShowTimingForm(false);
                }}
                className="text-[10.5px] font-bold bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600 px-2 py-1.5 rounded-lg inline-flex items-center gap-1 cursor-pointer"
              >
                <BadgeDollarSign className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                <span>Cena</span>
              </button>
              {!isPriceFinalized && (
                <button
                  type="button"
                  onClick={() => onFinalizeBasePrice(job.id, currentPrice)}
                  className="text-[10.5px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white px-2 py-1.5 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3 h-3" />
                  <span>Zatwierdź</span>
                </button>
              )}
            </div>
          </div>

          {/* Timing Row */}
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/80 dark:border-slate-700/70">
            <div className="min-w-0">
              <div className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1">
                <Clock className="w-3 h-3 text-amber-500 shrink-0" />
                <span>{isTimingFinalized ? 'Finalny termin realizacji' : 'Termin i godziny'}</span>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span
                  className={`text-xs font-extrabold truncate ${
                    isTimingFinalized
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-900 dark:text-slate-50'
                  }`}
                >
                  {currentTiming}
                </span>
                {isTimingFinalized && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                    <CheckCircle2 className="w-3 h-3" />
                    Ustalony
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowTimingForm((prev) => !prev);
                  setShowProposalForm(false);
                }}
                className="text-[10.5px] font-bold bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600 px-2 py-1.5 rounded-lg inline-flex items-center gap-1 cursor-pointer"
              >
                <CalendarClock className="w-3.5 h-3.5 text-amber-500" />
                <span>Termin</span>
              </button>
              {!isTimingFinalized && (
                <button
                  type="button"
                  onClick={() => onFinalizeTiming(job.id, currentTiming)}
                  className="text-[10.5px] font-bold bg-[#0284c7] hover:bg-[#0369a1] text-white px-2 py-1.5 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3 h-3" />
                  <span>Potwierdź</span>
                </button>
              )}
            </div>
          </div>

          {/* Price Proposal Form */}
          {showProposalForm && (
            <form
              onSubmit={handleSubmitProposal}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 space-y-2 shadow-xs"
            >
              <div className="flex items-center gap-2">
                <div className="relative w-28 shrink-0">
                  <input
                    type="number"
                    min="1"
                    required
                    value={proposalAmount}
                    onChange={(e) => setProposalAmount(e.target.value)}
                    placeholder="Kwota"
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg pl-2.5 pr-7 py-1.5 text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:border-blue-600"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    zł
                  </span>
                </div>
                <input
                  type="text"
                  value={proposalNote}
                  onChange={(e) => setProposalNote(e.target.value)}
                  placeholder="Komentarz (np. z materiałem, dojazd)..."
                  className="flex-1 min-w-0 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                />
              </div>
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowProposalForm(false)}
                  className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  className="text-[11px] font-bold bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded-lg cursor-pointer"
                >
                  Wyślij propozycję ceny
                </button>
              </div>
            </form>
          )}

          {/* Timing Proposal Form */}
          {showTimingForm && (
            <form
              onSubmit={handleSubmitTiming}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 space-y-2 shadow-xs"
            >
              <div className="flex flex-wrap gap-1">
                {TIMING_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTimingLabel(preset)}
                    className={`text-[10px] font-bold px-2 py-1 rounded-md border cursor-pointer ${
                      timingLabel === preset
                        ? 'bg-amber-400 text-slate-950 border-amber-400'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                type="text"
                required
                maxLength={80}
                value={timingLabel}
                onChange={(e) => setTimingLabel(e.target.value)}
                placeholder="Wpisz termin (np. Piątek 16:30–20:00)..."
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
              />
              <input
                type="text"
                maxLength={180}
                value={timingNote}
                onChange={(e) => setTimingNote(e.target.value)}
                placeholder="Szczegóły dojazdu / wejścia (opcjonalnie)..."
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
              />
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowTimingForm(false)}
                  className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  className="text-[11px] font-bold bg-amber-500 hover:bg-amber-600 text-slate-950 px-3 py-1 rounded-lg cursor-pointer"
                >
                  Wyślij propozycję terminu
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Messages Thread */}
        <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5 bg-slate-50/50 dark:bg-[#070b14]">
          {thread.messages.map((msg: ChatMessage) => {
            if (msg.sender === 'SYSTEM') {
              return (
                <div key={msg.id} className="flex justify-center">
                  <div className="bg-slate-100 dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] text-slate-600 dark:text-slate-300 text-[10.5px] font-medium px-3 py-1 rounded-full text-center max-w-[90%]">
                    {msg.text}
                  </div>
                </div>
              );
            }

            const isMe = msg.sender === 'ME';

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mb-0.5 px-1">
                  {msg.senderName} &bull; {msg.timestamp}
                </div>

                {/* Price Proposal Card */}
                {msg.proposal ? (
                  <div
                    className={`max-w-[85%] rounded-2xl p-3 border shadow-2xs space-y-2 ${
                      msg.proposal.status === 'ACCEPTED'
                        ? 'bg-emerald-50 border-emerald-300 text-slate-900'
                        : isMe
                          ? 'bg-blue-50 border-blue-200 text-slate-900'
                          : 'bg-white border-amber-300 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[10.5px] font-bold text-slate-600">
                        Propozycja ceny
                      </span>
                      <span
                        className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded ${
                          msg.proposal.status === 'ACCEPTED'
                            ? 'bg-emerald-600 text-white'
                            : msg.proposal.status === 'COUNTERED'
                              ? 'bg-slate-200 text-slate-700'
                              : 'bg-amber-400 text-slate-950'
                        }`}
                      >
                        {msg.proposal.status === 'ACCEPTED'
                          ? 'Zaakceptowana'
                          : msg.proposal.status === 'COUNTERED'
                            ? 'Zastąpiona'
                            : 'Oczekuje'}
                      </span>
                    </div>
                    <div className="text-base font-extrabold text-slate-950 tabular-nums">
                      {msg.proposal.amountPln} ZŁ
                    </div>
                    {msg.proposal.note && (
                      <p className="text-[11px] text-slate-700">{msg.proposal.note}</p>
                    )}

                    {msg.proposal.status === 'PENDING' && !isMe && (
                      <div className="flex items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            onAcceptProposal(job.id, msg.id, msg.proposal!.amountPln)
                          }
                          className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold py-1.5 px-2.5 rounded-lg inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Akceptuj cenę</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProposalAmount(String(msg.proposal!.amountPln));
                            setShowProposalForm(true);
                          }}
                          className="bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-[11px] font-bold py-1.5 px-2.5 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Kontroferta</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : msg.timingProposal ? (
                  /* Timing Proposal Card */
                  <div
                    className={`max-w-[85%] rounded-2xl p-3 border shadow-2xs space-y-2 ${
                      msg.timingProposal.status === 'ACCEPTED'
                        ? 'bg-emerald-50 border-emerald-300 text-slate-900'
                        : isMe
                          ? 'bg-sky-50 border-sky-200 text-slate-900'
                          : 'bg-white border-amber-300 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[10.5px] font-bold text-slate-600 inline-flex items-center gap-1">
                        <CalendarClock className="w-3.5 h-3.5 text-amber-600" />
                        <span>Propozycja terminu</span>
                      </span>
                      <span
                        className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded ${
                          msg.timingProposal.status === 'ACCEPTED'
                            ? 'bg-emerald-600 text-white'
                            : msg.timingProposal.status === 'COUNTERED'
                              ? 'bg-slate-200 text-slate-700'
                              : 'bg-amber-400 text-slate-950'
                        }`}
                      >
                        {msg.timingProposal.status === 'ACCEPTED'
                          ? 'Zatwierdzony'
                          : msg.timingProposal.status === 'COUNTERED'
                            ? 'Zmieniony'
                            : 'Oczekuje'}
                      </span>
                    </div>
                    <div className="text-sm font-extrabold text-slate-950">
                      {msg.timingProposal.timingLabel}
                    </div>
                    {msg.timingProposal.note && (
                      <p className="text-[11px] text-slate-700">{msg.timingProposal.note}</p>
                    )}

                    {msg.timingProposal.status === 'PENDING' && !isMe && (
                      <div className="flex items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            onAcceptTimingProposal(job.id, msg.id, msg.timingProposal!.timingLabel)
                          }
                          className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold py-1.5 px-2.5 rounded-lg inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Akceptuj termin</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTimingLabel(msg.timingProposal!.timingLabel);
                            setShowTimingForm(true);
                          }}
                          className="bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-[11px] font-bold py-1.5 px-2.5 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Inny termin</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs space-y-1.5 shadow-2xs ${
                      isMe
                        ? 'bg-[#0284c7] text-white rounded-br-sm'
                        : 'bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] text-slate-900 dark:text-slate-100 rounded-bl-sm'
                    }`}
                  >
                    {msg.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setLightboxImage(msg.imageUrl!)}
                        className="relative block rounded-xl overflow-hidden border border-black/10 group cursor-pointer"
                      >
                        <img
                          src={msg.imageUrl}
                          alt={msg.imageCaption || 'Zdjęcie miejsca pracy'}
                          className="max-h-48 w-full object-cover"
                        />
                        <span className="absolute bottom-1.5 right-1.5 bg-black/60 text-white rounded-md p-1 opacity-90 group-hover:opacity-100">
                          <ZoomIn className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    )}
                    {msg.imageCaption && (
                      <div
                        className={`text-[11px] font-medium ${
                          isMe ? 'text-blue-100' : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {msg.imageCaption}
                      </div>
                    )}
                    {msg.text && <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>}
                  </div>
                )}
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Pending Photo Attachment Preview */}
        {pendingImage && (
          <div className="bg-blue-50/80 dark:bg-slate-800 border-t border-blue-200 dark:border-slate-700 px-3.5 py-2 flex items-center gap-2.5 shrink-0">
            <img
              src={pendingImage.url}
              alt="Podgląd załącznika"
              className="w-12 h-12 rounded-lg object-cover border border-blue-300 shrink-0"
            />
            <div className="flex-1 min-w-0 space-y-1">
              <div className="text-[10px] font-bold text-blue-900 dark:text-sky-200 truncate">
                Zdjęcie miejsca pracy: {pendingImage.name}
              </div>
              <input
                type="text"
                value={imageCaption}
                onChange={(e) => setImageCaption(e.target.value)}
                placeholder="Dodaj krótki opis zdjęcia..."
                className="w-full bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-600 rounded-lg px-2 py-1 text-[11px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setPendingImage(null);
                setImageCaption('');
              }}
              aria-label="Usuń załącznik"
              className="p-1 text-slate-500 dark:text-slate-300 hover:text-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Composer Bar */}
        <form
          onSubmit={handleSendTextOrPhoto}
          className="bg-white dark:bg-[#111827] border-t border-slate-200 dark:border-[#283548] px-3 py-2.5 flex items-center gap-2 shrink-0"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Wyślij zdjęcie miejsca pracy lub usterki"
            aria-label="Wyślij zdjęcie miejsca pracy"
            className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Camera className="w-4.5 h-4.5" />
          </button>

          <input
            type="text"
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            placeholder="Napisz wiadomość, ustal termin lub szczegóły..."
            className="flex-1 min-w-0 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
          />

          <button
            type="submit"
            disabled={!messageText.trim() && !pendingImage}
            aria-label="Wyślij wiadomość"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-[#0284c7] hover:bg-[#0369a1] disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white flex items-center justify-center shrink-0 transition cursor-pointer disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
        {onOpenTerms && (
          <div className="bg-slate-50 dark:bg-[#0b1220] border-t border-slate-200 dark:border-slate-800 px-3 py-1 flex items-center justify-between text-[9.5px] text-slate-500 dark:text-slate-400 shrink-0">
            <span>Bezpośrednie zlecenie (bez biur pracy i agencji)</span>
            <button
              type="button"
              onClick={onOpenTerms}
              className="font-bold text-[#0284c7] hover:underline cursor-pointer"
            >
              Regulamin zleceń
            </button>
          </div>
        )}
      </div>

      {/* Image Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[60] bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            aria-label="Zamknij podgląd zdjęcia"
            className="absolute top-4 right-4 bg-white/15 hover:bg-white/25 text-white p-2 rounded-full cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImage}
            alt="Powiększone zdjęcie miejsca pracy"
            className="max-w-full max-h-[85vh] rounded-xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};
