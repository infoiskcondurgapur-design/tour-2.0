import React, { useMemo, useState } from 'react';
import {
  BedDouble,
  CheckCircle2,
  Compass,
  Crown,
  Download,
  Phone,
  Plus,
  Printer,
  Search,
  UserMinus,
  UserPlus,
  Users,
  AlertCircle,
} from 'lucide-react';
import { PassengerRegistration, Tour } from '../types';

interface RoomAllocationViewProps {
  tours: Tour[];
  registrations: PassengerRegistration[];
  onUpdateRegistration: (registration: PassengerRegistration) => void;
  initialTour?: string;
}

export const RoomAllocationView: React.FC<RoomAllocationViewProps> = ({
  tours,
  registrations,
  onUpdateRegistration,
  initialTour,
}) => {
  const tourOptions = useMemo(() => {
    const names = new Set<string>();
    tours.forEach((t) => t.name && names.add(t.name));
    registrations.forEach((r) => r.tourName && names.add(r.tourName));
    return Array.from(names);
  }, [tours, registrations]);

  const [selectedTour, setSelectedTour] = useState<string>(
    initialTour || tourOptions[0] || 'ALL'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState<'ALL' | 'Male' | 'Female'>('ALL');
  const [customRooms, setCustomRooms] = useState<string[]>([]);
  const [newRoomInput, setNewRoomInput] = useState('');
  const [activeTargetRoom, setActiveTargetRoom] = useState<string>('');
  const [notice, setNotice] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3000);
  };

  const tourRegistrations = useMemo(() => {
    return registrations.filter(
      (r) =>
        r.status !== 'refunded' &&
        (selectedTour === 'ALL' || r.tourName === selectedTour)
    );
  }, [registrations, selectedTour]);

  const assignedPilgrims = useMemo(
    () => tourRegistrations.filter((r) => Boolean(r.roomNumber && r.roomNumber.trim())),
    [tourRegistrations]
  );

  const unassignedPilgrims = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tourRegistrations.filter((r) => {
      if (r.roomNumber && r.roomNumber.trim()) return false;
      if (genderFilter !== 'ALL' && r.gender !== genderFilter) return false;
      if (q) {
        const hay = [
          r.fullName,
          r.registrationNumber,
          r.phoneNumber,
          r.leaderName || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tourRegistrations, genderFilter, searchQuery]);

  const roomsMap = useMemo(() => {
    const map = new Map<string, PassengerRegistration[]>();
    customRooms.forEach((rm) => {
      const clean = rm.trim().toUpperCase();
      if (clean && !map.has(clean)) map.set(clean, []);
    });
    assignedPilgrims.forEach((p) => {
      const rm = (p.roomNumber || '').trim().toUpperCase();
      if (!rm) return;
      const list = map.get(rm) || [];
      list.push(p);
      map.set(rm, list);
    });
    return new Map(
      Array.from(map.entries()).sort(([a], [b]) =>
        a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
      )
    );
  }, [assignedPilgrims, customRooms]);

  const roomNames = useMemo(() => Array.from(roomsMap.keys()), [roomsMap]);

  const effectiveTargetRoom =
    activeTargetRoom && roomsMap.has(activeTargetRoom)
      ? activeTargetRoom
      : roomNames[0] || '';

  const handleAddRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newRoomInput.trim().toUpperCase();
    if (!clean) return;
    if (!roomsMap.has(clean)) {
      setCustomRooms((prev) => [...prev, clean]);
    }
    setActiveTargetRoom(clean);
    setNewRoomInput('');
    showToast(`Room ${clean} selected for assignment`);
  };

  const handleAssignRoom = (pilgrim: PassengerRegistration, roomNo: string) => {
    const clean = roomNo.trim().toUpperCase();
    if (!clean) return;
    onUpdateRegistration({
      ...pilgrim,
      roomNumber: clean,
    });
    setActiveTargetRoom(clean);
    showToast(`Assigned ${pilgrim.fullName} to Room ${clean}`);
  };

  const handleRemoveFromRoom = (pilgrim: PassengerRegistration) => {
    onUpdateRegistration({
      ...pilgrim,
      roomNumber: undefined,
    });
    showToast(`Removed ${pilgrim.fullName} from Room ${pilgrim.roomNumber}`);
  };

  const handleExportCsv = () => {
    const headers = [
      'Room No',
      'Reg #',
      'Full Name',
      'Gender',
      'Age',
      'Phone',
      'Leader',
      'Tour',
    ];
    const rows: string[] = [];
    roomsMap.forEach((members, roomNo) => {
      members.forEach((m) => {
        const vals = [
          roomNo,
          m.registrationNumber,
          m.fullName,
          m.gender || '',
          m.age ?? '',
          m.phoneNumber,
          m.leaderName || '',
          m.tourName,
        ].map((v) => {
          const s = String(v ?? '');
          return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        });
        rows.push(vals.join(','));
      });
    });
    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const link = document.createElement('a');
    link.href = encodeURI(csv);
    link.download = `Room_Allocation_${selectedTour.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Print-only Header */}
      <div className="hidden print:block pb-3 mb-3 border-b-2 border-slate-800 text-slate-900">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-lg font-black uppercase">
              ISKCON Durgapur — Hotel & Room Allocation Chart
            </h1>
            <p className="text-xs text-slate-700 mt-0.5">
              Tour: <strong>{selectedTour === 'ALL' ? 'All Tours' : selectedTour}</strong> • Rooms:{' '}
              <strong>{roomsMap.size}</strong> • Assigned Pilgrims:{' '}
              <strong>{assignedPilgrims.length}</strong> / {tourRegistrations.length}
            </p>
          </div>
          <div className="text-right text-[11px] text-slate-700">
            Printed: {new Date().toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* Top Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg print:hidden">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/20 flex-shrink-0">
            <BedDouble className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Hotel & Room Allocation (রুম বণ্টন)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Assign rooms to pilgrims, view roommates, and print room charts — auto-syncs to Android App.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {notice && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 rounded-xl text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {notice}
            </span>
          )}

          <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200">
            <Compass className="w-3.5 h-3.5 text-orange-400" />
            <select
              value={selectedTour}
              onChange={(e) => setSelectedTour(e.target.value)}
              className="bg-transparent focus:outline-none cursor-pointer font-semibold"
            >
              <option value="ALL" className="bg-slate-900">All Tours</option>
              {tourOptions.map((t) => (
                <option key={t} value={t} className="bg-slate-900">
                  {t}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold shadow-md shadow-purple-500/20 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Room Chart</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 print:hidden">
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5">
          <div className="text-xs text-slate-400 font-medium">Total Pilgrims</div>
          <div className="text-2xl font-black font-mono text-white mt-1">
            {tourRegistrations.length}
          </div>
        </div>
        <div className="bg-slate-900/90 border border-emerald-500/30 rounded-xl p-3.5">
          <div className="text-xs text-emerald-400 font-medium">Room Assigned</div>
          <div className="text-2xl font-black font-mono text-emerald-400 mt-1">
            {assignedPilgrims.length}
          </div>
        </div>
        <div className="bg-slate-900/90 border border-amber-500/30 rounded-xl p-3.5">
          <div className="text-xs text-amber-400 font-medium">Pending Room</div>
          <div className="text-2xl font-black font-mono text-amber-400 mt-1">
            {tourRegistrations.length - assignedPilgrims.length}
          </div>
        </div>
        <div className="bg-slate-900/90 border border-purple-500/30 rounded-xl p-3.5">
          <div className="text-xs text-purple-400 font-medium">Total Rooms</div>
          <div className="text-2xl font-black font-mono text-purple-400 mt-1">
            {roomsMap.size}
          </div>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Unassigned Pilgrims (Hidden on Print) */}
        <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3 print:hidden">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-400" />
              <span>Unassigned Pilgrims ({unassignedPilgrims.length})</span>
            </h3>
            {effectiveTargetRoom && (
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                Target: Room {effectiveTargetRoom}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, reg#, phone, leader..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
              />
            </div>
            <select
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value as 'ALL' | 'Male' | 'Female')}
              className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none"
            >
              <option value="ALL">All</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>

          <div className="max-h-[540px] overflow-y-auto space-y-2 pr-1">
            {unassignedPilgrims.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-400">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                All matching pilgrims are assigned to rooms!
              </div>
            ) : (
              unassignedPilgrims.map((p) => (
                <div
                  key={p.id}
                  className="bg-slate-950/70 border border-slate-800 hover:border-purple-500/40 rounded-xl p-3 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {p.photoUrl ? (
                      <img
                        src={p.photoUrl}
                        alt={p.fullName}
                        className="w-9 h-9 rounded-full object-cover border border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 text-xs font-bold shrink-0">
                        {p.fullName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">
                        {p.fullName}{' '}
                        <span className="font-mono text-orange-400 text-[10px]">
                          #{p.registrationNumber}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {p.gender || '—'}
                        {p.age ? ` • ${p.age}y` : ''}
                        {p.phoneNumber ? ` • ${p.phoneNumber}` : ''}
                      </div>
                      {p.leaderName && (
                        <div className="text-[10px] text-amber-300 flex items-center gap-1 truncate">
                          <Crown className="w-2.5 h-2.5" />
                          <span>{p.leaderName}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {effectiveTargetRoom ? (
                    <button
                      type="button"
                      onClick={() => handleAssignRoom(p, effectiveTargetRoom)}
                      className="px-2.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <UserPlus className="w-3 h-3" />
                      <span>{effectiveTargetRoom}</span>
                    </button>
                  ) : (
                    <span className="text-[10px] text-slate-500 shrink-0">
                      Add a room →
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Rooms Grid (Full width on Print) */}
        <div className="lg:col-span-7 print:col-span-12 space-y-4">
          {/* Create / Select Room Bar */}
          <form
            onSubmit={handleAddRoom}
            className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 print:hidden"
          >
            <input
              type="text"
              value={newRoomInput}
              onChange={(e) => setNewRoomInput(e.target.value)}
              placeholder="Enter Room No (e.g. BH-102, 204)..."
              className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono uppercase focus:outline-none focus:border-purple-500"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add / Select Room</span>
            </button>
          </form>

          {roomsMap.size === 0 ? (
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-10 text-center text-slate-400 text-xs">
              <AlertCircle className="w-9 h-9 text-purple-400 mx-auto mb-2" />
              No rooms created yet. Type a Room No above (like <strong>BH-102</strong>) and click{' '}
              <strong>Add / Select Room</strong> to start assigning pilgrims.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print:grid-cols-2 print:gap-3">
              {Array.from(roomsMap.entries()).map(([roomNo, members]) => {
                const isTarget = effectiveTargetRoom === roomNo;
                const maleCount = members.filter((m) => m.gender === 'Male').length;
                const femaleCount = members.filter((m) => m.gender === 'Female').length;

                return (
                  <div
                    key={roomNo}
                    onClick={() => setActiveTargetRoom(roomNo)}
                    className={`rounded-2xl p-4 border transition-all cursor-pointer print:bg-white print:border-slate-300 print:rounded-lg print:p-3 print:break-inside-avoid ${
                      isTarget
                        ? 'bg-slate-900 border-purple-500 ring-2 ring-purple-500/25'
                        : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-800 print:border-slate-300">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-purple-500/20 text-purple-300 border border-purple-500/30 font-mono font-extrabold text-xs print:bg-slate-100 print:text-black print:border-slate-400">
                          Room {roomNo}
                        </span>
                        {isTarget && (
                          <span className="text-[10px] font-bold text-purple-400 print:hidden">
                            ● Active Target
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-bold text-slate-300 print:text-black">
                        {members.length} {members.length === 1 ? 'Pilgrim' : 'Pilgrims'}
                        {(maleCount > 0 || femaleCount > 0) && (
                          <span className="text-slate-400 print:text-slate-600 ml-1">
                            ({maleCount}M / {femaleCount}F)
                          </span>
                        )}
                      </div>
                    </div>

                    {members.length === 0 ? (
                      <p className="text-xs text-slate-500 italic py-2">
                        Empty room — click + {roomNo} on any pilgrim to assign.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {members.map((m) => (
                          <div
                            key={m.id}
                            className="flex items-center justify-between gap-2 bg-slate-950/60 print:bg-transparent border border-slate-800/70 print:border-slate-200 rounded-xl px-2.5 py-2"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white print:text-black truncate">
                                {m.fullName}{' '}
                                <span className="font-mono text-[10px] text-orange-400 print:text-slate-700">
                                  #{m.registrationNumber}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400 print:text-slate-700 flex items-center gap-2 flex-wrap">
                                <span>
                                  {m.gender || '—'}
                                  {m.age ? `, ${m.age}y` : ''}
                                </span>
                                {m.phoneNumber && (
                                  <span className="inline-flex items-center gap-0.5 font-mono">
                                    <Phone className="w-2.5 h-2.5" />
                                    {m.phoneNumber}
                                  </span>
                                )}
                                {m.leaderName && <span>• Leader: {m.leaderName}</span>}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveFromRoom(m);
                              }}
                              title="Remove from room"
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 border border-rose-500/25 cursor-pointer print:hidden"
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
