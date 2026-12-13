import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const QRCode = require('qrcode');
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const ROOT = path.join(__dirname, '..');
const INPUT_CSV = process.env.PRINTER_LIST_CSV || path.join(ROOT, 'data/FINAL_PRINTER_LIST.csv');
const OUTPUT_DIR = process.env.QR_OUTPUT_DIR || path.join(ROOT, 'data/qr_codes_output');
const MERGE_CSV = process.env.MAIL_MERGE_CSV || path.join(ROOT, 'data/FINAL_MAIL_MERGE.csv'); // <--- NEW OUTPUT FILE

const generateImages = async () => {
  if (!fs.existsSync(INPUT_CSV)) {
    console.error(`❌ Error: ${INPUT_CSV} not found. Run generate_clean_csv.js first.`);
    return;
  }

  // Create output folder
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  console.log("Reading CSV...");
  const content = fs.readFileSync(INPUT_CSV, 'utf-8');
  const lines = content.split('\n').filter(line => line.trim() !== '');
  
  // Skip header (TicketID,FullURL,Location)
  const dataLines = lines.slice(1);

  console.log(`Generating ${dataLines.length} QR images... (This may take a while)`);

  // Prepare the new CSV content for Mail Merge
  // We add a new column "QRCodePath"
  let mergeCsvContent = "TicketID,FullURL,Location,QRCodePath\n";

  let count = 0;
  for (const line of dataLines) {
    const [id, url, location] = line.split(',');
    
    if (!id || !url) continue;

    const fileName = `${id}_${location}.png`; // e.g. abc123_Colombo.png
    const filePath = path.join(OUTPUT_DIR, fileName);

    try {
      await QRCode.toFile(filePath, url, {
        color: {
          dark: '#000000',  // Black dots
          light: '#FFFFFF'  // White background
        },
        width: 300, // High res enough for print
        margin: 1
      });

      // Get Absolute Path for Mail Merge (Crucial for Word/Excel to find the image)
      const absolutePath = path.resolve(filePath);
      
      // Add row to new CSV
      mergeCsvContent += `${id},${url},${location},${absolutePath}\n`;

      count++;
      if (count % 500 === 0) process.stdout.write(`\rGenerated: ${count}/${dataLines.length}`);
    } catch (err) {
      console.error(`Error generating ${id}:`, err);
    }
  }

  // Write the new Mail Merge CSV
  fs.writeFileSync(MERGE_CSV, mergeCsvContent);

  console.log(`\n\n✅ Done!`);
  console.log(`1. Images are in: ${OUTPUT_DIR}`);
  console.log(`2. Mail Merge Data is in: ${MERGE_CSV}`);
  console.log(`   (Use this new CSV for your Mail Merge. It contains the exact file paths to the images.)`);
};

generateImages();