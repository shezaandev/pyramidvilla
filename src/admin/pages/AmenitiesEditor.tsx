import React, { useState, useEffect } from "react";
import { collection, onSnapshot, doc, setDoc, addDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../../lib/firebase";
import { showToast } from "../../components/Toast";
import { 
  Heart, 
  Plus, 
  Trash2, 
  Check, 
  Edit3, 
  HelpCircle, 
  Tag, 
  Activity,
  Award
} from "lucide-react";
import { AMENITIES } from "../../data";

interface Amenity {
  id: string;
  name: string;
  category: "included" | "request";
}

export function AmenitiesEditor() {
  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const [loading, setLoading] = useState(true);

  // New amenity states
  const [newName, setNewName] = useState("");
  const [newCat, setNewCat] = useState<"included" | "request">("included");

  // Inline edit states
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingCat, setEditingCat] = useState<"included" | "request">("included");

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "amenities"), (snapshot) => {
      if (snapshot.empty) {
        seedInitialAmenities();
      } else {
        const list = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Amenity[];
        setAmenities(list);
        setLoading(false);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "amenities");
    });

    return unsub;
  }, []);

  const seedInitialAmenities = async () => {
    try {
      console.log("Seeding amenities list to Firestore db...");
      const batch = writeBatch(db);
      AMENITIES.forEach((am) => {
        // Create custom short IDs
        const newDocRef = doc(collection(db, "amenities"));
        batch.set(newDocRef, {
          name: am.name,
          category: am.category,
          updatedAt: serverTimestamp()
        });
      });
      await batch.commit();
      showToast("Tariff and request amenities seeded successfully.");
    } catch (err: any) {
      showToast("Error seeding amenities: " + err.message, "error");
    }
  };

  const handleAddAmenity = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;

    try {
      await addDoc(collection(db, "amenities"), {
        name: trimmed,
        category: newCat,
        updatedAt: serverTimestamp()
      });
      showToast("New amenity registered successfully.");
      setNewName("");
    } catch (err: any) {
      showToast("Add failed: " + err.message, "error");
    }
  };

  const handleStartEdit = (am: Amenity) => {
    setEditingId(am.id);
    setEditingName(am.name);
    setEditingCat(am.category);
  };

  const handleSaveEdit = async (id: string) => {
    const trimmed = editingName.trim();
    if (!trimmed) return;

    try {
      await updateDoc(doc(db, "amenities", id), {
        name: trimmed,
        category: editingCat,
        updatedAt: serverTimestamp()
      });
      showToast("Amenity changes saved.");
      setEditingId(null);
    } catch (err: any) {
      showToast("Update failed: " + err.message, "error");
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${name}" from your amenities checklist?`)) {
      return;
    }

    try {
      await deleteDoc(doc(db, "amenities", id));
      showToast("Amenity removed successfully.");
    } catch (err: any) {
      showToast("Deletion unsaved: " + err.message, "error");
    }
  };

  // Grouped lists
  const includedList = amenities.filter(a => a.category === "included");
  const requestList = amenities.filter(a => a.category === "request");

  return (
    <div id="amenities-editor-root" className="space-y-8 animate-fade-in pb-12">
      {/* HEADER SECTION */}
      <div>
        <h2 className="font-cinzel text-2xl font-semibold tracking-wider text-[#F0E8D8] uppercase">
          Amenities & Features Checklist
        </h2>
        <p className="font-cormorant italic text-base text-[#A89880]">
          Edit or update lists of complementary facilities and special services available on guest request
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* ADD FORM PANEL (1 Column wide on desktops) */}
        <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 shadow-2xl h-fit">
          <div className="border-b border-[#5A4A3A]/30 pb-4 mb-6">
            <h3 className="font-cinzel text-sm uppercase tracking-widest text-[#E8A832] font-semibold flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#C8860A]" />
              Add Facility Item
            </h3>
          </div>

          <form onSubmit={handleAddAmenity} className="space-y-4 text-xs font-sans">
            <div>
              <label className="block text-[#A89880] uppercase tracking-wider mb-2 font-semibold">
                Facility / Service Name
              </label>
              <textarea
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Modern Projector or 24/7 Butler Service..."
                required
                rows={3}
                className="w-full bg-[#090705] text-[#F0E8D8] text-xs rounded-lg border border-[#5A4A3A] p-3 focus:border-[#C8860A] focus:outline-none placeholder-[#5A4A3A]"
              />
            </div>

            <div>
              <label className="block text-[#A89880] uppercase tracking-wider mb-2 font-semibold font-medium">
                Pricing / Inclusion Category
              </label>
              <select
                value={newCat}
                onChange={(e) => setNewCat(e.target.value as any)}
                className="w-full bg-[#090705] text-[#F0E8D8] text-xs rounded-lg border border-[#5A4A3A] px-3 py-2.5 focus:border-[#C8860A] focus:outline-none"
              >
                <option value="included" className="bg-[#160E08]">Complementary (Included in Base Price)</option>
                <option value="request" className="bg-[#160E08]">Chargeable (On-Demand / Requested Extra)</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full bg-[#7A1C1C] hover:bg-[#A82828] text-[#F0E8D8] py-3 rounded-lg text-xs uppercase tracking-widest font-semibold transition-all mt-6 shadow-md"
            >
              Add Amenity Item
            </button>
          </form>

          <div className="mt-8 pt-4 border-t border-[#5A4A3A]/20 text-[11px] text-[#A89880] leading-relaxed">
            <div className="flex items-start gap-1.5 text-[#E8A832] font-medium mb-1.5 uppercase font-serif">
              <Award className="w-4 h-4 shrink-0 text-[#C8860A]" />
              <span>Villa Marketing Tip:</span>
            </div>
            <p>Ensure that all premium hardware (e.g. Inverter Backup status, Bluetooth Music, Purified RO) is maintained accurate. Travelers filter villas based heavily on these features!</p>
          </div>
        </div>

        {/* LISTS MANAGER (2 columns wide on desktops) */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* COMPLEMENTARY AMENITIES SECTION */}
          <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 shadow-2xl">
            <h3 className="font-cinzel text-sm uppercase tracking-widest text-[#F0E8D8] border-b border-[#5A4A3A]/30 pb-4 mb-4 font-bold flex items-center justify-between">
              <span>Complementary Tariff inclusions ({includedList.length})</span>
              <span className="text-[10px] text-emerald-400 font-mono">Free Amenities</span>
            </h3>

            {loading ? (
              <div className="flex justify-center p-6">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#C8860A]"></div>
              </div>
            ) : includedList.length === 0 ? (
              <p className="text-xs text-[#A89880] py-4 text-center">List is empty</p>
            ) : (
              <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
                {includedList.map((a) => (
                  <div 
                    key={a.id} 
                    className="flex items-center justify-between bg-[#1f160e]/50 border border-[#5A4A3A]/20 p-3 rounded-lg text-xs hover:border-[#C8860A]/40 transition-colors"
                  >
                    {editingId === a.id ? (
                      <div className="flex items-center gap-2 flex-1 mr-3">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          className="flex-1 bg-[#090705] text-[#F0E8D8] border border-[#C8860A] rounded px-2 py-1 text-xs focus:outline-none"
                        />
                        <select
                          value={editingCat}
                          onChange={(e) => setEditingCat(e.target.value as any)}
                          className="bg-[#090705] text-[#F0E8D8] border border-[#5A4A3A] rounded p-1 text-[11px]"
                        >
                          <option value="included">In Tariff</option>
                          <option value="request">On Demand</option>
                        </select>
                      </div>
                    ) : (
                      <span className="font-sans font-medium text-[#F0E8D8]">{a.name}</span>
                    )}

                    <div className="flex gap-2 shrink-0">
                      {editingId === a.id ? (
                        <button
                          onClick={() => handleSaveEdit(a.id)}
                          className="p-1.5 rounded bg-emerald-950/40 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-900/40"
                          title="Save changes"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          onClick={() => handleStartEdit(a)}
                          className="p-1.5 rounded bg-neutral-800 hover:bg-neutral-700 text-[#A89880] border border-transparent hover:border-[#5A4A3A]/20"
                          title="Edit inline name"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <button
                        onClick={() => handleDelete(a.id, a.name)}
                        className="p-1.5 rounded bg-red-950/40 text-red-100 hover:bg-red-900/40 border border-red-500/10 hover:border-red-500/30"
                        title="Delete Amenity Item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* REQUEST CHARGEABLE AMENITIES SECTION */}
          <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 shadow-2xl">
            <h3 className="font-cinzel text-sm uppercase tracking-widest text-[#F0E8D8] border-b border-[#5A4A3A]/30 pb-4 mb-4 font-bold flex items-center justify-between">
              <span>Available On Request / Chargeable Extras ({requestList.length})</span>
              <span className="text-[10px] text-[#C8860A] font-mono">Chargeable Options</span>
            </h3>

            {loading ? (
              <div className="flex justify-center p-6">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#C8860A]"></div>
              </div>
            ) : requestList.length === 0 ? (
              <p className="text-xs text-[#A89880] py-4 text-center font-mono italic">No chargeable addons logged</p>
            ) : (
              <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
                {requestList.map((a) => (
                  <div 
                    key={a.id} 
                    className="flex items-center justify-between bg-[#1f160e]/50 border border-[#5A4A3A]/20 p-3 rounded-lg text-xs hover:border-[#C8860A]/40 transition-colors"
                  >
                    {editingId === a.id ? (
                      <div className="flex items-center gap-2 flex-1 mr-3">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          className="flex-1 bg-[#090705] text-[#F0E8D8] border border-[#C8860A] rounded px-2 py-1 text-xs focus:outline-none"
                        />
                        <select
                          value={editingCat}
                          onChange={(e) => setEditingCat(e.target.value as any)}
                          className="bg-[#090705] text-[#F0E8D8] border border-[#5A4A3A] rounded p-1 text-[11px]"
                        >
                          <option value="included">In Tariff</option>
                          <option value="request">On Demand</option>
                        </select>
                      </div>
                    ) : (
                      <span className="font-sans font-medium text-[#F0E8D8]">{a.name}</span>
                    )}

                    <div className="flex gap-2 shrink-0">
                      {editingId === a.id ? (
                        <button
                          onClick={() => handleSaveEdit(a.id)}
                          className="p-1.5 rounded bg-emerald-950/40 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-900/40"
                          title="Save changes"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          onClick={() => handleStartEdit(a)}
                          className="p-1.5 rounded bg-neutral-800 hover:bg-neutral-700 text-[#A89880] border border-transparent hover:border-[#5A4A3A]/20"
                          title="Edit inline name"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <button
                        onClick={() => handleDelete(a.id, a.name)}
                        className="p-1.5 rounded bg-red-950/40 text-red-100 hover:bg-red-900/40 border border-red-500/10 hover:border-red-500/30"
                        title="Delete Amenity Item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
export default AmenitiesEditor;
