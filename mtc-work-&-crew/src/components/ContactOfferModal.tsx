import React, { useState, useEffect } from 'react';
import { MessageSquare, Phone, Send, X } from 'lucide-react';
import { CREATOR_INFO, JobItem } from '../types/jobs';

interface ContactOfferModalProps {
  job: JobItem | null;
  initialNotice?: string | null;
  onClose: () => void;
  onSendMessage: (jobId: string, text: string) => void;
  onOpenFullChat: (job: JobItem) => void;
}

export const ContactOfferModal: React.FC<ContactOfferModalProps> = ({
  job,
  initialNotice,
  onClose,
  onSendMessage,
  onOpenFullChat,
}) => {
  const [messageText, setMessageText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setMessageText('');
    setFeedback(initialNotice || null);
  }, [job?.id, initialNotice]);

  if (!job) return null;

  const phoneDisplay = job.contactPhone || CREATOR_INFO.contactPhone;
  const phoneHref = `tel:${phoneDisplay.replace(/\s+/g, '')}`;

  const handleSend = () => {
    const trimmed = messageText.trim();
    if (!trimmed) {
      setFeedback('Wpisz treść wiadomości przed wysłaniem.');
      return;
    }
    onSendMessage(job.id, trimmed);
    setMessageText('');
    setFeedback(`Wiadomość wysłana do: ${job.counterpartyName}.`);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-offer-modal-title"
    >
      <div className="bg-white dark:bg-[#0e1729] border border-slate-200 dark:border-slate-700/70 rounded-t-2xl sm:rounded-2xl max-w-[410px] w-full p-4 space-y-3 shadow-2xl">
        <div className="flex items-start justify-between gap-2 border-b border-slate-200 dark:border-slate-700/70 pb-2.5">
          <div className="min-w-0">
            <h2
              id="contact-offer-modal-title"
              className="text-sm font-extrabold text-slate-900 dark:text-slate-50 truncate"
            >
              Kontakt: {job.counterpartyName}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
              Ogłoszenie: {job.title} ({job.city}) &bull; Tel.: {phoneDisplay}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij okno kontaktu"
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          <a
            href={phoneHref}
            className="w-full bg-[#10b981] hover:bg-emerald-600 text-white font-extrabold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 transition"
          >
            <Phone className="w-4 h-4 shrink-0" />
            <span>Zadzwoń do ogłoszeniodawcy</span>
          </a>

          <div className="space-y-1.5">
            <textarea
              rows={3}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Napisz krótką wiadomość w sprawie zlecenia..."
              className="w-full bg-slate-50 dark:bg-[#152238] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0ea5e9]"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleSend}
                className="bg-slate-100 dark:bg-[#1c2c47] hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-bold text-[11px] py-2 px-2.5 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Wyślij wiadomość</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFullChat(job);
                }}
                className="bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold text-[11px] py-2 px-2.5 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Czat i stawka</span>
              </button>
            </div>
          </div>
        </div>

        {feedback && (
          <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-xl px-3 py-2 text-[11px] font-semibold leading-snug">
            {feedback}
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full bg-slate-100 dark:bg-[#152238] hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs py-2 rounded-xl transition cursor-pointer"
        >
          Zamknij
        </button>
      </div>
    </div>
  );
};
