const uploadUrl = "https://api.cloudinary.com/v1_1/dd28t1tvk/image/upload";
const imageTypes = ["image/jpeg", "image/png", "image/webp"];

async function uploadProfilePhoto(file) {
  if (
    !file?.size ||
    !imageTypes.includes(file.type) ||
    file.size > 10 * 1024 * 1024
  ) {
    throw new Error("Choose a JPG, PNG or WebP image up to 10 MB.");
  }

  const form = new FormData();
  form.append("file", file);
  form.append("upload_preset", "codemate");
  const response = await fetch(uploadUrl, {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(45000),
  });
  if (!response.ok)
    throw new Error("Photo upload failed. Please try another image.");
  const image = await response.json();
  if (
    !image.secure_url ||
    image.resource_type !== "image" ||
    !image.width ||
    !image.height
  ) {
    throw new Error("Please upload a valid photo.");
  }
  return image.secure_url;
}

module.exports = uploadProfilePhoto;
