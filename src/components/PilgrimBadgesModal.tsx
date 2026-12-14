import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  X,
  Printer,
  Phone,
  AlertCircle,
  Sparkles,
  Train,
  Search,
  Download,
  CheckSquare,
  Square,
  Compass,
} from 'lucide-react';
import { PassengerRegistration, Tour } from '../types';
import { getIndianRailwaysBerthType, extractBerthNumber } from '../utils/railway';
import { buildPilgrimQrPayload } from '../utils/qrPayload';

interface PilgrimBadgesModalProps {
  isOpen: boolean;
  onClose: () => void;
  registrations: PassengerRegistration[];
  tour?: Tour | null;
  tours?: Tour[];
  tourName: string;
}

export const PilgrimBadgesModal: React.FC<PilgrimBadgesModalProps> = ({
  isOpen,
  onClose,
  registrations,
  tour,
  tours = [],
  tourName,
}) => {
  const [selectedTourFilter, setSelectedTourFilter] = useState<string>(
    tourName && tourName !== 'All Tours' ? tourName : 'ALL'
  );
  const [selectedLeader, setSelectedLeader] = useState<string>('ALL');
  const [onlyBoarded, setOnlyBoarded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [badgeTheme, setBadgeTheme] = useState<'saffron' | 'royal' | 'gold'>('saffron');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [singlePrintId, setSinglePrintId] = useState<string | null>(null);

  // Sync tour filter when modal opens with a new tourName
  useEffect(() => {
    if (isOpen) {
      setSelectedTourFilter(tourName && tourName !== 'All Tours' ? tourName : 'ALL');
      setSelectedIds(new Set());
      setSinglePrintId(null);
    }
  }, [isOpen, tourName]);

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

    const cleanup = () => {
      document.body.classList.remove('printing-badges');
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

  const handleDownloadQrPng = (pilgrim: PassengerRegistration) => {
    const svgEl = document.getElementById(`qr-svg-${pilgrim.id}`);
    if (!svgEl) return;

    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgEl);
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
      const qrSize = 360;
      const padding = 28;
      const footerHeight = 68;
      const canvas = document.createElement('canvas');
      canvas.width = qrSize + padding * 2;
      canvas.height = qrSize + padding * 2 + footerHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Crisp white card background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.drawImage(img, padding, padding, qrSize, qrSize);

      // Pilgrim label below QR
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(pilgrim.fullName, canvas.width / 2, qrSize + padding + 30);

      ctx.fillStyle = '#ea580c';
      ctx.font = 'bold 15px monospace';
      ctx.fillText(
        `PASS #${pilgrim.registrationNumber}${pilgrim.seatNumber ? ` • SEAT ${pilgrim.seatNumber}` : ''}`,
        canvas.width / 2,
        qrSize + padding + 54
      );

      URL.revokeObjectURL(url);

      const pngUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `QR-ID-${pilgrim.registrationNumber}-${pilgrim.fullName.replace(/\s+/g, '_')}.png`;
      a.click();
    };
    img.src = url;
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
                <span>Pilgrim ID Cards & QR Passes</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-300 font-mono">
                  {badgePilgrims.length} Ready
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Scannable QR ID cards for {selectedTourFilter === 'ALL' ? 'All Tours' : selectedTourFilter} • Prints 4 cards per A4 page
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => triggerPrint()}
              disabled={badgePilgrims.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md shadow-orange-500/20 transition-all cursor-pointer active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>
                {selectedIds.size > 0
                  ? `Print Selected (${selectedIds.size})`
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

        {/* Printable Badges Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-950/40 print:p-0 print:bg-white print:overflow-visible">
          {badgePilgrims.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <AlertCircle className="w-10 h-10 mx-auto mb-2 text-slate-500" />
              <p className="font-semibold">No pilgrims match the badge filter criteria.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 print:grid-cols-2 print:gap-3 print:p-2">
              {badgePilgrims.map(pilgrim => {
                const pilgrimTour = resolveTourObj(pilgrim.tourName);
                const qrValue = buildPilgrimQrPayload(pilgrim, pilgrimTour);
                const bNum = extractBerthNumber(pilgrim.seatNumber);
                const bInfo = bNum ? getIndianRailwaysBerthType(bNum) : null;
                const isSelected = selectedIds.has(pilgrim.id);
                const isIncludedInPrint = printablePilgrims.some(p => p.id === pilgrim.id);

                return (
                  <div
                    key={pilgrim.id}
                    className={`bg-slate-900 print:bg-white border-2 ${
                      isSelected ? 'ring-2 ring-orange-400 border-orange-400' : themeStyles.border
                    } rounded-2xl overflow-hidden shadow-lg print:shadow-none flex flex-col justify-between print:break-inside-avoid print:page-break-inside-avoid ${
                      !isIncludedInPrint ? 'print:hidden' : ''
                    }`}
                    style={{ minHeight: '280px' }}
                  >
                    {/* Badge Top Header */}
                    <div className={`${themeStyles.headerBg} px-4 py-2.5 flex items-center justify-between`}>
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-base flex-shrink-0">🕉️</span>
                        <div className="min-w-0">
                          <div className="font-extrabold text-[12px] uppercase tracking-wider leading-tight">
                            ISKCON DURGAPUR YATRA
                          </div>
                          <div className="text-[10px] opacity-90 truncate max-w-[190px]">
                            {pilgrim.tourName}
                          </div>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/25 uppercase">
                          PASS #{pilgrim.registrationNumber}
                        </span>
                      </div>
                    </div>

                    {/* Badge Body */}
                    <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between space-y-2.5">
                      {/* Name & Seat Stamp */}
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-extrabold text-base sm:text-lg text-white print:text-black tracking-tight leading-tight truncate">
                            {pilgrim.fullName}
                          </h3>
                          <div className="flex items-center gap-2 text-xs text-slate-400 print:text-slate-600 mt-0.5 flex-wrap">
                            <span>{pilgrim.gender || 'Devotee'}</span>
                            {pilgrim.age !== undefined && <span>• Age: {pilgrim.age} yrs</span>}
                            {pilgrim.bloodGroup && (
                              <span className="font-bold text-rose-400 print:text-rose-700">
                                • Blood: {pilgrim.bloodGroup}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Seat / Berth Stamp */}
                        <div className={`px-2.5 py-1.5 rounded-xl border ${themeStyles.seatBg} text-center flex-shrink-0 min-w-[68px]`}>
                          <span className="text-[9px] uppercase font-bold tracking-wider block opacity-75">
                            {bInfo ? 'Berth' : 'Seat'}
                          </span>
                          <span className="text-base font-extrabold font-mono leading-none block">
                            {pilgrim.seatNumber || '—'}
                          </span>
                          {bInfo && (
                            <span className="text-[8px] font-bold block mt-0.5 tracking-tight uppercase">
                              {bInfo.code}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Middle Row: Travel Info + Real Scannable QR Code */}
                      <div className="flex items-stretch gap-2.5">
                        <div className="flex-1 grid grid-cols-2 gap-1.5 text-[11px] bg-slate-950/60 print:bg-slate-50 p-2 rounded-xl border border-slate-800/80 print:border-slate-200 min-w-0">
                          <div className="min-w-0">
                            <span className="text-[9px] text-slate-500 uppercase block font-semibold">Coach / Vehicle</span>
                            <strong className="text-slate-200 print:text-black truncate block">
                              {pilgrim.vehicleName || 'Unassigned'}
                            </strong>
                          </div>
                          <div className="min-w-0">
                            <span className="text-[9px] text-slate-500 uppercase block font-semibold">Class / Type</span>
                            <strong className="text-slate-200 print:text-black truncate block">
                              {pilgrim.seatType && pilgrim.seatType !== 'None' ? pilgrim.seatType : 'Standard'}
                            </strong>
                          </div>
                          {(pilgrimTour?.trainNumber || pilgrimTour?.trainName || pilgrim.pnrNumber) && (
                            <div className="col-span-2 pt-1 border-t border-slate-800/60 print:border-slate-200 flex items-center justify-between gap-1 text-[10px] flex-wrap">
                              <span className="text-slate-300 print:text-slate-700 font-mono flex items-center gap-1 truncate">
                                <Train className="w-3 h-3 text-sky-400 print:text-sky-700 flex-shrink-0" />
                                <span className="truncate">
                                  {pilgrimTour?.trainNumber ? `${pilgrimTour.trainNumber} ` : ''}
                                  {pilgrimTour?.trainName || 'Train Yatra'}
                                </span>
                              </span>
                              {pilgrim.pnrNumber && (
                                <span className="font-mono font-bold text-sky-400 print:text-sky-800">
                                  PNR: {pilgrim.pnrNumber}
                                </span>
                              )}
                            </div>
                          )}
                          {pilgrim.boardingStation && (
                            <div className="col-span-2 text-[10px] text-slate-400 print:text-slate-600 truncate">
                              Boarding: <strong className="text-slate-200 print:text-black">{pilgrim.boardingStation}</strong>
                            </div>
                          )}
                          {pilgrim.leaderName && (
                            <div className="col-span-2 pt-1 border-t border-slate-800/60 print:border-slate-200 truncate">
                              <span className="text-[9px] text-slate-500 uppercase font-semibold">Leader: </span>
                              <strong className={`${themeStyles.accentText}`}>
                                👑 {pilgrim.leaderName}
                              </strong>
                            </div>
                          )}
                        </div>

                        {/* Real Scannable QR Code */}
                        <div className="flex flex-col items-center justify-center bg-white p-1.5 rounded-xl border border-slate-300 flex-shrink-0 shadow-xs">
                          <QRCodeSVG
                            id={`qr-svg-${pilgrim.id}`}
                            value={qrValue}
                            size={72}
                            level="M"
                            bgColor="#ffffff"
                            fgColor="#0f172a"
                          />
                          <span className="text-[7px] font-mono font-bold text-slate-700 tracking-wider mt-0.5 uppercase">
                            SCAN PASS
                          </span>
                        </div>
                      </div>

                      {/* Contact & Screen Quick Actions Footer */}
                      <div className="flex items-center justify-between text-[11px] pt-1 text-slate-400 print:text-slate-600 gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-1">
                            <Phone className="w-3 h-3 text-slate-400 flex-shrink-0" />
                            <span className="font-mono">{pilgrim.phoneNumber}</span>
                          </div>
                          {pilgrim.emergencyPhone && (
                            <div className="text-[10px] text-rose-400 print:text-rose-700">
                              Emerg: <span className="font-mono">{pilgrim.emergencyPhone}</span>
                            </div>
                          )}
                        </div>

                        {/* Screen-only Card Actions */}
                        <div className="flex items-center gap-1.5 print:hidden flex-shrink-0">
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
                            onClick={() => handleDownloadQrPng(pilgrim)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                            title="Download QR Code PNG"
                          >
                            <Download className="w-3.5 h-3.5 text-emerald-400" />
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
