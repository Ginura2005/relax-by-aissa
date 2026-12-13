import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Lock, 
  Music, 
  CheckCircle, 
  AlertTriangle, 
  QrCode, 
  XCircle, 
  Check, 
  ShieldCheck,
  Search,
  MapPin,
  Calendar
} from 'lucide-react';
import { Scanner } from '@yudiel/react-qr-scanner';
import { ticketService } from './services/ticketService';
import { Ticket, TicketStatus, RegistrationFormData } from './types';
import { Button, Input, Select, Modal } from './components/Components';

// --- MAIN APP COMPONENT ---

const App = () => {
  const [ticketCode, setTicketCode] = useState<string | null>(null);
  const [view, setView] = useState<'landing' | 'register' | 'admin'>('landing');
  const [ticketData, setTicketData] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Admin State
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const footerClicksRef = useRef(0);
  const clickTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // 1. Check for URL Parameter `?t=CODE`
    const params = new URLSearchParams(window.location.search);
    const tParam = params.get('t');

    if (tParam) {
      setTicketCode(tParam);
      fetchTicket(tParam);
    } else {
      setView('landing');
    }
  }, []);

  const fetchTicket = async (code: string) => {
    setLoading(true);
    try {
      const ticket = await ticketService.getTicket(code);
      if (!ticket) {
        setError("Invalid Ticket Code. Access Denied.");
      } else {
        setTicketData(ticket);
        setView('register');
      }
    } catch (err) {
      setError("Connection Error. Please refresh.");
    } finally {
      setLoading(false);
    }
  };

  // --- Secret Trigger Logic ---
  const handleFooterClick = () => {
    footerClicksRef.current += 1;
    
    if (clickTimeoutRef.current) clearTimeout(clickTimeoutRef.current);

    clickTimeoutRef.current = setTimeout(() => {
      footerClicksRef.current = 0;
    }, 1000); // Reset count if 1 second passes

    if (footerClicksRef.current >= 5) {
      setShowAdminLogin(true);
      footerClicksRef.current = 0;
    }
  };

  const handleAdminSuccess = () => {
    setShowAdminLogin(false);
    setView('admin');
  };

  return (
    <div className="min-h-screen relative bg-deepBlack overflow-x-hidden flex flex-col">
      {/* Visual Effects */}
      <div className="fixed top-[-20%] left-[-20%] w-[50vw] h-[50vw] bg-gold-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="fixed bottom-[-20%] right-[-20%] w-[50vw] h-[50vw] bg-gold-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="fixed inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20 pointer-events-none"></div>

      {/* Navigation / Header */}
      <nav className="relative z-10 w-full p-6 flex justify-between items-center border-b border-gold-500/20 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 border border-gold-500 flex items-center justify-center rotate-45">
            <div className="w-8 h-8 bg-gold-500/20 rotate-0" />
          </div>
          <div className="ml-4">
            <h1 className="text-2xl font-bold brand-font text-white tracking-[0.2em]">RELAX</h1>
            <p className="text-[10px] text-gold-500 tracking-widest uppercase">By AISSA</p>
          </div>
        </div>
        {view === 'admin' && (
           <Button variant="outline" onClick={() => setView('landing')} className="text-xs px-3 py-1">Exit Admin</Button>
        )}
      </nav>

      {/* Main Content Area */}
      <main className="relative z-10 flex-grow flex items-center justify-center p-4">
        {loading ? (
          <div className="flex flex-col items-center animate-pulse">
            <Music className="w-12 h-12 text-gold-500 mb-4 animate-bounce" />
            <p className="text-gold-500 tracking-widest uppercase text-sm">Verifying Credentials...</p>
          </div>
        ) : error ? (
           <ErrorView message={error} onRetry={() => window.location.reload()} />
        ) : (
          <>
            {view === 'landing' && <LandingView />}
            {view === 'register' && ticketData && <RegistrationFlow ticket={ticketData} onUpdate={setTicketData} />}
            {view === 'admin' && <AdminPortal />}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="relative z-10 p-6 text-center border-t border-gold-500/10">
        <p 
          className="text-gray-600 text-xs tracking-widest cursor-default select-none hover:text-gray-500 transition-colors"
          onClick={handleFooterClick}
        >
          &copy; 2026 AISSA. All Rights Reserved.
        </p>
      </footer>

      {/* Secret Admin Modal */}
      <AdminLoginModal isOpen={showAdminLogin} onClose={() => setShowAdminLogin(false)} onSuccess={handleAdminSuccess} />
    </div>
  );
};

// --- VIEWS ---

const LandingView = () => {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    // Target Date: Feb 26, 2026 14:00:00 (Colombo)
    const targetDate = new Date('2026-02-26T14:00:00').getTime();

    const interval = setInterval(() => {
      const now = new Date().getTime();
      const distance = targetDate - now;

      if (distance < 0) {
        clearInterval(interval);
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
      } else {
        setTimeLeft({
          days: Math.floor(distance / (1000 * 60 * 60 * 24)),
          hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
          seconds: Math.floor((distance % (1000 * 60)) / 1000)
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="text-center max-w-4xl mx-auto px-4">
      <div className="mb-8 relative inline-block">
        <div className="absolute inset-0 bg-gold-500 blur-[40px] opacity-20 animate-pulse-slow"></div>
        <h1 className="text-5xl md:text-8xl brand-font font-bold text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-400 mb-2">RELAX</h1>
        <div className="h-1 w-24 bg-gold-500 mx-auto"></div>
      </div>
      
      <p className="text-lg md:text-2xl text-gray-300 mb-10 font-light leading-relaxed">
        The Exclusive Musical Experience <br/>
        <span className="text-gold-500 font-semibold tracking-wider">AFTER O/L 2026</span>
      </p>

      {/* Countdown */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12 text-gold-400 border border-gold-500/20 p-6 bg-black/40 backdrop-blur-md rounded-lg">
        <div className="text-center">
          <p className="text-3xl md:text-4xl font-bold font-mono text-white">{String(timeLeft.days).padStart(2, '0')}</p>
          <p className="text-xs uppercase tracking-widest text-gold-600 mt-1">Days</p>
        </div>
        <div className="text-center md:border-l border-gold-500/10">
          <p className="text-3xl md:text-4xl font-bold font-mono text-white">{String(timeLeft.hours).padStart(2, '0')}</p>
          <p className="text-xs uppercase tracking-widest text-gold-600 mt-1">Hours</p>
        </div>
        <div className="text-center border-l md:border-l-0 border-gold-500/10">
          <p className="text-3xl md:text-4xl font-bold font-mono text-white">{String(timeLeft.minutes).padStart(2, '0')}</p>
          <p className="text-xs uppercase tracking-widest text-gold-600 mt-1">Mins</p>
        </div>
        <div className="text-center border-l border-gold-500/10">
          <p className="text-3xl md:text-4xl font-bold font-mono text-white">{String(timeLeft.seconds).padStart(2, '0')}</p>
          <p className="text-xs uppercase tracking-widest text-gold-600 mt-1">Secs</p>
        </div>
      </div>

      {/* Event Details Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
        <div className="bg-darkGray/60 p-6 border border-gold-500/20 hover:border-gold-500/50 transition-colors group">
          <div className="flex items-center gap-3 mb-3 text-gold-500">
            <MapPin className="w-5 h-5 group-hover:animate-bounce" />
            <h3 className="text-lg font-bold uppercase tracking-wider">Colombo</h3>
          </div>
          <p className="text-white text-xl font-serif mb-1">Nelum Pokuna Outdoor</p>
          <p className="text-gray-400 text-sm flex items-center gap-2">
            <Calendar className="w-4 h-4" /> Feb 26, 2026 @ 2:00 PM
          </p>
        </div>

        <div className="bg-darkGray/60 p-6 border border-gold-500/20 hover:border-gold-500/50 transition-colors group">
          <div className="flex items-center gap-3 mb-3 text-gold-500">
            <MapPin className="w-5 h-5 group-hover:animate-bounce" />
            <h3 className="text-lg font-bold uppercase tracking-wider">Galle</h3>
          </div>
          <p className="text-white text-xl font-serif mb-1">Samanala Wewa Ground</p>
          <p className="text-gray-400 text-sm flex items-center gap-2">
            <Calendar className="w-4 h-4" /> Feb 27, 2026
          </p>
        </div>
      </div>

      <div className="bg-darkGray/50 p-6 border-l-2 border-gold-500 text-left max-w-2xl mx-auto">
        <h3 className="text-white font-bold mb-2 flex items-center gap-2">
          <QrCode className="w-4 h-4 text-gold-500" /> Instructions
        </h3>
        <ul className="text-sm text-gray-400 space-y-2 list-disc list-inside">
          <li>Please scan your physical ticket QR code to proceed.</li>
          <li>Registration is mandatory for entry.</li>
          <li>Bring your physical ID (NIC, Postal, or Passport) to the gate.</li>
        </ul>
      </div>
    </div>
  );
};

const RegistrationFlow = ({ ticket, onUpdate }: { ticket: Ticket, onUpdate: (t: Ticket) => void }) => {
  if (ticket.status === 'scanned') {
    return (
      <div className="bg-red-900/20 border border-red-500/50 p-8 max-w-md text-center backdrop-blur-md">
        <ShieldCheck className="w-16 h-16 text-red-500 mx-auto mb-4" />
        <h2 className="text-2xl text-red-500 brand-font mb-2">Ticket Used</h2>
        <p className="text-gray-300">This ticket has already been scanned at the entrance.</p>
        <div className="mt-4 text-xs text-gray-500 font-mono">ID: {ticket.id}</div>
      </div>
    );
  }

  if (ticket.status === 'registered') {
    return (
      <div className="bg-green-900/10 border border-green-500/50 p-8 max-w-md text-center backdrop-blur-md relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-green-500 to-transparent"></div>
        <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
        <h2 className="text-2xl text-green-400 brand-font mb-2">Registration Complete</h2>
        <p className="text-gray-300 mb-6">You are ready for RELAX.</p>
        
        <div className="bg-black/40 p-4 text-left border border-white/10 mb-6">
          <p className="text-xs text-gray-500 uppercase">Attendee</p>
          <p className="text-lg text-white font-semibold">{ticket.name}</p>
          <div className="flex gap-4 mt-2">
             <div>
                <p className="text-xs text-gray-500 uppercase">ID Type</p>
                <p className="text-sm text-gray-300">{ticket.idType}</p>
             </div>
             <div>
                <p className="text-xs text-gray-500 uppercase">ID Number</p>
                <p className="text-sm text-gray-300">{ticket.idNumber}</p>
             </div>
          </div>
          {ticket.location && (
            <div className="mt-4 pt-4 border-t border-white/10">
               <p className="text-xs text-gray-500 uppercase">Event Location</p>
               <p className="text-gold-500 font-bold">{ticket.location}</p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-center gap-2 text-gold-500 text-sm">
          <AlertTriangle className="w-4 h-4" />
          <span>Present QR Code & Physical ID at gate</span>
        </div>
      </div>
    );
  }

  // Status is 'open'
  return <RegistrationForm ticket={ticket} onSuccess={onUpdate} />;
};

const RegistrationForm = ({ ticket, onSuccess }: { ticket: Ticket, onSuccess: (t: Ticket) => void }) => {
  const [formData, setFormData] = useState<RegistrationFormData>({
    name: '',
    idType: 'National ID',
    idNumber: '',
    emergencyContact: '',
    whatsapp: '',
    consent: false
  });
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof RegistrationFormData, string>>>({});
  const [showTerms, setShowTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const errors: any = {};
    if (!formData.name.trim()) errors.name = "Full Name is required";
    if (!formData.idNumber.trim()) errors.idNumber = "ID Number is required";
    if (!formData.emergencyContact.trim()) errors.emergencyContact = "Emergency contact is required";
    
    // Simple ID validation logic
    if (formData.idType === 'National ID' && formData.idNumber.length < 10) {
        errors.idNumber = "Invalid NIC format";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmitInit = () => {
    if (validate()) {
      setShowTerms(true);
    }
  };

  const handleFinalSubmit = async () => {
    setSubmitting(true);
    try {
      await ticketService.registerTicket(ticket.id, formData);
      onSuccess({ ...ticket, status: 'registered', ...formData });
      setShowTerms(false);
    } catch (e) {
      alert("Registration failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-lg bg-black/60 backdrop-blur-xl border border-gold-500/30 p-6 md:p-8 shadow-[0_0_50px_rgba(0,0,0,0.5)]">
      <div className="flex justify-between items-start mb-2">
        <h2 className="text-3xl brand-font text-gold-500">Guest Registration</h2>
        {ticket.location && (
          <span className="px-2 py-1 bg-gold-500/20 border border-gold-500 text-gold-500 text-xs font-bold uppercase rounded">
            {ticket.location} Ticket
          </span>
        )}
      </div>
      <p className="text-gray-400 text-sm mb-6">Please verify your identity details.</p>

      <form className="space-y-4">
        <Input 
          label="Full Name" 
          value={formData.name} 
          onChange={(e) => setFormData({...formData, name: e.target.value})}
          error={formErrors.name}
        />

        <div className="grid grid-cols-3 gap-4">
          <div className="col-span-1">
             <Select 
                label="ID Type"
                value={formData.idType}
                options={['National ID', 'Postal ID', 'Passport']}
                onChange={(e) => setFormData({...formData, idType: e.target.value as any})}
             />
          </div>
          <div className="col-span-2">
            <Input 
              label="ID Number" 
              value={formData.idNumber} 
              onChange={(e) => setFormData({...formData, idNumber: e.target.value})}
              error={formErrors.idNumber}
            />
          </div>
        </div>

        <Input 
          label="Emergency Contact No." 
          value={formData.emergencyContact} 
          onChange={(e) => setFormData({...formData, emergencyContact: e.target.value})}
          placeholder="07X XXX XXXX"
          error={formErrors.emergencyContact}
        />

        <Input 
          label="WhatsApp Number (Optional)" 
          value={formData.whatsapp} 
          onChange={(e) => setFormData({...formData, whatsapp: e.target.value})}
          placeholder="07X XXX XXXX"
        />

        {/* Consent Box */}
        <div className="bg-gold-400 text-black p-4 mt-6 transform hover:scale-[1.01] transition-transform">
          <label className="flex items-start gap-3 cursor-pointer">
            <div className="relative flex items-center">
              <input 
                type="checkbox" 
                checked={formData.consent}
                onChange={(e) => setFormData({...formData, consent: e.target.checked})}
                className="peer h-5 w-5 cursor-pointer appearance-none border-2 border-black bg-white checked:bg-black transition-all" 
              />
              <Check className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gold-400 opacity-0 peer-checked:opacity-100 pointer-events-none" />
            </div>
            <span className="text-sm font-bold leading-tight">
              I consent to sharing my Name and WhatsApp number with event sponsors for photo albums and updates.
            </span>
          </label>
        </div>

        <Button onClick={handleSubmitInit} className="w-full mt-6">
          Submit Registration
        </Button>
      </form>

      {/* Terms Modal */}
      <Modal 
        isOpen={showTerms} 
        onClose={() => !submitting && setShowTerms(false)}
        title="Final Verification"
        footer={
          <div className="flex gap-4">
            <Button variant="outline" onClick={() => setShowTerms(false)} disabled={submitting} className="flex-1">Back</Button>
            <Button onClick={handleFinalSubmit} isLoading={submitting} className="flex-1">I Agree</Button>
          </div>
        }
      >
        <div className="space-y-4 text-sm">
          <div className="flex items-start gap-3">
             <AlertTriangle className="text-gold-500 w-6 h-6 shrink-0" />
             <p>You MUST bring your <span className="text-gold-500 font-bold">Physical ID</span> (NIC/Passport) that matches the number provided.</p>
          </div>
          <div className="flex items-start gap-3">
             <AlertTriangle className="text-gold-500 w-6 h-6 shrink-0" />
             <p>School students must bring their <span className="text-gold-500 font-bold">O/L Admission Card</span> if NIC is unavailable.</p>
          </div>
          <p className="text-xs text-gray-500 mt-4 border-t border-gray-700 pt-2">
            By clicking "I Agree", you confirm that all details provided are accurate. False information may lead to denied entry.
          </p>
        </div>
      </Modal>
    </div>
  );
};

const ErrorView = ({ message, onRetry }: { message: string, onRetry: () => void }) => (
  <div className="text-center p-8 bg-red-900/20 border border-red-500/50 backdrop-blur-md">
    <XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
    <h3 className="text-xl text-red-100 mb-2">Access Error</h3>
    <p className="text-red-300 mb-6">{message}</p>
    <Button variant="danger" onClick={onRetry}>Try Again</Button>
  </div>
);

// --- ADMIN PORTAL ---

const AdminLoginModal = ({ isOpen, onClose, onSuccess }: any) => {
  const [pin, setPin] = useState('');
  
  // The PIN is checked in the browser, so it only hides the gate UI from
  // casual visitors. It is not access control: anyone can read it from the
  // bundle. Real protection has to come from Firestore security rules.
  const handleSubmit = () => {
    if (pin && pin === import.meta.env.VITE_ADMIN_PIN) {
      setPin('');
      onSuccess();
    } else {
      alert("Incorrect PIN");
      setPin('');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Restricted Area">
      <p className="text-center mb-4 text-xs uppercase tracking-widest">Admin Access Only</p>
      <div className="flex justify-center mb-6">
        <input 
          type="password" 
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          className="bg-black border-b-2 border-gold-500 text-center text-2xl w-32 outline-none text-gold-500 py-2 tracking-[0.5em]"
          maxLength={4}
          placeholder="PIN"
        />
      </div>
      <Button onClick={handleSubmit} className="w-full">Unlock</Button>
    </Modal>
  );
};

const AdminPortal = () => {
  const [scanInput, setScanInput] = useState('');
  const [scannedTicket, setScannedTicket] = useState<Ticket | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  const handleLookup = async (code: string) => {
    if (!code) return;
    setStatus('loading');
    setScannedTicket(null);
    try {
      const t = await ticketService.getTicket(code);
      if (t) {
        setScannedTicket(t);
        setStatus('success');
      } else {
        setStatus('error');
      }
    } catch (e) {
      setStatus('error');
    }
  };

  const handleMarkEntered = async () => {
    if (!scannedTicket) return;
    setStatus('loading');
    try {
      await ticketService.markAsScanned(scannedTicket.id);
      setScannedTicket({ ...scannedTicket, status: 'scanned' });
      setStatus('success');
    } catch (e) {
      alert("Error updating status");
      setStatus('success'); // Revert to showing ticket
    }
  };

  return (
    <div className="w-full max-w-4xl p-6">
      <div className="flex items-center justify-between mb-8 border-b border-gray-800 pb-4">
        <h2 className="text-2xl text-white brand-font">Gate Controller</h2>
        <div className="flex items-center gap-2 text-green-500 text-sm animate-pulse">
           <div className="w-2 h-2 bg-green-500 rounded-full" />
           Online
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Input Section */}
        <div className="space-y-6">
          <div className="bg-darkGray p-6 border border-gray-800">
            <h3 className="text-gold-500 uppercase text-xs tracking-widest mb-4">Live Scanner</h3>

            {/* CAMERA VIEW */}
            <div className="border-2 border-gold-500/50 rounded-lg overflow-hidden mb-4 aspect-square max-w-[300px] mx-auto relative bg-black">
              <Scanner 
                onScan={(result) => {
                  if (result && result.length > 0) {
                    const rawValue = result[0].rawValue;
                    const code = rawValue.split('?t=')[1] || rawValue;
                    setScanInput(code);
                    handleLookup(code);
                  }
                }}
                components={{ audio: false, finder: false }}
                styles={{ container: { width: '100%', height: '100%' } }}
              />
               {/* Overlay Grid */}
               <div className="absolute inset-0 grid grid-cols-2 pointer-events-none opacity-50">
                  <div className="border-r border-b border-gold-500/30"></div>
                  <div className="border-b border-gold-500/30"></div>
                  <div className="border-r border-gold-500/30"></div>
                  <div></div>
               </div>
            </div>

            <p className="text-center text-xs text-gray-500 mb-2">- OR TYPE CODE -</p>

            <div className="flex gap-2">
              <input 
                type="text" 
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                placeholder="Scan or Type Code"
                className="flex-1 bg-black border border-gray-700 p-3 text-white focus:border-gold-500 outline-none uppercase font-mono"
                onKeyDown={(e) => e.key === 'Enter' && handleLookup(scanInput)}
              />
              <button 
                onClick={() => handleLookup(scanInput)}
                className="bg-gray-800 hover:bg-gray-700 text-white p-3 border border-gray-700"
              >
                <Search className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <p className="text-xs text-gray-500 w-full mb-1">Test Codes:</p>
              <button onClick={() => { setScanInput('TICKET_OPEN'); handleLookup('TICKET_OPEN'); }} className="text-xs bg-blue-900/30 text-blue-400 px-2 py-1 border border-blue-900">Open</button>
              <button onClick={() => { setScanInput('TICKET_REG'); handleLookup('TICKET_REG'); }} className="text-xs bg-green-900/30 text-green-400 px-2 py-1 border border-green-900">Registered</button>
              <button onClick={() => { setScanInput('TICKET_SCANNED'); handleLookup('TICKET_SCANNED'); }} className="text-xs bg-red-900/30 text-red-400 px-2 py-1 border border-red-900">Scanned</button>
            </div>
          </div>
        </div>

        {/* Result Section */}
        <div className="bg-darkGray border border-gold-500/20 p-6 min-h-[300px] flex items-center justify-center relative">
          {status === 'loading' && <Loader2 className="w-8 h-8 text-gold-500 animate-spin" />}
          
          {status === 'error' && (
            <div className="text-center text-red-500">
              <XCircle className="w-12 h-12 mx-auto mb-2" />
              <p>Ticket Not Found</p>
            </div>
          )}

          {status === 'idle' && (
             <div className="text-center text-gray-600">
               <QrCode className="w-12 h-12 mx-auto mb-2 opacity-50" />
               <p>Waiting for scan...</p>
             </div>
          )}

          {status === 'success' && scannedTicket && (
            <div className="w-full h-full flex flex-col">
              {/* Status Header */}
              <div className={`p-4 text-center font-bold uppercase tracking-widest mb-6 border-b 
                ${scannedTicket.status === 'registered' ? 'bg-green-500 text-black border-green-600' : 
                  scannedTicket.status === 'open' ? 'bg-yellow-500 text-black border-yellow-600' : 
                  'bg-red-500 text-black border-red-600'}`}>
                {scannedTicket.status === 'registered' && "VERIFIED - ALLOW ENTRY"}
                {scannedTicket.status === 'open' && "UNREGISTERED - FILL FORM"}
                {scannedTicket.status === 'scanned' && "ALREADY ENTERED"}
              </div>

              {/* Details */}
              <div className="space-y-4 flex-grow">
                 {scannedTicket.name ? (
                   <>
                     <div>
                       <label className="text-xs text-gray-500 uppercase">Name</label>
                       <p className="text-xl text-white font-semibold">{scannedTicket.name}</p>
                     </div>
                     <div className="grid grid-cols-2 gap-4">
                       <div>
                         <label className="text-xs text-gray-500 uppercase">ID Type</label>
                         <p className="text-gray-300">{scannedTicket.idType}</p>
                       </div>
                       <div>
                         <label className="text-xs text-gray-500 uppercase">ID Number</label>
                         <p className="text-gray-300 font-mono">{scannedTicket.idNumber}</p>
                       </div>
                     </div>
                   </>
                 ) : (
                   <p className="text-gray-400 italic">No attendee details linked yet.</p>
                 )}
                 {scannedTicket.location && (
                    <div className="pt-2">
                       <label className="text-xs text-gray-500 uppercase">Ticket Location</label>
                       <p className="text-gold-500 font-bold">{scannedTicket.location}</p>
                    </div>
                 )}
              </div>

              {/* Actions */}
              <div className="mt-6 pt-6 border-t border-gray-800">
                {scannedTicket.status === 'registered' && (
                  <Button onClick={handleMarkEntered} variant="success" className="w-full py-4 text-lg">
                    MARK AS ENTERED
                  </Button>
                )}
                {scannedTicket.status === 'open' && (
                  <p className="text-center text-yellow-500 text-sm">Direct user to registration desk.</p>
                )}
                {scannedTicket.status === 'scanned' && (
                   <div className="text-center">
                     <p className="text-red-500 font-bold mb-1">STOP!</p>
                     <p className="text-xs text-gray-500">Entry recorded at {new Date(scannedTicket.scannedAt || '').toLocaleTimeString()}</p>
                   </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Helper for loading icon
const Loader2 = ({ className }: { className?: string }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width="24" height="24" viewBox="0 0 24 24" 
    fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" 
    className={className}
  >
    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
  </svg>
);

export default App;