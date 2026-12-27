import { useState } from 'react';
import { AlertTriangle, Check, ChevronDown, ExternalLink, MailX, Search } from 'lucide-react';
import { buildGmailSearchUrl } from '../lib/mbox';
import type { DeleteDifficulty, DiscoveredService } from '../types';

interface ServiceRowProps {
  service: DiscoveredService;
  selected?: boolean;
  onToggleSelect?: (id: string) => void;
  observerRef?: (node: HTMLDivElement | null) => void;
  onKeep: (id: string) => void;
  onUnsure: (id: string) => void;
  onDeleteAccount: (service: DiscoveredService) => void;
  onMarkJunkTrashed: (id: string) => void;
}

function formatLoginDate(epochMs: number): string {
  return new Date(epochMs).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });
}

const DIFFICULTY_META: Record<DeleteDifficulty, { label: string; cls: string }> = {
  easy: {
    label: 'Easy · ~2 min',
    cls: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  medium: {
    label: 'Password needed',
    cls: 'bg-orange-50 text-orange-800 border-orange-200',
  },
  hard: {
    label: 'Email support',
    cls: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  impossible: {
    label: 'Cannot delete',
    cls: 'bg-slate-100 text-slate-700 border-slate-300',
  },
};

export function ServiceRow({
  service,
  selected = false,
  onToggleSelect,
  observerRef,
  onKeep,
  onUnsure,
  onDeleteAccount,
  onMarkJunkTrashed,
}: ServiceRowProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const isJunk = service.category === 'junk';
  const diffMeta = service.difficulty ? DIFFICULTY_META[service.difficulty] : null;
  const consequenceText =
    service.consequence ||
    `Opens ${service.name}'s deletion page, which may permanently erase your account data.`;

  return (
    <div
      ref={observerRef}
      className={`px-4 py-4 border-b last:border-b-0 transition-colors ${
        service.status === 'kept' ? 'bg-slate-50/60' : 'hover:bg-slate-50/80'
      }`}
      style={{
        backgroundColor: service.status === 'kept' ? undefined : 'var(--surface)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Left: Optional Checkbox + Logo + Name/Domain + Metadata */}
        <div className="flex items-center gap-4 min-w-0">
          {isJunk && onToggleSelect && (
            <button
              type="button"
              role="checkbox"
              aria-checked={selected}
              aria-label={`Select ${service.domain}`}
              onClick={() => onToggleSelect(service.id)}
              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                selected
                  ? 'bg-[#0066CC] border-[#0066CC] text-white'
                  : 'border-slate-300 hover:border-slate-500'
              }`}
            >
              {selected && <Check className="w-3 h-3 stroke-[3]" />}
            </button>
          )}

          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border overflow-hidden"
            style={{
              backgroundColor: 'var(--surface-muted)',
              borderColor: 'var(--border)',
            }}
          >
            {!imgFailed ? (
              <img
                src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(service.domain)}&sz=64`}
                alt={service.domain}
                className="w-4 h-4 object-contain"
                onError={() => setImgFailed(true)}
              />
            ) : (
              <span className="text-xs font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>
                {service.domain.slice(0, 2)}
              </span>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-sm truncate" style={{ color: 'var(--text)' }}>
                {service.name}
              </span>
              <span className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                {service.domain}
              </span>

              {!isJunk && diffMeta && (
                service.deleteNotes ? (
                  <button
                    type="button"
                    onClick={() => setShowNotes((v) => !v)}
                    aria-expanded={showNotes}
                    title="Show deletion details"
                    className={`text-xs px-2 py-0.5 rounded-lg border font-normal inline-flex items-center gap-1 cursor-pointer hover:opacity-85 transition-opacity ${diffMeta.cls}`}
                  >
                    {diffMeta.label}
                    <ChevronDown
                      className={`w-3 h-3 transition-transform ${showNotes ? 'rotate-180' : ''}`}
                    />
                  </button>
                ) : (
                  <span className={`text-xs px-2 py-0.5 rounded-lg border font-normal ${diffMeta.cls}`}>
                    {diffMeta.label}
                  </span>
                )
              )}
            </div>

            <p className="text-xs font-normal truncate mt-1 tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {service.description} · First seen {formatLoginDate(service.firstSeen)} ·{' '}
              {service.emailCount} {service.emailCount === 1 ? 'email' : 'emails'}
            </p>
          </div>
        </div>

        {/* Right: Actions */}
        {isJunk ? (
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              type="button"
              onClick={() => onKeep(service.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                service.status === 'kept'
                  ? 'bg-[#EAF3FF] border-[#0066CC] text-[#0055AA]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Keep
            </button>
            {service.unsubscribeUrl && (
              <a
                href={service.unsubscribeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5"
              >
                <MailX className="w-3.5 h-3.5" />
                Unsubscribe
              </a>
            )}
            <a
              href={buildGmailSearchUrl(service.senderEmails)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onMarkJunkTrashed(service.id)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5" />
              Find in Gmail
            </a>
          </div>
        ) : (
          <div
            className="inline-flex rounded-lg border overflow-hidden shrink-0 self-end sm:self-center"
            style={{ borderColor: 'var(--border)' }}
            role="group"
            aria-label={`Review ${service.name}`}
          >
            <button
              type="button"
              onClick={() => {
                setConfirmingDelete(false);
                onKeep(service.id);
              }}
              className={`px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer border-r ${
                service.status === 'kept'
                  ? 'bg-[#EAF3FF] text-[#0055AA]'
                  : 'bg-white text-slate-700 hover:bg-slate-50'
              }`}
              style={{ borderColor: 'var(--border)' }}
            >
              Keep
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmingDelete(false);
                onUnsure(service.id);
              }}
              className={`px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer border-r ${
                service.status === 'unsure'
                  ? 'bg-slate-200 text-slate-900'
                  : 'bg-white text-slate-700 hover:bg-slate-50'
              }`}
              style={{ borderColor: 'var(--border)' }}
            >
              Unsure
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDelete((v) => !v)}
              title={
                service.deleteUrl
                  ? `Opens ${service.name}'s deletion page`
                  : `Searches Google for ${service.name}'s deletion page`
              }
              className={`px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                service.status === 'deleted' || confirmingDelete
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {service.deleteUrl ? (
                <ExternalLink className="w-3.5 h-3.5" />
              ) : (
                <Search className="w-3.5 h-3.5" />
              )}
              {service.status === 'deleted' ? 'Opened' : 'Delete…'}
            </button>
          </div>
        )}
      </div>

      {/* Inline Consequence Warning before opening deletion page */}
      {confirmingDelete && !isJunk && (
        <div
          className="mt-3 p-3 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          style={{
            backgroundColor: 'var(--surface-muted)',
            borderColor: 'var(--border)',
          }}
        >
          <p className="text-xs font-normal flex items-center gap-2" style={{ color: 'var(--text)' }}>
            <AlertTriangle className="w-4 h-4 text-slate-700 shrink-0" />
            <span>{consequenceText}</span>
          </p>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              className="px-3 py-1 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmingDelete(false);
                onDeleteAccount(service);
              }}
              className="px-3 py-1 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Continue to {service.name}
            </button>
          </div>
        </div>
      )}

      {showNotes && service.deleteNotes && (
        <div
          className="text-xs font-normal px-3 py-2 rounded-lg border mt-2"
          style={{
            backgroundColor: 'var(--surface-muted)',
            borderColor: 'var(--border)',
            color: 'var(--text-muted)',
          }}
        >
          {service.deleteNotes}
        </div>
      )}
    </div>
  );
}
