import React, { useState, useEffect, useRef } from "react";
import { collection, onSnapshot, doc, addDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp, query, orderBy } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../../lib/firebase";
import { uploadToCloudinary, deleteFromCloudinary } from "../../lib/cloudinary";
import { showToast } from "../../components/Toast";
import { 
  Images, 
  Upload, 
  Trash2, 
  Edit, 
  ArrowUp, 
  ArrowDown, 
  Tag, 
  Grid, 
  Plus, 
  Filter, 
  X,
  FileEdit
} from "lucide-react";

interface GalleryImage {
  id: string;
  url: string;
  cloudinaryPublicId: string;
  caption: string;
  category: "Exterior" | "Interior" | "Pool" | "Dining" | "Bedroom";
  order: number;
  span?: string;
  uploadedAt?: any;
}

const getSpanLabel = (span: string | undefined): string => {
  if (!span || span === "default") return "Default (Original Size)";
  if (span === "grid-span-1" || span === "col-span-1") return "Single Column (1x)";
  if (span === "grid-span-2" || span === "sm:col-span-2 col-span-1") return "Double Column (2x)";
  if (span === "grid-span-full" || span === "col-span-full") return "Full Row Width (3x)";
  return span;
};

export function GalleryManager() {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [activeTab, setActiveTab] = useState<string>("All");

  // Selection state for forms
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [editImage, setEditImage] = useState<GalleryImage | null>(null);

  // Form parameters
  const [caption, setCaption] = useState("");
  const [category, setCategory] = useState<"Exterior" | "Interior" | "Pool" | "Dining" | "Bedroom">("Exterior");
  const [span, setSpan] = useState<string>("default");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFileUrl, setSelectedFileUrl] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const q = query(collection(db, "gallery"), orderBy("order", "asc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as GalleryImage[];
      setImages(list);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "gallery");
    });

    return unsubscribe;
  }, []);

  // Filter category
  const filteredImages = activeTab === "All" 
    ? images 
    : images.filter(img => img.category === activeTab);

  // File selected handler
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setSelectedFileUrl(URL.createObjectURL(file));
    }
  };

  // Submit trigger to save the image (uploading to Cloudinary, then Firestore metadata save)
  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      showToast("Please choose a photograph file first.", "error");
      return;
    }

    setUploading(true);
    setUploadProgress(5);
    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 95) {
          clearInterval(interval);
          return 95;
        }
        return prev + Math.floor(Math.random() * 15) + 5;
      });
    }, 150);

    try {
      showToast("Uploading file to Cloudinary...", "info");
      const uploadResult = await uploadToCloudinary(selectedFile);
      
      clearInterval(interval);
      setUploadProgress(100);

      // Calculate next available order
      const nextOrder = images.length > 0 
        ? Math.max(...images.map(img => img.order)) + 1 
        : 1;

      await addDoc(collection(db, "gallery"), {
        id: Math.random().toString(36).substring(2, 9),
        url: uploadResult.url,
        cloudinaryPublicId: uploadResult.publicId,
        caption: caption || "Luxury Pyramid Villa Photo",
        category,
        order: nextOrder,
        span: span || "default",
        uploadedAt: serverTimestamp()
      });

      showToast("Photo uploaded to Gallery successfully!");
      setShowUploadModal(false);
      resetForm();
    } catch (err: any) {
      clearInterval(interval);
      console.error("Upload error details:", err);
      showToast(err.message || "Failed to upload image.", "error");
    } finally {
      clearInterval(interval);
      setTimeout(() => {
        setUploading(false);
        setUploadProgress(0);
      }, 300);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editImage) return;

    try {
      await updateDoc(doc(db, "gallery", editImage.id), {
        caption,
        category,
        span,
        updatedAt: serverTimestamp()
      });
      showToast("Photo metadata updated successfully.");
      setEditImage(null);
      resetForm();
    } catch (err: any) {
      showToast("Update failed: " + err.message, "error");
    }
  };

  const resetForm = () => {
    setCaption("");
    setCategory("Exterior");
    setSpan("default");
    setSelectedFile(null);
    setSelectedFileUrl("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const openEditModal = (img: GalleryImage) => {
    setEditImage(img);
    setCaption(img.caption);
    setCategory(img.category);
    setSpan(img.span || "default");
  };

  // Delete Image from layout and storage
  const handleDeleteImage = async (img: GalleryImage) => {
    if (!window.confirm("Are you sure you want to permanently delete this photo from the gallery?")) {
      return;
    }

    try {
      showToast("Removing photo from gallery...", "info");

      // Step 1: Always delete from Firestore first — this is the source of truth for the gallery
      await deleteDoc(doc(db, "gallery", img.id));

      // Step 2: Attempt Cloudinary deletion in the background — if it fails, log it but don't
      // block the user or show an error, since the image is already removed from the gallery display
      if (img.cloudinaryPublicId) {
        deleteFromCloudinary(img.cloudinaryPublicId).catch((err) => {
          console.warn(
            "Cloudinary cleanup failed (image removed from gallery but may remain in Cloudinary storage):",
            err.message
          );
        });
      }

      showToast("Photo successfully removed from gallery.", "success");
    } catch (err: any) {
      showToast("Delete failed: " + err.message, "error");
    }
  };

  // Safe up/down O(1) order shifting
  const handleShiftOrder = async (idx: number, direction: "up" | "down") => {
    const swapWithIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapWithIdx < 0 || swapWithIdx >= filteredImages.length) return;

    const currentImg = filteredImages[idx];
    const swapImg = filteredImages[swapWithIdx];

    try {
      const batch = writeBatch(db);
      
      // Swap order ID parameters
      batch.update(doc(db, "gallery", currentImg.id), { order: swapImg.order });
      batch.update(doc(db, "gallery", swapImg.id), { order: currentImg.order });

      await batch.commit();
    } catch (err: any) {
      showToast("Reorder shifting unsuccessful: " + err.message, "error");
    }
  };

  const categoriesList = ["All", "Exterior", "Interior", "Pool", "Dining", "Bedroom"];

  return (
    <div id="gallery-manager-root" className="space-y-8 animate-fade-in pb-12">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-cinzel text-2xl font-semibold tracking-wider text-[#F0E8D8] uppercase">
            Image Gallery Manager
          </h2>
          <p className="font-cormorant italic text-base text-[#A89880]">
            Upload, reorder, adjust grid widths, and specify categories for website images
          </p>
        </div>

        <button
          onClick={() => setShowUploadModal(true)}
          className="inline-flex items-center gap-2 bg-[#7A1C1C] hover:bg-[#A82828] text-white px-5 py-3 rounded-lg text-xs uppercase tracking-widest font-semibold transition-all shadow-md"
        >
          <Upload className="w-4 h-4" />
          <span>Upload Gallery Image</span>
        </button>
      </div>

      {/* FILTER TABS */}
      <div className="flex flex-wrap gap-2 border-b border-[#5A4A3A]/30 pb-3">
        {categoriesList.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveTab(cat)}
            className={`px-4 py-2 text-xs uppercase font-sans tracking-widest font-bold border rounded-lg transition-all ${
              activeTab === cat 
                ? "bg-[#7A1C1C] text-[#F0E8D8] border-[#C8860A]/60" 
                : "bg-[#160E08] text-[#A89880] border-transparent hover:border-[#5A4A3A]/40"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center p-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#C8860A]"></div>
        </div>
      ) : filteredImages.length === 0 ? (
        <div className="text-center bg-[#160E08] border border-[#5A4A3A]/30 p-12 rounded-xl text-[#A89880] space-y-2">
          <Images className="w-10 h-10 mx-auto text-[#5A4A3A] opacity-40" />
          <p className="text-xs">No photographs added in Category "{activeTab}" yet.</p>
        </div>
      ) : (
        /* GALLERIES LIST */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredImages.map((img, index) => {
            return (
              <div 
                key={img.id} 
                className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl overflow-hidden shadow-2xl flex flex-col justify-between group relative"
              >
                {/* Image panel */}
                <div className="aspect-video relative bg-[#090705] overflow-hidden">
                  <img 
                    src={img.url} 
                    alt={img.caption}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                  />
                  <div className="absolute top-2 left-2 bg-[#090705]/80 border border-[#5A4A3A]/30 text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded text-[#E8A832]">
                    {img.category}
                  </div>
                  <div className="absolute top-2 right-2 bg-[#090705]/80 border border-[#5A4A3A]/30 text-[9px] uppercase font-mono px-2 py-0.5 rounded text-[#A89880]">
                    Index: #{img.order}
                  </div>
                </div>

                {/* Metadata content */}
                <div className="p-4 space-y-3">
                  <p className="text-xs text-[#F0E8D8] font-sans font-medium line-clamp-2 min-h-[32px]">
                    {img.caption}
                  </p>
                  
                  <div className="text-[10px] text-[#A89880] flex items-center justify-between font-mono select-none">
                    <span>Width: <strong className="text-[#C8860A]">{getSpanLabel(img.span)}</strong></span>
                  </div>
                </div>

                {/* Operations buttons */}
                <div className="p-3 bg-[#090705]/40 border-t border-[#5A4A3A]/20 flex items-center justify-between">
                  <div className="flex gap-1">
                    <button
                      disabled={index === 0}
                      onClick={() => handleShiftOrder(index, "up")}
                      className="p-1 text-[#A89880] hover:text-[#F0E8D8] hover:bg-[#221409] border border-transparent hover:border-[#5A4A3A]/20 rounded disabled:opacity-20"
                      title="Move Up in Array Layout"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      disabled={index === filteredImages.length - 1}
                      onClick={() => handleShiftOrder(index, "down")}
                      className="p-1 text-[#A89880] hover:text-[#F0E8D8] hover:bg-[#221409] border border-transparent hover:border-[#5A4A3A]/20 rounded disabled:opacity-20"
                      title="Move Down in Array Layout"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => openEditModal(img)}
                      className="p-1 rounded bg-[#221409]/60 text-[#E8A832] border border-[#C8860A]/10 hover:border-[#C8860A]/40 transition-colors"
                      title="Edit metadata"
                    >
                      <FileEdit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteImage(img)}
                      className="p-1 rounded bg-red-950/40 text-red-400 border border-red-500/10 hover:border-red-500/40 transition-colors"
                      title="Delete photograph"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* UPLOAD MODAL */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-[#160E08] border border-[#5A4A3A] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#5A4A3A]/30 pb-3">
              <h3 className="font-cinzel text-sm uppercase tracking-widest text-[#E8A832] font-semibold">
                Upload New Image
              </h3>
              <button onClick={() => setShowUploadModal(false)} className="text-[#A89880] hover:text-[#F0E8D8]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block text-[#A89880] mb-2 uppercase font-semibold">Choose Photograph File</label>
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-[#090705] border-2 border-dashed border-[#5A4A3A]/50 hover:border-[#C8860A] rounded-lg p-6 text-center cursor-pointer transition-colors"
                >
                  {selectedFileUrl ? (
                    <img src={selectedFileUrl} alt="Upload preview" className="max-h-36 mx-auto rounded object-contain mb-2" />
                  ) : (
                    <div className="space-y-1 py-4 text-[#A89880]">
                      <Upload className="w-8 h-8 mx-auto text-[#5A4A3A]" />
                      <p className="font-medium">Drag-and-drop or click to browse files</p>
                      <p className="text-[10px] text-[#5A4A3A]">Supports JPEG, PNG up to 8MB</p>
                    </div>
                  )}
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#A89880] mb-1.5 uppercase font-semibold">Image Caption</label>
                <input
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="e.g. Stunning Private Infinity Pool with pyramid reflections..."
                  required
                  className="w-full bg-[#090705] text-[#F0E8D8] px-3 py-2 rounded border border-[#5A4A3A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[#A89880] mb-1.5 uppercase font-semibold">Category Grid</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full bg-[#090705] text-[#F0E8D8] px-3 py-2.5 rounded border border-[#5A4A3A]"
                  >
                    <option value="Exterior">Exterior</option>
                    <option value="Interior">Interior</option>
                    <option value="Pool">Pool</option>
                    <option value="Dining">Dining</option>
                    <option value="Bedroom">Bedroom</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[#A89880] mb-1.5 uppercase font-semibold">Tailwind Grid Span</label>
                  <select
                    value={span}
                    onChange={(e) => setSpan(e.target.value)}
                    className="w-full bg-[#090705] text-[#F0E8D8] px-3 py-2.5 rounded border border-[#5A4A3A]"
                  >
                    <option value="default">Default (Original Size)</option>
                    <option value="grid-span-1">Single Column (1x)</option>
                    <option value="grid-span-2">Double Column (2x)</option>
                    <option value="grid-span-full">Full Row Width (3x)</option>
                  </select>
                </div>
              </div>

              {uploading && (
                <div className="space-y-2 py-2 animate-fade-in bg-[#090705]/50 border border-[#5A4A3A]/30 rounded-lg p-3">
                  <div className="flex justify-between text-[11px] font-sans font-semibold text-[#E8A832]">
                    <span>Uploading Photograph Assets...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-[#090705] border border-[#5A4A3A]/40 rounded-full h-2.5 overflow-hidden">
                    <div 
                      className="bg-gradient-to-r from-[#7A1C1C] to-[#C8860A] h-full rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex gap-2 justify-end pt-3">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 bg-[#221409] hover:bg-[#2E1C0C] rounded border border-[#5A4A3A]/40 uppercase text-[10px] font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-5 py-2 bg-[#7A1C1C] hover:bg-[#A82828] text-white rounded uppercase text-[10px] font-bold disabled:opacity-40"
                >
                  {uploading ? "Uploading & Writing..." : "Confirm Upload"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* METADATA EDIT MODAL */}
      {editImage && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-[#160E08] border border-[#5A4A3A] rounded-xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#5A4A3A]/30 pb-3">
              <h3 className="font-cinzel text-sm uppercase tracking-widest text-[#E8A832] font-semibold">
                Edit Photo Details
              </h3>
              <button onClick={() => setEditImage(null)} className="text-[#A89880]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block text-[#A89880] mb-1.5 uppercase font-semibold">Image Caption</label>
                <input
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Caption description"
                  required
                  className="w-full bg-[#090705] text-[#F0E8D8] px-3 py-2 rounded border border-[#5A4A3A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[#A89880] mb-1.5 uppercase font-semibold">Category Placement</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full bg-[#090705] text-[#F0E8D8] px-3 py-2 rounded border border-[#5A4A3A]"
                >
                  <option value="Exterior">Exterior</option>
                  <option value="Interior">Interior</option>
                  <option value="Pool">Pool</option>
                  <option value="Dining">Dining</option>
                  <option value="Bedroom">Bedroom</option>
                </select>
              </div>

              <div>
                <label className="block text-[#A89880] mb-1.5 uppercase font-semibold">Tailwind Grid Span width</label>
                <select
                  value={span}
                  onChange={(e) => setSpan(e.target.value)}
                  className="w-full bg-[#090705] text-[#F0E8D8] px-3 py-2 rounded border border-[#5A4A3A]"
                >
                  <option value="default">Default (Original Size)</option>
                  <option value="grid-span-1">Single Column (1x)</option>
                  <option value="grid-span-2">Double Column (2x)</option>
                  <option value="grid-span-full">Full Row Width (3x)</option>
                </select>
              </div>

              <div className="flex gap-2 justify-end pt-3">
                <button
                  type="button"
                  onClick={() => setEditImage(null)}
                  className="px-4 py-2 bg-[#221409] hover:bg-[#2E1C0C] rounded border border-[#5A4A3A]/40 uppercase text-[10px] font-bold text-[#A89880]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#7A1C1C] hover:bg-[#A82828] text-white rounded uppercase text-[10px] font-bold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
export default GalleryManager;
