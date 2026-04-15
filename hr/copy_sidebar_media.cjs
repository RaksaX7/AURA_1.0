const fs = require('fs');
const path = require('path');

const brainDir = 'C:\\Users\\ASUS\\.gemini\\antigravity\\brain\\a23adaaf-2697-4708-8ddd-17da1cae8bd5';
const publicDir = 'd:\\backup\\5\\CODE\\hr\\public';

const files = fs.readdirSync(brainDir);
let latestFile = '';
let latestTime = 0;

for (const file of files) {
  if (file.startsWith('media__') && file.endsWith('.png')) {
    const fullPath = path.join(brainDir, file);
    const stats = fs.statSync(fullPath);
    if (stats.mtimeMs > latestTime) {
      latestTime = stats.mtimeMs;
      latestFile = fullPath;
    }
  }
}

if (latestFile) {
  console.log(`Copying ${latestFile} to ${publicDir}\\aura_sidebar_new.png`);
  fs.copyFileSync(latestFile, path.join(publicDir, 'aura_sidebar_new.png'));
  console.log('done');
} else {
  console.log('No recent media file found.');
}
