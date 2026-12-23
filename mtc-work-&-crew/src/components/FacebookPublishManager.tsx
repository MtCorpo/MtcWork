import React, { useState } from 'react';
import { Check, Copy, ExternalLink, Plus, Share2, Trash2 } from 'lucide-react';
import {
  FacebookAutoPublishTarget,
  FacebookPublishedPost,
  MTCWORK_FACEBOOK_PAGE_URL,
} from '../types/jobs';

interface FacebookPublishManagerProps {
  targets: FacebookAutoPublishTarget[];
  autoPublishEnabled: boolean;
  publishedPosts: FacebookPublishedPost[];
  graphApiConfigured: boolean;
  onToggleAutoPublish: () => void;
  onToggleTarget: (targetId: string) => void;
  onAddGroupTarget: (payload: { name: string; url: string }) => void;
  onRemoveTarget: (targetId: string) => void;
}

export const FacebookPublishManager: React.FC<FacebookPublishManagerProps> = ({
  targets,
  autoPublishEnabled,
  publishedPosts,
  graphApiConfigured,
  onToggleAutoPublish,
  onToggleTarget,
  onAddGroupTarget,
  onRemoveTarget,
}) => {
  const [groupName, setGroupName] = useState('');
  const [groupUrl, setGroupUrl] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleAddGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim() || !groupUrl.trim()) return;
    onAddGroupTarget({
      name: groupName.trim(),
      url: groupUrl.trim(),
    });
    setGroupName('');
    setGroupUrl('');
  };

  const handleCopyPost = async (post: FacebookPublishedPost) => {
    try {
      await navigator.clipboard.writeText(post.messageText);
      setCopiedId(post.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === post.id ? null : prev));
      }, 2000);
    } catch {
      // Clipboard blocked in iframe fallback ignored
    }
  };

  return (
    <section className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3 space-y-3 text-xs shadow-2xs">
      {/* Header + Page Link */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-[#1877F2] text-white flex items-center justify-center shrink-0">
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0z" />
            </svg>
          </span>
          <div className="min-w-0">
            <h2 className="font-extrabold text-slate-900 dark:text-slate-50 truncate">
              Auto-publikacja Facebook (MTCwork &amp; Grupy)
            </h2>
            <a
              href={MTCWORK_FACEBOOK_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10.5px] font-bold text-[#1877F2] dark:text-sky-400 hover:underline inline-flex items-center gap-1"
            >
              <span>facebook.com/MTCwork</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleAutoPublish}
          className={`px-2.5 py-1 rounded-lg font-extrabold text-[10.5px] shrink-0 cursor-pointer transition ${
            autoPublishEnabled
              ? 'bg-[#1877F2] text-white'
              : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          {autoPublishEnabled ? 'AUTO WŁĄCZONE' : 'WYŁĄCZONE'}
        </button>
      </div>

      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
        {graphApiConfigured
          ? 'Połączono z Meta Graph API: każda nowa oferta pracy jest automatycznie publikowana na profilu MTC WORK oraz kierowana do wybranych grup społecznościowych.'
          : 'Każda nowa oferta automatycznie generuje gotowy post w kolejce publikacji dla profilu MTC WORK oraz wybranych grup społecznościowych.'}
      </p>

      {/* Targets: Profile + Groups */}
      <div className="space-y-1.5">
        <div className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
          Profil i grupy społecznościowe ({targets.filter((t) => t.enabled).length}/{targets.length} aktywne)
        </div>
        {targets.map((target) => (
          <div
            key={target.id}
            className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5"
          >
            <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
              <input
                type="checkbox"
                checked={target.enabled}
                onChange={() => onToggleTarget(target.id)}
                className="accent-[#1877F2] shrink-0"
              />
              <div className="min-w-0">
                <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                  {target.name}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {target.kind === 'PAGE' ? 'Profil MTCwork' : 'Grupa FB'} &bull; {target.url}
                </div>
              </div>
            </label>

            <div className="flex items-center gap-1 shrink-0">
              <a
                href={target.url}
                target="_blank"
                rel="noopener noreferrer"
                title="Otwórz na Facebooku"
                className="p-1.5 rounded-md text-[#1877F2] dark:text-sky-400 hover:bg-slate-200/70 dark:hover:bg-slate-800"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              {target.kind === 'GROUP' && target.id.startsWith('custom-') && (
                <button
                  type="button"
                  onClick={() => onRemoveTarget(target.id)}
                  aria-label="Usuń grupę"
                  className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Add FB Social Group */}
      <form onSubmit={handleAddGroup} className="grid grid-cols-1 gap-1.5 pt-1">
        <div className="grid grid-cols-2 gap-1.5">
          <input
            type="text"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder="Nazwa grupy FB (np. Praca Małopolska)"
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1877F2]"
          />
          <input
            type="url"
            value={groupUrl}
            onChange={(e) => setGroupUrl(e.target.value)}
            placeholder="https://www.facebook.com/groups/..."
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1877F2]"
          />
        </div>
        <button
          type="submit"
          className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-[11px] py-1.5 rounded-lg inline-flex items-center justify-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 text-[#1877F2]" />
          <span>Dodaj grupę Facebook MTC WORK</span>
        </button>
      </form>

      {/* Published Outbox Posts */}
      {publishedPosts.length > 0 && (
        <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-700/70">
          <div className="text-[10.5px] font-extrabold text-slate-700 dark:text-slate-200">
            Ostatnie automatyczne publikacje ({publishedPosts.length})
          </div>
          <div className="space-y-1.5 max-h-44 overflow-y-auto">
            {publishedPosts.slice(0, 6).map((post) => {
              const sharerHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                MTCWORK_FACEBOOK_PAGE_URL
              )}&quote=${encodeURIComponent(post.messageText)}`;

              return (
                <div
                  key={post.id}
                  className="bg-sky-50/70 dark:bg-slate-900/70 border border-sky-200 dark:border-slate-700 rounded-lg p-2 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                        {post.jobTitle} ({post.city})
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {post.priceLabel} &bull; Cele: {post.targets.length}
                      </div>
                    </div>
                    <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-[#1877F2]/15 text-[#1877F2] dark:text-sky-300 shrink-0">
                      {post.targets.some((tg) => tg.status === 'PUBLISHED_API')
                        ? 'OPUBLIKOWANO API'
                        : 'GOTOWY POST FB'}
                    </span>
                  </div>

                  <p className="text-[10.5px] text-slate-700 dark:text-slate-300 whitespace-pre-line bg-white/80 dark:bg-slate-950/60 rounded p-1.5 border border-slate-200/70 dark:border-slate-800">
                    {post.messageText}
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleCopyPost(post)}
                      className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-bold text-[10px] px-2 py-1 rounded inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId === post.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>Skopiowano treść</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Kopiuj post</span>
                        </>
                      )}
                    </button>
                    <a
                      href={sharerHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-[10px] px-2.5 py-1 rounded inline-flex items-center gap-1"
                    >
                      <Share2 className="w-3 h-3" />
                      <span>Udostępnij w grupie FB</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
