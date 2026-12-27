import { useEffect } from 'react';
import { X } from 'lucide-react';

export type LegalTopic = 'privacy' | 'terms' | 'attributions' | null;

interface LegalModalProps {
  topic: LegalTopic;
  onClose: () => void;
}

export function LegalModal({ topic, onClose }: LegalModalProps) {
  useEffect(() => {
    if (!topic) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [topic, onClose]);

  if (!topic) return null;

  const titles: Record<Exclude<LegalTopic, null>, string> = {
    privacy: 'Privacy Policy',
    terms: 'Terms of Use',
    attributions: 'Open-Source Attributions',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div
        className="w-full max-w-lg rounded-lg card-elevated overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-6 py-4 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--border)' }}
        >
          <h2 id="legal-modal-title" className="text-base font-semibold" style={{ color: 'var(--text)' }}>
            {titles[topic]}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs leading-relaxed max-h-[70vh] overflow-y-auto" style={{ color: 'var(--text-muted)' }}>
          {topic === 'privacy' && (
            <>
              <p>
                <strong style={{ color: 'var(--text)' }}>100% Local Processing:</strong> When you choose or drop an{' '}
                <code className="font-mono">.mbox</code> file, signoff reads email headers directly inside your browser
                using the standard Web File API. Your mailbox file and email contents are never uploaded, transmitted, or
                stored on any server.
              </p>
              <p>
                <strong style={{ color: 'var(--text)' }}>No Accounts, Cookies, or Tracking:</strong> signoff does not
                require sign-in, does not set advertising or analytics cookies, and does not persist your scan results
                after you close or reset the tab.
              </p>
              <p>
                <strong style={{ color: 'var(--text)' }}>Third-Party Requests:</strong> To display service icons beside
                discovered domains, your browser requests favicons from Google&apos;s public favicon service using only
                the service&apos;s domain name (never your email address or message content). When you click{' '}
                <strong style={{ color: 'var(--text)' }}>Delete…</strong> or{' '}
                <strong style={{ color: 'var(--text)' }}>Find in Gmail</strong>, you are redirected to that external
                website in a new tab under its own privacy policy.
              </p>
            </>
          )}

          {topic === 'terms' && (
            <>
              <p>
                <strong style={{ color: 'var(--text)' }}>Provided &ldquo;As Is&rdquo;:</strong> signoff is a free,
                client-side utility provided &ldquo;as is&rdquo; without warranties of any kind. Mail header heuristics
                may miss some accounts or misclassify certain senders.
              </p>
              <p>
                <strong style={{ color: 'var(--text)' }}>Your Responsibility:</strong> Deleting an online account is
                often permanent and may erase data, purchases, or repositories. Always review the consequence notice and
                the destination service&apos;s terms before confirming account deletion on any third-party site.
              </p>
              <p>
                <strong style={{ color: 'var(--text)' }}>No Affiliation:</strong> signoff is not affiliated with,
                endorsed by, or sponsored by Google, Apple, Microsoft, or any service listed in scan results. All
                trademarks and service names belong to their respective owners.
              </p>
            </>
          )}

          {topic === 'attributions' && (
            <>
              <p>
                <strong style={{ color: 'var(--text)' }}>JustDeleteMe Directory (MIT License):</strong> Account deletion
                URLs, difficulty ratings, and instructions are sourced in part from{' '}
                <a
                  href="https://github.com/jdm-contrib/jdm"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0066CC] hover:underline font-semibold"
                >
                  jdm-contrib/jdm
                </a>
                .
              </p>
              <pre
                className="p-3 rounded-lg border text-[11px] whitespace-pre-wrap font-mono"
                style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)' }}
              >
                {`The MIT License (MIT)
Copyright (c) 2013-2020 Robb Lewis, The JDM Contrib Team, & various contributors

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`}
              </pre>
              <p>
                <strong style={{ color: 'var(--text)' }}>Icons:</strong> UI icons by{' '}
                <a
                  href="https://lucide.dev"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0066CC] hover:underline font-semibold"
                >
                  Lucide
                </a>{' '}
                (ISC License).
              </p>
            </>
          )}
        </div>

        <div
          className="px-6 py-3 border-t flex justify-end"
          style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)' }}
        >
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-[#0066CC] text-white hover:bg-[#0055AA] transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
