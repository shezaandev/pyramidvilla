import React, { useState, useEffect } from "react";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../../lib/firebase";
import { showToast } from "../../components/Toast";
import { Save, RefreshCw, Plus, Trash2, ArrowUp, ArrowDown, Eye, AlertCircle } from "lucide-react";
import { uploadToCloudinary } from "../../lib/cloudinary";

interface WelcomeSection {
  id: string;
  title: string;
  icon: string;
  content: string;
}

const DEFAULT_SECTIONS: WelcomeSection[] = [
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
    content: "WiFi Network: PyramidVilla_5G\nPassword: [your password here]\nCovers all 4 bedrooms, pool area, and gazebo."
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
    content: "Caretaker: [name] — [phone]\nNearest Hospital: Jupiter Hospital, Lonavala — +91 2114 273 000\nPolice: 100 | Ambulance: 108 | Fire: 101"
  }
];

export function WelcomeBookManager() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Welcome book form fields
  const [villaName, setVillaName] = useState("Pyramid Villa");
  const [tagline, setTagline] = useState("Lonavala's only A-frame pyramid villa");
  const [heroImageUrl, setHeroImageUrl] = useState("");
  const [checkInTime, setCheckInTime] = useState("2:00 PM");
  const [checkOutTime, setCheckOutTime] = useState("11:00 AM");
  const [address, setAddress] = useState("Sadapur, Waksai, Dongargaon, Lonavala – 410401, Maharashtra, India.");
  const [googleMapsUrl, setGoogleMapsUrl] = useState("https://maps.google.com");
  const [wifiName, setWifiName] = useState("PyramidVilla_5G");
  const [wifiPassword, setWifiPassword] = useState("AuraStays@PV5G");
  const [contactName, setContactName] = useState("Caretaker / Lonavala Host");
  const [contactPhone, setContactPhone] = useState("9209426423");

  const [sections, setSections] = useState<WelcomeSection[]>(DEFAULT_SECTIONS);

  useEffect(() => {
    getDoc(doc(db, "welcomeBookContent", "main"))
      .then((snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          if (data.villaName) setVillaName(data.villaName);
          if (data.tagline) setTagline(data.tagline);
          if (data.heroImageUrl) setHeroImageUrl(data.heroImageUrl);
          if (data.checkInTime) setCheckInTime(data.checkInTime);
          if (data.checkOutTime) setCheckOutTime(data.checkOutTime);
          if (data.address) setAddress(data.address);
          if (data.googleMapsUrl) setGoogleMapsUrl(data.googleMapsUrl);
          if (data.wifiName) setWifiName(data.wifiName);
          if (data.wifiPassword) setWifiPassword(data.wifiPassword);
          if (data.contactName) setContactName(data.contactName);
          if (data.contactPhone) setContactPhone(data.contactPhone);
          if (data.sections) setSections(data.sections);
        } else {
          // Document doesn't exist, set defaults immediately to Firestore for smooth initial state
          setDoc(doc(db, "welcomeBookContent", "main"), {
            villaName,
            tagline,
            heroImageUrl,
            checkInTime,
            checkOutTime,
            address,
            googleMapsUrl,
            wifiName,
            wifiPassword,
            contactName,
            contactPhone,
            sections: DEFAULT_SECTIONS,
            updatedAt: serverTimestamp()
          }).catch(e => console.error("Initial write failed", e));
        }
        setLoading(false);
      })
      .catch((err) => {
        handleFirestoreError(err, OperationType.GET, "welcomeBookContent/main");
        setLoading(false);
      });
  }, []);

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const { url } = await uploadToCloudinary(file);
      setHeroImageUrl(url);
      showToast("Welcome book cover image uploaded!");
    } catch (err: any) {
      showToast("Upload failed: " + err.message, "error");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    showToast("Saving welcome book content...", "info");

    try {
      await setDoc(doc(db, "welcomeBookContent", "main"), {
        villaName,
        tagline,
        heroImageUrl,
        checkInTime,
        checkOutTime,
        address,
        googleMapsUrl,
        wifiName,
        wifiPassword,
        contactName,
        contactPhone,
        sections,
        updatedAt: serverTimestamp()
      }, { merge: true });

      showToast("Welcome Book settings successfully saved!");
    } catch (err: any) {
      showToast("Save failed: " + err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const addSection = () => {
    const newSection: WelcomeSection = {
      id: "section_" + Date.now(),
      title: "New Section",
      icon: "✨",
      content: "Enter your welcome section details here."
    };
    setSections([...sections, newSection]);
    showToast("New blank section added!");
  };

  const deleteSection = (id: string) => {
    setSections(sections.filter(s => s.id !== id));
    showToast("Section deleted");
  };

  const updateSectionField = (id: string, field: keyof WelcomeSection, value: string) => {
    setSections(sections.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const moveSection = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sections.length) return;

    const copy = [...sections];
    const temp = copy[index];
    copy[index] = copy[targetIndex];
    copy[targetIndex] = temp;
    setSections(copy);
  };

  const previewWelcomeBook = () => {
    window.open(`${window.location.origin}/welcome/preview`, "_blank");
  };

  if (loading) {
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#C8860A]"></div>
      </div>
    );
  }

  return (
    <div id="welcome-book-manager-root" className="space-y-8 animate-fade-in pb-12">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-cinzel text-2xl font-semibold tracking-wider text-[#F0E8D8] uppercase">
            Digital Welcome Book Manager
          </h2>
          <p className="font-cormorant italic text-base text-[#A89880]">
            Compose digital guidebooks, house rules, WiFi details, and local notes for guests
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={previewWelcomeBook}
            className="bg-[#2E190E] text-[#E8A832] border border-[#C8860A]/40 hover:border-[#C8860A] px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            Admin Preview
          </button>
        </div>
      </div>

      <form onSubmit={handleSaveAll} className="space-y-8 max-w-4xl text-xs font-sans">
        
        {/* CORE DETAILS SECTION */}
        <section className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 space-y-6 shadow-2xl">
          <div className="border-b border-[#5A4A3A]/30 pb-3 flex items-center gap-2">
            <h3 className="font-cinzel text-xs uppercase tracking-widest text-[#E8A832] font-semibold">
              1. Brand & Cover Info
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[#A89880] text-[10px] uppercase font-bold tracking-wider mb-2">
                Villa Name
              </label>
              <input
                type="text"
                value={villaName}
                onChange={(e) => setVillaName(e.target.value)}
                className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A]/60 focus:ring-1 focus:ring-[#C8860A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[#A89880] text-[10px] uppercase font-bold tracking-wider mb-2">
                Welcome Tagline
              </label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A]/60 focus:ring-1 focus:ring-[#C8860A] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[#A89880] text-[10px] uppercase font-bold tracking-wider mb-2">
              Welcome Book Cover Image (Hero Image URL)
            </label>
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <input
                type="text"
                value={heroImageUrl}
                onChange={(e) => setHeroImageUrl(e.target.value)}
                placeholder="https://cloudinary.com/... or upload below"
                className="flex-1 w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A]/60 focus:ring-1 focus:ring-[#C8860A] focus:outline-none"
              />
              <label className="relative cursor-pointer bg-[#2E190E] hover:bg-[#3D2315] text-[#E8A832] border border-[#C8860A]/40 hover:border-[#C8860A] px-4 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all text-center whitespace-nowrap min-w-[150px]">
                {uploading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#C8860A]" />
                    Uploading...
                  </>
                ) : (
                  "Upload New Cover"
                )}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleImageUpload(e.target.files[0]);
                  }}
                  className="hidden"
                />
              </label>
            </div>
            {heroImageUrl && (
              <div className="mt-3">
                <img src={heroImageUrl} alt="Cover Preview" className="h-[120px] rounded-lg object-cover border border-[#5A4A3A]/40" referrerPolicy="no-referrer" />
              </div>
            )}
          </div>
        </section>

        {/* LOGISTICS CARD */}
        <section className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 space-y-6 shadow-2xl">
          <div className="border-b border-[#5A4A3A]/30 pb-3 flex items-center gap-2">
            <h3 className="font-cinzel text-xs uppercase tracking-widest text-[#E8A832] font-semibold">
              2. Timing, Address & Wi-Fi Details
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label className="block text-[#A89880] text-[10px] uppercase font-bold tracking-wider mb-2">
                Standard Check-In Time
              </label>
              <input
                type="text"
                value={checkInTime}
                onChange={(e) => setCheckInTime(e.target.value)}
                className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A]/60 focus:ring-1 focus:ring-[#C8860A] focus:outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[#A89880] text-[10px] uppercase font-bold tracking-wider mb-2">
                Standard Check-Out Time
              </label>
              <input
                type="text"
                value={checkOutTime}
                onChange={(e) => setCheckOutTime(e.target.value)}
                className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A]/60 focus:ring-1 focus:ring-[#C8860A] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[#A89880] text-[10px] uppercase font-bold tracking-wider mb-2">
                Wi-Fi Network Name
              </label>
              <input
                type="text"
                value={wifiName}
                onChange={(e) => setWifiName(e.target.value)}
                className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A]/60 focus:ring-1 focus:ring-[#C8860A] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[#A89880] text-[10px] uppercase font-bold tracking-wider mb-2">
                Wi-Fi Network Password
              </label>
              <input
                type="text"
                value={wifiPassword}
                onChange={(e) => setWifiPassword(e.target.value)}
                className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A]/60 focus:ring-1 focus:ring-[#C8860A] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-[#A89880] text-[10px] uppercase font-bold tracking-wider mb-2">
                Full Address
              </label>
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                rows={2}
                className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A]/60 focus:ring-1 focus:ring-[#C8860A] focus:outline-none resize-none"
              />
            </div>
            <div>
              <label className="block text-[#A89880] text-[10px] uppercase font-bold tracking-wider mb-2">
                Google Maps Location URL
              </label>
              <input
                type="text"
                value={googleMapsUrl}
                onChange={(e) => setGoogleMapsUrl(e.target.value)}
                className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A]/60 focus:ring-1 focus:ring-[#C8860A] focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* HOST CONTACT CARD */}
        <section className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 space-y-6 shadow-2xl">
          <div className="border-b border-[#5A4A3A]/30 pb-3 flex items-center gap-2">
            <h3 className="font-cinzel text-xs uppercase tracking-widest text-[#E8A832] font-semibold">
              3. Caretaker / Contact Information
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[#A89880] text-[10px] uppercase font-bold tracking-wider mb-2">
                Contact Name (e.g., Lead Caretaker)
              </label>
              <input
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A]/60 focus:ring-1 focus:ring-[#C8860A] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[#A89880] text-[10px] uppercase font-bold tracking-wider mb-2">
                Contact WhatsApp/Phone Number (10 digits)
              </label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A]/60 focus:ring-1 focus:ring-[#C8860A] focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* CUSTOM SECTIONS AREA */}
        <section className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 space-y-6 shadow-2xl">
          <div className="border-b border-[#5A4A3A]/30 pb-3 flex justify-between items-center">
            <h3 className="font-cinzel text-xs uppercase tracking-widest text-[#E8A832] font-semibold">
              4. Custom Guidebook Sections
            </h3>
            <button
              type="button"
              onClick={addSection}
              className="bg-[#C8860A] hover:bg-[#A8700A] text-[#111111] px-3 py-1.5 rounded-lg text-[10px] uppercase tracking-wider font-bold flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Section
            </button>
          </div>

          <div className="space-y-4">
            {sections.map((sect, index) => (
              <div
                key={sect.id}
                className="bg-[#090705] border border-[#5A4A3A]/45 p-4 rounded-xl flex flex-col gap-4 relative shadow-md transition-all hover:border-[#C8860A]/40"
              >
                {/* TOOLBAR */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-[#5A4A3A]/20 pb-2">
                  <div className="flex items-center gap-2 overflow-hidden w-full sm:w-auto">
                    <span className="text-sm select-none">{sect.icon}</span>
                    <input
                      type="text"
                      value={sect.title}
                      onChange={(e) => updateSectionField(sect.id, "title", e.target.value)}
                      placeholder="Section Title"
                      className="font-semibold bg-transparent text-[#F0E8D8] text-xs border-b border-transparent focus:border-[#C8860A] focus:outline-none px-1 py-0.5 w-full sm:w-[240px]"
                    />
                  </div>

                  <div className="flex gap-1 items-center self-end sm:self-auto select-none">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveSection(index, "up")}
                      className="p-1 text-[#A89880] hover:text-[#C8860A] disabled:opacity-30 disabled:hover:text-[#A89880] transition-colors cursor-pointer"
                      title="Move Up"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={index === sections.length - 1}
                      onClick={() => moveSection(index, "down")}
                      className="p-1 text-[#A89880] hover:text-[#C8860A] disabled:opacity-30 disabled:hover:text-[#A89880] transition-colors cursor-pointer"
                      title="Move Down"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSection(sect.id)}
                      className="p-1 text-[#ef4444] hover:text-red-400 transition-colors cursor-pointer ml-1"
                      title="Delete Section"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* CONTENT INPUTS */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-[#A89880] text-[10px] uppercase font-semibold tracking-wider mb-1">
                      Emoji
                    </label>
                    <input
                      type="text"
                      maxLength={4}
                      value={sect.icon}
                      onChange={(e) => updateSectionField(sect.id, "icon", e.target.value)}
                      placeholder="🏊"
                      className="w-full text-center bg-[#160E08] text-[#F0E8D8] px-2 py-2 rounded border border-[#5A4A3A]/40 focus:ring-1 focus:ring-[#C8860A] focus:outline-none"
                    />
                  </div>

                  <div className="md:col-span-10">
                    <label className="block text-[#A89880] text-[10px] uppercase font-semibold tracking-wider mb-1">
                      Section Content
                    </label>
                    <textarea
                      value={sect.content}
                      onChange={(e) => updateSectionField(sect.id, "content", e.target.value)}
                      placeholder="Add detailed guide descriptions, bullet points, or list formatting here."
                      rows={4}
                      className="w-full bg-[#160E08] text-[#F0E8D8] px-3 py-2 rounded-lg border border-[#5A4A3A]/40 focus:ring-1 focus:ring-[#C8860A] focus:outline-none resize-y text-xs leading-relaxed"
                    />
                  </div>
                </div>
              </div>
            ))}

            {sections.length === 0 && (
              <div className="text-center py-8 bg-[#090705] rounded-xl border border-[#5A4A3A]/30">
                <AlertCircle className="w-6 h-6 text-[#A89880] mx-auto mb-2 opacity-50" />
                <span className="text-[#A89880] text-2xs block">No guide sections created. Click 'Add Section' above to start compiling.</span>
              </div>
            )}
          </div>
        </section>

        {/* BOTTOM SAVE BAR */}
        <div className="flex justify-end pt-3">
          <button
            type="submit"
            disabled={saving}
            className="bg-[#C8860A] hover:bg-[#A8700A] disabled:opacity-50 text-[#111111] px-6 py-3 rounded-xl font-bold uppercase tracking-wider text-xs flex items-center gap-2 cursor-pointer shadow-lg transition-colors"
          >
            {saving ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-[#111111]" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Digital Welcome Book
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
