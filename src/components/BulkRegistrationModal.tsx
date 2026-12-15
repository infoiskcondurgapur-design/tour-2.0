import React, { useState, useRef } from 'react';
import {
  Upload,
  X,
  FileSpreadsheet,
  Images,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Trash2,
  Download,
  UserPlus,
  Crown,
} from 'lucide-react';
import {
  PassengerRegistration,
  Tour,
  SeatType,
  SEAT_TYPE_OPTIONS,
  DEFAULT_EMERGENCY_PHONES,
} from '../types';
import { scanIdCardImage } from '../utils/idCardOcr';
import { detectGenderSmart, recordGenderCorrection } from '../utils/autoLearning';

interface BulkRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  tours: Tour[];
  existingRegistrations: PassengerRegistration[];
  onBulkAddRegistrations: (regs: PassengerRegistration[]) => void;
}

interface BulkDraftRow {
  tempId: string;
  sourceName: string;
  fullName: string;
  leaderName: string;
  gender: 'Male' | 'Female';
  dateOfBirth: string;
  age: number | '';
  phoneNumber: string;
  address: string;
  seatType: SeatType;
  seatNumber: string;
  pnrNumber: string;
  boardingStation: string;
  agreedFee: number;
  paidAmount: number;
  isDuplicate: boolean;
}

const normalizePhone = (p: string) => {
  const digits = (p || '').replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return digits;
};

const normalizeName = (n: string) => (n || '').trim().toLowerCase().replace(/\s+/g, ' ');

function parseCsvLine(line: string): string[] {
  const res: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      res.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  res.push(current.trim());
  return res;
}

