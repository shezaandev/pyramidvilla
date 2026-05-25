import React, { useState, useEffect } from "react";
import { collection, onSnapshot, doc, addDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../../lib/firebase";
import { showToast } from "../../components/Toast";
import { Star, MessageSquareCode, Plus, Trash2, Edit, Save, X } from "lucide-react";
import { TESTIMONIALS } from "../../data";

interface Testimonial {
  id: string;
  guestName: string;
  occasion: string;
  quote: string;
  stars: number;
}

export function TestimonialsEditor() {
  const [reviews, setReviews] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);

  // Form block triggers
  const [showAddForm, setShowAddForm] = useState(false);
  const [editReview, setEditReview] = useState<Testimonial | null>(null);

  // Form Values
  const [guestName, setGuestName] = useState("");
  const [occasion, setOccasion] = useState("");
  const [quote, setQuote] = useState("");
  const [stars, setStars] = useState<number>(5);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "testimonials"), (snapshot) => {
      if (snapshot.empty) {
        seedInitialReviews();
      } else {
        const list = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Testimonial[];
        setReviews(list);
        setLoading(false);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "testimonials");
    });

    return unsubscribe;
  }, []);

  const seedInitialReviews = async () => {
    try {
      console.log("Seeding testimonials list to Firestore db...");
      const batch = writeBatch(db);
      TESTIMONIALS.forEach((t) => {
        const newRef = doc(collection(db, "testimonials"));
        batch.set(newRef, {
          guestName: t.guestName,
          occasion: t.occasion || "Luxury Trip",
          quote: t.quote,
          stars: t.stars || 5,
          updatedAt: serverTimestamp()
        });
      });
      await batch.commit();
      showToast("Default guest reviews seeded successfully.");
    } catch (err: any) {
      showToast("Error seeding reviews: " + err.message, "error");
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const guest = guestName.trim();
    const occ = occasion.trim();
    const textMsg = quote.trim();

    if (!guest || !textMsg) {
      showToast("Please provide guest name and quote body.", "error");
      return;
    }

    try {
      await addDoc(collection(db, "testimonials"), {
        guestName: guest.toUpperCase(),
        occasion: occ ? occ.toUpperCase() : "VACATION STAY",
        quote: textMsg,
        stars: Number(stars),
        updatedAt: serverTimestamp()
      });

      showToast("Review published successfully!");
      setShowAddForm(false);
      resetForm();
    } catch (err: any) {
      showToast("Publish failed: " + err.message, "error");
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editReview) return;

    try {
      await updateDoc(doc(db, "testimonials", editReview.id), {
        guestName: guestName.toUpperCase(),
        occasion: occasion ? occasion.toUpperCase() : "VACATION STAY",
        quote: quote,
        stars: Number(stars),
        updatedAt: serverTimestamp()
      });

      showToast("Review modifications logged.");
      setEditReview(null);
      resetForm();
    } catch (err: any) {
      showToast("Modification failed: " + err.message, "error");
    }
  };

  const resetForm = () => {
    setGuestName("");
    setOccasion("");
    setQuote("");
    setStars(5);
  };

  const openEditModal = (t: Testimonial) => {
    setEditReview(t);
    setGuestName(t.guestName);
    setOccasion(t.occasion || "");
    setQuote(t.quote);
    setStars(t.stars);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete the testimonial rating from "${name}"?`)) {
      return;
    }

    try {
      await deleteDoc(doc(db, "testimonials", id));
      showToast("Review deleted successfully.");
    } catch (err: any) {
      showToast("Deletion failed: " + err.message, "error");
    }
  };

  // Render stars block
  const renderStars = (count: number) => {
    const starArr = [];
    for (let i = 0; i < 5; i++) {
      starArr.push(
        <Star 
          key={i} 
          className={`w-3.5 h-3.5 ${i < count ? "text-[#E8A832] fill-[#E8A832]" : "text-[#5A4A3A]"}`} 
        />
      );
    }
    return <div className="flex gap-0.5">{starArr}</div>;
  };

  return (
    <div id="testimonials-editor-root" className="space-y-8 animate-fade-in pb-12">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-cinzel text-2xl font-semibold tracking-wider text-[#F0E8D8] uppercase">
            Guest Testimonials Editor
          </h2>
          <p className="font-cormorant italic text-base text-[#A89880]">
            Feature outstanding client check-in reviews to demonstrate high luxury and service quality
          </p>
        </div>

        <button
          onClick={() => { resetForm(); setShowAddForm(true); }}
          className="inline-flex items-center gap-2 bg-[#7A1C1C] hover:bg-[#A82828] text-white px-5 py-3 rounded-lg text-xs uppercase tracking-widest font-semibold transition-all shadow-md"
        >
          <Plus className="w-4 h-4" />
          <span>Add Guest Review</span>
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center p-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#C8860A]"></div>
        </div>
      ) : reviews.length === 0 ? (
        <div className="text-center bg-[#160E08] border border-[#5A4A3A]/40 p-12 rounded-xl text-[#A89880] space-y-2">
          <MessageSquareCode className="w-10 h-10 mx-auto text-[#5A4A3A] opacity-35" />
          <p className="text-xs font-mono">No customer logs found</p>
        </div>
      ) : (
        /* REVIEWS LIST MAPPED */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reviews.map((r) => (
            <div 
              key={r.id} 
              className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 shadow-2xl flex flex-col justify-between hover:border-[#C8860A]/40 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  {renderStars(r.stars)}
                  <span className="text-[9px] font-sans font-bold uppercase tracking-widest text-[#E8A832] bg-[#221409] px-2 py-0.5 rounded border border-[#C8860A]/20">
                    {r.occasion || "Trip Stay"}
                  </span>
                </div>

                <p className="font-cormorant italic text-base text-[#F0E8D8] leading-relaxed line-clamp-5">
                  "{r.quote}"
                </p>
              </div>

              <div className="border-t border-[#5A4A3A]/20 pt-4 mt-6 flex items-center justify-between">
                <div>
                  <h4 className="font-sans text-xs uppercase tracking-wider font-bold text-[#F0E8D8]">
                    {r.guestName}
                  </h4>
                  <span className="text-[9px] text-[#A89880] uppercase tracking-widest font-semibold font-serif block mt-0.5">Verified AuraStay Guest</span>
                </div>

                <div className="flex gap-1">
                  <button
                    onClick={() => openEditModal(r)}
                    className="p-2 bg-[#221409] hover:bg-[#2E1C0C] text-[#E8A832] rounded border border-[#C8860A]/15 transition-colors"
                    title="Edit review"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(r.id, r.guestName)}
                    className="p-2 bg-red-950/30 text-red-400 hover:bg-neutral-900 border border-transparent hover:border-red-900/30 rounded transition-colors"
                    title="Delete review"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}

      {/* ADD OR EDIT DRAWER MODALS */}
      {(showAddForm || editReview) && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-[#160E08] border border-[#5A4A3A] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#5A4A3A]/25 pb-3">
              <h3 className="font-cinzel text-sm uppercase tracking-widest text-[#E8A832] font-semibold">
                {editReview ? `Modify Review: ${guestName}` : "Create Guest Testimonial"}
              </h3>
              <button 
                onClick={() => { setShowAddForm(false); setEditReview(null); }} 
                className="text-[#A89880] hover:text-[#F0E8D8]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={editReview ? handleEditSubmit : handleAddSubmit} className="space-y-4 text-xs font-sans">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[#A89880] mb-1.5 uppercase font-semibold">Guest Full Name</label>
                  <input
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="e.g. PRIYA S."
                    required
                    className="w-full bg-[#090705] text-[#F0E8D8] rounded border border-[#5A4A3A] px-3 py-2 focus:border-[#C8860A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[#A89880] mb-1.5 uppercase font-semibold">Occasion / Party Tag</label>
                  <input
                    type="text"
                    value={occasion}
                    onChange={(e) => setOccasion(e.target.value)}
                    placeholder="e.g. 30th Birthday"
                    className="w-full bg-[#090705] text-[#F0E8D8] rounded border border-[#5A4A3A] px-3 py-2 focus:border-[#C8860A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#A89880] mb-1.5 uppercase font-semibold">Rating star index (1-5)</label>
                <select
                  value={stars}
                  onChange={(e) => setStars(Number(e.target.value))}
                  className="w-full bg-[#090705] text-[#F0E8D8] rounded border border-[#5A4A3A] px-3 py-2"
                >
                  <option value={5}>⭐⭐⭐⭐⭐ 5 Stars (Highly Premium)</option>
                  <option value={4}>⭐⭐⭐⭐ 4 Stars (Satisfactory)</option>
                  <option value={3}>⭐⭐⭐ 3 Stars (Average check-in)</option>
                  <option value={2}>⭐⭐ 2 Stars (Minor criticisms)</option>
                  <option value={1}>⭐ 1 Star (Substandard)</option>
                </select>
              </div>

              <div>
                <label className="block text-[#A89880] mb-1.5 uppercase font-semibold">Review content quote description</label>
                <textarea
                  value={quote}
                  onChange={(e) => setQuote(e.target.value)}
                  placeholder="Insert guest quotes, staying feedbacks, swimming pool comments here..."
                  rows={5}
                  required
                  className="w-full bg-[#090705] text-[#F0E8D8] rounded border border-[#5A4A3A] p-3 focus:outline-none focus:border-[#C8860A] leading-relaxed"
                />
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t border-[#5A4A3A]/20">
                <button
                  type="button"
                  onClick={() => { setShowAddForm(false); setEditReview(null); }}
                  className="px-4 py-2.5 bg-[#221409] hover:bg-[#2E1C0C] rounded border border-[#5A4A3A]/50 uppercase text-[10px] font-bold text-[#A89880]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#7A1C1C] hover:bg-[#A82828] text-white rounded uppercase text-[10px] font-bold tracking-widest shadow-lg"
                >
                  {editReview ? "Update Review" : "Publish Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
export default TestimonialsEditor;
