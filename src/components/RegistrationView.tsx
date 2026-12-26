import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  UserPlus,
  CheckCircle2,
  Phone,
  Compass,
  Calendar,
  Wallet,
  Users,
  ArrowRight,
  MapPin,
  AlertTriangle,
  Crown,
  Train,
  Sparkles,
  Armchair,
  ShieldCheck,
  CreditCard,
  Banknote,
  Smartphone,
  HeartPulse,
  UserCheck,
  Ticket,
  Camera,
  Upload,
  Images,
} from 'lucide-react';
import {
  PassengerRegistration,
  Tour,
  SeatType,
  SEAT_TYPE_OPTIONS,
  BERTH_PREFERENCE_OPTIONS,
  BerthPreference,
  DEFAULT_EMERGENCY_PHONES,
  normalizeEmergencyPhones,
} from '../types';
import { compressPassengerPhoto } from '../utils/photoHelper';
import { DuplicateEntryModal } from './DuplicateEntryModal';
import { IdCardScannerModal } from './IdCardScannerModal';
import { BulkRegistrationModal } from './BulkRegistrationModal';
import { ParsedIdCardData } from '../utils/idCardOcr';
import { COMMON_BOARDING_STATIONS } from '../utils/railway';
import {
  detectGenderSmart,
  recordGenderCorrection,
  learnGroupDefaults,
  getGroupDefaults,
} from '../utils/autoLearning';

interface RegistrationViewProps {
  registrations: PassengerRegistration[];
  onAddRegistration: (reg: PassengerRegistration) => void;
  onNavigateToRoster: () => void;
  tours: Tour[];
}

interface SuccessPopupData {
  regNumber: string;
  fullName: string;
  tourName: string;
  paidAmount: number;
  dueAmount: number;
  keepGroup: boolean;
}

const normalizePhone = (p: string) => {
  if (!p) return '';
  const digits = p.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return digits;
};

const normalizeName = (n: string) => {
  return (n || '').trim().toLowerCase().replace(/\s+/g, ' ');
};

