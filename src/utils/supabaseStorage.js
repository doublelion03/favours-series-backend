
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET || 'product-image';

// Convert a Supabase public image URL into its bucket object path.
const getStoragePath = (imageUrl) => {
  try {
    const url = new URL(imageUrl);
    const prefix = `/storage/v1/object/public/${SUPABASE_BUCKET}/`;

    if (!url.pathname.startsWith(prefix)) {
      return null;
    }

    return decodeURIComponent(url.pathname.slice(prefix.length));
  } catch {
    return null;
  }
};

// Delete only the supplied image files, not the entire bucket.
const deleteStorageImages = async (imageUrls) => {
  const paths = [...new Set(
    imageUrls.map(getStoragePath).filter(Boolean)
  )];

  if (paths.length === 0) return;

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('Supabase Storage environment variables are missing.');
  }

  if (paths.length > 1000) {
    throw new Error('Too many images to delete in one request.');
  }

  const response = await fetch(
    `${SUPABASE_URL}/storage/v1/object/${SUPABASE_BUCKET}`,
    {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      },
      body: JSON.stringify({ prefixes: paths }),
    }
  );

 if (!response.ok) {
  const error = await response.text();

  console.error('Supabase Storage deletion details:', {
    status: response.status,
    statusText: response.statusText,
    error: error || 'No response body returned',
    bucket: SUPABASE_BUCKET,
    paths,
  });

  throw new Error(
    `Supabase image deletion failed (${response.status}): ${
      error || response.statusText
    }`
  );
}

module.exports = { deleteStorageImages };
