import React, { useState, useEffect } from "react";
import { collection, onSnapshot, doc, setDoc, deleteDoc, writeBatch, serverTimestamp } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../../lib/firebase";
import { showToast } from "../../components/Toast";
import { Calendar, ChevronLeft, ChevronRight, Lock, Unlock, HelpCircle } from "lucide-react";

interface BlockedDate {
  date: string; // YYYY-MM-DD
  reason: "booked" | "maintenance" | "owner_use";
  label?: string;
}

export function AvailabilityCalendar() {
  const [blockedDates, setBlockedDates] = useState<Record<string, { id: string; reason: string; label?: string }>>({});
  const [currentDate, setCurrentDate] = useState(new Date());
  const [loading, setLoading] = useState(true);

  // Range and selector states (Airbnb style)
  const [rangeStart, setRangeStart] = useState<string | null>(null);
  const [rangeEnd, setRangeEnd] = useState<string | null>(null);
  const [hoverDate, setHoverDate] = useState<string | null>(null);
  const [rangeReason, setRangeReason] = useState<"booked" | "maintenance" | "owner_use">("booked");
  const [rangeLabel, setRangeLabel] = useState("");

  // Bulk parameters (secondary)
  const [bulkStart, setBulkStart] = useState("");
  const [bulkEnd, setBulkEnd] = useState("");
  const [bulkReason, setBulkReason] = useState<"booked" | "maintenance" | "owner_use">("booked");
  const [bulkLabel, setBulkLabel] = useState("");
  const [bulkLoading, setBulkLoading] = useState(false);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "blockedDates"), (snapshot) => {
      const datesObj: Record<string, { id: string; reason: string; label?: string }> = {};
      snapshot.docs.forEach((doc) => {
        const data = doc.data();
        if (data.date) {
          datesObj[data.date] = {
            id: doc.id,
            reason: data.reason,
            label: data.label
          };
        }
      });
      setBlockedDates(datesObj);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "blockedDates");
    });

    return unsubscribe;
  }, []);

  // Helper to get dates between two date strings (inclusive)
  function getDatesBetween(start: string, end: string): string[] {
    const dates: string[] = [];
    const cur = new Date(start);
    const last = new Date(end);
    while (cur <= last) {
      dates.push(cur.toISOString().split("T")[0]);
      cur.setDate(cur.getDate() + 1);
    }
    return dates;
  }

  // Airbnb range day click handler
  const handleDayClick = (dateStr: string, isPast: boolean) => {
    if (isPast) return;

    if (!rangeStart || (rangeStart && rangeEnd)) {
      setRangeStart(dateStr);
      setRangeEnd(null);
    } else {
      if (dateStr < rangeStart) {
        setRangeStart(dateStr);
        setRangeEnd(null);
      } else {
        setRangeEnd(dateStr);
      }
    }
  };

  const isDateSelectedOrHovered = (dateStr: string) => {
    if (!rangeStart) return false;
    if (rangeStart && rangeEnd) {
      return dateStr >= rangeStart && dateStr <= rangeEnd;
    }
    if (rangeStart && !rangeEnd && hoverDate) {
      return dateStr >= rangeStart && dateStr <= hoverDate;
    }
    return dateStr === rangeStart;
  };

  // Block selected dates via writeBatch
  const handleBlockSelected = async () => {
    if (!rangeStart) return;
    const end = rangeEnd || rangeStart;
    const dates = getDatesBetween(rangeStart, end);

    try {
      const batch = writeBatch(db);
      dates.forEach((d) => {
        const docRef = doc(db, "blockedDates", d);
        batch.set(docRef, {
          date: d,
          reason: rangeReason,
          label: rangeLabel,
          updatedAt: serverTimestamp()
        });
      });
      await batch.commit();
      showToast(`Successfully blocked ${dates.length} date(s).`);
      setRangeStart(null);
      setRangeEnd(null);
      setRangeLabel("");
    } catch (err: any) {
      this.handleFirestoreError(err, OperationType.WRITE, `blockedDates RANGE ${rangeStart} to ${end}`);
    }
  };

  // Unblock selected dates via writeBatch
  const handleUnblockSelected = async () => {
    if (!rangeStart) return;
    const end = rangeEnd || rangeStart;
    const dates = getDatesBetween(rangeStart, end);

    try {
      const batch = writeBatch(db);
      dates.forEach((d) => {
        const docRef = doc(db, "blockedDates", d);
        batch.delete(docRef);
      });
      await batch.commit();
      showToast(`Successfully made ${dates.length} date(s) available.`);
      setRangeStart(null);
      setRangeEnd(null);
      setRangeLabel("");
    } catch (err: any) {
      showToast(`Error unblocking dates: ${err.message}`, "error");
    }
  };

  const handleClearSelection = () => {
    setRangeStart(null);
    setRangeEnd(null);
    setRangeLabel("");
  };

  // Calendar calculations
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const getFirstDayOfMonth = () => {
    const firstDay = new Date(year, month, 1).getDay(); // Sunday=0, Monday=1...
    return firstDay === 0 ? 6 : firstDay - 1;
  };

  const getDaysInMonth = () => {
    return new Date(year, month + 1, 0).getDate();
  };

  const daysInMonth = getDaysInMonth();
  const firstDayIndex = getFirstDayOfMonth();

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Bulk block handler (fallback secondary system)
  const handleBulkBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkStart || !bulkEnd) {
      showToast("Please choose both search dates.", "error");
      return;
    }

    const start = new Date(bulkStart);
    const end = new Date(bulkEnd);

    if (start > end) {
      showToast("Start date cannot be after end date.", "error");
      return;
    }

    setBulkLoading(true);
    try {
      const batch = writeBatch(db);
      const currentDateLoop = new Date(start);

      while (currentDateLoop <= end) {
        const dateStr = currentDateLoop.toISOString().split("T")[0];
        const docRef = doc(db, "blockedDates", dateStr);
        batch.set(docRef, {
          date: dateStr,
          reason: bulkReason,
          label: bulkLabel,
          updatedAt: serverTimestamp()
        });
        currentDateLoop.setDate(currentDateLoop.getDate() + 1);
      }

      await batch.commit();
      showToast(`Bulk dates from ${bulkStart} to ${bulkEnd} blocked!`);
      setBulkStart("");
      setBulkEnd("");
      setBulkLabel("");
    } catch (err: any) {
      showToast(`Error blocking range: ${err.message}`, "error");
    } finally {
      setBulkLoading(false);
    }
  };

  const todayStr = new Date().toISOString().split("T")[0];
  const daysArray = [];

  for (let i = 0; i < firstDayIndex; i++) {
    daysArray.push(null);
  }

  for (let i = 1; i <= daysInMonth; i++) {
    const dateObj = new Date(year, month, i);
    const yyyy = dateObj.getFullYear();
    const mm = String(dateObj.getMonth() + 1).padStart(2, "0");
    const dd = String(dateObj.getDate()).padStart(2, "0");
    const dateStr = `${yyyy}-${mm}-${dd}`;
    daysArray.push({
      day: i,
      dateStr,
      isToday: dateStr === todayStr,
      isPast: dateStr < todayStr
    });
  }

  const getDayBlockStyles = (reason: string) => {
    switch (reason) {
      case "booked":
        return "bg-[#7A1C1C] text-[#F0E8D8] border border-[#A82828] hover:bg-[#A82828]";
      case "maintenance":
        return "bg-neutral-800 text-[#A89880] border border-neutral-700 hover:bg-neutral-700";
      case "owner_use":
        return "bg-[#2E1C0C] text-[#E8A832] border border-[#C8860A]/50 hover:bg-[#2E1C0C]/80";
      default:
        return "bg-[#221409] text-[#F0E8D8] border border-[#5A4A3A]/30 hover:bg-[#2E1C0C]";
    }
  };

  // Compute blocked dates summary for the currently viewed month
  const currentMonthKey = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}`;

  const blockedThisMonth = Object.keys(blockedDates).filter(dateStr =>
    dateStr.startsWith(currentMonthKey)
  ).length;

  const blockedByReason = {
    booked: Object.values(blockedDates).filter((d: any) => d.reason === "booked").length,
    maintenance: Object.values(blockedDates).filter((d: any) => d.reason === "maintenance").length,
    owner_use: Object.values(blockedDates).filter((d: any) => d.reason === "owner_use").length,
  };

  const totalBlockedAllTime = Object.keys(blockedDates).length;

  // Days in current month
  const daysInCurrentMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();

  const occupancyPercent = Math.round((blockedThisMonth / daysInCurrentMonth) * 100);

  // Get the displayed month name
  const displayedMonthName = currentDate.toLocaleString("en-IN", { month: "long", year: "numeric" });

  return (
    <div id="availability-calendar-root" className="space-y-8 animate-fade-in pb-12">
      {/* HEADER */}
      <div>
        <h2 className="font-cinzel text-2xl font-semibold tracking-wider text-[#F0E8D8] uppercase font-bold">
          Availability Calendar
        </h2>
        <p className="font-cormorant italic text-base text-[#A89880]">
          Click and drag or select check-in and check-out dates directly on the calendar to configure blockouts.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* CALENDAR COLUMN */}
        <div className="lg:col-span-2 bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 shadow-2xl relative">
          
          {/* Blocked Dates Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            <div className="bg-[#160E08] border border-[#7A1C1C]/40 rounded-xl p-4 text-center">
              <p className="text-[9px] uppercase tracking-widest text-[#A89880] font-semibold mb-1 col-span-2 leading-none whitespace-nowrap">
                Blocked in {displayedMonthName}
              </p>
              <p className="text-2xl font-cinzel font-bold text-red-400">{blockedThisMonth}</p>
              <p className="text-[9px] text-[#A89880] mt-0.5">{occupancyPercent}% of {daysInCurrentMonth} days</p>
            </div>

            <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-4 text-center">
              <p className="text-[9px] uppercase tracking-widest text-[#A89880] font-semibold mb-1 leading-none whitespace-nowrap">Confirmed Bookings</p>
              <p className="text-2xl font-cinzel font-bold text-[#C8860A]">{blockedByReason.booked}</p>
              <p className="text-[9px] text-[#A89880] mt-0.5">dates blocked</p>
            </div>

            <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-4 text-center">
              <p className="text-[9px] uppercase tracking-widest text-[#A89880] font-semibold mb-1 leading-none whitespace-nowrap">Maintenance</p>
              <p className="text-2xl font-cinzel font-bold text-blue-400">{blockedByReason.maintenance}</p>
              <p className="text-[9px] text-[#A89880] mt-0.5">dates blocked</p>
            </div>

            <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-4 text-center">
              <p className="text-[9px] uppercase tracking-widest text-[#A89880] font-semibold mb-1 leading-none whitespace-nowrap">Owner Use</p>
              <p className="text-2xl font-cinzel font-bold text-purple-400">{blockedByReason.owner_use}</p>
              <p className="text-[9px] text-[#A89880] mt-0.5">dates blocked</p>
            </div>
          </div>

          <div className="flex items-center justify-between mb-6">
            <h3 className="font-cinzel text-base font-bold text-[#C8860A] uppercase tracking-wider">
              {monthNames[month]} {year}
            </h3>
            <div className="flex gap-2">
              <button
                onClick={handlePrevMonth}
                className="p-2 bg-[#221409] border border-[#5A4A3A]/40 rounded hover:border-[#C8860A] text-[#A89880] hover:text-[#F0E8D8] transition-colors"
                title="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={handleNextMonth}
                className="p-2 bg-[#221409] border border-[#5A4A3A]/40 rounded hover:border-[#C8860A] text-[#A89880] hover:text-[#F0E8D8] transition-colors"
                title="Next Month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center p-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#C8860A]"></div>
            </div>
          ) : (
            <div>
              {/* MON - SUN HEADERS */}
              <div className="grid grid-cols-7 text-center mb-2">
                {["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((d) => (
                  <span key={d} className="text-[10px] uppercase font-bold text-[#A89880] tracking-widest font-sans py-2">
                    {d}
                  </span>
                ))}
              </div>

              {/* CALENDAR GRID */}
              <div className="grid grid-cols-7 gap-1">
                {daysArray.map((dayItem, idx) => {
                  if (dayItem === null) {
                    return <div key={`empty-${idx}`} className="bg-transparent aspect-square" />;
                  }

                  const isSelectedRange = isDateSelectedOrHovered(dayItem.dateStr);
                  const blockState = blockedDates[dayItem.dateStr];
                  
                  let tileBgStyle = "";
                  if (isSelectedRange) {
                    // Airbnb style highlighted state
                    tileBgStyle = "bg-[#1E3A8A] text-[#BFDBFE] border-2 border-[#3B82F6] hover:bg-[#2563EB] cursor-pointer";
                  } else if (blockState) {
                    tileBgStyle = getDayBlockStyles(blockState.reason);
                  } else if (dayItem.isPast) {
                    tileBgStyle = "bg-[#090705]/10 text-[#5A4A3A] cursor-not-allowed border border-transparent";
                  } else {
                    tileBgStyle = "bg-[#221409] text-[#F0E8D8] border border-[#5A4A3A]/30 hover:border-[#C8860A]/60 cursor-pointer";
                  }

                  const cellBorder = dayItem.isToday 
                    ? "outline outline-1 outline-[#C8860A]" 
                    : "";

                  return (
                    <button
                      key={dayItem.dateStr}
                      disabled={dayItem.isPast}
                      onClick={() => handleDayClick(dayItem.dateStr, dayItem.isPast)}
                      onMouseEnter={() => !dayItem.isPast && setHoverDate(dayItem.dateStr)}
                      onMouseLeave={() => setHoverDate(null)}
                      title={blockState ? `${blockState.reason.toUpperCase()}${blockState.label ? ': ' + blockState.label : ''}` : dayItem.dateStr}
                      className={`aspect-square rounded-lg flex flex-col justify-between p-1.5 md:p-2 sm:text-xs transition-colors cursor-pointer text-left ${tileBgStyle} ${cellBorder}`}
                    >
                      <span className="font-semibold text-[11px] font-mono">{dayItem.day}</span>
                      {blockState && !isSelectedRange && (
                        <span className="text-[8px] uppercase tracking-wide truncate max-w-full font-sans leading-none opacity-90 hidden sm:block">
                          {blockState.reason === 'booked' ? 'Booked' : blockState.reason === 'maintenance' ? 'Service' : 'Owner'}
                        </span>
                      )}
                      {isSelectedRange && (
                        <span className="text-[8px] uppercase font-bold tracking-wide truncate max-w-full font-sans leading-none text-[#93C5FD] hidden sm:block">
                          Selected
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* LEGENDS */}
              <div className="flex flex-wrap gap-4 mt-8 pt-6 border-t border-[#5A4A3A]/20 text-[10px] uppercase tracking-widest font-semibold text-[#A89880] font-sans">
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded bg-[#7A1C1C] border border-[#A82828]" />
                  <span>Confirmed Bookings</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded bg-neutral-800 border border-neutral-700" />
                  <span>Villa Maintenance</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded bg-[#2E1C0C] border border-[#C8860A]/50" />
                  <span>Owner Stay-Over</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded bg-[#1E3A8A] border border-[#3B82F6]" />
                  <span>Selected Range</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-sm outline outline-1 outline-[#C8860A]" />
                  <span>Today</span>
                </div>
              </div>
            </div>
          )}

          {/* AIRBNB STYLE ACTION PANEL */}
          {rangeStart && (
            <div className="mt-8 p-5 bg-[#221409]/60 border border-[#5A4A3A]/50 rounded-lg space-y-4 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#5A4A3A]/20 pb-3 gap-2">
                <div>
                  <h4 className="font-cinzel text-xs uppercase tracking-widest text-[#E8A832] font-semibold">
                    Configure Selected Dates
                  </h4>
                  <p className="text-[11px] text-[#A89880] font-sans">
                    {rangeStart} {rangeEnd && `to ${rangeEnd}`}
                  </p>
                </div>
                <button
                  onClick={handleClearSelection}
                  className="text-xs text-red-400 hover:text-red-300 transition-colors uppercase tracking-wider font-semibold font-sans border border-red-500/20 hover:border-red-500/40 px-3 py-1 rounded"
                >
                  Clear Selection
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-sans">
                <div>
                  <label className="block text-[#A89880] mb-1.5 uppercase font-bold tracking-wider text-[10px]">
                    Block Reason
                  </label>
                  <select
                    value={rangeReason}
                    onChange={(e) => setRangeReason(e.target.value as any)}
                    className="w-full bg-[#090705] text-[#F0E8D8] rounded-md border border-[#5A4A3A] px-3 py-2 text-xs focus:border-[#C8860A] focus:outline-none"
                  >
                    <option value="booked">Booked (Reservation)</option>
                    <option value="maintenance">Maintenance & Repair</option>
                    <option value="owner_use">Owner stay-over</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[#A89880] mb-1.5 uppercase font-bold tracking-wider text-[10px]">
                    Label / Description (Optional)
                  </label>
                  <input
                    type="text"
                    value={rangeLabel}
                    onChange={(e) => setRangeLabel(e.target.value)}
                    placeholder="e.g. Guest Name, Maintenance topic"
                    className="w-full bg-[#090705] text-[#F0E8D8] rounded-md border border-[#5A4A3A] px-3 py-2 text-xs placeholder-[#5A4A3A]/50 focus:border-[#C8860A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 justify-end">
                <button
                  onClick={handleUnblockSelected}
                  className="px-4 py-2.5 bg-emerald-950/50 hover:bg-emerald-900/40 text-emerald-400 border border-emerald-500/30 rounded font-sans font-bold text-xs uppercase tracking-wider transition-all"
                >
                  Unblock Selected Dates
                </button>
                <button
                  onClick={handleBlockSelected}
                  className="px-5 py-2.5 bg-[#7A1C1C] hover:bg-[#A82828] text-white rounded font-sans font-bold text-xs uppercase tracking-wider transition-all shadow-md"
                >
                  Block Selected Dates
                </button>
              </div>
            </div>
          )}
        </div>

        {/* BULK BLOCKING PANEL (SECONDARY FALLBACK) */}
        <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 shadow-2xl flex flex-col justify-between">
          <div>
            <div className="border-b border-[#5A4A3A]/30 pb-4 mb-6">
              <h3 className="font-cinzel text-sm uppercase tracking-widest text-[#E8A832] font-semibold flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#C8860A]" />
                Bulk Range Blocker (Fallback)
              </h3>
            </div>

            <form onSubmit={handleBulkBlock} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block text-[#A89880] uppercase tracking-wider mb-2 font-semibold">
                  From Date
                </label>
                <input
                  type="date"
                  value={bulkStart}
                  onChange={(e) => setBulkStart(e.target.value)}
                  min={todayStr}
                  required
                  className="w-full bg-[#090705] text-[#F0E8D8] text-xs rounded-lg border border-[#5A4A3A] px-4 py-2.5 focus:border-[#C8860A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[#A89880] uppercase tracking-wider mb-2 font-semibold">
                  To Date
                </label>
                <input
                  type="date"
                  value={bulkEnd}
                  onChange={(e) => setBulkEnd(e.target.value)}
                  min={bulkStart || todayStr}
                  required
                  className="w-full bg-[#090705] text-[#F0E8D8] text-xs rounded-lg border border-[#5A4A3A] px-4 py-2.5 focus:border-[#C8860A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[#A89880] uppercase tracking-wider mb-2 font-semibold">
                  Reason for blockout
                </label>
                <select
                  value={bulkReason}
                  onChange={(e) => setBulkReason(e.target.value as any)}
                  className="w-full bg-[#090705] text-[#F0E8D8] text-xs rounded-lg border border-[#5A4A3A] px-4 py-2.5 focus:border-[#C8860A] focus:outline-none"
                >
                  <option value="booked" className="bg-[#160E08]">Confirmed Reservation (Booked)</option>
                  <option value="maintenance" className="bg-[#160E08]">Maintenance / Renovation</option>
                  <option value="owner_use" className="bg-[#160E08]">Owner stays</option>
                </select>
              </div>

              <div>
                <label className="block text-[#A89880] uppercase tracking-wider mb-2 font-semibold">
                  Note / Label (optional)
                </label>
                <input
                  type="text"
                  value={bulkLabel}
                  onChange={(e) => setBulkLabel(e.target.value)}
                  placeholder="e.g. Diwali Peak Booking / Pool pump repair"
                  className="w-full bg-[#090705] text-[#F0E8D8] text-xs rounded-lg border border-[#5A4A3A] px-4 py-2.5 placeholder-[#5A4A3A]/60 focus:border-[#C8860A] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={bulkLoading}
                className="w-full bg-[#7A1C1C] hover:bg-[#A82828] text-[#F0E8D8] py-3 rounded-lg text-xs uppercase tracking-widest font-semibold transition-all disabled:opacity-50"
              >
                {bulkLoading ? "Writing Batch Dates..." : "Block Date Range"}
              </button>
            </form>
          </div>

          <div className="mt-8 pt-4 border-t border-[#5A4A3A]/20 text-[11px] text-[#A89880] font-sans">
            <h4 className="font-semibold text-[#C8860A] mb-1">Calendar Tips:</h4>
            <p>We highly recommend clicking check-in and check-out dates on the left-side calendar directly for a fast and beautiful interactive range workflow!</p>
          </div>
        </div>

      </div>

    </div>
  );
}
export default AvailabilityCalendar;
