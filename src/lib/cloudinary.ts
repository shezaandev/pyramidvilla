const metaEnv = (import.meta as any).env || {};
export const CLOUDINARY_CLOUD_NAME = metaEnv.VITE_CLOUDINARY_CLOUD_NAME || "dpxf1m5t6"; 
export const CLOUDINARY_UPLOAD_PRESET = metaEnv.VITE_CLOUDINARY_UPLOAD_PRESET || "pyramid_villa";

export async function uploadToCloudinary(file: File): Promise<{ url: string; publicId: string }> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  formData.append("folder", "pyramid-villa");

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
    { method: "POST", body: formData }
  );
  
  if (!res.ok) {
    const errText = await res.text();
    console.error("Cloudinary request failure details:", errText);
    throw new Error(`Cloudinary upload failed: ${errText || res.statusText}`);
  }

  const data = await res.json();
  if (!data.secure_url) throw new Error("Cloudinary secure_url missing in response");
  return { url: data.secure_url, publicId: data.public_id };
}

export async function deleteFromCloudinary(publicId: string): Promise<void> {
  try {
    const res = await fetch("/api/cloudinary/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publicId }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || `Cloudinary delete endpoint returned ${res.status}`);
    }
  } catch (err: any) {
    // Re-throw so the caller can decide whether to warn or ignore
    throw new Error("Cloudinary delete: " + err.message);
  }
}
