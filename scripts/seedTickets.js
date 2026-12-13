import fs from 'fs';
import crypto from 'crypto';
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';

// FIX: Enable 'require' in ES Module mode
const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// CONFIGURATION (paths and URL come from env vars, see .env.example)
// The service account key is only needed with --upload. Keep it outside the repo.
const ROOT = path.join(__dirname, '..');
const SERVICE_ACCOUNT_PATH = process.env.GOOGLE_APPLICATION_CREDENTIALS;
const OUTPUT_JSON = process.env.TICKETS_JSON || path.join(ROOT, 'data/tickets.json');
const OUTPUT_CSV = process.env.TICKETS_PRINT_CSV || path.join(ROOT, 'data/tickets_for_print.csv');

const TOTAL_TICKETS = 50000;
const SPLIT = 25000;
const CODE_LENGTH = 12;
const COLLECTION_NAME = 'tickets';
const DOMAIN = process.env.TICKET_BASE_URL || "https://tickets.example.org/?t=";

// GENERATOR
const generateUniqueCode = (length) => {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  const randomBytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i++) {
    result += chars[randomBytes[i] % chars.length];
  }
  return result;
};

const generateTickets = () => {
  console.log(`Generating ${TOTAL_TICKETS} unique tickets...`);
  const tickets = [];
  const codes = new Set();
  let csvContent = "TicketID,FullURL,Location\n";

  const addTicket = (location) => {
    let code;
    do { code = generateUniqueCode(CODE_LENGTH); } while (codes.has(code));
    codes.add(code);

    tickets.push({
      id: code,
      status: 'open',
      location: location,
      createdAt: new Date().toISOString()
    });

    csvContent += `${code},${DOMAIN}${code},${location}\n`;
  };

  console.log(`- Generating ${SPLIT} Colombo tickets...`);
  for (let i = 0; i < SPLIT; i++) addTicket('Colombo');

  console.log(`- Generating ${SPLIT} Galle tickets...`);
  for (let i = 0; i < SPLIT; i++) addTicket('Galle');

  return { tickets, csvContent };
};

// UPLOAD LOGIC
const uploadToFirestore = async (tickets) => {
  let admin;
  try {
    admin = require('firebase-admin');
  } catch (e) {
    console.error("\n[ERROR] 'firebase-admin' not installed. Run: npm install");
    return;
  }

  if (!SERVICE_ACCOUNT_PATH || !fs.existsSync(SERVICE_ACCOUNT_PATH)) {
    console.error(`\n[ERROR] Set GOOGLE_APPLICATION_CREDENTIALS to the path of a service account key file.`);
    return;
  }

  const serviceAccount = require(SERVICE_ACCOUNT_PATH);

  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
  }

  const db = admin.firestore();
  const batchSize = 500;
  let batchCount = 0;
  let processed = 0;

  console.log(`\nStarting upload to '${COLLECTION_NAME}'...`);

  for (let i = 0; i < tickets.length; i += batchSize) {
    const chunk = tickets.slice(i, i + batchSize);
    const batch = db.batch();

    chunk.forEach(ticket => {
      const docRef = db.collection(COLLECTION_NAME).doc(ticket.id);
      batch.set(docRef, ticket);
    });

    await batch.commit();
    processed += chunk.length;
    batchCount++;
    process.stdout.write(`\rUploaded: ${processed}/${tickets.length} (Batch ${batchCount})`);
  }
  console.log("\n\nUpload Complete!");
};

// EXECUTION
const main = async () => {
  const { tickets, csvContent } = generateTickets();

  fs.mkdirSync(path.dirname(OUTPUT_JSON), { recursive: true });
  fs.mkdirSync(path.dirname(OUTPUT_CSV), { recursive: true });
  fs.writeFileSync(OUTPUT_JSON, JSON.stringify(tickets, null, 2));
  fs.writeFileSync(OUTPUT_CSV, csvContent);
  
  console.log(`\n✅ Generated files:`);
  console.log(`   - ${OUTPUT_JSON}`);
  console.log(`   - ${OUTPUT_CSV}`);

  if (process.argv.includes('--upload')) {
    await uploadToFirestore(tickets);
  } else {
    console.log("\n[INFO] To upload to Firebase, run: node scripts/seedTickets.js --upload");
  }
};

main().catch(console.error);