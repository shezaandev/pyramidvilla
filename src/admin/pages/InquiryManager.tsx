import { useState, useEffect } from "react";
import { 
  Search, 
  Trash2, 
  Send, 
  Download, 
  MessageSquare, 
  Clock, 
  CheckCircle, 
  XCircle 
} from "lucide-react";
import { collection, onSnapshot, query, orderBy, doc, updateDoc, deleteDoc, writeBatch, serverTimestamp } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../../lib/firebase";
import { showToast } from "../../components/Toast";

interface Inquiry {
  id: string;
  name: string;
  phone: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  occasion: string;
  specialRequests?: string;
  status: "new" | "confirmed" | "cancelled" | "completed";
  nights: number;
  createdAt?: any;
}

export function InquiryManager() {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  // Load inquiries list in real-time
  useEffect(() => {
    const q = query(collection(db, "inquiries"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => {
        const data = doc.data();
        // Fallback calculations for nights if they are not stored
        let computedNights = data.nights;
        if (!computedNights && data.checkIn && data.checkOut) {
          computedNights = Math.ceil(
            (new Date(data.checkOut).getTime() - new Date(data.checkIn).getTime()) / 86450000
          );
        }
        return {
          id: doc.id,
          ...data,
          nights: computedNights || 1
        };
      }) as Inquiry[];
      setInquiries(list);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "inquiries");
    });

    return unsubscribe;
  }, []);

  // Filter & Search
  const filteredInquiries = inquiries.filter(i => {
    const matchesSearch = 
      i.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      i.phone.includes(searchQuery);

    const matchesStatus = statusFilter === "all" || i.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Calculate high-level status sums
  const stats = inquiries.reduce((acc, i) => {
    acc.all++;
    if (i.status === "new") acc.newCounter++;
    if (i.status === "confirmed") acc.confirmedCounter++;
    if (i.status === "cancelled") acc.cancelledCounter++;
    if (i.status === "completed") acc.completedCounter++;
    return acc;
  }, { all: 0, newCounter: 0, confirmedCounter: 0, cancelledCounter: 0, completedCounter: 0 });

  // Update Status
  const handleStatusChange = async (id: string, newStatus: "new" | "confirmed" | "cancelled" | "completed") => {
    try {
      await updateDoc(doc(db, "inquiries", id), {
        status: newStatus,
        updatedAt: serverTimestamp()
      });
      showToast(`Booking marked as ${newStatus} successfully!`);
    } catch (err: any) {
      handleFirestoreError(err, OperationType.UPDATE, `inquiries/${id}`);
    }
  };

  // Delete Inquiry
  const handleDelete = async (id: string, guestName: string) => {
    if (!window.confirm(`Are you absolutely sure you want to delete the booking inquiry from "${guestName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      await deleteDoc(doc(db, "inquiries", id));
      showToast("Inquiry deleted successfully.");
    } catch (err: any) {
      handleFirestoreError(err, OperationType.DELETE, `inquiries/${id}`);
    }
  };

  // Export CSV Action
  const exportCSV = () => {
    if (filteredInquiries.length === 0) {
      showToast("No records available to export.", "error");
      return;
    }

    const headers = ["Name", "Phone", "Check-in", "Check-out", "Nights", "Guests", "Occasion", "Special Requests", "Status", "Created At"];
    const rows = filteredInquiries.map(i => [
      i.name,
      i.phone,
      i.checkIn,
      i.checkOut,
      String(i.nights),
      String(i.guests),
      i.occasion || "Regular stay",
      i.specialRequests || "",
      i.status,
      i.createdAt && typeof i.createdAt.toDate === "function" 
        ? i.createdAt.toDate().toLocaleDateString("en-IN")
        : ""
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${(cell || "").replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `pyramid-villa-inquiries-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("CSV exported successfully!");
  };

  return (
    <div id="inquiry-manager-root" className="space-y-8 animate-fade-in">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-cinzel text-2xl font-semibold tracking-wider text-[#F0E8D8] uppercase">
            Reservations & Inquiries
          </h2>
          <p className="font-cormorant italic text-base text-[#A89880]">
            Review bookings, update statuses, and coordinate with clients on WhatsApp
          </p>
        </div>

        <button
          onClick={exportCSV}
          className="inline-flex items-center gap-2 bg-[#7A1C1C] hover:bg-[#A82828] text-[#F0E8D8] border border-[#5A4A3A] px-5 py-3 rounded-lg text-xs uppercase tracking-widest font-semibold transition-all shadow-md"
        >
          <Download className="w-4 h-4" />
          <span>Export filtered CSV</span>
        </button>
      </div>

      {/* QUICK STATUS METRICS */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <button
          onClick={() => setStatusFilter("all")}
          className={`p-4 rounded-xl text-left border transition-all ${
            statusFilter === "all" 
              ? "bg-[#221409] border-[#C8860A]/85 shadow-lg" 
              : "bg-[#160E08] border-[#5A4A3A]/45 hover:border-[#5A4A3A]"
          }`}
        >
          <span className="text-[9px] uppercase tracking-wider text-[#A89880] font-sans font-medium">All Inquiries</span>
          <p className="text-2xl font-cinzel text-[#F0E8D8] mt-1 font-bold">{stats.all}</p>
        </button>

        <button
          onClick={() => setStatusFilter("new")}
          className={`p-4 rounded-xl text-left border transition-all ${
            statusFilter === "new" 
              ? "bg-[#221409] border-[#C8860A]/85 shadow-lg" 
              : "bg-[#160E08] border-[#5A4A3A]/45 hover:border-[#5A4A3A]"
          }`}
        >
          <span className="text-[9px] uppercase tracking-wider text-[#E8A832] font-sans font-medium flex items-center gap-1">
            <Clock className="w-3 h-3 text-[#E8A832]" />
            New / Pending
          </span>
          <p className="text-2xl font-cinzel text-[#E8A832] mt-1 font-bold">{stats.newCounter}</p>
        </button>

        <button
          onClick={() => setStatusFilter("confirmed")}
          className={`p-4 rounded-xl text-left border transition-all ${
            statusFilter === "confirmed" 
              ? "bg-[#221409] border-[#C8860A]/85 shadow-lg" 
              : "bg-[#160E08] border-[#5A4A3A]/45 hover:border-[#5A4A3A]"
          }`}
        >
          <span className="text-[9px] uppercase tracking-wider text-emerald-400 font-sans font-medium flex items-center gap-1">
            <CheckCircle className="w-3 h-3 text-emerald-400" />
            Confirmed
          </span>
          <p className="text-2xl font-cinzel text-emerald-400 mt-1 font-bold">{stats.confirmedCounter}</p>
        </button>

        <button
          onClick={() => setStatusFilter("cancelled")}
          className={`p-4 rounded-xl text-left border transition-all ${
            statusFilter === "cancelled" 
              ? "bg-[#221409] border-[#C8860A]/85 shadow-lg" 
              : "bg-[#160E08] border-[#5A4A3A]/45 hover:border-[#5A4A3A]"
          }`}
        >
          <span className="text-[9px] uppercase tracking-wider text-red-400 font-sans font-medium flex items-center gap-1">
            <XCircle className="w-3 h-3 text-red-500" />
            Cancelled
          </span>
          <p className="text-2xl font-cinzel text-red-400 mt-1 font-bold">{stats.cancelledCounter}</p>
        </button>

        <button
          onClick={() => setStatusFilter("completed")}
          className={`p-4 rounded-xl text-left border transition-all ${
            statusFilter === "completed" 
              ? "bg-[#221409] border-[#C8860A]/85 shadow-lg" 
              : "bg-[#160E08] border-[#5A4A3A]/45 hover:border-[#5A4A3A]"
          }`}
        >
          <span className="text-[9px] uppercase tracking-wider text-neutral-400 font-sans font-medium">Completed</span>
          <p className="text-2xl font-cinzel text-neutral-400 mt-1 font-bold">{stats.completedCounter}</p>
        </button>
      </div>

      {/* FILTER PANEL */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-[#160E08] border border-[#5A4A3A]/40 p-4 rounded-xl">
        <div className="relative w-full md:max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5A4A3A] w-4 h-4" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name or contact phone..."
            className="w-full bg-[#090705] text-[#F0E8D8] text-xs rounded-lg border border-[#5A4A3A] pl-10 pr-4 py-2.5 placeholder-[#5A4A3A] focus:border-[#C8860A] focus:outline-none"
          />
        </div>

        <div className="text-xs text-[#A89880] uppercase tracking-wide">
          Showing <strong className="text-[#C8860A]">{filteredInquiries.length}</strong> of {inquiries.length} inquiries
        </div>
      </div>

      {/* MAIN DATA TABLE */}
      <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl overflow-hidden shadow-2xl">
        {loading ? (
          <div className="flex justify-center p-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#C8860A]"></div>
          </div>
        ) : filteredInquiries.length === 0 ? (
          <p className="text-center text-sm py-16 text-[#A89880]">No inquiries match your current filters or query.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#090705]/40 border-b border-[#5A4A3A]/40">
                  <th className="p-4 uppercase text-[#A89880] tracking-wider font-semibold">Guest & Date Submitted</th>
                  <th className="p-4 uppercase text-[#A89880] tracking-wider font-semibold">Contact Info</th>
                  <th className="p-4 uppercase text-[#A89880] tracking-wider font-semibold">Stay Period</th>
                  <th className="p-4 text-center uppercase text-[#A89880] tracking-wider font-semibold">Guests & Occasion</th>
                  <th className="p-4 text-center uppercase text-[#A89880] tracking-wider font-semibold">Status Action</th>
                  <th className="p-4 text-right uppercase text-[#A89880] tracking-wider font-semibold">Operations</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#5A4A3A]/15">
                {filteredInquiries.map((i) => (
                  <tr key={i.id} className="hover:bg-[#090705]/20 font-sans group">
                    <td className="p-4">
                      <div className="font-bold text-[#F0E8D8] text-sm">{i.name}</div>
                      <div className="text-[10px] text-[#A89880] mt-1">
                        Applied: {i.createdAt && typeof i.createdAt.toDate === "function" 
                          ? i.createdAt.toDate().toLocaleString("en-IN")
                          : "Unknown"}
                      </div>
                    </td>
                    <td className="p-4 font-mono text-[#F0E8D8]">{i.phone}</td>
                    <td className="p-4">
                      <div className="font-semibold text-emerald-400 flex items-center gap-1">
                        <span>{i.checkIn}</span>
                        <span className="text-[#A89880] text-[10px]">to</span>
                        <span>{i.checkOut}</span>
                      </div>
                      <div className="text-[10px] text-[#A89880] mt-0.5 uppercase tracking-wider font-medium">
                        {i.nights} Night{i.nights > 1 ? "s" : ""}
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <div className="font-semibold text-[#F0E8D8]">{i.guests} pax</div>
                      <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-[#221409] text-[#A89880] border border-[#5A4A3A]/30 mt-1 inline-block">
                        {i.occasion || "Regular Trip"}
                      </span>
                      {i.specialRequests && (
                        <div className="text-[10px] text-amber-500/80 max-w-[200px] mx-auto mt-1 line-clamp-1 italic" title={i.specialRequests}>
                          "{i.specialRequests}"
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      <select
                        value={i.status}
                        onChange={(e) => handleStatusChange(i.id, e.target.value as any)}
                        className={`text-[10px] tracking-wider font-bold uppercase py-1.5 px-3 rounded-lg border focus:outline-none transition-colors ${
                          i.status === "new" 
                            ? "bg-[#C8860A]/20 text-[#E8A832] border-[#C8860A]/40" 
                            : i.status === "confirmed" 
                            ? "bg-emerald-950/40 text-emerald-400 border-emerald-500/30" 
                            : i.status === "cancelled" 
                            ? "bg-red-950/40 text-red-400 border-red-500/30" 
                            : "bg-zinc-800 text-zinc-400 border-zinc-700"
                        }`}
                      >
                        <option value="new" className="bg-[#160E08] text-[#E8A832]">New</option>
                        <option value="confirmed" className="bg-[#160E08] text-emerald-400">Confirmed</option>
                        <option value="cancelled" className="bg-[#160E08] text-red-400">Cancelled</option>
                        <option value="completed" className="bg-[#160E08] text-zinc-400">Completed</option>
                      </select>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Whatsapp connect */}
                        <a
                          href={`https://wa.me/91${i.phone.replace(/\D/g, "")}?text=Hi%20${encodeURIComponent(i.name)},%20this%20is%20Pyramid%20Villa%20by%20AuraStays.%20Regarding%20your%20inquiry%20for%20${i.checkIn}%20-%20${i.checkOut},%20we'd%20love%20to%20confirm%20your%20stay.%20`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open WhatsApp chat with guest"
                          className="p-2 rounded bg-emerald-950/40 hover:bg-emerald-900/40 text-emerald-400 border border-emerald-500/30 transition-colors"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </a>

                        {/* Delete row */}
                        <button
                          onClick={() => handleDelete(i.id, i.name)}
                          title="Delete inquiry"
                          className="p-2 rounded bg-red-950/40 hover:bg-red-900/40 text-red-400 border border-red-500/30 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
export default InquiryManager;