export const BulkRegistrationModal: React.FC<BulkRegistrationModalProps> = ({
  isOpen,
  onClose,
  tours,
  existingRegistrations,
  onBulkAddRegistrations,
}) => {
  const [tab, setTab] = useState<'ids' | 'csv'>('ids');
  const [selectedTour, setSelectedTour] = useState(tours[0]?.name || '');
  const [sharedLeader, setSharedLeader] = useState('');
  const [sharedSeatType, setSharedSeatType] = useState<SeatType>('Sleeper Class (SL)');
  const [sharedFee, setSharedFee] = useState<number>(tours[0]?.defaultFee || 5000);
  const [sharedBoarding, setSharedBoarding] = useState(tours[0]?.boardingStation || 'Durgapur (DGR)');

  const [rows, setRows] = useState<BulkDraftRow[]>([]);
  const [ocrProgress, setOcrProgress] = useState<{ current: number; total: number; file: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const idFilesRef = useRef<HTMLInputElement | null>(null);
  const csvFileRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const checkIsDuplicate = (name: string, phone: string): boolean => {
    const cn = normalizeName(name);
    const cp = normalizePhone(phone);
    if (!cn || cp.length < 5) return false;
    return existingRegistrations.some(
      r => normalizeName(r.fullName) === cn && normalizePhone(r.phoneNumber) === cp
    );
  };

  const handleTourChange = (name: string) => {
    setSelectedTour(name);
    const matched = tours.find(t => t.name === name);
    if (matched) {
      if (matched.defaultFee > 0) setSharedFee(matched.defaultFee);
      if (matched.boardingStation) setSharedBoarding(matched.boardingStation);
    }
  };

  const handleMultipleIdUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setErrorMsg(null);
    const newRows: BulkDraftRow[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setOcrProgress({ current: i + 1, total: files.length, file: file.name });
      try {
        const parsed = await scanIdCardImage(file);
        const name = parsed.fullName || file.name.replace(/\.[^.]+$/, '');
        const smartGender =
          parsed.gender ||
          detectGenderSmart(name, existingRegistrations)?.gender ||
          'Male';
        const phone = parsed.phoneNumber || '';

        newRows.push({
          tempId: `bulk-id-${Date.now()}-${i}`,
          sourceName: file.name,
          fullName: name,
          leaderName: sharedLeader,
          gender: smartGender,
          dateOfBirth: parsed.dateOfBirth || '',
          age: parsed.age ?? 45,
          phoneNumber: phone,
          address: parsed.address || '',
          seatType: sharedSeatType,
          seatNumber: '',
          pnrNumber: '',
          boardingStation: sharedBoarding,
          agreedFee: sharedFee,
          paidAmount: 0,
          isDuplicate: checkIsDuplicate(name, phone),
        });
      } catch {
        newRows.push({
          tempId: `bulk-id-${Date.now()}-${i}`,
          sourceName: file.name,
          fullName: file.name.replace(/\.[^.]+$/, ''),
          leaderName: sharedLeader,
          gender: 'Male',
          dateOfBirth: '',
          age: 45,
          phoneNumber: '',
          address: '',
          seatType: sharedSeatType,
          seatNumber: '',
          pnrNumber: '',
          boardingStation: sharedBoarding,
          agreedFee: sharedFee,
          paidAmount: 0,
          isDuplicate: false,
        });
      }
    }

    setOcrProgress(null);
    setRows(prev => [...prev, ...newRows]);
    if (idFilesRef.current) idFilesRef.current.value = '';
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);

    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      if (lines.length < 2) {
        setErrorMsg('CSV file must have a header row and at least 1 passenger row.');
        return;
      }

      const headers = parseCsvLine(lines[0]).map(h => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
      const idx = (names: string[]) => headers.findIndex(h => names.some(n => h.includes(n)));

      const nameCol = idx(['fullname', 'name', 'devotee', 'passenger']);
      const phoneCol = idx(['phone', 'mobile', 'contact', 'whatsapp']);
      const leaderCol = idx(['leader']);
      const genderCol = idx(['gender', 'sex']);
      const ageCol = idx(['age']);
      const dobCol = idx(['dob', 'birth']);
      const addrCol = idx(['address', 'city']);
      const seatTypeCol = idx(['seattype', 'class']);
      const seatNumCol = idx(['seatnumber', 'seatno', 'seat']);
      const pnrCol = idx(['pnr']);
      const stationCol = idx(['boarding', 'station']);
      const feeCol = idx(['agreedfee', 'fee', 'total']);
      const paidCol = idx(['paid', 'advance']);

      if (nameCol === -1) {
        setErrorMsg('Could not find a "Name" column in CSV header.');
        return;
      }

      const parsedRows: BulkDraftRow[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = parseCsvLine(lines[i]);
        const name = (cols[nameCol] || '').trim();
        if (!name) continue;

        const phone = phoneCol >= 0 ? (cols[phoneCol] || '').trim() : '';
        const rawGender = genderCol >= 0 ? (cols[genderCol] || '').trim().toLowerCase() : '';
        const gender: 'Male' | 'Female' =
          rawGender.startsWith('f')
            ? 'Female'
            : rawGender.startsWith('m')
            ? 'Male'
            : detectGenderSmart(name, existingRegistrations)?.gender || 'Male';

        const rawSeatType = seatTypeCol >= 0 ? (cols[seatTypeCol] || '').trim() : '';
        const matchedSeatType =
          SEAT_TYPE_OPTIONS.find(s => s.toLowerCase() === rawSeatType.toLowerCase()) ||
          sharedSeatType;

        const ageVal = ageCol >= 0 && cols[ageCol] ? Number(cols[ageCol]) : '';
        const feeVal = feeCol >= 0 && cols[feeCol] ? Number(cols[feeCol]) : sharedFee;
        const paidVal = paidCol >= 0 && cols[paidCol] ? Number(cols[paidCol]) : 0;

        parsedRows.push({
          tempId: `bulk-csv-${Date.now()}-${i}`,
          sourceName: `Row ${i}`,
          fullName: name,
          leaderName: (leaderCol >= 0 ? cols[leaderCol] : '') || sharedLeader,
          gender,
          dateOfBirth: dobCol >= 0 ? cols[dobCol] || '' : '',
          age: typeof ageVal === 'number' && !isNaN(ageVal) ? ageVal : 45,
          phoneNumber: phone,
          address: addrCol >= 0 ? cols[addrCol] || '' : '',
          seatType: matchedSeatType,
          seatNumber: seatNumCol >= 0 ? (cols[seatNumCol] || '').toUpperCase() : '',
          pnrNumber: pnrCol >= 0 ? (cols[pnrCol] || '').toUpperCase() : '',
          boardingStation: (stationCol >= 0 ? cols[stationCol] : '') || sharedBoarding,
          agreedFee: !isNaN(feeVal) && feeVal > 0 ? feeVal : sharedFee,
          paidAmount: !isNaN(paidVal) && paidVal >= 0 ? paidVal : 0,
          isDuplicate: checkIsDuplicate(name, phone),
        });
      }

      setRows(prev => [...prev, ...parsedRows]);
    } catch {
      setErrorMsg('Failed to read CSV file. Please check the format.');
    } finally {
      if (csvFileRef.current) csvFileRef.current.value = '';
    }
  };

  const handleDownloadSampleCsv = () => {
    const csv = [
      'Full Name,Phone,Leader Name,Gender,Age,DOB,Address,Seat Type,Seat Number,PNR,Boarding Station,Agreed Fee,Paid Amount',
      'Aparna Ghosh,9475169573,Jiten Kumar Ghosh,Female,45,1981-05-12,Durgapur,Sleeper Class (SL),,,Durgapur (DGR),28000,10000',
      'Gouranga Das,9830011223,Jiten Kumar Ghosh,Male,52,1974-08-20,Durgapur,AC Three-Tier (3AC),,,Durgapur (DGR),28000,28000',
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Tour_Bulk_Registration_Template.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const updateRow = (tempId: string, patch: Partial<BulkDraftRow>) => {
    setRows(prev =>
      prev.map(r => {
        if (r.tempId !== tempId) return r;
        const next = { ...r, ...patch };
        next.isDuplicate = checkIsDuplicate(next.fullName, next.phoneNumber);
        return next;
      })
    );
  };

  const removeRow = (tempId: string) => {
    setRows(prev => prev.filter(r => r.tempId !== tempId));
  };

  const handleImportAll = () => {
    const validRows = rows.filter(r => r.fullName.trim().length > 0);
    if (validRows.length === 0) return;

    const today = new Date().toISOString().split('T')[0];
    const baseIndex = 1000 + existingRegistrations.length + 1;

    const created: PassengerRegistration[] = validRows.map((row, idx) => {
      const fee = Math.max(0, Number(row.agreedFee || 0));
      const paid = Math.max(0, Number(row.paidAmount || 0));
      const due = Math.max(0, fee - paid);
      const status: PassengerRegistration['status'] =
        paid >= fee && fee > 0 ? 'paid' : paid > 0 ? 'partial' : 'unpaid';

      recordGenderCorrection(row.fullName, row.gender);

      return {
        id: `reg-${Date.now()}-${idx}`,
        registrationNumber: `REG-${baseIndex + idx}`,
        fullName: row.fullName.trim(),
        leaderName: (row.leaderName || sharedLeader).trim() || undefined,
        gender: row.gender,
        dateOfBirth: row.dateOfBirth || undefined,
        age: row.age !== '' ? Number(row.age) : undefined,
        phoneNumber: row.phoneNumber.trim() || '0000000000',
        whatsappNumber: row.phoneNumber.trim() || '0000000000',
        emergencyPhone: DEFAULT_EMERGENCY_PHONES,
        address: row.address.trim() || undefined,
        tourName: selectedTour || tours[0]?.name || 'Yatra',
        registrationDate: today,
        agreedFee: fee,
        paidAmount: paid,
        dueAmount: due,
        refundAmount: 0,
        refundStatus: 'not_refunded',
        paymentMethod: 'UPI',
        seatType: row.seatType,
        seatNumber: row.seatNumber.trim() || undefined,
        pnrNumber: row.pnrNumber.trim() || undefined,
        boardingStation: (row.boardingStation || sharedBoarding).trim() || undefined,
        status,
      };
    });

    onBulkAddRegistrations(created);
    setRows([]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/80 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/15 text-orange-400 border border-orange-500/30 flex items-center justify-center">
              <Images className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                <span>Bulk Registration Upload</span>
                {rows.length > 0 && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-300 font-mono">
                    {rows.length} Ready
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-400">
                Upload multiple ID Card photos (OCR) or import a CSV spreadsheet at once
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs & Shared Tour Defaults */}
        <div className="px-5 sm:px-6 py-3.5 border-b border-slate-800 bg-slate-900/70 space-y-3 flex-shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('ids')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border flex items-center justify-center gap-2 cursor-pointer transition-all ${
                tab === 'ids'
                  ? 'bg-orange-500 text-white border-orange-500'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <Images className="w-4 h-4" />
              <span>Multiple ID Card Photos (OCR)</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('csv')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border flex items-center justify-center gap-2 cursor-pointer transition-all ${
                tab === 'csv'
                  ? 'bg-orange-500 text-white border-orange-500'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>CSV / Excel Sheet Import</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div>
              <label className="block text-[10px] text-slate-400 font-semibold mb-1 uppercase">Target Tour</label>
              <select
                value={selectedTour}
                onChange={(e) => handleTourChange(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-slate-200 focus:outline-none focus:border-orange-500"
              >
                {tours.map(t => (
                  <option key={t.id} value={t.name}>{t.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 font-semibold mb-1 uppercase flex items-center gap-1">
                <Crown className="w-3 h-3 text-amber-400" />
                <span>Default Leader</span>
              </label>
              <input
                type="text"
                value={sharedLeader}
                onChange={(e) => setSharedLeader(e.target.value)}
                placeholder="Optional group leader"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-slate-200 focus:outline-none focus:border-orange-500"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 font-semibold mb-1 uppercase">Default Seat Type</label>
              <select
                value={sharedSeatType}
                onChange={(e) => setSharedSeatType(e.target.value as SeatType)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-slate-200 focus:outline-none focus:border-orange-500"
              >
                {SEAT_TYPE_OPTIONS.map(st => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 font-semibold mb-1 uppercase">Default Fee (₹)</label>
              <input
                type="number"
                value={sharedFee}
                onChange={(e) => setSharedFee(Number(e.target.value || 0))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-slate-200 font-mono focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Upload Dropzone */}
          {tab === 'ids' ? (
            <label className="block border-2 border-dashed border-slate-700 hover:border-orange-500/70 bg-slate-950/60 rounded-2xl p-5 text-center cursor-pointer transition-all">
              <input
                ref={idFilesRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleMultipleIdUpload}
                className="hidden"
              />
              {ocrProgress ? (
                <div className="flex flex-col items-center gap-2 py-2">
                  <Loader2 className="w-7 h-7 text-orange-400 animate-spin" />
                  <p className="text-sm font-bold text-white">
                    Scanning ID {ocrProgress.current} of {ocrProgress.total}: {ocrProgress.file}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1.5">
                  <Upload className="w-7 h-7 text-orange-400" />
                  <p className="text-sm font-bold text-white">
                    Select Multiple ID Card Photos (Aadhaar / Voter / PAN)
                  </p>
                  <p className="text-xs text-slate-400">
                    Hold Ctrl/Shift or select multiple photos at once — OCR extracts Name, Age & Gender for each
                  </p>
                </div>
              )}
            </label>
          ) : (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleDownloadSampleCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-400 text-xs font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Sample CSV Template</span>
                </button>
              </div>
              <label className="block border-2 border-dashed border-slate-700 hover:border-orange-500/70 bg-slate-950/60 rounded-2xl p-5 text-center cursor-pointer transition-all">
                <input
                  ref={csvFileRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCsvUpload}
                  className="hidden"
                />
                <div className="flex flex-col items-center gap-1.5">
                  <FileSpreadsheet className="w-7 h-7 text-emerald-400" />
                  <p className="text-sm font-bold text-white">
                    Click to Upload CSV Spreadsheet (.csv)
                  </p>
                  <p className="text-xs text-slate-400">
                    Columns supported: Full Name, Phone, Leader Name, Gender, Age, Address, Seat Type, Fee, Paid
                  </p>
                </div>
              </label>
            </div>
          )}

          {/* Review Table */}
          {rows.length > 0 && (
            <div className="overflow-x-auto border border-slate-800 rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 uppercase text-[10px]">
                  <tr>
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Devotee Name *</th>
                    <th className="py-2.5 px-3">Gender</th>
                    <th className="py-2.5 px-3">Age</th>
                    <th className="py-2.5 px-3">Phone</th>
                    <th className="py-2.5 px-3">Leader</th>
                    <th className="py-2.5 px-3">Fee (₹)</th>
                    <th className="py-2.5 px-3 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {rows.map((r, i) => (
                    <tr key={r.tempId} className={r.isDuplicate ? 'bg-rose-500/10' : 'bg-slate-900/40'}>
                      <td className="py-2 px-3 font-mono text-slate-400">
                        {i + 1}
                        {r.isDuplicate && (
                          <span className="block text-[9px] text-rose-400 font-bold">DUP</span>
                        )}
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={r.fullName}
                          onChange={(e) => updateRow(r.tempId, { fullName: e.target.value })}
                          className="w-40 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-white"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <select
                          value={r.gender}
                          onChange={(e) => updateRow(r.tempId, { gender: e.target.value as 'Male' | 'Female' })}
                          className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-white"
                        >
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                        </select>
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          value={r.age}
                          onChange={(e) => updateRow(r.tempId, { age: e.target.value === '' ? '' : Number(e.target.value) })}
                          className="w-16 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-white font-mono"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={r.phoneNumber}
                          onChange={(e) => updateRow(r.tempId, { phoneNumber: e.target.value })}
                          placeholder="Mobile #"
                          className="w-28 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-white font-mono"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={r.leaderName}
                          onChange={(e) => updateRow(r.tempId, { leaderName: e.target.value })}
                          placeholder="Leader"
                          className="w-28 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-white"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          value={r.agreedFee}
                          onChange={(e) => updateRow(r.tempId, { agreedFee: Number(e.target.value || 0) })}
                          className="w-20 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-white font-mono"
                        />
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => removeRow(r.tempId)}
                          className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                          title="Remove row"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between gap-3 flex-shrink-0">
          <div className="text-xs text-slate-400">
            {rows.some(r => r.isDuplicate) && (
              <span className="text-rose-400 font-semibold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Rows marked DUP match existing Name + Mobile</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleImportAll}
              disabled={rows.length === 0 || !!ocrProgress}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 disabled:opacity-50 text-white text-xs font-extrabold shadow-md shadow-orange-500/20 flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Register All ({rows.length})</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
