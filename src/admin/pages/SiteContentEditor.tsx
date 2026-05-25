import React, { useState, useEffect } from "react";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../../lib/firebase";
import { showToast } from "../../components/Toast";
import { Settings, Save, AlertCircle, RefreshCw, Smartphone, Compass } from "lucide-react";
import { uploadToCloudinary } from "../../lib/cloudinary";

export function SiteContentEditor() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Content form parameters
  const [heroSubheading, setHeroSubheading] = useState("A magnificent A-frame masterpiece situated in the emerald mountains of Lonavala");
  const [aboutText, setAboutText] = useState("Pyramid Villa by AuraStays stands as a stunning 4BHK structure showcasing pristine glass frames, cozy walnut paneling, and an expansive 25x14ft swimming pool directly outside. Perfect for ultimate rest.");
  const [whatsappContact, setWhatsappContact] = useState("+91 9209426423");
  const [instagramHandle, setInstagramHandle] = useState("@aurastays_");
  const [villaLocation, setVillaLocation] = useState("Lonavala, Maharashtra, India");

  // Live image URLs config
  const [heroImageUrl, setHeroImageUrl] = useState("");
  const [aboutImageUrl, setAboutImageUrl] = useState("");
  const [gazeboImageUrl, setGazeboImageUrl] = useState("");
  const [uploadingSection, setUploadingSection] = useState<string | null>(null);

  // Food schedule details
  const [breakfastLine, setBreakfastLine] = useState("One hot tea or coffee served with your primary choice of Aloo Paratha with curd, Bhurji Pav, spiced Poha, or fluffy egg Omelets.");
  const [lunchLine, setLunchLine] = useState("Fragrant rice, freshly cooked chapati/bhakari, with 2 local vegetable curries, or rich home-style Chicken Gravy.");
  const [dinnerLine, setDinnerLine] = useState("A repeat of the comforting lunch menu crafted fresh, or an elaborate celebratory slow-cooked Chicken Biryani.");
  const [snackLine, setSnackLine] = useState("Warm brewed cutting Masala tea or Nescafe coffee served with sweet crisp biscuits next to the pool.");

  useEffect(() => {
    // Load existing content document
    getDoc(doc(db, "siteContent", "main")).then((snapshot) => {
      if (snapshot.exists()) {
        const d = snapshot.data();
        if (d.heroSubheading) setHeroSubheading(d.heroSubheading);
        if (d.aboutText) setAboutText(d.aboutText);
        if (d.whatsappContact) setWhatsappContact(d.whatsappContact);
        if (d.instagramHandle) setInstagramHandle(d.instagramHandle);
        if (d.villaLocation) setVillaLocation(d.villaLocation);

        if (d.breakfastLine) setBreakfastLine(d.breakfastLine);
        if (d.lunchLine) setLunchLine(d.lunchLine);
        if (d.dinnerLine) setDinnerLine(d.dinnerLine);
        if (d.snackLine) setSnackLine(d.snackLine);

        if (d.heroImageUrl) setHeroImageUrl(d.heroImageUrl);
        if (d.aboutImageUrl) setAboutImageUrl(d.aboutImageUrl);
        if (d.gazeboImageUrl) setGazeboImageUrl(d.gazeboImageUrl);
      }
      setLoading(false);
    }).catch(err => {
      handleFirestoreError(err, OperationType.GET, "siteContent/main");
      // Fallback
      setLoading(false);
    });
  }, []);

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    showToast("Syncing site configurations...", "info");

    try {
      await setDoc(doc(db, "siteContent", "main"), {
        heroSubheading,
        aboutText,
        whatsappContact,
        instagramHandle,
        villaLocation,
        breakfastLine,
        lunchLine,
        dinnerLine,
        snackLine,
        heroImageUrl,
        aboutImageUrl,
        gazeboImageUrl,
        updatedAt: serverTimestamp()
      }, { merge: true });

      showToast("Site content successfully synced to Firestore databases!");
    } catch (err: any) {
      showToast("Sync failed: " + err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (
    file: File,
    section: "hero" | "about" | "gazebo",
    setter: (url: string) => void
  ) => {
    setUploadingSection(section);
    try {
      const { url } = await uploadToCloudinary(file);
      setter(url);
      // Auto-save to Firestore immediately
      const fieldName = section === "hero" ? "heroImageUrl"
        : section === "about" ? "aboutImageUrl" : "gazeboImageUrl";
      await setDoc(doc(db, "siteContent", "main"), { [fieldName]: url }, { merge: true });
      showToast("Image updated successfully!");
    } catch (err: any) {
      showToast("Upload failed: " + err.message, "error");
    } finally {
      setUploadingSection(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#C8860A]"></div>
      </div>
    );
  }

  return (
    <div id="site-content-editor-root" className="space-y-8 animate-fade-in pb-12">
      {/* HEADER */}
      <div>
        <h2 className="font-cinzel text-2xl font-semibold tracking-wider text-[#F0E8D8] uppercase">
          Site Content Customizer
        </h2>
        <p className="font-cormorant italic text-base text-[#A89880]">
          Adjust landing highlights, Instagram tags, official contact variables, and daily schedule menus
        </p>
      </div>

      <form onSubmit={handleSaveAll} className="space-y-8 max-w-4xl text-xs font-sans">
        
        {/* WEBSITE IMAGES */}
        <section className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 space-y-6 shadow-2xl">
          <div className="border-b border-[#5A4A3A]/30 pb-3 flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 text-[#C8860A] ${uploadingSection ? "animate-spin" : ""}`} />
            <h3 className="font-cinzel text-xs uppercase tracking-widest text-[#E8A832] font-semibold">
              Website Images
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Hero Background */}
            <div className="bg-[#090705] border border-[#5A4A3A]/30 p-4 rounded-xl flex flex-col justify-between space-y-3">
              <div>
                <span className="block text-[#A89880] text-[10px] uppercase font-bold tracking-wider mb-2">
                  Hero Background Image
                </span>
                {heroImageUrl ? (
                  <img src={heroImageUrl} style={{ height: 120, objectFit: "cover", borderRadius: 8, width: "100%" }} referrerPolicy="no-referrer" />
                ) : (
                  <div className="h-[120px] bg-[#090705] rounded-lg border border-[#5A4A3A]/30 flex items-center justify-center">
                    <span className="text-[#A89880] text-2xs">No Image Set</span>
                  </div>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="relative cursor-pointer bg-[#2E190E] hover:bg-[#3D2315] text-[#E8A832] border border-[#C8860A]/40 hover:border-[#C8860A] px-3 py-2 rounded-lg text-[10px] font-sans font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all w-full text-center">
                  {uploadingSection === "hero" ? (
                    <>
                      <RefreshCw className="w-3 h-3 animate-spin text-[#C8860A]" />
                      Uploading...
                    </>
                  ) : (
                    "Choose New Image"
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingSection !== null}
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        handleImageUpload(e.target.files[0], "hero", setHeroImageUrl);
                      }
                    }}
                    className="hidden"
                  />
                </label>
                {heroImageUrl && (
                  <p className="text-[9px] font-mono text-[#A89880]/60 break-all select-all truncate" title={heroImageUrl}>
                    {heroImageUrl}
                  </p>
                )}
              </div>
            </div>

            {/* About Portrait */}
            <div className="bg-[#090705] border border-[#5A4A3A]/30 p-4 rounded-xl flex flex-col justify-between space-y-3">
              <div>
                <span className="block text-[#A89880] text-[10px] uppercase font-bold tracking-wider mb-2">
                  About Section Portrait
                </span>
                {aboutImageUrl ? (
                  <img src={aboutImageUrl} style={{ height: 120, objectFit: "cover", borderRadius: 8, width: "100%" }} referrerPolicy="no-referrer" />
                ) : (
                  <div className="h-[120px] bg-[#090705] rounded-lg border border-[#5A4A3A]/30 flex items-center justify-center">
                    <span className="text-[#A89880] text-2xs">No Image Set</span>
                  </div>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="relative cursor-pointer bg-[#2E190E] hover:bg-[#3D2315] text-[#E8A832] border border-[#C8860A]/40 hover:border-[#C8860A] px-3 py-2 rounded-lg text-[10px] font-sans font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all w-full text-center">
                  {uploadingSection === "about" ? (
                    <>
                      <RefreshCw className="w-3 h-3 animate-spin text-[#C8860A]" />
                      Uploading...
                    </>
                  ) : (
                    "Choose New Image"
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingSection !== null}
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        handleImageUpload(e.target.files[0], "about", setAboutImageUrl);
                      }
                    }}
                    className="hidden"
                  />
                </label>
                {aboutImageUrl && (
                  <p className="text-[9px] font-mono text-[#A89880]/60 break-all select-all truncate" title={aboutImageUrl}>
                    {aboutImageUrl}
                  </p>
                )}
              </div>
            </div>

            {/* Gazebo/Dining */}
            <div className="bg-[#090705] border border-[#5A4A3A]/30 p-4 rounded-xl flex flex-col justify-between space-y-3">
              <div>
                <span className="block text-[#A89880] text-[10px] uppercase font-bold tracking-wider mb-2">
                  Dining / Gazebo Image
                </span>
                {gazeboImageUrl ? (
                  <img src={gazeboImageUrl} style={{ height: 120, objectFit: "cover", borderRadius: 8, width: "100%" }} referrerPolicy="no-referrer" />
                ) : (
                  <div className="h-[120px] bg-[#090705] rounded-lg border border-[#5A4A3A]/30 flex items-center justify-center">
                    <span className="text-[#A89880] text-2xs">No Image Set</span>
                  </div>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="relative cursor-pointer bg-[#2E190E] hover:bg-[#3D2315] text-[#E8A832] border border-[#C8860A]/40 hover:border-[#C8860A] px-3 py-2 rounded-lg text-[10px] font-sans font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all w-full text-center">
                  {uploadingSection === "gazebo" ? (
                    <>
                      <RefreshCw className="w-3 h-3 animate-spin text-[#C8860A]" />
                      Uploading...
                    </>
                  ) : (
                    "Choose New Image"
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingSection !== null}
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        handleImageUpload(e.target.files[0], "gazebo", setGazeboImageUrl);
                      }
                    }}
                    className="hidden"
                  />
                </label>
                {gazeboImageUrl && (
                  <p className="text-[9px] font-mono text-[#A89880]/60 break-all select-all truncate" title={gazeboImageUrl}>
                    {gazeboImageUrl}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* HERO AND BRANDING MODULES */}
        <section className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 space-y-6 shadow-2xl">
          <div className="border-b border-[#5A4A3A]/30 pb-3 flex items-center gap-2">
            <Compass className="w-4 h-4 text-[#C8860A]" />
            <h3 className="font-cinzel text-xs uppercase tracking-widest text-[#E8A832] font-semibold">
              Landing Page & Co-ordinates
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[#A89880] mb-1.5 uppercase font-bold">Contact Phone / WhatsApp</label>
              <input
                type="text"
                value={whatsappContact}
                onChange={(e) => setWhatsappContact(e.target.value)}
                required
                className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A] focus:border-[#C8860A] focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-[#A89880] mb-1.5 uppercase font-bold">Instagram Handle</label>
              <input
                type="text"
                value={instagramHandle}
                onChange={(e) => setInstagramHandle(e.target.value)}
                required
                className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A] focus:border-[#C8860A] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[#A89880] mb-1.5 uppercase font-bold">Hero Subheading Statement</label>
            <input
              type="text"
              value={heroSubheading}
              onChange={(e) => setHeroSubheading(e.target.value)}
              required
              className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A] focus:border-[#C8860A] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[#A89880] mb-1.5 uppercase font-bold">Villa Geographic Location</label>
            <input
              type="text"
              value={villaLocation}
              onChange={(e) => setVillaLocation(e.target.value)}
              required
              className="w-full bg-[#090705] text-[#F0E8D8] px-3.5 py-2.5 rounded-lg border border-[#5A4A3A] focus:border-[#C8860A] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[#A89880] mb-1.5 uppercase font-bold">"About Villa" Narrative Block</label>
            <textarea
              value={aboutText}
              onChange={(e) => setAboutText(e.target.value)}
              required
              rows={4}
              className="w-full bg-[#090705] text-[#F0E8D8] p-3 rounded-lg border border-[#5A4A3A] focus:border-[#C8860A] focus:outline-none leading-relaxed"
            />
          </div>
        </section>

        {/* CATERING SCHEDULES MODULE */}
        <section className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 space-y-6 shadow-2xl">
          <div className="border-b border-[#5A4A3A]/30 pb-3 flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#C8860A]" />
            <h3 className="font-cinzel text-xs uppercase tracking-widest text-[#E8A832] font-semibold">
              On-Demand Culinary Schedules
            </h3>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-[#A89880] mb-1.5 uppercase font-bold">Complementary Breakfast (9:00 - 10:00 AM)</label>
              <textarea
                value={breakfastLine}
                onChange={(e) => setBreakfastLine(e.target.value)}
                required
                rows={2}
                className="w-full bg-[#090705] text-[#F0E8D8] p-3 border border-[#5A4A3A] rounded-lg focus:border-[#C8860A] focus:outline-none leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-[#A89880] mb-1.5 uppercase font-bold">Traditional Lunch (2:00 - 3:00 PM)</label>
              <textarea
                value={lunchLine}
                onChange={(e) => setLunchLine(e.target.value)}
                required
                rows={2}
                className="w-full bg-[#090705] text-[#F0E8D8] p-3 border border-[#5A4A3A] rounded-lg focus:border-[#C8860A] focus:outline-none leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-[#A89880] mb-1.5 uppercase font-bold">Cozy Evening snacks (5:30 - 6:30 PM)</label>
              <textarea
                value={snackLine}
                onChange={(e) => setSnackLine(e.target.value)}
                required
                rows={2}
                className="w-full bg-[#090705] text-[#F0E8D8] p-3 border border-[#5A4A3A] rounded-lg focus:border-[#C8860A] focus:outline-none leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-[#A89880] mb-1.5 uppercase font-bold">Celebratory slow-cooked Dinner (8:30 - 9:30 PM)</label>
              <textarea
                value={dinnerLine}
                onChange={(e) => setDinnerLine(e.target.value)}
                required
                rows={2}
                className="w-full bg-[#090705] text-[#F0E8D8] p-3 border border-[#5A4A3A] rounded-lg focus:border-[#C8860A] focus:outline-none leading-relaxed"
              />
            </div>
          </div>
        </section>

        {/* SUBMISSION FOOTER ACTION */}
        <div className="flex justify-end gap-3 bg-[#221409]/40 p-4 border border-[#C8860A]/30 rounded-xl items-center">
          <div className="text-[11px] text-[#A89880] leading-tight mr-4 flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Updates will show globally across the website immediately upon save sync.</span>
          </div>
          
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 bg-[#7A1C1C] hover:bg-[#A82828] text-[#F0E8D8] border border-[#5A4A3A] px-6 py-3.5 rounded-lg text-xs uppercase tracking-widest font-bold transition-all shadow-md disabled:opacity-40"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "Deploying Configuration..." : "Apply Configurations"}</span>
          </button>
        </div>

      </form>
    </div>
  );
}
export default SiteContentEditor;
