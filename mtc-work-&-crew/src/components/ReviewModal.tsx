import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  MessageSquareText,
  Star,
  Users,
  X,
} from 'lucide-react';
import {
  CURRENT_USER_NAME,
  JobItem,
  ReviewItem,
  ReviewPartyRole,
} from '../types/jobs';
import {
  MAX_REVIEW_COMMENT_LENGTH,
  RATING_LABELS,
  getRoleLabelForReview,
} from '../lib/ratings';

interface ReviewModalProps {
  job: JobItem | null;
  currentUserName?: string;
  existingReviews: ReviewItem[];
  onClose: () => void;
  onSubmitReview: (review: Omit<ReviewItem, 'id' | 'createdAt'>) => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({
  job,
  currentUserName = CURRENT_USER_NAME,
  existingReviews,
  onClose,
  onSubmitReview,
}) => {
  const defaultRole: ReviewPartyRole = job?.isUserPosted
    ? 'CLIENT_TO_WORKER'
    : 'WORKER_TO_CLIENT';

  const [partyRole, setPartyRole] = useState<ReviewPartyRole>(defaultRole);
  const [rating, setRating] = useState<number>(5);
  const [hoveredRating, setHoveredRating] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [justSubmitted, setJustSubmitted] = useState(false);

  useEffect(() => {
    if (job) {
      setPartyRole(job.isUserPosted ? 'CLIENT_TO_WORKER' : 'WORKER_TO_CLIENT');
      setRating(5);
      setHoveredRating(0);
      setComment('');
      setErrorMsg(null);
      setJustSubmitted(false);
    }
  }, [job?.id, job?.isUserPosted]);

  if (!job) return null;

  const jobReviews = existingReviews.filter((r) => r.jobId === job.id);
  const alreadyReviewedThisRole = jobReviews.find((r) => r.partyRole === partyRole);

  const authorName =
    partyRole === 'WORKER_TO_CLIENT'
      ? job.isUserPosted
        ? job.counterpartyName
        : currentUserName
      : job.isUserPosted
        ? currentUserName
        : job.counterpartyName;

  const targetName =
    partyRole === 'WORKER_TO_CLIENT'
      ? job.isUserPosted
        ? currentUserName
        : job.counterpartyName
      : job.isUserPosted
        ? job.counterpartyName
        : currentUserName;

  const displayedRating = hoveredRating || rating;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmed = comment.trim();
    if (trimmed.length === 0) {
      setErrorMsg('Wpisz krótki komentarz o współpracy przed wysłaniem oceny.');
      return;
    }
    if (trimmed.length > MAX_REVIEW_COMMENT_LENGTH) {
      setErrorMsg(`Komentarz może mieć maksymalnie ${MAX_REVIEW_COMMENT_LENGTH} znaków.`);
      return;
    }
    const clampedRating = Math.min(5, Math.max(1, Math.round(rating)));

    onSubmitReview({
      jobId: job.id,
      jobTitle: job.title,
      partyRole,
      authorName,
      targetName,
      rating: clampedRating,
      comment: trimmed,
    });
    setComment('');
    setJustSubmitted(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
    >
      <div className="bg-white dark:bg-[#111827] rounded-t-2xl sm:rounded-2xl max-w-[440px] w-full max-h-[88vh] overflow-y-auto p-4 space-y-3.5 text-xs text-slate-700 dark:text-slate-200 shadow-2xl border border-transparent dark:border-[#283548]">
        <div className="flex items-start justify-between gap-2 border-b border-slate-200 dark:border-[#283548] pb-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 id="review-modal-title" className="font-extrabold text-sm text-slate-900 dark:text-slate-50">
                Ocena i opinia po zleceniu
              </h3>
              {job.status === 'COMPLETED' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[9.5px] font-extrabold">
                  <CheckCircle2 className="w-2.5 h-2.5" />
                  Zakończone
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
              {job.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij"
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Party Switcher so both Worker & Client can leave ratings */}
        <div className="bg-slate-100 dark:bg-[#1e293b] p-1 rounded-xl grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => {
              setPartyRole('WORKER_TO_CLIENT');
              setErrorMsg(null);
              setJustSubmitted(false);
            }}
            className={`py-2 px-2 rounded-lg text-[10.5px] font-bold transition cursor-pointer inline-flex items-center justify-center gap-1 ${
              partyRole === 'WORKER_TO_CLIENT'
                ? 'bg-white dark:bg-[#0284c7] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Briefcase className="w-3 h-3 shrink-0" />
            <span>Oceń Zleceniodawcę</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPartyRole('CLIENT_TO_WORKER');
              setErrorMsg(null);
              setJustSubmitted(false);
            }}
            className={`py-2 px-2 rounded-lg text-[10.5px] font-bold transition cursor-pointer inline-flex items-center justify-center gap-1 ${
              partyRole === 'CLIENT_TO_WORKER'
                ? 'bg-white dark:bg-[#0284c7] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Users className="w-3 h-3 shrink-0" />
            <span>Oceń Wykonawcę</span>
          </button>
        </div>

        <div className="bg-slate-50 dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl px-3 py-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold">
              Oceniana strona ({getRoleLabelForReview(partyRole)})
            </div>
            <div className="font-bold text-slate-900 dark:text-slate-50 text-xs truncate">
              {targetName}
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold">
              Autor opinii
            </div>
            <div className="font-semibold text-slate-700 dark:text-slate-300 text-[11px]">
              {authorName}
            </div>
          </div>
        </div>

        {alreadyReviewedThisRole ? (
          <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-xl p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 font-bold text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {justSubmitted ? 'Dziękujemy! Opinia została zapisana' : 'Opinia już wystawiona'}
              </span>
              <span className="inline-flex items-center gap-0.5 font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-3.5 h-3.5 ${
                      i < alreadyReviewedThisRole.rating
                        ? 'fill-amber-400 text-amber-500'
                        : 'text-slate-300 dark:text-slate-600'
                    }`}
                  />
                ))}
                <span className="ml-1 text-slate-900 dark:text-slate-100">
                  {alreadyReviewedThisRole.rating}/5
                </span>
              </span>
            </div>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              &ldquo;{alreadyReviewedThisRole.comment}&rdquo;
            </p>
            <div className="text-[10px] text-emerald-700/80 dark:text-emerald-300/80">
              Średnia ocena profilu została zaktualizowana. Możesz teraz zamknąć okno lub ocenić drugą stronę.
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3" noValidate>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                  Wybierz ocenę (1&ndash;5 gwiazdek)
                </span>
                <span className="text-[11px] font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
                  {displayedRating} / 5 &bull; {RATING_LABELS[displayedRating]}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= displayedRating;
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoveredRating(star)}
                      onMouseLeave={() => setHoveredRating(0)}
                      onClick={() => setRating(star)}
                      aria-label={`Oceń na ${star} z 5 gwiazdek (${RATING_LABELS[star]})`}
                      className={`flex-1 min-h-[42px] rounded-xl border flex items-center justify-center transition cursor-pointer ${
                        active
                          ? 'border-amber-400/80 bg-amber-50 dark:bg-amber-950/35'
                          : 'border-slate-200 dark:border-slate-700 hover:border-amber-300 bg-white dark:bg-[#1e293b]'
                      }`}
                    >
                      <Star
                        className={`w-5 h-5 transition ${
                          active
                            ? 'fill-amber-400 text-amber-500 scale-105'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="review-comment"
                  className="block text-[11px] font-bold text-slate-800 dark:text-slate-200"
                >
                  Komentarz o współpracy
                </label>
                <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
                  {comment.length} / {MAX_REVIEW_COMMENT_LENGTH}
                </span>
              </div>
              <textarea
                id="review-comment"
                rows={3}
                maxLength={MAX_REVIEW_COMMENT_LENGTH}
                value={comment}
                onChange={(e) => {
                  setComment(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Opisz punktualność, jakość pracy, komunikację i rozliczenie..."
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
              />
              {errorMsg && (
                <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 mt-1">
                  {errorMsg}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs py-2.5 rounded-xl transition cursor-pointer"
            >
              OPUBLIKUJ OCENĘ I OPINIĘ
            </button>
          </form>
        )}

        {jobReviews.length > 0 && (
          <div className="pt-2 border-t border-slate-200 dark:border-[#283548] space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-800 dark:text-slate-200">
              <MessageSquareText className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
              <span>Opinie dla tego zlecenia ({jobReviews.length})</span>
            </div>
            {jobReviews.map((rev) => {
              const isWorkerRating = rev.partyRole === 'CLIENT_TO_WORKER';
              return (
                <div
                  key={rev.id}
                  className="bg-slate-50 dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-2.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-bold text-slate-900 dark:text-slate-100 text-[11px] truncate">
                        {rev.authorName} &rarr; {rev.targetName}
                      </span>
                      <span
                        className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded shrink-0 ${
                          isWorkerRating
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                        }`}
                      >
                        {isWorkerRating ? 'Wykonawca' : 'Zleceniodawca'}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-bold text-[11px] tabular-nums shrink-0">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                      {rev.rating}.0
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-snug">
                    {rev.comment}
                  </p>
                  <div className="text-[9.5px] text-slate-400">{rev.createdAt}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
