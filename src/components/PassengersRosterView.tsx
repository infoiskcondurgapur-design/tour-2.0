import React, { useState, useMemo } from 'react';
import { 
  Users, 
  Search, 
  RotateCcw, 
  Trash2, 
  Wallet, 
  AlertCircle, 
  DollarSign, 
  Compass, 
  UserPlus, 
  CheckCircle2, 
  X, 
  CreditCard, 
  Phone, 
  Calendar, 
  FileCheck, 
  ArrowRight, 
  Edit3, 
  UserCheck, 
  Check, 
  AlertTriangle, 
  Crown,
  Printer,
  Share2,
  Sparkles,
  QrCode,
  Camera,
  Upload,
  Luggage,
  Send
} from 'lucide-react';
import { PassengerRegistration, Tour, RefundStatus, SeatType, SEAT_TYPE_OPTIONS } from '../types';
import { compressPassengerPhoto } from '../utils/photoHelper';
import { PilgrimBadgesModal } from './PilgrimBadgesModal';
import { BroadcastKitModal } from './BroadcastKitModal';
import {
  isWhatsAppWebhookConfigured,
  buildPilgrimPassSummaryMessage,
  sendWhatsAppWebhookMessage,
} from '../lib/whatsappWebhook';

interface PassengersRosterViewProps {
  registrations: PassengerRegistration[];
  onDeleteRegistration: (id: string) => void;
  onUpdateRegistration: (registration: PassengerRegistration) => void;
  onProcessRefund: (
    regId: string,
    refundAmount: number,
    refundReason: string,
    refundMethod: 'Cash' | 'UPI' | 'Bank Transfer',
    cancelBooking: boolean
  ) => void;
  onNavigateToRegistration: () => void;
  tours: Tour[];
  initialTourFilter?: string;
}

