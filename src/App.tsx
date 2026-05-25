import { useState, useEffect, FormEvent } from 'react';
import { 
  Menu, 
  X, 
  Phone, 
  Instagram, 
  ChevronDown, 
  ChevronUp, 
  Check, 
  Plus, 
  ChevronLeft, 
  ChevronRight, 
  Calendar, 
  Users, 
  Heart,
  MapPin,
  Star,
  Award
} from 'lucide-react';
import { ScrollReveal, StaggerReveal } from './components/ScrollReveal';
import { 
  ROOMS, 
  ATTRACTIONS, 
  TESTIMONIALS, 
  AMENITIES, 
  GAME_AMENITIES, 
  GALLERY_IMAGES, 
  FOOD_SCHEDULE,
  HERO_IMAGE,
  PORTRAIT_ABOUT_IMAGE,
  GAZEBO_DINING_IMAGE
} from './data';
import { InquiryFormInput } from './types';

// Routing & Full-Stack integrations
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { db } from './lib/firebase';
import { collection, setDoc, getDocs, query, orderBy, serverTimestamp, doc, getDoc, onSnapshot } from 'firebase/firestore';

// Admin modules
import { AdminLogin } from './admin/AdminLogin';
import { AdminLayout } from './admin/AdminLayout';
import { Dashboard } from './admin/pages/Dashboard';
import { InquiryManager } from './admin/pages/InquiryManager';
import { AvailabilityCalendar } from './admin/pages/AvailabilityCalendar';
import { PricingManager } from './admin/pages/PricingManager';
import { GalleryManager } from './admin/pages/GalleryManager';
import { RoomsEditor } from './admin/pages/RoomsEditor';
import { AmenitiesEditor } from './admin/pages/AmenitiesEditor';
import { TestimonialsEditor } from './admin/pages/TestimonialsEditor';
import { SiteContentEditor } from './admin/pages/SiteContentEditor';
import { AnalyticsDashboard } from './admin/pages/AnalyticsDashboard';
import { BillingManager } from './admin/pages/BillingManager';
import { WelcomeBookManager } from './admin/pages/WelcomeBookManager';
import { WelcomeBook } from './WelcomeBook';

const getSpanClass = (span: string | undefined): string => {
  if (!span || span === "default" || span === "") return "";
  if (span === "grid-span-1") return "col-span-1";
  if (span === "grid-span-2") return "col-span-2";
  if (span === "grid-span-full" || span === "col-span-full") return "col-span-full";
  return span;
};

