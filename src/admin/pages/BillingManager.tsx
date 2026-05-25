import React, { useState, useEffect } from "react";
import { collection, doc, setDoc, getDocs, getDoc, serverTimestamp, updateDoc, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { showToast } from "../../components/Toast";
import { InvoiceTemplate, InvoiceData, Charge } from "./InvoiceTemplate";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { 
  Plus, 
  Trash2, 
  Download, 
  Save, 
  Send, 
  Percent, 
  DollarSign, 
  QrCode, 
  CheckCircle, 
  RefreshCw,
  Clock,
  Briefcase,
  BookOpen,
  Star,
  History,
  FileText,
  Phone,
  Users,
  CalendarDays,
  IndianRupee,
  Instagram,
  MapPin,
  ChevronDown,
  Eye
} from "lucide-react";

const GOOGLE_REVIEW_URL = "https://maps.app.goo.gl/4ddBWCa7WRpFp2ui7";
const INSTAGRAM_URL = "https://www.instagram.com/aurastays_";

const getTodayPlusDaysWithTime = (days: number, hourStr: string) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hourStr}`;
};

function generateWelcomeToken(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 10; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function BillingManager() {
  const [invoice, setInvoice] = useState<InvoiceData>({
    invoiceNumber: "",
    guestName: "",
    whatsappNumber: "",
    adults: 2,
    children: 0,
    checkIn: getTodayPlusDaysWithTime(1, "14:00"),
    checkOut: getTodayPlusDaysWithTime(2, "11:00"),
    charges: [
      { description: "Villa Rent", qty: 1, rate: 12000 },
      { description: "Security Deposit (Refundable)", qty: 1, rate: 2000 }
    ],
    discountType: "FLAT",
    discountValue: 0,
    advancePaid: 0,
    paymentMethod: "UPI",
    upiId: "",
    balanceDueDate: getTodayPlusDaysWithTime(1, "11:00").split("T")[0],
    notes: "",
    terms: "Security deposit refundable upon checkout after property inspection.\nNo outside guests allowed.\nBooking is non-refundable — no refunds for cancellation or early checkout."
  });

  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [welcomeBookSending, setWelcomeBookSending] = useState(false);
  const [welcomeBookSent, setWelcomeBookSent] = useState(false);
  const [lastWelcomeToken, setLastWelcomeToken] = useState<string | null>(null);

  // Tab control
  const [activeTab, setActiveTab] = useState<"builder" | "history">("builder");

  // Billing history
  const [invoiceHistory, setInvoiceHistory] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [sendingReviewFor, setSendingReviewFor] = useState<string | null>(null); // invoice ID currently being actioned
  const [reviewModalInvoice, setReviewModalInvoice] = useState<any | null>(null); // invoice selected for review modal
  const [collectModalInvoice, setCollectModalInvoice] = useState<any | null>(null);
  const [collectingPayment, setCollectingPayment] = useState(false);

  useEffect(() => {
    if (activeTab !== "history") return;
    setHistoryLoading(true);
    const q = query(collection(db, "invoices"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setInvoiceHistory(list);
      setHistoryLoading(false);
    }, (err) => {
      console.error("Error loaded invoices history:", err);
      setHistoryLoading(false);
    });
    return () => unsub();
  }, [activeTab]);

  // 1. Fetch current Invoice Count for ID auto-generation and UPI Defaults on Mount
  useEffect(() => {
    let active = true;
    getDocs(collection(db, "invoices"))
      .then((snap) => {
        if (!active) return;
        const count = snap.size;
        setInvoice((prev) => ({ 
          ...prev, 
          invoiceNumber: `PYV-${2078 + count + 1}` 
        }));
      })
      .catch((err) => {
        console.error("Error reading invoices count:", err);
      });

    getDoc(doc(db, "invoiceSettings", "upi"))
      .then((snap) => {
        if (!active) return;
        if (snap.exists() && snap.data().upiId) {
          setInvoice((prev) => ({
            ...prev,
            upiId: snap.data().upiId
          }));
        }
      })
      .catch((err) => {
        console.error("Error reading UPI settings:", err);
      });

    return () => {
      active = false;
    };
  }, []);

  const [pricingRules, setPricingRules] = useState<any[]>([]);

  useEffect(() => {
    getDocs(collection(db, "pricing")).then(snap => {
      setPricingRules(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
  }, []);

  useEffect(() => {
    if (!invoice.checkIn || pricingRules.length === 0) return;

    const date = new Date(invoice.checkIn);
    const day = date.getDay(); // 0=Sun, 1=Mon...5=Fri, 6=Sat
    const totalGuests = (invoice.adults || 0) + (invoice.children || 0);

    const activeRules = pricingRules.filter((r: any) => r.isActive !== false);

    // Determine day type
    const isWeekend = day === 0 || day === 6;
    const isFriday = day === 5;

    // Find matching rule: check peak_season date ranges first, then weekend, then friday, then base
    let matchedRule = null;
    const todayStr = invoice.checkIn.split("T")[0];

    const peakRule = activeRules.find((r: any) =>
      r.type === "peak_season" && r.startDate <= todayStr && r.endDate >= todayStr
    );

    if (peakRule) {
      matchedRule = peakRule;
    } else if (isWeekend) {
      matchedRule = activeRules.find((r: any) => r.type === "weekend");
    } else if (isFriday) {
      matchedRule = activeRules.find((r: any) => r.type === "friday") 
        || activeRules.find((r: any) => r.type === "weekend"); // fallback to weekend if no friday rule
    }

    if (!matchedRule) {
      matchedRule = activeRules.find((r: any) => r.type === "base");
    }

    if (!matchedRule) return;

    // Calculate price with extra guest logic
    let price = matchedRule.pricePerNight || 0;
    const baseGuests = matchedRule.baseGuestCount || 10;
    const extraGuestRate = matchedRule.extraGuestPrice || 0;

    if (totalGuests > baseGuests && extraGuestRate > 0) {
      price += (totalGuests - baseGuests) * extraGuestRate;
    }

    // Auto-update the "Villa Rent" row (first row, index 0)
    setInvoice(prev => ({
      ...prev,
      charges: prev.charges.map((row, i) =>
        i === 0 ? { ...row, rate: price } : row
      )
    }));
  }, [invoice.checkIn, invoice.adults, invoice.children, pricingRules]);

  // Calculated variables
  const totalNights = Math.max(0, Math.round(
    (new Date(invoice.checkOut).getTime() - new Date(invoice.checkIn).getTime()) / (1000 * 60 * 60 * 24)
  ));
  const subtotal = invoice.charges.reduce((sum, r) => sum + r.qty * r.rate, 0);
  const discountAmount = invoice.discountType === "FLAT"
    ? invoice.discountValue
    : Math.round(subtotal * invoice.discountValue / 100);
  const grandTotal = Math.max(0, subtotal - discountAmount);
  const balanceDue = Math.max(0, grandTotal - invoice.advancePaid);
  const isFullyPaid = balanceDue === 0 && grandTotal > 0;
  
  const stayType = (() => {
    if (!invoice.checkIn) return "Villa Stay";
    const day = new Date(invoice.checkIn).getDay();
    if (day === 5) return "Friday Stay";
    if (day === 6 || day === 0) return "Weekend Stay";
    return "Weekday Stay";
  })();

  const upiAmount = isFullyPaid ? 200 : balanceDue;
  const upiNote = isFullyPaid
    ? "Thank you! A small tip would mean the world to us"
    : `Balance due for Pyramid Villa - ${invoice.guestName}`;
  const upiDeepLink = invoice.upiId
    ? `upi://pay?pa=${encodeURIComponent(invoice.upiId)}&pn=Pyramid%20Villa&am=${upiAmount}&cu=INR&tn=${encodeURIComponent(upiNote)}`
    : "";
  const qrUrl = upiDeepLink
    ? `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(upiDeepLink)}`
    : "";

  // Set default UPI handler
  const saveDefaultUpi = async () => {
    if (!invoice.upiId) {
      showToast("Please enter a UPI ID to save as default", "error");
      return;
    }
    try {
      await setDoc(doc(db, "invoiceSettings", "upi"), { upiId: invoice.upiId }, { merge: true });
      showToast("Default UPI ID successfully saved to settings Database", "success");
    } catch (err: any) {
      console.error("Failed to save default UPI:", err);
      showToast("Failed to write to settings document: " + err.message, "error");
    }
  };

  // Charge modification helpers
  const handleUpdateCharge = (index: number, field: keyof Charge, value: any) => {
    const list = [...invoice.charges];
    list[index] = {
      ...list[index],
      [field]: field === "description" ? value : Math.max(0, Number(value))
    };
    setInvoice((prev) => ({ ...prev, charges: list }));
  };

  const handleAddCharge = () => {
    setInvoice((prev) => ({
      ...prev,
      charges: [...prev.charges, { description: "Villa Amenity / Service", qty: 1, rate: 0 }]
    }));
  };

  const handleDeleteCharge = (index: number) => {
    const list = [...invoice.charges];
    list.splice(index, 1);
    setInvoice((prev) => ({ ...prev, charges: list }));
  };

  // PDF Download Trigger
  const generatePDF = async () => {
    setGenerating(true);
    showToast("Preparing layout and compiling invoice PDF...", "info");
    try {
      const element = document.getElementById("invoice-print-template");
      if (!element) {
        throw new Error("Target template element was not mounted in DOM.");
      }
      
      // Delay to ensure the QR code loaded
      await new Promise((res) => setTimeout(res, 600));

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: false,
        backgroundColor: "#d7d2c9",
        width: 1120,
        windowWidth: 1120,
      });

      const imgData = canvas.toDataURL("image/jpeg", 0.92);
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, "JPEG", 0, 0, pdfWidth, pdfHeight);
      const pdfName = `Invoice-${invoice.invoiceNumber}-${(invoice.guestName || "Guest").replace(/\s+/g, "_")}.pdf`;
      pdf.save(pdfName);
      
      showToast("Invoice PDF compiled and downloaded successfully!", "success");
    } catch (err: any) {
      console.error("PDF compiling error:", err);
      showToast("Compiling failed: " + err.message, "error");
    } finally {
      setGenerating(false);
    }
  };

  // Save to Firebase
  const saveInvoiceToDb = async () => {
    if (totalNights <= 0) {
      showToast("Cannot save: check-out must be after check-in. Please fix the dates.", "error");
      return;
    }
    if (!invoice.guestName) {
      showToast("Please enter a guest name before saving", "error");
      return;
    }
    setSaving(true);
    showToast("Writing invoice record to Firestore...", "info");
    try {
      const invoiceId = `inv_${invoice.invoiceNumber}`;
      await setDoc(doc(db, "invoices", invoiceId), {
        ...invoice,
        grandTotal,
        balanceDue,
        totalNights,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(`Invoice metadata #${invoice.invoiceNumber} recorded!`, "success");
    } catch (err: any) {
      console.error("Failed storing invoice record:", err);
      showToast("Storage failed: " + err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  // Share via WhatsApp
  const sendViaWhatsApp = () => {
    if (totalNights <= 0) {
      showToast("Fix the dates before sending the invoice", "error");
      return;
    }
    if (!invoice.whatsappNumber || invoice.whatsappNumber.length < 10) {
      showToast("Please provide a valid 10-digit WhatsApp number", "error");
      return;
    }
    const cleanNum = `91${invoice.whatsappNumber.replace(/\D/g, "").slice(-10)}`;
    const msg = `🏨 *Pyramid Villa Invoice ${invoice.invoiceNumber}*\n\n👤 Guest: ${invoice.guestName}\n📅 Check-in: ${invoice.checkIn || ""}\n📅 Check-out: ${invoice.checkOut || ""}\n🌙 Nights: ${totalNights}\n👥 Guests: ${invoice.adults} Adults, ${invoice.children} Children\n\n💰 Grand Total: ₹${grandTotal.toLocaleString("en-IN")}\n✅ Advance Paid: ₹${invoice.advancePaid.toLocaleString("en-IN")}\n🔴 Balance Due: ₹${balanceDue.toLocaleString("en-IN")}\n${invoice.upiId ? `\n💳 Pay via UPI: ${invoice.upiId}` : ""}\n\n_Thank you for choosing Pyramid Villa, Lonavala!_`;
    
    window.open(`https://wa.me/${cleanNum}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const sendWelcomeBook = async () => {
    if (!invoice.whatsappNumber || invoice.whatsappNumber.length < 10) {
      showToast("Please enter a valid WhatsApp number first", "error");
      return;
    }
    if (!invoice.guestName) {
      showToast("Please enter the guest name first", "error");
      return;
    }
    setWelcomeBookSending(true);
    try {
      const token = generateWelcomeToken();
      const tokenData = {
        token,
        guestName: invoice.guestName,
        whatsappNumber: invoice.whatsappNumber,
        invoiceNumber: invoice.invoiceNumber || "",
        checkIn: invoice.checkIn || "",
        checkOut: invoice.checkOut || "",
        adults: invoice.adults || 2,
        children: invoice.children || 0,
        createdAt: serverTimestamp(),
        sentAt: serverTimestamp(),
        viewedAt: null,
      };
      await setDoc(doc(db, "welcomeBookTokens", token), tokenData);
      
      const welcomeUrl = `${window.location.origin}/welcome/${token}`;
      const cleanNum = `91${invoice.whatsappNumber.replace(/\D/g, "").slice(-10)}`;
      const msg = `Hello ${invoice.guestName} enquiry, we are looking forward to hosting you at Pyramid Villa! Here is your digital welcome book with all the details for your stay: ${welcomeUrl}`;
      
      setLastWelcomeToken(token);
      setWelcomeBookSent(true);
      window.open(`https://wa.me/${cleanNum}?text=${encodeURIComponent(msg)}`, "_blank");
      showToast("Welcome book link sent via WhatsApp!", "success");
    } catch (err: any) {
      showToast("Failed to generate welcome book: " + err.message, "error");
    } finally {
      setWelcomeBookSending(false);
    }
  };

  const sendReviewRequest = async (inv: any) => {
    if (!inv.whatsappNumber || inv.whatsappNumber.length < 10) {
      showToast("This invoice has no valid WhatsApp number", "error");
      return;
    }

    setSendingReviewFor(inv.id);
    const cleanNum = `91${inv.whatsappNumber.replace(/\D/g, "").slice(-10)}`;

    const msg =
      `🏡 *Thank you for staying at Pyramid Villa, ${inv.guestName}!*\n\n` +
      `We hope your stay from *${(inv.checkIn || "").split("T")[0]}* to *${(inv.checkOut || "").split("T")[0]}* was absolutely unforgettable. 🙏\n\n` +
      `If you enjoyed your experience, we'd love two small things from you:\n\n` +
      `⭐ *1. Leave us a Google Review* — it takes less than a minute and means the world to us!\n` +
      `${GOOGLE_REVIEW_URL}\n\n` +
      `📸 *2. Follow & Tag us on Instagram* — share your photos and reels from the villa, tag *@aurastays_* and use *#PyramidVilla* — we repost every tag!\n` +
      `${INSTAGRAM_URL}\n\n` +
      `Your support helps us host more amazing guests like you. Thank you for choosing Pyramid Villa, Lonavala! 🏔️\n` +
      `_– The AuraStays Team_`;

    // Open WhatsApp
    window.open(`https://wa.me/${cleanNum}?text=${encodeURIComponent(msg)}`, "_blank");

    // Mark as sent in Firestore (only write if not already sent before)
    try {
      const updateData: any = {
        updatedAt: serverTimestamp()
      };
      if (!inv.reviewRequestSentAt) {
        updateData.reviewRequestSentAt = serverTimestamp();
        updateData.reviewRequestType = "combined";
      }
      await updateDoc(doc(db, "invoices", inv.id), updateData);
      showToast(`Review request sent to ${inv.guestName}!`, "success");
    } catch (err: any) {
      showToast("WhatsApp opened but log failed: " + err.message, "error");
    } finally {
      setSendingReviewFor(null);
      setReviewModalInvoice(null);
    }
  };

  const handleCollectRemaining = async () => {
    if (!collectModalInvoice) return;
    const remaining = collectModalInvoice.balanceDue || 0;
    if (remaining <= 0) {
      showToast("This invoice is already fully paid.", "info");
      setCollectModalInvoice(null);
      return;
    }

    setCollectingPayment(true);
    try {
      const newAdvancePaid = (collectModalInvoice.advancePaid || 0) + remaining;
      await updateDoc(doc(db, "invoices", collectModalInvoice.id), {
        advancePaid: newAdvancePaid,
        balanceDue: 0,
        paymentStatus: "paid",
        updatedAt: serverTimestamp(),
        remainingCollectedAt: serverTimestamp(),
      });
      showToast(`✅ ₹${remaining.toLocaleString("en-IN")} collected. Invoice marked as fully paid.`, "success");
      setCollectModalInvoice(null);
    } catch (err: any) {
      showToast("Failed to update payment: " + err.message, "error");
    } finally {
      setCollectingPayment(false);
    }
  };

  return (
    <div className="space-y-8 pb-16 animate-fade-in">
      {/* HEADER BAR WITH TABS */}
      <div className="border-b border-[#5A4A3A]/40 pb-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-cinzel font-bold text-[#C8860A] tracking-wider uppercase">
              AuraStays Billing Console
            </h2>
            <p className="text-xs text-[#A89880] font-sans mt-1">
              Build, audit, store, and compile formal digital receipts for Pyramid Villa stays.
            </p>
          </div>
          {activeTab === "builder" && (
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-mono bg-[#1E1109] border border-[#5A4A3A]/40 px-3 py-1.5 rounded text-[#C8860A] uppercase select-none">
                INVOICE ID: <strong className="text-[#F0E8D8]">{invoice.invoiceNumber || "Generating..."}</strong>
              </span>
            </div>
          )}
        </div>

        {/* Tab buttons */}
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab("builder")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors ${
              activeTab === "builder"
                ? "bg-[#C8860A] text-[#111]"
                : "bg-[#160E08] text-[#A89880] border border-[#5A4A3A]/40 hover:text-[#F0E8D8]"
            }`}
            type="button"
          >
            <FileText className="w-3.5 h-3.5" />
            New Invoice
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors ${
              activeTab === "history"
                ? "bg-[#C8860A] text-[#111]"
                : "bg-[#160E08] text-[#A89880] border border-[#5A4A3A]/40 hover:text-[#F0E8D8]"
            }`}
            type="button"
          >
            <History className="w-3.5 h-3.5" />
            Billing History
          </button>
        </div>
      </div>

      {activeTab === "builder" && (
        <>
          {/* THREE COLUMN / BENTO ENTRY SHELL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* INPUTS PANEL */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Section 1 & 2 - Guest and Stay Grid */}
          <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-2xl p-6 shadow-xl space-y-6">
            <h3 className="font-cinzel text-xs tracking-wider uppercase text-[#C8860A] border-b border-[#5A4A3A]/20 pb-2">
              Guest & Duration Configuration
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Name */}
              <div>
                <label className="block text-[10px] uppercase font-semibold text-[#A89880] tracking-wider mb-2">
                  Primary Guest Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Shezaan Khan"
                  value={invoice.guestName}
                  onChange={(e) => setInvoice(prev => ({ ...prev, guestName: e.target.value }))}
                  className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A] text-xs focus:ring-1 focus:ring-[#C8860A] focus:outline-none placeholder:opacity-30"
                />
              </div>

              {/* Whatsapp */}
              <div>
                <label className="block text-[10px] uppercase font-semibold text-[#A89880] tracking-wider mb-2">
                  WhatsApp Number
                </label>
                <div className="flex rounded-lg overflow-hidden border border-[#5A4A3A] bg-[#090705]">
                  <span className="bg-[#1E120A] text-[#C8860A] font-mono text-xs px-3 py-2.5 border-r border-[#5A4A3A]/50 select-none">
                    +91
                  </span>
                  <input
                    type="tel"
                    maxLength={10}
                    placeholder="9876543210"
                    value={invoice.whatsappNumber}
                    onChange={(e) => setInvoice(prev => ({ ...prev, whatsappNumber: e.target.value.replace(/\D/g, "") }))}
                    className="flex-1 bg-transparent text-[#F0E8D8] px-3 py-2.5 text-xs focus:outline-none placeholder:opacity-30"
                  />
                </div>
              </div>

              {/* Adults */}
              <div>
                <label className="block text-[10px] uppercase font-semibold text-[#A89880] tracking-wider mb-2">
                  Adult Count
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={invoice.adults === 0 ? "" : invoice.adults}
                  onChange={(e) => {
                    const val = e.target.value === "" ? 0 : Number(e.target.value);
                    setInvoice(prev => ({ ...prev, adults: val }));
                  }}
                  className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A] text-xs focus:ring-1 focus:ring-[#C8860A] focus:outline-none"
                />
              </div>

              {/* Children */}
              <div>
                <label className="block text-[10px] uppercase font-semibold text-[#A89880] tracking-wider mb-2">
                  Child Count (Under 12)
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={invoice.children === 0 ? "" : invoice.children}
                  onChange={(e) => {
                    const val = e.target.value === "" ? 0 : Number(e.target.value);
                    setInvoice(prev => ({ ...prev, children: val }));
                  }}
                  className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A] text-xs focus:ring-1 focus:ring-[#C8860A] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#5A4A3A]/20">
              {/* Check-In */}
              <div>
                <label className="block text-[10px] uppercase font-semibold text-[#A89880] tracking-wider mb-2 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#C8860A]" />
                  Check-In Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={invoice.checkIn}
                  onChange={(e) => {
                    const newCheckIn = e.target.value;
                    setInvoice(prev => {
                      // If the new check-in is at or after the existing check-out, clear check-out
                      // so the admin is forced to pick a valid check-out again
                      if (prev.checkOut && newCheckIn >= prev.checkOut) {
                        showToast("Check-in moved past check-out — please re-select check-out date", "error");
                        return { ...prev, checkIn: newCheckIn, checkOut: "" };
                      }
                      return { ...prev, checkIn: newCheckIn };
                    });
                  }}
                  className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A] text-xs focus:ring-1 focus:ring-[#C8860A] focus:outline-none"
                />
              </div>

              {/* Check-Out */}
              <div>
                <label className="block text-[10px] uppercase font-semibold text-[#A89880] tracking-wider mb-2 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#C8860A]" />
                  Check-Out Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={invoice.checkOut}
                  onChange={(e) => {
                    const newCheckOut = e.target.value;
                    // Allow the value to be set even if invalid so the field is never frozen
                    setInvoice(prev => ({ ...prev, checkOut: newCheckOut }));
                    // Show a warning if the selection is invalid, but do NOT block the update
                    if (invoice.checkIn && newCheckOut && newCheckOut <= invoice.checkIn) {
                      showToast("Check-out must be after check-in date", "error");
                    }
                  }}
                  className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A] text-xs focus:ring-1 focus:ring-[#C8860A] focus:outline-none"
                />
                {invoice.checkIn && invoice.checkOut && totalNights <= 0 && (
                  <p className="text-red-400 text-[11px] mt-1 flex items-center gap-1">
                    ⚠️ Check-out date ({invoice.checkOut.split("T")[0]}) must be after check-in date ({invoice.checkIn.split("T")[0]}). 
                    Please correct this before saving.
                  </p>
                )}
              </div>
            </div>

            {/* Total stays summary */}
            <div className="bg-[#090705] border border-[#5A4A3A]/40 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-[10px] font-mono text-[#A89880] uppercase tracking-wider">
                Calculated Stay Duration:
              </span>
              <strong className="text-[#C8860A] text-sm font-cinzel">
                {totalNights} NIGHT{totalNights !== 1 ? "S" : ""} STAY ({stayType})
              </strong>
            </div>
          </div>

          {/* Section 3 - Charges Table */}
          <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#5A4A3A]/20 pb-3">
              <h3 className="font-cinzel text-xs tracking-wider uppercase text-[#C8860A]">
                Stay Line Items & Charges
              </h3>
              <button
                onClick={handleAddCharge}
                className="bg-[#2E190E] hover:bg-[#3D2315] text-[#E8A832] border border-[#C8860A]/40 hover:border-[#C8860A] px-3 py-1.5 rounded-lg text-[10px] font-sans font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                Add Charge Line
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#5A4A3A]/30 text-[#A89880]">
                    <th className="py-2.5 uppercase tracking-wider font-semibold text-[10px] w-2/5">Description</th>
                    <th className="py-2.5 uppercase tracking-wider font-semibold text-[10px] w-12 text-center">Qty</th>
                    <th className="py-2.5 uppercase tracking-wider font-semibold text-[10px] w-28 text-right">Rate (₹)</th>
                    <th className="py-2.5 uppercase tracking-wider font-semibold text-[10px] w-28 text-right">Total (₹)</th>
                    <th className="py-2.5 text-center w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#5A4A3A]/10">
                  {invoice.charges.map((row, i) => (
                    <tr key={i} className="hover:bg-[#1E120A]/20">
                      <td className="py-3 pr-2">
                        <input
                          type="text"
                          value={row.description}
                          onChange={(e) => handleUpdateCharge(i, "description", e.target.value)}
                          className="w-full bg-[#090705] text-[#F0E8D8] px-2.5 py-1.5 rounded border border-[#5A4A3A]/50 focus:border-[#C8860A] focus:outline-none"
                        />
                        {i === 0 && row.description.toLowerCase().includes("villa rent") && (
                          <div className="text-[10px] text-[#C8860A] mt-1.5 italic flex items-center gap-1 select-none">
                            <span>✨ Auto-filled from pricing rules (editable)</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-1 text-center">
                        <input
                          type="number"
                          min="0"
                          placeholder="0"
                          value={row.qty === 0 ? "" : row.qty}
                          onChange={(e) => {
                            const val = e.target.value === "" ? 0 : Number(e.target.value);
                            handleUpdateCharge(i, "qty", val);
                          }}
                          className="w-12 bg-[#090705] text-[#F0E8D8] py-1.5 text-center rounded border border-[#5A4A3A]/50 focus:border-[#C8860A] focus:outline-none"
                        />
                      </td>
                      <td className="py-3 px-1 text-right">
                        <input
                          type="number"
                          min="0"
                          placeholder="0"
                          value={row.rate === 0 ? "" : row.rate}
                          onChange={(e) => {
                            const val = e.target.value === "" ? 0 : Number(e.target.value);
                            handleUpdateCharge(i, "rate", val);
                          }}
                          className="w-24 bg-[#090705] text-[#F0E8D8] px-2 py-1.5 text-right rounded border border-[#5A4A3A]/50 focus:border-[#C8860A] focus:outline-none"
                        />
                      </td>
                      <td className="py-3 font-mono text-right text-cream-muted">
                        ₹{(row.qty * row.rate).toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 text-center">
                        <button
                          onClick={() => handleDeleteCharge(i)}
                          className="text-red-400 hover:text-red-500 hover:scale-110 active:scale-95 transition-transform"
                          disabled={invoice.charges.length <= 1}
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 4 & 5 - Discount, Advance & Payment Details */}
          <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-2xl p-6 shadow-xl space-y-6">
            <h3 className="font-cinzel text-xs tracking-wider uppercase text-[#C8860A] border-b border-[#5A4A3A]/20 pb-2">
              Discounts, Payments & QR Setting
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Discount Entry */}
              <div>
                <label className="block text-[10px] uppercase font-semibold text-[#A89880] tracking-wider mb-2">
                  Invoice Modification discount
                </label>
                <div className="flex border border-[#5A4A3A] rounded-lg overflow-hidden bg-[#090705]">
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={invoice.discountValue === 0 ? "" : invoice.discountValue}
                    onChange={(e) => {
                      const val = e.target.value === "" ? 0 : Number(e.target.value);
                      setInvoice(prev => ({ ...prev, discountValue: Math.max(0, val) }));
                    }}
                    className="flex-1 bg-transparent text-[#F0E8D8] px-3 py-2 text-xs focus:outline-none"
                  />
                  <button
                    onClick={() => setInvoice(prev => ({ ...prev, discountType: prev.discountType === "FLAT" ? "PERCENT" : "FLAT" }))}
                    className="bg-[#211409] hover:bg-[#2E1B0E] text-[#C8860A] border-l border-[#5A4A3A]/60 px-4 py-2 text-[10px] uppercase font-mono font-semibold transition-all flex items-center gap-1 cursor-pointer"
                  >
                    {invoice.discountType === "FLAT" ? (
                      <>
                        <DollarSign className="w-3.5 h-3.5" />
                        Flat ₹
                      </>
                    ) : (
                      <>
                        <Percent className="w-3.5 h-3.5" />
                        Percent %
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Advance Paid */}
              <div>
                <label className="block text-[10px] uppercase font-semibold text-[#A89880] tracking-wider mb-2">
                  Advance / Prepaid Amount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  max={grandTotal}
                  placeholder="0"
                  value={invoice.advancePaid === 0 ? "" : invoice.advancePaid}
                  onChange={(e) => {
                    const inputVal = e.target.value === "" ? 0 : Number(e.target.value);
                    const clampedVal = Math.min(inputVal, grandTotal);
                    setInvoice(prev => ({ ...prev, advancePaid: clampedVal < 0 ? 0 : clampedVal }));
                  }}
                  className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A] text-xs focus:ring-1 focus:ring-[#C8860A] focus:outline-none"
                />
                {invoice.advancePaid >= grandTotal && grandTotal > 0 && (
                  <p style={{ color: "#C8860A", fontSize: 11, marginTop: 4 }}>
                    ⚠️ Advance cannot exceed grand total of ₹{grandTotal.toLocaleString("en-IN")}
                  </p>
                )}
              </div>

              {/* Balance Due Date */}
              <div>
                <label className="block text-[10px] uppercase font-semibold text-[#A89880] tracking-wider mb-2">
                  Balance Payment Due Date
                </label>
                <input
                  type="date"
                  value={invoice.balanceDueDate}
                  onChange={(e) => setInvoice(prev => ({ ...prev, balanceDueDate: e.target.value }))}
                  className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A] text-xs focus:ring-1 focus:ring-[#C8860A] focus:outline-none"
                />
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-[10px] uppercase font-semibold text-[#A89880] tracking-wider mb-2">
                  Settlement Method
                </label>
                <select
                  value={invoice.paymentMethod}
                  onChange={(e) => setInvoice(prev => ({ ...prev, paymentMethod: e.target.value }))}
                  className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A] text-xs focus:ring-1 focus:ring-[#C8860A] focus:outline-none"
                >
                  <option value="UPI">UPI / Scan Code</option>
                  <option value="Cash">Cash Handover</option>
                  <option value="Bank Transfer">Direct Bank Transfer</option>
                  <option value="Card">Credit/Debit Card</option>
                </select>
              </div>
            </div>

            <div className="pt-4 border-t border-[#5A4A3A]/20">
              <label className="block text-[10px] uppercase font-semibold text-[#A89880] tracking-wider mb-2 flex items-center justify-between">
                <span>Receiving UPI ID Address</span>
                {invoice.upiId && (
                  <span className="text-[9px] bg-emerald-950/40 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded flex items-center gap-1 uppercase tracking-widest">
                    <CheckCircle className="w-2.5 h-2.5" /> Active QR
                  </span>
                )}
              </label>
              
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. pyramidvilla@ybl"
                  value={invoice.upiId}
                  onChange={(e) => setInvoice(prev => ({ ...prev, upiId: e.target.value }))}
                  className="flex-1 bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A] text-xs focus:outline-none"
                />
                <button
                  type="button"
                  onClick={saveDefaultUpi}
                  className="border border-[#C8860A]/40 hover:border-[#C8860A] text-[#E8A832] hover:bg-[#1E1109] px-4 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Save Default
                </button>
              </div>
            </div>
          </div>

          {/* Section 6 - Notes & Terms Layout */}
          <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-2xl p-6 shadow-xl space-y-4">
            <h3 className="font-cinzel text-xs tracking-wider uppercase text-[#C8860A] border-b border-[#5A4A3A]/20 pb-2">
              Invoice Custom Messages & Legal Bylaws
            </h3>

            <div>
              <label className="block text-[10px] uppercase font-semibold text-[#A89880] tracking-wider mb-2">
                Guest Specific Requests / Booking Notes (Appears on Receipt)
              </label>
              <textarea
                placeholder="Write any guest notes..."
                value={invoice.notes}
                onChange={(e) => setInvoice(prev => ({ ...prev, notes: e.target.value }))}
                rows={3}
                className="w-full bg-[#090705] text-[#F0E8D8] p-3.5 rounded-lg border border-[#5A4A3A] text-xs focus:ring-1 focus:ring-[#C8860A] focus:outline-none placeholder:opacity-30"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase font-semibold text-[#A89880] tracking-wider mb-2">
                Standard Terms & Conditions (One per Line)
              </label>
              <textarea
                value={invoice.terms}
                onChange={(e) => setInvoice(prev => ({ ...prev, terms: e.target.value }))}
                rows={5}
                className="w-full bg-[#090705] text-[#F0E8D8] p-3.5 rounded-lg border border-[#5A4A3A] font-sans text-xs focus:ring-1 focus:ring-[#C8860A] focus:outline-none"
              />
            </div>
          </div>

        </div>

        {/* SIDE LIVE PREVIEW BAR */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-[#160E08] border-2 border-[#C8860A]/30 rounded-2xl p-6 shadow-2xl sticky top-20 text-cream space-y-6">
            <h3 className="font-cinzel text-xs tracking-wider uppercase text-[#C8860A] border-b border-[#5A4A3A]/20 pb-2 flex items-center justify-between">
              <span>Payment Auditor</span>
              <span className="text-[9px] font-mono select-none px-2 py-0.5 bg-[#4A1515]/30 border border-red-500/20 text-red-400">
                LIVE SUMS
              </span>
            </h3>

            {/* AUDIT CARDS */}
            <div className="space-y-3.5">
              <div className="flex justify-between text-xs text-[#A89880]">
                <span>Charges Subtotal</span>
                <strong className="text-[#F0E8D8]">₹{subtotal.toLocaleString("en-IN")}</strong>
              </div>

              {discountAmount > 0 && (
                <div className="flex justify-between text-xs text-red-400">
                  <span>Audited Discount ({invoice.discountType === "FLAT" ? "Flat" : `${invoice.discountValue}%`})</span>
                  <strong>- ₹{discountAmount.toLocaleString("en-IN")}</strong>
                </div>
              )}

              <div className="flex justify-between text-xs text-[#A89880] border-t border-[#5A4A3A]/25 pt-3">
                <span>Grand Total Post-Discount</span>
                <strong className="text-amber-300">₹{grandTotal.toLocaleString("en-IN")}</strong>
              </div>

              {invoice.advancePaid > 0 && (
                <div className="flex justify-between text-xs text-emerald-400">
                  <span>Advance Received</span>
                  <strong>- ₹{invoice.advancePaid.toLocaleString("en-IN")}</strong>
                </div>
              )}

              <div className="flex justify-between items-end border-t border-[#5A4A3A]/30 pt-4.5">
                <div>
                  <span className="text-[10px] uppercase font-mono text-[#A89880] tracking-wider block">
                    Outstanding Balance Due
                  </span>
                  <strong className="text-2xl font-cinzel text-[#C8860A] block mt-1">
                    ₹{balanceDue.toLocaleString("en-IN")}
                  </strong>
                </div>
                
                {/* Status Pill */}
                <div>
                  {isFullyPaid ? (
                    <span className="bg-emerald-950/60 text-emerald-400 border border-emerald-500/30 text-[9px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                      FULLY PAID
                    </span>
                  ) : invoice.advancePaid > 0 ? (
                    <span className="bg-amber-950/60 text-amber-400 border border-amber-500/30 text-[9px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                      PARTIAL PAY
                    </span>
                  ) : (
                    <span className="bg-red-950/60 text-red-500 border border-red-500/30 text-[9px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                      BALANCE DUE
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* UPI QR SPECIFICATION VISUALLY */}
            {invoice.upiId && (
              <div className="bg-[#090705] border border-[#5A4A3A]/40 rounded-xl p-4 text-center space-y-3.5">
                <span className="block text-[9px] tracking-widest uppercase font-mono text-[#A89880]">
                  Dynamic QR preview link
                </span>
                
                <div className="inline-block bg-white p-3 rounded-xl shadow-lg border border-white/10">
                  {qrUrl ? (
                    <img
                      src={qrUrl}
                      alt="UPI QR Code preview"
                      crossOrigin="anonymous"
                      className="w-36 h-36 mx-auto bg-white p-1"
                    />
                  ) : (
                    <div className="w-36 h-36 bg-gray-100 flex items-center justify-center text-xs text-gray-400">
                      Generating...
                    </div>
                  )}
                </div>

                <div className="text-[11px] text-[#A89880] font-mono break-all line-clamp-1">
                  upi://pay?pa={invoice.upiId}...
                </div>
              </div>
            )}

            {/* QUICK ACTIONS BAR */}
            <div className="pt-2 flex flex-col gap-3">
              <button
                onClick={generatePDF}
                disabled={generating}
                className="w-full bg-[#1C120A] hover:bg-[#281A0F] text-[#E8A832] border border-[#C8860A] py-3 rounded-xl text-xs uppercase tracking-wider font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {generating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-[#C8860A]" />
                    Compiling PDF...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 text-[#C8860A]" />
                    Download Invoice PDF
                  </>
                )}
              </button>

              <button
                onClick={saveInvoiceToDb}
                disabled={saving}
                className="w-full bg-[#C8860A] hover:bg-[#B07305] text-[#111111] py-3 rounded-xl text-xs uppercase tracking-wider font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {saving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-[#111]" />
                    Storing metadata...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 text-[#111]" />
                    Save Invoice to DB
                  </>
                )}
              </button>

              <button
                onClick={sendViaWhatsApp}
                className="w-full bg-[#25D366] hover:bg-[#20BA56] text-white py-3 rounded-xl text-xs uppercase tracking-wider font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Send className="w-4 h-4 text-white fill-white" />
                Send via WhatsApp
              </button>

              {/* Send Welcome Book Button */}
              <button
                onClick={sendWelcomeBook}
                disabled={welcomeBookSending}
                className="w-full bg-[#C8860A] hover:bg-[#A8700A] disabled:opacity-60 text-[#111] py-3 rounded-xl text-xs uppercase tracking-wider font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                type="button"
              >
                {welcomeBookSending ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-[#111]" />
                    Generating...
                  </>
                ) : welcomeBookSent ? (
                  <>
                    <CheckCircle className="w-4 h-4 text-[#111]" />
                    Welcome Book Sent ✓
                  </>
                ) : (
                  <>
                    <BookOpen className="w-4 h-4 text-[#111]" />
                    Send Welcome Book
                  </>
                )}
              </button>

              {welcomeBookSent && lastWelcomeToken && (
                <p className="text-[10px] text-[#A89880] text-center mt-1 font-mono break-all select-all">
                  Token: {lastWelcomeToken}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* OFF-SCREEN HIGH-RESOLUTION INVOICE RENDER CONTAINER */}
      <div
        id="invoice-print-container-wrapper"
        style={{ position: "absolute", left: "-9999px", top: 0, width: "1120px" }}
      >
        <div id="invoice-print-template">
          <InvoiceTemplate
            data={invoice}
            totalNights={totalNights}
            subtotal={subtotal}
            discountAmount={discountAmount}
            grandTotal={grandTotal}
            balanceDue={balanceDue}
            isFullyPaid={isFullyPaid}
            stayType={stayType}
            qrUrl={qrUrl}
          />
        </div>
      </div>
        </>
      )}

      {/* BILLING HISTORY TAB */}
      {activeTab === "history" && (
        <div className="space-y-5 animate-fade-in text-xs font-sans">

          {/* Stats row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-4">
              <p className="text-[10px] uppercase tracking-wider text-[#A89880] font-semibold">Total Invoices</p>
              <p className="text-2xl font-cinzel font-bold text-[#C8860A] mt-1">{invoiceHistory.length}</p>
            </div>
            <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-4">
              <p className="text-[10px] uppercase tracking-wider text-[#A89880] font-semibold">Total Revenue</p>
              <p className="text-2xl font-cinzel font-bold text-emerald-400 mt-1">
                ₹{invoiceHistory.reduce((s, i) => s + (i.grandTotal || 0), 0).toLocaleString("en-IN")}
              </p>
            </div>
            <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-4">
              <p className="text-[10px] uppercase tracking-wider text-[#A89880] font-semibold">Fully Paid</p>
              <p className="text-2xl font-cinzel font-bold text-[#F0E8D8] mt-1">
                {invoiceHistory.filter(i => (i.balanceDue || 0) === 0 && (i.grandTotal || 0) > 0).length}
              </p>
            </div>
            <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-4">
              <p className="text-[10px] uppercase tracking-wider text-[#A89880] font-semibold">Reviews Sent</p>
              <p className="text-2xl font-cinzel font-bold text-amber-400 mt-1">
                {invoiceHistory.filter(i => i.reviewRequestSentAt).length}
              </p>
            </div>
          </div>

          {/* Invoice list */}
          <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-2xl shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#5A4A3A]/40 flex items-center gap-2">
              <History className="w-4 h-4 text-[#C8860A]" />
              <h3 className="font-cinzel text-xs tracking-wider uppercase text-[#C8860A] font-bold">
                All Saved Invoices
              </h3>
            </div>

            {historyLoading ? (
              <div className="flex items-center justify-center py-16 gap-3">
                <RefreshCw className="w-5 h-5 animate-spin text-[#C8860A]" />
                <span className="text-xs text-[#A89880]">Loading invoice history...</span>
              </div>
            ) : invoiceHistory.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-2 text-[#A89880]">
                <FileText className="w-8 h-8 opacity-30" />
                <p className="text-sm">No saved invoices yet</p>
                <p className="text-xs opacity-60">Invoices saved from the builder will appear here</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#090705]/40 border-b border-[#5A4A3A]/40">
                      <th className="p-4 uppercase text-[#A89880] tracking-wider font-semibold">Invoice</th>
                      <th className="p-4 uppercase text-[#A89880] tracking-wider font-semibold">Guest</th>
                      <th className="p-4 uppercase text-[#A89880] tracking-wider font-semibold">Stay Period</th>
                      <th className="p-4 text-center uppercase text-[#A89880] tracking-wider font-semibold">Amount</th>
                      <th className="p-4 text-center uppercase text-[#A89880] tracking-wider font-semibold">Balance</th>
                      <th className="p-4 text-center uppercase text-[#A89880] tracking-wider font-semibold">Review</th>
                      <th className="p-4 text-right uppercase text-[#A89880] tracking-wider font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#5A4A3A]/15">
                    {invoiceHistory.map((inv) => (
                      <tr key={inv.id} className="hover:bg-[#090705]/20 font-sans group">

                        {/* Invoice number + date */}
                        <td className="p-4">
                          <div className="font-mono font-bold text-[#C8860A] text-[11px]">{inv.invoiceNumber}</div>
                          <div className="text-[10px] text-[#A89880] mt-0.5">
                            {inv.createdAt && typeof inv.createdAt.toDate === "function"
                              ? inv.createdAt.toDate().toLocaleDateString("en-IN")
                              : "—"}
                          </div>
                        </td>

                        {/* Guest */}
                        <td className="p-4">
                          <div className="font-semibold text-[#F0E8D8]">{inv.guestName || "—"}</div>
                          <div className="font-mono text-[10px] text-[#A89880] mt-0.5">
                            {inv.whatsappNumber ? `+91 ${inv.whatsappNumber}` : "No number"}
                          </div>
                        </td>

                        {/* Stay period */}
                        <td className="p-4">
                          <div className="text-emerald-400 font-semibold flex items-center gap-1">
                            <span>{(inv.checkIn || "").split("T")[0]}</span>
                            <span className="text-[#A89880] text-[10px]">→</span>
                            <span>{(inv.checkOut || "").split("T")[0]}</span>
                          </div>
                          <div className="text-[10px] text-[#A89880] mt-0.5 uppercase tracking-wider">
                            {inv.totalNights || "?"} night{inv.totalNights !== 1 ? "s" : ""}
                            {" · "}{(inv.adults || 0) + (inv.children || 0)} guests
                          </div>
                        </td>

                        {/* Grand total */}
                        <td className="p-4 text-center">
                          <div className="font-cinzel font-bold text-[#F0E8D8]">
                            ₹{(inv.grandTotal || 0).toLocaleString("en-IN")}
                          </div>
                        </td>

                        {/* Balance due */}
                        <td className="p-4 text-center">
                          {(inv.balanceDue || 0) === 0 ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                              <CheckCircle className="w-2.5 h-2.5" />
                              Paid
                            </span>
                          ) : (
                            <div className="flex flex-col items-center gap-1.5">
                              <span className="text-[11px] font-bold text-red-400">
                                ₹{(inv.balanceDue || 0).toLocaleString("en-IN")} due
                              </span>
                              <button
                                onClick={() => setCollectModalInvoice(inv)}
                                className="text-[9px] uppercase tracking-wider font-bold bg-emerald-950/40 hover:bg-emerald-900/50 text-emerald-400 border border-emerald-500/30 hover:border-emerald-400/60 px-2.5 py-1 rounded-full transition-colors cursor-pointer flex items-center gap-1"
                              >
                                <IndianRupee className="w-2.5 h-2.5" />
                                Collect
                              </button>
                            </div>
                          )}
                        </td>

                        {/* Review status */}
                        <td className="p-4 text-center">
                          {inv.reviewRequestSentAt ? (
                            <span
                              className="inline-flex items-center gap-1 text-[9px] uppercase tracking-wider font-bold text-amber-400/80 bg-amber-950/30 border border-amber-500/20 px-2 py-1 rounded-full"
                              title={`Sent on ${
                                typeof inv.reviewRequestSentAt.toDate === "function"
                                  ? inv.reviewRequestSentAt.toDate().toLocaleDateString("en-IN")
                                  : "unknown date"
                              }`}
                            >
                              <Star className="w-2.5 h-2.5 fill-current text-amber-400" />
                              Review Sent
                            </span>
                          ) : (
                            <span className="text-[10px] text-[#5A4A3A]">—</span>
                          )}
                        </td>

                        {/* Action buttons */}
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {/* Send Review Request button */}
                            <button
                              onClick={() => setReviewModalInvoice(inv)}
                              disabled={sendingReviewFor === inv.id || !inv.whatsappNumber}
                              title={
                                !inv.whatsappNumber
                                  ? "No WhatsApp number on this invoice"
                                  : inv.reviewRequestSentAt
                                  ? "Review already sent — click to send again"
                                  : "Send review request to guest"
                              }
                              className={`p-2 rounded border transition-colors ${
                                !inv.whatsappNumber
                                  ? "opacity-30 cursor-not-allowed bg-[#1E1109] border-[#5A4A3A]/20 text-[#5A4A3A]"
                                  : inv.reviewRequestSentAt
                                  ? "bg-amber-950/30 text-amber-400 border border-amber-500/20 hover:bg-amber-950/50 hover:text-amber-300 cursor-pointer"
                                  : "bg-amber-950/40 hover:bg-amber-900/40 text-amber-400 border border-amber-500/30 cursor-pointer"
                              }`}
                            >
                              <Star
                                className="w-3.5 h-3.5"
                                fill={inv.reviewRequestSentAt ? "currentColor" : "none"}
                              />
                            </button>

                            {/* WhatsApp quick message */}
                            {inv.whatsappNumber && (
                              <a
                                href={`https://wa.me/91${inv.whatsappNumber.replace(/\D/g, "").slice(-10)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Open WhatsApp with guest"
                                className="p-2 rounded bg-emerald-950/40 hover:bg-emerald-900/40 text-emerald-400 border border-emerald-500/30 transition-colors"
                              >
                                <Send className="w-3.5 h-3.5 font-bold" />
                              </a>
                            )}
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
      )}

      {/* REVIEW REQUEST MODAL */}
      {reviewModalInvoice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
          onClick={() => setReviewModalInvoice(null)}
        >
          <div
            className="bg-[#160E08] border border-[#5A4A3A]/60 rounded-2xl p-6 w-full max-w-sm mx-4 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="space-y-1">
              <h3 className="font-cinzel text-sm font-bold text-[#C8860A] tracking-wider uppercase">
                Send Review Request
              </h3>
              <p className="text-xs text-[#A89880]">
                Sending to <span className="text-[#F0E8D8] font-semibold">{reviewModalInvoice.guestName}</span>
                {" "}· +91 {reviewModalInvoice.whatsappNumber}
              </p>
            </div>

            {/* Stay summary pill */}
            <div className="bg-[#090705] border border-[#5A4A3A]/30 rounded-lg px-4 py-3 text-xs text-[#A89880] flex items-center gap-3">
              <CalendarDays className="w-4 h-4 text-[#C8860A] shrink-0" />
              <span>
                {(reviewModalInvoice.checkIn || "").split("T")[0]}
                <span className="text-[#5A4A3A] mx-1">→</span>
                {(reviewModalInvoice.checkOut || "").split("T")[0]}
                <span className="text-[#5A4A3A] mx-1">·</span>
                {reviewModalInvoice.totalNights || "?"} nights
              </span>
            </div>

            {/* Already sent badge */}
            {reviewModalInvoice.reviewRequestSentAt && (
              <div className="flex items-center gap-2 text-[10px] text-amber-400/85 bg-amber-950/30 border border-amber-500/20 rounded-lg px-3 py-2 leading-snug">
                <Star className="w-3 h-3 fill-current shrink-0" />
                <span>
                  Review request already sent (Google + Instagram combined) — sending again will open WhatsApp but won't update the log
                </span>
              </div>
            )}

            <button
              onClick={() => sendReviewRequest(reviewModalInvoice)}
              disabled={sendingReviewFor === reviewModalInvoice.id}
              className="w-full flex items-center justify-center gap-3 bg-[#C8860A]/10 hover:bg-[#C8860A]/20 border border-[#C8860A]/40 hover:border-[#C8860A]/70 rounded-xl p-4 transition-all disabled:opacity-50 cursor-pointer text-left"
              type="button"
            >
              {sendingReviewFor === reviewModalInvoice.id ? (
                <RefreshCw className="w-4 h-4 animate-spin text-[#C8860A] shrink-0" />
              ) : (
                <Star className="w-4 h-4 text-[#C8860A] shrink-0" />
              )}
              <div>
                <div className="text-[11px] font-bold text-[#F0E8D8] uppercase tracking-wider font-cinzel">
                  Send Review & Follow Request
                </div>
                <div className="text-[9px] text-[#A89880] mt-0.5 font-sans whitespace-normal leading-normal">
                  Google Review link + Instagram follow — combined in one WhatsApp message
                </div>
              </div>
            </button>

            {/* Cancel */}
            <button
              onClick={() => setReviewModalInvoice(null)}
              className="w-full text-[11px] text-[#A89880] hover:text-[#F0E8D8] py-2 transition-colors cursor-pointer"
              type="button"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* COLLECT REMAINING PAYMENT MODAL */}
      {collectModalInvoice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
          onClick={() => !collectingPayment && setCollectModalInvoice(null)}
        >
          <div
            className="bg-[#160E08] border border-[#5A4A3A]/60 rounded-2xl p-6 w-full max-w-sm mx-4 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="space-y-1">
              <h3 className="font-cinzel text-sm font-bold text-[#C8860A] tracking-wider uppercase flex items-center gap-2">
                <IndianRupee className="w-4 h-4" />
                Collect Remaining Balance
              </h3>
              <p className="text-xs text-[#A89880]">
                For <span className="text-[#F0E8D8] font-semibold">{collectModalInvoice.guestName}</span>
                {" "}· Invoice {collectModalInvoice.invoiceNumber}
              </p>
            </div>

            {/* Balance breakdown */}
            <div className="bg-[#090705] border border-[#5A4A3A]/30 rounded-xl p-4 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-[#A89880]">Grand Total</span>
                <span className="text-[#F0E8D8] font-semibold">
                  ₹{(collectModalInvoice.grandTotal || 0).toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-[#A89880]">Already Paid</span>
                <span className="text-emerald-400 font-semibold">
                  ₹{(collectModalInvoice.advancePaid || 0).toLocaleString("en-IN")}
                </span>
              </div>
              <div className="border-t border-[#5A4A3A]/30 pt-2 flex justify-between">
                <span className="text-[10px] font-bold text-[#A89880] uppercase tracking-wider">Remaining to Collect</span>
                <span className="text-lg font-cinzel font-bold text-red-400">
                  ₹{(collectModalInvoice.balanceDue || 0).toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            {/* Dynamic QR for remaining amount */}
            {collectModalInvoice.upiId && collectModalInvoice.balanceDue > 0 && (() => {
              const remainingUpiLink = `upi://pay?pa=${encodeURIComponent(collectModalInvoice.upiId)}&pn=Pyramid%20Villa&am=${collectModalInvoice.balanceDue}&cu=INR&tn=${encodeURIComponent(`Balance due - ${collectModalInvoice.guestName} ${collectModalInvoice.invoiceNumber}`)}`;
              const remainingQr = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(remainingUpiLink)}`;
              return (
                <div className="flex flex-col items-center gap-2">
                  <p className="text-[10px] uppercase tracking-wider text-[#A89880]">Scan to Collect Remaining</p>
                  <div className="border border-[#5A4A3A]/40 rounded-xl overflow-hidden p-2 bg-white">
                    <img src={remainingQr} alt="UPI QR for remaining balance" className="w-32 h-32" />
                  </div>
                  <p className="text-[10px] text-[#5A4A3A] font-mono">{collectModalInvoice.upiId}</p>
                </div>
              );
            })()}

            {/* Confirm collection button */}
            <button
              onClick={handleCollectRemaining}
              disabled={collectingPayment}
              className="w-full bg-emerald-800 hover:bg-emerald-700 disabled:opacity-50 text-white font-cinzel text-xs uppercase tracking-wider py-3 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2 animate-pulse"
              type="button"
            >
              {collectingPayment ? (
                <><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Updating...</>
              ) : (
                <><CheckCircle className="w-3.5 h-3.5" /> Confirm — Mark as Fully Paid</>
              )}
            </button>

            {/* Cancel */}
            <button
              onClick={() => !collectingPayment && setCollectModalInvoice(null)}
              disabled={collectingPayment}
              className="w-full text-[11px] text-[#A89880] hover:text-[#F0E8D8] py-1.5 transition-colors cursor-pointer disabled:opacity-40"
              type="button"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
