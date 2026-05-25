import { useState, useEffect } from "react";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../../lib/firebase";
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";
import { BarChart3, TrendingUp, Compass, CalendarDays, Percent, IndianRupee } from "lucide-react";

interface Inquiry {
  id: string;
  status: "new" | "confirmed" | "cancelled" | "completed";
  nights: number;
  guests: number;
  occasion: string;
  checkIn: string;
  createdAt?: any;
}

export function AnalyticsDashboard() {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(true);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [invoicesLoading, setInvoicesLoading] = useState(true);

  useEffect(() => {
    const q = collection(db, "inquiries");
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = (snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Inquiry[]).sort((a, b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0));

      setInquiries(list);
      setInquiriesLoading(false);
    }, (error) => {
      console.error("Analytics load error:", error);
      setInquiriesLoading(false);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "invoices"), (snap) => {
      setInvoices(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setInvoicesLoading(false);
    }, (err) => {
      console.error("Analytics invoices load error:", err);
      setInvoicesLoading(false);
    });
    return unsub;
  }, []);

  const loading = inquiriesLoading || invoicesLoading;

  // === INQUIRY METRICS (from inquiries collection) ===
  const totalInquiries = inquiries.length;
  const confirmedInquiries = inquiries.filter(i => i.status === "confirmed" || i.status === "completed");
  const cancelledInquiries = inquiries.filter(i => i.status === "cancelled");
  const conversionRate = totalInquiries > 0
    ? Math.round((confirmedInquiries.length / totalInquiries) * 100)
    : 0;

  // === REVENUE METRICS (from invoices collection) ===
  // Total revenue = sum of grandTotal across all invoices
  const totalRevenue = invoices.reduce((sum, inv) => sum + (inv.grandTotal || 0), 0);

  // Revenue actually collected = sum of advancePaid
  const totalCollected = invoices.reduce((sum, inv) => sum + (inv.advancePaid || 0), 0);

  // Outstanding balance = sum of balanceDue > 0
  const totalOutstanding = invoices.reduce((sum, inv) => sum + Math.max(0, inv.balanceDue || 0), 0);

  // Average booking value
  const avgBookingValue = invoices.length > 0
    ? Math.round(totalRevenue / invoices.length)
    : 0;

  // Total nights booked (from invoices, since billing manager stores totalNights)
  const totalNightsBooked = invoices.reduce((sum, inv) => sum + (inv.totalNights || 0), 0);

  // Fully paid invoices
  const fullyPaidInvoices = invoices.filter(inv => (inv.balanceDue || 0) === 0 && (inv.grandTotal || 0) > 0);

  // Average guests per booking (from invoices which store adults + children)
  const avgGuests = invoices.length > 0
    ? (invoices.reduce((sum, inv) => sum + (inv.adults || 0) + (inv.children || 0), 0) / invoices.length).toFixed(1)
    : "0";

  // Current month revenue
  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const thisMonthRevenue = invoices
    .filter(inv => {
      if (!inv.createdAt || typeof inv.createdAt.toDate !== "function") return false;
      const d = inv.createdAt.toDate();
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      return key === currentMonthKey;
    })
    .reduce((sum, inv) => sum + (inv.grandTotal || 0), 0);

  // Monthly breakdown for Linechart
  const getMonthlyBreakdownData = () => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const currentYear = new Date().getFullYear();
    const dataObj: Record<string, { month: string; inquiries: number; bookings: number }> = {};
    
    // Initialize current year months
    months.forEach((m, idx) => {
      const key = `${currentYear}-${String(idx + 1).padStart(2, "0")}`;
      dataObj[key] = { month: `${m} ${currentYear}`, inquiries: 0, bookings: 0 };
    });

    inquiries.forEach(i => {
      if (i.createdAt && typeof i.createdAt.toDate === "function") {
        const date = i.createdAt.toDate();
        const year = date.getFullYear();
        const monthIdx = date.getMonth();
        const key = `${year}-${String(monthIdx + 1).padStart(2, "0")}`;
        
        if (dataObj[key]) {
          dataObj[key].inquiries++;
          if (i.status === "confirmed" || i.status === "completed") {
            dataObj[key].bookings++;
          }
        } else {
          // outside current year range
          const mLabel = `${months[monthIdx]} ${year}`;
          dataObj[key] = { month: mLabel, inquiries: 1, bookings: (i.status === "confirmed" || i.status === "completed") ? 1 : 0 };
        }
      }
    });

    return Object.values(dataObj);
  };

  // Pie chart statuses
  const getStatusChartData = () => {
    const statusCounts = inquiries.reduce((acc, current) => {
      acc[current.status] = (acc[current.status] || 0) + 1;
      return acc;
    }, { new: 0, confirmed: 0, cancelled: 0, completed: 0 } as Record<string, number>);

    return [
      { name: "New Application", value: statusCounts.new, color: "#E8A832" },
      { name: "Confirmed stays", value: statusCounts.confirmed, color: "#10B981" },
      { name: "Villa Completed", value: statusCounts.completed, color: "#9CA3AF" },
      { name: "Cancelled requests", value: statusCounts.cancelled, color: "#EF4444" }
    ].filter(item => item.value > 0);
  };

  // Occasions bar chart data
  const getOccasionsData = () => {
    const counts: Record<string, number> = {};
    inquiries.forEach(i => {
      const occ = i.occasion
        ? i.occasion.charAt(0).toUpperCase() + i.occasion.slice(1).toLowerCase()
        : "Regular Trip";
      counts[occ] = (counts[occ] || 0) + 1;
    });

    return Object.entries(counts).map(([name, count]) => ({
      name,
      Inquiries: count
    })).sort((a, b) => b.Inquiries - a.Inquiries).slice(0, 5);
  };

  const getMonthlyRevenueData = () => {
    const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const currentYear = new Date().getFullYear();
    const dataObj: Record<string, { month: string; revenue: number; collected: number }> = {};

    months.forEach((m, idx) => {
      const key = `${currentYear}-${String(idx + 1).padStart(2, "0")}`;
      dataObj[key] = { month: m, revenue: 0, collected: 0 };
    });

    invoices.forEach(inv => {
      if (!inv.createdAt || typeof inv.createdAt.toDate !== "function") return;
      const d = inv.createdAt.toDate();
      if (d.getFullYear() !== currentYear) return;
      const key = `${currentYear}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (dataObj[key]) {
        dataObj[key].revenue += inv.grandTotal || 0;
        dataObj[key].collected += inv.advancePaid || 0;
      }
    });

    return Object.values(dataObj);
  };

  const lineChartData = getMonthlyBreakdownData();
  const statusPieData = getStatusChartData();
  const occasionsBarData = getOccasionsData();
  const revenueBarData = getMonthlyRevenueData();

  // Temporary alias for backward compatibility or view references
  const totalStays = inquiries.length;

  if (loading) {
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#C8860A]"></div>
      </div>
    );
  }

  if (!loading && inquiries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-[#A89880]">
        <BarChart3 className="w-12 h-12 mb-4 opacity-30" />
        <p className="text-sm uppercase tracking-widest text-[#F0E8D8]">No inquiry data yet</p>
        <p className="text-xs mt-2 opacity-60">Analytics will appear once guests submit the booking form</p>
      </div>
    );
  }

  return (
    <div id="analytics-dashboard-root" className="space-y-8 animate-fade-in pb-12">
      {/* HEADER */}
      <div>
        <h2 className="font-cinzel text-xl md:text-2xl font-semibold tracking-wider text-[#F0E8D8] uppercase">
          Marketing & Booking Analytics
        </h2>
        <p className="font-cormorant italic text-base text-[#A89880]">
          Review performance trends, inquiry conversion rates, and stays segmentation charts
        </p>
      </div>

      {/* KPI METRICS ROW - 6 Accurate Core Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* Card 1: Total Inquiries */}
        <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-4 flex items-center gap-3">
          <div className="p-2.5 bg-[#221409] rounded-lg border border-[#C8860A]/20 text-[#C8860A] shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[9px] uppercase tracking-widest text-[#A89880] font-sans block font-semibold leading-tight">Total Inquiries</span>
            <p className="text-xl font-cinzel text-[#F0E8D8] mt-0.5 font-bold leading-none">{totalInquiries}</p>
          </div>
        </div>

        {/* Card 2: Conversion % */}
        <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-4 flex items-center gap-3">
          <div className="p-2.5 bg-emerald-950/40 rounded-lg border border-emerald-555/20 text-emerald-400 shrink-0">
            <Percent className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[9px] uppercase tracking-widest text-[#A89880] font-sans block font-semibold leading-tight">Conversion Rate</span>
            <p className="text-xl font-cinzel text-emerald-400 mt-0.5 font-bold leading-none">{conversionRate}%</p>
          </div>
        </div>

        {/* Card 3: Total Nights Booked */}
        <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-4 flex items-center gap-3">
          <div className="p-2.5 bg-[#221409] rounded-lg border border-[#C8860A]/20 text-blue-400 shrink-0">
            <CalendarDays className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[9px] uppercase tracking-widest text-[#A89880] font-sans block font-semibold leading-tight">Nights Booked</span>
            <p className="text-xl font-cinzel text-[#E8A832] mt-0.5 font-bold leading-none">{totalNightsBooked}</p>
          </div>
        </div>

        {/* Card 4: Gross Revenue */}
        <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-4 flex items-center gap-3">
          <div className="p-2.5 bg-red-950/40 rounded-lg border border-red-500/20 text-red-400 shrink-0">
            <IndianRupee className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[9px] uppercase tracking-widest text-[#A89880] font-sans block font-semibold leading-tight">Gross Booked</span>
            <p className="text-xl font-cinzel text-red-400 mt-0.5 font-bold leading-none">₹{totalRevenue.toLocaleString("en-IN")}</p>
          </div>
        </div>

        {/* Card 5: Collected Revenue */}
        <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-4 flex items-center gap-3">
          <div className="p-2.5 bg-emerald-950/40 rounded-lg border border-emerald-500/20 text-emerald-400 shrink-0">
            <IndianRupee className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[9px] uppercase tracking-widest text-[#A89880] font-sans block font-semibold leading-tight">Collected Amt</span>
            <p className="text-xl font-cinzel text-emerald-400 mt-0.5 font-bold leading-none">₹{totalCollected.toLocaleString("en-IN")}</p>
          </div>
        </div>

        {/* Card 6: Outstanding Balances */}
        <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-4 flex items-center gap-3">
          <div className="p-2.5 bg-amber-950/40 rounded-lg border border-amber-500/20 text-amber-500 shrink-0">
            <IndianRupee className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[9px] uppercase tracking-widest text-[#A89880] font-sans block font-semibold leading-tight">Balance Due</span>
            <p className="text-xl font-cinzel text-amber-400 mt-0.5 font-bold leading-none">₹{totalOutstanding.toLocaleString("en-IN")}</p>
          </div>
        </div>
      </div>

      {/* GRAPH BENTO GRID - Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LINECHART ROW: Booking volume trends */}
        <div className="lg:col-span-2 bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 shadow-2xl flex flex-col justify-between">
          <div className="mb-4">
            <h3 className="font-cinzel text-xs uppercase tracking-widest text-[#F0E8D8] font-bold flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#C8860A]" />
              Inquiries and Bookings Timeline Volume
            </h3>
          </div>

          <div className="h-[280px] w-full text-[10px] uppercase font-sans">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineChartData} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2c241c" />
                <XAxis dataKey="month" stroke="#A89880" />
                <YAxis stroke="#A89880" />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#160E08", border: "1px solid #5A4A3A", color: "#F0E8D8" }}
                />
                <Legend iconType="circle" />
                <Line type="monotone" dataKey="inquiries" stroke="#E8A832" name="Inquiries (All)" strokeWidth={2} dot={{ fill: "#E8A832" }} />
                <Line type="monotone" dataKey="bookings" stroke="#10B981" name="Bookings (Confirmed)" strokeWidth={2} dot={{ fill: "#10B981" }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* PIE CHART STATUS SEGMENTS */}
        <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 shadow-2xl flex flex-col justify-between">
          <div className="mb-4">
            <h3 className="font-cinzel text-xs uppercase tracking-widest text-[#F0E8D8] font-bold">
              Applications Status Allocation
            </h3>
          </div>

          {statusPieData.length === 0 ? (
            <p className="text-center text-xs py-12 text-[#A89880]">Insufficient dataset to generate Allocation Pi charts.</p>
          ) : (
            <div className="h-[240px] w-full relative flex items-center justify-center font-sans">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {statusPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: "#160E08", border: "1px solid #5A4A3A", color: "#F0E8D8" }}
                  />
                </PieChart>
              </ResponsiveContainer>

              {/* Central text overlay */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mb-1 text-center">
                <span className="text-xs text-[#A89880] uppercase tracking-wider font-semibold">Total</span>
                <span className="text-xl font-bold text-[#F0E8D8] font-cinzel">{totalStays}</span>
              </div>
            </div>
          )}

          {/* Color legends below pie */}
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 justify-center text-[9px] uppercase font-bold tracking-widest text-[#A89880]">
            {statusPieData.map((d, index) => (
              <div key={index} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                <span>{d.name} ({d.value})</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* GRAPH BENTO GRID - Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Monthly Revenue vs Collected Bar Chart (2 columns) */}
        <div className="lg:col-span-2 bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 shadow-2xl flex flex-col justify-between animate-fade-in">
          <div className="mb-4">
            <h3 className="font-cinzel text-xs uppercase tracking-widest text-[#F0E8D8] font-bold flex items-center gap-2">
              <IndianRupee className="w-3.5 h-3.5 text-[#C8860A]" />
              Monthly Revenue vs Collected Status ({now.getFullYear()})
            </h3>
          </div>

          <div className="h-[240px] w-full text-[10px] uppercase font-sans">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueBarData} margin={{ top: 10, right: 10, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2c241c" />
                <XAxis dataKey="month" stroke="#A89880" />
                <YAxis stroke="#A89880" />
                <Tooltip 
                  formatter={(value: any) => [`₹${(value || 0).toLocaleString("en-IN")}`]}
                  contentStyle={{ backgroundColor: "#160E08", border: "1px solid #5A4A3A", color: "#F0E8D8" }}
                />
                <Legend iconType="rect" />
                <Bar dataKey="revenue" fill="#C8860A" name="Revenue Booked" radius={[4, 4, 0, 0]} />
                <Bar dataKey="collected" fill="#10B981" name="Revenue Collected" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* OCCASIONS TREND REPORT (1 column) */}
        <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 shadow-2xl flex flex-col justify-between">
          <div className="mb-4">
            <h3 className="font-cinzel text-xs uppercase tracking-widest text-[#F0E8D8] font-bold">
              Stay Occasions Segmentation
            </h3>
          </div>

          {occasionsBarData.length === 0 ? (
            <p className="text-center text-xs py-12 text-[#A89880]">No occasion datasets logged.</p>
          ) : (
            <div className="h-[240px] w-full text-[10px] uppercase font-sans">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={occasionsBarData} layout="vertical" margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2c241c" />
                  <XAxis type="number" stroke="#A89880" />
                  <YAxis dataKey="name" type="category" stroke="#A89880" width={90} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: "#160E08", border: "1px solid #5A4A3A", color: "#F0E8D8" }}
                  />
                  <Bar dataKey="Inquiries" fill="#7A1C1C" radius={[0, 4, 4, 0]}>
                    {occasionsBarData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === 0 ? "#7A1C1C" : index % 2 === 0 ? "#C8860A" : "#5A4A3A"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

      </div>

      {/* FOOTER METRICS AND RECOMMENDATIONS ROW */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Dynamic occupancy context */}
        <div className="bg-[#160E08]/60 border border-[#5A4A3A]/30 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-[#A89880] block font-semibold">Fully Cleared Invoices</span>
            <p className="text-2xl font-cinzel font-bold text-[#E8A832] mt-1">{fullyPaidInvoices.length}</p>
          </div>
          <p className="text-[11px] text-[#A89880] mt-3">Bookings completely paid off with no liability remaining.</p>
        </div>

        {/* Current Month Revenue performance marker */}
        <div className="bg-[#160E08]/60 border border-[#5A4A3A]/30 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-[#A89880] block font-semibold">Revenue Added This Month</span>
            <p className="text-2xl font-cinzel font-bold text-emerald-400 mt-1">₹{thisMonthRevenue.toLocaleString("en-IN")}</p>
          </div>
          <p className="text-[11px] text-[#A89880] mt-3">Grand total calculated from bills created in {now.toLocaleString("en-IN", { month: "long" })}.</p>
        </div>

        {/* ANALYTICS CONCLUSION BOX */}
        <div className="bg-[#221409]/40 border border-[#C8860A]/20 rounded-xl p-5 shadow-inner flex flex-col justify-between">
          <div>
            <h3 className="font-cinzel text-[10px] uppercase tracking-widest text-[#E8A832] font-semibold border-b border-[#C8860A]/15 pb-2 mb-3">
              Revenue Optimization Tip
            </h3>
            <p className="text-[11px] text-[#A89880] leading-relaxed">
              If your conversion KPI rate falls below <strong>20%</strong>, consider review of your Weekend or Peak pricing rules. 
            </p>
          </div>

          <div className="pt-3 border-t border-[#5A4A3A]/20 flex justify-between items-center text-[9px]">
            <span className="text-[#C8860A] font-bold uppercase tracking-wider">AuraStays Systems</span>
            <span className="text-[#A89880]">Local State Sync</span>
          </div>
        </div>
      </div>

    </div>
  );
}
export default AnalyticsDashboard;
