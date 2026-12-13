import fs from 'fs';
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// CONFIGURATION (see .env.example)
const ROOT = path.join(__dirname, '..');
const SERVICE_ACCOUNT_PATH = process.env.GOOGLE_APPLICATION_CREDENTIALS;
const TICKETS_JSON_PATH = process.env.TICKETS_JSON || path.join(ROOT, 'data/tickets.json');
const COLLECTION_NAME = 'tickets';
// How many tickets from the start of tickets.json are already in Firestore.
// The original run stopped after 20,000, so it was resumed with RESUME_FROM=20000.
const SKIP_COUNT = Number(process.env.RESUME_FROM);

const resumeUpload = async () => {
  // 1. Check for tools
  let admin;
  try {
    admin = require('firebase-admin');
  } catch (e) {
    console.error("❌ Error: 'firebase-admin' not found. Run 'npm install' first.");
    return;
  }
  
  // 2. Check for Key and resume point
  if (!SERVICE_ACCOUNT_PATH || !fs.existsSync(SERVICE_ACCOUNT_PATH)) {
    console.error("❌ Error: set GOOGLE_APPLICATION_CREDENTIALS to the path of a service account key file.");
    return;
  }
  if (!Number.isInteger(SKIP_COUNT) || SKIP_COUNT < 0) {
    console.error("❌ Error: set RESUME_FROM to the number of tickets already uploaded.");
    return;
  }
  const serviceAccount = require(SERVICE_ACCOUNT_PATH);
  
  // 3. Load the EXISTING list (Crucial!)
  if (!fs.existsSync(TICKETS_JSON_PATH)) {
    console.error("❌ Error: tickets.json not found. I cannot resume without the original list.");
    return;
  }
  console.log("Reading existing tickets.json...");
  const rawData = fs.readFileSync(TICKETS_JSON_PATH);
  const tickets = JSON.parse(rawData);
  console.log(`✅ Loaded ${tickets.length} tickets from file.`);
  
  // 4. Initialize Firebase
  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
  }
  const db = admin.firestore();

  // 5. Slice the array to skip the ones already uploaded
  const remainingTickets = tickets.slice(SKIP_COUNT);
  
  console.log(`\n🚀 RESUMING UPLOAD:`);
  console.log(`   - Total Tickets: ${tickets.length}`);
  console.log(`   - Already Done:  ${SKIP_COUNT}`);
  console.log(`   - Remaining:     ${remainingTickets.length}`);
  console.log(`-------------------------------------------`);

  const batchSize = 500;
  let processed = 0;
  let batchCount = 0;

  for (let i = 0; i < remainingTickets.length; i += batchSize) {
     const chunk = remainingTickets.slice(i, i + batchSize);
     const batch = db.batch();
     
     chunk.forEach(ticket => {
        const docRef = db.collection(COLLECTION_NAME).doc(ticket.id);
        batch.set(docRef, ticket);
     });
     
     await batch.commit();
     processed += chunk.length;
     batchCount++;
     process.stdout.write(`\rUploading Remaining: ${processed}/${remainingTickets.length} (Batch ${batchCount})`);
  }
  console.log(`\n\n✅ Upload Complete! All ${tickets.length} tickets are now in the database.`);
}

resumeUpload().catch(console.error);