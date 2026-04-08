// utils/imageCompression.js
import imageCompression from 'browser-image-compression';

/**
 * Compresses and converts images to WebP format
 * @param {File[]} files - Array of image files from input
 * @param {Object} options - Compression options
 * @returns {Promise<File[]>} - Array of compressed WebP files
 */
export const compressImages = async (files, options = {}) => {
  const defaultOptions = {
    maxSizeMB: 1,              // Max 1MB per image
    maxWidthOrHeight: 1600,     // Max dimension
    useWebWorker: true,         // Use web worker for performance
    fileType: 'image/webp',     // Convert to WebP
    initialQuality: 0.8,        // 80% quality
    alwaysKeepResolution: true,  // Keep aspect ratio
  };

  const compressOptions = { ...defaultOptions, ...options };
  
  const compressedFiles = [];
  const errors = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    
    // Skip non-image files
    if (!file.type.startsWith('image/')) {
      errors.push(`${file.name} is not an image`);
      continue;
    }

    try {
      console.log(`🔄 Compressing: ${file.name} (${(file.size/1024/1024).toFixed(2)}MB)`);
      
      // Compress and convert
      const compressedFile = await imageCompression(file, compressOptions);
      
      // Rename to .webp
      const webpFile = new File(
        [compressedFile], 
        file.name.replace(/\.[^/.]+$/, '') + '.webp',
        { type: 'image/webp' }
      );
      
      compressedFiles.push(webpFile);
      
      console.log(
        `✅ ${file.name}: ${(file.size/1024/1024).toFixed(2)}MB → ${(webpFile.size/1024/1024).toFixed(2)}MB ` +
        `(${Math.round((1 - webpFile.size/file.size) * 100)}% reduction)`
      );
      
    } catch (error) {
      console.error(`❌ Error compressing ${file.name}:`, error);
      errors.push(`${file.name}: ${error.message}`);
    }
  }

  if (errors.length > 0) {
    console.warn('Some images failed to compress:', errors);
  }

  return compressedFiles;
};

/**
 * Validates images before compression
 * @param {File[]} files - Array of image files
 * @returns {Object} - { isValid: boolean, errors: string[] }
 */
export const validateImages = (files) => {
  const errors = [];
  const MAX_FILES = 20;
  const MAX_SIZE_MB = 20; // Allow up to 20MB original (will be compressed)
  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

  if (files.length > MAX_FILES) {
    errors.push(`Maximum ${MAX_FILES} images allowed`);
  }

  for (const file of files) {
    if (!ALLOWED_TYPES.includes(file.type) && 
        !file.name.match(/\.(heic|HEIC|heif|HEIF)$/)) {
      errors.push(`${file.name}: Unsupported format. Use JPG, PNG, or HEIC`);
    }

    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      errors.push(`${file.name}: Maximum size ${MAX_SIZE_MB}MB`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};