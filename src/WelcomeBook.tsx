import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { db } from "./lib/firebase";
import { doc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { showToast } from "./components/Toast";
import { Wifi, Copy, MapPin, Calendar, Users, Phone, Check, RefreshCw } from "lucide-react";
import { HERO_IMAGE } from "./data";

const DEFAULT_CONTENT = {
  villaName: "Pyramid Villa",
  tagline: "Lonavala's only A-frame pyramid villa",
  heroImageUrl: "",
  checkInTime: "2:00 PM",
  checkOutTime: "11:00 AM",
  address: "Sadapur, Waksai, Dongargaon, Lonavala – 410401, Maharashtra, India.",
  googleMapsUrl: "https://maps.google.com",
  wifiName: "PyramidVilla_5G",
  wifiPassword: "AuraStays@PV5G",
  contactName: "Caretaker / Lonavala Host",
  contactPhone: "9209426423",
  sections: [
    {
      id: "welcome-1",
      title: "Welcome",
      icon: "🏡",
      content: "Welcome to Pyramid Villa! We're thrilled to host you at Lonavala's most iconic A-frame stay. This welcome book has everything you need for a smooth and memorable stay."
    },
    {
      id: "checkinout-2",
      title: "Check-in & Check-out",
      icon: "⏰",
      content: "Check-in: 2:00 PM\nCheck-out: 11:00 AM\nEarly check-in and late check-out subject to availability. Please contact us in advance."
    },
    {
      id: "getting-here-3",
      title: "Getting Here",
      icon: "📍",
      content: "Address: Sadapur, Waksai, Dongargaon, Lonavala – 410401, Maharashtra\nFrom Mumbai: ~95 km via Mumbai-Pune Expressway (Exit: Khopoli)\nFrom Pune: ~65 km via Mumbai-Pune Expressway"
    },
    {
      id: "wifi-4",
      title: "WiFi & Connectivity",
      icon: "📶",
      content: "WiFi Network: PyramidVilla_5G\nPassword: AuraStays@PV5G\nCovers all 4 bedrooms, pool area, and gazebo."
    },
    {
      id: "pool-5",
      title: "Pool & Outdoor",
      icon: "🏊",
      content: "Private heated pool (available 7 AM – 10 PM)\nGazebo dining area available for all meals\nPool towels provided. Please shower before entering the pool."
    },
    {
      id: "food-6",
      title: "Food & Dining",
      icon: "🍽️",
      content: "Breakfast: 8:00 AM – 10:00 AM\nLunch: 1:00 PM – 2:30 PM\nDinner: 8:00 PM – 9:30 PM\nPlease inform us of dietary preferences at least 2 hours in advance."
    },
    {
      id: "house-rules-7",
      title: "House Rules",
      icon: "📋",
      content: "No outside guests or visitors without prior permission.\nNo loud music after 11 PM.\nSmoking permitted only in designated outdoor areas.\nSecurity deposit of ₹2,000 is refundable after inspection at checkout.\nBooking is non-refundable."
    },
    {
      id: "emergency-8",
      title: "Emergency Contacts",
      icon: "🚨",
      content: "Caretaker: Lonavala Host — 9209426423\nNearest Hospital: Jupiter Hospital, Lonavala — +91 2114 273 000\nPolice: 100 | Ambulance: 108 | Fire: 101"
    }
  ]
};

export function WelcomeBook() {
  const { token } = useParams<{ token: string }>();
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [tokenData, setTokenData] = useState<any>(null);
  const [content, setContent] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  const isPreview = token === "preview";

  useEffect(() => {
    const load = async () => {
      try {
        // 1. Load welcome book content
        const contentSnap = await getDoc(doc(db, "welcomeBookContent", "main"));
        if (contentSnap.exists()) {
          setContent(contentSnap.data());
        } else {
          setContent(DEFAULT_CONTENT);
        }

        // 2. If not preview, validate token
        if (!isPreview) {
          if (!token) {
            setNotFound(true);
            setLoading(false);
            return;
          }
          const tokenSnap = await getDoc(doc(db, "welcomeBookTokens", token));
          if (!tokenSnap.exists()) {
            setNotFound(true);
            setLoading(false);
            return;
          }
          const tData = tokenSnap.data();
          setTokenData(tData);

          // Mark as viewed on guest's first access
          if (!tData.viewedAt) {
            await updateDoc(doc(db, "welcomeBookTokens", token), {
              viewedAt: serverTimestamp()
            });
          }
        }
      } catch (e) {
        console.error("Welcome Book load error:", e);
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [token, isPreview]);

  const copyWifiPassword = () => {
    const pwd = content?.wifiPassword || "AuraStays@PV5G";
    navigator.clipboard.writeText(pwd);
    setCopied(true);
    showToast("WiFi Password copied to clipboard!", "success");
    setTimeout(() => setCopied(false), 2500);
  };

  if (loading) {
    return (
      <>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Lato:ital,wght@0,300;0,400;0,700;1,400&family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&display=swap');
          .font-playfair { font-family: 'Playfair Display', serif; }
          .font-lato { font-family: 'Lato', sans-serif; }
        `}</style>
        <div className="min-h-screen bg-[#0F0A05] flex flex-col items-center justify-center text-[#F0E8D8] p-6 font-lato">
          <div className="absolute inset-0 bg-radial-gradient from-opacity-20 to-transparent bg-gradient-to-b from-black/40 via-transparent to-black pointer-events-none" />
          <div className="relative z-10 flex flex-col items-center space-y-4">
            <RefreshCw className="w-8 h-8 text-[#C8860A] animate-spin" />
            <p className="text-sm font-playfair tracking-widest text-[#E8A020] uppercase">
              Preparing your welcome book...
            </p>
            <p className="text-[11px] text-[#A89880] italic">Pyramid Villa · AuraStays</p>
          </div>
        </div>
      </>
    );
  }

  if (notFound) {
    const contactCaretakerUrl = "https://wa.me/919209426423?text=Hi%2C%20my%20welcome%20book%20link%20seems%20expired%20or%20invalid.%20Can%20you%20please%20help%3F";

    return (
      <div className="min-h-screen bg-[#0F0A05] flex flex-col items-center justify-center text-[#F0E8D8] p-6 text-center">
        <div className="max-w-md bg-[#160E08] border border-[#5A4A3A]/40 rounded-2xl p-8 shadow-2xl relative">
          <div className="text-4xl mb-4 select-none">🏡</div>
          <h2 className="font-playfair text-xl text-[#E8A020] mb-3">Link Expired or Invalid</h2>
          <p className="text-xs text-[#A89880] leading-relaxed mb-6 font-lato">
            This welcome book link is invalid or has expired. Please contact your host to generate a new direct access portal.
          </p>
          <a
            href={contactCaretakerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-[#C8860A] hover:bg-[#A8700A] text-[#111111] px-5 py-3 rounded-xl font-bold uppercase tracking-wider text-xs transition-colors"
          >
            <Phone className="w-4 h-4" />
            Contact Host via WhatsApp
          </a>
        </div>
      </div>
    );
  }

  const coverImage = content?.heroImageUrl || HERO_IMAGE;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Lato:ital,wght@0,300;0,400;0,700;1,400&family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&display=swap');
        .font-playfair { font-family: 'Playfair Display', serif; }
        .font-lato { font-family: 'Lato', sans-serif; }
      `}</style>
      
      <div className="min-h-screen bg-[#0F0A05] text-[#F0E8D8] font-lato selection:bg-[#C8860A]/30 selection:text-white pb-16 tracking-wide leading-relaxed">
        
        {/* HERO SECTION */}
        <div className="relative h-[48vh] sm:h-[55vh] md:h-[60vh] w-full overflow-hidden select-none">
          <img
            src={coverImage}
            alt="Pyramid Villa Cover"
            className="w-full h-full object-cover blur-[0.5px]"
            referrerPolicy="no-referrer"
          />
          {/* Subtle gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F0A05] via-black/40 to-black/60" />
          
          <div className="absolute inset-x-0 bottom-0 p-6 flex flex-col items-center text-center">
            {tokenData?.guestName && (
              <span className="bg-[#C8860A]/10 border border-[#C8860A]/50 text-[#E8A020] text-[10px] uppercase font-bold tracking-widest px-3 py-1.5 rounded-full mb-3 shadow-md backdrop-blur-md">
                Prepared exclusively for {tokenData.guestName}
              </span>
            )}
            <p className="text-[#E8A020] uppercase font-bold tracking-[0.2em] text-[10px] mb-1 font-playfair">
              Welcome to
            </p>
            <h1 className="font-playfair text-3xl sm:text-4xl md:text-5xl font-semibold text-white tracking-wide">
              {content?.villaName || "Pyramid Villa"}
            </h1>
            <p className="text-xs sm:text-sm text-[#A89880] italic mt-1 font-lato">
              {content?.tagline || "Lonavala's only A-frame pyramid villa"}
            </p>
          </div>
        </div>

        {/* CONTAINER FOR CONTENT */}
        <div className="max-w-xl mx-auto px-5 mt-6 space-y-6">

          {/* QUICK LOGISTICS BAR */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#160E08] border border-[#5A4A3A]/30 p-3.5 rounded-xl flex items-center gap-3">
              <Calendar className="w-4 h-4 text-[#C8860A] shrink-0" />
              <div>
                <span className="block text-[9px] text-[#A89880] uppercase tracking-wider font-bold">Check-In</span>
                <span className="text-[11px] font-semibold text-white">{content?.checkInTime || "2:00 PM"}</span>
              </div>
            </div>
            
            <div className="bg-[#160E08] border border-[#5A4A3A]/30 p-3.5 rounded-xl flex items-center gap-3">
              <Calendar className="w-4 h-4 text-[#C8860A] shrink-0" />
              <div>
                <span className="block text-[9px] text-[#A89880] uppercase tracking-wider font-bold">Check-Out</span>
                <span className="text-[11px] font-semibold text-white">{content?.checkOutTime || "11:00 AM"}</span>
              </div>
            </div>

            {tokenData && (
              <div className="col-span-2 bg-[#160E08] border border-[#5A4A3A]/30 p-3.5 rounded-xl flex items-center gap-3">
                <Users className="w-4 h-4 text-[#C8860A] shrink-0" />
                <div>
                  <span className="block text-[9px] text-[#A89880] uppercase tracking-wider font-bold">Your Group</span>
                  <span className="text-[11px] font-semibold text-white">
                    {tokenData.adults || 0} Adults {tokenData.children > 0 ? `· ${tokenData.children} Children` : ""}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* WIFI INTERACTIVE CARD */}
          <div className="bg-gradient-to-br from-[#1C120B] to-[#110A06] border border-[#C8860A]/40 rounded-2xl p-5 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-5 opacity-5">
              <Wifi className="w-24 h-24 text-[#C8860A]" />
            </div>
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-[#C8860A]/10 rounded-lg border border-[#C8860A]/30">
                <Wifi className="w-5 h-5 text-[#E8A020]" />
              </div>
              <div>
                <h4 className="font-playfair font-semibold text-white text-sm">Complimentary High-Speed WiFi</h4>
                <p className="text-[10px] text-[#A89880]">Seamless coverage across rooms, lawns, and pool</p>
              </div>
            </div>

            <div className="bg-[#090705] border border-[#5A4A3A]/30 rounded-xl p-3 flex justify-between items-center gap-2 mb-3">
              <div className="overflow-hidden">
                <span className="block text-[8px] uppercase font-bold text-[#A89880] tracking-wider">Network Name</span>
                <span className="text-xs font-mono font-semibold text-white truncate block">{content?.wifiName || "PyramidVilla_5G"}</span>
              </div>
            </div>

            <div className="bg-[#090705] border border-[#5A4A3A]/30 rounded-xl p-3 flex justify-between items-center gap-2">
              <div className="overflow-hidden">
                <span className="block text-[8px] uppercase font-bold text-[#A89880] tracking-wider">Network Password</span>
                <span className="text-xs font-mono font-semibold text-white truncate block">{content?.wifiPassword || "AuraStays@PV5G"}</span>
              </div>
              <button
                onClick={copyWifiPassword}
                className="shrink-0 bg-[#2E190E] hover:bg-[#3D2315] text-[#E8A020] border border-[#C8860A]/30 hover:border-[#C8860A] p-2 rounded-lg transition-all flex items-center justify-center cursor-pointer select-none"
                title="Copy Password"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* DYNAMIC WELCOME BOOK SECTIONS */}
          <div className="space-y-4">
            {content?.sections && content.sections.map((sect: any) => (
              <div
                key={sect.id}
                className="bg-[#160E08] border border-[#5A4A3A]/25 rounded-2xl p-5 shadow-lg space-y-3 transition-colors hover:border-[#5A4A3A]/45"
              >
                <div className="flex items-center gap-2.5 border-b border-[#5A4A3A]/10 pb-2">
                  <span className="text-lg select-none">{sect.icon}</span>
                  <h3 className="font-playfair font-semibold text-[#E8A020] text-sm sm:text-base">
                    {sect.title}
                  </h3>
                </div>
                <p className="text-xs text-[#F0E8D8]/90 leading-relaxed font-lato whitespace-pre-wrap">
                  {sect.content}
                </p>
              </div>
            ))}
          </div>

          {/* GOOGLE MAPS REDIRECT */}
          {content?.googleMapsUrl && (
            <a
              href={content.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#C8860A] hover:bg-[#A8700A] text-[#111111] py-3.5 rounded-xl font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer w-full text-center shadow-lg"
            >
              <MapPin className="w-4 h-4" />
              Open in Google Maps
            </a>
          )}

          {/* CONTACT INFO / WASAP CARD */}
          <div className="bg-[#160E08] border border-[#5A4A3A]/30 rounded-2xl p-5 space-y-4 shadow-lg text-center">
            <div>
              <span className="block text-[8px] uppercase tracking-widest font-bold text-[#A89880] mb-1">Your On-Site Host</span>
              <p className="font-playfair text-[#F0E8D8] font-semibold text-sm">{content?.contactName || "Caretaker / Lonavala Host"}</p>
              <p className="text-[10px] text-[#A89880] mt-0.5">Reach out via call or message for anything you need on-site</p>
            </div>

            <a
              href={`https://wa.me/91${(content?.contactPhone || "9209426423").replace(/\D/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#25D366] hover:bg-[#128C7E] text-white px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
            >
              <Phone className="w-4 h-4" />
              WhatsApp Caretaker
            </a>
          </div>

          {/* FOOTER */}
          <div className="pt-6 text-center select-none space-y-1">
            <p className="font-playfair text-[#E8A020] text-[10px] uppercase font-bold tracking-[0.2em]">
              {content?.villaName || "Pyramid Villa"}
            </p>
            <p className="text-[9px] text-[#A89880] font-lato">
              Designed by AuraStays · Lonavala Private Escape
            </p>
          </div>

        </div>
      </div>
    </>
  );
}
