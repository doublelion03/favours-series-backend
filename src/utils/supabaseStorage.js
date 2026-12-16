
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_BUCKET =
  process.env.SUPABASE_BUCKET || 'product-image';

// Extract the object path from a public Supabase image URL.
const getStoragePath = (imageUrl) => {
  try {
    const url = new URL(imageUrl);

    const prefix =
      `/storage/v1/object/public/${SUPABASE_BUCKET}/`;

    if (!url.pathname.startsWith(prefix)) {
      return null;
    }

    return decodeURIComponent(
      url.pathname.slice(prefix.length)
    );
  } catch (error) {
    return null;
  }
};

// Delete selected image files from Supabase Storage.
const deleteStorageImages = async (imageUrls) => {
  const paths = [
    ...new Set(
      imageUrls.map(getStoragePath).filter(Boolean)
    ),
  ];

  if (paths.length === 0) {
    return;
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error(
      'Supabase Storage environment variables are missing.'
    );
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
      body: JSON.stringify({
        prefixes: paths,
      }),
    }
  );

  if (!response.ok) {
    const error = await response.text();

    console.error(
      'Supabase Storage deletion details:',
      {
        status: response.status,
        statusText: response.statusText,
        error: error || 'No response body returned',
        bucket: SUPABASE_BUCKET,
        paths,
      }
    );

    throw new Error(
      `Supabase image deletion failed (${response.status}): ${
        error || response.statusText
      }`
    );
  }
};

module.exports = {
  deleteStorageImages,
};
