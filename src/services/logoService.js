// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Official AREAL Logo Service
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const fs = require('fs');
const path = require('path');

let cachedLogoBase64 = null;

function getLogoPath() {
  const customPath = path.join(__dirname, '..', 'assets', 'logo.jpg');
  if (fs.existsSync(customPath)) {
    return customPath;
  }
  return path.join(__dirname, '..', 'assets', 'logo.png');
}

function getLogoDataUri() {
  if (cachedLogoBase64) return cachedLogoBase64;
  try {
    const logoFile = getLogoPath();
    if (fs.existsSync(logoFile)) {
      const buffer = fs.readFileSync(logoFile);
      const mime = logoFile.endsWith('.png') ? 'image/png' : 'image/jpeg';
      cachedLogoBase64 = `data:${mime};base64,${buffer.toString('base64')}`;
      return cachedLogoBase64;
    }
  } catch (err) {
    console.error('Failed to load logo data URI:', err);
  }
  return '';
}

module.exports = {
  getLogoPath,
  getLogoDataUri
};
