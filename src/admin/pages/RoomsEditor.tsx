import React, { useState, useEffect, useRef } from "react";
import { collection, onSnapshot, doc, updateDoc, writeBatch, serverTimestamp, setDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../../lib/firebase";
import { uploadToCloudinary, deleteFromCloudinary } from "../../lib/cloudinary";
import { showToast } from "../../components/Toast";
import { 
  BedDouble, 
  Tag as TagIcon, 
  Crown, 
  FileEdit, 
  Upload, 
  ArrowUp, 
  ArrowDown, 
  X
} from "lucide-react";
import { ROOMS } from "../../data";

interface Room {
  id: string;
  numberName: string;
  highlight: string;
  description: string;
  tags: string[];
  image: string;
  cloudinaryPublicId?: string;
  isSpecial?: boolean;
  order: number;
}

export function RoomsEditor() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [replacingImage, setReplacingImage] = useState(false);

  // Edit form states
  const [editRoom, setEditRoom] = useState<Room | null>(null);
  const [numberName, setNumberName] = useState("");
  const [highlight, setHighlight] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [isSpecial, setIsSpecial] = useState(false);
  const [newTagInput, setNewTagInput] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "rooms"), (snapshot) => {
      if (snapshot.empty) {
        // Seed initial room data if Firestore is currently empty
        seedInitialRooms();
      } else {
        const list = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Room[];
        list.sort((a, b) => a.order - b.order);
        setRooms(list);
        setLoading(false);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "rooms");
    });

    return unsub;
  }, []);

  const seedInitialRooms = async () => {
    try {
      console.log("Seeding rooms dataset to Firestore...");
      const batch = writeBatch(db);
      ROOMS.forEach((r, idx) => {
        const roomRef = doc(db, "rooms", r.id);
        batch.set(roomRef, {
          numberName: r.numberName,
          highlight: r.highlight,
          description: r.description || "Spacious luxury room.",
          tags: r.tags || [],
          image: r.image,
          isSpecial: !!r.isSpecial,
          order: idx + 1,
          cloudinaryPublicId: "", // no cloudinary file initially
          updatedAt: serverTimestamp()
        });
      });
      await batch.commit();
      showToast("Default bedrooms seeded successfully.");
    } catch (err: any) {
      showToast("Error seeding rooms: " + err.message, "error");
    }
  };

  const handleOpenEdit = (r: Room) => {
    setEditRoom(r);
    setNumberName(r.numberName);
    setHighlight(r.highlight);
    setDescription(r.description);
    setTags(r.tags || []);
    setIsSpecial(!!r.isSpecial);
    setNewTagInput("");
  };

  // Add tag logic
  const handleAddTag = () => {
    const trimmed = newTagInput.trim();
    if (!trimmed) return;
    if (tags.includes(trimmed)) {
      showToast("Tag is already listed.", "info");
      return;
    }
    setTags([...tags, trimmed]);
    setNewTagInput("");
  };

  // Remove tag logic
  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  // Key press listener inside tag input
  const handleTagInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddTag();
    }
  };

  // Replace photo trigger
  const handleReplaceImageClick = () => {
    fileInputRef.current?.click();
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!editRoom) return;
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setReplacingImage(true);
      showToast("Uploading room image to Cloudinary...", "info");

      try {
        const uploadResult = await uploadToCloudinary(file);
        
        // Delete previous image from Cloudinary if existed
        if (editRoom.cloudinaryPublicId) {
          await deleteFromCloudinary(editRoom.cloudinaryPublicId).catch(err => {
            console.warn("Could not delete old image from Cloudinary:", err);
          });
        }

        // Apply immediately to the active form state
        setEditRoom({
          ...editRoom,
          image: uploadResult.url,
          cloudinaryPublicId: uploadResult.publicId
        });

        showToast("Room photograph replaced. Click Save to log permanently.", "success");
      } catch (err: any) {
        showToast("Failed to upload room image: " + err.message, "error");
      } finally {
        setReplacingImage(false);
      }
    }
  };

  // Submit edit saving metadata back to Firestore
  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editRoom) return;

    try {
      await updateDoc(doc(db, "rooms", editRoom.id), {
        numberName,
        highlight,
        description,
        tags,
        isSpecial,
        image: editRoom.image,
        cloudinaryPublicId: editRoom.cloudinaryPublicId || "",
        updatedAt: serverTimestamp()
      });

      showToast(`${numberName} updated successfully.`);
      setEditRoom(null);
    } catch (err: any) {
      showToast("Failed to save room details: " + err.message, "error");
    }
  };

  // Shift order of rooms
  const handleShiftOrder = async (idx: number, direction: "up" | "down") => {
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= rooms.length) return;

    const current = rooms[idx];
    const swap = rooms[swapIdx];

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, "rooms", current.id), { order: swap.order });
      batch.update(doc(db, "rooms", swap.id), { order: current.order });
      await batch.commit();
      showToast("Room layout arrangement modified.");
    } catch (err: any) {
      showToast("Reorder failed: " + err.message, "error");
    }
  };

  return (
    <div id="rooms-editor-root" className="space-y-8 animate-fade-in pb-12">
      {/* HEADER SECTION */}
      <div>
        <h2 className="font-cinzel text-2xl font-semibold tracking-wider text-[#F0E8D8] uppercase">
          Bedrooms Editor
        </h2>
        <p className="font-cormorant italic text-base text-[#A89880]">
          Customize guest room names, highlights, tags, description texts, and cover imagery
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center p-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#C8860A]"></div>
        </div>
      ) : (
        /* ROOM CARD GRID */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {rooms.map((r, index) => (
            <div 
              key={r.id} 
              className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl overflow-hidden shadow-2xl flex flex-col justify-between group"
            >
              <div className="aspect-video relative bg-black overflow-hidden">
                <img 
                  src={r.image} 
                  alt={r.numberName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                />
                
                {r.isSpecial && (
                  <div className="absolute top-3 left-3 bg-[#7A1C1C] border border-[#C8860A]/40 px-2.5 py-1 rounded text-[9px] uppercase font-bold tracking-widest text-[#F0E8D8] flex items-center gap-1">
                    <Crown className="w-3 h-3 text-[#E8A832]" />
                    <span>Crown Jewel Suite</span>
                  </div>
                )}
                <div className="absolute top-3 right-3 bg-[#090705]/85 border border-[#5A4A3A]/30 text-[10px] px-2.5 py-0.5 rounded text-[#A89880] font-mono select-none">
                  Arrange Order: #{r.order}
                </div>
              </div>

              <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-cinzel text-base tracking-widest font-bold text-[#E8A832]">
                    {r.numberName}
                  </h3>
                  <p className="font-cormorant italic text-sm text-[#A89880] mt-1">{r.highlight}</p>
                  <p className="text-xs text-[#A89880] leading-relaxed mt-3 font-sans line-clamp-3">
                    {r.description}
                  </p>
                </div>

                <div className="space-y-4 pt-4 border-t border-[#5A4A3A]/20">
                  {/* Tags */}
                  <div className="flex flex-wrap gap-1.5">
                    {r.tags && r.tags.map((t) => (
                      <span 
                        key={t} 
                        className="bg-[#221409] text-[#A89880] border border-[#5A4A3A]/30 text-[9px] px-2 py-0.5 rounded font-medium"
                      >
                        {t}
                      </span>
                    ))}
                  </div>

                  {/* Actions footer */}
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex gap-1.5">
                      <button
                        disabled={index === 0}
                        onClick={() => handleShiftOrder(index, "up")}
                        className="p-1.5 bg-[#090705] hover:bg-[#221409] rounded border border-[#5A4A3A]/30 text-[#A89880] hover:text-[#F0E8D8] disabled:opacity-25"
                        title="Arrange Up"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        disabled={index === rooms.length - 1}
                        onClick={() => handleShiftOrder(index, "down")}
                        className="p-1.5 bg-[#090705] hover:bg-[#221409] rounded border border-[#5A4A3A]/30 text-[#A89880] hover:text-[#F0E8D8] disabled:opacity-25"
                        title="Arrange Down"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      onClick={() => handleOpenEdit(r)}
                      className="inline-flex items-center gap-1.5 bg-[#7A1C1C] hover:bg-[#A82828] text-white px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors"
                    >
                      <FileEdit className="w-3.5 h-3.5" />
                      <span>Edit Bedroom details</span>
                    </button>
                  </div>
                </div>

              </div>
            </div>
          ))}
        </div>
      )}

      {/* EDITING INTERACTIVE DRAWER MODAL */}
      {editRoom && (
        <div className="fixed inset-0 bg-black/85 flex items-center justify-center p-4 z-50">
          <div className="bg-[#160E08] border border-[#5A4A3A] rounded-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto pr-2">
            <div className="flex items-center justify-between border-b border-[#5A4A3A]/30 pb-3">
              <h3 className="font-cinzel text-sm uppercase tracking-widest text-[#E8A832] font-semibold flex items-center gap-2">
                <BedDouble className="w-4 h-4 text-[#C8860A]" />
                Edit: {editRoom.numberName}
              </h3>
              <button onClick={() => setEditRoom(null)} className="text-[#A89880] hover:text-[#F0E8D8]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRoom} className="space-y-4 text-xs font-sans">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[#A89880] mb-1 uppercase font-bold">Room Name</label>
                  <input
                    type="text"
                    value={numberName}
                    onChange={(e) => setNumberName(e.target.value)}
                    required
                    className="w-full bg-[#090705] text-[#F0E8D8] rounded border border-[#5A4A3A] p-2 focus:border-[#C8860A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[#A89880] mb-1 uppercase font-bold">Highlight Subtitle</label>
                  <input
                    type="text"
                    value={highlight}
                    onChange={(e) => setHighlight(e.target.value)}
                    required
                    className="w-full bg-[#090705] text-[#F0E8D8] rounded border border-[#5A4A3A] p-2 focus:border-[#C8860A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#A89880] mb-1 uppercase font-bold">In-Depth Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                  required
                  className="w-full bg-[#090705] text-[#F0E8D8] rounded border border-[#5A4A3A] p-2 focus:border-[#C8860A] focus:outline-none leading-relaxed"
                />
              </div>

              {/* Tag modifier */}
              <div>
                <label className="block text-[#A89880] mb-1.5 uppercase font-bold flex items-center gap-1.5">
                  <TagIcon className="w-3.5 h-3.5" />
                  <span>Interactive Amenities Tags</span>
                </label>
                
                <div className="space-y-2">
                  {/* Current pills */}
                  <div className="flex flex-wrap gap-1.5 bg-[#090705] p-2 rounded-lg border border-[#5A4A3A]/40 min-h-[36px]">
                    {tags.length === 0 ? (
                      <span className="text-[#5A4A3A] italic italic text-[11px] p-0.5">No tags specified</span>
                    ) : (
                      tags.map(t => (
                        <span 
                          key={t}
                          className="bg-[#221409] text-[#A89880] border border-[#5A4A3A] text-[9px] font-bold px-2.5 py-1 rounded-md flex items-center gap-1.5"
                        >
                          <span>{t}</span>
                          <button 
                            type="button" 
                            onClick={() => handleRemoveTag(t)}
                            className="text-red-400 hover:text-red-200 text-[10px] font-bold"
                          >
                            ✕
                          </button>
                        </span>
                      ))
                    )}
                  </div>

                  {/* Add Input */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newTagInput}
                      onChange={(e) => setNewTagInput(e.target.value)}
                      onKeyDown={handleTagInputKeyDown}
                      placeholder="e.g. Balcony Access (Press Enter to append)"
                      className="flex-1 bg-[#090705] text-[#F0E8D8] rounded border border-[#5A4A3A] px-3 py-2 focus:border-[#C8860A] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddTag}
                      className="px-4 py-2 bg-[#221409] border border-[#C8860A]/40 hover:border-[#C8860A] text-[#E8A832] rounded font-bold uppercase tracking-wider"
                    >
                      Add tag
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <label className="flex items-center gap-2 cursor-pointer font-bold uppercase tracking-wide text-[#A89880]">
                  <input
                    type="checkbox"
                    checked={isSpecial}
                    onChange={(e) => setIsSpecial(e.target.checked)}
                    className="w-4 h-4 bg-[#090705] border-[#5A4A3A] text-[#7A1C1C] focus:ring-0 rounded"
                  />
                  <span>Mark as Crown Jewel Room</span>
                </label>

                {/* Cover replace button */}
                <div>
                  <label className="block text-[#A89880] mb-1.5 uppercase font-bold">Replace Bedroom photo</label>
                  <button
                    type="button"
                    disabled={replacingImage}
                    onClick={handleReplaceImageClick}
                    className="w-full flex items-center justify-center gap-2 bg-[#090705] hover:bg-[#221409] text-[#A89880] border border-[#5A4A3A] px-3 py-2 rounded-lg font-bold uppercase tracking-widest disabled:opacity-40"
                  >
                    <Upload className="w-4 h-4" />
                    <span>{replacingImage ? "Uploading new photo..." : "Upload Cover Image"}</span>
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    onChange={handleImageFileChange}
                    className="hidden"
                  />
                </div>
              </div>

              {/* Cover Thumbnail view in modal */}
              <div className="pt-2">
                <span className="block text-[#A89880] mb-1 uppercase font-bold text-[9px]">Photo cover preview</span>
                <img src={editRoom.image} alt="Room thumbnail block" referrerPolicy="no-referrer" className="h-24 w-full object-cover rounded border border-[#5A4A3A]/40" />
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t border-[#5A4A3A]/20">
                <button
                  type="button"
                  onClick={() => setEditRoom(null)}
                  className="px-4 py-2.5 bg-[#221409] rounded border border-[#5A4A3A]/50 uppercase tracking-widest font-bold text-[#A89880]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={replacingImage}
                  className="px-5 py-2.5 bg-[#7A1C1C] hover:bg-[#A82828] text-white rounded uppercase tracking-widest font-bold disabled:opacity-45"
                >
                  Save Bedroom
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
export default RoomsEditor;
