import React, { useState, useMemo, useRef } from 'react';
import { 
  Armchair, 
  Compass, 
  Users, 
  Printer, 
  Sparkles, 
  RotateCcw, 
  Search, 
  X, 
  CheckCircle2, 
  AlertCircle, 
  Plus, 
  Trash2, 
  Phone, 
  UserCheck, 
  FileText,
  BusFront,
  Filter,
  Check,
  ChevronDown,
  LayoutGrid,
  ListOrdered,
  Lock,
  Unlock,
  MousePointerClick,
  Edit3,
  Share2,
  Train,
  Ticket,
  Luggage
} from 'lucide-react';
import { PassengerRegistration, Tour, VehicleConfig, GenderType, CoachType } from '../types';
import { 
  getIndianRailwaysBerthType, 
  extractBerthNumber, 
  getFormattedBerthLabel,
  POPULAR_YATRA_TRAINS,
  COMMON_BOARDING_STATIONS
} from '../utils/railway';
import { PilgrimBadgesModal } from './PilgrimBadgesModal';
import { BroadcastKitModal } from './BroadcastKitModal';

interface SeatAllocationViewProps {
  tours: Tour[];
  registrations: PassengerRegistration[];
  onUpdateRegistrationSeat: (passengerId: string, seatNumber: string | undefined, vehicleName: string | undefined) => void;
  onBatchUpdateSeats: (updates: { passengerId: string; seatNumber: string; vehicleName: string }[]) => void;
  onClearAllSeatsForTour: (tourName: string) => void;
  onUpdateRegistration?: (registration: PassengerRegistration) => void;
  onDeleteRegistration?: (id: string) => void;
  initialTour?: string;
}

const VEHICLES_STORAGE_KEY = 'real_finance_vehicles_v1';

