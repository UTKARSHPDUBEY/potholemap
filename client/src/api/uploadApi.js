import { apiFetch } from './client.js';

export function requestUploadSignature(purpose = 'report') {
  return apiFetch('/api/uploads/sign', {
    method: 'POST',
    body: { purpose },
  });
}

export async function uploadDirectToCloudinary(file, signData) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', signData.apiKey);
  formData.append('timestamp', String(signData.timestamp));
  formData.append('signature', signData.signature);
  formData.append('folder', signData.folder);
  formData.append('allowed_formats', signData.allowedFormats);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(signData.cloudName)}/image/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  const data = await response.json();
  if (!response.ok || !data?.secure_url) {
    throw new Error(data?.error?.message || 'Photo upload to Cloudinary failed');
  }

  return data.secure_url;
}