export const PassengersRosterView: React.FC<PassengersRosterViewProps> = ({
  registrations,
  onDeleteRegistration,
  onUpdateRegistration,
  onProcessRefund,
  onNavigateToRegistration,
  tours,
  initialTourFilter,
}) => {
  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [tourFilter, setTourFilter] = useState(initialTourFilter || 'ALL');

  React.useEffect(() => {
    if (initialTourFilter) {
      setTourFilter(initialTourFilter);
    }
  }, [initialTourFilter]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [refundStatusFilter, setRefundStatusFilter] = useState('ALL');
  const [boardingFilter, setBoardingFilter] = useState<'ALL' | 'BOARDED' | 'NOT_BOARDED'>('ALL');
  const [leaderFilter, setLeaderFilter] = useState<string>('ALL');

  // Modals for Badge/Luggage Printing & WhatsApp Broadcast Kit
  const [showBadgesModal, setShowBadgesModal] = useState(false);
  const [badgesInitialMode, setBadgesInitialMode] = useState<'id_card' | 'luggage_tag'>('id_card');
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [sendingWaId, setSendingWaId] = useState<string | null>(null);

  const handleSendPilgrimWhatsApp = async (reg: PassengerRegistration) => {
    if (!isWhatsAppWebhookConfigured()) {
      setShowBroadcastModal(true);
      setSuccessNotice('Configure your WhatsApp Webhook URL & API Key in "Webhook API (Setup)" first.');
      setTimeout(() => setSuccessNotice(null), 4500);
      return;
    }
    setSendingWaId(reg.id);
    const res = await sendWhatsAppWebhookMessage({
      phone: reg.whatsappNumber || reg.phoneNumber,
      name: reg.fullName,
      message: buildPilgrimPassSummaryMessage(reg),
    });
    setSendingWaId(null);
    if (res.ok) {
      setSuccessNotice(`✓ WhatsApp sent to ${reg.fullName} (${reg.whatsappNumber || reg.phoneNumber})!`);
    } else {
      setSuccessNotice(`⚠ WhatsApp failed for ${reg.fullName}: ${res.error}`);
    }
    setTimeout(() => setSuccessNotice(null), 4500);
  };

  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  // Edit Passenger Modal State
  const [editingTarget, setEditingTarget] = useState<PassengerRegistration | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editLeaderName, setEditLeaderName] = useState('');
  const [editGender, setEditGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [editDateOfBirth, setEditDateOfBirth] = useState('');
  const [editAge, setEditAge] = useState<number | ''>(45);
  const [editPhoneNumber, setEditPhoneNumber] = useState('');
  const [editWhatsappNumber, setEditWhatsappNumber] = useState('');
  const [editEmergencyPhone, setEditEmergencyPhone] = useState('');
  const [editBloodGroup, setEditBloodGroup] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editTourName, setEditTourName] = useState('');
  const [editAgreedFee, setEditAgreedFee] = useState<number | ''>(5000);
  const [editPaidAmount, setEditPaidAmount] = useState<number | ''>(0);
  const [editPaymentMethod, setEditPaymentMethod] = useState<'Cash' | 'UPI' | 'Bank Transfer'>('UPI');
  const [editSeatNumber, setEditSeatNumber] = useState('');
  const [editSeatType, setEditSeatType] = useState<SeatType>('None');
  const [editPnrNumber, setEditPnrNumber] = useState('');
  const [editBerthPreference, setEditBerthPreference] = useState('');
  const [editBoardingStation, setEditBoardingStation] = useState('');
  const [editBoarded, setEditBoarded] = useState(false);
  const [editNotes, setEditNotes] = useState('');
  const [editPhotoUrl, setEditPhotoUrl] = useState('');
  const editPhotoInputRef = React.useRef<HTMLInputElement | null>(null);
  const [editAadhaarUrl, setEditAadhaarUrl] = useState('');
  const editAadhaarInputRef = React.useRef<HTMLInputElement | null>(null);
  const [editRoomNumber, setEditRoomNumber] = useState('');
  const [editStatus, setEditStatus] = useState<'paid' | 'partial' | 'unpaid' | 'refunded'>('unpaid');
  const [editPasscode, setEditPasscode] = useState('');
  const [editPasscodeError, setEditPasscodeError] = useState('');

  // Delete Confirmation Modal State
  const [deleteConfirmTarget, setDeleteConfirmTarget] = useState<PassengerRegistration | null>(null);

  // Refund Modal State
  const [refundTarget, setRefundTarget] = useState<PassengerRegistration | null>(null);
  const [refundAmountInput, setRefundAmountInput] = useState<number | ''>('');
  const [refundReasonInput, setRefundReasonInput] = useState('Pilgrim Cancelled Booking');
  const [customReason, setCustomReason] = useState('');
  const [refundMethodInput, setRefundMethodInput] = useState<'Cash' | 'UPI' | 'Bank Transfer'>('UPI');
  const [cancelBookingChecked, setCancelBookingChecked] = useState(true);

  const formatINR = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  // 1-Tap Boarding Toggle
  const handleToggleBoarding = (reg: PassengerRegistration) => {
    const nextBoarded = !reg.boarded;
    const updated: PassengerRegistration = {
      ...reg,
      boarded: nextBoarded,
    };
    onUpdateRegistration(updated);
    setSuccessNotice(
      nextBoarded
        ? `✓ Devotee "${reg.fullName}" marked as Boarded / Present (উপস্থিত)!`
        : `Devotee "${reg.fullName}" marked as Not Boarded (অনুপস্থিত).`
    );
    setTimeout(() => setSuccessNotice(null), 3500);
  };

  // Open Edit Modal for a user
  const handleOpenEditModal = (reg: PassengerRegistration) => {
    setEditingTarget(reg);
    setEditFullName(reg.fullName);
    setEditLeaderName(reg.leaderName || '');
    setEditGender(reg.gender || 'Male');
    setEditDateOfBirth(reg.dateOfBirth || '');
    setEditAge(reg.age ?? '');
    setEditPhoneNumber(reg.phoneNumber);
    setEditWhatsappNumber(reg.whatsappNumber || '');
    setEditEmergencyPhone(reg.emergencyPhone || '');
    setEditBloodGroup(reg.bloodGroup || '');
    setEditAddress(reg.address || '');
    setEditTourName(reg.tourName);
    setEditAgreedFee(reg.agreedFee);
    setEditPaidAmount(reg.paidAmount);
    setEditPaymentMethod(reg.paymentMethod || 'UPI');
    setEditSeatNumber(reg.seatNumber || '');
    setEditSeatType(reg.seatType || 'None');
    setEditPnrNumber(reg.pnrNumber || '');
    setEditBerthPreference(reg.berthPreference || '');
    setEditBoardingStation(reg.boardingStation || '');
    setEditBoarded(reg.boarded || false);
    // Strip any legacy internal tags so user notes field only contains genuine text
    const cleanUserNotes = (reg.notes || '')
      .replace(/(?:^|\s*\|\s*)Seat Type:\s*[^|,\n\]]+/gi, '')
      .replace(/(?:^|\s*\|\s*)\[SeatType:\s*[^\]]+\]/gi, '')
      .replace(/(?:^|\s*\|\s*)Leader(?:'s)?(?:\s*Name)?:\s*[^|,\n\]]+/gi, '')
      .replace(/(?:^|\s*\|\s*)\[Leader:\s*[^\]]+\]/gi, '')
      .replace(/(?:^|\s*\|\s*)\[Boarded:\s*[^\]]+\]/gi, '')
      .replace(/(?:^|\s*\|\s*)\[Emergency:\s*[^\]]+\]/gi, '')
      .replace(/(?:^|\s*\|\s*)\[Blood:\s*[^\]]+\]/gi, '')
      .replace(/(?:^|\s*\|\s*)\[PNR:\s*[^\]]+\]/gi, '')
      .replace(/(?:^|\s*\|\s*)\[Berth:\s*[^\]]+\]/gi, '')
      .replace(/(?:^|\s*\|\s*)\[Station:\s*[^\]]+\]/gi, '')
      .replace(/(?:^|\s*\|\s*)\[Photo:\s*[^\]]+\]/gi, '')
      .replace(/(?:^|\s*\|\s*)\[Aadhaar:\s*[^\]]+\]/gi, '')
      .replace(/(?:^|\s*\|\s*)\[Room:\s*[^\]]+\]/gi, '')
      .replace(/^[\s|]+|[\s|]+$/g, '')
      .trim();
    setEditNotes(cleanUserNotes);
    setEditPhotoUrl(reg.photoUrl || '');
    setEditAadhaarUrl(reg.aadhaarUrl || '');
    setEditRoomNumber(reg.roomNumber || '');
    setEditStatus(reg.status);
    setEditPasscode('');
    setEditPasscodeError('');
  };

  // Auto-calculate age in Edit Modal when Date of Birth changes
  const handleEditDobChange = (newDob: string) => {
    setEditDateOfBirth(newDob);
    if (newDob) {
      const birth = new Date(newDob);
      const today = new Date();
      if (!isNaN(birth.getTime())) {
        let calculatedAge = today.getFullYear() - birth.getFullYear();
        const monthDiff = today.getMonth() - birth.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
          calculatedAge--;
        }
        if (calculatedAge >= 0 && calculatedAge <= 125) {
          setEditAge(calculatedAge);
        }
      }
    }
  };

  // Save Edited Passenger Details
  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTarget) return;

    if (editPasscode.trim() !== '8354') {
      setEditPasscodeError('Invalid 4-digit passcode! Nothing was changed.');
      return;
    }

    if (!editFullName.trim() || !editPhoneNumber.trim() || !editTourName.trim()) {
      alert('Please fill in required fields (Name, Phone, and Tour Name).');
      return;
    }

    // Check for duplicate entry with another passenger
    const cleanName = editFullName.trim().toLowerCase().replace(/\s+/g, ' ');
    const cleanPhone = editPhoneNumber.replace(/\D/g, '');
    const duplicate = registrations.find(r => {
      if (r.id === editingTarget.id) return false;
      const rName = (r.fullName || '').trim().toLowerCase().replace(/\s+/g, ' ');
      const rPhone = (r.phoneNumber || '').replace(/\D/g, '');
      return rName === cleanName && rPhone === cleanPhone && cleanName && cleanPhone;
    });

    if (duplicate) {
      if (!confirm(`This is Duplicate Entry.\n\nAnother devotee with Name "${duplicate.fullName}" and Mobile "${duplicate.phoneNumber}" is already registered (#${duplicate.registrationNumber} in ${duplicate.tourName}).\n\nDo you want to save this change anyway?`)) {
        return;
      }
    }

    const feeNum = Number(editAgreedFee || 0);
    const paidNum = Number(editPaidAmount || 0);
    const refundAmt = Number(editingTarget.refundAmount || 0);
    const netPaid = Math.max(0, paidNum - refundAmt);
    const dueAmount = Math.max(0, feeNum - netPaid);

    let status: 'paid' | 'partial' | 'unpaid' | 'refunded' = editStatus;
    if (status !== 'refunded') {
      if (netPaid >= feeNum && feeNum > 0) status = 'paid';
      else if (netPaid > 0) status = 'partial';
      else status = 'unpaid';
    }

    const updated: PassengerRegistration = {
      ...editingTarget,
      photoUrl: editPhotoUrl || undefined,
      aadhaarUrl: editAadhaarUrl || undefined,
      roomNumber: editRoomNumber.trim() || undefined,
      fullName: editFullName.trim(),
      leaderName: editLeaderName.trim() || undefined,
      gender: editGender,
      dateOfBirth: editDateOfBirth || undefined,
      age: editAge !== '' ? Number(editAge) : undefined,
      phoneNumber: editPhoneNumber.trim(),
      whatsappNumber: (editWhatsappNumber || editPhoneNumber).trim(),
      emergencyPhone: editEmergencyPhone.trim() || undefined,
      bloodGroup: editBloodGroup.trim() || undefined,
      address: editAddress.trim(),
      tourName: editTourName.trim(),
      agreedFee: feeNum,
      paidAmount: paidNum,
      dueAmount,
      paymentMethod: editPaymentMethod,
      seatNumber: editSeatNumber.trim() ? editSeatNumber.trim().toUpperCase() : undefined,
      seatType: editSeatType,
      pnrNumber: editPnrNumber.trim() || undefined,
      berthPreference: editBerthPreference.trim() || undefined,
      boardingStation: editBoardingStation.trim() || undefined,
      boarded: editBoarded,
      notes: editNotes.trim(),
      status,
    };

    onUpdateRegistration(updated);
    setEditingTarget(null);
    setSuccessNotice(`Updated details for "${updated.fullName}" (#${updated.registrationNumber}) successfully!`);
    setTimeout(() => setSuccessNotice(null), 4000);
  };

  // Permanently Delete Passenger
  const handleConfirmDelete = () => {
    if (!deleteConfirmTarget) return;
    const pilgrimName = deleteConfirmTarget.fullName;
    const regNumber = deleteConfirmTarget.registrationNumber;
    onDeleteRegistration(deleteConfirmTarget.id);
    setDeleteConfirmTarget(null);
    setSuccessNotice(`Pilgrim "${pilgrimName}" (#${regNumber}) was permanently deleted from roster.`);
    setTimeout(() => setSuccessNotice(null), 4000);
  };

  // Open Refund Modal for a user
  const handleOpenRefundModal = (reg: PassengerRegistration) => {
    const existingRefund = reg.refundAmount || 0;
    const maxRefundable = Math.max(0, reg.paidAmount - existingRefund);
    setRefundTarget(reg);
    setRefundAmountInput(maxRefundable);
    setRefundReasonInput('Pilgrim Cancelled Booking');
    setCustomReason('');
    setRefundMethodInput(reg.paymentMethod || 'UPI');
    setCancelBookingChecked(true);
  };

  // Submit User Refund
  const handleConfirmRefund = (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget) return;

    const amt = Number(refundAmountInput || 0);
    const existingRefund = refundTarget.refundAmount || 0;
    const maxRefundable = Math.max(0, refundTarget.paidAmount - existingRefund);

    if (amt <= 0) {
      alert('Please enter a valid refund amount greater than ₹0.');
      return;
    }

    if (amt > maxRefundable) {
      alert(`Refund cannot exceed the remaining paid balance of ${formatINR(maxRefundable)}.`);
      return;
    }

    const finalReason = refundReasonInput === 'Other' ? (customReason.trim() || 'Other') : refundReasonInput;

    onProcessRefund(
      refundTarget.id,
      amt,
      finalReason,
      refundMethodInput,
      cancelBookingChecked
    );

    setSuccessNotice(`Refund of ${formatINR(amt)} successfully processed for ${refundTarget.fullName}!`);
    setTimeout(() => setSuccessNotice(null), 4500);

    setRefundTarget(null);
  };

  // Scope registrations for active tour
  const scopedRegistrations = useMemo(() => {
    return tourFilter === 'ALL' ? registrations : registrations.filter(r => r.tourName.toLowerCase() === tourFilter.toLowerCase());
  }, [registrations, tourFilter]);

  const boardingStats = useMemo(() => {
    const total = scopedRegistrations.length;
    const boarded = scopedRegistrations.filter(r => r.boarded).length;
    const pending = total - boarded;
    const percent = total > 0 ? Math.round((boarded / total) * 100) : 0;
    return { total, boarded, pending, percent };
  }, [scopedRegistrations]);

  const distinctLeadersList = useMemo(() => {
    const set = new Set<string>();
    scopedRegistrations.forEach(r => {
      if (r.leaderName?.trim()) set.add(r.leaderName.trim());
    });
    return Array.from(set);
  }, [scopedRegistrations]);

  const currentTourObj = useMemo(() => {
    if (tourFilter === 'ALL') return tours[0] || null;
    return tours.find(t => t.name.toLowerCase() === tourFilter.toLowerCase()) || null;
  }, [tours, tourFilter]);

  // Aggregate calculations
  const totalAgreed = registrations.reduce((sum, r) => sum + (r.agreedFee || 0), 0);
  const totalCollected = registrations.reduce((sum, r) => sum + (r.paidAmount || 0), 0);
  const totalRefunded = registrations.reduce((sum, r) => sum + (r.refundAmount || 0), 0);
  const netInHand = Math.max(0, totalCollected - totalRefunded);
  const totalDue = registrations.reduce((sum, r) => sum + (r.dueAmount || 0), 0);
  const refundedUsersCount = registrations.filter(r => (r.refundAmount || 0) > 0).length;

  // Filter registrations
  const filteredRegistrations = registrations.filter(r => {
    const q = searchQuery.toLowerCase().trim();
    if (q) {
      const matchQuery = (
        r.fullName.toLowerCase().includes(q) ||
        (r.leaderName && r.leaderName.toLowerCase().includes(q)) ||
        r.tourName.toLowerCase().includes(q) ||
        r.phoneNumber.includes(q) ||
        r.registrationNumber.toLowerCase().includes(q)
      );
      if (!matchQuery) return false;
    }

    if (tourFilter !== 'ALL' && r.tourName !== tourFilter) return false;
    if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;

    if (boardingFilter !== 'ALL') {
      if (boardingFilter === 'BOARDED' && !r.boarded) return false;
      if (boardingFilter === 'NOT_BOARDED' && r.boarded) return false;
    }

    if (leaderFilter !== 'ALL') {
      if ((r.leaderName || 'None') !== leaderFilter) return false;
    }

    if (refundStatusFilter !== 'ALL') {
      const currentRefStatus = r.refundStatus || 'not_refunded';
      if (refundStatusFilter === 'has_refund') {
        if ((r.refundAmount || 0) <= 0) return false;
      } else if (currentRefStatus !== refundStatusFilter) {
        return false;
      }
    }

    return true;
  });

  const handlePrintTable = () => {
    document.body.classList.add('printing-roster');
    const cleanup = () => {
      document.body.classList.remove('printing-roster');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    setTimeout(cleanup, 1500);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-orange-400" />
            Registered Passengers Roster
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Complete pilgrim records, user refund status, advance collections, and dues ledger.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {successNotice && (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 rounded-xl text-xs font-bold animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span>{successNotice}</span>
            </div>
          )}

          <button
            onClick={handlePrintTable}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-900 border border-slate-700/80 hover:border-sky-500/60 hover:bg-slate-800 text-slate-200 hover:text-white rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-md"
            title="Print or Save Passenger Records Table as PDF"
          >
            <Printer className="w-4 h-4 text-sky-400" />
            <span>Print Table</span>
          </button>

          <button
            onClick={() => {
              setBadgesInitialMode('id_card');
              setShowBadgesModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-900 border border-slate-700/80 hover:border-orange-500/60 hover:bg-slate-800 text-slate-200 hover:text-white rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-md"
            title="Generate and print official pilgrim ID cards & badges"
          >
            <Printer className="w-4 h-4 text-orange-400" />
            <span>Print ID Badges</span>
          </button>

          <button
            onClick={() => {
              setBadgesInitialMode('luggage_tag');
              setShowBadgesModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-900 border border-slate-700/80 hover:border-amber-500/60 hover:bg-slate-800 text-slate-200 hover:text-white rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-md"
            title="Generate and print ID-card sized luggage tags with QR code"
          >
            <Luggage className="w-4 h-4 text-amber-400" />
            <span>Luggage Tags</span>
          </button>

          <button
            onClick={() => setShowBroadcastModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-900 border border-slate-700/80 hover:border-emerald-500/60 hover:bg-slate-800 text-slate-200 hover:text-white rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-md"
            title="Create and share WhatsApp announcements & seat charts"
          >
            <Share2 className="w-4 h-4 text-emerald-400" />
            <span>WhatsApp Broadcast</span>
          </button>

          <button
            onClick={onNavigateToRegistration}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md shadow-orange-500/20 cursor-pointer transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ Register Passenger</span>
          </button>
        </div>
      </div>

      {/* Boarding & Attendance Check-in Live Bar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center flex-shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-bold text-white">Yatra Boarding & Attendance Check-in</h4>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {boardingStats.boarded} / {boardingStats.total} Boarded ({boardingStats.percent}%)
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              1-tap check-in devotees at bus departure or reporting gate • {boardingStats.pending} pending to board
            </p>
          </div>
        </div>

        <div className="w-full sm:w-64">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Boarding Status ({tourFilter === 'ALL' ? 'All Yatras' : tourFilter})</span>
            <span className="font-mono text-emerald-400 font-bold">{boardingStats.percent}%</span>
          </div>
          <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
            <div 
              className="bg-emerald-500 h-full rounded-full transition-all duration-300"
              style={{ width: `${boardingStats.percent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Roster Financial Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 print:hidden">
        {/* Total Registered */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Total Pilgrims</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-black font-mono text-white mt-1">
            {registrations.length}
          </div>
          <span className="text-[10px] text-slate-500">Registered users</span>
        </div>

        {/* Total Agreed Fees */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Total Agreed Fees</span>
            <FileCheck className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-black font-mono text-slate-200 mt-1">
            {formatINR(totalAgreed)}
          </div>
          <span className="text-[10px] text-slate-500">Agreed contract fees</span>
        </div>

        {/* Total Paid (Gross Collections) */}
        <div className="bg-slate-900/90 border border-emerald-500/30 rounded-xl p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-emerald-400 text-xs font-medium">
            <span>Total Paid</span>
            <Wallet className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black font-mono text-emerald-400 mt-1">
            {formatINR(totalCollected)}
          </div>
          <span className="text-[10px] text-slate-500">Gross advance received</span>
        </div>

        {/* User Refunds Status Metric */}
        <div className="bg-slate-900/90 border border-purple-500/40 rounded-xl p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-purple-400 text-xs font-medium">
            <span>Total Refunded</span>
            <RotateCcw className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-black font-mono text-purple-400 mt-1">
            {formatINR(totalRefunded)}
          </div>
          <span className="text-[10px] text-purple-300/80">
            {refundedUsersCount} {refundedUsersCount === 1 ? 'user refunded' : 'users refunded'}
          </span>
        </div>

        {/* Net In-Hand for users */}
        <div className="bg-slate-900/90 border border-cyan-500/30 rounded-xl p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-cyan-400 text-xs font-medium">
            <span>Net Collected</span>
            <DollarSign className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-black font-mono text-cyan-400 mt-1">
            {formatINR(netInHand)}
          </div>
          <span className="text-[10px] text-slate-500">Paid minus user refunds</span>
        </div>

        {/* Total Due */}
        <div className="bg-slate-900/90 border border-rose-500/30 rounded-xl p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-rose-400 text-xs font-medium">
            <span>Outstanding Due</span>
            <AlertCircle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-black font-mono text-rose-400 mt-1">
            {formatINR(totalDue)}
          </div>
          <span className="text-[10px] text-slate-500">Pending passenger dues</span>
        </div>
      </div>

      {/* Main Roster Container */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl overflow-hidden flex flex-col roster-print-container">
        {/* Print-only Header */}
        <div className="hidden print:block pb-3 mb-3 border-b-2 border-slate-800 text-slate-900">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-lg font-black uppercase tracking-wide text-slate-900">
                ISKCON Durgapur — Passenger Records Table
              </h1>
              <p className="text-xs text-slate-700 mt-0.5">
                Tour: <strong>{tourFilter === 'ALL' ? 'All Tours' : tourFilter}</strong>
                {statusFilter !== 'ALL' && ` • Payment: ${statusFilter.toUpperCase()}`}
                {boardingFilter !== 'ALL' && ` • Boarding: ${boardingFilter.toUpperCase()}`}
                {leaderFilter !== 'ALL' && ` • Leader: ${leaderFilter}`}
              </p>
            </div>
            <div className="text-right text-[11px] text-slate-700">
              <div>Printed: {new Date().toLocaleString('en-IN')}</div>
              <div>
                Showing <strong>{filteredRegistrations.length}</strong> of {registrations.length} pilgrims
              </div>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2 mt-2 pt-2 border-t border-slate-300 text-[11px]">
            <div><strong>Pilgrims:</strong> {filteredRegistrations.length}</div>
            <div><strong>Paid:</strong> {formatINR(totalCollected)}</div>
            <div><strong>Net In-Hand:</strong> {formatINR(netInHand)}</div>
            <div><strong>Due:</strong> {formatINR(totalDue)}</div>
          </div>
        </div>

        {/* Controls & Filters Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-950/40 space-y-3 print:hidden">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-white text-base">Passenger Records Table</h3>
              <p className="text-xs text-slate-400">
                Showing {filteredRegistrations.length} of {registrations.length} total registered pilgrims
              </p>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {/* Quick Search */}
              <div className="relative flex-1 sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, phone, tour, reg#..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-orange-500"
                />
              </div>

              <button
                onClick={handlePrintTable}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 hover:text-white border border-sky-500/40 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
                title="Print filtered Passenger Records Table"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Table</span>
              </button>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/60 text-xs">
            {/* Tour Filter */}
            <div className="flex items-center gap-1.5 bg-slate-800/80 border border-slate-700/80 rounded-xl px-2.5 py-1 text-slate-300">
              <Compass className="w-3.5 h-3.5 text-orange-400" />
              <select
                value={tourFilter}
                onChange={(e) => setTourFilter(e.target.value)}
                className="bg-transparent text-slate-200 text-xs focus:outline-none cursor-pointer font-medium"
              >
                <option value="ALL" className="bg-slate-900">All Tours</option>
                {Array.from(new Set(registrations.map(r => r.tourName))).map(t => (
                  <option key={t} value={t} className="bg-slate-900">{t}</option>
                ))}
              </select>
            </div>

            {/* Payment Status Filter */}
            <div className="flex items-center gap-1.5 bg-slate-800/80 border border-slate-700/80 rounded-xl px-2.5 py-1 text-slate-300">
              <span className="text-[11px] text-slate-400 font-semibold">Payment:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent text-slate-200 text-xs focus:outline-none cursor-pointer font-medium"
              >
                <option value="ALL" className="bg-slate-900">All Payment Status</option>
                <option value="paid" className="bg-slate-900">Paid</option>
                <option value="partial" className="bg-slate-900">Partial</option>
                <option value="unpaid" className="bg-slate-900">Unpaid</option>
                <option value="refunded" className="bg-slate-900">Refunded / Cancelled</option>
              </select>
            </div>

            {/* User Refund Status Filter */}
            <div className="flex items-center gap-1.5 bg-slate-800/80 border border-purple-500/40 rounded-xl px-2.5 py-1 text-purple-300 font-medium">
              <RotateCcw className="w-3.5 h-3.5 text-purple-400" />
              <select
                value={refundStatusFilter}
                onChange={(e) => setRefundStatusFilter(e.target.value)}
                className="bg-transparent text-purple-200 text-xs focus:outline-none cursor-pointer font-medium"
              >
                <option value="ALL" className="bg-slate-900">All Refund Status</option>
                <option value="has_refund" className="bg-slate-900">Any Refund Issued</option>
                <option value="fully_refunded" className="bg-slate-900">Fully Refunded</option>
                <option value="partially_refunded" className="bg-slate-900">Partially Refunded</option>
                <option value="not_refunded" className="bg-slate-900">Not Refunded</option>
              </select>
            </div>

            {/* Boarding Status Filter */}
            <div className="flex items-center gap-1.5 bg-slate-800/80 border border-emerald-500/40 rounded-xl px-2.5 py-1 text-emerald-300 font-medium">
              <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
              <select
                value={boardingFilter}
                onChange={(e) => setBoardingFilter(e.target.value as any)}
                className="bg-transparent text-emerald-200 text-xs focus:outline-none cursor-pointer font-medium"
              >
                <option value="ALL" className="bg-slate-900">All Boarding Status</option>
                <option value="BOARDED" className="bg-slate-900">✓ Boarded / Present</option>
                <option value="NOT_BOARDED" className="bg-slate-900">⏳ Not Boarded</option>
              </select>
            </div>

            {/* Leader Filter */}
            {distinctLeadersList.length > 0 && (
              <div className="flex items-center gap-1.5 bg-slate-800/80 border border-amber-500/40 rounded-xl px-2.5 py-1 text-amber-300 font-medium">
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                <select
                  value={leaderFilter}
                  onChange={(e) => setLeaderFilter(e.target.value)}
                  className="bg-transparent text-amber-200 text-xs focus:outline-none cursor-pointer font-medium"
                >
                  <option value="ALL" className="bg-slate-900">All Group Leaders ({distinctLeadersList.length})</option>
                  {distinctLeadersList.map(l => (
                    <option key={l} value={l} className="bg-slate-900">👑 {l}</option>
                  ))}
                </select>
              </div>
            )}

            {(tourFilter !== 'ALL' || statusFilter !== 'ALL' || refundStatusFilter !== 'ALL' || boardingFilter !== 'ALL' || leaderFilter !== 'ALL' || searchQuery) && (
              <button
                onClick={() => {
                  setTourFilter('ALL');
                  setStatusFilter('ALL');
                  setRefundStatusFilter('ALL');
                  setBoardingFilter('ALL');
                  setLeaderFilter('ALL');
                  setSearchQuery('');
                }}
                className="text-orange-400 hover:text-orange-300 text-xs font-bold underline cursor-pointer ml-auto"
              >
                Reset All Filters
              </button>
            )}
          </div>
        </div>

        {/* Full Roster Table */}
        <div className="overflow-x-auto flex-1 roster-print-scroll">
          <table className="w-full text-left text-xs roster-print-table">
            <thead className="bg-slate-950/70 text-slate-400 uppercase font-semibold border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Reg # & Pilgrim Name</th>
                <th className="py-3.5 px-4 print:hidden">Tour / Yatra</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4 text-right print:hidden">Agreed Fee</th>
                <th className="py-3.5 px-4 text-right">Paid</th>
                <th className="py-3.5 px-4 text-center">User Refund Status</th>
                <th className="py-3.5 px-4 text-right">Net In-Hand</th>
                <th className="py-3.5 px-4 text-right">Due</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-center print:hidden">Boarding</th>
                <th className="py-3.5 px-4 text-center print:hidden">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredRegistrations.map((reg) => {
                const refAmt = reg.refundAmount || 0;
                const netAmt = Math.max(0, reg.paidAmount - refAmt);
                const isFullyRefunded = reg.refundStatus === 'fully_refunded' || (refAmt > 0 && refAmt >= reg.paidAmount);
                const isPartiallyRefunded = reg.refundStatus === 'partially_refunded' || (refAmt > 0 && refAmt < reg.paidAmount);

                return (
                  <tr key={reg.id} className="hover:bg-slate-800/30 transition-colors">
                    {/* Name & Reg # */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-start gap-2.5">
                        {reg.photoUrl && (
                          <img
                            src={reg.photoUrl}
                            alt={reg.fullName}
                            className="w-9 h-9 rounded-full object-cover border border-orange-500/40 shrink-0 mt-0.5"
                          />
                        )}
                        <div>
                          <span className="font-mono font-bold text-orange-400 text-[11px] block">
                            {reg.registrationNumber}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(reg)}
                            className="text-left font-bold text-white hover:text-orange-400 hover:underline underline-offset-2 text-sm cursor-pointer transition-colors"
                            title="Click to edit pilgrim details"
                          >
                            {reg.fullName}
                          </button>
                      {reg.leaderName && (
                        <span className="ml-2 inline-flex items-center gap-1 bg-amber-500/15 text-amber-300 border border-amber-500/30 px-1.5 py-0.5 rounded text-[10px] font-semibold" title={`Group Leader: ${reg.leaderName}`}>
                          <Crown className="w-3 h-3 text-amber-400" />
                          <span>Leader: {reg.leaderName}</span>
                        </span>
                      )}
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400 mt-0.5">
                        {reg.gender && <span className="font-medium text-slate-300">{reg.gender}</span>}
                        {reg.age && <span>• {reg.age} yrs</span>}
                        {reg.seatType && reg.seatType !== 'None' && (
                          <span className="bg-orange-500/15 text-orange-400 border border-orange-500/30 px-1.5 py-0.2 rounded font-semibold text-[10px]">
                            {reg.seatType}
                          </span>
                        )}
                        {reg.seatNumber && (
                          <span className="bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.2 rounded font-mono font-bold text-[10px]">
                            Seat/Berth: {reg.seatNumber}
                          </span>
                        )}
                        {reg.roomNumber && (
                          <span className="bg-purple-500/15 text-purple-300 border border-purple-500/30 px-1.5 py-0.2 rounded font-mono font-bold text-[10px]">
                            Room: {reg.roomNumber}
                          </span>
                        )}
                        {reg.pnrNumber && (
                          <span className="bg-sky-500/15 text-sky-300 border border-sky-500/30 px-1.5 py-0.2 rounded font-mono font-bold text-[10px]">
                            🚆 PNR: {reg.pnrNumber}
                          </span>
                        )}
                        {reg.berthPreference && (
                          <span className="text-slate-400 text-[10px]">
                            • {reg.berthPreference}
                          </span>
                        )}
                        {reg.boardingStation && (
                          <span className="text-slate-400 text-[10px] print:hidden">
                            • Stn: {reg.boardingStation}
                          </span>
                        )}
                        {reg.bloodGroup && (
                          <span className="bg-rose-500/15 text-rose-300 border border-rose-500/30 px-1.5 py-0.2 rounded font-semibold text-[10px]">
                            🩸 {reg.bloodGroup}
                          </span>
                        )}
                        {reg.emergencyPhone && (
                          <span className="text-slate-400 text-[10px] print:hidden">
                            • Emerg: {reg.emergencyPhone}
                          </span>
                        )}
                        {reg.dateOfBirth && <span className="print:hidden">• DOB: {reg.dateOfBirth}</span>}
                        {reg.address && <span>• {reg.address}</span>}
                      </div>
                      </div>
                      </div>
                    </td>

                    {/* Tour */}
                    <td className="py-3 px-4 whitespace-nowrap text-slate-300 font-medium print:hidden">
                      <span className="inline-flex items-center gap-1.5">
                        <Compass className="w-3.5 h-3.5 text-orange-400" />
                        {reg.tourName}
                      </span>
                    </td>

                    {/* Contact */}
                    <td className="py-3 px-4 whitespace-nowrap text-slate-400 font-mono">
                      <div>{reg.phoneNumber}</div>
                      {reg.whatsappNumber && reg.whatsappNumber !== reg.phoneNumber && (
                        <div className="text-[10px] text-emerald-400">WA: {reg.whatsappNumber}</div>
                      )}
                    </td>

                    {/* Agreed Fee */}
                    <td className="py-3 px-4 text-right font-mono font-medium whitespace-nowrap text-slate-300 print:hidden">
                      {formatINR(reg.agreedFee)}
                    </td>

                    {/* Paid */}
                    <td className="py-3 px-4 text-right font-mono font-bold whitespace-nowrap text-emerald-400">
                      {formatINR(reg.paidAmount)}
                    </td>

                    {/* USER REFUND STATUS */}
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      {isFullyRefunded ? (
                        <div className="inline-flex flex-col items-center">
                          <span className="inline-flex items-center gap-1 font-bold text-purple-300 bg-purple-500/20 border border-purple-500/40 px-2 py-0.5 rounded text-[10px]">
                            <RotateCcw className="w-3 h-3 text-purple-400" />
                            Fully Refunded
                          </span>
                          <span className="text-[10px] font-mono text-purple-400 mt-0.5 font-bold">
                            -{formatINR(refAmt)}
                          </span>
                          {reg.refundReason && (
                            <span className="text-[9px] text-slate-400 max-w-[120px] truncate" title={reg.refundReason}>
                              {reg.refundReason}
                            </span>
                          )}
                        </div>
                      ) : isPartiallyRefunded ? (
                        <div className="inline-flex flex-col items-center">
                          <span className="inline-flex items-center gap-1 font-bold text-indigo-300 bg-indigo-500/20 border border-indigo-500/40 px-2 py-0.5 rounded text-[10px]">
                            <RotateCcw className="w-3 h-3 text-indigo-400" />
                            Partial Refund
                          </span>
                          <span className="text-[10px] font-mono text-indigo-400 mt-0.5 font-bold">
                            -{formatINR(refAmt)}
                          </span>
                          {reg.refundReason && (
                            <span className="text-[9px] text-slate-400 max-w-[120px] truncate" title={reg.refundReason}>
                              {reg.refundReason}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="inline-block text-slate-500 bg-slate-800/60 border border-slate-700/60 px-2 py-0.5 rounded text-[10px] font-medium">
                          Not Refunded
                        </span>
                      )}
                    </td>

                    {/* Net In-Hand */}
                    <td className="py-3 px-4 text-right font-mono font-bold whitespace-nowrap text-cyan-400">
                      {formatINR(netAmt)}
                    </td>

                    {/* Due */}
                    <td className="py-3 px-4 text-right font-mono font-bold whitespace-nowrap">
                      <span className={reg.dueAmount > 0 ? 'text-rose-400' : 'text-slate-500'}>
                        {formatINR(reg.dueAmount)}
                      </span>
                    </td>

                    {/* Overall Booking Status */}
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      {reg.status === 'refunded' ? (
                        <span className="font-bold text-purple-400 bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 rounded text-[10px]">
                          Refunded
                        </span>
                      ) : reg.status === 'paid' ? (
                        <span className="font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded text-[10px]">
                          Paid
                        </span>
                      ) : reg.status === 'partial' ? (
                        <span className="font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded text-[10px]">
                          Partial
                        </span>
                      ) : (
                        <span className="font-bold text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded text-[10px]">
                          Unpaid
                        </span>
                      )}
                    </td>

                    {/* Boarding 1-Tap Toggle */}
                    <td className="py-3 px-4 text-center whitespace-nowrap print:hidden">
                      <button
                        onClick={() => handleToggleBoarding(reg)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                          reg.boarded
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
                            : 'bg-slate-800 text-slate-400 border border-slate-700 hover:text-white hover:border-slate-600'
                        }`}
                        title={reg.boarded ? 'Click to mark unboarded' : 'Click to mark boarded (উপস্থিত)'}
                      >
                        {reg.boarded ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Boarded</span>
                          </>
                        ) : (
                          <span>⏳ Check-in</span>
                        )}
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-center whitespace-nowrap print:hidden">
                      <div className="flex items-center justify-center gap-1.5">
                        {/* Send WhatsApp via Webhook Button */}
                        <button
                          type="button"
                          onClick={() => handleSendPilgrimWhatsApp(reg)}
                          disabled={sendingWaId === reg.id}
                          className="p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 bg-emerald-500/10 hover:bg-emerald-500/25 disabled:opacity-50 text-emerald-400 border border-emerald-500/30 transition-all cursor-pointer"
                          title="Send pass, seat & room details via WhatsApp Webhook"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline text-[11px]">
                            {sendingWaId === reg.id ? '...' : 'WA'}
                          </span>
                        </button>

                        {/* Edit Passenger Details Button */}
                        <button
                          onClick={() => handleOpenEditModal(reg)}
                          className="p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 bg-amber-500/10 hover:bg-amber-500/25 text-amber-400 border border-amber-500/30 transition-all cursor-pointer"
                          title="Edit pilgrim personal, contact & payment details"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline text-[11px]">Edit</span>
                        </button>

                        {/* Issue Refund Button */}
                        <button
                          onClick={() => handleOpenRefundModal(reg)}
                          disabled={reg.paidAmount <= (reg.refundAmount || 0)}
                          className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
                            reg.paidAmount > (reg.refundAmount || 0)
                              ? 'bg-purple-500/10 hover:bg-purple-500/25 text-purple-400 border border-purple-500/30 cursor-pointer'
                              : 'bg-slate-800/40 text-slate-600 border border-slate-800 cursor-not-allowed opacity-50'
                          }`}
                          title={
                            reg.paidAmount <= 0
                              ? 'No advance paid to refund'
                              : reg.paidAmount <= (reg.refundAmount || 0)
                              ? 'Already fully refunded'
                              : 'Issue / Record refund for this passenger'
                          }
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline text-[11px]">Refund</span>
                        </button>

                        {/* Delete User */}
                        <button
                          onClick={() => setDeleteConfirmTarget(reg)}
                          className="p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 transition-all cursor-pointer"
                          title="Delete this passenger"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline text-[11px]">Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredRegistrations.length === 0 && (
                <tr>
                  <td colSpan={11} className="py-16 text-center text-slate-500">
                    <Users className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                    <p className="text-sm font-semibold text-slate-400">No passengers found</p>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      {registrations.length === 0
                        ? 'No passengers have been registered yet. Click the button below to register your first passenger.'
                        : 'No passenger records match your current search and filter settings.'}
                    </p>
                    {registrations.length === 0 && (
                      <button
                        onClick={onNavigateToRegistration}
                        className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl text-xs font-bold shadow-md shadow-orange-500/20 cursor-pointer"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>Register First Passenger</span>
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ======================================================== */}
      {/* EDIT PASSENGER DETAILS MODAL                             */}
      {/* ======================================================== */}
      {editingTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-500/30 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl relative animate-in fade-in zoom-in-95 overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">
                    Edit Pilgrim Details — {editingTarget.fullName}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Registration #: <span className="font-mono text-orange-400 font-bold">{editingTarget.registrationNumber}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEditingTarget(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSaveEdit} className="p-5 overflow-y-auto space-y-4 text-xs flex-1">
              {/* Section 1: Personal Details */}
              <div>
                <h4 className="font-bold uppercase tracking-wider text-orange-400 text-[11px] mb-2.5 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  Personal Information
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  {/* Passenger Photo Upload */}
                  <div className="sm:col-span-4 flex items-center gap-3 bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
                    <div className="w-12 h-12 rounded-full bg-slate-800 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                      {editPhotoUrl ? (
                        <img src={editPhotoUrl} alt="Passenger" className="w-full h-full object-cover" />
                      ) : (
                        <Users className="w-5 h-5 text-slate-500" />
                      )}
                    </div>
                    <input
                      ref={editPhotoInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const compressed = await compressPassengerPhoto(file);
                          setEditPhotoUrl(compressed);
                        } catch {
                          alert('Failed to process image.');
                        }
                        e.target.value = '';
                      }}
                    />
                    <div className="flex-1">
                      <div className="text-slate-300 font-semibold text-xs mb-1 flex items-center gap-1.5">
                        <Camera className="w-3.5 h-3.5 text-orange-400" />
                        <span>Passenger Photo (যাত্রীর ছবি)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => editPhotoInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3 py-1 bg-orange-500/15 hover:bg-orange-500/25 text-orange-300 border border-orange-500/30 rounded-lg text-[11px] font-bold cursor-pointer"
                        >
                          <Upload className="w-3 h-3" />
                          <span>{editPhotoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                        </button>
                        {editPhotoUrl && (
                          <button
                            type="button"
                            onClick={() => setEditPhotoUrl('')}
                            className="px-2.5 py-1 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 rounded-lg text-[11px] font-semibold cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Aadhaar / ID Card Upload */}
                  <div className="sm:col-span-4 flex items-center gap-3 bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
                    <div className="w-16 h-12 rounded-lg bg-slate-800 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                      {editAadhaarUrl ? (
                        <img src={editAadhaarUrl} alt="Aadhaar ID" className="w-full h-full object-cover" />
                      ) : (
                        <FileCheck className="w-5 h-5 text-slate-500" />
                      )}
                    </div>
                    <input
                      ref={editAadhaarInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const compressed = await compressPassengerPhoto(file, 540, 0.65);
                          setEditAadhaarUrl(compressed);
                        } catch {
                          alert('Failed to process Aadhaar image.');
                        }
                        e.target.value = '';
                      }}
                    />
                    <div className="flex-1">
                      <div className="text-slate-300 font-semibold text-xs mb-1 flex items-center gap-1.5">
                        <FileCheck className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Aadhaar / ID Card (আধার কার্ড)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => editAadhaarInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 rounded-lg text-[11px] font-bold cursor-pointer"
                        >
                          <Upload className="w-3 h-3" />
                          <span>{editAadhaarUrl ? 'Change Aadhaar' : 'Upload Aadhaar'}</span>
                        </button>
                        {editAadhaarUrl && (
                          <button
                            type="button"
                            onClick={() => setEditAadhaarUrl('')}
                            className="px-2.5 py-1 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 rounded-lg text-[11px] font-semibold cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-slate-300 font-semibold mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={editFullName}
                      onChange={(e) => setEditFullName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-white font-medium focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-slate-300 font-semibold mb-1 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Crown className="w-3.5 h-3.5 text-amber-400" />
                        <span>Leader's Name (দলনেতা)</span>
                      </span>
                      <span className="text-[10px] text-amber-400 font-normal">Optional</span>
                    </label>
                    <input
                      type="text"
                      value={editLeaderName}
                      onChange={(e) => setEditLeaderName(e.target.value)}
                      placeholder="e.g. HG Govinda Das / Ramesh Prabhu"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-white font-medium focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Gender *</label>
                    <select
                      value={editGender}
                      onChange={(e) => setEditGender(e.target.value as any)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-slate-200 focus:outline-none"
                    >
                      <option value="Male">Male (পুরুষ)</option>
                      <option value="Female">Female (মহিলা)</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1 flex items-center justify-between">
                      <span>Date of Birth</span>
                      <span className="text-[10px] text-orange-400">DOB</span>
                    </label>
                    <input
                      type="date"
                      value={editDateOfBirth}
                      onChange={(e) => handleEditDobChange(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-1.5 text-slate-200 font-mono focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Contact, Age & Address */}
              <div className="pt-3 border-t border-slate-800/80">
                <h4 className="font-bold uppercase tracking-wider text-orange-400 text-[11px] mb-2.5 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" />
                  Contact & Location
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1 flex items-center justify-between">
                      <span>Age (Years)</span>
                      {editDateOfBirth && <span className="text-[10px] text-emerald-400">Auto-calc</span>}
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="120"
                      value={editAge}
                      onChange={(e) => setEditAge(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Phone Number *</label>
                    <input
                      type="text"
                      required
                      value={editPhoneNumber}
                      onChange={(e) => setEditPhoneNumber(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">WhatsApp Number</label>
                    <input
                      type="text"
                      value={editWhatsappNumber}
                      onChange={(e) => setEditWhatsappNumber(e.target.value)}
                      placeholder="Optional"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Emergency Phone</label>
                    <input
                      type="text"
                      value={editEmergencyPhone}
                      onChange={(e) => setEditEmergencyPhone(e.target.value)}
                      placeholder="Family contact"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Blood Group</label>
                    <select
                      value={editBloodGroup}
                      onChange={(e) => setEditBloodGroup(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-slate-200 focus:outline-none cursor-pointer"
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
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Seat Number</label>
                    <input
                      type="text"
                      value={editSeatNumber}
                      onChange={(e) => setEditSeatNumber(e.target.value)}
                      placeholder="e.g. 1A, 12, S-3"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-white font-mono uppercase focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Room No (রুম নং)</label>
                    <input
                      type="text"
                      value={editRoomNumber}
                      onChange={(e) => setEditRoomNumber(e.target.value)}
                      placeholder="e.g. 101, B-204"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-purple-500 rounded-xl px-3 py-2 text-white font-mono uppercase focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Seat Type</label>
                    <select
                      value={editSeatType}
                      onChange={(e) => setEditSeatType(e.target.value as SeatType)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-slate-200 focus:outline-none cursor-pointer"
                    >
                      {SEAT_TYPE_OPTIONS.map((st) => (
                        <option key={st} value={st} className="bg-slate-900 text-slate-100">
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Train PNR #</label>
                    <input
                      type="text"
                      value={editPnrNumber}
                      onChange={(e) => setEditPnrNumber(e.target.value)}
                      placeholder="e.g. 642-1234567"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl px-3 py-2 text-white font-mono uppercase focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Berth Preference</label>
                    <input
                      type="text"
                      value={editBerthPreference}
                      onChange={(e) => setEditBerthPreference(e.target.value)}
                      placeholder="e.g. Lower Berth (LB)"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl px-3 py-2 text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Boarding Station</label>
                    <input
                      type="text"
                      value={editBoardingStation}
                      onChange={(e) => setEditBoardingStation(e.target.value)}
                      placeholder="e.g. Durgapur (DGR)"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl px-3 py-2 text-white focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer select-none mt-5">
                      <input
                        type="checkbox"
                        checked={editBoarded}
                        onChange={(e) => setEditBoarded(e.target.checked)}
                        className="w-4 h-4 rounded text-emerald-500 focus:ring-emerald-500 bg-slate-900 border-slate-700"
                      />
                      <span className="font-bold text-emerald-400 text-xs">
                        Marked as Boarded / Present (যাত্রী উপস্থিত / বাসে উঠেছেন)
                      </span>
                    </label>
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-slate-300 font-semibold mb-1">Residential Address / City</label>
                    <input
                      type="text"
                      value={editAddress}
                      onChange={(e) => setEditAddress(e.target.value)}
                      placeholder="e.g. Kolkata, West Bengal"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-slate-200 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Tour & Financial Agreement */}
              <div className="pt-3 border-t border-slate-800/80">
                <h4 className="font-bold uppercase tracking-wider text-orange-400 text-[11px] mb-2.5 flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5" />
                  Tour & Financial Agreement
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Tour / Yatra *</label>
                    <select
                      value={editTourName}
                      onChange={(e) => setEditTourName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-slate-200 font-medium focus:outline-none"
                    >
                      {tours.map(t => (
                        <option key={t.id} value={t.name}>{t.code} — {t.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Agreed Tour Fee (₹) *</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={editAgreedFee}
                      onChange={(e) => setEditAgreedFee(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-white font-mono font-bold focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Total Paid Amount (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={editPaidAmount}
                      onChange={(e) => setEditPaidAmount(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-emerald-400 font-mono font-bold focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Payment Method</label>
                    <select
                      value={editPaymentMethod}
                      onChange={(e) => setEditPaymentMethod(e.target.value as any)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-slate-200 focus:outline-none"
                    >
                      <option value="UPI">UPI / Google Pay / PhonePe</option>
                      <option value="Cash">Cash</option>
                      <option value="Bank Transfer">Bank Transfer (NEFT/IMPS)</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-slate-300 font-semibold mb-1">Special Notes / Dietary Requests</label>
                    <input
                      type="text"
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      placeholder="e.g. Front seat for senior citizen, prasadam preferences"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-slate-200 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Dynamic Financial Preview Box */}
              <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-400">Net Paid: </span>
                  <strong className="text-emerald-400 font-mono">
                    {formatINR(Math.max(0, Number(editPaidAmount || 0) - (editingTarget.refundAmount || 0)))}
                  </strong>
                  {(editingTarget.refundAmount || 0) > 0 && (
                    <span className="text-purple-400 ml-1">
                      (-{formatINR(editingTarget.refundAmount || 0)} refunded)
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-slate-400">Outstanding Due: </span>
                  <strong className={
                    Math.max(0, Number(editAgreedFee || 0) - Math.max(0, Number(editPaidAmount || 0) - (editingTarget.refundAmount || 0))) > 0
                      ? 'text-rose-400 font-mono'
                      : 'text-slate-500 font-mono'
                  }>
                    {formatINR(Math.max(0, Number(editAgreedFee || 0) - Math.max(0, Number(editPaidAmount || 0) - (editingTarget.refundAmount || 0))))}
                  </strong>
                </div>
              </div>

              {/* Required 4-Digit Admin Passcode */}
              <div className="p-3 rounded-xl bg-slate-950 border border-amber-500/30 space-y-1.5">
                <label className="block text-amber-300 font-bold text-xs">
                  4-Digit Admin Passcode (Required to Save Changes)
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={editPasscode}
                  onChange={(e) => {
                    setEditPasscode(e.target.value.replace(/\D/g, '').slice(0, 4));
                    setEditPasscodeError('');
                  }}
                  placeholder="Enter 4-digit passcode (••••)"
                  className="w-full bg-slate-900 border border-slate-700 focus:border-amber-500 rounded-xl px-3 py-2 text-white font-mono tracking-widest focus:outline-none"
                />
                {editPasscodeError && (
                  <p className="text-rose-400 text-xs font-semibold">{editPasscodeError}</p>
                )}
              </div>

              {/* Modal Action Buttons */}
              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = editingTarget;
                    setEditingTarget(null);
                    setDeleteConfirmTarget(target);
                  }}
                  className="px-3.5 py-2.5 rounded-xl border border-rose-500/40 text-rose-400 hover:bg-rose-500/15 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete User</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingTarget(null)}
                    className="px-4 py-2.5 rounded-xl border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white font-semibold transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold rounded-xl shadow-lg shadow-orange-500/20 transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Check className="w-4 h-4" />
                    <span>Save Changes</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* DELETE PASSENGER CONFIRMATION MODAL                      */}
      {/* ======================================================== */}
      {deleteConfirmTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/30 rounded-3xl w-full max-w-md p-6 shadow-2xl relative animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">Delete Pilgrim Record?</h3>
                  <p className="text-xs text-rose-400 font-medium">Permanent action cannot be undone</p>
                </div>
              </div>
              <button
                onClick={() => setDeleteConfirmTarget(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <p className="text-slate-300">
                Are you sure you want to permanently delete this registered user?
              </p>

              {/* Pilgrim Details Card */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Pilgrim Name:</span>
                  <strong className="text-white text-sm">{deleteConfirmTarget.fullName}</strong>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Registration #:</span>
                  <span className="font-mono font-bold text-orange-400">{deleteConfirmTarget.registrationNumber}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Tour / Yatra:</span>
                  <span className="text-slate-200 font-medium">{deleteConfirmTarget.tourName}</span>
                </div>
                {deleteConfirmTarget.seatNumber && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Allocated Seat:</span>
                    <span className="font-mono text-cyan-400 font-bold">{deleteConfirmTarget.seatNumber}</span>
                  </div>
                )}
                <div className="flex justify-between items-center pt-2 border-t border-slate-800/80">
                  <span className="text-slate-400">Total Paid:</span>
                  <strong className="font-mono text-emerald-400">{formatINR(deleteConfirmTarget.paidAmount)}</strong>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Remaining Due:</span>
                  <strong className={deleteConfirmTarget.dueAmount > 0 ? 'font-mono text-rose-400' : 'font-mono text-slate-500'}>
                    {formatINR(deleteConfirmTarget.dueAmount)}
                  </strong>
                </div>
              </div>

              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-[11px] text-rose-300">
                ⚠️ Deleting this user will remove them from the pilgrims roster, release their assigned seat, and clear associated accounts.
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmTarget(null)}
                  className="w-1/2 py-2.5 rounded-xl border border-slate-800 hover:bg-slate-800 text-slate-300 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="w-1/2 py-2.5 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white font-bold rounded-xl shadow-lg shadow-rose-500/20 cursor-pointer flex items-center justify-center gap-1.5 transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete User</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* ISSUE USER REFUND MODAL                                  */}
      {/* ======================================================== */}
      {refundTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-purple-500/30 rounded-2xl w-full max-w-md p-6 shadow-2xl relative animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">Issue Passenger Refund</h3>
                  <p className="text-xs text-slate-400">Record refund & update financial ledger</p>
                </div>
              </div>
              <button
                onClick={() => setRefundTarget(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Passenger Summary Context */}
            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 mb-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Passenger Name:</span>
                <span className="font-bold text-white">{refundTarget.fullName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Registration #:</span>
                <span className="font-mono text-orange-400 font-bold">{refundTarget.registrationNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Tour / Yatra:</span>
                <span className="text-slate-300 font-medium">{refundTarget.tourName}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-800">
                <span className="text-slate-400">Total Paid by User:</span>
                <span className="font-mono font-bold text-emerald-400">{formatINR(refundTarget.paidAmount)}</span>
              </div>
              {(refundTarget.refundAmount || 0) > 0 && (
                <div className="flex justify-between text-purple-400">
                  <span>Already Refunded:</span>
                  <span className="font-mono font-bold">-{formatINR(refundTarget.refundAmount || 0)}</span>
                </div>
              )}
              <div className="flex justify-between pt-1 border-t border-slate-800/80">
                <span className="font-semibold text-slate-300">Max Refundable Amount:</span>
                <span className="font-mono font-extrabold text-cyan-400">
                  {formatINR(Math.max(0, refundTarget.paidAmount - (refundTarget.refundAmount || 0)))}
                </span>
              </div>
            </div>

            <form onSubmit={handleConfirmRefund} className="space-y-4 text-xs">
              {/* Refund Amount */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-slate-300 font-semibold">Refund Amount (₹) *</label>
                  {/* Preset quick buttons */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const maxAmt = Math.max(0, refundTarget.paidAmount - (refundTarget.refundAmount || 0));
                        setRefundAmountInput(maxAmt);
                      }}
                      className="px-2 py-0.5 bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 text-[10px] font-bold rounded"
                    >
                      Full Refund
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const maxAmt = Math.max(0, refundTarget.paidAmount - (refundTarget.refundAmount || 0));
                        setRefundAmountInput(Math.round(maxAmt / 2));
                      }}
                      className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold rounded"
                    >
                      50% Refund
                    </button>
                  </div>
                </div>
                <input
                  type="number"
                  required
                  min="1"
                  max={Math.max(0, refundTarget.paidAmount - (refundTarget.refundAmount || 0))}
                  value={refundAmountInput}
                  onChange={(e) => setRefundAmountInput(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono font-bold text-sm focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Refund Reason */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Refund Reason *</label>
                <select
                  value={refundReasonInput}
                  onChange={(e) => setRefundReasonInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-purple-500 font-medium"
                >
                  <option value="Pilgrim Cancelled Booking">Pilgrim Cancelled Booking</option>
                  <option value="Medical / Health Emergency">Medical / Health Emergency</option>
                  <option value="Excess / Overpayment Adjustment">Excess / Overpayment Adjustment</option>
                  <option value="Tour Rescheduled / Discontinued">Tour Rescheduled / Discontinued</option>
                  <option value="Family / Personal Commitment">Family / Personal Commitment</option>
                  <option value="Other">Other Reason (Custom)</option>
                </select>
              </div>

              {refundReasonInput === 'Other' && (
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Specify Reason</label>
                  <input
                    type="text"
                    required
                    value={customReason}
                    onChange={(e) => setCustomReason(e.target.value)}
                    placeholder="Enter custom reason for refund..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-purple-500"
                  />
                </div>
              )}

              {/* Refund Payment Method */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Refund Payment Method</label>
                <select
                  value={refundMethodInput}
                  onChange={(e) => setRefundMethodInput(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-purple-500"
                >
                  <option value="UPI">UPI / Google Pay / PhonePe</option>
                  <option value="Bank Transfer">Bank Transfer (NEFT/IMPS)</option>
                  <option value="Cash">Cash Return</option>
                </select>
              </div>

              {/* Booking Cancellation Checkbox */}
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cancelBookingChecked}
                  onChange={(e) => setCancelBookingChecked(e.target.checked)}
                  className="mt-0.5 accent-purple-500 rounded"
                />
                <div className="text-[11px] text-slate-300">
                  <span className="font-bold text-white block">Cancel Tour Registration</span>
                  Clears remaining outstanding dues to ₹0 and sets user status to <span className="text-purple-400 font-bold">Refunded</span>.
                </div>
              </label>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRefundTarget(null)}
                  className="w-1/2 py-2.5 rounded-xl border border-slate-800 hover:bg-slate-800 text-slate-300 font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-purple-500/20 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  Process Refund
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Badges & Luggage Tags Printing Modal */}
      <PilgrimBadgesModal
        isOpen={showBadgesModal}
        onClose={() => setShowBadgesModal(false)}
        registrations={scopedRegistrations}
        tour={currentTourObj}
        tours={tours}
        tourName={tourFilter !== 'ALL' ? tourFilter : 'All Tours'}
        initialMode={badgesInitialMode}
      />

      {/* WhatsApp Broadcast Kit Modal */}
      <BroadcastKitModal
        isOpen={showBroadcastModal}
        onClose={() => setShowBroadcastModal(false)}
        tourName={tourFilter !== 'ALL' ? tourFilter : (scopedRegistrations[0]?.tourName || 'All Tours')}
        tour={currentTourObj}
        registrations={scopedRegistrations}
      />
    </div>
  );
};
