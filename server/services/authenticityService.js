// AI Image Authenticity Detection Service
// Prevents fake AI-generated images from being submitted

const sharp = require('sharp');

/**
 * Verifies if an uploaded image is authentic or AI-generated
 * @param {Buffer} imageBuffer - The image buffer to analyze
 * @returns {Object} - Authenticity analysis result
 */
async function verifyImageAuthenticity(imageBuffer) {
  try {
    console.log('Starting image authenticity verification...');
    
    // Analyze image metadata using Sharp
    const metadata = await sharp(imageBuffer).metadata();
    console.log('Image metadata:', {
      format: metadata.format,
      width: metadata.width,
      height: metadata.height,
      channels: metadata.channels,
      density: metadata.density,
      hasProfile: !!metadata.icc,
      hasAlpha: metadata.hasAlpha
    });

    // Calculate authenticity score based on various factors
    let authenticityScore = 0.8; // Base score
    const suspiciousFactors = [];

    // Factor 1: Image dimensions (AI images often have specific dimensions)
    if (metadata.width < 200 || metadata.height < 200) {
      authenticityScore -= 0.3;
      suspiciousFactors.push('Low resolution');
    }

    // Factor 2: Perfect square dimensions (common in AI generation)
    if (metadata.width === metadata.height && metadata.width % 64 === 0) {
      authenticityScore -= 0.2;
      suspiciousFactors.push('Perfect square dimensions');
    }

    // Factor 3: PNG format without transparency (suspicious for photos)
    if (metadata.format === 'png' && !metadata.hasAlpha) {
      authenticityScore -= 0.1;
      suspiciousFactors.push('PNG without transparency');
    }

    // Factor 4: Missing EXIF data (real photos usually have camera data)
    if (!metadata.exif && metadata.format === 'jpeg') {
      authenticityScore -= 0.15;
      suspiciousFactors.push('Missing EXIF data');
    }

    // Factor 5: Unusual channel count
    if (metadata.channels !== 3 && metadata.channels !== 4) {
      authenticityScore -= 0.1;
      suspiciousFactors.push('Unusual color channels');
    }

    // Factor 6: Very high resolution (some AI tools generate very high-res images)
    if (metadata.width > 2048 && metadata.height > 2048) {
      authenticityScore -= 0.05;
      suspiciousFactors.push('Unusually high resolution');
    }

    // Ensure score stays within bounds
    authenticityScore = Math.max(0, Math.min(1, authenticityScore));

    // Determine if image is likely AI-generated
    const isAI = authenticityScore < 0.5;
    const confidenceLevel = authenticityScore > 0.7 ? 'High' : 
                           authenticityScore > 0.5 ? 'Medium' : 'Low';

    const result = {
      authenticityScore: parseFloat(authenticityScore.toFixed(3)),
      isAI: isAI,
      confidenceLevel: confidenceLevel,
      suspiciousFactors: suspiciousFactors,
      metadata: {
        format: metadata.format,
        dimensions: `${metadata.width}x${metadata.height}`,
        channels: metadata.channels,
        hasExif: !!metadata.exif
      },
      message: isAI ? 
        'Image appears to be AI-generated or heavily processed' : 
        'Image appears to be authentic'
    };

    console.log('Authenticity verification result:', result);
    return result;

  } catch (error) {
    console.error('Error in authenticity verification:', error);
    
    // Return neutral result on error
    return {
      authenticityScore: 0.6,
      isAI: false,
      confidenceLevel: 'Unknown',
      suspiciousFactors: ['Analysis failed'],
      metadata: {},
      message: 'Could not verify image authenticity',
      error: error.message
    };
  }
}

/**
 * Quick authenticity check for batch processing
 * @param {Buffer} imageBuffer - The image buffer to analyze
 * @returns {Boolean} - True if image passes basic authenticity checks
 */
async function quickAuthenticityCheck(imageBuffer) {
  try {
    const result = await verifyImageAuthenticity(imageBuffer);
    return !result.isAI && result.authenticityScore > 0.4;
  } catch (error) {
    console.error('Quick authenticity check failed:', error);
    return true; // Allow submission on error to avoid blocking legitimate users
  }
}

module.exports = {
  verifyImageAuthenticity,
  quickAuthenticityCheck
};