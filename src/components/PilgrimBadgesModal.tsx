import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { QRCodeSVG } from 'qrcode.react';
import JSZip from 'jszip';
import {
  X,
  Printer,
  Phone,
  AlertCircle,
  Sparkles,
  Search,
  Download,
  CheckSquare,
  Square,
  Compass,
  FolderArchive,
  Loader2,
  Luggage,
  IdCard,
} from 'lucide-react';
import { PassengerRegistration, Tour, DEFAULT_EMERGENCY_PHONES, normalizeEmergencyPhones } from '../types';
import { buildPilgrimQrPayload } from '../utils/qrPayload';
import { renderIdCardToPngBlob, CardPrintMode } from '../utils/renderIdCardPng';

interface PilgrimBadgesModalProps {
  isOpen: boolean;
  onClose: () => void;
  registrations: PassengerRegistration[];
  tour?: Tour | null;
  tours?: Tour[];
  tourName: string;
  initialMode?: CardPrintMode;
}

export const PilgrimBadgesModal: React.FC<PilgrimBadgesModalProps> = ({
  isOpen,
  onClose,
  registrations,
  tour,
  tours = [],
  tourName,
  initialMode = 'id_card',
}) => {
  const [selectedTourFilter, setSelectedTourFilter] = useState<string>(
    tourName && tourName !== 'All Tours' ? tourName : 'ALL'
  );
  const [selectedLeader, setSelectedLeader] = useState<string>('ALL');
  const [onlyBoarded, setOnlyBoarded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [badgeTheme, setBadgeTheme] = useState<'saffron' | 'royal' | 'gold'>('saffron');
  const [cardMode, setCardMode] = useState<CardPrintMode>(initialMode);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [singlePrintId, setSinglePrintId] = useState<string | null>(null);
  const [exportProgress, setExportProgress] = useState<{ current: number; total: number } | null>(null);

  // Sync tour filter & mode when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedTourFilter(tourName && tourName !== 'All Tours' ? tourName : 'ALL');
      setCardMode(initialMode);
      setSelectedIds(new Set());
      setSinglePrintId(null);
    }
  }, [isOpen, tourName, initialMode]);

  // Distinct tour names available in registrations
  const distinctTours = useMemo(() => {
    return Array.from(new Set(registrations.map(r => r.tourName).filter(Boolean))).sort();
  }, [registrations]);

  // Distinct leaders (scoped to selected tour if any)
  const distinctLeaders = useMemo(() => {
    const base =
      selectedTourFilter === 'ALL'
        ? registrations
        : registrations.filter(r => r.tourName === selectedTourFilter);
    return Array.from(new Set(base.map(r => r.leaderName || 'None')));
  }, [registrations, selectedTourFilter]);

  // Filter registrations for badges
  const badgePilgrims = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registrations.filter(r => {
      if (selectedTourFilter !== 'ALL' && r.tourName !== selectedTourFilter) return false;
      if (selectedLeader !== 'ALL' && (r.leaderName || 'None') !== selectedLeader) return false;
      if (onlyBoarded && !r.boarded) return false;
      if (q) {
        const hay = [
          r.fullName,
          r.registrationNumber,
          r.phoneNumber,
          r.pnrNumber || '',
          r.seatNumber || '',
          r.leaderName || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [registrations, selectedTourFilter, selectedLeader, onlyBoarded, searchQuery]);

  // Cards to actually render/print when printing
  const printablePilgrims = useMemo(() => {
    if (singlePrintId) {
      return badgePilgrims.filter(p => p.id === singlePrintId);
    }
    if (selectedIds.size > 0) {
      return badgePilgrims.filter(p => selectedIds.has(p.id));
    }
    return badgePilgrims;
  }, [badgePilgrims, selectedIds, singlePrintId]);

  const resolveTourObj = (pilgrimTourName: string): Tour | null => {
    if (tour && (tour.name || '').toLowerCase() === (pilgrimTourName || '').toLowerCase()) {
      return tour;
    }
    return (
      tours.find(t => (t.name || '').toLowerCase() === (pilgrimTourName || '').toLowerCase()) ||
      null
    );
  };

  const triggerPrint = (onlyId?: string) => {
    if (onlyId) {
      setSinglePrintId(onlyId);
    } else {
      setSinglePrintId(null);
    }
    document.body.classList.add('printing-badges');

    // Enforce A4 Portrait page size during badge printing so 2x4 cards of 94mm x 64mm fit cleanly (8 per page)
    let styleEl = document.getElementById('badges-page-size') as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'badges-page-size';
      styleEl.textContent = '@page { size: A4 portrait; margin: 6mm; }';
      document.head.appendChild(styleEl);
    }

    const cleanup = () => {
      document.body.classList.remove('printing-badges');
      const existingStyle = document.getElementById('badges-page-size');
      if (existingStyle) existingStyle.remove();
      setSinglePrintId(null);
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);

    // Wait one animation frame so singlePrintId state renders before print snapshot
    requestAnimationFrame(() => {
      setTimeout(() => {
        window.print();
        // Safety fallback in case afterprint doesn't fire on some mobile browsers
        setTimeout(cleanup, 1500);
      }, 60);
    });
  };

  const toggleSelectId = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    if (selectedIds.size === badgePilgrims.length && badgePilgrims.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(badgePilgrims.map(p => p.id)));
    }
  };

  const handleDownloadCardPng = async (pilgrim: PassengerRegistration) => {
    try {
      const blob = await renderIdCardToPngBlob(pilgrim, badgeTheme, cardMode);
      const url = URL.createObjectURL(blob);
      const safeName = pilgrim.fullName.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
      const prefix = cardMode === 'luggage_tag' ? 'LuggageTag' : 'ID';
      const a = document.createElement('a');
      a.href = url;
      a.download = `${prefix}_${pilgrim.registrationNumber}_${safeName || 'Pilgrim'}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      console.error('Failed to export PNG:', err);
    }
  };

  const handleBulkExportPngZip = async () => {
    const targets = selectedIds.size > 0
      ? badgePilgrims.filter(p => selectedIds.has(p.id))
      : badgePilgrims;
    if (targets.length === 0 || exportProgress) return;

    setExportProgress({ current: 0, total: targets.length });
    try {
      const zip = new JSZip();
      const prefix = cardMode === 'luggage_tag' ? 'LuggageTag' : 'ID';
      for (let i = 0; i < targets.length; i++) {
        const pilgrim = targets[i];
        const blob = await renderIdCardToPngBlob(pilgrim, badgeTheme, cardMode);
        const safeName = pilgrim.fullName.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
        zip.file(`${prefix}_${pilgrim.registrationNumber}_${safeName || 'Pilgrim'}.png`, blob);
        setExportProgress({ current: i + 1, total: targets.length });
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);
      const tourSlug = (selectedTourFilter === 'ALL' ? 'All_Tours' : selectedTourFilter)
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '');
      const zipPrefix = cardMode === 'luggage_tag' ? 'Luggage_Tags' : 'ID_Cards';
      const a = document.createElement('a');
      a.href = url;
      a.download = `${zipPrefix}_${tourSlug}_${targets.length}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err) {
      console.error('Bulk PNG export failed:', err);
    } finally {
      setExportProgress(null);
    }
  };

  if (!isOpen) return null;

  const themeStyles = {
    saffron: {
      border: 'border-orange-500/40 print:border-orange-600',
      headerBg: 'bg-gradient-to-r from-orange-600 to-amber-600 text-white',
      seatBg: 'bg-orange-500/15 text-orange-400 print:bg-orange-50 print:text-orange-800 border-orange-500/30',
      accentText: 'text-orange-400 print:text-orange-700',
    },
    royal: {
      border: 'border-indigo-500/40 print:border-indigo-600',
      headerBg: 'bg-gradient-to-r from-indigo-700 to-blue-600 text-white',
      seatBg: 'bg-indigo-500/15 text-indigo-400 print:bg-indigo-50 print:text-indigo-800 border-indigo-500/30',
      accentText: 'text-indigo-400 print:text-indigo-700',
    },
    gold: {
      border: 'border-amber-500/40 print:border-amber-600',
      headerBg: 'bg-gradient-to-r from-amber-600 to-yellow-600 text-white',
      seatBg: 'bg-amber-500/15 text-amber-400 print:bg-amber-50 print:text-amber-800 border-amber-500/30',
      accentText: 'text-amber-400 print:text-amber-800',
    },
  }[badgeTheme];

  const modalContent = (
    <div className="pilgrim-badges-portal fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto print:static print:bg-white print:p-0 print:block">
      {/* Modal Dialog Container */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto print:max-w-none print:max-h-none print:border-none print:shadow-none print:m-0 print:p-0 print:bg-white print:rounded-none print:overflow-visible">
        {/* Header - Screen only */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-950/80 flex-shrink-0 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-400 border border-orange-500/20 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2 flex-wrap">
                <span>{cardMode === 'luggage_tag' ? 'Printable Luggage Tags' : 'Pilgrim ID Cards & QR Passes'}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-300 font-mono">
                  {badgePilgrims.length} Ready
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                {cardMode === 'luggage_tag'
                  ? `Luggage tags (${selectedTourFilter === 'ALL' ? 'All Tours' : selectedTourFilter}) • ID Card Size: 94mm × 64mm (8 per A4)`
                  : `Scannable QR ID cards (${selectedTourFilter === 'ALL' ? 'All Tours' : selectedTourFilter}) • Size: 94mm × 64mm (8 per A4 Portrait)`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleBulkExportPngZip}
              disabled={badgePilgrims.length === 0 || !!exportProgress}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md shadow-emerald-600/20 transition-all cursor-pointer active:scale-95"
              title="Download every ID card (94mm × 64mm @ 300 DPI) as PNG files in a ZIP"
            >
              {exportProgress ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Exporting {exportProgress.current}/{exportProgress.total}...</span>
                </>
              ) : (
                <>
                  <FolderArchive className="w-4 h-4" />
                  <span>
                    {selectedIds.size > 0
                      ? `Export Selected PNG (${selectedIds.size})`
                      : `Export All PNG (${badgePilgrims.length})`}
                  </span>
                </>
              )}
            </button>
            <button
              onClick={() => triggerPrint()}
              disabled={badgePilgrims.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md shadow-orange-500/20 transition-all cursor-pointer active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>
                {selectedIds.size > 0
                  ? `Print Selected (${selectedIds.size})`
                  : cardMode === 'luggage_tag'
                  ? `Print All Tags (${badgePilgrims.length})`
                  : `Print All Badges (${badgePilgrims.length})`}
              </span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filter Controls Bar - Screen only */}
        <div className="px-5 sm:px-6 py-3 border-b border-slate-800 bg-slate-900/60 flex flex-wrap items-center justify-between gap-3 text-xs flex-shrink-0 print:hidden">
          <div className="flex items-center gap-2.5 flex-wrap flex-1">
            {/* Search */}
            <div className="relative min-w-[180px] flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, pass #, PNR..."
                className="w-full sm:w-48 pl-8 pr-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 text-xs focus:outline-hidden focus:border-orange-500"
              />
            </div>

            {/* Tour filter */}
            {distinctTours.length > 1 && (
              <div className="flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-orange-400" />
                <select
                  value={selectedTourFilter}
                  onChange={(e) => {
                    setSelectedTourFilter(e.target.value);
                    setSelectedLeader('ALL');
                    setSelectedIds(new Set());
                  }}
                  className="px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 text-xs focus:outline-hidden focus:border-orange-500 max-w-[160px]"
                >
                  <option value="ALL">All Tours ({registrations.length})</option>
                  {distinctTours.map(tName => (
                    <option key={tName} value={tName}>
                      {tName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Leader filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-semibold">Leader:</span>
              <select
                value={selectedLeader}
                onChange={(e) => setSelectedLeader(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 text-xs focus:outline-hidden focus:border-orange-500 max-w-[150px]"
              >
                <option value="ALL">All ({distinctLeaders.length})</option>
                {distinctLeaders.map(l => (
                  <option key={l} value={l}>
                    {l === 'None' ? 'No Leader' : `👑 ${l}`}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyBoarded}
                onChange={(e) => setOnlyBoarded(e.target.checked)}
                className="w-3.5 h-3.5 rounded text-orange-500 bg-slate-950 border-slate-800 focus:ring-orange-500"
              />
              <span>Boarded Only</span>
            </label>

            {badgePilgrims.length > 0 && (
              <button
                type="button"
                onClick={handleToggleSelectAll}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold transition-colors cursor-pointer"
              >
                {selectedIds.size === badgePilgrims.length ? (
                  <CheckSquare className="w-3.5 h-3.5 text-orange-400" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-slate-400" />
                )}
                <span>
                  {selectedIds.size === badgePilgrims.length ? 'Deselect All' : 'Select All'}
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="inline-flex rounded-lg border border-slate-800 p-0.5 bg-slate-950">
              <button
                type="button"
                onClick={() => setCardMode('id_card')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                  cardMode === 'id_card' ? 'bg-orange-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <IdCard className="w-3.5 h-3.5" />
                <span>ID Card</span>
              </button>
              <button
                type="button"
                onClick={() => setCardMode('luggage_tag')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                  cardMode === 'luggage_tag' ? 'bg-orange-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Luggage className="w-3.5 h-3.5" />
                <span>Luggage Tag</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-semibold">Theme:</span>
              <div className="inline-flex rounded-lg border border-slate-800 p-0.5 bg-slate-950">
                <button
                  onClick={() => setBadgeTheme('saffron')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                    badgeTheme === 'saffron' ? 'bg-orange-500 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Saffron
                </button>
                <button
                  onClick={() => setBadgeTheme('royal')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                    badgeTheme === 'royal' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Royal Navy
                </button>
                <button
                  onClick={() => setBadgeTheme('gold')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                    badgeTheme === 'gold' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Golden
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Printable Badges Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-950/40 print:p-0 print:bg-white print:overflow-visible">
          {badgePilgrims.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <AlertCircle className="w-10 h-10 mx-auto mb-2 text-slate-500" />
              <p className="font-semibold">No pilgrims match the badge filter criteria.</p>
            </div>
          ) : (
            <div className="flex flex-wrap justify-center gap-4 print:flex print:flex-wrap print:justify-center print:gap-[4mm] print:p-0">
              {badgePilgrims.map(pilgrim => {
                const pilgrimTour = resolveTourObj(pilgrim.tourName);
                const qrValue = buildPilgrimQrPayload(pilgrim, pilgrimTour);
                const isSelected = selectedIds.has(pilgrim.id);
                const isIncludedInPrint = printablePilgrims.some(p => p.id === pilgrim.id);

                return (
                  <div
                    key={pilgrim.id}
                    className={`w-full sm:w-[94mm] sm:h-[64mm] print:w-[94mm] print:h-[64mm] flex-shrink-0 box-border bg-slate-900 print:bg-white border-2 ${
                      isSelected ? 'ring-2 ring-orange-400 border-orange-400' : themeStyles.border
                    } rounded-xl overflow-hidden shadow-lg print:shadow-none flex flex-col justify-between print:break-inside-avoid print:page-break-inside-avoid ${
                      !isIncludedInPrint ? 'print:hidden' : ''
                    }`}
                  >
                    {/* Badge Top Header */}
                    <div className={`${themeStyles.headerBg} px-3 py-1.5 flex items-center justify-between`}>
                      <div className="min-w-0">
                        <div className="font-extrabold text-[13px] uppercase tracking-wider leading-tight">
                          {cardMode === 'luggage_tag' ? 'LUGGAGE TAG • ISKCON DURGAPUR' : 'ISKCON DURGAPUR YATRA'}
                        </div>
                        <div className="text-[11px] opacity-95 truncate max-w-[180px] font-semibold">
                          {pilgrim.tourName}
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-black/25 uppercase">
                          {cardMode === 'luggage_tag' ? 'REG' : 'PASS'} #{pilgrim.registrationNumber}
                        </span>
                      </div>
                    </div>

                    {/* Badge Body */}
                    <div className="px-2.5 py-1.5 flex-1 flex flex-col justify-between gap-1 min-h-0">
                      <div className="flex items-stretch justify-between gap-2 min-h-0 flex-1">
                        <div className="flex-1 min-w-0">
                          <div className="h-full flex flex-col justify-between bg-slate-950/60 print:bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-800/80 print:border-slate-200 text-[12px]">
                            <div className="pb-1 border-b border-slate-800/60 print:border-slate-200">
                              <h3 className="font-extrabold text-base sm:text-[17px] text-white print:text-black tracking-tight leading-tight truncate">
                                {pilgrim.fullName}
                              </h3>
                            </div>

                            {cardMode === 'luggage_tag' ? (
                              <>
                                <div className="flex items-center justify-between gap-2 pt-0.5">
                                  <span className="text-[10.5px] text-slate-400 print:text-slate-600 uppercase font-semibold flex-shrink-0">
                                    REG NO:
                                  </span>
                                  <strong className={`font-mono ${themeStyles.accentText} font-bold truncate`}>
                                    {pilgrim.registrationNumber || '—'}
                                  </strong>
                                </div>

                                <div className="flex items-center justify-between gap-2 pt-0.5 border-t border-slate-800/60 print:border-slate-200">
                                  <span className="text-[10.5px] text-slate-400 print:text-slate-600 uppercase font-semibold flex-shrink-0">
                                    LEADER:
                                  </span>
                                  <strong className={`${themeStyles.accentText} truncate`}>
                                    {pilgrim.leaderName ? pilgrim.leaderName : '—'}
                                  </strong>
                                </div>

                                <div className="flex items-center justify-between gap-2 pt-0.5 border-t border-slate-800/60 print:border-slate-200">
                                  <span className="text-[10.5px] text-slate-400 print:text-slate-600 uppercase font-semibold flex-shrink-0">
                                    TAG TYPE:
                                  </span>
                                  <strong className="text-slate-200 print:text-black font-bold text-[11px] uppercase">
                                    YATRA LUGGAGE
                                  </strong>
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="flex items-center justify-between gap-2 pt-0.5">
                                  <span className="text-[10.5px] text-slate-400 print:text-slate-600 uppercase font-semibold">
                                    AGE:
                                  </span>
                                  <strong className="text-slate-200 print:text-black font-bold">
                                    {pilgrim.age !== undefined ? `${pilgrim.age} yrs` : '—'}
                                  </strong>
                                </div>

                                <div className="flex items-center justify-between gap-2 pt-0.5 border-t border-slate-800/60 print:border-slate-200">
                                  <span className="text-[10.5px] text-slate-400 print:text-slate-600 uppercase font-semibold flex-shrink-0">
                                    LEADER:
                                  </span>
                                  <strong className={`${themeStyles.accentText} truncate`}>
                                    {pilgrim.leaderName ? pilgrim.leaderName : '—'}
                                  </strong>
                                </div>

                                <div className="flex items-center justify-between gap-2 pt-0.5 border-t border-slate-800/60 print:border-slate-200">
                                  <span className="text-[10.5px] text-slate-400 print:text-slate-600 uppercase font-semibold flex-shrink-0">
                                    CONTACT NO:
                                  </span>
                                  <strong className={`font-mono ${themeStyles.accentText} font-bold truncate`}>
                                    {pilgrim.phoneNumber || '—'}
                                  </strong>
                                </div>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Real Scannable QR Code */}
                        <div className="flex flex-col items-center justify-center bg-white p-1 rounded-lg border border-slate-300 flex-shrink-0 shadow-xs">
                          <QRCodeSVG
                            id={`qr-svg-${pilgrim.id}`}
                            value={qrValue}
                            size={82}
                            level="M"
                            bgColor="#ffffff"
                            fgColor="#0f172a"
                          />
                          <span className="text-[8.5px] font-mono font-bold text-slate-700 tracking-wider mt-0.5 uppercase leading-none">
                            {cardMode === 'luggage_tag' ? 'SCAN TAG' : 'SCAN PASS'}
                          </span>
                        </div>
                      </div>

                      {/* Full-Width Emergency Footer */}
                      <div className="flex items-center justify-center gap-2 px-1 pt-0.5">
                        <span className="text-[13px] text-rose-400 print:text-rose-700 uppercase font-extrabold flex items-center gap-1 flex-shrink-0">
                          <Phone className="w-3.5 h-3.5" />
                          <span>EMERG:</span>
                        </span>
                        <strong className="font-mono text-[14px] text-rose-300 print:text-rose-800 font-extrabold tracking-tight leading-none">
                          {cardMode === 'luggage_tag'
                            ? normalizeEmergencyPhones(pilgrim.emergencyPhone) || DEFAULT_EMERGENCY_PHONES
                            : DEFAULT_EMERGENCY_PHONES}
                        </strong>
                      </div>

                      {/* Screen-only Card Actions */}
                      <div className="flex items-center justify-end gap-1 print:hidden pt-1 border-t border-slate-800/50">
                          <button
                            type="button"
                            onClick={() => toggleSelectId(pilgrim.id)}
                            className={`px-2 py-1 rounded-lg border text-[10px] font-semibold transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-orange-500 text-white border-orange-500'
                                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                            }`}
                            title="Select for batch printing"
                          >
                            {isSelected ? 'Selected' : 'Select'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadCardPng(pilgrim)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer text-[9px] font-semibold"
                            title="Download Full ID Card PNG (94mm × 64mm)"
                          >
                            <Download className="w-3 h-3 text-emerald-400" />
                            <span>Card PNG</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => triggerPrint(pilgrim.id)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                            title="Print only this ID card"
                          >
                            <Printer className="w-3.5 h-3.5 text-orange-400" />
                          </button>
                      </div>
                    </div>

                    {/* Bottom Colored Edge */}
                    <div className="h-1.5 bg-gradient-to-r from-orange-500 via-amber-400 to-orange-600" />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer - Screen only */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between text-xs text-slate-400 print:hidden flex-shrink-0">
          <span>Tip: In print preview, set margins to "None" or "Minimum" & enable "Background graphics" for best 4-per-A4 card output.</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-semibold transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