export const RegistrationView: React.FC<RegistrationViewProps> = ({
  registrations,
  onAddRegistration,
  onNavigateToRoster,
  tours,
}) => {
  // Form State
  const [fullName, setFullName] = useState('');
  const [leaderName, setLeaderName] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female'>('Male');
  const [genderManuallySet, setGenderManuallySet] = useState(false);
  const [genderAutoSource, setGenderAutoSource] = useState<'learned' | 'database' | 'builtin' | null>(null);
  const [groupAutoFilled, setGroupAutoFilled] = useState(false);
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [age, setAge] = useState<number | ''>(45);
  const [seatNumber, setSeatNumber] = useState('');
  const [seatType, setSeatType] = useState<SeatType>('Sleeper Class (SL)');
  const [pnrNumber, setPnrNumber] = useState('');
  const [berthPreference, setBerthPreference] = useState<BerthPreference | string>('No Preference');
  const [boardingStation, setBoardingStation] = useState(tours[0]?.boardingStation || 'Durgapur (DGR)');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState(DEFAULT_EMERGENCY_PHONES);
  const [bloodGroup, setBloodGroup] = useState('');
  const [address, setAddress] = useState('');
  const [tourName, setTourName] = useState(tours[0]?.name || '');
  const [agreedFee, setAgreedFee] = useState<number | ''>(tours[0]?.defaultFee || 5000);
  const [paidAmount, setPaidAmount] = useState<number | ''>(0);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'UPI' | 'Bank Transfer'>('UPI');
  const [regDate, setRegDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [aadhaarUrl, setAadhaarUrl] = useState('');
  const aadhaarInputRef = useRef<HTMLInputElement | null>(null);

  // Auto-dismissing Animated Success Popup State
  const [successPopup, setSuccessPopup] = useState<SuccessPopupData | null>(null);
  const popupTimerRef = useRef<number | null>(null);

  // Duplicate Entry Verification State
  const [duplicateMatch, setDuplicateMatch] = useState<PassengerRegistration | null>(null);
  const [pendingRegData, setPendingRegData] = useState<PassengerRegistration | null>(null);
  const [pendingKeepGroup, setPendingKeepGroup] = useState(false);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [idScannerOpen, setIdScannerOpen] = useState(false);
  const [idScannerMode, setIdScannerMode] = useState<'camera' | 'upload'>('upload');
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);

  useEffect(() => {
    return () => {
      if (popupTimerRef.current) {
        window.clearTimeout(popupTimerRef.current);
      }
    };
  }, []);

  // Live real-time check: detects if entered Name & Mobile match a prior record
  const liveDuplicate = useMemo(() => {
    const cleanName = normalizeName(fullName);
    const cleanPhone = normalizePhone(phoneNumber);
    if (!cleanName || !cleanPhone || cleanPhone.length < 5) return null;

    return (
      registrations.find(r => {
        const matchName = normalizeName(r.fullName) === cleanName;
        const matchPhone = normalizePhone(r.phoneNumber) === cleanPhone;
        return matchName && matchPhone;
      }) || null
    );
  }, [fullName, phoneNumber, registrations]);

  // Auto-calculated Due amount in form
  const feeNum = Number(agreedFee || 0);
  const paidNum = Number(paidAmount || 0);
  const dueAmount = Math.max(0, feeNum - paidNum);
  const nextRegNumber = `REG-${1000 + registrations.length + 1}`;

  const selectedTourObj = tours.find(t => t.name === tourName);
  const isSeniorCitizen = typeof age === 'number' && age >= 60;

  // Derived list of distinct leader names entered so far
  const existingLeaders = useMemo(() => {
    const leaderSet = new Set<string>();
    registrations.forEach(r => {
      if (r.leaderName?.trim()) leaderSet.add(r.leaderName.trim());
    });
    return Array.from(leaderSet);
  }, [registrations]);

  const formatINR = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const handleTourChange = (selectedName: string) => {
    setTourName(selectedName);
    const matchedTour = tours.find(t => t.name === selectedName);
    if (matchedTour) {
      if (matchedTour.defaultFee > 0) setAgreedFee(matchedTour.defaultFee);
      if (matchedTour.boardingStation) setBoardingStation(matchedTour.boardingStation);
    }
  };

  // Auto calculate age from Date of Birth
  const handleDobChange = (newDob: string) => {
    setDateOfBirth(newDob);
    if (newDob) {
      const birth = new Date(newDob);
      const today = new Date();
      if (!isNaN(birth.getTime())) {
        let calculatedAge = today.getFullYear() - birth.getFullYear();
        const m = today.getMonth() - birth.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
          calculatedAge--;
        }
        if (calculatedAge >= 0 && calculatedAge <= 125) {
          setAge(calculatedAge);
        }
      }
    }
  };

  const showAutoDismissSuccessPopup = (data: SuccessPopupData) => {
    if (popupTimerRef.current) {
      window.clearTimeout(popupTimerRef.current);
    }
    setSuccessPopup(data);
    popupTimerRef.current = window.setTimeout(() => {
      setSuccessPopup(null);
      popupTimerRef.current = null;
    }, 2400);
  };

  const commitRegistration = (reg: PassengerRegistration, keepGroup: boolean = false) => {
    // Auto-learn from every confirmed/corrected registration
    recordGenderCorrection(reg.fullName, reg.gender);
    learnGroupDefaults(reg);

    onAddRegistration(reg);

    // Trigger animated auto-dismissing checkmark popup
    showAutoDismissSuccessPopup({
      regNumber: reg.registrationNumber,
      fullName: reg.fullName,
      tourName: reg.tourName,
      paidAmount: reg.paidAmount,
      dueAmount: reg.dueAmount,
      keepGroup,
    });

    // Reset Form fields
    setFullName('');
    setPhoneNumber('');
    setWhatsappNumber('');
    setEmergencyPhone(DEFAULT_EMERGENCY_PHONES);
    setBloodGroup('');
    setDateOfBirth('');
    setAge(45);
    setGender('Male');
    setGenderManuallySet(false);
    setGenderAutoSource(null);
    setGroupAutoFilled(false);
    setSeatNumber('');
    setPaidAmount(0);
    setNotes('');
    setPhotoUrl('');
    setAadhaarUrl('');
    setDuplicateMatch(null);
    setPendingRegData(null);
    setShowDuplicateModal(false);

    if (!keepGroup) {
      setLeaderName('');
      setAddress('');
      setSeatType('Sleeper Class (SL)');
      setPnrNumber('');
      setBerthPreference('No Preference');
    }
  };

  const handleProcessSubmit = (keepGroup: boolean = false) => {
    if (!fullName || !phoneNumber || !tourName || feeNum <= 0) {
      alert('Please fill in required fields (Name, Phone, Tour Name, and Agreed Fee).');
      return;
    }

    const regId = 'REG-' + (1000 + registrations.length + 1);

    let status: 'paid' | 'partial' | 'unpaid' | 'refunded' = 'unpaid';
    if (paidNum >= feeNum) status = 'paid';
    else if (paidNum > 0) status = 'partial';

    const newReg: PassengerRegistration = {
      id: 'reg-' + Date.now(),
      registrationNumber: regId,
      photoUrl: photoUrl || undefined,
      aadhaarUrl: aadhaarUrl || undefined,
      fullName: fullName.trim(),
      leaderName: leaderName.trim() || undefined,
      gender,
      dateOfBirth: dateOfBirth || undefined,
      age: age ? Number(age) : undefined,
      seatNumber: seatNumber.trim() ? seatNumber.trim().toUpperCase() : undefined,
      seatType: seatType || 'None',
      pnrNumber: pnrNumber.trim() || undefined,
      berthPreference: berthPreference !== 'No Preference' ? berthPreference : undefined,
      boardingStation: boardingStation.trim() || undefined,
      phoneNumber: phoneNumber.trim(),
      whatsappNumber: (whatsappNumber || phoneNumber).trim(),
      emergencyPhone: normalizeEmergencyPhones(emergencyPhone),
      bloodGroup: bloodGroup.trim() || undefined,
      address: address.trim(),
      tourName: tourName.trim(),
      registrationDate: regDate,
      agreedFee: feeNum,
      paidAmount: paidNum,
      dueAmount: dueAmount,
      refundAmount: 0,
      refundStatus: 'not_refunded',
      paymentMethod,
      notes: notes.trim(),
      status,
    };

    // Check if Name & Mobile match an existing prior entry
    const existingDuplicate =
      liveDuplicate ||
      registrations.find(r => {
        const matchName = normalizeName(r.fullName) === normalizeName(fullName);
        const matchPhone = normalizePhone(r.phoneNumber) === normalizePhone(phoneNumber);
        return matchName && matchPhone;
      });

    if (existingDuplicate) {
      setDuplicateMatch(existingDuplicate);
      setPendingRegData(newReg);
      setPendingKeepGroup(keepGroup);
      setShowDuplicateModal(true);
      return;
    }

    commitRegistration(newReg, keepGroup);
  };

  const handleFullNameChange = (value: string) => {
    setFullName(value);
    if (!genderManuallySet) {
      const detected = detectGenderSmart(value, registrations);
      if (detected) {
        setGender(detected.gender);
        setGenderAutoSource(detected.source);
      } else {
        setGenderAutoSource(null);
      }
    }
  };

  const handleLeaderNameChange = (value: string) => {
    setLeaderName(value);
    const defaults = getGroupDefaults(value, registrations);
    if (defaults) {
      if (defaults.boardingStation) setBoardingStation(defaults.boardingStation);
      if (defaults.address && !address.trim()) setAddress(defaults.address);
      if (defaults.seatType) setSeatType(defaults.seatType);
      setGroupAutoFilled(true);
    } else {
      setGroupAutoFilled(false);
    }
  };

  const handleApplyIdCardData = (data: ParsedIdCardData) => {
    if (data.fullName) {
      setFullName(data.fullName);
      if (!data.gender) {
        const detected = detectGenderSmart(data.fullName, registrations);
        if (detected) {
          setGender(detected.gender);
          setGenderAutoSource(detected.source);
          setGenderManuallySet(false);
        }
      }
    }
    if (data.gender) {
      setGender(data.gender);
      setGenderManuallySet(true);
      setGenderAutoSource(null);
    }
    if (data.dateOfBirth) {
      setDateOfBirth(data.dateOfBirth);
    }
    if (data.age !== undefined) {
      setAge(data.age);
    }
    if (data.phoneNumber && !phoneNumber.trim()) {
      setPhoneNumber(data.phoneNumber);
    }
    if (data.address && !address.trim()) {
      setAddress(data.address);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleProcessSubmit(false);
  };

  const inputCls =
    'w-full bg-slate-950/90 border border-slate-800 hover:border-slate-700 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 rounded-xl px-3.5 py-2.5 text-slate-100 text-sm transition-all focus:outline-none placeholder:text-slate-600';

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-8">
      {/* Auto-Dismissing Animated Success Popup */}
      {successPopup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none bg-black/35 backdrop-blur-[2px]"
          aria-live="polite"
        >
          <div className="animate-popup-spring w-full max-w-sm bg-slate-900 border border-emerald-500/40 rounded-3xl shadow-2xl shadow-emerald-500/20 overflow-hidden">
            <div className="p-6 text-center space-y-3">
              {/* Animated SVG Checkmark */}
              <div className="mx-auto w-20 h-20 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center shadow-inner">
                <svg className="w-14 h-14" viewBox="0 0 52 52">
                  <circle
                    className="animate-check-circle"
                    cx="26"
                    cy="26"
                    r="23"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  <path
                    className="animate-check-tick"
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 27l7 7 15-15"
                  />
                </svg>
              </div>

              <div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[11px] font-mono font-bold uppercase tracking-wider mb-1.5">
                  <CheckCircle2 className="w-3 h-3" />
                  PASS #{successPopup.regNumber}
                </span>
                <h3 className="text-xl font-black text-white tracking-tight">
                  Registration Successful!
                </h3>
                <p className="text-sm font-bold text-orange-400 mt-0.5 truncate">
                  {successPopup.fullName}
                </p>
                <p className="text-xs text-slate-400 truncate">
                  {successPopup.tourName}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl py-2 px-3">
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">Paid</span>
                  <strong className="text-emerald-400 font-mono text-sm">
                    {formatINR(successPopup.paidAmount)}
                  </strong>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl py-2 px-3">
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">Due</span>
                  <strong className={`font-mono text-sm ${successPopup.dueAmount > 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                    {formatINR(successPopup.dueAmount)}
                  </strong>
                </div>
              </div>

              {successPopup.keepGroup && (
                <p className="text-[11px] text-amber-300 font-semibold">
                  Leader & PNR preserved for next family member
                </p>
              )}
            </div>

            {/* Auto-close shrinking progress bar */}
            <div className="h-1.5 w-full bg-slate-800">
              <div className="animate-popup-progress h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-400" />
            </div>
          </div>
        </div>
      )}

      {/* Upgraded Hero Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-slate-900 to-orange-950/40 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center shadow-lg shadow-orange-500/25 flex-shrink-0">
              <UserPlus className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  Pilgrim Registration Desk
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-500/15 border border-orange-500/30 text-orange-400 text-[11px] font-mono font-bold">
                  <Sparkles className="w-3 h-3" />
                  Next: {nextRegNumber}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Register devotees, assign group leaders & railway preferences, and log advance payments in one flow.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap flex-shrink-0">
            <button
              type="button"
              onClick={() => {
                setIdScannerMode('camera');
                setIdScannerOpen(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl text-xs font-extrabold transition-all cursor-pointer shadow-md shadow-orange-500/20"
              title="Capture Aadhaar / Voter / PAN with camera to auto-fill"
            >
              <Camera className="w-4 h-4" />
              <span>Capture ID</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIdScannerMode('upload');
                setIdScannerOpen(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-slate-950/80 border border-orange-500/40 hover:border-orange-500 hover:bg-slate-800 text-orange-300 hover:text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md"
              title="Upload Aadhaar / Voter / PAN photo to auto-fill"
            >
              <Upload className="w-4 h-4 text-orange-400" />
              <span>Upload ID</span>
            </button>
            <button
              type="button"
              onClick={() => setBulkUploadOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold transition-all cursor-pointer shadow-md shadow-emerald-600/20"
              title="Bulk upload multiple ID cards or a CSV sheet"
            >
              <Images className="w-4 h-4" />
              <span>Bulk Upload</span>
            </button>
            <button
              type="button"
              onClick={onNavigateToRoster}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-950/80 border border-slate-700/80 hover:border-orange-500/60 hover:bg-slate-800 text-slate-200 hover:text-white rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-md"
            >
              <Users className="w-4 h-4 text-orange-400" />
              <span>Roster ({registrations.length})</span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Registration Form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Card 1: Tour & Schedule */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-xs font-black">
                1
              </span>
              <Compass className="w-4 h-4" />
              <span>Tour & Pilgrimage Selection</span>
            </h3>
            {selectedTourObj && (
              <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
                Fee: {formatINR(selectedTourObj.defaultFee)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1.5 text-xs">
                Tour / Yatra *
              </label>
              {tours.length > 0 ? (
                <select
                  required
                  value={tourName}
                  onChange={(e) => handleTourChange(e.target.value)}
                  className={`${inputCls} font-semibold cursor-pointer`}
                >
                  <option value="">Select a Tour</option>
                  {tours.map(t => (
                    <option key={t.id} value={t.name}>
                      {t.code} — {t.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  required
                  value={tourName}
                  onChange={(e) => setTourName(e.target.value)}
                  placeholder="e.g. Mayapur Dham Yatra 2026"
                  className={inputCls}
                />
              )}
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1.5 text-xs">
                Registration Date *
              </label>
              <input
                type="date"
                required
                value={regDate}
                onChange={(e) => setRegDate(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          {selectedTourObj && (
            <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-orange-400" />
                Destination: <strong className="text-slate-200">{selectedTourObj.destination}</strong>
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-orange-400" />
                Schedule: <strong className="text-slate-200">{selectedTourObj.startDate} → {selectedTourObj.endDate}</strong>
              </span>
              {(selectedTourObj.transportType === 'train' ||
                selectedTourObj.transportType === 'mixed' ||
                selectedTourObj.trainNumber ||
                selectedTourObj.trainName) && (
                <span className="flex items-center gap-1.5 text-sky-400">
                  <Train className="w-3.5 h-3.5 text-sky-400" />
                  Train:{' '}
                  <strong className="text-sky-300">
                    {selectedTourObj.trainNumber ? `${selectedTourObj.trainNumber} - ` : ''}
                    {selectedTourObj.trainName || 'Train Yatra'}
                  </strong>
                  {selectedTourObj.boardingStation && (
                    <span className="text-slate-400 font-normal">
                      ({selectedTourObj.boardingStation})
                    </span>
                  )}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Card 2: Personal & Contact Details */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-xs font-black">
                2
              </span>
              <UserCheck className="w-4 h-4" />
              <span>Devotee Identity & Contact</span>
            </h3>
            {isSeniorCitizen && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold">
                <ShieldCheck className="w-3.5 h-3.5" />
                Senior Citizen (Lower Berth Priority)
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-slate-300 font-semibold mb-1.5 text-xs">
                Passenger Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => handleFullNameChange(e.target.value)}
                placeholder="e.g. Gouranga Das Adhikari"
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-slate-300 font-semibold mb-1.5 text-xs flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-orange-400" />
                  <span>Passenger Photo (যাত্রীর ছবি)</span>
                </span>
                <span className="text-[10px] text-slate-400 font-normal">Optional</span>
              </label>
              <div className="flex items-center gap-3 bg-slate-950/60 border border-slate-800 rounded-xl p-2.5">
                <div className="w-12 h-12 rounded-full bg-slate-800 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                  {photoUrl ? (
                    <img src={photoUrl} alt="Passenger" className="w-full h-full object-cover" />
                  ) : (
                    <Users className="w-5 h-5 text-slate-500" />
                  )}
                </div>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const compressed = await compressPassengerPhoto(file);
                      setPhotoUrl(compressed);
                    } catch {
                      alert('Failed to process image. Please choose another photo.');
                    }
                    e.target.value = '';
                  }}
                />
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-orange-500/15 hover:bg-orange-500/25 text-orange-300 border border-orange-500/30 rounded-lg text-xs font-bold cursor-pointer transition-all"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{photoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                  </button>
                  {photoUrl && (
                    <button
                      type="button"
                      onClick={() => setPhotoUrl('')}
                      className="px-2.5 py-1.5 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-slate-300 font-semibold mb-1.5 text-xs flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Aadhaar / ID Card (আধার কার্ড)</span>
                </span>
                <span className="text-[10px] text-slate-400 font-normal">Optional</span>
              </label>
              <div className="flex items-center gap-3 bg-slate-950/60 border border-slate-800 rounded-xl p-2.5">
                <div className="w-16 h-12 rounded-lg bg-slate-800 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                  {aadhaarUrl ? (
                    <img src={aadhaarUrl} alt="Aadhaar ID" className="w-full h-full object-cover" />
                  ) : (
                    <ShieldCheck className="w-5 h-5 text-slate-500" />
                  )}
                </div>
                <input
                  ref={aadhaarInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const compressed = await compressPassengerPhoto(file, 540, 0.65);
                      setAadhaarUrl(compressed);
                    } catch {
                      alert('Failed to process Aadhaar image. Please choose another file.');
                    }
                    e.target.value = '';
                  }}
                />
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => aadhaarInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 rounded-lg text-xs font-bold cursor-pointer transition-all"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{aadhaarUrl ? 'Change Aadhaar' : 'Upload Aadhaar'}</span>
                  </button>
                  {aadhaarUrl && (
                    <button
                      type="button"
                      onClick={() => setAadhaarUrl('')}
                      className="px-2.5 py-1.5 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-slate-300 font-semibold mb-1.5 text-xs flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5 text-amber-400" />
                  <span>Leader's Name (দলনেতা / লিডার)</span>
                </span>
                <span className="text-[10px] text-amber-400 font-normal">
                  {groupAutoFilled ? '🧠 Group defaults applied' : 'Optional'}
                </span>
              </label>
              <input
                type="text"
                list="leaders-suggestion-list"
                value={leaderName}
                onChange={(e) => handleLeaderNameChange(e.target.value)}
                placeholder="e.g. HG Govinda Das / Ramesh Prabhu"
                className={inputCls}
              />
              <datalist id="leaders-suggestion-list">
                {existingLeaders.map(l => (
                  <option key={l} value={l} />
                ))}
              </datalist>
            </div>

            {/* Interactive Gender Pills (Male & Female only) */}
            <div className="sm:col-span-2">
              <label className="block text-slate-300 font-semibold mb-1.5 text-xs flex items-center justify-between">
                <span>Gender *</span>
                {genderAutoSource && (
                  <span className="text-[10px] text-emerald-400 font-semibold">
                    {genderAutoSource === 'learned' || genderAutoSource === 'database'
                      ? '🧠 Learned'
                      : '✨ Auto-detected'}
                  </span>
                )}
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    { value: 'Male', label: 'Male (পুরুষ)' },
                    { value: 'Female', label: 'Female (মহিলা)' },
                  ] as const
                ).map(g => (
                  <button
                    type="button"
                    key={g.value}
                    onClick={() => {
                      setGender(g.value);
                      setGenderManuallySet(true);
                      setGenderAutoSource(null);
                    }}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      gender === g.value
                        ? 'bg-orange-500/20 text-orange-400 border-orange-500 shadow-xs'
                        : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1.5 text-xs flex items-center justify-between">
                <span>Date of Birth</span>
                <span className="text-[10px] text-orange-400 font-normal">DOB</span>
              </label>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => handleDobChange(e.target.value)}
                className={`${inputCls} font-mono`}
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1.5 text-xs flex items-center justify-between">
                <span>Age (Years)</span>
                {dateOfBirth && <span className="text-[10px] text-emerald-400 font-normal">Auto-calc</span>}
              </label>
              <input
                type="number"
                min="1"
                max="120"
                value={age}
                onChange={(e) => setAge(e.target.value === '' ? '' : Number(e.target.value))}
                placeholder="e.g. 45"
                className={`${inputCls} font-mono`}
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1.5 text-xs flex items-center gap-1">
                <Phone className="w-3 h-3 text-orange-400" />
                <span>Phone Number *</span>
              </label>
              <input
                type="text"
                required
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+91 98300 00000"
                className={`${inputCls} font-mono`}
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1.5 text-xs flex items-center justify-between">
                <span>WhatsApp Number</span>
                {phoneNumber && whatsappNumber !== phoneNumber && (
                  <button
                    type="button"
                    onClick={() => setWhatsappNumber(phoneNumber)}
                    className="text-[10px] text-orange-400 hover:underline font-semibold cursor-pointer"
                  >
                    Same as Phone
                  </button>
                )}
              </label>
              <input
                type="text"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="Optional (if different)"
                className={`${inputCls} font-mono`}
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1.5 text-xs flex items-center justify-between">
                <span>Emergency Phone</span>
                <span className="text-[10px] text-rose-400 font-normal">For ID Card</span>
              </label>
              <input
                type="text"
                value={emergencyPhone}
                onChange={(e) => setEmergencyPhone(e.target.value)}
                placeholder="Family / kin contact"
                className={`${inputCls} font-mono`}
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1.5 text-xs flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <HeartPulse className="w-3 h-3 text-rose-400" />
                  <span>Blood Group</span>
                </span>
                <span className="text-[10px] text-slate-500 font-normal">Optional</span>
              </label>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className={`${inputCls} cursor-pointer`}
              >
                <option value="">Not Specified</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
              </select>
            </div>
          </div>

          {/* Live Duplicate Warning */}
          {liveDuplicate && (
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-3 text-xs text-rose-200 animate-in fade-in">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-bold text-rose-400 text-sm flex items-center gap-1.5">
                  <span>Duplicate Entry Alert</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-mono">
                    #{liveDuplicate.registrationNumber}
                  </span>
                </div>
                <p className="text-slate-300">
                  A devotee with Name <strong className="text-white">"{liveDuplicate.fullName}"</strong> and Mobile{' '}
                  <strong className="text-white font-mono">{liveDuplicate.phoneNumber}</strong> was already registered on{' '}
                  <strong className="text-white font-mono">{liveDuplicate.registrationDate}</strong> for{' '}
                  <strong className="text-amber-300">{liveDuplicate.tourName}</strong>.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Card 3: Travel, Railway & Address */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
          <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-sky-400 flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-xs font-black">
              3
            </span>
            <Armchair className="w-4 h-4" />
            <span>Travel, Railway & Address Details</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-slate-300 font-semibold mb-1.5 text-xs">
                Seat Type (Drop Down Menu) *
              </label>
              <select
                value={seatType}
                onChange={(e) => setSeatType(e.target.value as SeatType)}
                className={`${inputCls} font-medium cursor-pointer`}
              >
                {SEAT_TYPE_OPTIONS.map((st) => (
                  <option key={st} value={st} className="bg-slate-900 text-slate-100">
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1.5 text-xs flex items-center justify-between">
                <span>Seat # (Direct Entry)</span>
                <span className="text-[10px] text-amber-400/90 font-normal">Optional</span>
              </label>
              <input
                type="text"
                value={seatNumber}
                onChange={(e) => setSeatNumber(e.target.value)}
                placeholder="e.g. 1A, 12, S-3"
                className={`${inputCls} font-mono uppercase`}
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1.5 text-xs flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Ticket className="w-3 h-3 text-sky-400" />
                  <span>Train PNR #</span>
                </span>
                <span className="text-[10px] text-sky-400 font-normal">Optional</span>
              </label>
              <input
                type="text"
                value={pnrNumber}
                onChange={(e) => setPnrNumber(e.target.value)}
                placeholder="e.g. 642-1234567"
                className={`${inputCls} font-mono uppercase focus:border-sky-500`}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-slate-300 font-semibold mb-1.5 text-xs flex items-center justify-between">
                <span>Berth Preference (বার্থ পছন্দ)</span>
                <span className="text-[10px] text-emerald-400 font-normal">Senior Priority</span>
              </label>
              <select
                value={berthPreference}
                onChange={(e) => setBerthPreference(e.target.value)}
                className={`${inputCls} font-medium cursor-pointer focus:border-sky-500`}
              >
                {BERTH_PREFERENCE_OPTIONS.map((bp) => (
                  <option key={bp} value={bp} className="bg-slate-900 text-slate-100">
                    {bp}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-slate-300 font-semibold mb-1.5 text-xs flex items-center justify-between">
                <span>Boarding Station (ছাড়ার স্টেশন)</span>
                <span className="text-[10px] text-slate-500 font-normal">Optional</span>
              </label>
              <input
                type="text"
                value={boardingStation}
                onChange={(e) => setBoardingStation(e.target.value)}
                placeholder="e.g. Durgapur (DGR)"
                list="reg-boarding-stn-list"
                className={`${inputCls} focus:border-sky-500`}
              />
              <datalist id="reg-boarding-stn-list">
                {COMMON_BOARDING_STATIONS.map((st) => (
                  <option key={st} value={st} />
                ))}
              </datalist>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-slate-300 font-semibold mb-1.5 text-xs">
                City / Residential Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Kolkata, West Bengal"
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-slate-300 font-semibold mb-1.5 text-xs">
                Special Notes / Requests
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Front seat for senior citizen, prasadam diet"
                className={inputCls}
              />
            </div>
          </div>
        </div>

        {/* Card 4: Financial Agreement & Payment */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-xs font-black">
                4
              </span>
              <Wallet className="w-4 h-4" />
              <span>Financial Agreement & Payment</span>
            </h3>

            {/* Quick Advance Chips */}
            {feeNum > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setPaidAmount(0)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                    paidNum === 0
                      ? 'bg-slate-800 text-white border-slate-600'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  ₹0 (Unpaid)
                </button>
                <button
                  type="button"
                  onClick={() => setPaidAmount(Math.round(feeNum * 0.5))}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                    paidNum === Math.round(feeNum * 0.5)
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  50% Advance
                </button>
                <button
                  type="button"
                  onClick={() => setPaidAmount(feeNum)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                    paidNum === feeNum
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  Full Paid
                </button>
              </div>
            )}
          </div>

          <div className="bg-slate-950/75 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-slate-400 font-semibold mb-1.5 text-xs">
                  Agreed Tour Fee (₹) *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={agreedFee}
                  onChange={(e) => setAgreedFee(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 font-mono text-white text-base font-bold focus:outline-none focus:border-orange-500"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">Total agreed payable fee</span>
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1.5 text-xs">
                  Initial Paid / Advance (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  max={feeNum}
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 font-mono text-emerald-400 text-base font-bold focus:outline-none focus:border-emerald-500"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">Logs to Total Earning</span>
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1.5 text-xs">
                  Auto-Calculated Due (₹)
                </label>
                <div className="w-full bg-slate-900/60 border border-slate-800 rounded-xl px-3.5 py-2.5 font-mono text-base font-bold flex items-center justify-between">
                  <span className={dueAmount > 0 ? 'text-rose-400' : 'text-emerald-400'}>
                    {formatINR(dueAmount)}
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-md uppercase font-sans font-bold ${
                      dueAmount > 0
                        ? 'bg-rose-500/15 text-rose-400'
                        : 'bg-emerald-500/15 text-emerald-400'
                    }`}
                  >
                    {dueAmount > 0 ? 'Pending' : 'Cleared'}
                  </span>
                </div>
                <span className="text-[10px] text-slate-500 mt-1 block">Logs to Outstanding Due</span>
              </div>
            </div>

            {/* Payment Method Selector if Advance is Paid */}
            {paidNum > 0 && (
              <div className="pt-3 border-t border-slate-800/80">
                <label className="block text-slate-300 font-semibold mb-2 text-xs">
                  Advance Payment Method *
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {(
                    [
                      { id: 'UPI', label: 'UPI / QR', icon: Smartphone },
                      { id: 'Cash', label: 'Cash', icon: Banknote },
                      { id: 'Bank Transfer', label: 'Bank Transfer', icon: CreditCard },
                    ] as const
                  ).map(method => {
                    const Icon = method.icon;
                    return (
                      <button
                        type="button"
                        key={method.id}
                        onClick={() => setPaymentMethod(method.id)}
                        className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          paymentMethod === method.id
                            ? 'bg-orange-500/20 text-orange-400 border-orange-500'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{method.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky/Bottom Action Bar */}
        <div className="bg-slate-900/95 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-xl grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleProcessSubmit(true)}
            className="w-full py-3.5 bg-slate-950 border-2 border-orange-500/50 hover:border-orange-500 hover:bg-slate-800 text-orange-400 hover:text-orange-300 font-extrabold rounded-2xl shadow-lg transition-all cursor-pointer text-xs sm:text-sm flex items-center justify-center gap-2 group active:scale-95"
          >
            <Crown className="w-4 h-4 text-orange-400 group-hover:scale-110 transition-transform" />
            <span>Save & Add Next in Group</span>
          </button>

          <button
            type="submit"
            className="w-full py-3.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-black rounded-2xl shadow-xl shadow-orange-500/25 transition-all cursor-pointer text-xs sm:text-sm flex items-center justify-center gap-2 active:scale-95"
          >
            <UserPlus className="w-5 h-5" />
            <span>Complete Registration</span>
          </button>
        </div>
      </form>

      {/* Footer Notice */}
      <div className="text-center text-xs text-slate-500">
        All registrations automatically update <strong>Total Earning</strong>, <strong>Outstanding Due</strong>, and appear in{' '}
        <button
          onClick={onNavigateToRoster}
          className="text-orange-400 hover:underline font-semibold cursor-pointer"
        >
          Registered Passengers Roster
        </button>.
      </div>

      {/* Duplicate Entry Verification Popup Modal */}
      <DuplicateEntryModal
        isOpen={showDuplicateModal}
        onClose={() => {
          setShowDuplicateModal(false);
          setPendingRegData(null);
        }}
        duplicate={duplicateMatch}
        onProceedAnyway={pendingRegData ? () => commitRegistration(pendingRegData, pendingKeepGroup) : undefined}
        onViewExisting={() => {
          setShowDuplicateModal(false);
          setPendingRegData(null);
          onNavigateToRoster();
        }}
        viewExistingLabel="View in Roster"
        isDevoteePortal={false}
      />

      {/* ID Card OCR Capture & Upload Modal */}
      <IdCardScannerModal
        isOpen={idScannerOpen}
        initialMode={idScannerMode}
        onClose={() => setIdScannerOpen(false)}
        onApplyExtracted={handleApplyIdCardData}
      />

      {/* Bulk Upload Modal (Multiple IDs OCR + CSV Import) */}
      <BulkRegistrationModal
        isOpen={bulkUploadOpen}
        onClose={() => setBulkUploadOpen(false)}
        tours={tours}
        existingRegistrations={registrations}
        onBulkAddRegistrations={(regs) => {
          regs.forEach(r => onAddRegistration(r));
          if (regs.length > 0) {
            const totalPaid = regs.reduce((s, r) => s + r.paidAmount, 0);
            const totalDue = regs.reduce((s, r) => s + r.dueAmount, 0);
            showAutoDismissSuccessPopup({
              regNumber: `${regs.length} PASSES`,
              fullName: `${regs.length} Devotees Registered`,
              tourName: regs[0].tourName,
              paidAmount: totalPaid,
              dueAmount: totalDue,
              keepGroup: false,
            });
          }
        }}
      />
    </div>
  );
};
