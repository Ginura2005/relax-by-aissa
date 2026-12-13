import fs from 'fs';
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const ROOT = path.join(__dirname, '..');
const INPUT_JSON = process.env.TICKETS_JSON || path.join(ROOT, 'data/tickets.json');
const OUTPUT_CSV = process.env.PRINTER_LIST_CSV || path.join(ROOT, 'data/FINAL_PRINTER_LIST.csv');
const DOMAIN = process.env.TICKET_BASE_URL || "https://tickets.example.org/?t=";

// We only want the first 40,000 (25k Colombo + 15k Galle)
const LIMIT = Number(process.env.PRINT_LIMIT || 40000);

const generate = () => {
  if (!fs.existsSync(INPUT_JSON)) {
    console.error(`❌ ${INPUT_JSON} not found.`);
    return;
  }
  
  const rawData = fs.readFileSync(INPUT_JSON);
  const tickets = JSON.parse(rawData);
  
  // Cut off the extra 10,000 Galle tickets
  const finalTickets = tickets.slice(0, LIMIT);
  
  let csvContent = "TicketID,FullURL,Location\n";
  finalTickets.forEach(t => {
    csvContent += `${t.id},${DOMAIN}${t.id},${t.location}\n`;
  });

  fs.mkdirSync(path.dirname(OUTPUT_CSV), { recursive: true });
  fs.writeFileSync(OUTPUT_CSV, csvContent);
  
  console.log(`✅ SUCCESS! Generated '${OUTPUT_CSV}'`);
  console.log(`- Total Tickets: ${finalTickets.length}`);
  console.log(`- (Includes 25,000 Colombo & 15,000 Galle)`);
  console.log(`👉 Send THIS file to the printer.`);
};

generate();