export function PublicWebsite() {
  // Navigation scrolling state
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Gallery lightbox state
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Accordion state
  const [openRule, setOpenRule] = useState<string | null>(null);

  // Booking Form State
  const [formData, setFormData] = useState<InquiryFormInput>({
    name: '',
    phone: '',
    checkIn: '',
    checkOut: '',
    guests: 2,
    occasion: 'Family Trip',
    specialRequests: ''
  });
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [calculatedNights, setCalculatedNights] = useState<number>(0);

  // Live pricing & date availability states
  const [pricingSettings, setPricingSettings] = useState<{ showPricingToUsers: boolean }>({ showPricingToUsers: true });
  const [pricingRules, setPricingRules] = useState<any[]>([]);
  const [blockedDatesList, setBlockedDatesList] = useState<Record<string, boolean>>({});

  // Dynamic Live content state hooks
  const [liveRooms, setLiveRooms] = useState(ROOMS);
  const [liveAmenities, setLiveAmenities] = useState(AMENITIES);
  const [liveGallery, setLiveGallery] = useState(GALLERY_IMAGES);
  const [liveTestimonials, setLiveTestimonials] = useState(TESTIMONIALS);

  // Dynamic branding text elements
  const [liveHeroSub, setLiveHeroSub] = useState("Lonavala's only A-frame pyramid villa. 4 bedrooms, private pool, and a boutique design stay you'll never stop talking about.");
  const [liveAboutText, setLiveAboutText] = useState("Pyramid Villa is not a villa you describe — it's a villa you show people on your phone. The dramatic A-frame structure rises from the landscape with the confidence of something built to be remembered. Inside, every wall and ceiling is wrapped in exquisite, rich dark walnut wood paneling, every floor is meticulously laid in premium white marble, and every room is lit by warm glowing Edison bulbs hanging on raw braided rope cords.");
  const [liveWhatsapp, setLiveWhatsapp] = useState("+91 9209426423");
  const [liveInstagram, setLiveInstagram] = useState("@aurastays_");
  const [liveLocation, setLiveLocation] = useState("Sadapur, Waksai, Dongargaon, Lonavala – 410401, Maharashtra, India.");
  const [liveFood, setLiveFood] = useState(FOOD_SCHEDULE);

  const [liveHeroImage, setLiveHeroImage] = useState(HERO_IMAGE);
  const [liveAboutImage, setLiveAboutImage] = useState(PORTRAIT_ABOUT_IMAGE);
  const [liveGazeboImage, setLiveGazeboImage] = useState(GAZEBO_DINING_IMAGE);

  // 1. Real-time Listeners for public pricing, settings and blocked dates
  useEffect(() => {
    const unsubPricing = onSnapshot(collection(db, "pricing"), (snapshot) => {
      const list: any[] = [];
      snapshot.docs.forEach((doc) => {
        const data = doc.data();
        if (doc.id === "settings") {
          setPricingSettings(data as any);
        } else if (["weekday", "friday", "weekend"].includes(doc.id)) {
          list.push({ id: doc.id, ...data });
        }
      });
      setPricingRules(list);
    }, (error) => {
      console.warn("Pricing listener failed, using static fallbacks:", error);
    });

    const unsubBlocked = onSnapshot(collection(db, "blockedDates"), (snapshot) => {
      const obj: Record<string, boolean> = {};
      snapshot.docs.forEach((doc) => {
        const d = doc.data().date;
        if (d) {
          obj[d] = true;
        }
      });
      setBlockedDatesList(obj);
    }, (error) => {
      console.warn("Blocked dates listener failed:", error);
    });

    return () => {
      unsubPricing();
      unsubBlocked();
    };
  }, []);

  const isSelectedRangeAvailable = () => {
    if (!formData.checkIn || !formData.checkOut) return true;
    const start = new Date(formData.checkIn);
    const end = new Date(formData.checkOut);
    const cur = new Date(start);
    while (cur < end) {
      const dStr = cur.toISOString().split("T")[0];
      if (blockedDatesList[dStr]) {
        return false;
      }
      cur.setDate(cur.getDate() + 1);
    }
    return true;
  };

  const calculatePublicPrice = () => {
    if (!formData.checkIn || !formData.checkOut || calculatedNights <= 0) return 0;
    const start = new Date(formData.checkIn);
    const end = new Date(formData.checkOut);
    
    const weekdayRule = pricingRules.find(r => r.id === "weekday") || { basePrice: 8000, baseGuestCount: 10, extraGuestPrice: 1000, isActive: true };
    const fridayRule = pricingRules.find(r => r.id === "friday") || { basePrice: 12000, baseGuestCount: 10, extraGuestPrice: 1000, isActive: true };
    const weekendRule = pricingRules.find(r => r.id === "weekend") || { basePrice: 15000, baseGuestCount: 10, extraGuestPrice: 1000, isActive: true };

    let total = 0;
    const cur = new Date(start);
    while (cur < end) {
      const day = cur.getDay(); // 0 = Sun, 1 = Mon...
      let rule = weekdayRule;
      if (day === 5) rule = fridayRule;
      else if (day === 6 || day === 0) rule = weekendRule;

      if (rule.isActive) {
        total += rule.basePrice;
        if (formData.guests > rule.baseGuestCount) {
          total += (formData.guests - rule.baseGuestCount) * rule.extraGuestPrice;
        }
      } else {
        total += 8000; // standard weekday fallback
      }
      cur.setDate(cur.getDate() + 1);
    }
    return total;
  };

  useEffect(() => {
    // 1. Fetch Rooms from Firestore
    getDocs(query(collection(db, "rooms"), orderBy("order", "asc")))
      .then((snapshot) => {
        if (!snapshot.empty) {
          const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];
          setLiveRooms(list);
        }
      })
      .catch((err) => console.warn("Failed fetching live rooms, using fallback static: ", err));

    // 2. Fetch Amenities from Firestore
    getDocs(collection(db, "amenities"))
      .then((snapshot) => {
        if (!snapshot.empty) {
          const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];
          setLiveAmenities(list);
        }
      })
      .catch((err) => console.warn("Failed fetching live amenities, using fallback static: ", err));

    // 3. Fetch Gallery items from Firestore
    getDocs(query(collection(db, "gallery"), orderBy("order", "asc")))
      .then((snapshot) => {
        if (!snapshot.empty) {
          const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];
          setLiveGallery(list);
        }
      })
      .catch((err) => console.warn("Failed fetching live gallery images, using fallback static: ", err));

    // 4. Fetch Testimonials from Firestore
    getDocs(collection(db, "testimonials"))
      .then((snapshot) => {
        if (!snapshot.empty) {
          const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];
          setLiveTestimonials(list);
        }
      })
      .catch((err) => console.warn("Failed fetching live testimonials, using fallback static: ", err));

    // 5. Fetch Custom site configuration text values
    getDoc(doc(db, "siteContent", "main"))
      .then((snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          if (data.heroSubheading) setLiveHeroSub(data.heroSubheading);
          if (data.aboutText) setLiveAboutText(data.aboutText);
          if (data.whatsappContact) setLiveWhatsapp(data.whatsappContact);
          if (data.instagramHandle) setLiveInstagram(data.instagramHandle);
          if (data.villaLocation) setLiveLocation(data.villaLocation);
          if (data.heroImageUrl) setLiveHeroImage(data.heroImageUrl);
          if (data.aboutImageUrl) setLiveAboutImage(data.aboutImageUrl);
          if (data.gazeboImageUrl) setLiveGazeboImage(data.gazeboImageUrl);

          const updatedFood = [
            { meal: "Morning Breakfast", time: "9:00 AM - 10:00 AM", desc: data.breakfastLine || FOOD_SCHEDULE[0].desc },
            { meal: "Maharashtrian Lunch", time: "2:00 PM - 3:00 PM", desc: data.lunchLine || FOOD_SCHEDULE[1].desc },
            { meal: "Poolside Snacks", time: "5:30 PM - 6:30 PM", desc: data.snackLine || FOOD_SCHEDULE[2].desc },
            { meal: "Slow-Cooked Dinner", time: "8:30 PM - 9:30 PM", desc: data.dinnerLine || FOOD_SCHEDULE[3].desc },
          ];
          setLiveFood(updatedFood);
        }
      })
      .catch((err) => console.warn("Failed fetching custom site content config, using fallback static: ", err));
  }, []);

  // Listen to scrolls to adjust navigation background
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 80) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Keyboard controls for lightbox
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (lightboxIndex === null) return;
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') handleNextImage();
      if (e.key === 'ArrowLeft') handlePrevImage();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex]);

  // Handle date night calculations on form change
  useEffect(() => {
    if (formData.checkIn && formData.checkOut) {
      const d1 = new Date(formData.checkIn);
      const d2 = new Date(formData.checkOut);
      const diffTime = d2.getTime() - d1.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      setCalculatedNights(diffDays > 0 ? diffDays : 0);
    } else {
      setCalculatedNights(0);
    }
  }, [formData.checkIn, formData.checkOut]);

  // Gallery slider logic
  const handleNextImage = () => {
    if (lightboxIndex === null) return;
    setLightboxIndex((prev) => (prev !== null && prev < liveGallery.length - 1 ? prev + 1 : 0));
  };

  const handlePrevImage = () => {
    if (lightboxIndex === null) return;
    setLightboxIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : liveGallery.length - 1));
  };

  // Accordion toggle
  const toggleRule = (id: string) => {
    setOpenRule((prev) => (prev === id ? null : id));
  };

  // Scroll to element target helper
  const scrollToSection = (id: string) => {
    const ele = document.getElementById(id);
    if (ele) {
      ele.scrollIntoView({ behavior: 'smooth' });
      setMobileMenuOpen(false);
    }
  };

  // Booking submit to simulation & prefilled Whatsapp flow
  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone || !formData.checkIn || !formData.checkOut) {
      alert("Please fill in the required fields (Name, Phone, and Dates).");
      return;
    }
    
    try {
      const inquiryId = `inq_${Date.now()}`;
      await setDoc(doc(db, "inquiries", inquiryId), {
        name: formData.name,
        phone: formData.phone,
        checkIn: formData.checkIn,
        checkOut: formData.checkOut,
        nights: calculatedNights,
        guests: Number(formData.guests),
        occasion: formData.occasion,
        specialRequests: formData.specialRequests || "",
        status: "new",
        createdAt: serverTimestamp()
      });
      setFormSubmitted(true);
    } catch (err: any) {
      console.error("Firestore inquiry submit failed: ", err);
      alert("Sorry, we couldn't save your inquiry. Please try WhatsApp directly or refresh and try again.\n\nError: " + (err?.message || "Unknown error"));
    }
  };

  // Launch prefilled checkout WhatsApp message
  const launchWhatsAppCheckout = () => {
    let priceSnippet = "";
    if (pricingSettings.showPricingToUsers && calculatedNights > 0) {
      priceSnippet = `\n💰 Estimated Rate Quote: ₹${calculatePublicPrice().toLocaleString("en-IN")}`;
    }

    const textMessage = 
`Hi AuraStays! I've just submitted a booking inquiry for Pyramid Villa, Lonavala. Here are my details:

🏨 Property: Pyramid Villa, Lonavala
👤 Name: ${formData.name}
📱 Phone: ${formData.phone}
📅 Check-in: ${formData.checkIn}
📅 Check-out: ${formData.checkOut}
🌙 Duration: ${calculatedNights} Night(s)${priceSnippet}
👥 Guests: ${formData.guests}
🎉 Occasion: ${formData.occasion}
📝 Special Requests: ${formData.specialRequests || 'None'}

Kindly confirm availability and share the pricing. Thank you!`;

    const cleanNum = liveWhatsapp.replace(/\+/g, "").replace(/\s/g, "");
    const encodedText = encodeURIComponent(textMessage);
    window.open(`https://wa.me/${cleanNum}?text=${encodedText}`, '_blank');
  };

  return (
    <div id="pyramid-app" className="min-h-screen bg-void text-cream font-sans relative selection:bg-maroon selection:text-cream">
      
      {/* SECTION 1 — STICKY NAVIGATION BAR */}
      <header 
        id="navbar"
        className={`fixed top-0 left-0 w-full z-50 transition-all duration-500 py-4 px-6 md:px-12 flex items-center justify-between ${
          scrolled 
            ? 'bg-void/92 backdrop-blur-md border-b border-brand-amber/20 shadow-lg' 
            : 'bg-transparent border-b border-transparent'
        }`}
      >
        {/* Brand stack logo */}
        <div 
          id="nav-logo" 
          onClick={() => scrollToSection('hero')} 
          className="cursor-pointer group flex flex-col justify-center select-none"
        >
          <span className="font-label tracking-[0.25em] text-base md:text-lg text-cream font-bold group-hover:text-brand-amber transition-colors duration-300">
            PYRAMID VILLA
          </span>
          <span className="font-subheading italic text-xs text-brand-amber-soft tracking-wider transition-all duration-300 group-hover:pl-1">
            by AuraStays
          </span>
        </div>

        {/* Desktop nav links */}
        <nav id="desktop-nav-links" className="hidden lg:flex items-center space-x-8">
          {[
            { label: 'ABOUT', target: 'about' },
            { label: 'ROOMS', target: 'rooms' },
            { label: 'AMENITIES', target: 'amenities' },
            { label: 'GALLERY', target: 'gallery' },
            { label: 'DINING', target: 'dining' },
            { label: 'NEARBY', target: 'nearby' }
          ].map((link) => (
            <button
              key={link.label}
              id={`nav-link-${link.label.toLowerCase()}`}
              onClick={() => scrollToSection(link.target)}
              className="font-label text-xs tracking-[0.2em] text-cream-muted hover:text-brand-amber transition-colors duration-300 relative py-1 group"
            >
              {link.label}
              <span className="absolute bottom-0 left-0 w-0 h-[1px] bg-brand-amber transition-all duration-300 group-hover:w-full"></span>
            </button>
          ))}
          <button
            id="nav-link-book"
            onClick={() => scrollToSection('booking')}
            className="font-label text-xs tracking-[0.2em] text-cream hover:text-brand-amber transition-colors duration-300 relative py-1 group"
          >
            BOOK NOW
            <span className="absolute bottom-0 left-0 w-0 h-[1px] bg-brand-amber transition-all duration-300 group-hover:w-full"></span>
          </button>
        </nav>

        {/* Header Rightside actions */}
        <div id="nav-actions" className="hidden sm:flex items-center space-x-4">
          <a
            id="nav-wa-icon-link"
            href={`https://wa.me/${liveWhatsapp.replace(/\+/g, "").replace(/\s/g, "")}`}
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
            className="w-11 h-11 rounded-full bg-[#1BD741] hover:bg-[#15af34] flex items-center justify-center shadow-md transition-transform duration-300 hover:scale-105"
            title="Chat on WhatsApp"
          >
            <Phone className="w-5 h-5 text-white fill-white" />
          </a>
          <button
            id="nav-action-book-btn"
            onClick={() => scrollToSection('booking')}
            className="font-label text-xs tracking-widest bg-maroon uppercase text-cream py-3 px-6 hover:bg-maroon-light transition-colors duration-300 font-bold hover-shimmer cursor-pointer shadow-md"
          >
            BOOK STAY
          </button>
        </div>

        {/* Mobile Hamburger toggle button */}
        <button
          id="mobile-nav-hamburger"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="lg:hidden w-11 h-11 flex items-center justify-center text-brand-amber select-none focus:outline-none"
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X className="w-8 h-8" /> : <Menu className="w-8 h-8" />}
        </button>
      </header>

      {/* MOBILE FULL-SCREEN MENU OVERLAY */}
      <div
        id="mobile-nav-overlay"
        className={`fixed inset-0 bg-void z-40 transition-all duration-500 ease-in-out flex flex-col justify-center items-center ${
          mobileMenuOpen 
            ? 'opacity-100 pointer-events-auto translate-y-0' 
            : 'opacity-0 pointer-events-none -translate-y-4'
        }`}
      >
        <div className="flex flex-col space-y-6 text-center">
          {[
            { label: 'ABOUT', target: 'about' },
            { label: 'ROOMS', target: 'rooms' },
            { label: 'AMENITIES', target: 'amenities' },
            { label: 'GALLERY', target: 'gallery' },
            { label: 'DINING', target: 'dining' },
            { label: 'NEARBY', target: 'nearby' },
            { label: 'BOOK NOW', target: 'booking' }
          ].map((link, idx) => (
            <button
              key={link.label}
              id={`mobile-nav-link-${idx}`}
              onClick={() => scrollToSection(link.target)}
              className="font-subheading italic text-3xl text-cream-muted hover:text-brand-amber transition-colors duration-300 py-2 block"
              style={{ transitionDelay: `${idx * 75}ms` }}
            >
              {link.label}
            </button>
          ))}
          <div className="pt-8 flex flex-col items-center space-y-4">
            <a
              id="mobile-nav-whatsapp"
              href={`https://wa.me/${liveWhatsapp.replace(/\+/g, "").replace(/\s/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
              className="flex items-center space-x-3 bg-[#1BD741] py-3 px-8 rounded-full text-white font-bold transition-all hover:bg-[#15af34]"
            >
              <Phone className="w-5 h-5 fill-white" />
              <span>BOOK VIA WHATSAPP</span>
            </a>
            <p className="font-label text-xs text-cream-muted tracking-widest uppercase">
              {liveWhatsapp}
            </p>
          </div>
        </div>
      </div>


      {/* SECTION 2 — HERO (Full Viewport) */}
      <section 
        id="hero"
        className="relative h-screen w-full overflow-hidden flex items-end pb-16 md:pb-24"
      >
        {/* Night pyramid Ken Burns background */}
        <div id="hero-image-container" className="absolute inset-0 z-0 overflow-hidden">
          <img
            id="hero-bg-img"
            src={liveHeroImage}
            alt="Pyramid Villa by AuraStays at Night"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover animate-ken-burns scale-105"
          />
          {/* Heavy gradient cinematic transition */}
          <div 
            id="hero-overlay"
            className="absolute inset-0 bg-gradient-to-t from-[#090705] via-[#090705]/45 to-transparent"
          />
        </div>

        {/* Content stacked in bottom third of viewport */}
        <div id="hero-content-wrapper" className="relative z-10 w-full max-w-7xl mx-auto px-6 md:px-12 text-center md:text-left">
          <div className="max-w-4xl">
            {/* Top small label */}
            <p 
              id="hero-label"
              className="font-label text-xs tracking-[0.45em] text-brand-amber uppercase font-semibold mb-3 select-none"
            >
              LONAVALA, MAHARASHTRA
            </p>

            {/* Main Title heading with critical period */}
            <h1 
              id="hero-main-title"
              className="font-display text-4xl sm:text-6xl md:text-8xl text-cream font-bold leading-tight tracking-tight mb-4"
            >
              Stay Inside a Pyramid<span className="text-maroon">.</span>
            </h1>

            {/* Subline Whisper description */}
            <p 
              id="hero-subline"
              className="font-subheading italic text-lg sm:text-2xl text-cream-muted leading-relaxed font-light mb-8 max-w-3xl"
            >
              {liveHeroSub}
            </p>

            {/* Two CTA buttons side-by-side */}
            <div id="hero-ctas" className="flex flex-col sm:flex-row items-center gap-4 mb-10 justify-center md:justify-start">
              <button
                id="hero-cta-book"
                onClick={() => scrollToSection('booking')}
                className="w-full sm:w-auto font-label text-xs tracking-[0.25em] font-bold bg-maroon hover:bg-maroon-light text-cream py-4 px-8 border border-transparent shadow shadow-black transition-colors duration-300 hover-shimmer uppercase cursor-pointer"
              >
                BOOK YOUR STAY
              </button>
              <button
                id="hero-cta-explore"
                onClick={() => scrollToSection('about')}
                className="w-full sm:w-auto font-label text-xs tracking-[0.25em] font-bold bg-transparent hover:bg-maroon text-cream py-4 px-8 border border-cream/30 hover:border-transparent transition-all duration-300 uppercase cursor-pointer"
              >
                EXPLORE THE VILLA
              </button>
            </div>

            {/* Horizontal stats strip */}
            <div 
              id="hero-stats-row" 
              className="grid grid-cols-2 sm:flex sm:items-center gap-3 sm:gap-6 pt-6 border-t border-cream-faint/30 justify-center md:justify-start"
            >
              {[
                "4 Bedrooms",
                "Private Pool",
                "Pet Friendly",
                "Up to 14 Guests"
              ].map((stat, sIdx) => (
                <div key={sIdx} className="flex items-center space-x-2 justify-center md:justify-start">
                  {sIdx > 0 && (
                    <span className="hidden sm:inline-block text-brand-amber font-serif text-sm">♦</span>
                  )}
                  <span className="font-label text-2xs md:text-xs tracking-[0.15em] text-brand-amber-soft font-semibold uppercase">
                    {stat}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Scroll down animated indicator */}
        <div 
          id="hero-scroll-indicator"
          onClick={() => scrollToSection('about')}
          className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex flex-col items-center cursor-pointer select-none group z-10 hidden md:flex"
        >
          <div className="w-[1px] h-10 bg-brand-amber/30 relative overflow-hidden">
            <span className="absolute top-0 left-0 w-full h-1/2 bg-brand-amber animate-bounce"></span>
          </div>
          <span className="font-label text-[9px] tracking-[0.3em] text-brand-amber mt-2 uppercase transition-all group-hover:text-cream">
            SCROLL
          </span>
        </div>
      </section>


      {/* SECTION 3 — BRAND STATEMENT STRIP */}
      <section 
        id="brand-statement"
        className="relative bg-surface py-20 px-6 md:px-12 z-10 border-y border-brand-amber/10 overflow-hidden wood-grain-overlay"
      >
        <div className="max-w-4xl mx-auto text-center relative pt-12 pb-8">
          {/* Large decorative absolute quote icon in amber */}
          <span className="absolute top-0 left-1/2 transform -translate-x-1/2 font-display text-[150px] leading-0 text-brand-amber/10 select-none">
            “
          </span>

          <ScrollReveal delayMs={100}>
            <blockquote className="font-subheading italic text-2xl sm:text-4xl text-cream leading-relaxed font-light mb-8 relative z-10">
              "Not just a villa. A building that makes you stop and stare — then never want to leave."
            </blockquote>
          </ScrollReveal>

          <center>
            <div className="w-16 h-[1px] bg-brand-amber/40 my-8"></div>
          </center>

          {/* Three equally spaced technical detail columns */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left mt-8">
            <ScrollReveal className="flex flex-col" delayMs={150}>
              <span className="font-label text-xs tracking-widest text-brand-amber font-bold mb-2 uppercase">
                THE ARCHITECTURE
              </span>
              <p className="font-sans text-sm text-cream-muted leading-relaxed font-light">
                India's only A-frame pyramid villa rental. A magnificent dark structure so visually distinctive that it photographs itself from any angle.
              </p>
            </ScrollReveal>

            <ScrollReveal className="flex flex-col" delayMs={300}>
              <span className="font-label text-xs tracking-widest text-brand-amber font-bold mb-2 uppercase">
                THE INTERIORS
              </span>
              <p className="font-sans text-sm text-cream-muted leading-relaxed font-light">
                Floor-to-ceiling walnut wood paneling, luxury white marble floor grids, and rich crimson velvet furniture accents. Genuinely warm.
              </p>
            </ScrollReveal>

            <ScrollReveal className="flex flex-col" delayMs={450}>
              <span className="font-label text-xs tracking-widest text-brand-amber font-bold mb-2 uppercase">
                THE EXPERIENCE
              </span>
              <p className="font-sans text-sm text-cream-muted leading-relaxed font-light">
                A gorgeous private pool, complete outdoor gazebo dining pavilion, multi-sport game setup, and stargazing deck for group celebrations.
              </p>
            </ScrollReveal>
          </div>
        </div>
      </section>


      {/* SECTION 4 — THE VILLA (About Section) */}
      <section 
        id="about" 
        className="bg-void py-24 px-6 md:px-12 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center"
      >
        {/* Left Column Portrait Daytime Photo with Palms */}
        <div id="about-image-column" className="col-span-1 lg:col-span-6 relative group overflow-hidden">
          <div className="relative aspect-[3/4] w-full overflow-hidden block">
            <img
              id="about-portrait-img"
              src={liveAboutImage}
              alt="Pyramid Villa beautiful daytime sunset look in Lonavala forest"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
            {/* Elegant vignette overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-void/80 via-transparent to-transparent"></div>
          </div>
          {/* Floating brand gold emblem panel */}
          <div className="absolute bottom-6 left-6 bg-surface/90 border border-brand-amber/30 p-4 md:p-6 shadow-xl backdrop-blur-md hidden sm:block">
            <p className="font-label text-xs tracking-widest text-brand-amber mb-1 uppercase font-bold">
              ESTABLISHED IN LONAVALA
            </p>
            <p className="font-subheading italic text-sm text-cream-muted">
              Created for luxury travelers.
            </p>
          </div>
        </div>

        {/* Right Column Content block */}
        <div id="about-text-column" className="col-span-1 lg:col-span-6 flex flex-col justify-center">
          <ScrollReveal>
            <span className="font-label text-xs tracking-[0.3em] text-brand-amber font-bold mb-3 uppercase block">
              ABOUT THE VILLA
            </span>
            <h2 className="font-display text-4xl md:text-5xl text-cream font-bold tracking-tight mb-6 leading-tight">
              A Pyramid in the Hills of Lonavala
            </h2>
          </ScrollReveal>

          <ScrollReveal delayMs={150}>
            <p className="font-sans text-cream-muted text-base md:text-lg leading-relaxed mb-8 font-light">
              {liveAboutText}
            </p>
          </ScrollReveal>

          {/* 2x2 Stats Grid with Maroon borders */}
          <div id="about-stats-grid" className="grid grid-cols-2 gap-6 mb-10">
            {[
              { number: "4 BHK", label: "BEDROOMS" },
              { number: "3 TOTAL", label: "BATHROOMS" },
              { number: "25×14 FT", label: "POOL SIZE" },
              { number: "14 GUESTS", label: "MAX CAPACITY" }
            ].map((stat, index) => (
              <div 
                key={index} 
                className="border-l-2 border-maroon pl-4 py-2 hover:border-brand-amber transition-colors duration-300"
              >
                <p className="font-display text-2xl md:text-3xl font-bold text-brand-amber">
                  {stat.number}
                </p>
                <p className="font-label text-[10px] md:text-xs text-cream-muted tracking-widest uppercase mt-1">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>

          <ScrollReveal delayMs={300}>
            <button
              id="about-cta-rooms"
              onClick={() => scrollToSection('rooms')}
              className="font-label text-xs tracking-widest bg-maroon text-cream py-4 px-8 hover:bg-maroon-light transition-colors duration-300 uppercase cursor-pointer w-fit hover-shimmer font-bold"
            >
              VIEW ALL ROOMS
            </button>
          </ScrollReveal>
        </div>
      </section>


      {/* SECTION 5 — ROOMS (All 4 Bedrooms) */}
      <section 
        id="rooms" 
        className="bg-deep py-24 px-6 md:px-12 border-t border-brand-amber/10"
      >
        <div className="max-w-7xl mx-auto">
          {/* Centered Heading */}
          <div className="text-center mb-16">
            <ScrollReveal>
              <h2 className="font-display text-4xl md:text-5xl text-cream font-bold tracking-tight mb-3">
                Where You'll Rest
              </h2>
              <p className="font-subheading italic text-xl md:text-2xl text-brand-amber-soft font-light">
                Four bedrooms. All air-conditioned. Each wrapped in walnut and warmth.
              </p>
            </ScrollReveal>
          </div>

          {/* 2x2 Grid of Room Cards */}
          <div id="rooms-grid" className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
            {liveRooms.map((room) => (
              <div
                key={room.id}
                id={`room-card-${room.id}`}
                className="bg-surface group border border-brand-amber/10 flex flex-col overflow-hidden transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl hover:shadow-black hover:border-brand-amber/30"
              >
                {/* Room Photo taking up 60% of card height relative context */}
                <div className="relative aspect-[16/10] overflow-hidden">
                  <img
                    src={room.image}
                    alt={room.numberName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  {/* Dark gradient overlay on photo bottom */}
                  <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent opacity-90"></div>
                  
                  {/* Positioned Category tag */}
                  <div className="absolute bottom-4 left-4">
                    <span className="font-label text-xs tracking-[0.25em] text-brand-amber bg-void/80 py-1.5 px-3 border border-brand-amber/20 uppercase font-semibold">
                      {room.numberName}
                    </span>
                  </div>

                  {room.isSpecial && (
                    <div className="absolute top-4 right-4">
                      <span className="font-label text-[10px] tracking-widest text-[#F0E8D8] bg-maroon py-1 px-3 uppercase font-medium">
                        THE PENTHOUSE
                      </span>
                    </div>
                  )}
                </div>

                {/* Below Photo: Content card */}
                <div className="p-6 md:p-8 flex-grow flex flex-col justify-between">
                  <div>
                    <h3 className="font-subheading italic text-xl md:text-2xl text-cream mb-2 font-medium">
                      {room.highlight}
                    </h3>
                    <p className="font-sans text-cream-muted text-sm leading-relaxed mb-6 font-light">
                      {room.description}
                    </p>
                  </div>

                  {/* Room specific outline pill tags */}
                  <div className="flex flex-wrap gap-2 pt-4 border-t border-cream-faint/20">
                    {room.tags.map((tag, tIdx) => (
                      <span 
                        key={tIdx} 
                        className="font-label text-[9px] tracking-widest text-cream-muted border border-maroon/40 px-2.5 py-1 uppercase"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Centered Bathroom assignment strip */}
          <div id="bathroom-strip" className="mt-16 text-center">
            <div className="inline-block bg-surface border border-brand-amber/20 px-8 py-3 shadow-md">
              <span className="font-label text-xs sm:text-sm tracking-[0.3em] text-brand-amber uppercase font-semibold">
                3 EXTRA DRY BATHROOMS &middot; 2 ENSUITE / ATTACHED &middot; 1 COMMON LOUNGE ACCESS
              </span>
            </div>
          </div>
        </div>
      </section>


      {/* SECTION 6 — SWIMMING POOL FEATURE */}
      <section 
        id="pool-feature" 
        className="relative h-screen w-full overflow-hidden flex items-end pb-16 md:pb-24"
      >
        {/* Background Image pool at dusk */}
        <div id="pool-bg-container" className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?auto=format&fit=crop&q=80&w=1920"
            alt="Private swimming pool showing beautiful illuminated A-frame reflect at dusk"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          {/* Heavy gradient bottom vignette 70% height */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#090705] via-[#090705]/90 to-transparent z-10" />
          
          {/* Beautiful CSS animated water shimmer effect overlay */}
          <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
            <div className="animate-pool-shimmer"></div>
          </div>
        </div>

        {/* Contents */}
        <div id="pool-content-wrapper" className="relative z-20 w-full max-w-5xl mx-auto px-6 text-center">
          <ScrollReveal>
            <span className="font-label text-xs tracking-[0.4em] text-brand-amber font-bold mb-3 uppercase block">
              PRIVATE POOL AREA
            </span>
            <h2 className="font-display text-5xl md:text-7xl text-cream font-bold tracking-tight mb-4 leading-tight">
              Yours Alone<span className="text-maroon">.</span>
            </h2>
          </ScrollReveal>

          <ScrollReveal delayMs={150}>
            <p className="font-subheading italic text-xl md:text-2xl text-cream-muted max-w-3xl mx-auto leading-relaxed mb-6 font-light">
              A bespoke 25×14 ft private swimming pool. Crystal clear. Glowing blue at night under Lonavala’s starlight. Available exclusively to your family or group — no shared hours, no strangers.
            </p>
          </ScrollReveal>

          <center>
            <div className="w-16 h-[1px] bg-brand-amber/40 my-6"></div>
          </center>

          {/* Three small Cinzel features with small indicator logos */}
          <div id="pool-details-strip" className="flex flex-col sm:flex-row items-center justify-center gap-6 md:gap-12 mt-6">
            {[
              { label: "OPEN ALL DAY", val: "* 6 AM - 10 PM" },
              { label: "EXCLUSIVE USE", val: "* Completely Private" },
              { label: "SIZE: 25×14 FT", val: "* Pristine Filtration" }
            ].map((feat, index) => (
              <div key={index} className="flex flex-col items-center">
                <span className="font-label text-xs tracking-widest text-brand-amber uppercase font-bold">
                  {feat.label}
                </span>
                <span className="font-sans text-2xs text-cream-muted tracking-wider uppercase mt-1">
                  {feat.val}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* SECTION 7 — FULL AMENITIES SECTION */}
      <section 
        id="amenities" 
        className="bg-void py-24 px-6 md:px-12 border-t border-brand-amber/10 diamond-grid-overlay"
      >
        <div className="max-w-7xl mx-auto">
          {/* Main heading */}
          <div className="text-center mb-16">
            <ScrollReveal>
              <h2 className="font-display text-4xl md:text-5xl text-cream font-bold tracking-tight mb-3">
                Everything Included
              </h2>
              <p className="font-subheading italic text-xl md:text-2xl text-brand-amber-soft font-light">
                So you can stop planning and start enjoying.
              </p>
            </ScrollReveal>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            {/* Left Column — INCLUDED IN YOUR STAY */}
            <div className="lg:col-span-7 bg-surface/50 border border-brand-amber/10 p-8 md:p-10 shadow-lg">
              <h3 className="font-label text-sm tracking-[0.25em] text-brand-amber font-bold mb-8 uppercase border-b border-cream-faint/30 pb-4">
                INCLUDED IN YOUR STAY
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {liveAmenities.filter(a => a.category === 'included').map((amen, idx) => (
                  <div key={idx} className="flex items-center space-x-3 py-1 border-b border-cream-faint/10">
                    <div className="w-5 h-5 rounded-full bg-maroon/20 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3 h-3 text-brand-amber" />
                    </div>
                    <span className="font-sans text-sm text-cream-muted font-light">
                      {amen.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column — AVAILABLE ON REQUEST */}
            <div className="lg:col-span-5 bg-panel/30 border border-brand-amber/15 p-8 md:p-10 shadow-lg flex flex-col justify-between">
              <div>
                <h3 className="font-label text-xs sm:text-sm tracking-[0.2em] text-brand-amber-soft font-bold mb-8 uppercase border-b border-cream-faint/30 pb-4">
                  AVAILABLE ON REQUEST
                </h3>

                <div className="space-y-4">
                  {liveAmenities.filter(a => a.category === 'request').map((amen, idx) => (
                    <div key={idx} className="flex items-center space-x-3 py-1 border-b border-cream-faint/5">
                      <Plus className="w-4 h-4 text-brand-amber flex-shrink-0" />
                      <span className="font-sans text-sm text-cream-muted italic font-light">
                        {amen.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8 bg-surface p-4 border-l-2 border-brand-amber/60 text-xs text-cream-muted leading-relaxed italic">
                Note: Some on-request services require 24h prior notification for procurement. Please contact our reservation manager via WhatsApp.
              </div>
            </div>
          </div>

          {/* GAME AMENITIES SUBSECTION STRIP */}
          <div className="mt-16 pt-8 border-t border-brand-amber/20">
            <div className="text-center mb-6">
              <span className="font-label text-xs tracking-[0.3em] text-cream-muted uppercase font-bold">
                CORE GROUP GAME AMENITIES
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              {GAME_AMENITIES.map((game, gIdx) => (
                <div 
                  key={gIdx}
                  className="font-label text-xs tracking-widest bg-maroon text-cream font-bold py-3.5 px-8 select-none border border-brand-amber/20 hover:border-brand-amber transition-colors duration-300"
                >
                  {game}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>


      {/* SECTION 8 — PHOTO GALLERY (Bento Grid + Lightbox) */}
      <section 
        id="gallery" 
        className="bg-deep py-24 px-6 md:px-12 border-t border-brand-amber/10 overflow-hidden"
      >
        <div className="max-w-7xl mx-auto">
          {/* Section heading */}
          <div className="text-center mb-16">
            <ScrollReveal>
              <h2 className="font-display text-4xl md:text-5xl text-cream font-bold tracking-tight mb-3">
                Inside the Pyramid
              </h2>
              <p className="font-subheading italic text-xl md:text-2xl text-brand-amber-soft font-light">
                Every corner, captured. Click to enter deep media viewer.
              </p>
            </ScrollReveal>
          </div>

          {/* Benson style asymmetric bento-styled grid layout */}
          <div id="bento-gallery-grid" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 auto-rows-[250px]">
            {liveGallery.map((img, index) => (
              <div
                key={img.id}
                id={`gallery-item-${img.id}`}
                onClick={() => setLightboxIndex(index)}
                className={`relative overflow-hidden group cursor-pointer border border-brand-amber/10 ${getSpanClass(img.span)}`}
              >
                {/* Image */}
                <img
                  src={img.url}
                  alt={img.caption}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                
                {/* Soft Maroon/Deep Crimson elegant overlay on hover */}
                <div className="absolute inset-0 bg-maroon/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10" />
                <div className="absolute inset-0 bg-gradient-to-t from-void via-transparent to-transparent opacity-80 z-10" />

                {/* Subheading Caption fading in from bottom */}
                <div className="absolute bottom-4 left-4 right-4 z-20 transform translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
                  <p className="font-label text-[10px] tracking-widest text-brand-amber mb-0.5 uppercase">
                    {img.category}
                  </p>
                  <p className="font-subheading italic text-lg text-cream font-medium">
                    {img.caption}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Instagram prompt bar */}
          <div className="mt-12 text-center">
            <div className="w-16 h-[1px] bg-brand-amber/30 mx-auto mb-6"></div>
            <a 
              href={`https://instagram.com/${liveInstagram.replace("@", "")}`}
              target="_blank"
              rel="noopener"
              className="font-subheading italic text-xl md:text-2xl text-brand-amber hover:text-brand-amber-soft transition-colors duration-300 block"
            >
              Tag us on Instagram: {liveInstagram}
            </a>
          </div>
        </div>
      </section>

      {/* GALLERY LIGHTBOX MODAL OVERLAY */}
      {lightboxIndex !== null && (
        <div 
          id="gallery-lightbox" 
          className="fixed inset-0 bg-void/97 z-50 flex flex-col justify-between p-6 backdrop-blur-md transition-opacity duration-300 select-none"
          onClick={() => setLightboxIndex(null)}
        >
          {/* Top Info Bar */}
          <div className="flex items-center justify-between text-cream z-10">
            <span className="font-label text-xs tracking-widest uppercase">
              PYRAMID VILLA GALLERY &middot; {lightboxIndex + 1} OF {liveGallery.length}
            </span>
            <button 
              id="lightbox-close-btn"
              onClick={() => setLightboxIndex(null)}
              className="w-12 h-12 rounded-full border border-cream/20 flex items-center justify-center hover:bg-cream/10 transition-colors duration-300 cursor-pointer"
            >
              <X className="w-5 h-5 text-cream" />
            </button>
          </div>

          {/* Large Main Centered Image context */}
          <div 
            className="flex-grow flex items-center justify-center relative max-h-[80vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left selector */}
            <button
              id="lightbox-prev-btn"
              onClick={handlePrevImage}
              className="absolute left-0 md:left-4 z-20 w-12 h-12 rounded-full border border-cream/20 flex items-center justify-center hover:bg-cream/10 text-brand-amber hover:text-cream transition-colors duration-300 cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            {/* Core Image with animations */}
            <img
              src={liveGallery[lightboxIndex].url}
              alt={liveGallery[lightboxIndex].caption}
              referrerPolicy="no-referrer"
              className="max-w-[90vw] md:max-w-4xl max-h-[70vh] object-contain shadow-2xl border border-brand-amber/10 animate-fade-in"
            />

            {/* Right selector */}
            <button
              id="lightbox-next-btn"
              onClick={handleNextImage}
              className="absolute right-0 md:right-4 z-20 w-12 h-12 rounded-full border border-cream/20 flex items-center justify-center hover:bg-cream/10 text-brand-amber hover:text-cream transition-colors duration-300 cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          {/* Bottom Caption bar */}
          <div className="text-center py-4 z-10 bg-void/50">
            <p className="font-subheading italic text-2xl text-cream">
              {liveGallery[lightboxIndex].caption}
            </p>
            <p className="font-label text-2xs tracking-widest text-brand-amber uppercase mt-1">
              {liveGallery[lightboxIndex].category}
            </p>
          </div>
        </div>
      )}


      {/* SECTION 9 — OUTDOOR DINING SECTION (Bespoke Gazebo spec) */}
      <section 
        id="dining" 
        className="bg-void py-24 px-6 md:px-12 border-t border-brand-amber/10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center"
      >
        {/* Left Half — Gazebo beautiful photo */}
        <div id="dining-image-column" className="lg:col-span-6 relative overflow-hidden group border border-brand-amber/10 shadow-xl">
          <img
            src={liveGazeboImage}
            alt="Gazebo Dining area near poolside under romantic lights at dusk"
            referrerPolicy="no-referrer"
            className="w-full object-cover aspect-[4/3] transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-void via-transparent to-transparent opacity-70" />
        </div>

        {/* Right Half — Content Dining descriptions & Package */}
        <div id="dining-text-column" className="lg:col-span-6 flex flex-col justify-center">
          <ScrollReveal>
            <span className="font-label text-xs tracking-[0.3em] text-brand-amber font-bold mb-3 uppercase block">
              DINE IN STYLE
            </span>
            <h2 className="font-display text-4xl md:text-5xl text-cream font-bold tracking-tight mb-4">
              A Gazebo Table. Open Sky. Meals Made to Order.
            </h2>
          </ScrollReveal>

          <ScrollReveal delayMs={150}>
            <p className="font-sans text-cream-muted text-sm md:text-base leading-relaxed mb-8 font-light">
              Dine outdoors under our beautiful hand-crafted rustic gazebo, directly overlooking the pool waters. Experience complete hospitality with local homemade Maharashtrian vegetarian, non-vegetarian, and customized Jain menus, freshly sourced and cooked by our private in-house caretaker on-demand.
            </p>
          </ScrollReveal>

          {/* Premium Food Packaged Card */}
          <div className="bg-surface border-l-2 border-maroon border-t border-brand-amber/25 p-6 md:p-8 shadow-md">
            <span className="font-label text-xs tracking-widest text-[#F0E8D8] bg-maroon px-2 py-0.5 uppercase mb-4 inline-block">
              FOOD PACKAGE DETAILS
            </span>

            {/* 4 Meal rows structured schedule */}
            <div className="space-y-6 mt-4">
              {liveFood.map((item, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-1 md:gap-4 items-start border-b border-cream-faint/15 pb-4 last:border-b-0 last:pb-0">
                  <div className="sm:col-span-4">
                    <p className="font-label text-2xs md:text-xs tracking-widest text-brand-amber font-bold uppercase">
                      {item.meal}
                    </p>
                    <p className="font-sans text-2xs text-cream-muted uppercase mt-0.5">
                      {item.time}
                    </p>
                  </div>
                  <div className="sm:col-span-8">
                    <p className="font-sans text-xs md:text-sm text-cream leading-relaxed font-light">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <p className="font-sans text-2xs text-cream-muted mt-6 italic border-t border-cream-faint/10 pt-4">
              * Note: Prior intimation mandatory. Vegetarian and Non-Vegetarian packages are prepared using completely separated cooking vessels.
            </p>
          </div>
        </div>
      </section>


      {/* SECTION 10 — PET FRIENDLY BANNER (Forest green landscape) */}
      <section 
        id="pet-friendly-strip" 
        className="bg-brand-green py-16 px-6 md:px-12 text-center text-cream relative overflow-hidden"
      >
        {/* Subtle wood or paw print background decor */}
        <div className="absolute inset-0 opacity-5 pointer-events-none select-none">
          <span className="text-[300px] font-sans absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
            🐾
          </span>
        </div>

        <div className="max-w-4xl mx-auto relative z-10 flex flex-col items-center">
          <span className="text-5xl text-brand-amber-soft mb-4 block select-none">
            🐾
          </span>
          
          <ScrollReveal>
            <h2 className="font-display text-3xl md:text-5xl text-cream font-bold mb-3 tracking-tight">
              Furry Friends Are Welcome Here
            </h2>
          </ScrollReveal>

          <ScrollReveal delayMs={150}>
            <p className="font-sans text-cream/90 text-sm md:text-base leading-relaxed mb-6 max-w-2xl font-light">
              Pyramid Villa is proud to be a fully pet-friendly private estate. Bring your dogs, your cats, and your whole family — we mean the entire family! We have plenty of secured outdoor lawn garden space for them to roam.
            </p>
          </ScrollReveal>

          <ScrollReveal delayMs={300}>
            <button 
              onClick={() => scrollToSection('rules')}
              className="font-label text-xs tracking-widest text-cream bg-transparent border border-cream/50 py-3 px-8 hover:bg-maroon hover:border-transparent transition-all duration-300 font-bold uppercase cursor-pointer"
            >
              PET-FRIENDLY RULES
            </button>
          </ScrollReveal>
        </div>
      </section>


      {/* SECTION 11 — NEARBY ATTRACTIONS */}
      <section 
        id="nearby" 
        className="bg-deep py-24 px-6 md:px-12 border-t border-brand-amber/10"
      >
        <div className="max-w-7xl mx-auto">
          {/* Main heading */}
          <div className="text-center mb-16">
            <ScrollReveal>
              <h2 className="font-display text-4xl md:text-5xl text-cream font-bold tracking-tight mb-3">
                Explore Lonavala
              </h2>
              <p className="font-subheading italic text-xl md:text-2xl text-brand-amber-soft font-light">
                The hills are calling. Beautiful local wonders near your private pyramid retreat.
              </p>
            </ScrollReveal>
          </div>

          {/* Attractions Layout - Grid layout (3+2 style) */}
          <div id="attractions-grid" className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {ATTRACTIONS.map((att, idx) => (
              <div 
                key={idx}
                id={`attraction-card-${idx}`}
                className="bg-surface border-l-2 border-maroon hover:border-brand-amber p-6 md:p-8 flex flex-col justify-between hover:bg-panel transition-all duration-300 shadow-md h-full"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-subheading italic text-lg sm:text-xl text-cream font-medium">
                      {att.name}
                    </h3>
                    <span className="font-label text-2xs md:text-xs tracking-widest text-brand-amber bg-void/50 px-2 py-1 font-bold border border-brand-amber/20">
                      {att.distance}
                    </span>
                  </div>
                  <p className="font-sans text-xs md:text-sm text-cream-muted leading-relaxed font-light">
                    {att.description}
                  </p>
                </div>
                
                <div className="mt-6 flex items-center space-x-1 text-2xs font-label tracking-widest text-brand-amber-soft select-none font-bold uppercase">
                  <span>📍 LONAVALA TOURIST RETREAT</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* SECTION 12 — REVIEWS / SOCIAL PROOF */}
      <section 
        id="reviews" 
        className="bg-void py-24 px-6 md:px-12 border-y border-brand-amber/10"
      >
        <div className="max-w-7xl mx-auto">
          {/* Heading */}
          <div className="text-center mb-16">
            <ScrollReveal>
              <h2 className="font-display text-4xl md:text-5xl text-cream font-bold tracking-tight mb-6">
                What Our Guests Say
              </h2>
            </ScrollReveal>

            {/* Dynamic Rating badge row */}
            <div id="rating-badges" className="flex flex-col sm:flex-row items-center justify-center gap-4 text-center">
              <span className="bg-surface border border-brand-amber/20 py-2.5 px-6 font-label text-2s md:text-xs tracking-widest uppercase font-semibold text-cream">
                ⭐ 4.5/5 on JustDial <span className="text-cream-muted text-2xs font-sans">(33 reviews)</span>
              </span>
              <span className="bg-surface border border-brand-amber/20 py-2.5 px-6 font-label text-2s md:text-xs tracking-widest uppercase font-semibold text-cream">
                ⭐ 4.1/5 on MakeMyTrip <span className="text-cream-muted text-2xs font-sans">(80 reviews)</span>
              </span>
              <span className="bg-surface border border-brand-amber/20 py-2.5 px-6 font-label text-2s md:text-xs tracking-widest uppercase font-semibold text-brand-amber">
                "INDIA'S ONLY PYRAMID VILLA RENTAL"
              </span>
            </div>
          </div>

          {/* Testimonial Cards row */}
          <div id="testimonials-row" className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 max-w-6xl mx-auto">
            {liveTestimonials.map((test) => (
              <div 
                key={test.id}
                id={`testimonial-${test.id}`}
                className="bg-surface border-t-2 border-maroon border-b border-brand-amber/10 p-6 md:p-8 flex flex-col justify-between shadow-lg hover:shadow-black/50 transition-shadow duration-300"
              >
                {/* Stars and testimonial text */}
                <div>
                  <div className="flex items-center space-x-1 text-brand-amber mb-4 select-none">
                    {[...Array(test.stars)].map((_, i) => (
                      <span key={i} className="text-sm">★</span>
                    ))}
                  </div>

                  <p className="font-subheading italic text-base md:text-lg text-cream leading-relaxed mb-6 font-light">
                    "{test.quote}"
                  </p>
                </div>

                {/* Sender information */}
                <div className="border-t border-cream-faint/20 pt-4 mt-auto">
                  <p className="font-label text-2xs md:text-xs tracking-[0.2em] text-brand-amber font-bold uppercase">
                    {test.guestName}
                  </p>
                  <p className="font-sans text-[10px] text-cream-muted uppercase mt-0.5">
                    {test.occasion}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* SECTION 13 — HOUSE RULES & CANCELLATION */}
      <section 
        id="rules" 
        className="bg-deep py-24 px-6 md:px-12"
      >
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16">
          
          {/* Left Column — House Rules Accordions */}
          <div id="hotel-rules-column">
            <h2 className="font-display text-3xl md:text-4xl text-cream font-bold mb-8">
              House Rules
            </h2>

            <div className="space-y-3" id="rules-accordion-list">
              {[
                { 
                  id: "rule-deposit", 
                  title: "Security Deposit Requirement", 
                  content: "A security deposit is payable upon physical check-in. This deposit is 100% refundable upon peaceful checkout inspections, assuming no damage to structural wood paneled walls or marble grids." 
                },
                { 
                  id: "rule-music", 
                  title: "Poolside Music & Audio Guidelines", 
                  content: "In compliance with local Lonavala government pollution regulations, poolside audio speaker volumes must quiet down by 10:00 PM. Indoor party music levels are unrestricted assuming main floor doors remain closed." 
                },
                { 
                  id: "rule-pool", 
                  title: "Swimming Pool Attire & Rules", 
                  content: "Standard nylon swimming attire is compulsory before entering pool water. Showering is requested prior to entries. No glass plates, glassware, or snacks are permitted near the waters to prevent filter blocks." 
                },
                { 
                  id: "rule-pets", 
                  title: "Inclusive Pet Friendly Guidelines", 
                  content: "We open-heartedly welcome domestic dogs and cats. No additional cleaning surcharges are implied. We request pets remain accompanied on grass lawn fields and supervised inside rooms." 
                },
                { 
                  id: "rule-smoking", 
                  title: "Smoking & Dining Policy", 
                  content: "Smoking of tobacco is permitted in open poolside regions and outdoor garden deck coordinates. Smoking inside the luxury wood-panel hallways or rooms triggers mandatory commercial dry cleaning fees." 
                }
              ].map((item) => {
                const isOpen = openRule === item.id;
                return (
                  <div 
                    key={item.id} 
                    className="border border-brand-amber/15 bg-surface/50 overflow-hidden"
                  >
                    <button
                      id={`btn-${item.id}`}
                      onClick={() => toggleRule(item.id)}
                      className="w-full flex items-center justify-between p-4 md:p-5 text-left focus:outline-none transition-colors duration-300 hover:bg-panel cursor-pointer select-none"
                    >
                      <span className="font-label text-2xs md:text-xs tracking-widest text-cream uppercase font-bold">
                        {item.title}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-brand-amber" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-brand-amber" />
                      )}
                    </button>
                    
                    {/* Collapsible Container */}
                    <div 
                      className={`transition-all duration-300 ease-in-out ${
                        isOpen ? 'max-h-56 border-t border-cream-faint/20' : 'max-h-0'
                      } overflow-hidden`}
                    >
                      <div className="p-4 md:p-5 text-xs md:text-sm text-cream-muted leading-relaxed font-light">
                        {item.content}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column — Cancellation Policy Visual Timeline */}
          <div id="refunds-timeline-column" className="flex flex-col justify-between">
            <div>
              <h2 className="font-display text-3xl md:text-4xl text-cream font-bold mb-8">
                Cancellation Policy
              </h2>

              {/* Vertical timeline connects nodes by amber line */}
              <div className="relative pl-8 border-l border-brand-amber/30 space-y-12">
                {[
                  {
                    status: "Node 1 (Teal/Green)",
                    title: "21+ Days Prior to Event",
                    color: "bg-[#2A4228]", // Forest green
                    badge: "FREE TRANSFER",
                    desc: "Guests can change dates or reschedule to equivalent calendar periods freely, or receive a 100% full-value credit note for future travels."
                  },
                  {
                    status: "Node 2 (Amber)",
                    title: "15 – 20 Days Prior",
                    color: "bg-[#C8860A]", // Brand Amber
                    badge: "100% CREDIT ACCREDITATION",
                    desc: "Receive an official credit note for the precise total amount paid, valid for utilization at AuraStays for 12 complete calendar months."
                  },
                  {
                    status: "Node 3 (Maroon)",
                    title: "Less than 15 Days",
                    color: "bg-[#7A1C1C]", // Brand Maroon
                    badge: "NO RECOVERY",
                    desc: "Cancellations inside this duration result in absolute forfeiture of amount paid. Caretaker payroll and logistics stand locked."
                  }
                ].map((node, index) => (
                  <div key={index} className="relative">
                    {/* Absolute round dot indicator */}
                    <span className={`absolute -left-[41px] top-1 w-[26px] h-[26px] rounded-full flex items-center justify-center text-[10px] text-cream font-bold ${node.color} shadow-lg shadow-black`}>
                      {index + 1}
                    </span>

                    <span className="font-label text-[10px] tracking-widest text-brand-amber-soft uppercase font-bold block mb-1">
                      {node.badge}
                    </span>
                    <h3 className="font-subheading italic text-lg sm:text-xl text-cream font-medium">
                      {node.title}
                    </h3>
                    <p className="font-sans text-xs md:text-sm text-cream-muted leading-relaxed font-light mt-1 max-w-md">
                      {node.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-12 bg-surface border border-brand-amber/10 p-5 text-sm font-subheading italic text-brand-amber text-center">
              "For all urgent reservation changes or emergency modifications, please reach our manager immediately via WhatsApp."
            </div>
          </div>

        </div>
      </section>


      {/* SECTION 14 — BOOKING / CONTACT (Final CTA Section) */}
      <section 
        id="booking" 
        className="relative min-h-screen w-full flex items-center bg-void"
      >
        {/* Full-bleed Daytime Cover background on left (desktop grid splits) */}
        <div id="booking-left-imagebg" className="absolute inset-0 lg:w-1/2 h-full z-0 overflow-hidden hidden lg:block border-r border-brand-amber/10">
          <img
            src="/images/pyramid_day_portrait_1779686601458.png"
            alt="Gorgeous daytime view of Pyramid Villa in palms and clear sky background"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-void/50 to-void" />
        </div>

        <div className="w-full max-w-7xl mx-auto px-6 md:px-12 grid grid-cols-1 lg:grid-cols-12 relative z-10 gap-12 h-full py-16">
          
          {/* Leftside Info (Overlaid on image or void depending on resize) */}
          <div className="lg:col-span-6 flex flex-col justify-center space-y-8 lg:pr-8">
            <div>
              <span className="font-label text-xs tracking-[0.45em] text-brand-amber font-semibold block uppercase mb-3">
                BOOK YOUR STAY
              </span>
              <h2 className="font-display text-4xl sm:text-5xl md:text-6xl text-cream font-bold leading-tight tracking-tight mb-4">
                Ready to Experience This?
              </h2>
              <p className="font-subheading italic text-lg sm:text-xl text-cream-muted font-light leading-relaxed">
                Lonavala's most unique architectural villa is waiting. Available for families, premium groups, and landmark celebrations. Sleep arrangements sleep up to 14 guests comfortably.
              </p>
            </div>

            <div className="w-16 h-[1px] bg-brand-amber/30"></div>

            {/* Direct contact pills */}
            <div className="space-y-3">
              {[
                { label: "WHATSAPP RESERVATION MANAGER", val: "+91 9209426423", url: "https://wa.me/919209426423" },
                { label: "ALTERNATIVE HOTEL INQUIRY PHONE", val: "+91 9011210575", url: "tel:+919011210575" },
                { label: "INSTAGRAM OF AURA STAYS GROUP", val: "@aurastays_", url: "https://instagram.com/aurastays_" }
              ].map((pill, idx) => (
                <a
                  key={idx}
                  href={pill.url}
                  target="_blank"
                  rel="noopener"
                  className="flex items-center space-x-3 bg-surface border border-brand-amber/15 hover:border-brand-amber p-4 hover:bg-panel transition-all duration-300 shadow-md group"
                >
                  <div className="w-8 h-8 rounded-full bg-maroon flex items-center justify-center flex-shrink-0">
                    <Check className="w-3.5 h-3.5 text-brand-amber group-hover:scale-110 transition-transform" />
                  </div>
                  <div>
                    <p className="font-label text-2xs tracking-widest text-[#F0E8D8] font-bold uppercase">
                      {pill.label}
                    </p>
                    <p className="font-sans text-xs sm:text-sm text-brand-amber-soft font-medium mt-0.5">
                      {pill.val}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          </div>

          {/* Rightside Form Card container */}
          <div className="lg:col-span-6 bg-surface/90 border border-brand-amber/25 p-8 md:p-10 shadow-2xl backdrop-blur-md self-center">
            
            {!formSubmitted ? (
              <form onSubmit={handleFormSubmit} id="booking-inquiry-form" className="space-y-5">
                <div className="border-b border-cream-faint/30 pb-4 mb-3">
                  <h3 className="font-label text-sm tracking-widest text-brand-amber uppercase font-extrabold flex items-center">
                    <StarsDecor /> &nbsp;SUBMIT DIGITAL RESERVATION INQUIRY
                  </h3>
                  <p className="font-sans text-[11px] text-cream-muted mt-1 uppercase font-light">
                    Direct access response within 2 hours.
                  </p>
                </div>

                {/* Name */}
                <div className="flex flex-col">
                  <label htmlFor="form-name" className="font-label text-[10px] tracking-widest text-cream uppercase font-bold mb-1.5 flex items-center">
                    YOUR FULL NAME *
                  </label>
                  <input
                    type="text"
                    id="form-name"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter full name"
                    className="bg-void border-b border-cream-faint p-3 font-sans text-sm text-cream placeholder:text-cream-faint focus:border-brand-amber focus:outline-none transition-colors duration-200"
                  />
                </div>

                {/* Phone */}
                <div className="flex flex-col">
                  <label htmlFor="form-phone" className="font-label text-[10px] tracking-widest text-cream uppercase font-bold mb-1.5 flex items-center">
                    PHONE / WHATSAPP NUMBER *
                  </label>
                  <input
                    type="tel"
                    id="form-phone"
                    required
                    pattern="[0-9+() \-]*"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="e.g. +91 9209426423"
                    className="bg-void border-b border-cream-faint p-3 font-sans text-sm text-cream placeholder:text-cream-faint focus:border-brand-amber focus:outline-none transition-colors duration-200"
                  />
                </div>

                {/* Check In & Check Out Dates */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col">
                    <label htmlFor="form-in" className="font-label text-[10px] tracking-widest text-cream uppercase font-bold mb-1.5 flex items-center">
                      CHECK-IN DATE
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        id="form-in"
                        required
                        value={formData.checkIn}
                        onChange={(e) => setFormData({ ...formData, checkIn: e.target.value })}
                        className="w-full bg-void border-b border-cream-faint p-3 font-sans text-sm text-cream focus:border-brand-amber focus:outline-none transition-colors duration-200"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col">
                    <label htmlFor="form-out" className="font-label text-[10px] tracking-widest text-cream uppercase font-bold mb-1.5 flex items-center">
                      CHECK-OUT DATE
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        id="form-out"
                        required
                        value={formData.checkOut}
                        onChange={(e) => setFormData({ ...formData, checkOut: e.target.value })}
                        className="w-full bg-void border-b border-cream-faint p-3 font-sans text-sm text-cream focus:border-brand-amber focus:outline-none transition-colors duration-200"
                      />
                    </div>
                  </div>
                </div>

                 {calculatedNights > 0 && (
                  <div className="space-y-2">
                    <div className="bg-maroon/20 border border-maroon/50 p-3 text-center text-xs font-label tracking-widest uppercase font-semibold text-brand-amber">
                      DURATION DETECTED: {calculatedNights} NIGHT(S) STAY
                    </div>
                    <div className={`border p-3 text-center text-xs font-label tracking-widest uppercase font-semibold ${
                      isSelectedRangeAvailable()
                        ? "bg-emerald-950/20 border-emerald-500/30 text-emerald-400"
                        : "bg-red-950/20 border-red-500/30 text-red-400"
                    }`}>
                      DATES STATUS: {isSelectedRangeAvailable() ? "AVAILABLE FOR BOOKING" : "NOT AVAILABLE (BLOCKED)"}
                    </div>
                    {pricingSettings.showPricingToUsers ? (
                      <div className="bg-blue-950/20 border border-blue-500/30 p-3 text-center text-xs font-label tracking-wide uppercase font-semibold text-blue-400">
                        ESTIMATED COST: ₹{calculatePublicPrice().toLocaleString("en-IN")} (for {formData.guests} guest{formData.guests > 1 ? "s" : ""})
                      </div>
                    ) : null}
                  </div>
                )}

                {/* Guests and Occasion */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col">
                    <label htmlFor="form-guests" className="font-label text-[10px] tracking-widest text-cream uppercase font-bold mb-1.5 flex items-center">
                      NUMBER OF GUESTS (1-14 MAX)
                    </label>
                    <input
                      type="number"
                      id="form-guests"
                      min={1}
                      max={14}
                      value={formData.guests}
                      onChange={(e) => setFormData({ ...formData, guests: parseInt(e.target.value) || 2 })}
                      className="bg-void border-b border-cream-faint p-3 font-sans text-sm text-cream focus:border-brand-amber focus:outline-none transition-colors duration-200"
                    />
                  </div>

                  <div className="flex flex-col">
                    <label htmlFor="form-occasion" className="font-label text-[10px] tracking-widest text-cream uppercase font-bold mb-1.5 flex items-center">
                      SELECT OCCASION
                    </label>
                    <select
                      id="form-occasion"
                      value={formData.occasion}
                      onChange={(e) => setFormData({ ...formData, occasion: e.target.value })}
                      className="bg-void border-b border-cream-faint p-3 font-sans text-sm text-cream focus:border-brand-amber focus:outline-none transition-colors duration-200"
                    >
                      <option className="bg-surface text-cream" value="Birthday">Birthday Celebration</option>
                      <option className="bg-surface text-cream" value="Anniversary">Anniversary</option>
                      <option className="bg-surface text-cream" value="Family Trip">Family Trip</option>
                      <option className="bg-surface text-cream" value="Friends Trip">Friends Weekend Getaway</option>
                      <option className="bg-surface text-cream" value="Corporate Outing">Corporate Outing</option>
                      <option className="bg-surface text-cream" value="Other">Other Event</option>
                    </select>
                  </div>
                </div>

                {/* Special requests */}
                <div className="flex flex-col">
                  <label htmlFor="form-req" className="font-label text-[10px] tracking-widest text-cream uppercase font-bold mb-1.5 flex items-center">
                    SPECIAL REQUESTS
                  </label>
                  <textarea
                    id="form-req"
                    rows={3}
                    value={formData.specialRequests}
                    onChange={(e) => setFormData({ ...formData, specialRequests: e.target.value })}
                    placeholder="e.g. need baby crib, BBQ set, early check-in, separable twin beds..."
                    className="bg-void border-b border-cream-faint p-3 font-sans text-sm text-cream placeholder:text-cream-faint focus:border-brand-amber focus:outline-none transition-colors duration-200"
                  />
                </div>

                {/* Submit button */}
                <button
                  id="form-submit-inquiry-btn"
                  type="submit"
                  className="w-full font-label text-xs tracking-widest uppercase font-bold bg-maroon text-cream py-4 hover:bg-maroon-light transition-all duration-300 hover-shimmer shadow-lg cursor-pointer flex items-center justify-center space-x-2"
                >
                  <span>SEND BOOKING REQUEST</span>
                </button>

                <p className="text-center font-sans text-[11px] text-cream-muted leading-tight">
                  Security deposit payable at physical check-in — 100% fully refundable. All booking requests are processed in Lonavala time (GMT+5:30).
                </p>
              </form>
            ) : (
              /* Success visual card */
              <div id="booking-success-container" className="text-center py-6 space-y-6">
                <div className="w-16 h-16 rounded-full bg-maroon/30 mx-auto flex items-center justify-center border border-brand-amber">
                  <Star className="w-8 h-8 text-brand-amber animate-spin-slow" />
                </div>
                
                <div>
                  <h3 className="font-display text-2xl md:text-3xl font-bold text-cream mb-2">
                    Inquiry Locked In!
                  </h3>
                  <p className="font-sans text-sm text-cream-muted leading-relaxed max-w-md mx-auto">
                    Your inquiry has been submitted! Our host will review it and contact you shortly. You can also send us your details directly on WhatsApp for faster confirmation.
                  </p>
                </div>

                {/* Local Receipt detailing nights */}
                <div className="bg-void p-5 border border-brand-amber/15 text-left text-xs space-y-2">
                  <p className="font-label text-brand-amber tracking-widest text-center border-b border-cream-faint/10 pb-2 uppercase font-bold">
                    INQUIRY TRANSACTION SUMMARY
                  </p>
                  <p className="font-sans text-cream-muted">🏨 <strong className="text-cream font-medium">LODGING:</strong> Pyramid Villa, Lonavala</p>
                  <p className="font-sans text-cream-muted">👤 <strong className="text-cream font-medium">GUEST NAME:</strong> {formData.name}</p>
                  <p className="font-sans text-cream-muted">👥 <strong className="text-cream font-medium">NUM. GUESTS:</strong> {formData.guests} Guests Max</p>
                  <p className="font-sans text-cream-muted">📅 <strong className="text-cream font-medium">CHECK-IN:</strong> {formData.checkIn}</p>
                  <p className="font-sans text-cream-muted">📅 <strong className="text-cream font-medium">CHECK-OUT:</strong> {formData.checkOut}</p>
                  {calculatedNights > 0 && (
                    <p className="font-sans text-[#FFF] font-bold">🌙 <strong className="text-cream font-medium">STAY DURATION:</strong> {calculatedNights} Nights</p>
                  )}
                  <p className="font-sans text-cream-muted">🎉 <strong className="text-cream font-medium">OCCASION:</strong> {formData.occasion}</p>
                </div>

                <div className="space-y-3 pt-4">
                  <button
                    id="success-send-wa-btn"
                    onClick={launchWhatsAppCheckout}
                    className="w-full font-label text-xs tracking-widest uppercase bg-[#1BD741] hover:bg-[#15af34] text-white py-4 font-bold shadow-lg transition-all duration-300 flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    <Phone className="w-4 h-4 fill-white text-white" />
                    <span>SEND INQUIRY ON WHATSAPP</span>
                  </button>

                  <button
                    id="success-new-inquiry-btn"
                    onClick={() => setFormSubmitted(false)}
                    className="w-full font-label text-2xs tracking-widest uppercase bg-transparent text-cream-muted hover:text-cream py-2 border-b border-transparent hover:border-cream-muted transition-all duration-300"
                  >
                    MODIFY DATE / BACK TO FORM
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      </section>

      {/* WHATSAPP FLOATING STICKY ACTION COMPONENT */}
      <div 
        id="whatsapp-floating-sticky" 
        className="fixed bottom-6 right-6 z-40 group flex items-center select-none"
      >
        {/* Floating tooltip */}
        <span className="hidden sm:inline-block bg-void/90 text-cream-muted font-label text-[10px] tracking-widest uppercase border border-brand-amber/20 py-2 px-4 shadow-xl backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 mr-3 pointer-events-none">
          BOOKINGS: {liveWhatsapp}
        </span>

        <div className="relative">
          {/* Repeating Pulse Rings decoration */}
          <span className="absolute inset-0 rounded-full animate-pulse-ring pointer-events-none"></span>
          
          <a
            id="floating-wa-anchor"
            href={`https://wa.me/${liveWhatsapp.replace(/\+/g, "").replace(/\s/g, "")}?text=Hi%2C%20I'm%20interested%20in%20booking%20Pyramid%20Villa.%20Please%20share%20availability.`}
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
            className="w-14 h-14 bg-[#1BD741] rounded-full flex items-center justify-center shadow-2xl transition-transform duration-300 hover:scale-110 cursor-pointer text-white relative z-10"
            title="Book or inquire instantly via WhatsApp"
          >
            <Phone className="w-6 h-6 fill-white text-white" />
          </a>
        </div>
      </div>


      {/* SECTION 15 — FOOTER */}
      <footer 
        id="footer" 
        className="bg-void pt-20 pb-8 px-6 md:px-12 border-t border-brand-amber/15"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12 mb-16">
          
          {/* Column 1 — Logo wordmark & Brand statement */}
          <div className="space-y-4">
            <div className="flex flex-col select-none">
              <span className="font-label tracking-widest text-lg md:text-xl text-cream font-bold">
                PYRAMID VILLA
              </span>
              <span className="font-subheading italic text-xs text-brand-amber max-w-fit">
                by AuraStays
              </span>
            </div>
            <p className="font-sans text-xs md:text-sm text-cream-muted leading-relaxed font-light mt-4">
              Where dramatic A-frame geometric excellence meets comforting walnut-lined Indian hospitality. Under the night sky of Waksai hills, Lonavala.
            </p>
          </div>

          {/* Column 2 — Quick travel navigation links */}
          <div className="flex flex-col text-left space-y-3">
            <span className="font-label text-xs tracking-widest text-brand-amber font-bold mb-2 uppercase">
              QUICK SECTIONS
            </span>
            {[
              { label: "ABOUT THE VILLA", target: "about" },
              { label: "ROOMS & SUITES", target: "rooms" },
              { label: "VILLA AMENITIES", target: "amenities" },
              { label: "BENTO GALLERY", target: "gallery" },
              { label: "OUTDOOR DINING", target: "dining" },
              { label: "LOCAL NEARBY", target: "nearby" },
              { label: "RESERVATION REQUESTS", target: "booking" }
            ].map((lnk, idx) => (
              <button
                key={idx}
                id={`footer-link-${idx}`}
                onClick={() => scrollToSection(lnk.target)}
                className="font-sans text-xs text-cream-muted hover:text-brand-amber text-left transition-colors duration-300 w-fit cursor-pointer"
              >
                {lnk.label}
              </button>
            ))}
          </div>

          {/* Column 3 — Location Coordinates & Phones */}
          <div className="space-y-3 flex flex-col">
            <span className="font-label text-xs tracking-widest text-brand-amber font-bold mb-2 uppercase">
              RESERVATIONS & ADDRESS
            </span>
            <p className="font-sans text-xs text-cream-muted leading-relaxed font-light">
              📍 {liveLocation}
            </p>
            <p className="font-sans text-xs text-cream-muted font-light pt-2">
              📱 WhatsApp Booking: <a href={`https://wa.me/${liveWhatsapp.replace(/\+/g, "").replace(/\s/g, "")}`} className="text-brand-amber hover:underline font-medium">{liveWhatsapp}</a>
              <br />
              📞 Caretaker Calling: <a href="tel:+919011210575" className="text-brand-amber hover:underline font-medium">+91 9011210575</a>
            </p>
            <p className="font-sans text-xs text-cream-muted font-light">
              📷 Instagram Group: <a href={`https://instagram.com/${liveInstagram.replace("@", "")}`} target="_blank" rel="noopener" className="text-brand-amber hover:underline">{liveInstagram}</a>
            </p>
          </div>

          {/* Column 4 — Legal/Rules notes */}
          <div className="space-y-4">
            <span className="font-label text-xs tracking-widest text-brand-amber font-bold uppercase block">
              LEGAL STATUS
            </span>
            <p className="font-sans text-[11px] text-cream-muted leading-relaxed font-light uppercase tracking-wider block">
              ✔️ Pet Friendly Estate &middot; ✔️ Alcohol Permitted Out-Of-Pool &middot; ✔️ Unmarried Couples Welcome with Govt IDs
            </p>
            <div className="pt-2 border-t border-cream-faint/10 flex flex-wrap gap-2">
              <span className="font-sans text-[10px] text-cream-faint uppercase font-bold tracking-widest">
                VERIFIED BY AURA STAYS GROUP MANAGEMENT
              </span>
            </div>
          </div>
        </div>

        {/* Bottom copyright line strip */}
        <div id="footer-copyright-strip" className="border-t border-brand-amber/15 pt-8 flex flex-col md:flex-row items-center justify-between text-center max-w-7xl mx-auto">
          <div className="mb-4 md:mb-0">
            <p className="font-sans text-xs text-cream-muted">
              &copy; 2026 Pyramid Villa by AuraStays. Deep luxury A-frame boutique retreats. All rights reserved.
            </p>
          </div>

          {/* Social logos outline circles */}
          <div className="flex items-center space-x-4">
            {[
              { icon: <Instagram className="w-4 h-4 text-brand-amber" />, url: `https://instagram.com/${liveInstagram.replace("@", "")}` },
              { icon: <Phone className="w-4 h-4 text-brand-amber" />, url: `https://wa.me/${liveWhatsapp.replace(/\+/g, "").replace(/\s/g, "")}` },
              { icon: <MapPin className="w-4 h-4 text-brand-amber" />, url: "https://maps.google.com" }
            ].map((soc, sIdx) => (
              <a
                key={sIdx}
                id={`soc-link-${sIdx}`}
                href={soc.url}
                target="_blank"
                rel="noopener"
                className="w-8 h-8 rounded-full border border-brand-amber/30 hover:border-brand-amber flex items-center justify-center hover:bg-surface transition-all duration-300"
              >
                {soc.icon}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}

// Decorative little star glyph block
function StarsDecor() {
  return (
    <span className="flex items-center space-x-1 inline-block select-none mr-1.5">
      <Star className="w-3.5 h-3.5 fill-brand-amber text-brand-amber animate-pulse" />
      <span className="text-sm font-serif text-brand-amber">★</span>
    </span>
  );
}

// Router default export wrapping public and admin page panels
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Website */}
        <Route path="/" element={<PublicWebsite />} />
        <Route path="/welcome/:token" element={<WelcomeBook />} />

        {/* Admin Section */}
        <Route path="/admin/login" element={<AdminLogin />} />
        
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="inquiries" element={<InquiryManager />} />
          <Route path="billing" element={<BillingManager />} />
          <Route path="availability" element={<AvailabilityCalendar />} />
          <Route path="pricing" element={<PricingManager />} />
          <Route path="gallery" element={<GalleryManager />} />
          <Route path="rooms" element={<RoomsEditor />} />
          <Route path="amenities" element={<AmenitiesEditor />} />
          <Route path="testimonials" element={<TestimonialsEditor />} />
          <Route path="welcome-book" element={<WelcomeBookManager />} />
          <Route path="site-content" element={<SiteContentEditor />} />
          <Route path="analytics" element={<AnalyticsDashboard />} />
        </Route>

        {/* Catch-all fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