export const SeatAllocationView: React.FC<SeatAllocationViewProps> = ({
  tours,
  registrations,
  onUpdateRegistrationSeat,
  onBatchUpdateSeats,
  onClearAllSeatsForTour,
  onUpdateRegistration,
  onDeleteRegistration,
  initialTour,
}) => {
  // Active Tour Selection
  const [selectedTourName, setSelectedTourName] = useState<string>(() => {
    if (initialTour && initialTour !== 'ALL') return initialTour;
    return tours[0]?.name || (registrations[0]?.tourName || '');
  });

  React.useEffect(() => {
    if (initialTour && initialTour !== 'ALL') {
      setSelectedTourName(initialTour);
    }
  }, [initialTour]);

  // View Mode: 'table' (Sl. No, Full Name, Gender, Age, Seat Number) vs 'coach_map' (Visual Layout)
  const [viewMode, setViewMode] = useState<'table' | 'coach_map'>('table');
  const [showBadgesModal, setShowBadgesModal] = useState(false);
  const [badgesInitialMode, setBadgesInitialMode] = useState<'id_card' | 'luggage_tag'>('id_card');
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);

  // Selected Tour Object & Transportation Mode
  const selectedTourObj = useMemo(() => {
    return tours.find(t => t.name === selectedTourName) || null;
  }, [tours, selectedTourName]);

  const isTrainTour = useMemo(() => {
    if (!selectedTourObj) {
      return (
        selectedTourName.toLowerCase().includes('train') ||
        selectedTourName.toLowerCase().includes('rail') ||
        selectedTourName.toLowerCase().includes('express')
      );
    }
    return (
      selectedTourObj.transportType === 'train' ||
      selectedTourObj.transportType === 'mixed' ||
      Boolean(selectedTourObj.trainNumber) ||
      Boolean(selectedTourObj.trainName)
    );
  }, [selectedTourObj, selectedTourName]);

  // Filter States for Table
  const [searchQuery, setSearchQuery] = useState('');
  const [seatFilter, setSeatFilter] = useState<'ALL' | 'ASSIGNED' | 'UNASSIGNED' | 'MALE' | 'FEMALE' | 'SENIOR' | 'LOWER_BERTH' | 'MIDDLE_BERTH' | 'UPPER_BERTH'>('ALL');

  // Vehicles list with localStorage fallback
  const [vehicles, setVehicles] = useState<VehicleConfig[]>(() => {
    try {
      const saved = localStorage.getItem(VEHICLES_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      {
        id: 'veh-default-1',
        tourName: tours[0]?.name || 'General Tour',
        vehicleName: 'Coach S1 (Sleeper - 72 Berths)',
        vehicleType: 'train',
        coachType: 'sleeper',
        trainNumber: '12802',
        trainName: 'Purushottam Express',
        totalSeats: 72,
        layout: 'train_sleeper',
      }
    ];
  });

  // Active Tour Vehicles
  const activeTourVehicles = useMemo(() => {
    const list = vehicles.filter(v => v.tourName === selectedTourName);
    if (list.length === 0) {
      if (isTrainTour) {
        const defaultCoach: VehicleConfig = {
          id: 'veh-' + Date.now(),
          tourName: selectedTourName,
          vehicleName: 'Coach S1 (Sleeper - 72 Berths)',
          vehicleType: 'train',
          coachType: 'sleeper',
          trainNumber: selectedTourObj?.trainNumber || '12802',
          trainName: selectedTourObj?.trainName || 'Purushottam Express',
          totalSeats: 72,
          layout: 'train_sleeper',
        };
        return [defaultCoach];
      }
      const defaultBus: VehicleConfig = {
        id: 'veh-' + Date.now(),
        tourName: selectedTourName,
        vehicleName: 'Bus 1 (AC 2x2)',
        vehicleNumber: 'YATRA-01',
        totalSeats: 40,
        layout: '2x2',
      };
      return [defaultBus];
    }
    return list;
  }, [vehicles, selectedTourName, isTrainTour, selectedTourObj]);

  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(activeTourVehicles[0]?.id || '');
  const activeVehicle = activeTourVehicles.find(v => v.id === selectedVehicleId) || activeTourVehicles[0];

  const isTrainCoach = useMemo(() => {
    if (!activeVehicle) return isTrainTour;
    return (
      activeVehicle.vehicleType === 'train' ||
      activeVehicle.coachType !== undefined ||
      activeVehicle.layout?.startsWith('train_') ||
      activeVehicle.vehicleName?.toLowerCase().includes('coach') ||
      activeVehicle.vehicleName?.toLowerCase().includes('sleeper') ||
      activeVehicle.vehicleName?.toLowerCase().includes('3ac') ||
      isTrainTour
    );
  }, [activeVehicle, isTrainTour]);

  // Save vehicles
  const saveVehicles = (newVehicles: VehicleConfig[]) => {
    setVehicles(newVehicles);
    try {
      localStorage.setItem(VEHICLES_STORAGE_KEY, JSON.stringify(newVehicles));
    } catch (e) {
      console.error('Failed to save vehicles', e);
    }
  };

  // Modals & Panels
  const [assigningPassenger, setAssigningPassenger] = useState<PassengerRegistration | null>(null);
  const [isNewBusModalOpen, setIsNewBusModalOpen] = useState(false);
  const [isManifestOpen, setIsManifestOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Direct & Manual Seat Entry & Lock States
  const [directSeatInputs, setDirectSeatInputs] = useState<Record<string, string>>({});
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [editingSeatPassengerId, setEditingSeatPassengerId] = useState<string | null>(null);
  const [manualSeatInput, setManualSeatInput] = useState<string>('');
  const [manualModalSeat, setManualModalSeat] = useState<string>('');

  // Click Tracker for Locked Seats (for robust triple-click detection)
  const clickTrackerRef = useRef<{ id: string; count: number; timer: ReturnType<typeof setTimeout> | null }>({
    id: '',
    count: 0,
    timer: null,
  });

  // Locked Notice Hint (gives live feedback on clicks: 1/3, 2/3)
  const [lockedHint, setLockedHint] = useState<{ id: string; message: string } | null>(null);

  // Quick Pilgrim Details Edit Modal State
  const [pilgrimEditTarget, setPilgrimEditTarget] = useState<PassengerRegistration | null>(null);
  const [pEditName, setPEditName] = useState('');
  const [pEditGender, setPEditGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [pEditDob, setPEditDob] = useState('');
  const [pEditAge, setPEditAge] = useState<number | ''>(45);
  const [pEditPhone, setPEditPhone] = useState('');
  const [pEditAddress, setPEditAddress] = useState('');
  const [pEditSeatNumber, setPEditSeatNumber] = useState('');
  const [pEditRoomNumber, setPEditRoomNumber] = useState('');
  const [pEditNotes, setPEditNotes] = useState('');
  const [pEditPasscode, setPEditPasscode] = useState('');
  const [pEditPasscodeError, setPEditPasscodeError] = useState('');

  const handleOpenPilgrimEdit = (p: PassengerRegistration) => {
    setPilgrimEditTarget(p);
    setPEditName(p.fullName);
    setPEditGender(p.gender || 'Male');
    setPEditDob(p.dateOfBirth || '');
    setPEditAge(p.age ?? '');
    setPEditPhone(p.phoneNumber);
    setPEditAddress(p.address || '');
    setPEditSeatNumber(p.seatNumber || '');
    setPEditRoomNumber(p.roomNumber || '');
    setPEditPasscode('');
    setPEditPasscodeError('');
    const cleanUserNotes = (p.notes || '')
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
      .replace(/^[\s|]+|[\s|]+$/g, '')
      .trim();
    setPEditNotes(cleanUserNotes);
  };

  const handlePEditDobChange = (newDob: string) => {
    setPEditDob(newDob);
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
          setPEditAge(calculatedAge);
        }
      }
    }
  };

  const handleSavePilgrimEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pilgrimEditTarget || !onUpdateRegistration) return;
    if (pEditPasscode.trim() !== '8354') {
      setPEditPasscodeError('Invalid 4-digit passcode! Nothing was changed.');
      return;
    }
    const updated: PassengerRegistration = {
      ...pilgrimEditTarget,
      fullName: pEditName.trim(),
      gender: pEditGender,
      dateOfBirth: pEditDob || undefined,
      age: pEditAge !== '' ? Number(pEditAge) : undefined,
      phoneNumber: pEditPhone.trim(),
      address: pEditAddress.trim(),
      seatNumber: pEditSeatNumber.trim() ? pEditSeatNumber.trim().toUpperCase() : undefined,
      roomNumber: pEditRoomNumber.trim() ? pEditRoomNumber.trim().toUpperCase() : undefined,
      notes: pEditNotes.trim(),
    };
    onUpdateRegistration(updated);
    setPilgrimEditTarget(null);
    setNotice(`Updated details for "${updated.fullName}" successfully!`);
    setTimeout(() => setNotice(null), 3000);
  };

  // New Vehicle / Coach Form
  const [newVehType, setNewVehType] = useState<'bus' | 'train'>(isTrainTour ? 'train' : 'bus');
  const [newCoachType, setNewCoachType] = useState<CoachType>('sleeper');
  const [newTrainNumber, setNewTrainNumber] = useState(selectedTourObj?.trainNumber || '12802');
  const [newTrainName, setNewTrainName] = useState(selectedTourObj?.trainName || 'Purushottam Express');
  const [newBusName, setNewBusName] = useState(isTrainTour ? 'Coach S2 (Sleeper - 72 Berths)' : 'Bus 2 (AC Deluxe)');
  const [newBusNumber, setNewBusNumber] = useState('');
  const [newBusSeats, setNewBusSeats] = useState<number>(isTrainTour ? 72 : 40);
  const [newDriverName, setNewDriverName] = useState('');
  const [newDriverPhone, setNewDriverPhone] = useState('');

  // Pilgrims belonging to this Tour
  const tourPilgrims = useMemo(() => {
    return registrations.filter(r => r.tourName === selectedTourName);
  }, [registrations, selectedTourName]);

  // Pilgrims seated in active vehicle
  const seatedInThisVehicle = useMemo(() => {
    const vName = activeVehicle?.vehicleName || '';
    return tourPilgrims.filter(r => r.seatNumber && (r.vehicleName === vName || !r.vehicleName));
  }, [tourPilgrims, activeVehicle]);

  // Map: seatNumber -> Passenger
  const seatOccupantMap = useMemo(() => {
    const map = new Map<string, PassengerRegistration>();
    seatedInThisVehicle.forEach(p => {
      if (p.seatNumber) {
        map.set(p.seatNumber, p);
      }
    });
    return map;
  }, [seatedInThisVehicle]);

  // Unseated Pilgrims for this Tour
  const unseatedPilgrims = useMemo(() => {
    return tourPilgrims.filter(p => !p.seatNumber);
  }, [tourPilgrims]);

  // Generate Seat / Berth Layout for this vehicle
  const seatLayoutList = useMemo(() => {
    const count = activeVehicle?.totalSeats || (isTrainCoach ? 72 : 40);
    if (isTrainCoach) {
      const seats: { id: string; label: string; row: number; col: any; berthInfo: any }[] = [];
      const coachType: CoachType = activeVehicle?.coachType || 
        (activeVehicle?.layout === 'train_3ac' ? '3ac' : 
         activeVehicle?.layout === 'train_2ac' ? '2ac' : 
         activeVehicle?.layout === 'train_cc' ? 'cc' : 'sleeper');
      for (let num = 1; num <= count; num++) {
        const berthInfo = getIndianRailwaysBerthType(num, coachType);
        seats.push({
          id: `${num}`,
          label: `Berth ${num} (${berthInfo.code})`,
          row: Math.ceil(num / (coachType === '2ac' ? 6 : 8)),
          col: berthInfo.code as any,
          berthInfo,
        });
      }
      return seats;
    }

    const seats: { id: string; label: string; row: number; col: 'A' | 'B' | 'C' | 'D'; berthInfo?: any }[] = [];
    const rowsCount = Math.ceil(count / 4);

    let currentNum = 1;
    for (let r = 1; r <= rowsCount; r++) {
      ['A', 'B', 'C', 'D'].forEach((col) => {
        if (currentNum <= count) {
          const seatId = `${r}${col}`;
          seats.push({
            id: seatId,
            label: `Seat ${seatId}`,
            row: r,
            col: col as any,
          });
          currentNum++;
        }
      });
    }
    return seats;
  }, [activeVehicle, isTrainCoach]);

  // Robust seat occupant lookup (matches exact seat ID or numeric train berth)
  const getOccupantForSeat = (seatId: string): PassengerRegistration | undefined => {
    if (seatOccupantMap.has(seatId)) return seatOccupantMap.get(seatId);
    if (isTrainCoach) {
      const num = parseInt(seatId, 10);
      if (!isNaN(num)) {
        return seatedInThisVehicle.find(p => extractBerthNumber(p.seatNumber) === num);
      }
    }
    return undefined;
  };

  // Vacant seats on this vehicle
  const vacantSeats = useMemo(() => {
    return seatLayoutList.filter(s => !getOccupantForSeat(s.id));
  }, [seatLayoutList, seatOccupantMap, seatedInThisVehicle, isTrainCoach]);

  // Unlock seat for editing upon triple-click
  const unlockSeatForEdit = (pilgrim: PassengerRegistration) => {
    setEditingSeatPassengerId(pilgrim.id);
    setManualSeatInput(pilgrim.seatNumber || '');
    setLockedHint(null);
    setNotice(`🔓 Seat ${pilgrim.seatNumber} unlocked for editing!`);
    setTimeout(() => setNotice(null), 3000);
  };

  // Handle clicking on an assigned seat (requires TRIPLE CLICK to unlock & edit)
  const handleSeatClick = (e: React.MouseEvent, pilgrim: PassengerRegistration) => {
    e.stopPropagation();

    // 1. Native browser multi-click count check
    if (e.detail >= 3) {
      if (clickTrackerRef.current.timer) clearTimeout(clickTrackerRef.current.timer);
      clickTrackerRef.current.count = 0;
      clickTrackerRef.current.id = '';
      unlockSeatForEdit(pilgrim);
      return;
    }

    // 2. Multi-click timestamp tracking fallback within 650ms window
    const tracker = clickTrackerRef.current;
    if (tracker.id !== pilgrim.id) {
      if (tracker.timer) clearTimeout(tracker.timer);
      tracker.id = pilgrim.id;
      tracker.count = 1;
    } else {
      tracker.count += 1;
    }

    if (tracker.count >= 3) {
      if (tracker.timer) clearTimeout(tracker.timer);
      tracker.count = 0;
      tracker.id = '';
      unlockSeatForEdit(pilgrim);
    } else {
      const remaining = 3 - tracker.count;
      setLockedHint({
        id: pilgrim.id,
        message: `🔒 Locked! Click ${remaining} more time${remaining > 1 ? 's' : ''} to edit`,
      });
      if (tracker.timer) clearTimeout(tracker.timer);
      tracker.timer = setTimeout(() => {
        tracker.count = 0;
        tracker.id = '';
        setLockedHint(null);
      }, 650);
    }
  };

  // Save direct / manual seat entry & immediately lock it
  const handleSaveManualSeat = (passengerId: string, seatVal: string, focusNext = false) => {
    const cleanSeat = seatVal.trim().toUpperCase();
    if (!cleanSeat) {
      alert('Please enter a seat number (e.g. 1A, 12, S-3).');
      return;
    }

    // Check if this seat is already occupied by another passenger on this tour
    const existingOccupant = tourPilgrims.find(
      p => p.id !== passengerId && p.seatNumber && p.seatNumber.trim().toUpperCase() === cleanSeat
    );

    if (existingOccupant) {
      const confirmReassign = window.confirm(
        `Seat "${cleanSeat}" is currently occupied by "${existingOccupant.fullName}".\n\nDo you want to reassign seat "${cleanSeat}" to this pilgrim?`
      );
      if (!confirmReassign) return;
      onUpdateRegistrationSeat(existingOccupant.id, undefined, undefined);
    }

    // Assign and immediately lock
    onUpdateRegistrationSeat(passengerId, cleanSeat, activeVehicle?.vehicleName || 'Standard Coach');

    // Clear draft direct input for this passenger
    setDirectSeatInputs(prev => {
      const copy = { ...prev };
      delete copy[passengerId];
      return copy;
    });

    setEditingSeatPassengerId(null);
    setManualSeatInput('');
    setAssigningPassenger(null);
    setManualModalSeat('');

    setNotice(`🔒 Seat ${cleanSeat} saved and locked! (Triple-click anytime to edit)`);
    setTimeout(() => setNotice(null), 3500);

    // If focusNext is true, auto-focus the next unseated pilgrim's direct entry input box
    if (focusNext) {
      setTimeout(() => {
        const remainingUnseated = filteredPilgrims.filter(p => p.id !== passengerId && !p.seatNumber);
        if (remainingUnseated.length > 0) {
          const nextInput = inputRefs.current[remainingUnseated[0].id];
          if (nextInput) nextInput.focus();
        }
      }, 50);
    }
  };

  // Handle assigning a specific seat (from modal or quick click) and lock it
  const handleAssignSeat = (passengerId: string, seatNumber: string) => {
    handleSaveManualSeat(passengerId, seatNumber);
  };

  // Handle freeing / unassigning a seat
  const handleUnassignSeat = (passengerId: string) => {
    onUpdateRegistrationSeat(passengerId, undefined, undefined);
    setEditingSeatPassengerId(null);
    setManualSeatInput('');
    setNotice('Seat freed successfully!');
    setTimeout(() => setNotice(null), 3000);
  };

  // Auto Assign unseated pilgrims (Intelligent Lower Berth priority for seniors in Train)
  const handleAutoAssign = () => {
    if (unseatedPilgrims.length === 0) {
      alert('All registered pilgrims for this tour already have seats assigned!');
      return;
    }

    if (vacantSeats.length === 0) {
      alert('No vacant seats available on this vehicle. Please add another coach/bus or free seats.');
      return;
    }

    const updates: { passengerId: string; seatNumber: string; vehicleName: string }[] = [];

    if (isTrainCoach) {
      // 1. Separate seniors (age >= 60 or requested Lower berth) vs general devotees
      const seniorPilgrims = unseatedPilgrims.filter(p => (p.age || 0) >= 60 || p.berthPreference?.includes('Lower'));
      const generalPilgrims = unseatedPilgrims.filter(p => !((p.age || 0) >= 60 || p.berthPreference?.includes('Lower')));

      const lowerBerths = vacantSeats.filter(s => s.berthInfo?.isLower);
      const upperBerths = vacantSeats.filter(s => !s.berthInfo?.isLower);

      const assignedPilgrimIds = new Set<string>();
      const assignedSeatIds = new Set<string>();

      // Prioritize senior citizens to lower berths
      let sIdx = 0;
      let lbIdx = 0;
      while (sIdx < seniorPilgrims.length && lbIdx < lowerBerths.length) {
        updates.push({
          passengerId: seniorPilgrims[sIdx].id,
          seatNumber: lowerBerths[lbIdx].id,
          vehicleName: activeVehicle.vehicleName,
        });
        assignedPilgrimIds.add(seniorPilgrims[sIdx].id);
        assignedSeatIds.add(lowerBerths[lbIdx].id);
        sIdx++;
        lbIdx++;
      }

      // Assign remaining pilgrims to remaining vacant berths
      const remainingPilgrims = [...seniorPilgrims.slice(sIdx), ...generalPilgrims];
      const remainingSeats = vacantSeats.filter(s => !assignedSeatIds.has(s.id));

      const count = Math.min(remainingPilgrims.length, remainingSeats.length);
      for (let i = 0; i < count; i++) {
        updates.push({
          passengerId: remainingPilgrims[i].id,
          seatNumber: remainingSeats[i].id,
          vehicleName: activeVehicle.vehicleName,
        });
      }
    } else {
      const countToAssign = Math.min(unseatedPilgrims.length, vacantSeats.length);
      for (let i = 0; i < countToAssign; i++) {
        updates.push({
          passengerId: unseatedPilgrims[i].id,
          seatNumber: vacantSeats[i].id,
          vehicleName: activeVehicle.vehicleName,
        });
      }
    }

    onBatchUpdateSeats(updates);
    setNotice(`Auto-assigned & locked ${updates.length} devotees (Senior Lower Berth priority)!`);
    setTimeout(() => setNotice(null), 4000);
  };

  // Add new vehicle
  const handleAddNewBus = (e: React.FormEvent) => {
    e.preventDefault();
    const newVeh: VehicleConfig = {
      id: 'veh-' + Date.now(),
      tourName: selectedTourName,
      vehicleName: newBusName.trim(),
      vehicleType: newVehType,
      coachType: newVehType === 'train' ? newCoachType : undefined,
      trainNumber: newVehType === 'train' ? newTrainNumber.trim() : undefined,
      trainName: newVehType === 'train' ? newTrainName.trim() : undefined,
      vehicleNumber: newBusNumber.trim(),
      totalSeats: Number(newBusSeats || (newVehType === 'train' ? 72 : 40)),
      driverName: newDriverName.trim(),
      driverPhone: newDriverPhone.trim(),
      layout: newVehType === 'train' ? `train_${newCoachType}` as any : '2x2',
    };

    const updated = [...vehicles, newVeh];
    saveVehicles(updated);
    setSelectedVehicleId(newVeh.id);
    setIsNewBusModalOpen(false);

    setNotice(`Added ${newVeh.vehicleName}!`);
    setTimeout(() => setNotice(null), 3000);
  };

  // Filtered Pilgrims for the requested Table: Sl. No, Full Name, Gender, Age, Seat Number
  const filteredPilgrims = useMemo(() => {
    return tourPilgrims.filter(p => {
      // Search
      if (searchQuery) {
        const q = searchQuery.toLowerCase().trim();
        const match = (
          p.fullName.toLowerCase().includes(q) ||
          (p.leaderName && p.leaderName.toLowerCase().includes(q)) ||
          p.phoneNumber.includes(q) ||
          p.registrationNumber.toLowerCase().includes(q) ||
          (p.seatNumber && p.seatNumber.toLowerCase().includes(q)) ||
          (p.pnrNumber && p.pnrNumber.toLowerCase().includes(q)) ||
          (p.boardingStation && p.boardingStation.toLowerCase().includes(q))
        );
        if (!match) return false;
      }

      // Seat / Category Filter
      if (seatFilter === 'ASSIGNED' && !p.seatNumber) return false;
      if (seatFilter === 'UNASSIGNED' && p.seatNumber) return false;
      if (seatFilter === 'MALE' && p.gender !== 'Male') return false;
      if (seatFilter === 'FEMALE' && p.gender !== 'Female') return false;
      if (seatFilter === 'SENIOR' && (!p.age || p.age < 60)) return false;
      if (seatFilter === 'LOWER_BERTH') {
        if (!p.seatNumber) return false;
        const bNum = extractBerthNumber(p.seatNumber);
        if (!bNum) return false;
        const info = getIndianRailwaysBerthType(bNum, activeVehicle?.coachType || 'sleeper');
        if (!info.isLower) return false;
      }
      if (seatFilter === 'MIDDLE_BERTH') {
        if (!p.seatNumber) return false;
        const bNum = extractBerthNumber(p.seatNumber);
        if (!bNum) return false;
        const info = getIndianRailwaysBerthType(bNum, activeVehicle?.coachType || 'sleeper');
        if (info.code !== 'MB') return false;
      }
      if (seatFilter === 'UPPER_BERTH') {
        if (!p.seatNumber) return false;
        const bNum = extractBerthNumber(p.seatNumber);
        if (!bNum) return false;
        const info = getIndianRailwaysBerthType(bNum, activeVehicle?.coachType || 'sleeper');
        if (info.code !== 'UB' && info.code !== 'SU') return false;
      }

      return true;
    });
  }, [tourPilgrims, searchQuery, seatFilter, activeVehicle]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <Armchair className="w-6 h-6 text-orange-400" />
            Seat Allocation
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Manage seating: <strong>Sl. No, Full Name, Gender, Age, Seat Number</strong>.
          </p>
        </div>

        {/* Global Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {notice && (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 rounded-xl text-xs font-bold animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {/* View Mode Toggle */}
          <div className="flex items-center bg-slate-900 border border-slate-800 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ListOrdered className="w-3.5 h-3.5" />
              <span>Table Roster</span>
            </button>
            <button
              onClick={() => setViewMode('coach_map')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                viewMode === 'coach_map'
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Coach Map</span>
            </button>
          </div>

          {/* Print Badges Button */}
          <button
            onClick={() => {
              setBadgesInitialMode('id_card');
              setShowBadgesModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-900 border border-slate-700/80 hover:border-orange-500/60 hover:bg-slate-800 text-slate-200 hover:text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
            title="Print ID Cards & Pass Badges for this tour"
          >
            <Printer className="w-4 h-4 text-orange-400" />
            <span>ID Badges</span>
          </button>

          {/* Print Luggage Tags Button */}
          <button
            onClick={() => {
              setBadgesInitialMode('luggage_tag');
              setShowBadgesModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-900 border border-slate-700/80 hover:border-amber-500/60 hover:bg-slate-800 text-slate-200 hover:text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
            title="Print ID-Card Sized Luggage Tags with QR for this tour"
          >
            <Luggage className="w-4 h-4 text-amber-400" />
            <span>Luggage Tags</span>
          </button>

          {/* WhatsApp Broadcast Button */}
          <button
            onClick={() => setShowBroadcastModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-900 border border-slate-700/80 hover:border-emerald-500/60 hover:bg-slate-800 text-slate-200 hover:text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
            title="Broadcast Seat Chart & departure announcement"
          >
            <Share2 className="w-4 h-4 text-emerald-400" />
            <span>Broadcast Seats</span>
          </button>

          {/* Print Manifest Button */}
          <button
            onClick={() => setIsManifestOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 border border-slate-700/80 hover:border-slate-600 hover:bg-slate-800 text-slate-200 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
          >
            <Printer className="w-4 h-4 text-orange-400" />
            <span>Print Manifest</span>
          </button>

          {/* Auto Assign Remaining Button */}
          <button
            onClick={handleAutoAssign}
            disabled={unseatedPilgrims.length === 0 || vacantSeats.length === 0}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer ${
              unseatedPilgrims.length > 0 && vacantSeats.length > 0
                ? 'bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-orange-500/20'
                : 'bg-slate-800 text-slate-500 border border-slate-800 cursor-not-allowed'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Auto-Assign ({unseatedPilgrims.length})</span>
          </button>
        </div>
      </div>

      {/* Tour & Vehicle Selector Controls Bar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
          {/* Tour Dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-orange-400 flex items-center gap-1">
              <Compass className="w-3.5 h-3.5" />
              Tour:
            </span>
            <select
              value={selectedTourName}
              onChange={(e) => setSelectedTourName(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white font-semibold focus:outline-none focus:border-orange-500"
            >
              {tours.length > 0 ? (
                tours.map(t => (
                  <option key={t.id} value={t.name}>{t.code} — {t.name}</option>
                ))
              ) : (
                <option value={selectedTourName || 'General Tour'}>General Tour</option>
              )}
            </select>
          </div>

          {/* Vehicle Tabs */}
          <div className="flex items-center gap-1.5 bg-slate-950/80 p-1 rounded-xl border border-slate-800">
            <span className="text-[11px] font-bold text-slate-400 px-2 flex items-center gap-1">
              <BusFront className="w-3.5 h-3.5 text-cyan-400" />
              Bus:
            </span>
            {activeTourVehicles.map(v => (
              <button
                key={v.id}
                onClick={() => setSelectedVehicleId(v.id)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  (activeVehicle?.id === v.id)
                    ? 'bg-orange-500 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                {v.vehicleName}
              </button>
            ))}

            {/* Add Bus Button */}
            <button
              onClick={() => setIsNewBusModalOpen(true)}
              className="p-1 px-2 text-slate-400 hover:text-orange-400 text-xs font-bold flex items-center gap-0.5 rounded-lg hover:bg-slate-800 transition-colors"
              title="Add another coach/bus"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Add Bus</span>
            </button>
          </div>
        </div>

        {/* Reset Seats */}
        {seatedInThisVehicle.length > 0 && (
          <button
            onClick={() => {
              if (confirm(`Are you sure you want to clear all seat allocations for ${selectedTourName}?`)) {
                onClearAllSeatsForTour(selectedTourName);
                setNotice('All seats cleared.');
                setTimeout(() => setNotice(null), 3000);
              }
            }}
            className="text-xs text-slate-400 hover:text-rose-400 flex items-center gap-1 transition-colors self-end md:self-auto cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset All Seats</span>
          </button>
        )}
      </div>

      {/* Seat Lock & Direct Entry Guidance Banner */}
      <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-3.5 px-4 flex items-center gap-3 text-xs text-amber-200 shadow-md">
        <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 flex-shrink-0">
          <Lock className="w-4 h-4" />
        </div>
        <div className="flex-1">
          <span className="font-bold text-white">Direct Seat Entry & Auto-Lock Protection:</span>
          <p className="text-slate-300 text-[11px] mt-0.5">
            Type seat number (e.g. 1A, 12, S-3) <strong>directly</strong> in any unassigned row and press <strong>Enter ↵</strong>. Once entered, the seat is <strong>locked</strong> against accidental changes. To edit or change an assigned seat, <strong>triple-click (click 3 times)</strong> directly over the seat number.
          </p>
        </div>
      </div>

      {/* Seat Allocation Metrics Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Total Seats</span>
            <BusFront className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-black font-mono text-white mt-1">
            {activeVehicle?.totalSeats || 40}
          </div>
          <span className="text-[10px] text-slate-500">{activeVehicle?.vehicleName}</span>
        </div>

        <div className="bg-slate-900/90 border border-emerald-500/30 rounded-xl p-3.5">
          <div className="flex items-center justify-between text-xs text-emerald-400 font-medium">
            <span>Allocated</span>
            <UserCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black font-mono text-emerald-400 mt-1">
            {seatedInThisVehicle.length}
          </div>
          <span className="text-[10px] text-emerald-400/80">
            {Math.round((seatedInThisVehicle.length / (activeVehicle?.totalSeats || 40)) * 100)}% Occupancy
          </span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5">
          <div className="flex items-center justify-between text-xs text-cyan-400 font-medium">
            <span>Vacant / Available</span>
            <Armchair className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-black font-mono text-cyan-400 mt-1">
            {vacantSeats.length}
          </div>
          <span className="text-[10px] text-slate-500">Ready to assign</span>
        </div>

        <div className="bg-slate-900/90 border border-amber-500/30 rounded-xl p-3.5">
          <div className="flex items-center justify-between text-xs text-amber-400 font-medium">
            <span>Unassigned Pilgrims</span>
            <Users className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black font-mono text-amber-400 mt-1">
            {unseatedPilgrims.length}
          </div>
          <span className="text-[10px] text-amber-400/80">Awaiting seat</span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* PRIMARY REQUESTED VIEW: Sl. No, Full Name, Gender, Age, Seat Number       */}
      {/* ========================================================================= */}
      {viewMode === 'table' ? (
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl shadow-xl overflow-hidden flex flex-col">
          {/* Controls & Search */}
          <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-950/40 space-y-3">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-white text-base flex items-center gap-2">
                  <ListOrdered className="w-4 h-4 text-orange-400" />
                  Seat Allocation Table Roster
                </h3>
                <p className="text-xs text-slate-400">
                  Showing {filteredPilgrims.length} of {tourPilgrims.length} pilgrims for {selectedTourName}
                </p>
              </div>

              {/* Quick Search */}
              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, phone, age, seat #..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/60 text-xs">
              {[
                { id: 'ALL', label: 'All Pilgrims' },
                { id: 'ASSIGNED', label: 'Allocated' },
                { id: 'UNASSIGNED', label: 'Unassigned' },
                ...(isTrainCoach ? [
                  { id: 'LOWER_BERTH', label: '🟢 Lower Berths (LB/SL)' },
                  { id: 'MIDDLE_BERTH', label: '🟡 Middle Berths (MB)' },
                  { id: 'UPPER_BERTH', label: '🔵 Upper Berths (UB/SU)' },
                ] : []),
                { id: 'SENIOR', label: '👴 Seniors (Age 60+)' },
                { id: 'MALE', label: 'Male (পুরুষ)' },
                { id: 'FEMALE', label: 'Female (মহিলা)' },
              ].map(f => (
                <button
                  key={f.id}
                  onClick={() => setSeatFilter(f.id as any)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    seatFilter === f.id
                      ? 'bg-orange-500 text-white shadow-xs font-bold'
                      : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* MAIN SEAT ALLOCATION TABLE */}
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/70 text-slate-400 uppercase font-bold border-b border-slate-800">
                <tr>
                  <th className="py-3.5 px-4 text-center w-16">Sl. No</th>
                  <th className="py-3.5 px-4">Full Name</th>
                  <th className="py-3.5 px-4 text-center">Gender</th>
                  <th className="py-3.5 px-4 text-center">Age</th>
                  <th className="py-3.5 px-4 text-center">Seat Number</th>
                  <th className="py-3.5 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {filteredPilgrims.map((pilgrim, index) => {
                  const slNo = index + 1;
                  const isSeated = !!pilgrim.seatNumber;
                  const isSenior = (pilgrim.age || 0) >= 60;

                  return (
                    <tr key={pilgrim.id} className="hover:bg-slate-800/30 transition-colors">
                      {/* 1. Sl. No */}
                      <td className="py-3 px-4 text-center font-mono font-bold text-slate-400 whitespace-nowrap">
                        {slNo}
                      </td>

                      {/* 2. Full Name */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[10px] text-orange-400 font-bold">
                                {pilgrim.registrationNumber}
                              </span>
                              {pilgrim.seatType && pilgrim.seatType !== 'None' && (
                                <span className="text-[9px] bg-orange-500/10 text-orange-400 border border-orange-500/20 px-1 py-0.2 rounded font-semibold">
                                  {pilgrim.seatType}
                                </span>
                              )}
                              {pilgrim.notes && (
                                <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1 rounded truncate max-w-[130px]" title={pilgrim.notes}>
                                  ★ {pilgrim.notes}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              {onUpdateRegistration ? (
                                <button
                                  type="button"
                                  onClick={() => handleOpenPilgrimEdit(pilgrim)}
                                  className="text-left font-bold text-white hover:text-orange-400 hover:underline underline-offset-2 text-sm cursor-pointer transition-colors"
                                  title="Click to edit pilgrim details"
                                >
                                  {pilgrim.fullName}
                                </button>
                              ) : (
                                <strong className="text-white text-sm">
                                  {pilgrim.fullName}
                                </strong>
                              )}
                              {pilgrim.leaderName && (
                                <span className="text-[10px] bg-amber-500/15 text-amber-300 border border-amber-500/30 px-1 rounded font-semibold truncate max-w-[120px]" title={`Leader: ${pilgrim.leaderName}`}>
                                  👑 {pilgrim.leaderName}
                                </span>
                              )}
                              {onUpdateRegistration && (
                                <button
                                  onClick={() => handleOpenPilgrimEdit(pilgrim)}
                                  className="p-1 text-slate-500 hover:text-amber-400 hover:bg-slate-800 rounded transition-colors cursor-pointer"
                                  title="Edit pilgrim details"
                                >
                                  <Edit3 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                            <span className="text-[10px] text-slate-500 font-mono">
                              {pilgrim.phoneNumber}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* 3. Gender */}
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        {pilgrim.gender === 'Female' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-pink-500/10 text-pink-400 border border-pink-500/20">
                            Female
                          </span>
                        ) : pilgrim.gender === 'Male' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                            Male
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-800 text-slate-400">
                            {pilgrim.gender || '—'}
                          </span>
                        )}
                      </td>

                      {/* 4. Age */}
                      <td className="py-3 px-4 text-center whitespace-nowrap font-mono">
                        {pilgrim.age ? (
                          <div className="inline-flex flex-col items-center">
                            <span className="inline-flex items-center gap-1">
                              <strong className="text-white text-xs">{pilgrim.age} yrs</strong>
                              {isSenior && (
                                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                  Senior
                                </span>
                              )}
                            </span>
                            {pilgrim.dateOfBirth && (
                              <span className="text-[9px] text-slate-500 font-sans mt-0.5">
                                DOB: {pilgrim.dateOfBirth}
                              </span>
                            )}
                          </div>
                        ) : pilgrim.dateOfBirth ? (
                          <span className="text-[10px] text-slate-400 font-sans">
                            DOB: {pilgrim.dateOfBirth}
                          </span>
                        ) : (
                          <span className="text-slate-500 text-xs">—</span>
                        )}
                      </td>

                      {/* 5. Seat Number */}
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        {editingSeatPassengerId === pilgrim.id ? (
                          /* UNLOCKED EDIT MODE: Manual Seat Input */
                          <div className="inline-flex items-center justify-center gap-1.5 animate-in fade-in zoom-in-95">
                            <input
                              type="text"
                              value={manualSeatInput}
                              onChange={(e) => setManualSeatInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveManualSeat(pilgrim.id, manualSeatInput);
                                if (e.key === 'Escape') {
                                  setEditingSeatPassengerId(null);
                                  setManualSeatInput('');
                                }
                              }}
                              placeholder="e.g. 1A"
                              className="w-20 px-2 py-1 bg-slate-950 border-2 border-orange-500 rounded-lg text-white font-mono font-bold text-xs focus:outline-none shadow-md shadow-orange-500/20 text-center"
                              autoFocus
                            />
                            <button
                              onClick={() => handleSaveManualSeat(pilgrim.id, manualSeatInput)}
                              className="p-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors cursor-pointer"
                              title="Save & Lock (Enter)"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                setEditingSeatPassengerId(null);
                                setManualSeatInput('');
                              }}
                              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                              title="Cancel (Esc)"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleUnassignSeat(pilgrim.id)}
                              className="p-1.5 bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 rounded-lg transition-colors cursor-pointer"
                              title="Free / Remove Seat"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : isSeated ? (
                          /* LOCKED SEAT BADGE (Triple-click to edit) */
                          <div className="flex flex-col items-center">
                            {(() => {
                              const bNum = extractBerthNumber(pilgrim.seatNumber);
                              const bInfo = bNum ? getIndianRailwaysBerthType(bNum, activeVehicle?.coachType || 'sleeper') : null;
                              const isSeniorOnUpper = (pilgrim.age || 0) >= 60 && bInfo && !bInfo.isLower;

                              return (
                                <>
                                  <div
                                    onClick={(e) => handleSeatClick(e, pilgrim)}
                                    className={`cursor-pointer select-none group relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono font-bold text-xs border transition-all shadow-xs ${
                                      bInfo
                                        ? `${bInfo.bgClass} ${bInfo.borderClass} hover:border-amber-400`
                                        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:border-amber-400 hover:bg-emerald-500/25'
                                    }`}
                                    title="🔒 Seat/Berth is locked! Triple-click here to edit"
                                  >
                                    <Lock className="w-3.5 h-3.5 text-amber-400 group-hover:scale-110 transition-transform" />
                                    <span className="text-white text-xs font-black tracking-wide">{pilgrim.seatNumber}</span>
                                    {bInfo && (
                                      <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${bInfo.bgClass} ${bInfo.textClass} ${bInfo.borderClass}`}>
                                        {bInfo.code}
                                      </span>
                                    )}
                                    <span className="text-[10px] text-amber-400/90 font-sans font-semibold">
                                      (Locked)
                                    </span>
                                  </div>

                                  {isSeniorOnUpper && (
                                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 mt-1">
                                      ⚠️ Senior on {bInfo?.code || 'Upper'}
                                    </span>
                                  )}

                                  {pilgrim.pnrNumber && (
                                    <span className="text-[9px] text-sky-400 font-mono mt-0.5">
                                      PNR: {pilgrim.pnrNumber}
                                    </span>
                                  )}
                                  {pilgrim.boardingStation && (
                                    <span className="text-[9px] text-slate-400 font-sans">
                                      Stn: {pilgrim.boardingStation}
                                    </span>
                                  )}

                                  <span className="text-[9px] text-slate-500 mt-1 flex items-center justify-center gap-1 select-none">
                                    <MousePointerClick className="w-2.5 h-2.5 text-slate-500" />
                                    Triple-click to edit
                                  </span>
                                </>
                              );
                            })()}
                            {lockedHint?.id === pilgrim.id && (
                              <span className="text-[10px] font-bold text-amber-300 bg-amber-500/20 border border-amber-500/40 px-2 py-0.5 rounded-full mt-1 inline-block animate-bounce">
                                {lockedHint.message}
                              </span>
                            )}
                          </div>
                        ) : (
                          /* DIRECT ENTRY INPUT FOR UNSEATED PILGRIM */
                          <div className="inline-flex items-center justify-center gap-1.5">
                            <input
                              ref={el => { inputRefs.current[pilgrim.id] = el; }}
                              type="text"
                              value={directSeatInputs[pilgrim.id] ?? ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                setDirectSeatInputs(prev => ({ ...prev, [pilgrim.id]: val }));
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  const val = directSeatInputs[pilgrim.id];
                                  if (val && val.trim()) {
                                    handleSaveManualSeat(pilgrim.id, val, true /* auto-focus next */);
                                  } else {
                                    alert('Please enter a seat number (e.g. 1A, 12, S-3).');
                                  }
                                }
                              }}
                              placeholder="Type Seat #"
                              className="w-24 sm:w-28 px-2.5 py-1.5 bg-slate-950 border border-slate-700/80 hover:border-orange-500 focus:border-orange-500 rounded-xl text-white font-mono font-bold text-xs focus:outline-none shadow-xs text-center transition-all placeholder:text-slate-600 placeholder:font-sans placeholder:font-normal uppercase"
                            />
                            <button
                              onClick={() => {
                                const val = directSeatInputs[pilgrim.id];
                                if (val && val.trim()) {
                                  handleSaveManualSeat(pilgrim.id, val, true);
                                } else {
                                  alert('Please enter a seat number (e.g. 1A, 12, S-3).');
                                }
                              }}
                              disabled={!directSeatInputs[pilgrim.id]?.trim()}
                              className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                                directSeatInputs[pilgrim.id]?.trim()
                                  ? 'bg-emerald-500 hover:bg-emerald-600 text-white cursor-pointer shadow-xs'
                                  : 'bg-slate-800 text-slate-600 cursor-not-allowed opacity-50'
                              }`}
                              title="Save & Lock this seat (Enter)"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>

                      {/* Action */}
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          {editingSeatPassengerId === pilgrim.id ? (
                            /* Editing Action controls */
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => handleSaveManualSeat(pilgrim.id, manualSeatInput)}
                                className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1"
                              >
                                <Check className="w-3 h-3" />
                                <span>Save & Lock</span>
                              </button>
                              <button
                                onClick={() => {
                                  setEditingSeatPassengerId(null);
                                  setManualSeatInput('');
                                }}
                                className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : isSeated ? (
                            /* LOCKED: Can only be edited via Triple-Click */
                            <div
                              onClick={(e) => handleSeatClick(e, pilgrim)}
                              className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/40 transition-all select-none group"
                              title="Seat is locked! Triple-click over the seat to edit"
                            >
                              <Lock className="w-3.5 h-3.5 text-amber-500/80 group-hover:scale-110 transition-transform" />
                              <span className="text-xs font-semibold">Locked</span>
                            </div>
                          ) : (
                            /* Unassigned Pilgrim: Direct entry lock button + modal trigger */
                            <div className="flex items-center justify-center gap-1.5">
                              {directSeatInputs[pilgrim.id]?.trim() ? (
                                <button
                                  onClick={() => handleSaveManualSeat(pilgrim.id, directSeatInputs[pilgrim.id], true)}
                                  className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1 animate-in fade-in"
                                >
                                  <Check className="w-3 h-3" />
                                  <span>Lock Seat</span>
                                </button>
                              ) : (
                                <span className="text-[11px] text-slate-500 font-mono flex items-center gap-1">
                                  <span>↵ Enter</span>
                                </span>
                              )}
                              <button
                                onClick={() => {
                                  setAssigningPassenger(pilgrim);
                                  setManualModalSeat('');
                                }}
                                className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                                title="Pick from available seats modal"
                              >
                                <ChevronDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredPilgrims.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-16 text-center text-slate-500">
                      <Armchair className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                      <p className="text-sm font-semibold text-slate-400">No pilgrims found</p>
                      <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                        {tourPilgrims.length === 0
                          ? `No pilgrims registered for ${selectedTourName} yet. Go to Registration to register passengers.`
                          : 'No passenger records match your current search and filter settings.'}
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ========================================================================= */
        /* COACH MAP VIEW: Visual Layout (Train Coach vs 2x2 Bus)                    */
        /* ========================================================================= */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Seating Map (8 cols) */}
          <div className="lg:col-span-8 bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-7 shadow-2xl space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                    isTrainCoach
                      ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                      : 'bg-orange-500/10 text-orange-400 border-orange-500/20'
                  }`}>
                    {isTrainCoach ? '🚆 Indian Railways Coach' : '🚌 2x2 Bus Deluxe'}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    {activeVehicle?.vehicleNumber || (isTrainCoach ? 'LHB Rake' : 'Coach Reg: N/A')}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white mt-1 flex items-center gap-2">
                  {activeVehicle?.vehicleName}
                </h3>
              </div>

              {/* Legend */}
              <div className="flex items-center gap-2.5 text-[11px] flex-wrap">
                {isTrainCoach ? (
                  <>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                      🟢 LB (Lower)
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold">
                      🟡 MB (Mid)
                    </span>
                    <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 font-bold">
                      🔵 UB (Upper)
                    </span>
                    <span className="px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-500/30 font-bold">
                      🟢 SL (Side Lower)
                    </span>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3.5 h-3.5 rounded bg-emerald-500/20 border border-emerald-500" />
                      <span className="text-slate-300">Allocated</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3.5 h-3.5 rounded bg-slate-950 border border-slate-700 border-dashed" />
                      <span className="text-slate-400">Available</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {isTrainCoach ? (
              /* ========================================================================= */
              /* INDIAN RAILWAYS COMPARTMENTS & BAYS LAYOUT (LHB/ICF Pattern)              */
              /* ========================================================================= */
              <div className="space-y-4 pt-1">
                {/* Train Info Banner */}
                <div className="bg-slate-950/80 border border-sky-500/20 rounded-2xl p-3 px-4 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Train className="w-4 h-4 text-sky-400 flex-shrink-0" />
                    <span className="text-slate-300">
                      Coach Type: <strong className="text-sky-300 uppercase">{activeVehicle?.coachType || 'Sleeper (72 Berths)'}</strong>
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono">
                    Total Berths: <strong className="text-white">{activeVehicle?.totalSeats || 72}</strong> • Available: <strong className="text-emerald-400">{vacantSeats.length}</strong>
                  </span>
                </div>

                {/* Compartment Bays */}
                <div className="space-y-3.5">
                  {Array.from(new Set(seatLayoutList.map(s => s.row))).map(bayNum => {
                    const baySeats = seatLayoutList.filter(s => s.row === bayNum);
                    const mainCabinSeats = baySeats.filter(s => s.col !== 'SL' && s.col !== 'SU');
                    const sideSeats = baySeats.filter(s => s.col === 'SL' || s.col === 'SU');

                    return (
                      <div key={bayNum} className="bg-slate-950/70 border border-slate-800/90 rounded-2xl p-3.5 shadow-sm space-y-2.5">
                        <div className="flex items-center justify-between border-b border-slate-800/70 pb-1.5 text-xs">
                          <span className="font-bold text-sky-400 flex items-center gap-1.5">
                            <Ticket className="w-3.5 h-3.5 text-sky-400" />
                            Bay / Compartment {bayNum}
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono">
                            Berths #{baySeats[0]?.id} - #{baySeats[baySeats.length - 1]?.id}
                          </span>
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
                          {/* Main Cabin (6 Berths) */}
                          <div className="flex-1 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/60">
                            <div className="text-[9px] text-slate-400 uppercase font-bold tracking-wider mb-2 flex items-center justify-between">
                              <span>Main Cabin (Inside)</span>
                              <span className="text-slate-500 font-mono">{mainCabinSeats.length} Berths</span>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              {mainCabinSeats.map(seat => {
                                const occupant = getOccupantForSeat(seat.id);
                                const isOccupied = !!occupant;
                                const bInfo = seat.berthInfo || getIndianRailwaysBerthType(parseInt(seat.id, 10));
                                const isSeniorOnUpper = occupant && (occupant.age || 0) >= 60 && !bInfo.isLower;

                                return (
                                  <div
                                    key={seat.id}
                                    onClick={(e) => occupant ? handleSeatClick(e, occupant) : (setAssigningPassenger(unseatedPilgrims[0] || null), setManualModalSeat(seat.id))}
                                    className={`p-2 rounded-xl border transition-all cursor-pointer relative flex flex-col justify-between min-h-[66px] ${
                                      isOccupied
                                        ? `${bInfo.bgClass} ${bInfo.borderClass} hover:border-amber-400`
                                        : 'bg-slate-950 border-slate-800 border-dashed hover:border-sky-500/70'
                                    }`}
                                    title={isOccupied ? `Berth ${seat.id} (${bInfo.name}) is occupied by ${occupant.fullName}. Locked (Triple-click to edit)` : `Berth ${seat.id} (${bInfo.name}) is vacant. Click to assign.`}
                                  >
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-1.5">
                                        <span className="font-mono font-black text-xs text-white">
                                          #{seat.id}
                                        </span>
                                        <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${bInfo.bgClass} ${bInfo.textClass} ${bInfo.borderClass}`}>
                                          {bInfo.code}
                                        </span>
                                      </div>
                                      {isOccupied ? (
                                        <Lock className="w-3 h-3 text-amber-400" />
                                      ) : (
                                        <span className="text-[9px] text-slate-600 font-mono">+ Empty</span>
                                      )}
                                    </div>

                                    <div className="mt-1">
                                      {isOccupied ? (
                                        <div>
                                          <strong className="text-xs text-white block truncate leading-tight">
                                            {occupant.fullName}
                                          </strong>
                                          <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                                            <span>{occupant.gender || '—'}</span>
                                            {occupant.age && <span>• {occupant.age}y</span>}
                                            {isSeniorOnUpper && (
                                              <span className="text-[8px] font-bold px-1 rounded bg-amber-500/30 text-amber-200 border border-amber-500/40">
                                                ⚠️ Senior
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      ) : (
                                        <span className="text-[9px] text-slate-500 font-medium">+ Click to seat</span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Gangway / Aisle */}
                          <div className="hidden sm:flex flex-col items-center justify-center px-2 py-2 bg-slate-950/40 rounded-xl border border-slate-800/40 text-slate-600 font-mono text-[9px] uppercase tracking-widest">
                            <span className="rotate-90">AISLE</span>
                          </div>

                          {/* Side Berths (2 Berths: SL & SU) */}
                          <div className="w-full sm:w-44 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/60 flex flex-col justify-between">
                            <div className="text-[9px] text-slate-400 uppercase font-bold tracking-wider mb-2 flex items-center justify-between">
                              <span>Side Berths</span>
                              <span className="text-slate-500 font-mono">{sideSeats.length} Berths</span>
                            </div>
                            <div className="space-y-2 flex-1 flex flex-col justify-between">
                              {sideSeats.map(seat => {
                                const occupant = getOccupantForSeat(seat.id);
                                const isOccupied = !!occupant;
                                const bInfo = seat.berthInfo || getIndianRailwaysBerthType(parseInt(seat.id, 10));
                                const isSeniorOnUpper = occupant && (occupant.age || 0) >= 60 && !bInfo.isLower;

                                return (
                                  <div
                                    key={seat.id}
                                    onClick={(e) => occupant ? handleSeatClick(e, occupant) : (setAssigningPassenger(unseatedPilgrims[0] || null), setManualModalSeat(seat.id))}
                                    className={`p-2 rounded-xl border transition-all cursor-pointer relative flex flex-col justify-between min-h-[66px] ${
                                      isOccupied
                                        ? `${bInfo.bgClass} ${bInfo.borderClass} hover:border-amber-400`
                                        : 'bg-slate-950 border-slate-800 border-dashed hover:border-sky-500/70'
                                    }`}
                                    title={isOccupied ? `Side Berth ${seat.id} (${bInfo.name}) is occupied by ${occupant.fullName}. Locked (Triple-click to edit)` : `Side Berth ${seat.id} (${bInfo.name}) is vacant. Click to assign.`}
                                  >
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-1.5">
                                        <span className="font-mono font-black text-xs text-white">
                                          #{seat.id}
                                        </span>
                                        <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${bInfo.bgClass} ${bInfo.textClass} ${bInfo.borderClass}`}>
                                          {bInfo.code}
                                        </span>
                                      </div>
                                      {isOccupied ? (
                                        <Lock className="w-3 h-3 text-amber-400" />
                                      ) : (
                                        <span className="text-[9px] text-slate-600 font-mono">+ Empty</span>
                                      )}
                                    </div>

                                    <div className="mt-1">
                                      {isOccupied ? (
                                        <div>
                                          <strong className="text-xs text-white block truncate leading-tight">
                                            {occupant.fullName}
                                          </strong>
                                          <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                                            <span>{occupant.gender || '—'}</span>
                                            {occupant.age && <span>• {occupant.age}y</span>}
                                            {isSeniorOnUpper && (
                                              <span className="text-[8px] font-bold px-1 rounded bg-amber-500/30 text-amber-200 border border-amber-500/40">
                                                ⚠️ Senior
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      ) : (
                                        <span className="text-[9px] text-slate-500 font-medium">+ Click to seat</span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* ========================================================================= */
              /* STANDARD BUS COCKPIT & 2x2 SEATS GRID                                     */
              /* ========================================================================= */
              <>
                {/* Cockpit */}
                <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 flex items-center justify-between text-xs text-slate-400">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 font-bold">
                      🚪
                    </div>
                    <span>Front Entrance</span>
                  </div>
                  <div className="font-mono text-[11px]">
                    <span>FRONT (WINDSHIELD)</span>
                  </div>
                  <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl">
                    <span>🛞</span>
                    <span className="font-semibold text-slate-300">Driver Cabin</span>
                  </div>
                </div>

                {/* Seats Grid */}
                <div className="space-y-3 pt-2">
                  {Array.from(new Set(seatLayoutList.map(s => s.row))).map(rowNum => {
                    const rowSeats = seatLayoutList.filter(s => s.row === rowNum);
                    const leftSeats = rowSeats.filter(s => s.col === 'A' || s.col === 'B');
                    const rightSeats = rowSeats.filter(s => s.col === 'C' || s.col === 'D');

                    return (
                      <div key={rowNum} className="flex items-center justify-between gap-3 sm:gap-6 bg-slate-950/40 p-2 rounded-2xl border border-slate-800/40">
                        {/* Left Pair */}
                        <div className="flex items-center gap-2 sm:gap-3 flex-1">
                          {leftSeats.map(seat => {
                            const occupant = getOccupantForSeat(seat.id);
                            const isOccupied = !!occupant;

                            return (
                              <div
                                key={seat.id}
                                onClick={(e) => occupant && handleSeatClick(e, occupant)}
                                className={`flex-1 min-h-[64px] p-2 rounded-xl text-left border relative flex flex-col justify-between cursor-pointer transition-all ${
                                  isOccupied
                                    ? 'bg-emerald-500/15 border-emerald-500/50 hover:border-amber-400/60'
                                    : 'bg-slate-950 border-slate-800 border-dashed hover:border-orange-500/60'
                                }`}
                                title={isOccupied ? `Seat ${seat.id} is occupied by ${occupant.fullName}. Locked (Triple-click to edit)` : `Seat ${seat.id} is vacant.`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className={`font-mono text-xs font-black ${isOccupied ? 'text-white' : 'text-slate-400'}`}>
                                    {seat.id}
                                  </span>
                                  {isOccupied ? (
                                    <Lock className="w-3 h-3 text-amber-400" />
                                  ) : (
                                    <Armchair className="w-3.5 h-3.5 text-slate-600" />
                                  )}
                                </div>
                                <div className="mt-1">
                                  {isOccupied ? (
                                    <div>
                                      <strong className="text-xs text-white block truncate leading-tight">
                                        {occupant.fullName}
                                      </strong>
                                      <div className="text-[10px] text-slate-400 flex items-center gap-1">
                                        <span>{occupant.gender || '—'}</span>
                                        {occupant.age && <span>• {occupant.age}y</span>}
                                      </div>
                                    </div>
                                  ) : (
                                    <span className="text-[10px] text-slate-500 font-medium">+ Vacant</span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Aisle */}
                        <div className="w-8 sm:w-12 text-center text-[10px] font-mono text-slate-600 uppercase select-none">
                          R{rowNum}
                        </div>

                        {/* Right Pair */}
                        <div className="flex items-center gap-2 sm:gap-3 flex-1">
                          {rightSeats.map(seat => {
                            const occupant = getOccupantForSeat(seat.id);
                            const isOccupied = !!occupant;

                            return (
                              <div
                                key={seat.id}
                                onClick={(e) => occupant && handleSeatClick(e, occupant)}
                                className={`flex-1 min-h-[64px] p-2 rounded-xl text-left border relative flex flex-col justify-between cursor-pointer transition-all ${
                                  isOccupied
                                    ? 'bg-emerald-500/15 border-emerald-500/50 hover:border-amber-400/60'
                                    : 'bg-slate-950 border-slate-800 border-dashed hover:border-orange-500/60'
                                }`}
                                title={isOccupied ? `Seat ${seat.id} is occupied by ${occupant.fullName}. Locked (Triple-click to edit)` : `Seat ${seat.id} is vacant.`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className={`font-mono text-xs font-black ${isOccupied ? 'text-white' : 'text-slate-400'}`}>
                                    {seat.id}
                                  </span>
                                  {isOccupied ? (
                                    <Lock className="w-3 h-3 text-amber-400" />
                                  ) : (
                                    <Armchair className="w-3.5 h-3.5 text-slate-600" />
                                  )}
                                </div>
                                <div className="mt-1">
                                  {isOccupied ? (
                                    <div>
                                      <strong className="text-xs text-white block truncate leading-tight">
                                        {occupant.fullName}
                                      </strong>
                                      <div className="text-[10px] text-slate-400 flex items-center gap-1">
                                        <span>{occupant.gender || '—'}</span>
                                        {occupant.age && <span>• {occupant.age}y</span>}
                                      </div>
                                    </div>
                                  ) : (
                                    <span className="text-[10px] text-slate-500 font-medium">+ Vacant</span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Unassigned Quick Panel (4 cols) */}
          <div className="lg:col-span-4 bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
            <h3 className="font-bold text-white text-base flex items-center gap-2 border-b border-slate-800 pb-3">
              <Users className="w-4 h-4 text-orange-400" />
              Unseated Pilgrims ({unseatedPilgrims.length})
            </h3>
            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {unseatedPilgrims.map(p => (
                <div key={p.id} className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex items-center justify-between gap-2.5">
                  <div className="truncate flex-1">
                    <strong className="text-white text-xs block truncate">{p.fullName}</strong>
                    <div className="text-[10px] text-slate-400 flex items-center gap-1">
                      <span>{p.gender || '—'}</span>
                      {p.age && <span>• {p.age}y</span>}
                    </div>
                  </div>
                  <button
                    onClick={() => setAssigningPassenger(p)}
                    className="px-2.5 py-1 bg-orange-500/20 hover:bg-orange-500 text-orange-400 hover:text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
                  >
                    Assign
                  </button>
                </div>
              ))}
              {unseatedPilgrims.length === 0 && (
                <div className="py-12 text-center text-slate-500 text-xs">
                  All pilgrims seated!
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: ASSIGN SEAT FOR PASSENGER                         */}
      {/* ======================================================== */}
      {assigningPassenger && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-orange-500/30 rounded-2xl w-full max-w-md p-6 shadow-2xl relative animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-orange-500/20 text-orange-400">
                  <Armchair className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">
                    Select Seat for {assigningPassenger.fullName}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Gender: {assigningPassenger.gender || '—'} • Age: {assigningPassenger.age || '—'} yrs
                  </p>
                </div>
              </div>
              <button
                onClick={() => setAssigningPassenger(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Manual Seat Entry Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (manualModalSeat.trim()) {
                    handleSaveManualSeat(assigningPassenger.id, manualModalSeat.trim());
                  }
                }}
                className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <Armchair className="w-4 h-4 text-orange-400" />
                    <span>Enter Seat Number Manually:</span>
                  </label>
                  <span className="text-[10px] text-amber-400 font-semibold flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    Locks after entry
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    value={manualModalSeat}
                    onChange={(e) => setManualModalSeat(e.target.value)}
                    placeholder="Type seat (e.g. 1A, 12, S-3)..."
                    className="flex-1 bg-slate-900 border border-slate-700 focus:border-orange-500 rounded-xl px-3 py-2 text-white font-mono font-bold text-sm focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl text-xs font-bold shadow-md shadow-orange-500/20 cursor-pointer flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Assign & Lock</span>
                  </button>
                </div>
                <p className="text-[10px] text-slate-500">
                  🔒 After entering, the seat is locked. To edit later, triple-click directly over the seat.
                </p>
              </form>

              {/* Vacant Seats Grid (Quick Pick) */}
              <div>
                <p className="text-xs text-slate-400 mb-2 font-medium">
                  Or pick an available {isTrainCoach ? 'berth' : 'seat'} on <strong>{activeVehicle?.vehicleName}</strong>:
                </p>
                <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1">
                  {vacantSeats.map(seat => {
                    const bInfo = seat.berthInfo;
                    return (
                      <button
                        key={seat.id}
                        type="button"
                        onClick={() => handleSaveManualSeat(assigningPassenger.id, seat.id)}
                        className={`p-2 rounded-xl border text-center transition-all cursor-pointer group ${
                          bInfo
                            ? `${bInfo.bgClass} ${bInfo.borderClass} hover:border-amber-400`
                            : 'bg-slate-950 border-slate-800 hover:border-orange-500 hover:bg-orange-500/10'
                        }`}
                      >
                        {isTrainCoach ? (
                          <div className="flex flex-col items-center">
                            <span className="font-mono text-xs font-bold text-white block">
                              #{seat.id}
                            </span>
                            {bInfo && (
                              <span className={`text-[9px] font-bold mt-0.5 ${bInfo.textClass}`}>
                                {bInfo.code}
                              </span>
                            )}
                          </div>
                        ) : (
                          <>
                            <Armchair className="w-4 h-4 text-slate-500 group-hover:text-orange-400 mx-auto mb-1" />
                            <span className="font-mono text-xs font-bold text-white group-hover:text-orange-400 block">
                              {seat.id}
                            </span>
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {vacantSeats.length === 0 && (
                <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl text-xs text-center">
                  No vacant seats available on this vehicle. Please enter a custom seat number above or add another bus.
                </div>
              )}

              <button
                type="button"
                onClick={() => setAssigningPassenger(null)}
                className="w-full py-2.5 rounded-xl border border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-white text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: ADD NEW COACH / BUS                               */}
      {/* ======================================================== */}
      {isNewBusModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                {newVehType === 'train' ? (
                  <Train className="w-5 h-5 text-sky-400" />
                ) : (
                  <BusFront className="w-5 h-5 text-orange-400" />
                )}
                <span>Add New Coach / Vehicle</span>
              </h3>
              <button
                onClick={() => setIsNewBusModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddNewBus} className="space-y-4 text-xs">
              {/* Type Switcher */}
              <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 grid grid-cols-2 gap-1 text-center font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setNewVehType('train');
                    setNewCoachType('sleeper');
                    setNewBusSeats(72);
                    setNewBusName('Coach S2 (Sleeper - 72 Berths)');
                  }}
                  className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    newVehType === 'train'
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40 shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Train className="w-4 h-4 text-sky-400" />
                  <span>🚆 Train Coach (IRCTC)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNewVehType('bus');
                    setNewBusSeats(40);
                    setNewBusName('Bus 2 (AC Deluxe)');
                  }}
                  className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    newVehType === 'bus'
                      ? 'bg-orange-500/20 text-orange-300 border border-orange-500/40 shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <BusFront className="w-4 h-4 text-orange-400" />
                  <span>🚌 Road Bus</span>
                </button>
              </div>

              {/* Train Coach Quick Presets */}
              {newVehType === 'train' && (
                <div className="space-y-2 bg-slate-950/80 p-3 rounded-xl border border-sky-500/20">
                  <div className="flex items-center justify-between text-[11px] text-slate-300">
                    <span className="font-semibold text-sky-400">1-Click Coach Presets:</span>
                    <span className="text-[10px] text-slate-500">Auto-fills name & berths</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {[
                      { name: 'Coach S1 (Sleeper)', type: 'sleeper', seats: 72 },
                      { name: 'Coach S2 (Sleeper)', type: 'sleeper', seats: 72 },
                      { name: 'Coach S3 (Sleeper)', type: 'sleeper', seats: 72 },
                      { name: 'Coach B1 (3AC)', type: '3ac', seats: 64 },
                      { name: 'Coach B2 (3AC)', type: '3ac', seats: 64 },
                      { name: 'Coach A1 (2AC)', type: '2ac', seats: 48 },
                    ].map(p => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => {
                          setNewBusName(`${p.name} - ${p.seats} Berths`);
                          setNewCoachType(p.type as CoachType);
                          setNewBusSeats(p.seats);
                        }}
                        className="p-1.5 bg-slate-900 hover:bg-sky-500/10 border border-slate-800 hover:border-sky-500/40 rounded-lg text-[10px] font-mono text-slate-300 hover:text-sky-300 transition-all text-center cursor-pointer"
                      >
                        + {p.name}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <div>
                      <label className="block text-slate-400 text-[10px] font-medium mb-1">Train No.</label>
                      <input
                        type="text"
                        value={newTrainNumber}
                        onChange={(e) => setNewTrainNumber(e.target.value)}
                        placeholder="e.g. 12802"
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 font-mono text-xs focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 text-[10px] font-medium mb-1">Train Name</label>
                      <input
                        type="text"
                        value={newTrainName}
                        onChange={(e) => setNewTrainName(e.target.value)}
                        placeholder="e.g. Purushottam Exp"
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  {newVehType === 'train' ? 'Coach Name (যেমন: Coach S1)' : 'Bus / Vehicle Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={newBusName}
                  onChange={(e) => setNewBusName(e.target.value)}
                  placeholder={newVehType === 'train' ? 'e.g. Coach S2 (Sleeper)' : 'e.g. Bus 2 (AC Deluxe)'}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  {newVehType === 'train' ? 'Rake / Bogie ID (Optional)' : 'Vehicle Plate Number'}
                </label>
                <input
                  type="text"
                  value={newBusNumber}
                  onChange={(e) => setNewBusNumber(e.target.value)}
                  placeholder={newVehType === 'train' ? 'e.g. LHB-2024-ER' : 'e.g. UP-32-AB-5678'}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    {newVehType === 'train' ? 'Total Berths (বার্থ সংখ্যা) *' : 'Total Seats *'}
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="120"
                    value={newBusSeats}
                    onChange={(e) => setNewBusSeats(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Layout</label>
                  {newVehType === 'train' ? (
                    <select
                      value={newCoachType}
                      onChange={(e) => {
                        const ct = e.target.value as CoachType;
                        setNewCoachType(ct);
                        if (ct === 'sleeper') setNewBusSeats(72);
                        if (ct === '3ac') setNewBusSeats(64);
                        if (ct === '2ac') setNewBusSeats(48);
                        if (ct === 'cc') setNewBusSeats(73);
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none"
                    >
                      <option value="sleeper">Sleeper (8 Berths/Bay - 72 Total)</option>
                      <option value="3ac">AC 3-Tier (8 Berths/Bay - 64 Total)</option>
                      <option value="2ac">AC 2-Tier (6 Berths/Bay - 48 Total)</option>
                      <option value="cc">Chair Car (3x2 Layout - 73 Seats)</option>
                    </select>
                  ) : (
                    <select className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-300 focus:outline-none">
                      <option value="2x2">2 x 2 Standard</option>
                    </select>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    {newVehType === 'train' ? 'Coach In-Charge / Leader' : 'Driver / Captain Name'}
                  </label>
                  <input
                    type="text"
                    value={newDriverName}
                    onChange={(e) => setNewDriverName(e.target.value)}
                    placeholder={newVehType === 'train' ? 'e.g. HG Govinda Das' : 'e.g. Ram Sevak'}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    {newVehType === 'train' ? 'In-Charge Phone' : 'Driver Phone'}
                  </label>
                  <input
                    type="text"
                    value={newDriverPhone}
                    onChange={(e) => setNewDriverPhone(e.target.value)}
                    placeholder="+91 98300 00000"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsNewBusModalOpen(false)}
                  className="w-1/2 py-2.5 rounded-xl border border-slate-800 text-slate-400 hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold rounded-xl shadow-lg shadow-orange-500/20 cursor-pointer"
                >
                  {newVehType === 'train' ? 'Add Coach' : 'Add Vehicle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: PRINTABLE MANIFEST MATCHING EXACT REQUESTED STRUCTURE              */}
      {/* Sl. No, Full Name, Gender, Age, Seat Number                               */}
      {/* ========================================================================= */}
      {isManifestOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-orange-400" />
                <div>
                  <h3 className="font-bold text-white text-base">Seat Allocation Passenger Manifest</h3>
                  <p className="text-xs text-slate-400">{selectedTourName} • {activeVehicle?.vehicleName}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Sheet</span>
                </button>
                <button
                  onClick={() => setIsManifestOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto p-5 flex-1 space-y-4">
              <table className="w-full text-left text-xs border border-slate-800 rounded-xl overflow-hidden">
                <thead className="bg-slate-950 text-slate-400 uppercase font-bold border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3 text-center w-16">Sl. No</th>
                    <th className="py-2.5 px-3">Full Name</th>
                    <th className="py-2.5 px-3 text-center">Gender</th>
                    <th className="py-2.5 px-3 text-center">Age</th>
                    <th className="py-2.5 px-3 text-center">Seat Number</th>
                    <th className="py-2.5 px-3">Phone</th>
                    <th className="py-2.5 px-3">Special Request</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-300">
                  {tourPilgrims
                    .slice()
                    .sort((a, b) => {
                      if (a.seatNumber && b.seatNumber) return a.seatNumber.localeCompare(b.seatNumber, undefined, { numeric: true });
                      if (a.seatNumber) return -1;
                      if (b.seatNumber) return 1;
                      return a.fullName.localeCompare(b.fullName);
                    })
                    .map((p, idx) => (
                      <tr key={p.id} className="hover:bg-slate-800/30">
                        <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-white">
                          {p.fullName}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          {p.gender || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono">
                          {p.age ? `${p.age} yrs` : '—'}
                          {p.dateOfBirth && <div className="text-[10px] text-slate-500 font-sans">{p.dateOfBirth}</div>}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono font-bold text-cyan-400">
                          {p.seatNumber || '— Unassigned —'}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-400">
                          {p.phoneNumber}
                        </td>
                        <td className="py-2.5 px-3 text-amber-300">
                          {p.notes || '—'}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: QUICK EDIT PILGRIM DETAILS                        */}
      {/* ======================================================== */}
      {pilgrimEditTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-500/30 rounded-3xl w-full max-w-lg p-6 shadow-2xl relative animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">
                    Edit Pilgrim Details
                  </h3>
                  <p className="text-xs text-slate-400">
                    #{pilgrimEditTarget.registrationNumber} • {pilgrimEditTarget.tourName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setPilgrimEditTarget(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePilgrimEdit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={pEditName}
                  onChange={(e) => setPEditName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-white font-medium focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Gender *</label>
                  <select
                    value={pEditGender}
                    onChange={(e) => setPEditGender(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-slate-200 focus:outline-none"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={pEditDob}
                    onChange={(e) => handlePEditDobChange(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-1.5 text-slate-200 font-mono focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Age (Years)</label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={pEditAge}
                    onChange={(e) => setPEditAge(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={pEditPhone}
                    onChange={(e) => setPEditPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Residential City / Address</label>
                  <input
                    type="text"
                    value={pEditAddress}
                    onChange={(e) => setPEditAddress(e.target.value)}
                    placeholder="e.g. Kolkata, West Bengal"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Seat / Berth No</label>
                  <input
                    type="text"
                    value={pEditSeatNumber}
                    onChange={(e) => setPEditSeatNumber(e.target.value)}
                    placeholder="e.g. 1A, S3-45, B2-12"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-cyan-300 font-mono uppercase focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Room No (হোটেল/ধর্মশালা)</label>
                  <input
                    type="text"
                    value={pEditRoomNumber}
                    onChange={(e) => setPEditRoomNumber(e.target.value)}
                    placeholder="e.g. 101, A-204"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-emerald-300 font-mono uppercase focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Special Notes / Requests</label>
                <input
                  type="text"
                  value={pEditNotes}
                  onChange={(e) => setPEditNotes(e.target.value)}
                  placeholder="e.g. Senior citizen, diet preferences"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-slate-200 focus:outline-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-amber-500/30 space-y-1.5">
                <label className="block text-amber-300 font-bold text-xs">
                  4-Digit Admin Passcode (Required to Save Changes)
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pEditPasscode}
                  onChange={(e) => {
                    setPEditPasscode(e.target.value.replace(/\D/g, '').slice(0, 4));
                    setPEditPasscodeError('');
                  }}
                  placeholder="Enter 4-digit passcode (••••)"
                  className="w-full bg-slate-900 border border-slate-700 focus:border-amber-500 rounded-xl px-3 py-2 text-white font-mono tracking-widest focus:outline-none"
                />
                {pEditPasscodeError && (
                  <p className="text-rose-400 text-xs font-semibold">{pEditPasscodeError}</p>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                {onDeleteRegistration && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Are you sure you want to permanently delete pilgrim "${pilgrimEditTarget.fullName}"? This will release their allocated seat.`)) {
                        onDeleteRegistration(pilgrimEditTarget.id);
                        setPilgrimEditTarget(null);
                        setNotice(`Deleted pilgrim "${pilgrimEditTarget.fullName}".`);
                        setTimeout(() => setNotice(null), 3000);
                      }
                    }}
                    className="px-3 py-2.5 rounded-xl border border-rose-500/40 text-rose-400 hover:bg-rose-500/15 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete User</span>
                  </button>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPilgrimEditTarget(null)}
                    className="px-4 py-2.5 rounded-xl border border-slate-800 hover:bg-slate-800 text-slate-400 font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold rounded-xl shadow-lg shadow-orange-500/20 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Save Details</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Badges & Luggage Tags Printing Modal */}
      <PilgrimBadgesModal
        isOpen={showBadgesModal}
        onClose={() => setShowBadgesModal(false)}
        registrations={tourPilgrims}
        tour={tours.find(t => (t.name || '').toLowerCase() === (selectedTourName || '').toLowerCase()) || null}
        tours={tours}
        tourName={selectedTourName}
        initialMode={badgesInitialMode}
      />

      {/* WhatsApp Broadcast Kit Modal */}
      <BroadcastKitModal
        isOpen={showBroadcastModal}
        onClose={() => setShowBroadcastModal(false)}
        tourName={selectedTourName}
        tour={tours.find(t => (t.name || '').toLowerCase() === (selectedTourName || '').toLowerCase()) || null}
        registrations={tourPilgrims}
      />
    </div>
  );
};
