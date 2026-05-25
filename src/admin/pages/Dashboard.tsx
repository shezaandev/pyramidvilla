import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { 
  MessageSquare, 
  CalendarDays, 
  IndianRupee, 
  Images, 
  Send 
} from "lucide-react";
import { collection, onSnapshot, query, orderBy, limit, getDoc, doc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../../lib/firebase";

interface StatInfo {
  total: number;
  pending: number;
  confirmed: number;
  thisMonth: number;
}

interface Inquiry {
  id: string;
  name: string;
  phone: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  occasion: string;
  status: "new" | "confirmed" | "cancelled" | "completed";
  nights: number;
  createdAt?: any;
}

export function Dashboard() {
  const [stats, setStats] = useState<StatInfo>({ total: 0, pending: 0, confirmed: 0, thisMonth: 0 });
  const [recentInquiries, setRecentInquiries] = useState<Inquiry[]>([]);
  const [upcomingArrivals, setUpcomingArrivals] = useState<Inquiry[]>([]);
  const [contentUpdatedAt, setContentUpdatedAt] = useState<string>("Not updated yet");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Stat updates and real-time summaries
    const qInq = collection(db, "inquiries");
    const unsubscribe = onSnapshot(qInq, (snapshot) => {
      const allInquiries = (snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Inquiry[]).sort((a, b) => {
        const aTime = a.createdAt?.seconds || 0;
        const bTime = b.createdAt?.seconds || 0;
        return bTime - aTime; // descending
      });

      // Compute statistics
      const now = new Date();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();

      const calculatedStats = allInquiries.reduce((acc, current) => {
        acc.total++;
        if (current.status === "new") acc.pending++;
        if (current.status === "confirmed") acc.confirmed++;

        if (current.createdAt && typeof current.createdAt.toDate === "function") {
          const dateCreated = current.createdAt.toDate();
          if (dateCreated.getMonth() === currentMonth && dateCreated.getFullYear() === currentYear) {
            acc.thisMonth++;
          }
        }
        return acc;
      }, { total: 0, pending: 0, confirmed: 0, thisMonth: 0 });

      setStats(calculatedStats);
      setRecentInquiries(allInquiries.slice(0, 5));

      // Calculate upcoming check-ins (within next 7 days from today)
      const todayStr = now.toISOString().split("T")[0];
      const maxDate = new Date();
      maxDate.setDate(maxDate.getDate() + 7);
      const maxDateStr = maxDate.toISOString().split("T")[0];

      const checkins = allInquiries.filter(i => {
        return i.status === "confirmed" && i.checkIn >= todayStr && i.checkIn <= maxDateStr;
      }).sort((a, b) => a.checkIn.localeCompare(b.checkIn));

      setUpcomingArrivals(checkins);
      setLoading(false);
    }, (error) => {
      console.error("Dashboard inquiries load error:", error);
      setLoading(false);
    });

    // Fetch site content last updated time
    getDoc(doc(db, "siteContent", "main")).then((snapshot) => {
      if (snapshot.exists()) {
        const d = snapshot.data();
        if (d.updatedAt && typeof d.updatedAt.toDate === "function") {
          setContentUpdatedAt(d.updatedAt.toDate().toLocaleString("en-IN"));
        } else if (d.updatedAt) {
          setContentUpdatedAt(new Date(d.updatedAt).toLocaleString("en-IN"));
        }
      }
    }).catch(err => {
      console.warn("Could not load site content update time:", err);
    });

    return unsubscribe;
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "new":
        return <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-[#C8860A]/20 text-[#E8A832] border border-[#C8860A]/30">New</span>;
      case "confirmed":
        return <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-emerald-950/40 text-emerald-400 border border-emerald-500/30">Confirmed</span>;
      case "cancelled":
        return <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-red-950/40 text-red-400 border border-red-500/30">Cancelled</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-zinc-800 text-zinc-400 border border-zinc-700">Completed</span>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#C8860A]"></div>
      </div>
    );
  }

  return (
    <div id="admin-dashboard-root" className="space-y-8 animate-fade-in">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-cinzel text-2xl font-semibold tracking-wider text-[#F0E8D8] uppercase">
            Overview
          </h2>
          <p className="font-cormorant italic text-base text-[#A89880]">
            Performance indicators & quick management panel
          </p>
        </div>
        <div className="text-right text-xs text-[#A89880] font-sans">
          Site Content synced: <strong className="text-[#C8860A]">{contentUpdatedAt}</strong>
        </div>
      </div>

      {/* STATISTICS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <MessageSquare className="w-16 h-16 text-[#C8860A]" />
          </div>
          <span className="text-[10px] uppercase tracking-widest text-[#A89880] font-semibold font-sans">
            Total Inquiries
          </span>
          <p className="text-3xl font-cinzel text-[#F0E8D8] mt-2 font-bold">{stats.total}</p>
          <div className="h-[2px] w-12 bg-[#7A1C1C] mt-4" />
        </div>

        <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <MessageSquare className="w-16 h-16 text-[#C8860A]" />
          </div>
          <span className="text-[10px] uppercase tracking-widest text-[#A89880] font-semibold font-sans">
            New Pending
          </span>
          <p className="text-3xl font-cinzel text-[#E8A832] mt-2 font-bold">{stats.pending}</p>
          <div className="h-[2px] w-12 bg-[#C8860A] mt-4" />
        </div>

        <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <CalendarDays className="w-16 h-16 text-emerald-400" />
          </div>
          <span className="text-[10px] uppercase tracking-widest text-[#A89880] font-semibold font-sans">
            Confirmed Bookings
          </span>
          <p className="text-3xl font-cinzel text-emerald-400 mt-2 font-bold">{stats.confirmed}</p>
          <div className="h-[2px] w-12 bg-emerald-500 mt-4" />
        </div>

        <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <CalendarDays className="w-16 h-16 text-[#C8860A]" />
          </div>
          <span className="text-[10px] uppercase tracking-widest text-[#A89880] font-semibold font-sans">
            This Month's Inquiries
          </span>
          <p className="text-3xl font-cinzel text-[#F0E8D8] mt-2 font-bold">{stats.thisMonth}</p>
          <div className="h-[2px] w-12 bg-neutral-600 mt-4" />
        </div>
      </div>

      {/* QUICK QUICK ACTIONS */}
      <section className="bg-[#221409] border border-[#C8860A]/20 rounded-xl p-6">
        <h3 className="font-sans text-xs uppercase tracking-widest text-[#E8A832] font-semibold mb-4">
          Quick Management Shortcuts
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Link
            to="/admin/inquiries"
            className="flex items-center gap-3 bg-[#160E08] border border-[#5A4A3A]/40 p-4 rounded-lg hover:border-[#C8860A] transition-all group hover:-translate-y-[2px]"
          >
            <MessageSquare className="w-4 h-4 text-[#C8860A] group-hover:scale-110 transition-all" />
            <span className="text-xs uppercase tracking-wider font-semibold font-sans">Manage Inquiries</span>
          </Link>
          <Link
            to="/admin/availability"
            className="flex items-center gap-3 bg-[#160E08] border border-[#5A4A3A]/40 p-4 rounded-lg hover:border-[#C8860A] transition-all group hover:-translate-y-[2px]"
          >
            <CalendarDays className="w-4 h-4 text-[#C8860A] group-hover:scale-110 transition-all" />
            <span className="text-xs uppercase tracking-wider font-semibold font-sans">Block Dates</span>
          </Link>
          <Link
            to="/admin/pricing"
            className="flex items-center gap-3 bg-[#160E08] border border-[#5A4A3A]/40 p-4 rounded-lg hover:border-[#C8860A] transition-all group hover:-translate-y-[2px]"
          >
            <IndianRupee className="w-4 h-4 text-[#C8860A] group-hover:scale-110 transition-all" />
            <span className="text-xs uppercase tracking-wider font-semibold font-sans">Edit Seasonal Rates</span>
          </Link>
          <Link
            to="/admin/gallery"
            className="flex items-center gap-3 bg-[#160E08] border border-[#5A4A3A]/40 p-4 rounded-lg hover:border-[#C8860A] transition-all group hover:-translate-y-[2px]"
          >
            <Images className="w-4 h-4 text-[#C8860A] group-hover:scale-110 transition-all" />
            <span className="text-xs uppercase tracking-wider font-semibold font-sans">Gallery Photos</span>
          </Link>
        </div>
      </section>

      {/* DUAL COLUMN ACTION AND RECENT STAY DETAILS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* RECENT INQUIRIES LIST (2 columns wide on desktops) */}
        <div className="lg:col-span-2 bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#5A4A3A]/35 pb-4">
            <h3 className="font-cinzel text-sm uppercase tracking-widest text-[#F0E8D8] font-bold">
              Recent Activity
            </h3>
            <Link to="/admin/inquiries" className="text-xs uppercase tracking-widest font-semibold text-[#C8860A] hover:text-[#E8A832]">
              View All →
            </Link>
          </div>

          {recentInquiries.length === 0 ? (
            <p className="text-xs text-[#A89880] py-4 text-center">No inquiries yet. They will appear here once guests submit the form.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#5A4A3A]/20">
                    <th className="py-3 text-[10px] uppercase text-[#A89880] font-semibold">Guest</th>
                    <th className="py-3 text-[10px] uppercase text-[#A89880] font-semibold">Dates</th>
                    <th className="py-3 text-[10px] uppercase text-[#A89880] font-semibold">Guests</th>
                    <th className="py-3 text-[10px] uppercase text-[#A89880] font-semibold text-center">Status</th>
                    <th className="py-3 text-[10px] uppercase text-[#A89880] font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#5A4A3A]/10 text-xs">
                  {recentInquiries.map((i) => (
                    <tr key={i.id} className="hover:bg-[#090705]/20 group">
                      <td className="py-4">
                        <div className="font-semibold text-[#F0E8D8]">{i.name}</div>
                        <div className="text-[10px] text-[#A89880] font-mono">{i.phone}</div>
                      </td>
                      <td className="py-4">
                        <div className="text-[#F0E8D8] font-semibold">{i.checkIn}</div>
                        <div className="text-[10px] text-[#A89880]">{i.nights} nights</div>
                      </td>
                      <td className="py-4 text-[#A89880]">{i.guests} pax</td>
                      <td className="py-4 text-center">{getStatusBadge(i.status)}</td>
                      <td className="py-4 text-right">
                        <a
                          href={`https://wa.me/91${i.phone.replace(/\D/g, "")}?text=Hi%2520${encodeURIComponent(i.name)},%2520this%2520is%2520Pyramid%2520Villa.%2520`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 bg-emerald-950/40 text-emerald-400 border border-emerald-500/30 text-[10px] uppercase tracking-wider font-semibold px-2 py-1 rounded hover:bg-emerald-900/40 transition-colors"
                        >
                          <Send className="w-3 h-3" />
                          <span>WhatsApp</span>
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* UPCOMING STAY DETAILS (1 column wide on desktops) */}
        <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="border-b border-[#5A4A3A]/35 pb-4 mb-4">
              <h3 className="font-cinzel text-sm uppercase tracking-widest text-[#E8A832] font-semibold">
                Arrivals (Next 7 Days)
              </h3>
            </div>

            {upcomingArrivals.length === 0 ? (
              <div className="text-center py-8 text-[#A89880] space-y-2">
                <CalendarDays className="w-8 h-8 text-[#5A4A3A] mx-auto opacity-40" />
                <p className="text-xs">No guest arrivals confirmed for the next 7 days</p>
              </div>
            ) : (
              <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                {upcomingArrivals.map((i) => (
                  <div 
                    key={i.id} 
                    className="p-4 rounded-lg bg-[#221409]/40 border border-[#C8860A]/20 flex items-center justify-between"
                  >
                    <div>
                      <h4 className="text-xs uppercase tracking-wider font-bold text-[#F0E8D8]">
                        {i.name}
                      </h4>
                      <p className="text-[11px] text-[#A89880] mt-1 font-sans">
                        Check-in: <strong className="text-[#E8A832]">{i.checkIn}</strong>
                      </p>
                      <p className="text-[10px] text-[#5A4A3A] uppercase tracking-wide">
                        {i.occasion || "Regular stay"} ({i.guests} Guests)
                      </p>
                    </div>
                    
                    <a
                      href={`https://wa.me/91${i.phone.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 bg-emerald-950/40 border border-emerald-500/20 text-emerald-400 rounded hover:scale-105 transition-transform"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-[#5A4A3A]/20 bg-[#090705]/20 p-4 rounded-lg">
            <span className="text-[9px] uppercase tracking-wider text-[#A89880] font-serif font-semibold">
              Host Tip:
            </span>
            <p className="text-[11px] text-[#A89880] mt-1 italic">
              Make sure to coordinate check-in timings with caretakers at least 24 hours prior to guests' arrival.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
export default Dashboard;
