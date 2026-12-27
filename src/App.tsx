import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  FileUp,
  Loader2,
  MoreHorizontal,
  RotateCcw,
  Search,
  ShieldCheck,
  Square,
  Undo2,
} from 'lucide-react';
import { LegalModal, type LegalTopic } from './components/LegalModal';
import { ServiceRow } from './components/ServiceRow';
import { SignoffLogo } from './components/SignoffLogo';
import { getDeleteRedirectUrl } from './data/services';
import { buildGmailSearchUrl, generateDemoMboxFile, scanMboxFile } from './lib/mbox';
import type { DiscoveredService, ScanProgress, TimelineFilter, TriageStatus } from './types';

const BATCH_SIZE = 20;

type SortOption = 'oldest' | 'newest' | 'emails' | 'name';
type GuideProvider = 'gmail' | 'apple' | 'outlook';

interface HistoryEntry {
  id: string;
  prevStatus: TriageStatus;
}

export function App() {
  const [services, setServices] = useState<DiscoveredService[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [isDemo, setIsDemo] = useState(false);

  const [activeTab, setActiveTab] = useState<'login' | 'junk'>('login');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('oldest');
  const [timeline, setTimeline] = useState<TimelineFilter>({ preset: 'all' });
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const [selectedJunkIds, setSelectedJunkIds] = useState<Set<string>>(new Set());
  const [isDragging, setIsDragging] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [guideTab, setGuideTab] = useState<GuideProvider>('gmail');
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [legalTopic, setLegalTopic] = useState<LegalTopic>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [progress, setProgress] = useState<ScanProgress>({
    bytesRead: 0,
    totalBytes: 0,
    emailsParsed: 0,
    isScanning: false,
    isComplete: false,
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const startScan = useCallback(async (file: File, demo = false) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsDemo(demo);
    setServices([]);
    setHistory([]);
    setSelectedJunkIds(new Set());
    setVisibleCount(BATCH_SIZE);
    setSearchQuery('');
    setActiveTab('login');
    setProgress({
      bytesRead: 0,
      totalBytes: file.size,
      emailsParsed: 0,
      isScanning: true,
      isComplete: false,
      fileName: file.name,
    });

    try {
      const results = await scanMboxFile(file, controller.signal, (prog, list) => {
        setProgress(prog);
        setServices(list);
      });
      setServices(results);
      setSelectedJunkIds(new Set());
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        setProgress((p) => ({ ...p, isScanning: false }));
        return;
      }
      setProgress((p) => ({
        ...p,
        isScanning: false,
        error: err instanceof Error ? err.message : 'Failed to parse .mbox file',
      }));
    }
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) startScan(file, false);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) startScan(file, false);
  };

  const handleReset = () => {
    abortRef.current?.abort();
    setIsDemo(false);
    setServices([]);
    setHistory([]);
    setSelectedJunkIds(new Set());
    setProgress({
      bytesRead: 0,
      totalBytes: 0,
      emailsParsed: 0,
      isScanning: false,
      isComplete: false,
    });
  };

  const updateServiceStatus = useCallback(
    (id: string, nextStatus: TriageStatus) => {
      const target = services.find((s) => s.id === id);
      if (target && target.status !== nextStatus) {
        setHistory((h) => [...h, { id, prevStatus: target.status }]);
      }
      setServices((prev) => prev.map((s) => (s.id === id ? { ...s, status: nextStatus } : s)));
    },
    [services]
  );

  const handleKeep = useCallback(
    (id: string) => {
      updateServiceStatus(id, 'kept');
      setSelectedJunkIds((prev) => {
        if (!prev.has(id)) return prev;
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    },
    [updateServiceStatus]
  );

  const handleUnsure = useCallback(
    (id: string) => {
      const current = services.find((s) => s.id === id)?.status;
      updateServiceStatus(id, current === 'unsure' ? 'active' : 'unsure');
    },
    [services, updateServiceStatus]
  );

  const handleDeleteAccount = useCallback(
    (service: DiscoveredService) => {
      const targetUrl = getDeleteRedirectUrl(service);
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
      updateServiceStatus(service.id, 'deleted');
      setToast(
        service.deleteUrl
          ? `Opened ${service.name}'s deletion page`
          : `Searching Google for ${service.name}'s deletion page`
      );
    },
    [updateServiceStatus]
  );

  const handleMarkJunkTrashed = useCallback(
    (id: string) => {
      updateServiceStatus(id, 'deleted');
    },
    [updateServiceStatus]
  );

  const handleUndo = useCallback(() => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setServices((curr) =>
      curr.map((s) => (s.id === last.id ? { ...s, status: last.prevStatus } : s))
    );
  }, [history]);

  const toggleJunkSelect = useCallback((id: string) => {
    setSelectedJunkIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const timelineCutoff = useMemo(() => {
    const now = Date.now();
    if (timeline.preset === '1y') return now - 365 * 24 * 60 * 60 * 1000;
    if (timeline.preset === '5y') return now - 5 * 365 * 24 * 60 * 60 * 1000;
    return 0;
  }, [timeline]);

  const counts = useMemo(() => {
    let login = 0;
    let junk = 0;
    let loginReviewed = 0;
    let junkReviewed = 0;
    for (const s of services) {
      if (timelineCutoff && s.lastSeen < timelineCutoff) continue;
      if (s.category === 'login') {
        login += 1;
        if (s.status !== 'active') loginReviewed += 1;
      } else {
        junk += 1;
        if (s.status !== 'active') junkReviewed += 1;
      }
    }
    return { login, junk, loginReviewed, junkReviewed };
  }, [services, timelineCutoff]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = services.filter((s) => {
      if (s.category !== activeTab) return false;
      if (timelineCutoff && s.lastSeen < timelineCutoff) return false;
      if (q && !s.name.toLowerCase().includes(q) && !s.domain.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'oldest') return a.firstSeen - b.firstSeen;
      if (sortBy === 'newest') return b.firstSeen - a.firstSeen;
      if (sortBy === 'emails') return b.emailCount - a.emailCount;
      return a.name.localeCompare(b.name);
    });
  }, [services, activeTab, timelineCutoff, searchQuery, sortBy]);

  const visibleServices = useMemo(
    () => filteredServices.slice(0, visibleCount),
    [filteredServices, visibleCount]
  );

  const lastRowRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (observerRef.current) observerRef.current.disconnect();
      if (!node) return;
      observerRef.current = new IntersectionObserver((entries) => {
        if (entries[0]?.isIntersecting && visibleCount < filteredServices.length) {
          setVisibleCount((v) => v + BATCH_SIZE);
        }
      });
      observerRef.current.observe(node);
    },
    [visibleCount, filteredServices.length]
  );

  const selectedJunkEmails = useMemo(() => {
    const emails: string[] = [];
    for (const s of filteredServices) {
      if (s.category === 'junk' && selectedJunkIds.has(s.id)) {
        emails.push(...s.senderEmails);
      }
    }
    return emails;
  }, [filteredServices, selectedJunkIds]);

  const handleSelectAllJunk = () => {
    const visibleJunkIds = filteredServices.map((s) => s.id);
    const allSelected =
      visibleJunkIds.length > 0 && visibleJunkIds.every((id) => selectedJunkIds.has(id));
    if (allSelected) {
      setSelectedJunkIds(new Set());
    } else {
      setSelectedJunkIds(new Set(visibleJunkIds));
    }
  };

  const handleBulkGmailDelete = () => {
    if (selectedJunkEmails.length === 0) return;
    const url = buildGmailSearchUrl(selectedJunkEmails);
    window.open(url, '_blank', 'noopener,noreferrer');
    setToast('Opened Gmail search — select all & click Trash to delete');
  };

  const handleCopySenderAddresses = async () => {
    setShowMoreMenu(false);
    if (selectedJunkEmails.length === 0) return;
    const unique = Array.from(new Set(selectedJunkEmails));
    await navigator.clipboard.writeText(unique.join(', '));
    setToast(`Copied ${unique.length} sender addresses`);
  };

  const handleCopyGmailQuery = async () => {
    setShowMoreMenu(false);
    if (selectedJunkEmails.length === 0) return;
    const unique = Array.from(new Set(selectedJunkEmails));
    const query = `from:(${unique.join(' OR ')})`;
    await navigator.clipboard.writeText(query);
    setToast(`Copied Gmail search (${unique.length} senders)`);
  };

  const handleExportCsv = () => {
    const accounts = services.filter((s) => s.category === 'login');
    if (accounts.length === 0) return;
    const escape = (val: string) => {
      const safe = /^[=+\-@\t\r]/.test(val) ? `'${val}` : val;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const rows = [
      ['Service', 'Domain', 'Status', 'First Seen', 'Emails', 'Deletion URL'].join(','),
      ...accounts.map((s) =>
        [
          escape(s.name),
          escape(s.domain),
          escape(s.status),
          escape(new Date(s.firstSeen).toISOString().slice(0, 10)),
          String(s.emailCount),
          escape(getDeleteRedirectUrl(s)),
        ].join(',')
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'signoff-accounts.csv';
    a.click();
    URL.revokeObjectURL(url);
    setToast('Exported signoff-accounts.csv');
  };

  const hasSession = progress.isScanning || progress.isComplete || services.length > 0;
  const pct =
    progress.totalBytes > 0
      ? Math.min(100, Math.round((progress.bytesRead / progress.totalBytes) * 100))
      : 0;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navigation */}
      <header
        className="sticky top-0 z-20 border-b"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--border)',
        }}
      >
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center cursor-pointer text-left hover:opacity-80 transition-opacity"
            aria-label="signoff home"
          >
            <SignoffLogo />
          </button>

          {hasSession && (
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer inline-flex items-center gap-2 hover:bg-slate-50"
              style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              New Scan
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main
        className={`flex-1 max-w-4xl w-full mx-auto px-4 ${
          !hasSession ? 'pt-10 pb-8' : 'py-6'
        }`}
      >
        {!hasSession ? (
          <div className="space-y-6 max-w-2xl mx-auto w-full">
            {/* Hero */}
            <div className="text-center space-y-2">
              <h1
                className="text-2xl sm:text-3xl font-semibold tracking-tight"
                style={{ color: 'var(--text)' }}
              >
                Find the accounts you forgot.
              </h1>
              <p className="text-sm font-normal" style={{ color: 'var(--text-muted)' }}>
                Add your mail export to see where you&apos;ve signed up.
              </p>
            </div>

            {/* Compact Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-lg border-2 border-dashed p-6 text-center cursor-pointer transition-all ${
                isDragging
                  ? 'border-[#0066CC] bg-[#EAF3FF]'
                  : 'border-slate-300 bg-white hover:border-slate-400 card-elevated'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".mbox,.mbx,application/mbox"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center mx-auto mb-3">
                <FileUp className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
                Drop your{' '}
                <code className="font-mono text-xs px-1.5 py-0.5 rounded-lg bg-slate-100 text-slate-800 border border-slate-200">
                  .mbox
                </code>{' '}
                file here
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="px-6 py-2 rounded-lg text-sm font-semibold bg-[#0066CC] text-white hover:bg-[#0055AA] active:scale-[0.98] transition-all cursor-pointer"
                >
                  Choose File
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    startScan(generateDemoMboxFile(), true);
                  }}
                  className="px-4 py-2 rounded-lg text-sm font-semibold border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer"
                >
                  Try Demo Mailbox
                </button>
              </div>

              <p
                className="mt-4 text-xs font-normal inline-flex items-center gap-1.5"
                style={{ color: 'var(--text-muted)' }}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-slate-600" />
                Everything stays on your device
              </p>
            </div>

            {/* Collapsible Export Guide */}
            <div className="rounded-lg card-elevated overflow-hidden">
              <button
                type="button"
                onClick={() => setShowGuide((v) => !v)}
                className="w-full px-4 py-3 flex items-center justify-between text-left text-sm font-semibold cursor-pointer hover:bg-slate-50 transition-colors"
                style={{ color: 'var(--text)' }}
              >
                <span>How do I get this file?</span>
                {showGuide ? (
                  <ChevronDown className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                ) : (
                  <ChevronRight className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                )}
              </button>

              {showGuide && (
                <div className="px-4 pb-4 pt-2 border-t space-y-4" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex items-center gap-2">
                    {(
                      [
                        { id: 'gmail', label: 'Gmail' },
                        { id: 'apple', label: 'Apple Mail' },
                        { id: 'outlook', label: 'Outlook' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setGuideTab(tab.id)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          guideTab === tab.id
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {guideTab === 'gmail' && (
                    <div className="space-y-2 text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                      <p>
                        1. Open{' '}
                        <a
                          href="https://takeout.google.com/settings/takeout/custom/gmail"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#0066CC] hover:text-[#0055AA] font-semibold hover:underline inline-flex items-center gap-1"
                        >
                          Google Takeout
                          <ExternalLink className="w-3 h-3" />
                        </a>{' '}
                        and make sure only <strong>Mail</strong> is selected.
                      </p>
                      <p>
                        2. <strong>Speed it up:</strong> Click <strong>All Mail data included</strong> and pick just{' '}
                        <strong>Category Updates</strong> &amp; <strong>Promotions</strong> (or <strong>Inbox</strong>) instead
                        of all mail—this usually finishes in a few minutes instead of hours or days.
                      </p>
                      <p>
                        3. Unzip the download and drop the <code className="font-mono">.mbox</code> file above.{' '}
                        <span className="italic">
                          (Want every archived email too? Leave All Mail checked—Google will email you when it&apos;s ready.)
                        </span>
                      </p>
                    </div>
                  )}

                  {guideTab === 'apple' && (
                    <div className="space-y-2 text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                      <p>1. Open the <strong>Mail</strong> app on your Mac and select your inbox or archive.</p>
                      <p>
                        2. In the menu bar, click <strong>Mailbox → Export Mailbox…</strong> and save it.
                      </p>
                      <p>3. Drop the exported <code className="font-mono">.mbox</code> file above.</p>
                    </div>
                  )}

                  {guideTab === 'outlook' && (
                    <div className="space-y-2 text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                      <p>
                        1. On Mac, drag a folder from Outlook to your Desktop to create an <code className="font-mono">.mbox</code> file.
                      </p>
                      <p>
                        2. On Windows, export your mail or connect via Thunderbird to save as <code className="font-mono">.mbox</code>.
                      </p>
                      <p>3. Drop the <code className="font-mono">.mbox</code> file above.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Results Headline */}
            <div className="rounded-lg card-elevated p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-2xl font-semibold tracking-tight tabular-nums" style={{ color: 'var(--text)' }}>
                      {activeTab === 'login'
                        ? progress.isScanning
                          ? `Scanning… ${counts.login} ${counts.login === 1 ? 'account' : 'accounts'} found`
                          : `${counts.login} ${counts.login === 1 ? 'account' : 'accounts'} found`
                        : progress.isScanning
                          ? `Scanning… ${counts.junk} ${counts.junk === 1 ? 'sender' : 'senders'} found`
                          : `${counts.junk} ${counts.junk === 1 ? 'sender' : 'senders'} found`}
                    </h1>
                    {isDemo && (
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200">
                        Sample data
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-normal mt-1 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    From {progress.emailsParsed.toLocaleString()}{' '}
                    {progress.emailsParsed === 1 ? 'email' : 'emails'} in{' '}
                    <span className="font-semibold">{progress.fileName || 'mailbox'}</span>
                  </p>
                </div>

                {progress.isScanning ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
                    <button
                      type="button"
                      onClick={() => abortRef.current?.abort()}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Square className="w-3 h-3 fill-current" />
                      Stop
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-normal tabular-nums mr-2" style={{ color: 'var(--text-muted)' }}>
                      {activeTab === 'login'
                        ? `${counts.loginReviewed} of ${counts.login} reviewed`
                        : `${counts.junkReviewed} of ${counts.junk} reviewed`}
                    </span>
                    <button
                      type="button"
                      disabled={history.length === 0}
                      onClick={handleUndo}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-40 inline-flex items-center gap-1.5"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      Undo
                    </button>
                    {counts.login > 0 && (
                      <button
                        type="button"
                        onClick={handleExportCsv}
                        title="Download your account review list as CSV"
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export CSV
                      </button>
                    )}
                  </div>
                )}
              </div>

              {progress.isScanning ? (
                <div className="mt-4 h-1.5 w-full rounded-lg overflow-hidden bg-slate-200">
                  <div
                    className="h-full bg-[#0066CC] transition-all duration-150"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              ) : (
                (activeTab === 'login' ? counts.login : counts.junk) > 0 && (
                  <div className="mt-4 h-1 w-full rounded-lg overflow-hidden bg-slate-100">
                    <div
                      className="h-full bg-[#0066CC] transition-all duration-300"
                      style={{
                        width: `${
                          activeTab === 'login'
                            ? Math.round((counts.loginReviewed / Math.max(1, counts.login)) * 100)
                            : Math.round((counts.junkReviewed / Math.max(1, counts.junk)) * 100)
                        }%`,
                      }}
                    />
                  </div>
                )
              )}

              {progress.error && (
                <p className="mt-2 text-xs text-slate-800 font-semibold">{progress.error}</p>
              )}
            </div>

            {/* Tabs + Search + Sort + Timeline */}
            <div className="rounded-lg card-elevated overflow-hidden">
              <div
                className="p-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                style={{ borderColor: 'var(--border)' }}
              >
                {/* Tabs */}
                <div
                  className="inline-flex items-center gap-1 p-1 rounded-lg border"
                  style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)' }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('login');
                      setVisibleCount(BATCH_SIZE);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      activeTab === 'login'
                        ? 'bg-white text-slate-900 border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Accounts ({counts.login})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('junk');
                      setVisibleCount(BATCH_SIZE);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      activeTab === 'junk'
                        ? 'bg-white text-slate-900 border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Ads &amp; Spam ({counts.junk})
                  </button>
                </div>

                {/* Search + Sort + Timeline (shown only for longer lists) */}
                {counts[activeTab] > 8 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 sm:w-44">
                      <Search
                        className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2"
                        style={{ color: 'var(--text-muted)' }}
                      />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Filter services…"
                        className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs border outline-none focus:border-slate-400"
                        style={{
                          backgroundColor: 'var(--surface-muted)',
                          borderColor: 'var(--border)',
                          color: 'var(--text)',
                        }}
                      />
                    </div>

                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      aria-label="Sort results"
                      className="px-2.5 py-1.5 rounded-lg text-xs font-normal border outline-none cursor-pointer"
                      style={{
                        backgroundColor: 'var(--surface-muted)',
                        borderColor: 'var(--border)',
                        color: 'var(--text)',
                      }}
                    >
                      <option value="oldest">Oldest first</option>
                      <option value="newest">Newest first</option>
                      <option value="emails">Most emails</option>
                      <option value="name">Name (A–Z)</option>
                    </select>

                    <select
                      value={timeline.preset}
                      onChange={(e) =>
                        setTimeline({ preset: e.target.value as TimelineFilter['preset'] })
                      }
                      aria-label="Filter by first seen date"
                      className="px-2.5 py-1.5 rounded-lg text-xs font-normal border outline-none cursor-pointer"
                      style={{
                        backgroundColor: 'var(--surface-muted)',
                        borderColor: 'var(--border)',
                        color: 'var(--text)',
                      }}
                    >
                      <option value="all">First seen: any time</option>
                      <option value="1y">First seen: past year</option>
                      <option value="5y">First seen: past 5 years</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Bulk Junk Cleanup Bar */}
              {activeTab === 'junk' && filteredServices.length > 0 && (
                <div
                  className="px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 relative"
                  style={{
                    backgroundColor: 'var(--surface-muted)',
                    borderColor: 'var(--border)',
                  }}
                >
                  <button
                    type="button"
                    onClick={handleSelectAllJunk}
                    className="text-xs font-semibold inline-flex items-center gap-2 cursor-pointer hover:underline"
                    style={{ color: 'var(--text)' }}
                  >
                    <CheckSquare className="w-3.5 h-3.5 text-[#0066CC]" />
                    {filteredServices.every((s) => selectedJunkIds.has(s.id))
                      ? 'Deselect all'
                      : `Select all (${filteredServices.length})`}
                  </button>

                  <div className="flex items-center gap-2 relative">
                    <button
                      type="button"
                      disabled={selectedJunkEmails.length === 0}
                      onClick={handleBulkGmailDelete}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0066CC] text-white hover:bg-[#0055AA] transition-colors cursor-pointer disabled:opacity-40 inline-flex items-center gap-1.5"
                    >
                      <Search className="w-3.5 h-3.5" />
                      {selectedJunkIds.size > 0
                        ? `Review ${selectedJunkIds.size} in Gmail…`
                        : 'Review in Gmail…'}
                    </button>

                    <button
                      type="button"
                      disabled={selectedJunkEmails.length === 0}
                      onClick={() => setShowMoreMenu((v) => !v)}
                      aria-label="More search options"
                      aria-expanded={showMoreMenu}
                      className="p-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-40 bg-white hover:bg-slate-50"
                      style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>

                    {showMoreMenu && (
                      <div
                        className="absolute right-0 top-full mt-1 w-48 rounded-lg border bg-white py-1 z-30"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <button
                          type="button"
                          onClick={handleCopyGmailQuery}
                          className="w-full px-3 py-2 text-left text-xs font-normal text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Copy Gmail search
                        </button>
                        <button
                          type="button"
                          onClick={handleCopySenderAddresses}
                          className="w-full px-3 py-2 text-left text-xs font-normal text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Copy sender addresses (Apple Mail / Outlook)
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Results List */}
              {visibleServices.length > 0 ? (
                <div>
                  {visibleServices.map((service, idx) => (
                    <ServiceRow
                      key={service.id}
                      service={service}
                      selected={selectedJunkIds.has(service.id)}
                      onToggleSelect={toggleJunkSelect}
                      observerRef={idx === visibleServices.length - 1 ? lastRowRef : undefined}
                      onKeep={handleKeep}
                      onUnsure={handleUnsure}
                      onDeleteAccount={handleDeleteAccount}
                      onMarkJunkTrashed={handleMarkJunkTrashed}
                    />
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-sm font-normal" style={{ color: 'var(--text-muted)' }}>
                  {progress.isScanning
                    ? 'Scanning your mailbox…'
                    : activeTab === 'login'
                      ? 'No accounts found matching your filter.'
                      : 'No ads or spam senders found matching your filter.'}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Footer with Legal & Attribution Links */}
      <footer className="border-t py-4 px-4" style={{ borderColor: 'var(--border)' }}>
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
          <span>signoff · 100% client-side mailbox scanner</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setLegalTopic('privacy')}
              className="hover:text-slate-900 hover:underline cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setLegalTopic('terms')}
              className="hover:text-slate-900 hover:underline cursor-pointer"
            >
              Terms of Use
            </button>
            <button
              type="button"
              onClick={() => setLegalTopic('attributions')}
              className="hover:text-slate-900 hover:underline cursor-pointer"
            >
              Attributions
            </button>
          </div>
        </div>
      </footer>

      <LegalModal topic={legalTopic} onClose={() => setLegalTopic(null)} />

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-4 right-4 z-50 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
