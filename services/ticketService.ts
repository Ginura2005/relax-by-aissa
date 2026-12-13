import { Ticket, RegistrationFormData } from '../types';
import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";

// Firebase web config comes from Vite env vars (see .env.example).
// These values are not secrets in the usual sense (they ship to every browser),
// but they identify the live project, so they are kept out of the repo.
// Access control has to come from Firestore security rules.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export const ticketService = {
  /**
   * Fetch a ticket by its unique code
   */
  getTicket: async (code: string): Promise<Ticket | null> => {
    try {
      // Remove any URL params if passed accidentally
      const cleanCode = code.split('?')[0].trim();
      
      const docRef = doc(db, "tickets", cleanCode);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as Ticket;
      }
      return null;
    } catch (error) {
      console.error("Error fetching ticket:", error);
      throw error;
    }
  },

  /**
   * Register a user
   */
  registerTicket: async (code: string, data: RegistrationFormData): Promise<void> => {
    try {
      const docRef = doc(db, "tickets", code);
      await updateDoc(docRef, {
        ...data,
        status: 'registered',
        registeredAt: serverTimestamp()
      });
    } catch (error) {
      console.error("Error registering ticket:", error);
      throw error;
    }
  },

  /**
   * Admin: Mark ticket as entered
   */
  markAsScanned: async (code: string): Promise<void> => {
    try {
      const docRef = doc(db, "tickets", code);
      await updateDoc(docRef, {
        status: 'scanned',
        scannedAt: serverTimestamp()
      });
    } catch (error) {
      console.error("Error scanning ticket:", error);
      throw error;
    }
  }
};