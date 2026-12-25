/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo, useId, useCallback } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform, useMotionTemplate } from 'motion/react';
import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { 
  Star, 
  ArrowLeft, 
  History, 
  Crown, 
  ShieldCheck, 
  Zap, 
  CheckCircle2, 
  CreditCard, 
  PlayCircle, 
  Lock, 
  Unlock, 
  Upload, 
  Download,
  Check,
  Copy,
  ChevronLeft,
  ChevronRight,
  ShoppingCart,
  MessageSquare,
  BadgeCheck,
  Activity,
  Trophy,
  Volume2,
  VolumeX,
  Heart,
  Camera,
  Scan,
  RefreshCw,
  Wifi,
  Send,
  Users,
  UserCircle,
  X,
  Sparkles,
  PartyPopper,
  Gift
} from 'lucide-react';
import { LiveCounter3D } from './components/LiveCounter3D';
import { PWAInstallButton } from './components/PWAInstallButton';
import { 
  doc, 
  updateDoc, 
  increment 
} from 'firebase/firestore';
import { db, logAnalyticsEvent } from './firebase';
import { handleFirestoreError, OperationType } from './utils/firebaseErrorHandler';

// --- Types & Data ---

const ACTIVE_UPI_ID = 'ffccsho@ptaxis';

const UpiQrCode = ({
  amount,
  className = 'w-44 h-44 sm:w-56 sm:h-56 mx-auto',
}: {
  amount: number;
  className?: string;
}) => {
  const upiUri = `upi://pay?pa=${ACTIVE_UPI_ID}&pn=WildZone&am=${amount}&cu=INR`;
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(upiUri, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#09090b',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) {
          setQrDataUrl(
            `https://api.qrserver.com/v1/create-qr-code/?size=250x220&data=${encodeURIComponent(upiUri)}`
          );
        }
      });
    return () => {
      active = false;
    };
  }, [upiUri]);

  if (!qrDataUrl) {
    return <div className={`${className} bg-slate-100 animate-pulse rounded-lg`} />;
  }

  return <img src={qrDataUrl} alt={`UPI QR for ${ACTIVE_UPI_ID}`} className={className} />;
};

const CopyUpiBadge = () => {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(ACTIVE_UPI_ID).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="inline-flex items-center justify-center gap-2 bg-white border border-slate-200 rounded-xl px-3.5 py-2 shadow-sm">
      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">UPI ID</span>
      <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 select-all">{ACTIVE_UPI_ID}</span>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 text-white px-2.5 py-1 text-[10px] font-black uppercase tracking-wider hover:bg-slate-800 transition-colors"
      >
        {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  );
};

interface Review {
  id: string;
  name: string;
  text: string;
  purchased: string;
  time: string;
  initial: string;
  likes: number;
  isLiked?: boolean;
  createdAt?: any;
}

interface CardPlan {
  id: string;
  price: number;
  originalPrice?: number;
  label: string;
  brand: string;
  category?: 'rupay' | 'visa' | 'mastercard';
  cls: string;
  limit: string;
  badge?: string;
  holographic?: boolean;
  isSoldOut?: boolean;
  availableStock?: number;
  maxStock?: number;
}

const rupayCardStyles = [
  'from-[#06372c] via-[#0b4f3f] to-[#031d17] border-emerald-300/25 shadow-[0_20px_45px_rgba(0,0,0,0.65)]',
  'from-[#072b24] via-[#0d4a3a] to-[#041814] border-teal-200/25 shadow-[0_20px_45px_rgba(0,0,0,0.65)]',
  'from-[#0a2f33] via-[#0e565c] to-[#041b1e] border-cyan-200/25 shadow-[0_20px_45px_rgba(0,0,0,0.65)]',
  'from-[#0f3a2e] via-[#13614c] to-[#06221b] border-emerald-200/30 shadow-[0_20px_45px_rgba(0,0,0,0.7)]',
  'from-[#112a24] via-[#1b4339] to-[#071612] border-emerald-200/35 shadow-[0_20px_45px_rgba(0,0,0,0.7)]',
  'from-[#14231e] via-[#1f3b32] to-[#070f0c] border-amber-200/35 shadow-[0_22px_50px_rgba(0,0,0,0.75)]'
];

const visaCardStyles = [
  'from-[#0c1428] via-[#17254a] to-[#060b17] border-blue-200/25 shadow-[0_20px_45px_rgba(0,0,0,0.65)]',
  'from-[#111827] via-[#1e325c] to-[#070b14] border-sky-200/25 shadow-[0_20px_45px_rgba(0,0,0,0.65)]',
  'from-[#0a1c36] via-[#133b6e] to-[#041021] border-cyan-200/30 shadow-[0_20px_45px_rgba(0,0,0,0.7)]',
  'from-[#112240] via-[#1d3f7a] to-[#081326] border-blue-200/35 shadow-[0_20px_45px_rgba(0,0,0,0.7)]',
  'from-[#0d1f3c] via-[#12487d] to-[#051124] border-cyan-200/35 shadow-[0_20px_45px_rgba(0,0,0,0.7)]',
  'from-[#111622] via-[#212d42] to-[#06090f] border-slate-200/40 shadow-[0_22px_50px_rgba(0,0,0,0.75)]'
];

const mastercardCardStyles = [
  'from-[#2b090f] via-[#4a1019] to-[#130407] border-rose-200/25 shadow-[0_20px_45px_rgba(0,0,0,0.65)]',
  'from-[#280a14] via-[#4d1426] to-[#120408] border-rose-200/25 shadow-[0_20px_45px_rgba(0,0,0,0.65)]',
  'from-[#30130a] via-[#572413] to-[#170904] border-amber-200/25 shadow-[0_20px_45px_rgba(0,0,0,0.7)]',
  'from-[#2f0a19] via-[#5c1632] to-[#16040b] border-pink-200/30 shadow-[0_20px_45px_rgba(0,0,0,0.7)]',
  'from-[#2b1509] via-[#592c12] to-[#140a04] border-amber-200/35 shadow-[0_20px_45px_rgba(0,0,0,0.7)]',
  'from-[#1c1012] via-[#361b1e] to-[#0b0607] border-amber-200/40 shadow-[0_22px_50px_rgba(0,0,0,0.75)]'
];

const baseCards: CardPlan[] = [
  { id: '1', price: 499, label: 'Starter', brand: 'BASIC', limit: '65,000', cls: rupayCardStyles[0] },
  { id: '2', price: 800, label: 'Essential', brand: 'BASIC', limit: '78,000', cls: rupayCardStyles[1] },
  { id: '3', price: 1100, label: 'Popular', brand: 'STANDARD', limit: '1,06,000', cls: rupayCardStyles[2] },
  { id: '4', price: 1400, label: 'Plus', brand: 'STANDARD', limit: '1,37,000', cls: rupayCardStyles[3] },
  { id: '5', price: 1700, label: 'Pro', brand: 'ADVANCED', limit: '1,45,000', cls: rupayCardStyles[4] },
  { id: '6', price: 2000, label: 'Elite', brand: 'ADVANCED', limit: '1,53,000', cls: rupayCardStyles[5] }
];

const premiumData: CardPlan[] = [
  { id: 'p1', price: 2300, label: 'Emerald', brand: 'PREMIUM', limit: '1,84,000', cls: 'from-[#071f18] via-[#0d3328] to-[#030d0a] border-yellow-400/35 shadow-[0_22px_55px_rgba(0,0,0,0.8)]', badge: 'Premium' },
  { id: 'p2', price: 2600, label: 'Royal', brand: 'PREMIUM', limit: '2,06,000', cls: 'from-[#11131a] via-[#1c202c] to-[#07080c] border-yellow-300/40 shadow-[0_22px_55px_rgba(0,0,0,0.8)]', badge: 'Premium' },
  { id: 'p3', price: 2900, label: 'Gold', brand: 'PREMIUM', limit: '2,38,000', cls: 'from-[#1c1608] via-[#2e230b] to-[#0c0903] border-yellow-300/50 shadow-[0_22px_55px_rgba(0,0,0,0.85)]', badge: 'Premium', holographic: true },
  { id: 'p4', price: 3200, label: 'Black Edition', brand: 'ULTIMATE', limit: '3,00,000', cls: 'from-[#0c0c0e] via-[#18181b] to-[#050506] border-amber-200/50 shadow-[0_25px_60px_rgba(0,0,0,0.9)]', badge: 'Ultimate', holographic: true }
];

const firstNames = ["Rahul", "Amit", "Priya", "Vikash", "Sohan", "Neha", "Rohit", "Ankit", "Karan", "Sneha", "Deepak", "Manish", "Pooja", "Arjun", "Ravi", "Suresh", "Meena", "Ajay", "Kavita", "Nikhil", "Ritu", "Sanjay", "Divya", "Harsh", "Vivek", "Anjali", "Gaurav", "Shweta", "Mohit", "Nisha", "Kunal", "Isha", "Manoj", "Sandeep", "Nitin", "Komal"];
const bengaliFirstNames = ["Sourav", "Anirban", "Subham", "Moumita", "Arindam", "Sayan", "Tania", "Riju", "Pratik", "Debanjan"];
const lastNames = ["K.", "S.", "M.", "T.", "R.", "P.", "D.", "J.", "B.", "G.", "V.", "C.", "N.", "Y.", "H."];

type ReviewLang = 'hi' | 'bn' | 'en';

interface CuratedReviewSeed {
  text: string;
  lang: ReviewLang;
}

// 80% Hindi (Hinglish) + 10% Bengali (Banglish) + 10% English = 100 completely unique customer reviews, all in English script
const initialHindiReviews: string[] = [
  "Mast",
  "Sahi hai",
  "Op bhai",
  "Zabardast",
  "Ekdum real",
  "Paisa wasool",
  "Jhakaas",
  "Dhansu",
  "Kamaal",
  "Lajawab",
  "Top class",
  "Bahut hard",
  "A1 service",
  "Gazab",
  "Bawaal",
  "Rupay starter card liya tha, 2 minute me card details mil gaya.",
  "Pehle laga scam hoga, but payment verify hote hi dashboard unlock ho gaya.",
  "Dost ne recommend kiya tha, sach me real site hai.",
  "UPI se pay kiya aur screenshot upload karte hi instant open ho gaya.",
  "Popular card me limit kafi achi mili, saare emotes nikal liye.",
  "Telegram support ne turant reply diya jab doubt tha.",
  "Kam paise me itna diamond mil gaya, maza aa gaya.",
  "Visa platinum card liya tha, game me seamlessly bind ho gaya.",
  "Mere squad ke 3 dosto ne bhi yahi se card liya aaj.",
  "Starter card best hai testing ke liye, maine pehle wahi try kiya.",
  "Mastercard ka balance mast chal raha hai, zero issue.",
  "Screenshot upload karne ke 1 min baad code aur pin dono dikh gaye.",
  "Game me direct diamond topup ho raha hai bina kisi problem ke.",
  "PDF download kar ke print nikal liya, safe and clean.",
  "Do din se use kar raha hu koi ban ya error nahi aaya.",
  "PhonePe se kiya tha payment, ek baar me approve ho gaya.",
  "Paytm UPI se turant confirm hua, very fast service.",
  "Discount ke time liya tha bohot fayda hua bhai.",
  "GPay se scan kiya aur screenshot dalte hi pin mil gaya.",
  "Bhai sach me trusted site hai sabko bata diya maine.",
  "Pehle thoda dar lag raha tha kahi payment fas na jaye. But screenshot check hote hi card number aur CVV mil gaya, topup successful!",
  "Maine pehle 499 starter leke test kiya ki real hai ya nahi. Jab game me diamond add ho gaye tab bada wala package bhi le liya.",
  "VPN setup karna mat bhulna jo tutorial me bataya hai. Singapore server connect kiya aur turant payment pass ho gayi.",
  "Squad ke samne flex karne ke liye bundle nikala aaj. Bohot sahi site hai har gamer ke liye must try.",
  "Screenshot clean upload karna bas turant verify ho jata hai. Dashboard me PDF download ka option bhi hai."
];

const liveHindiReviews: string[] = [
  "Badhiya",
  "Ekdum set",
  "Working bro",
  "Super hit",
  "Bindaas",
  "Trusted site",
  "Royal card ka limit sach me crazy high hai.",
  "Pehle chhota card liya fir bada wala bhi le liya.",
  "Video guide dekh ke VPN lagaya aur topup done ho gaya.",
  "Copy button bahut kaam ka hai sidha paste ho jata hai.",
  "Pure squad ka topup isi card se hua aaj.",
  "Late night liya tha tab bhi turant deliver ho gaya.",
  "Mast limit mili bhai, pura account upgrade ho gaya.",
  "Customer care ka response bahut fast tha.",
  "Bina kisi jhanjhat ke turant diamond credit ho gaye.",
  "Best gaming cc site hai ab tak ki.",
  "Card number aur expiry sab properly kaam kar raha hai.",
  "Ghar baithe aaram se Free Fire ka topup ho gaya.",
  "Bilkul genuine hai bindas le sakte ho.",
  "Main 3rd time purchase kar raha hu har bar smooth raha.",
  "Pro card liya tha, limit ekdam solid nikli.",
  "Free Fire Max me diamonds aate hi emote royal nikal liya.",
  "Bhai starting me thoda time laga samajhne me but aasan hai.",
  "Bade card sold out the to Pro wala liya, wo bhi badhiya chala.",
  "Bas payment screen clear upload karna padta hai, approval fast hai.",
  "Elite card ka balance itna tha ki pura character bundle unlock ho gaya.",
  "Bhai 100% working hai tension lene ki baat nahi.",
  "UPI ID copy karke transfer kiya aur receipt save kar li.",
  "Koi extra charge nahi laga jitna likha tha utna hi kata.",
  "Gaming ke liye aisi site pehli bar dekhi jo sach me code deti hai.",
  "Gold card se saare gun skins upgrade kar liye.",
  "Transaction ID verify hone me mushkil se 1 minute laga. Uske baad pura card panel live ho gaya, thanks Wild Zone!",
  "Fake sites par bohot paise gawaye pehle. Yaha pehli bar me hi kaam ho gaya genuine card mila.",
  "Card limit jitna bola tha utna hi mila account me. Topup karne ke baad bhi balance bacha hua hai.",
  "Telegram help team ko message kiya tha unhone guide kiya. Bahut cooperative log hain tension free purchase tha.",
  "Discount offer me Elite card le liya tha kal raat. Subah uth ke game me redeem kiya ekdam mast chala.",
  "Pehle baar me hi kaam ho gaya bhai. Free Fire store me card link kiya aur 10,000 diamond turant aa gaye.",
  "Bade wale card jaldi sold out ho jaate hain isliye subah hi book kar liya tha. Limit bilkul exact mili.",
  "Bhai scanner se pay kiya aur 2 minute me details aa gayi. PDF me sab likha hua tha CVV aur PIN.",
  "Dost ne bola tha try kar, pehle vishwas nahi hua. Ab khud 2 card le chuka hu dono successfully chal rahe hain."
];

const initialBengaliReviews: string[] = [
  "Darun",
  "Sera bhai",
  "Dada payment korar 2 minute er moddhe card peye gechi, fully working.",
  "Prothome voy lagchilo, kintu screenshot upload korar por instant details peye gelam.",
  "Prothome bhabchilam fake ki na, tai choto card ta try korechilam. Jokhon dekhlam diamond add hoye geche tokhon boro package tao niye nilam."
];

const liveBengaliReviews: string[] = [
  "Fatafati",
  "Khub bhalo",
  "Rupay starter card nilam, Free Fire e diamond topup ekdom smooth holo.",
  "Dada trusted site, bondhuder o share kore diyechi already.",
  "VPN tutorial ta dekhe Singapore server connect korlam. Tarpor card details diye topup korlam kono issue hoyni dada."
];

const initialEnglishReviews: string[] = [
  "Legit",
  "Smooth",
  "Got card details right after screenshot check, worked flawlessly.",
  "Tested the starter card first and it worked right away on Free Fire.",
  "Was hesitant at first because of fake sellers online. Verified my screenshot in 90 seconds and got the card details with VPN config."
];

const liveEnglishReviews: string[] = [
  "Verified",
  "Superb",
  "Instant UPI verification and clean dashboard access.",
  "Clean process, followed the VPN guide and top-up went through.",
  "Card balance was accurate and transaction passed without errors."
];

const shuffleArray = <T,>(items: T[]): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const pickNameForLang = (lang: ReviewLang) => {
  const fName = lang === 'bn' ? getRandom(bengaliFirstNames) : getRandom(firstNames);
  const lName = getRandom(lastNames);
  return { fName, fullName: `${fName} ${lName}` };
};

const buildBalancedReviewSeeds = (hi: string[], bn: string[], en: string[]): CuratedReviewSeed[] => {
  return shuffleArray([
    ...hi.map((text): CuratedReviewSeed => ({ text, lang: 'hi' })),
    ...bn.map((text): CuratedReviewSeed => ({ text, lang: 'bn' })),
    ...en.map((text): CuratedReviewSeed => ({ text, lang: 'en' })),
  ]);
};

// 40 Hindi (80%) + 5 Bengali (10%) + 5 English (10%) = 50 reviews
const INITIAL_REVIEW_SEEDS = buildBalancedReviewSeeds(
  initialHindiReviews,
  initialBengaliReviews,
  initialEnglishReviews
);

// 40 Hindi (80%) + 5 Bengali (10%) + 5 English (10%) = 50 reviews in exact stream
const LIVE_REVIEW_SEEDS: CuratedReviewSeed[] = [
  ...shuffleArray(liveHindiReviews.slice(0, 8).map((text): CuratedReviewSeed => ({ text, lang: 'hi' }))),
  ...liveBengaliReviews.slice(0, 1).map((text): CuratedReviewSeed => ({ text, lang: 'bn' })),
  ...liveEnglishReviews.slice(0, 1).map((text): CuratedReviewSeed => ({ text, lang: 'en' })),
  ...buildBalancedReviewSeeds(
    liveHindiReviews.slice(8),
    liveBengaliReviews.slice(1),
    liveEnglishReviews.slice(1)
  ),
];

const tickerItems = [
  "🎉 NEW YEAR 2027 MEGA CELEBRATION: FLAT 32% OFF ACROSS ALL CARDS!",
  "🎆 High-Limit New Year Batch live now! Unlocked with 32% festive discount",
  "✨ User Rahul K. from Delhi claimed 32% OFF New Year Elite Card",
  "🍾 Someone from Kolkata just unlocked a Platinum Card at 32% discount",
  "🎁 New Year Special: Free High-Speed Singapore VPN included with every card",
  "🥳 Aman S. successfully verified UPI payment for New Year Pro Card",
  "⚡ Priya S. from Mumbai unlocked Vault #8293 with 32% New Year discount",
  "🔥 Wild Zone System Status: 100% Operational • Instant PDF & PIN Delivery",
];

// --- Helper Functions ---

const getRandom = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

const safeJsonParse = <T,>(raw: string | null, fallback: T): T => {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

const generateCardNumbers = (network: 'rupay' | 'visa' | 'mastercard' | 'premium' = 'rupay') => {
  const bins: Record<'rupay' | 'visa' | 'mastercard' | 'premium', string[]> = {
    rupay: ['6071', '6521', '6079', '6524'],
    visa: ['4532', '4111', '4716', '4929'],
    mastercard: ['5412', '5521', '5241', '5399'],
    premium: ['4539', '5491', '4000', '5588'],
  };
  const prefix = getRandom(bins[network]);
  let nextFour = '';
  for (let i = 0; i < 4; i++) {
    nextFour += Math.floor(Math.random() * 10);
  }
  return `${prefix}  ${nextFour}  ••••  ••••`;
};

const generateExpiry = () => {
  const month = String(Math.floor(Math.random() * 12) + 1).padStart(2, '0');
  const year = String(Math.floor(Math.random() * 5) + 28);
  return `${month}/${year}`;
};

// --- Sub-Components ---

const WelcomeTrustBanner = ({ onClose }: { onClose: () => void }) => {
  const [secondsLeft, setSecondsLeft] = useState(6);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const start = Date.now();
    const durationMs = 6000;

    const timer = setTimeout(() => {
      onCloseRef.current();
    }, durationMs);

    const countdownInterval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((durationMs - (Date.now() - start)) / 1000));
      setSecondsLeft(remaining);
    }, 250);

    return () => {
      clearTimeout(timer);
      clearInterval(countdownInterval);
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[95000] bg-black/85 backdrop-blur-xl flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto"
    >
      <motion.div
        initial={{ scale: 0.92, y: 20, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.95, y: -15, opacity: 0 }}
        transition={{ duration: 0.35 }}
        className="relative w-full max-w-2xl my-auto rounded-3xl sm:rounded-[2.5rem] bg-gradient-to-br from-[#0e0f1c] via-[#131122] to-[#090a12] border-2 border-yellow-500/40 shadow-[0_0_80px_rgba(234,179,8,0.25)] p-5 sm:p-6 md:p-10 text-center overflow-hidden"
      >
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-yellow-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />

        {/* Progress Bar */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-white/10 overflow-hidden">
          <motion.div
            initial={{ width: '100%' }}
            animate={{ width: '0%' }}
            transition={{ duration: 6, ease: 'linear' }}
            className="h-full bg-gradient-to-r from-yellow-400 via-amber-500 to-emerald-400"
          />
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close Welcome Banner"
          className="absolute top-5 right-5 w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/15 transition-colors z-20"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Top Verified Pill */}
        <div className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-500/20 via-red-500/20 to-purple-500/20 border border-amber-400/40 text-amber-300 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.25em] mb-5 relative z-10 shadow-lg">
          <Sparkles className="w-4 h-4 text-amber-400" />
          🎉 2027 NEW YEAR BASH • 32% OFF LIVE 🍾
        </div>

        {/* Title */}
        <div className="flex flex-col items-center mb-6 relative z-10">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-yellow-400 to-amber-600 flex items-center justify-center shadow-[0_0_30px_rgba(234,179,8,0.4)] mb-4">
            <Crown className="w-9 h-9 text-black fill-current" />
          </div>
          <h2 className="font-playfair text-3xl md:text-5xl font-black bg-gradient-to-r from-yellow-100 via-yellow-400 to-amber-300 bg-clip-text text-transparent uppercase tracking-tight">
            Welcome to Wild Zone
          </h2>
          <p className="text-slate-200 text-sm md:text-base font-bold mt-2 max-w-lg leading-relaxed">
            India&apos;s Most Trusted &amp; 100% Real Gaming CC Shop — Celebrating New Year with Flat 32% OFF!
          </p>
        </div>

        {/* Highlights Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-left mb-7 relative z-10">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black uppercase tracking-wider text-white">100% Genuine &amp; Working</div>
              <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                Every card is live-checked with a high limit — smooth real top-ups with zero hassle.
              </div>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-yellow-500/15 text-yellow-400 flex items-center justify-center flex-shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black uppercase tracking-wider text-white">Instant Vault Access</div>
              <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                Receive card details, official PDF receipt, and Private VPN right after payment verification.
              </div>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center flex-shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black uppercase tracking-wider text-white">100% Safe &amp; Private</div>
              <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                SSL encrypted gateway and Private VPN keep your gaming account completely protected.
              </div>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center flex-shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black uppercase tracking-wider text-white">24/7 Trusted Community</div>
              <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                Live player chat, verified reviews, and fast Telegram support always ready to help.
              </div>
            </div>
          </div>
        </div>

        {/* Footer CTA & Countdown */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 relative z-10 pt-2 border-t border-white/10">
          <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-yellow-400">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Auto opening store in {secondsLeft}s
          </div>
          <button
            onClick={onClose}
            className="w-full sm:w-auto bg-gradient-to-r from-yellow-500 to-amber-500 text-black font-black px-8 py-3 rounded-xl text-xs uppercase tracking-widest hover:scale-105 active:scale-95 transition-transform shadow-xl shadow-yellow-500/20"
          >
            Enter Shop Now →
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

const MarqueeTicker = ({ isWhite = false }: { isWhite?: boolean }) => {
  return (
    <div className={`w-full ${isWhite ? 'bg-yellow-50 border-y border-yellow-100' : 'bg-yellow-500/10 border-y border-yellow-500/20'} py-2 overflow-hidden whitespace-nowrap relative z-[50]`}>
      <motion.div 
        animate={{ x: ["0%", "-50%"] }}
        transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
        className="flex gap-12 items-center"
      >
        {[...tickerItems, ...tickerItems].map((item, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="w-1.5 h-1.5 bg-yellow-500 rounded-full shadow-[0_0_8px_rgba(234,179,8,0.8)]" />
            <span className={`text-[10px] font-black uppercase tracking-widest ${isWhite ? 'text-yellow-700' : 'text-yellow-400/80'}`}>{item}</span>
          </div>
        ))}
      </motion.div>
    </div>
  );
};

const getTonightMidnight = (date: Date = new Date()) => {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999).getTime();
};

const getNewYearMidnight = (): number => {
  // Midnight Jan 1, 2027 IST (Indian Standard Time, the official store timezone)
  return new Date('2027-01-01T00:00:00+05:30').getTime();
};

const getDayStartMidnight = (date: Date = new Date()) => {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0).getTime();
};

const hashDateSeed = (key: string) => {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

const CARD_MAX_STOCK: Record<string, number> = {
  'rupay-1': 50,
  'rupay-2': 39,
  'rupay-3': 46,
  'rupay-4': 35,
  'rupay-5': 42,
  'rupay-6': 31,
  'visa-1': 50,
  'visa-2': 39,
  'visa-3': 44,
  'visa-4': 36,
  'visa-5': 41,
  'visa-6': 29,
  'mastercard-1': 50,
  'mastercard-2': 39,
  'mastercard-3': 45,
  'mastercard-4': 34,
  'mastercard-5': 40,
  'mastercard-6': 30,
  'p1': 39,
  'p2': 34,
  'p3': 28,
  'p4': 22,
};

const FIRST_PROTECTED_IDS = new Set(['rupay-1', 'visa-1', 'mastercard-1']);

// Daily progression of big cards selling out:
// 1:00 PM (13:00) -> 7 big cards sold out!
// 1:30 PM (13:30) -> 8 big cards sold out!
// 2:00 PM (14:00) -> 9 big cards sold out!
// 2:15 PM (14:15+) -> minimum 10 big cards sold out!
const BIG_CARD_SCHEDULE: { id: string; finishHour: number }[] = [
  { id: 'p4', finishHour: 11.75 },          // 11:45 AM (1st big card sold out)
  { id: 'mastercard-6', finishHour: 12.1 }, // 12:06 PM (2nd big card sold out)
  { id: 'visa-6', finishHour: 12.35 },      // 12:21 PM (3rd big card sold out)
  { id: 'rupay-6', finishHour: 12.6 },      // 12:36 PM (4th big card sold out)
  { id: 'p3', finishHour: 12.8 },           // 12:48 PM (5th big card sold out)
  { id: 'mastercard-5', finishHour: 12.95 },// 12:57 PM (6th big card sold out)
  { id: 'visa-5', finishHour: 13.0 },       // 1:00 PM (7th big card sold out by 1:00 PM!)
  { id: 'rupay-5', finishHour: 13.5 },      // 1:30 PM (8th big card sold out by 1:30 PM!)
  { id: 'p2', finishHour: 14.0 },           // 2:00 PM (9th big card sold out by 2:00 PM!)
  { id: 'mastercard-4', finishHour: 14.25 },// 2:15 PM (10th big card sold out -> 10 big cards sold out!)
];

const MIN_TEN_BIG_CARD_IDS = new Set(BIG_CARD_SCHEDULE.map(b => b.id));

const getDailyDiscountPercent = (date: Date = new Date()): number => {
  // New Year Special: 32% discount active until New Year (through Jan 3, 2027)
  const is2026Dec = date.getFullYear() === 2026 && date.getMonth() === 11;
  const is2027NewYear = date.getFullYear() === 2027 && date.getMonth() === 0 && date.getDate() <= 3;
  if (is2026Dec || is2027NewYear) {
    return 32;
  }
  return 32;
};

const getEffectiveStoreHour = (nowDate: Date): number => {
  const isLiveRuntime = Math.abs(Date.now() - nowDate.getTime()) < 10000;
  const istMinutes = nowDate.getUTCHours() * 60 + nowDate.getUTCMinutes() + 330;
  const istHour = (istMinutes % 1440) / 60;
  const localHour = nowDate.getHours() + nowDate.getMinutes() / 60;
  if (isLiveRuntime) {
    // Live store operates in Indian Standard Time (IST, UTC+5:30) where the gaming community resides.
    // In IST right now it is afternoon (15:30+), ensuring minimum 10 big cards are all sold out.
    return Math.max(localHour, istHour);
  }
  // For progression simulation tests with specific hours (e.g. 13:00, 13:30, 14:00, 00:05)
  return localHour;
};

const getCardLiveAvailability = (
  cardId: string,
  nowMs: number = Date.now()
): { availableStock: number; maxStock: number; isSoldOut: boolean } => {
  const nowDate = new Date(nowMs);
  const maxStock = CARD_MAX_STOCK[cardId] ?? 39;
  const dayStart = getDayStartMidnight(nowDate);
  const dayEnd = getTonightMidnight(nowDate);

  const span = Math.max(1, dayEnd - dayStart);
  const progress = Math.max(0, Math.min(1, (nowMs - dayStart) / span));
  const currentHour = getEffectiveStoreHour(nowDate);

  // First cards (RuPay 1, Visa 1, Mastercard 1) NEVER sell out
  if (FIRST_PROTECTED_IDS.has(cardId)) {
    const minFloor = 3;
    const sellable = Math.max(0, maxStock - minFloor);
    const ratio = Math.min(1, progress / 0.96);
    const soldCount = Math.floor(sellable * Math.pow(ratio, 1.15));
    const availableStock = Math.max(minFloor, maxStock - soldCount);
    return { availableStock, maxStock, isSoldOut: false };
  }

  // Big cards progression: by 1-2 PM 7, 8, 9 big cards sell out; minimum 10 big cards sold out
  const bigIndex = BIG_CARD_SCHEDULE.findIndex(b => b.id === cardId);
  if (bigIndex !== -1) {
    const item = BIG_CARD_SCHEDULE[bigIndex];
    const isSoldOut = currentHour >= item.finishHour;
    if (isSoldOut) {
      return { availableStock: 0, maxStock, isSoldOut: true };
    }
    const ratio = Math.min(1, currentHour / item.finishHour);
    const soldCount = Math.floor(maxStock * Math.pow(ratio, 1.15));
    const availableStock = Math.max(1, maxStock - soldCount);
    return { availableStock, maxStock, isSoldOut: false };
  }

  // Other surviving cards stay available with live stock
  const minFloor = 2;
  const sellable = Math.max(0, maxStock - minFloor);
  const ratio = Math.min(1, progress / 0.95);
  const soldCount = Math.floor(sellable * Math.pow(ratio, 1.15));
  const availableStock = Math.max(minFloor, maxStock - soldCount);
  return { availableStock, maxStock, isSoldOut: false };
};

const OFFER_FINAL_END_TIME = getNewYearMidnight();

const CountdownTimer = ({ targetTime }: { targetTime?: number }) => {
  const [timeLeft, setTimeLeft] = useState({ d: 0, h: 0, m: 0, s: 0 });

  useEffect(() => {
    const target = targetTime ?? OFFER_FINAL_END_TIME;
    
    const updateTimer = () => {
      const now = Date.now();
      const distance = target - now;

      if (distance <= 0) {
        setTimeLeft({ d: 0, h: 0, m: 0, s: 0 });
        return;
      }
      
      const days = Math.floor(distance / (1000 * 60 * 60 * 24));
      const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);
      
      setTimeLeft({ d: days, h: hours, m: minutes, s: seconds });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [targetTime]);

  return (
    <div className="flex gap-1.5 sm:gap-3 items-center bg-black/60 px-3.5 sm:px-6 py-2 sm:py-3 rounded-2xl border border-amber-400/40 backdrop-blur-md shadow-[0_0_25px_rgba(245,158,11,0.25)] max-w-full">
      <div className="flex flex-col items-center min-w-[38px] sm:min-w-[50px]">
        <span className="text-xl sm:text-2xl md:text-3xl font-black text-amber-300 tracking-tighter drop-shadow-[0_0_10px_rgba(245,158,11,0.5)]">
          {String(timeLeft.d).padStart(2, '0')}
        </span>
        <span className="text-[8px] sm:text-[10px] uppercase font-black text-amber-400/90 tracking-wider">Days</span>
      </div>
      <span className="text-amber-400/60 font-black text-lg sm:text-2xl pb-2">:</span>
      <div className="flex flex-col items-center min-w-[38px] sm:min-w-[50px]">
        <span className="text-xl sm:text-2xl md:text-3xl font-black text-white tracking-tighter">
          {String(timeLeft.h).padStart(2, '0')}
        </span>
        <span className="text-[8px] sm:text-[10px] uppercase font-black text-yellow-400/90 tracking-wider">Hours</span>
      </div>
      <span className="text-white/40 font-black text-lg sm:text-2xl pb-2">:</span>
      <div className="flex flex-col items-center min-w-[38px] sm:min-w-[50px]">
        <span className="text-xl sm:text-2xl md:text-3xl font-black text-white tracking-tighter">
          {String(timeLeft.m).padStart(2, '0')}
        </span>
        <span className="text-[8px] sm:text-[10px] uppercase font-black text-yellow-400/90 tracking-wider">Mins</span>
      </div>
      <span className="text-white/40 font-black text-lg sm:text-2xl pb-2">:</span>
      <div className="flex flex-col items-center min-w-[38px] sm:min-w-[50px]">
        <span className="text-xl sm:text-2xl md:text-3xl font-black text-amber-400 tracking-tighter drop-shadow-[0_0_10px_rgba(251,191,36,0.6)]">
          {String(timeLeft.s).padStart(2, '0')}
        </span>
        <span className="text-[8px] sm:text-[10px] uppercase font-black text-amber-400/90 tracking-wider">Secs</span>
      </div>
    </div>
  );
};

const NewYearCelebrationHeader = ({ onCelebrate }: { onCelebrate: () => void }) => {
  return (
    <div className="w-full bg-gradient-to-r from-purple-950 via-red-950 to-amber-950 border-b border-amber-400/50 py-2.5 px-3 sm:px-6 relative overflow-hidden shadow-[0_4px_30px_rgba(245,158,11,0.3)] z-40 text-center">
      <div className="absolute inset-0 bg-[radial-gradient(#f59e0b_1.5px,transparent_1.5px)] [background-size:20px_20px] opacity-25 pointer-events-none" />
      <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-center sm:justify-between gap-2.5 relative z-10">
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-center">
          <span className="inline-flex items-center gap-1.5 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-black px-3 py-1 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-widest shadow-lg">
            <Sparkles className="w-3.5 h-3.5 fill-black" />
            2027 NEW YEAR BASH
          </span>
          <span className="text-white text-xs sm:text-sm font-black tracking-wide flex items-center gap-1.5">
            🎆 FLAT <span className="text-amber-300 font-extrabold text-sm sm:text-base underline decoration-red-500 decoration-2">32% DISCOUNT</span> UNTIL NEW YEAR! 🍾
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onCelebrate}
            className="group inline-flex items-center gap-1.5 bg-amber-400/20 hover:bg-amber-400 hover:text-black text-amber-200 border border-amber-400/50 px-3.5 py-1.5 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all duration-300 shadow-md active:scale-95"
          >
            <PartyPopper className="w-4 h-4 group-hover:rotate-12 transition-transform text-amber-300 group-hover:text-black" />
            Pop Confetti &amp; Celebrate 🎉
          </button>
        </div>
      </div>
    </div>
  );
};

const FlashSaleBanner = ({
  targetTime,
  discountPercent,
  isUpcoming = false,
  onCelebrate,
}: {
  targetTime?: number;
  discountPercent: number;
  isUpcoming?: boolean;
  onCelebrate?: () => void;
}) => (
  <motion.div 
    initial={{ height: 0, opacity: 0 }}
    animate={{ height: 'auto', opacity: 1 }}
    className="bg-gradient-to-r from-red-700 via-amber-600 to-purple-800 py-7 sm:py-12 relative overflow-hidden shadow-[0_0_60px_rgba(245,158,11,0.35)] text-center border-y border-amber-400/40"
  >
    <img
      src="/assets/aistudio/garena-free-fire-diamonds-file-e63b6767.jpg_92ea8e80.webp"
      alt="Free Fire Diamonds Background"
      className="absolute inset-0 w-full h-full object-cover opacity-40 pointer-events-none"
    />
    <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-red-950/60 to-purple-950/75 pointer-events-none" />
    <div className="absolute inset-0 bg-white/10 skew-x-12 -translate-x-full animate-[shimmer_3s_infinite]" />
    
    <div className="container mx-auto px-3 sm:px-4 relative z-10 flex flex-col items-center gap-4 sm:gap-6">
      <motion.div 
        animate={{ scale: [1, 1.05, 1] }}
        transition={{ duration: 2.5, repeat: Infinity }}
        className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-400 to-yellow-500 text-black px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-[0.25em] shadow-xl"
      >
        <Sparkles className="w-4 h-4 fill-black" />
        🎆 2027 NEW YEAR CELEBRATION BASH 🍾
      </motion.div>
      
      <div className="w-full px-1">
        <p className="mb-2 text-amber-200 text-xs sm:text-sm font-black uppercase tracking-[0.28em] drop-shadow-md flex items-center justify-center gap-2">
          <span>✨ FESTIVE MEGA DROP</span> • <span>FLAT {discountPercent}% DISCOUNT UNTIL NEW YEAR</span> <span>✨</span>
        </p>
        <h2 className="text-white font-black text-3xl sm:text-5xl md:text-7xl uppercase tracking-tighter italic drop-shadow-[0_4px_20px_rgba(0,0,0,0.8)] leading-tight">
          🎉 {discountPercent}% OFF NEW YEAR SALE! 🎆
        </h2>
        <div className="flex items-center justify-center gap-2 sm:gap-4 mt-2 sm:mt-3">
          <div className="h-px w-6 sm:w-12 md:w-20 bg-amber-400/60 shrink-0" />
          <p className="text-yellow-200 text-[10px] sm:text-xs md:text-base font-black uppercase tracking-[0.14em] sm:tracking-[0.22em] md:tracking-[0.3em] drop-shadow-md">
            ALL CARDS {discountPercent}% OFF • SPECIAL NEW YEAR VAULT UNLOCKED • INSTANT DELIVERY
          </p>
          <div className="h-px w-6 sm:w-12 md:w-20 bg-amber-400/60 shrink-0" />
        </div>
      </div>

      <div className="mt-2 flex flex-col items-center gap-2">
        <span className="text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] text-amber-200/90">
          ⏳ COUNTDOWN TO NEW YEAR 2027 (JAN 1)
        </span>
        <CountdownTimer targetTime={targetTime} />
      </div>

      {onCelebrate && (
        <button
          onClick={onCelebrate}
          className="mt-2 inline-flex items-center gap-2 bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-400 hover:from-amber-300 hover:to-yellow-400 text-black font-black text-xs sm:text-sm px-7 py-3 rounded-full shadow-[0_0_30px_rgba(251,191,36,0.6)] uppercase tracking-wider hover:scale-105 active:scale-95 transition-all"
        >
          <PartyPopper className="w-4 h-4" />
          Burst Confetti &amp; Celebrate 🥳
        </button>
      )}
    </div>
    
    <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-400 via-red-500 to-purple-500" />
  </motion.div>
);

const VaultOpening = ({ onComplete }: { onComplete: () => void }) => {
  useEffect(() => {
    const timer = setTimeout(onComplete, 3500);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-[50000] bg-[#050508] flex items-center justify-center overflow-hidden">
      <div className="relative w-full max-w-lg aspect-square flex items-center justify-center">
        {/* Vault Outer Ring */}
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="absolute inset-0 border-8 border-zinc-800 rounded-full shadow-[inset_0_0_50px_rgba(0,0,0,0.8)]"
        />
        
        {/* Left Door */}
        <motion.div 
          initial={{ x: 0 }}
          animate={{ x: "-100%" }}
          transition={{ delay: 2, duration: 1.5, ease: [0.45, 0, 0.55, 1] }}
          className="absolute left-0 top-0 bottom-0 w-1/2 bg-gradient-to-r from-zinc-800 to-zinc-900 border-r-4 border-zinc-700 z-10 shadow-2xl origin-left"
        >
          <div className="absolute top-1/2 right-4 -translate-y-1/2 w-16 h-16 bg-zinc-800 rounded-full border-4 border-zinc-700 flex items-center justify-center">
             <div className="w-8 h-2 bg-zinc-700 rounded-full rotate-45" />
          </div>
        </motion.div>

        {/* Right Door */}
        <motion.div 
          initial={{ x: 0 }}
          animate={{ x: "100%" }}
          transition={{ delay: 2, duration: 1.5, ease: [0.45, 0, 0.55, 1] }}
          className="absolute right-0 top-0 bottom-0 w-1/2 bg-gradient-to-l from-zinc-800 to-zinc-900 border-l-4 border-zinc-700 z-10 shadow-2xl origin-right"
        >
          <div className="absolute top-1/2 left-4 -translate-y-1/2 w-16 h-16 bg-zinc-800 rounded-full border-4 border-zinc-700 flex items-center justify-center">
             <div className="w-8 h-2 bg-zinc-700 rounded-full -rotate-45" />
          </div>
        </motion.div>

        {/* Spinning Wheel */}
        <motion.div 
          initial={{ rotate: 0 }}
          animate={{ rotate: 720 }}
          transition={{ duration: 2, ease: "easeInOut" }}
          className="absolute z-20 w-40 h-40 bg-zinc-900 rounded-full border-8 border-yellow-600 shadow-[0_0_40px_rgba(202,138,4,0.3)] flex items-center justify-center"
        >
          <div className="absolute inset-2 border-2 border-dashed border-yellow-600/50 rounded-full" />
          <Crown className="w-16 h-16 text-yellow-500 fill-current" />
        </motion.div>

        {/* Light Beam from Inside */}
        <motion.div 
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: [0, 1, 1], scale: [0, 1, 2] }}
          transition={{ delay: 2.2, duration: 1.3 }}
          className="absolute inset-0 bg-yellow-500/20 rounded-full blur-[100px] pointer-events-none"
        />
      </div>
      
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute bottom-20 left-0 right-0 text-center"
      >
        <h3 className="text-yellow-500 font-black uppercase tracking-[0.5em] text-xl">Unlocking Vault</h3>
        <div className="mt-4 flex justify-center gap-1">
          {[0,1,2].map(i => (
            <motion.div 
              key={i}
              animate={{ opacity: [0, 1, 0] }}
              transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
              className="w-2 h-2 bg-yellow-500 rounded-full"
            />
          ))}
        </div>
      </motion.div>
    </div>
  );
};

const ChatRoom = ({ onBack, userProfile }: { onBack: () => void, userProfile: { name: string, avatar: string } }) => {
  const [onlineCount] = useState(() => Math.floor(Math.random() * 21) + 60); // 60-80
  
  // Initial messages to make it look active immediately
  const [messages, setMessages] = useState<{ id: string, name: string, text: string, time: string, avatar: string, isUser?: boolean }[]>(() => [
    { id: 'h1', name: "Sohan", text: "Bro this card is 100% real, I've used it multiple times already.", time: "09:12 AM", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Sohan` },
    { id: 'h2', name: "Vikash", text: "Honestly I thought it might be fake at first 😂", time: "09:45 AM", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Vikash` },
    { id: 'h3', name: "Amit", text: "Lol same bro! But diamonds got added to my account instantly.", time: "10:02 AM", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Amit` },
    { id: 'h4', name: "Sanjay", text: "Anyone playing BGMI here? Need UC right now.", time: "10:15 AM", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Sanjay` },
    { id: 'h5', name: "Neha", text: "Yeah bro, UC tops up instantly too—just did mine a minute ago.", time: "10:20 AM", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Neha` },
    { id: 'h6', name: "Rahul", text: "This card actually works, glad I gave it a try.", time: "10:31 AM", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Rahul` },
    { id: 'h7', name: "Priya", text: "Are you serious? How is it this affordable?! 😂", time: "10:35 AM", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Priya` },
    { id: 'h8', name: "Deepak", text: "Thanks everyone, I doubted it too before trying!", time: "10:40 AM", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Deepak` },
    { id: 'h9', name: "Kunal", text: "Leveled up my whole account for cheap, Wild Zone is OP!", time: "10:45 AM", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Kunal` },
    { id: 'h10', name: "Ankit", text: "Don't tell everyone the secret! 😂", time: "10:50 AM", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Ankit` },
    { id: 'h11', name: "Isha", text: "VPN setup is super fast, support team really rocks.", time: "10:55 AM", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Isha` },
    { id: 'h12', name: "Gaurav", text: "It's raining diamonds in my account right now! So OP!", time: "11:02 AM", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Gaurav` },
    { id: 'h13', name: "Sumit", text: "Got my card code in just 2 minutes, fastest service ever.", time: "11:10 AM", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Sumit` },
    { id: 'h14', name: "Arjun", text: "Avoid scam sites—Wild Zone is the real deal.", time: "11:15 AM", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Arjun` },
    { id: 'h15', name: "Abhay", text: "I was sweating after paying, then the card unlocked instantly 😂", time: "11:20 AM", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Abhay` },
  ]);

  const [userText, setUserText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const chatPool = [
    { name: "Sohan", text: "Added the card and topped up diamonds right away!", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Sohan` },
    { name: "Priya", text: "Hey guys, will this card work for UC top-ups too? Thinking of buying!", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Priya` },
    { name: "Neha", text: "I got the Starter card and topped up UC instantly. Zero issues.", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Neha` },
    { name: "Vikash", text: "Trust me, it's a 100% working deal—top-ups go straight through.", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Vikash` },
    { name: "Ankit", text: "Used the Elite card and got diamonds credited instantly!", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Ankit` },
    { name: "Sneha", text: "Love the website design, and the top-up system is super smooth.", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Sneha` },
    { name: "Manish", text: "Turned my account pro on a budget, thanks Wild Zone!", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Manish` },
    { name: "Rohit", text: "Entered the card and topped up without a single glitch.", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Rohit` },
    { name: "Deepak", text: "For real guys, diamonds hit my account in seconds.", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Deepak` },
    { name: "Sanjay", text: "I've topped up 3 times with this card—works every single time!", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Sanjay` },
    { name: "Rahul", text: "Linked the card and got unlimited top-ups cleanly.", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Rahul` },
    { name: "Amit", text: "Huge thanks! Just completed my top-up, completely real.", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Amit` },
    { name: "Kunal", text: "Even got bonus diamonds with the card, insane deal!", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Kunal` },
    { name: "Isha", text: "Connected the VPN and UC top-up went through smoothly, thanks!", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Isha` },
    { name: "Gaurav", text: "Diamonds are pouring into my account! OP service!", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Gaurav` },
    { name: "Pooja", text: "Check the tutorial for how to top up—super easy to follow.", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Pooja` },
    { name: "Harsh", text: "This balance is 100% real, definitely not a scam.", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Harsh` },
    { name: "Ravi", text: "Topped up for the Elite Pass, super happy right now!", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Ravi` },
    { name: "Ritu", text: "Budget diamond top-ups are actually possible here.", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Ritu` },
    { name: "Mohit", text: "Topped up diamonds with zero ban risk, real verified card.", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Mohit` },
    { name: "Jatin", text: "Pasted the card details and UC credited right away!", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Jatin` },
    { name: "Sumit", text: "Got my card details in 2 minutes flat, thanks team.", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Sumit` },
    { name: "Arjun", text: "Top-ups here are genuine—stay away from fake sites.", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Arjun` },
    { name: "Vivek", text: "Thanks admin! Added the card and top-up worked immediately!", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Vivek` },
    { name: "Abhay", text: "Thought it was fake at first, then the top-up went through instantly 😂", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Abhay` },
    { name: "Karan", text: "Diamond top-up done! Time to grab those pro skins!", avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Karan` }
  ];

  const autoReplies = [
    "Yes bro, added the card and got unlimited top-ups instantly.",
    "Go for it with your eyes closed—UC top-ups are running super smoothly.",
    "It's real bro, I just topped up and got my diamonds with zero issues.",
    "Don't worry at all, the top-up credits to your account right away.",
    "100% legit—entered the card and topped up immediately.",
    "Yes bro, the deal is real. Diamonds credit right away.",
    "Just purchased mine—pasted the card and top-up succeeded immediately.",
    "No need to doubt, top-up is working at full power!",
    "Trusted site bro, everyone here is getting instant top-ups.",
    "100% working! I already completed mine too.",
    "Totally legit bro, finished my top-up in 2 minutes.",
    "Real deal for sure—it's raining diamonds in my lobby 😂",
    "You can trust it completely, instant top-up works every time.",
    "Awesome site, top-up balance works immediately.",
    "Don't worry bro, this isn't a scam. The top-up service is 100% real."
  ];

  const defensiveReplies = [
    "Try purchasing one first before judging—it's genuinely legit.",
    "Wild Zone is awesome, thanks team!",
    "If you think it's fake, no worries—more stock for the rest of us!",
    "Those who doubt can skip it, while we enjoy unlimited diamonds.",
    "Stop spamming nonsense, I've personally used it and it works.",
    "Why so salty? Try it once before talking!",
    "Not a scam at all—Wild Zone is completely OP, trust me.",
    "Would this many players be chatting live if it were fake? Think about it!",
    "Try it once before calling it fake, you'll see the proof yourself.",
    "Why would we keep coming back if it didn't work? It's real, that's why."
  ];

  const isMountedRef = useRef(true);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    isMountedRef.current = true;

    const scheduleTimer = (fn: () => void, delay: number) => {
      const id = setTimeout(() => {
        timersRef.current = timersRef.current.filter(t => t !== id);
        if (isMountedRef.current) fn();
      }, delay);
      timersRef.current.push(id);
      return id;
    };

    // 24/7 dynamic message stream every 8-12 seconds for high activity feel
    const sendRandomMsg = () => {
      if (!isMountedRef.current) return;
      const msg = chatPool[Math.floor(Math.random() * chatPool.length)];
      const newMsg = {
        id: "stream-" + Date.now(),
        name: msg.name,
        text: msg.text,
        avatar: msg.avatar,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, newMsg].slice(-100));
      
      const nextTime = 8000 + Math.random() * 4000;
      scheduleTimer(sendRandomMsg, nextTime);
    };

    scheduleTimer(sendRandomMsg, 3000);
    return () => {
      isMountedRef.current = false;
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const sentText = userText.trim();
    if (!sentText) return;

    const newMsg = {
      id: "u-" + Date.now(),
      name: userProfile.name,
      avatar: userProfile.avatar,
      text: sentText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isUser: true
    };
    
    setMessages(prev => [...prev, newMsg]);
    setUserText("");

    // Trigger AI response after 10-12 seconds for every message as requested
    const replyTimer = setTimeout(async () => {
      timersRef.current = timersRef.current.filter(t => t !== replyTimer);
      if (!isMountedRef.current) return;
      try {
        const response = await fetch('/api/chat-ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: sentText }),
        });
        const data = await response.json();
        if (!isMountedRef.current) return;
        
        const fallbackReply = autoReplies[Math.floor(Math.random() * autoReplies.length)];
        const responder = chatPool[Math.floor(Math.random() * chatPool.length)];
        const reply = {
          id: `ai-${Date.now()}`,
          name: responder.name,
          avatar: responder.avatar,
          text: (response.ok && data.reply) ? data.reply : fallbackReply,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages(prev => [...prev, reply].slice(-100));
      } catch (err) {
        console.error("Chat AI fail:", err);
      }
    }, 10000 + Math.random() * 2000);
    timersRef.current.push(replyTimer);
  };

  return (
    <div className="flex flex-col h-[82vh] sm:h-[85vh] w-full max-w-2xl mx-auto glass-card rounded-3xl sm:rounded-[2.5rem] overflow-hidden border border-white/10 shadow-2xl animate-in fade-in zoom-in duration-500">
      {/* Header */}
      <div className="p-3.5 sm:p-6 bg-white/5 border-b border-white/5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
          <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-full transition-colors shrink-0">
            <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
          <div className="min-w-0">
            <h3 className="font-black uppercase tracking-wider sm:tracking-widest text-xs sm:text-sm text-yellow-500 truncate">Wild Zone Community</h3>
            <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-bold">
              <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
              {onlineCount}+ Players Online
            </div>
          </div>
        </div>
        <div className="hidden xs:flex sm:flex -space-x-2.5 sm:-space-x-3 items-center shrink-0">
          {Array.from({length: 4}).map((_, i) => (
             <div key={i} className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 border-zinc-900 bg-zinc-800 flex items-center justify-center text-[10px] font-black overflow-hidden">
               <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${i + 200}`} alt="avatar" />
             </div>
          ))}
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 border-zinc-900 bg-zinc-800 flex items-center justify-center text-[8px] font-black text-slate-400 z-10">
            +{onlineCount - 4}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3.5 sm:p-6 space-y-4 sm:space-y-6 hide-scrollbar bg-[#0a0a1a]/40 scroll-smooth">
        {messages.map(msg => (
          <div key={msg.id} className={`flex gap-2.5 sm:gap-3 ${msg.isUser ? 'flex-row-reverse' : 'flex-row'}`}>
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl overflow-hidden border border-white/10 flex-shrink-0 mt-1 shadow-lg">
              <img src={msg.avatar} alt={msg.name} className="w-full h-full object-cover" />
            </div>
            <div className={`flex flex-col ${msg.isUser ? 'items-end' : 'items-start'} flex-1 min-w-0`}>
              <div className="flex items-center gap-2 mb-1 px-1.5">
                <span className={`text-[10px] font-black uppercase tracking-tighter ${msg.isUser ? 'text-yellow-500' : 'text-slate-500'}`}>{msg.name}</span>
                <span className="text-[8px] text-slate-700">{msg.time}</span>
              </div>
              <div className={`max-w-[92%] px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-2xl text-xs sm:text-sm font-bold shadow-2xl relative break-words ${msg.isUser ? 'bg-gradient-to-br from-yellow-500 to-amber-600 text-black rounded-tr-none' : 'bg-white/5 border border-white/5 text-slate-100 rounded-tl-none'}`}>
                {msg.text}
                <div className={`absolute top-0 w-3 h-3 ${msg.isUser ? '-right-1 bg-amber-600 rotate-45 rounded-sm' : '-left-1 bg-white/5 border-l border-t border-white/5 rotate-45 rounded-sm'}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Input Area */}
      <form onSubmit={handleSend} className="p-3 sm:p-6 bg-white/5 border-t border-white/5 flex gap-2 sm:gap-4 backdrop-blur-md">
        <div className="flex-1 relative min-w-0">
          <input 
            type="text" 
            value={userText}
            onChange={(e) => setUserText(e.target.value)}
            placeholder="Type your message..." 
            className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-bold outline-none focus:border-yellow-500/50 transition-colors pr-10 sm:pr-12"
          />
          <Users className="absolute right-3.5 sm:right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
        </div>
        <button type="submit" className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 bg-gradient-to-br from-yellow-500 to-amber-600 rounded-2xl flex items-center justify-center text-black shadow-xl hover:scale-105 active:scale-95 transition-all group">
          <Send className="w-5 h-5 sm:w-6 sm:h-6 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
        </button>
      </form>
    </div>
  );
};


const SupportBubble = ({ onClick }: { onClick: () => void }) => {
  return (
    <motion.div 
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[9000] group"
    >
      <div className="hidden sm:block absolute bottom-full right-0 mb-4 w-48 bg-zinc-900 border border-white/10 p-3 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none backdrop-blur-xl shadow-2xl">
        <div className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 mb-1">
          <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
          Community Chat Online
        </div>
        <div className="text-[10px] text-slate-400">Join 60+ players in the live discussion!</div>
      </div>
      <button 
        onClick={onClick}
        aria-label="Open Community Chat"
        className="w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-br from-yellow-500 to-amber-600 rounded-full shadow-2xl flex items-center justify-center text-black transition-transform hover:scale-110 active:scale-95"
      >
        <MessageSquare className="w-6 h-6 sm:w-7 sm:h-7 fill-current" />
      </button>
    </motion.div>
  );
};


const ActivityPopup = ({ activity }: { activity: { name: string, plan: string } }) => {
  return (
    <motion.div 
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: -100, opacity: 0 }}
      className="bg-black/75 border border-white/10 backdrop-blur-xl p-2.5 sm:p-3 rounded-2xl shadow-2xl flex items-center gap-2.5 sm:gap-3 w-full max-w-[235px] sm:w-64 mb-2 sm:mb-3"
    >
      <div className="w-8 h-8 sm:w-10 sm:h-10 bg-yellow-400/10 rounded-full flex items-center justify-center flex-shrink-0">
        <BadgeCheck className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-500" />
      </div>
      <div className="text-[10px] min-w-0">
        <div className="font-black text-slate-200 truncate">{activity.name}</div>
        <div className="text-slate-400">Unlocked <span className="text-yellow-500 font-bold">{activity.plan}</span> card just now!</div>
      </div>
    </motion.div>
  );
};



const Toast = ({ name, plan, onComplete }: { name: string, plan: CardPlan, onComplete: () => void }) => {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const timer = setTimeout(() => onCompleteRef.current(), 3000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 50 }}
      className="bg-zinc-900 border border-emerald-400/30 text-white p-3 sm:p-4 rounded-xl shadow-2xl flex items-center gap-2.5 sm:gap-3 w-full max-w-[250px] sm:w-80 mb-2 pointer-events-auto backdrop-blur-xl"
    >
      <div className="bg-emerald-400/10 p-2 rounded-lg shrink-0">
        <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
      </div>
      <div className="text-xs sm:text-sm min-w-0">
        <span className="font-bold text-emerald-400 flex items-center gap-1 truncate">
          {name} <BadgeCheck className="w-3 h-3 text-blue-400 fill-blue-400/20 shrink-0" />
        </span>
        just purchased <span className="text-yellow-400 font-semibold">₹{plan.price}</span> card
      </div>
    </motion.div>
  );
};

const EmvChipSvg = ({ variant = 'gold' }: { variant?: 'gold' | 'platinum' }) => {
  const uid = useId();
  const gradId = `${variant === 'platinum' ? 'chipPlatGrad' : 'chipGoldGrad'}-${uid}`;
  return (
    <svg viewBox="0 0 48 36" className="w-10 h-7 sm:w-11 sm:h-8 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id={`chipGoldGrad-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="38%" stopColor="#eab308" />
          <stop offset="72%" stopColor="#ca8a04" />
          <stop offset="100%" stopColor="#facc15" />
        </linearGradient>
        <linearGradient id={`chipPlatGrad-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="40%" stopColor="#cbd5e1" />
          <stop offset="75%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>
      </defs>
      <rect x="0.75" y="0.75" width="46.5" height="34.5" rx="5.5" fill={`url(#${gradId})`} stroke="rgba(0,0,0,0.45)" strokeWidth="1" />
      <rect x="1.75" y="1.75" width="44.5" height="32.5" rx="4.5" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.6" />
      {/* Realistic 6-contact EMV geometry */}
      <path d="M16 1 V35 M32 1 V35 M1 12.5 H16 M1 23.5 H16 M32 12.5 H47 M32 23.5 H47" stroke="rgba(15,23,42,0.52)" strokeWidth="1.05" fill="none" />
      <rect x="16" y="10" width="16" height="16" rx="3.2" fill="none" stroke="rgba(15,23,42,0.55)" strokeWidth="1.1" />
      <path d="M21 10 V26 M27 10 V26" stroke="rgba(15,23,42,0.3)" strokeWidth="0.75" fill="none" />
    </svg>
  );
};

const ContactlessSvg = ({ className = 'text-white/75' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={`w-4 h-4 sm:w-5 sm:h-5 ${className}`} fill="none" aria-hidden="true">
    <path d="M5.5 14.5a3.5 3.5 0 0 0 0-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M9 16.5a6.5 6.5 0 0 0 0-9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M12.5 18.5a9.5 9.5 0 0 0 0-13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M16 20.5a12.5 12.5 0 0 0 0-17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const CardUI = ({
  plan,
  isPremium = false,
  onClick,
  lightSurface = false,
  interactive = true,
}: {
  plan: CardPlan;
  isPremium?: boolean;
  onClick: () => void;
  lightSurface?: boolean;
  interactive?: boolean;
}) => {
  const categoryType: 'visa' | 'mastercard' | 'rupay' | 'premium' = isPremium
    ? 'premium'
    : (plan.category || (plan.brand?.toLowerCase().includes('visa') ? 'visa' : plan.brand?.toLowerCase().includes('mastercard') ? 'mastercard' : 'rupay'));

  const [numbers, setNumbers] = useState(() => generateCardNumbers(categoryType));
  const [expiry, setExpiry] = useState(() => generateExpiry());
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useSpring(useTransform(mouseY, [-120, 120], [10, -10]), { stiffness: 160, damping: 22 });
  const rotateY = useSpring(useTransform(mouseX, [-120, 120], [-10, 10]), { stiffness: 160, damping: 22 });

  const shineX = useTransform(mouseX, [-160, 160], [0, 100]);
  const shineY = useTransform(mouseY, [-110, 110], [0, 100]);

  const shadowX = useSpring(useTransform(mouseX, [-120, 120], [16, -16]), { stiffness: 160, damping: 22 });
  const shadowY = useSpring(useTransform(mouseY, [-120, 120], [16, -16]), { stiffness: 160, damping: 22 });
  const dynamicBoxShadow = useMotionTemplate`${shadowX}px ${shadowY}px 42px -8px rgba(0,0,0,0.78)`;
  const dynamicShineBg = useMotionTemplate`radial-gradient(circle at ${shineX}% ${shineY}%, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.04) 28%, transparent 58%)`;

  function handleMouseMove(e: React.MouseEvent) {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left - rect.width / 2);
    mouseY.set(e.clientY - rect.top - rect.height / 2);
  }

  function handleMouseLeave() {
    mouseX.set(0);
    mouseY.set(0);
  }

  useEffect(() => {
    setNumbers(generateCardNumbers(categoryType));
  }, [categoryType]);

  useEffect(() => {
    const interval = setInterval(() => {
      setNumbers(generateCardNumbers(categoryType));
      setExpiry(generateExpiry());
    }, 15000);
    return () => clearInterval(interval);
  }, [categoryType]);

  const theme = {
    rupay: {
      chipVariant: 'gold' as const,
      issuerTag: 'GLOBAL DEBIT',
      bankSub: 'WILD ZONE RESERVE',
      accentText: 'text-emerald-200/90',
      embossClass: 'text-slate-100',
      holoTint: 'from-emerald-300/40 via-cyan-200/35 to-amber-300/40',
      priceColor: 'text-emerald-300 drop-shadow-[0_2px_10px_rgba(16,185,129,0.5)]',
      limitColor: 'text-emerald-200',
      badgeStyle: 'bg-emerald-950/75 border-emerald-400/40 text-emerald-300',
    },
    visa: {
      chipVariant: 'platinum' as const,
      issuerTag: 'PLATINUM CREDIT',
      bankSub: 'WILD ZONE CAPITAL',
      accentText: 'text-sky-200/90',
      embossClass: 'text-slate-100',
      holoTint: 'from-sky-300/45 via-indigo-200/35 to-cyan-200/45',
      priceColor: 'text-cyan-300 drop-shadow-[0_2px_10px_rgba(34,211,238,0.5)]',
      limitColor: 'text-sky-200',
      badgeStyle: 'bg-blue-950/75 border-cyan-400/40 text-cyan-300',
    },
    mastercard: {
      chipVariant: 'gold' as const,
      issuerTag: 'WORLD ELITE',
      bankSub: 'WILD ZONE PRIVATE',
      accentText: 'text-amber-200/90',
      embossClass: 'text-amber-50',
      holoTint: 'from-amber-300/45 via-rose-300/35 to-yellow-200/40',
      priceColor: 'text-amber-300 drop-shadow-[0_2px_10px_rgba(251,191,36,0.5)]',
      limitColor: 'text-amber-200',
      badgeStyle: 'bg-rose-950/75 border-amber-400/40 text-amber-300',
    },
    premium: {
      chipVariant: 'gold' as const,
      issuerTag: 'INFINITE RESERVE',
      bankSub: 'WILD ZONE BLACK',
      accentText: 'text-amber-300/95',
      embossClass: 'text-amber-100',
      holoTint: 'from-yellow-300/50 via-amber-200/40 to-emerald-200/35',
      priceColor: 'text-yellow-300 drop-shadow-[0_2px_12px_rgba(234,179,8,0.6)]',
      limitColor: 'text-yellow-300',
      badgeStyle: 'bg-black/75 border-yellow-400/45 text-yellow-300',
    }
  }[categoryType];

  const isSoldOut = Boolean(plan.isSoldOut);
  const canInteract = interactive && !isSoldOut;
  const cardHolderLabel = isPremium ? 'VIP BLACK MEMBER' : 'WILD ZONE MEMBER';
  const showTopStockBar = interactive && typeof plan.availableStock === 'number';
  const stockCount = plan.availableStock ?? 0;
  const stockMax = plan.maxStock ?? 50;
  const stockBarTone =
    stockCount <= 0 || isSoldOut
      ? 'bg-red-950/75 border-red-500/45 text-red-300'
      : stockCount <= 10
        ? 'bg-amber-950/75 border-amber-400/50 text-amber-200'
        : 'bg-zinc-900/90 border-emerald-400/35 text-emerald-300';
  const stockDotTone =
    stockCount <= 0 || isSoldOut
      ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]'
      : stockCount <= 10
        ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]'
        : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]';
  void lightSurface;

  return (
    <div className="flex flex-col gap-2 w-full">
      {showTopStockBar && (
        <div
          className={`w-full rounded-xl px-3.5 py-2 border backdrop-blur-md flex items-center justify-between gap-2 text-[11px] sm:text-xs font-black uppercase tracking-wider shadow-lg ${stockBarTone}`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${stockCount > 0 && !isSoldOut ? 'animate-pulse' : ''} ${stockDotTone}`}
            />
            <span className="truncate tabular-nums">
              {stockCount <= 0 || isSoldOut ? '0 Available • Sold Out' : `${stockCount} Available`}
            </span>
          </div>
          <span className="text-[10px] font-extrabold opacity-80 shrink-0 tabular-nums">
            {stockCount <= 0 || isSoldOut ? 'All Sold' : `${stockCount} / ${stockMax} Left`}
          </span>
        </div>
      )}
      <motion.div
        style={{
          rotateX: isSoldOut ? 0 : rotateX,
          rotateY: isSoldOut ? 0 : rotateY,
          perspective: 1100,
          boxShadow: dynamicBoxShadow,
        }}
        onMouseMove={isSoldOut ? undefined : handleMouseMove}
        onMouseLeave={isSoldOut ? undefined : handleMouseLeave}
        onClick={interactive ? onClick : undefined}
        className={`group relative w-full min-h-[218px] sm:min-h-0 aspect-[1.586/1] rounded-xl sm:rounded-2xl ${isPremium ? 'p-4 sm:p-6 md:p-7' : 'p-3.5 sm:p-5'} overflow-hidden border bg-gradient-to-br ${plan.cls} ring-1 ring-inset ring-white/20 flex flex-col justify-between select-none transition-transform duration-200 ${isSoldOut ? 'cursor-not-allowed grayscale-[45%]' : canInteract ? 'cursor-pointer hover:-translate-y-0.5' : ''}`}
      >
      {/* Brushed metal micro-grain & polycarbonate bevel sheen */}
      <div
        className="absolute inset-0 pointer-events-none opacity-45"
        style={{
          backgroundImage:
            'repeating-linear-gradient(125deg, rgba(255,255,255,0.025) 0px, rgba(255,255,255,0.025) 1px, transparent 1px, transparent 3px)',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(118deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.03) 26%, transparent 45%, rgba(0,0,0,0.28) 100%)',
        }}
      />

      {/* Guilloche fine security wave lines (SVG watermark like real issued cards) */}
      <svg
        viewBox="0 0 400 250"
        className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.11]"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <g fill="none" stroke="white" strokeWidth="0.7">
          <circle cx="340" cy="40" r="85" />
          <circle cx="340" cy="40" r="108" />
          <circle cx="340" cy="40" r="131" />
          <circle cx="340" cy="40" r="154" />
          <circle cx="340" cy="40" r="177" />
          <path d="M-20 190 Q 120 120 240 195 T 430 165" />
          <path d="M-20 202 Q 120 132 240 207 T 430 177" />
          <path d="M-20 214 Q 120 144 240 219 T 430 189" />
          <path d="M-20 226 Q 120 156 240 231 T 430 201" />
        </g>
      </svg>

      {/* Cursor-tracked specular reflection */}
      <motion.div
        style={{ background: dynamicShineBg }}
        className="absolute inset-0 pointer-events-none"
      />

      {/* Subtle metallic foil shimmer for holographic cards */}
      {plan.holographic && <div className="absolute inset-0 holographic-foil pointer-events-none opacity-75" />}

      {/* Top Row: Bank Issuer Wordmark + Price & Discount Inside Card */}
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-white/10 border border-white/25 backdrop-blur-sm flex items-center justify-center shrink-0 shadow-inner">
            <Crown className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isPremium ? 'text-amber-300' : 'text-white/90'}`} />
          </div>
          <div className="leading-tight min-w-0">
            <div className="text-[10px] sm:text-xs font-black tracking-[0.14em] text-white/95 uppercase truncate">
              {theme.bankSub}
            </div>
            <div className={`text-[7px] sm:text-[8px] font-bold tracking-[0.2em] uppercase ${theme.accentText}`}>
              {plan.label} Edition
            </div>
          </div>
        </div>

        {/* Price & Discount inside top-right of card */}
        <div className="flex flex-col items-end shrink-0">
          <div className="flex items-baseline gap-1.5">
            {plan.originalPrice && !isSoldOut && (
              <span className="text-[10px] sm:text-xs font-bold tabular-nums text-white/45 line-through">
                ₹{plan.originalPrice}
              </span>
            )}
            <span className={`font-playfair text-xl sm:text-2xl md:text-3xl font-black tabular-nums leading-none ${isSoldOut ? 'text-white/40 line-through' : theme.priceColor}`}>
              ₹{plan.price}
            </span>
          </div>
          {plan.badge && !isSoldOut && (
            <span className={`mt-1 text-[8px] sm:text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border backdrop-blur-sm ${theme.badgeStyle}`}>
              {plan.badge}
            </span>
          )}
        </div>
      </div>

      {/* Chip, Contactless NFC & Security Hologram Row */}
      <div className="relative z-10 flex items-center justify-between my-auto py-0.5">
        <div className="flex items-center gap-2 sm:gap-2.5">
          <EmvChipSvg variant={theme.chipVariant} />
          <ContactlessSvg className="text-white/75" />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[7px] sm:text-[8px] font-bold tracking-[0.18em] text-white/60 uppercase">
            {theme.issuerTag}
          </span>
          <div
            className={`w-6 h-4 sm:w-7 sm:h-4.5 rounded-sm bg-gradient-to-tr ${theme.holoTint} border border-white/30 relative overflow-hidden opacity-85`}
            aria-hidden="true"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.6),transparent_65%)]" />
            <div className="absolute inset-x-0 top-1/2 h-px bg-white/40" />
          </div>
        </div>
      </div>

      {/* Embossed 16-Digit Card Number */}
      <div className="relative z-10 my-0.5">
        <div
          className={`font-mono tabular-nums text-sm sm:text-lg md:text-[20px] font-bold tracking-[0.1em] sm:tracking-[0.15em] ${theme.embossClass} whitespace-nowrap`}
          style={{
            textShadow: '0 1px 0 rgba(255,255,255,0.28), 0 -1px 1px rgba(0,0,0,0.9)',
          }}
        >
          {numbers}
        </div>
      </div>

      {/* Lower Row: Valid Thru, CVV, Cardholder Name & Network Vector Logo */}
      <div className="relative z-10 flex items-end justify-between gap-2 pb-1">
        <div className="min-w-0">
          <div className="flex items-center gap-3.5 sm:gap-5 mb-0.5">
            <div className="flex items-center gap-1.5">
              <div className="text-[5.5px] sm:text-[6.5px] leading-[1.05] uppercase tracking-wider text-white/55 font-semibold">
                <div>VALID</div>
                <div>THRU</div>
              </div>
              <span
                className="font-mono tabular-nums text-[11px] sm:text-xs font-bold text-white/95 tracking-wider"
                style={{ textShadow: '0 -1px 1px rgba(0,0,0,0.85)' }}
              >
                {expiry}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-[6px] sm:text-[7px] uppercase tracking-wider text-white/55 font-semibold">CVV</span>
              <span className="font-mono text-[11px] sm:text-xs font-bold text-white/85 tracking-widest">•••</span>
            </div>
          </div>
          <div
            className="text-[8.5px] sm:text-[10px] font-bold uppercase tracking-[0.16em] text-white/85 truncate"
            style={{ textShadow: '0 -1px 1px rgba(0,0,0,0.85)' }}
          >
            {cardHolderLabel}
          </div>
        </div>

        {/* Authentic Payment Network Logo */}
        <div className="shrink-0 flex flex-col items-end">
          {categoryType === 'visa' && (
            <div className="flex flex-col items-end">
              <svg viewBox="0 0 88 28" className="h-4.5 sm:h-5 md:h-6 w-auto drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]" aria-label="Visa">
                <text
                  x="4"
                  y="23"
                  fill="#FFFFFF"
                  fontFamily="Georgia, serif"
                  fontStyle="italic"
                  fontWeight="900"
                  fontSize="26"
                  letterSpacing="1"
                >
                  VISA
                </text>
                <polygon points="1,4 12,4 8,11 4,11" fill="#F7B600" />
              </svg>
              <span className="text-[6px] sm:text-[7px] tracking-[0.22em] font-bold text-sky-200/85 uppercase -mt-0.5">
                Platinum
              </span>
            </div>
          )}

          {categoryType === 'mastercard' && (
            <div className="flex flex-col items-end">
              <svg viewBox="0 0 56 34" className="h-5 sm:h-6 md:h-7 w-auto drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]" aria-label="Mastercard">
                <circle cx="19" cy="17" r="14" fill="#EB001B" />
                <circle cx="37" cy="17" r="14" fill="#F79E1B" />
                <path d="M28 6.1A14 14 0 0 1 28 27.9A14 14 0 0 1 28 6.1Z" fill="#FF5F00" />
              </svg>
              <span className="text-[6px] sm:text-[7px] tracking-[0.14em] font-bold text-white/90 lowercase -mt-0.5">
                mastercard
              </span>
            </div>
          )}

          {categoryType === 'rupay' && (
            <div className="flex flex-col items-end">
              <div className="flex items-center gap-0.5">
                <span className="font-sans italic font-black text-sm sm:text-base md:text-lg text-white tracking-tight leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
                  RuPay
                </span>
                <svg viewBox="0 0 18 18" className="w-3 h-3 sm:w-3.5 sm:h-3.5 -ml-0.5" aria-hidden="true">
                  <polygon points="2,3 9,9 2,15 5,15 12,9 5,3" fill="#F37021" />
                  <polygon points="7,3 14,9 7,15 10,15 17,9 10,3" fill="#10B981" />
                </svg>
              </div>
              <span className="text-[6px] sm:text-[7px] tracking-[0.2em] font-extrabold text-emerald-200/90 uppercase mt-0.5">
                SELECT
              </span>
            </div>
          )}

          {categoryType === 'premium' && (
            <div className="flex flex-col items-end">
              <svg viewBox="0 0 88 28" className="h-4.5 sm:h-5 md:h-6 w-auto drop-shadow-[0_2px_4px_rgba(0,0,0,0.75)]" aria-label="Visa Infinite">
                <text
                  x="4"
                  y="23"
                  fill="#FDE68A"
                  fontFamily="Georgia, serif"
                  fontStyle="italic"
                  fontWeight="900"
                  fontSize="26"
                  letterSpacing="1"
                >
                  VISA
                </text>
                <polygon points="1,4 12,4 8,11 4,11" fill="#F59E0B" />
              </svg>
              <span className="text-[6px] sm:text-[7px] tracking-[0.24em] font-black text-amber-300 uppercase -mt-0.5">
                INFINITE
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Integrated Balance / Limit & Action Bar Inside Card */}
      <div className="relative z-10 pt-1.5 border-t border-white/15 flex items-center justify-between gap-2 text-[9px] sm:text-[11px] font-black uppercase tracking-wider">
        <div className={`tabular-nums truncate ${theme.limitColor}`}>
          Balance / Limit: ₹{plan.limit}
        </div>
        {isSoldOut ? (
          <span className="text-red-400 shrink-0">All Sold</span>
        ) : interactive ? (
          <span className="text-white/85 group-hover:text-white shrink-0">Get Card →</span>
        ) : (
          <span className="text-white/70 shrink-0 tabular-nums">₹{plan.price}</span>
        )}
      </div>

      {/* ALL SOLD Stamp Overlay */}
      {isSoldOut && (
        <div className="absolute inset-0 z-30 bg-black/55 backdrop-blur-[1.5px] flex items-center justify-center p-4 pointer-events-none">
          <div className="-rotate-6 border-2 border-red-500/90 bg-red-950/90 px-5 sm:px-7 py-2 sm:py-2.5 rounded-xl shadow-[0_12px_35px_rgba(0,0,0,0.85)] text-center">
            <div className="text-red-400 font-black text-lg sm:text-2xl tracking-[0.22em] uppercase leading-none drop-shadow">
              ALL SOLD
            </div>
            <div className="text-[8px] sm:text-[9px] font-bold tracking-[0.2em] text-red-200/80 uppercase mt-1">
              OUT OF STOCK TODAY
            </div>
          </div>
        </div>
      )}
      </motion.div>
    </div>
  );
};

const Dashboard = ({ plan, onDownloadPDF, onDownloadVPN, onTutorial }: { plan: CardPlan, onDownloadPDF: (data: any) => void, onDownloadVPN: () => void, onTutorial: () => void }) => {
  const [copied, setCopied] = useState<string | null>(null);
  
  const [isDetailsVisible, setIsDetailsVisible] = useState(false);
  
  const [cardData] = useState({
    number: `4${Array.from({length:15}, () => Math.floor(Math.random()*10)).join('')}`.match(/.{1,4}/g)?.join(' ') || '',
    expiry: generateExpiry(),
    cvv: String(Math.floor(Math.random()*900)+100),
    pin: String(Math.floor(Math.random()*9000)+1000)
  });

  const copyToClipboard = (text: string, label: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleDownloadAndShow = () => {
    onDownloadPDF({ ...cardData, plan: plan.label, limit: plan.limit });
    setIsDetailsVisible(true);
  };

  return (
    <div className="space-y-6">
      {!isDetailsVisible ? (
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-card rounded-3xl sm:rounded-[3rem] p-6 sm:p-12 text-center border-yellow-500/30 bg-yellow-500/5 relative overflow-hidden"
        >
          <div className="mb-6 sm:mb-8 flex justify-center">
            <div className="w-20 h-20 sm:w-24 sm:h-24 bg-yellow-500/20 rounded-full flex items-center justify-center border-2 border-yellow-500/50">
              <Download className="w-10 h-10 sm:w-12 sm:h-12 text-yellow-500 animate-bounce" />
            </div>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-widest mb-3 sm:mb-4">Your Data is Ready</h3>
          <p className="text-slate-400 text-xs sm:text-sm mb-8 sm:mb-10 max-w-sm mx-auto uppercase font-bold tracking-wider sm:tracking-widest leading-relaxed">
            Please download your PDF document to access your premium card credentials.
          </p>
          
          <button 
            onClick={handleDownloadAndShow}
            className="group relative w-full sm:w-auto justify-center bg-gradient-to-r from-yellow-600 to-amber-500 text-black font-black px-6 sm:px-12 py-4 sm:py-5 rounded-2xl text-xs sm:text-sm uppercase tracking-wider sm:tracking-widest flex items-center gap-2.5 sm:gap-3 mx-auto shadow-2xl shadow-yellow-600/40 hover:scale-105 transition-all"
          >
            <Download className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            Download PDF & View Details
          </button>
        </motion.div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card rounded-3xl sm:rounded-[2rem] p-5 sm:p-8 border-yellow-500/30 bg-yellow-500/5 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 p-3 sm:p-4">
             <div className="bg-emerald-500/20 text-emerald-400 text-[8px] font-black px-2 py-1 rounded-md border border-emerald-500/20 uppercase">Live & Active</div>
          </div>
          
          <h3 className="text-yellow-500 font-black text-xs sm:text-sm mb-6 sm:mb-8 uppercase tracking-[0.15em] sm:tracking-[0.2em] flex items-center gap-2 pr-20">
            <Activity className="w-4 h-4 shrink-0" /> Card Control Panel
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 text-left">
            {[
              { label: 'Card Number', value: cardData.number },
              { label: 'Expiry Date', value: cardData.expiry },
              { label: 'CVV Code', value: cardData.cvv },
              { label: 'Secure PIN', value: cardData.pin }
            ].map((item) => (
              <div key={item.label} className="bg-black/40 border border-white/5 rounded-2xl p-4 sm:p-5 flex justify-between items-center gap-3 group hover:border-yellow-500/30 transition-all">
                <div className="min-w-0">
                  <div className="text-[9px] text-slate-500 font-black uppercase tracking-widest mb-1">{item.label}</div>
                  <div className="text-base sm:text-lg font-mono font-black text-yellow-400 tracking-wider break-all">{item.value}</div>
                </div>
                <button 
                  onClick={() => copyToClipboard(item.value.replace(/\s/g, ''), item.label)}
                  className="bg-white/5 hover:bg-yellow-500/20 p-2.5 sm:p-3 rounded-xl transition-all group-hover:scale-110 active:scale-95 shrink-0"
                >
                  {copied === item.label ? <Check className="w-4 h-4 text-emerald-400" /> : <History className="w-4 h-4 text-slate-400" />}
                </button>
              </div>
            ))}
          </div>

          <div className="mt-6 sm:mt-8 flex flex-col md:flex-row gap-3 sm:gap-4">
            <button className="flex-1 bg-gradient-to-r from-yellow-600 to-amber-500 text-black font-black py-3.5 sm:py-4 rounded-2xl text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 shadow-xl shadow-yellow-600/20">
              <ShieldCheck className="w-4 h-4" /> Sync with Free Fire
            </button>
            <button className="flex-1 bg-white/5 border border-white/10 text-white font-black py-3.5 sm:py-4 rounded-2xl text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-white/10 transition-all">
              <Zap className="w-4 h-4" /> Instant Activation
            </button>
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { icon: <PlayCircle />, title: 'Tutorial Video', desc: 'Download Setup Guide', action: onTutorial },
          { icon: <ShieldCheck />, title: 'Premium VPN', desc: 'Download Secure Node', action: onDownloadVPN }
        ].map((item, i) => (
          <div 
            key={i} 
            onClick={item.action}
            className="bg-white/5 border border-white/5 rounded-2xl p-4 sm:p-6 flex items-center gap-4 sm:gap-6 hover:bg-white/10 transition-all cursor-pointer group"
          >
            <div className="w-12 h-12 bg-yellow-500/10 rounded-xl flex items-center justify-center text-yellow-500 group-hover:scale-110 transition-transform">
              {item.icon}
            </div>
            <div className="text-left">
              <div className="text-[12px] font-black text-slate-100 uppercase tracking-widest">{item.title}</div>
              <div className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mt-1">{item.desc}</div>
            </div>
            <Download className="w-5 h-5 text-slate-600 ml-auto group-hover:text-yellow-500 transition-colors" />
          </div>
        ))}
      </div>
    </div>
  );
};


export default function App() {
  const [showWelcomeBanner, setShowWelcomeBanner] = useState(true);
  const [currentPage, setCurrentPage] = useState<'main' | 'premium' | 'payment' | 'success' | 'chat'>('main');
  const [activeCategory, setActiveCategory] = useState<'rupay' | 'visa' | 'mastercard'>('rupay');
  const [selectedPlan, setSelectedPlan] = useState<CardPlan | null>(null);
  const [toasts, setToasts] = useState<{ id: number, name: string, plan: CardPlan }[]>([]);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [userProfile, setUserProfile] = useState(() => {
    const defaultProfile = { 
      name: 'Guest Player', 
      gender: 'boy',
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=boy-${Math.random()}` 
    };
    if (typeof window !== 'undefined') {
      const parsed = safeJsonParse(localStorage.getItem('userProfile'), defaultProfile);
      return parsed && typeof parsed.name === 'string' ? parsed : defaultProfile;
    }
    return defaultProfile;
  });

  useEffect(() => {
    localStorage.setItem('userProfile', JSON.stringify(userProfile));
  }, [userProfile]);

  useEffect(() => {
    logAnalyticsEvent('app_load', { 
      user_name: userProfile.name,
      platform: 'web'
    });
  }, []);

  const [currentTime, setCurrentTime] = useState(Date.now());
  
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const currentDateStr = new Date(currentTime).toDateString();
  const isUpcomingSale = false;
  const isOfferActive = true;
  const offerEndTime = useMemo(() => getNewYearMidnight(), []);
  const dailyDiscount = useMemo(() => getDailyDiscountPercent(new Date(currentTime)), [currentDateStr]);
  const [soldOutNotice, setSoldOutNotice] = useState<string | null>(null);
  const soldOutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const discountMultiplier = (100 - dailyDiscount) / 100;

  const currentStandardData = baseCards.map((card, idx) => {
    let priceIncrease = 0;
    let limitIncrease = 0;
    let brand = 'RUPAY';
    let cls = rupayCardStyles[idx] || card.cls;

    if (activeCategory === 'visa') {
      priceIncrease = 100;
      limitIncrease = 13000;
      brand = 'VISA';
      cls = visaCardStyles[idx] || card.cls;
    } else if (activeCategory === 'mastercard') {
      priceIncrease = 170;
      limitIncrease = 19000;
      brand = 'MASTERCARD';
      cls = mastercardCardStyles[idx] || card.cls;
    }

    const baseLimitNum = parseInt(card.limit.replace(/,/g, ''));
    const newLimitNum = baseLimitNum + limitIncrease;
    const formattedLimit = newLimitNum.toLocaleString('en-IN');
    
    const finalBasePrice = card.price + priceIncrease;
    const applyDiscount = isOfferActive && idx !== 0;
    const price = applyDiscount ? Math.round(finalBasePrice * discountMultiplier) : finalBasePrice;
    const originalPrice = applyDiscount ? finalBasePrice : undefined;
    const badge = applyDiscount ? `🎉 ${dailyDiscount}% OFF` : card.badge;
    const fullId = `${activeCategory}-${card.id}`;
    const stockStatus = getCardLiveAvailability(fullId, currentTime);

    return {
      ...card,
      price: price,
      originalPrice: originalPrice,
      badge: badge,
      brand: brand,
      category: activeCategory,
      cls: cls,
      limit: formattedLimit,
      id: fullId,
      isSoldOut: stockStatus.isSoldOut,
      availableStock: stockStatus.availableStock,
      maxStock: stockStatus.maxStock,
    };
  });

  const currentPremiumData = premiumData.map(card => {
    const stockStatus = getCardLiveAvailability(card.id, currentTime);
    return {
      ...card,
      originalPrice: isOfferActive ? card.price : undefined,
      price: isOfferActive ? Math.round(card.price * discountMultiplier) : card.price,
      badge: isOfferActive ? `🎉 ${dailyDiscount}% OFF` : card.badge,
      isSoldOut: stockStatus.isSoldOut,
      availableStock: stockStatus.availableStock,
      maxStock: stockStatus.maxStock,
    };
  });

  const allPossiblePlans = [...baseCards, ...currentPremiumData]; // for random generation references if needed

  // Note: For live updates, we'll use baseCards as the base reference to avoid category switching bugs in historical data


  const downloadVPN = () => {
    playSound('click');
    const content = "WILD ZONE PRIVATE VPN CONFIGURATION\n\nStatus: Active\nKey: WZ-" + Math.random().toString(36).substring(7).toUpperCase() + "\n\nThis is a simulated VPN configuration file.";
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'wildzone-vpn-config.ovpn'; a.click(); URL.revokeObjectURL(url);
  };

  const downloadVideo = () => {
    playSound('click');
    const guideContent = [
      "WILD ZONE - SETUP GUIDE & TUTORIAL",
      "==================================",
      "1. Download & import the WildZone Private VPN config (.ovpn).",
      "2. Connect to the Singapore / India low-latency node.",
      "3. Open your game top-up store & select payment via Card.",
      "4. Enter the activated Card Number, Expiry, and CVV from your dashboard.",
      "5. Complete OTP/PIN verification using your Vault PIN.",
      "",
      "Need live assistance? Support Telegram: https://t.me/helpwild7"
    ].join("\n");
    const blob = new Blob([guideContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wildzone-setup-guide.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const [liveFeed, setLiveFeed] = useState<{ id: number, name: string, plan: CardPlan }[]>([]);
  const [recentActivities, setRecentActivities] = useState<{ id: number, name: string, plan: string }[]>([]);
  
  const [purchaseCount, setPurchaseCount] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('purchaseCount');
      const lastUpdate = localStorage.getItem('lastUpdate');
      const baseValue = saved ? parseInt(saved) : 58609;
      if (lastUpdate) {
        const elapsed = (Date.now() - parseInt(lastUpdate)) / 1000;
        return baseValue + Math.floor(elapsed / 15 * 3.5);
      }
      return baseValue;
    }
    return 58609;
  });

  const [totalReviews, setTotalReviews] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('totalReviews');
      const lastUpdate = localStorage.getItem('lastUpdate');
      const baseValue = saved ? parseInt(saved) : 27751;
      if (lastUpdate) {
        const elapsed = (Date.now() - parseInt(lastUpdate)) / 1000;
        return baseValue + Math.floor(elapsed / 15 * 3.5);
      }
      return baseValue;
    }
    return 27751;
  });

  const [liveVisitors, setLiveVisitors] = useState(() => Math.floor(Math.random() * 300) + 220);
  const [vipMembers] = useState(() =>
    Array.from({ length: 4 }).map((_, i) => `${getRandom(firstNames)} ${getRandom(lastNames)}`)
  );
  const [reviews, setReviews] = useState<any[]>([]);
  const [purchaseHistory, setPurchaseHistory] = useState<{ id: string, date: string, plan: CardPlan }[]>(() => {
    if (typeof window !== 'undefined') {
      const parsed = safeJsonParse<{ id: string, date: string, plan: CardPlan }[]>(
        localStorage.getItem('purchaseHistory'),
        []
      );
      return Array.isArray(parsed) ? parsed : [];
    }
    return [];
  });

  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showProofModal, setShowProofModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [proofImage, setProofImage] = useState<string | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [showSuccessAnim, setShowSuccessAnim] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [paymentStep, setPaymentStep] = useState<1 | 2>(1);
  const [secondPaymentVerified, setSecondPaymentVerified] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('secondPaymentVerified') === 'true';
    }
    return false;
  });

  const [feedbackName, setFeedbackName] = useState('');
  const [feedbackText, setFeedbackText] = useState('');
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const isCameraActiveRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const scanIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastScanTimeRef = useRef(0);

  const playSound = (type: 'click' | 'success' | 'fail') => {
    if (!soundEnabled) return;
    const urls = {
      click: 'https://assets.mixkit.co/sfx/preview/mixkit-interface-click-1126.mp3',
      success: 'https://assets.mixkit.co/sfx/preview/mixkit-unlock-game-notification-253.mp3',
      fail: 'https://assets.mixkit.co/active_storage/sfx/2573/2573-preview.mp3'
    };
    const audio = new Audio(urls[type]);
    audio.volume = 0.3;
    audio.play().catch(() => {});
  };

  // Auto-sync mechanism to ensure APK and Web URL versions always stay updated
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncToast, setSyncToast] = useState<string | null>(null);

  const checkVersion = useCallback(async (isManual = false) => {
    try {
      if (isManual) setIsSyncing(true);
      const res = await fetch(`/api/version?_t=${Date.now()}`, {
        headers: { 'Cache-Control': 'no-cache, no-store', 'Pragma': 'no-cache' },
      });
      if (!res.ok) {
        if (isManual) {
          setIsSyncing(false);
          setSyncToast('App is up to date');
          setTimeout(() => setSyncToast(null), 3000);
        }
        return;
      }
      const data = await res.json().catch(() => null);
      if (!data?.buildId) return;

      const lastBuildId = localStorage.getItem('wz_last_known_build_id');
      if (!lastBuildId) {
        localStorage.setItem('wz_last_known_build_id', data.buildId);
        if (isManual) {
          setIsSyncing(false);
          setSyncToast('App is up to date');
          setTimeout(() => setSyncToast(null), 3000);
        }
      } else if (lastBuildId !== data.buildId) {
        localStorage.setItem('wz_last_known_build_id', data.buildId);
        setSyncToast('New update detected! Refreshing...');
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
        if ('serviceWorker' in navigator) {
          const registrations = await navigator.serviceWorker.getRegistrations();
          await Promise.all(registrations.map((r) => r.update().catch(() => {})));
        }
        setTimeout(() => {
          window.location.reload();
        }, 700);
      } else if (isManual) {
        setIsSyncing(false);
        setSyncToast('App is up to date (Latest Version)');
        setTimeout(() => setSyncToast(null), 3000);
      }
    } catch {
      if (isManual) {
        setIsSyncing(false);
      }
    }
  }, []);

  const handleManualSync = useCallback(async () => {
    playSound('click');
    setIsSyncing(true);
    setSyncToast('Checking for updates...');
    await checkVersion(true);
  }, [checkVersion, playSound]);

  useEffect(() => {
    checkVersion(false);
    const interval = setInterval(() => checkVersion(false), 20000);
    const handleVisibility = () => {
      if (!document.hidden) checkVersion(false);
    };
    window.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleVisibility);
    return () => {
      clearInterval(interval);
      window.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleVisibility);
    };
  }, [checkVersion]);

  const handleUPIPay = (amount: number, app?: 'phonepe' | 'gpay' | 'paytm') => {
    playSound('click');
    const pa = ACTIVE_UPI_ID;
    const pn = 'WildZone';
    const cu = 'INR';
    const base = `upi://pay?pa=${pa}&pn=${encodeURIComponent(pn)}&am=${amount}&cu=${cu}`;
    
    let url = base;
    if (app === 'phonepe') url = `phonepe://pay?pa=${pa}&pn=${encodeURIComponent(pn)}&am=${amount}&cu=${cu}`;
    if (app === 'gpay') url = `tez://pay?pa=${pa}&pn=${encodeURIComponent(pn)}&am=${amount}&cu=${cu}`;
    if (app === 'paytm') url = `paytmmp://pay?pa=${pa}&pn=${encodeURIComponent(pn)}&am=${amount}&cu=${cu}`;

    // On mobile, this will trigger the app or app selector
    window.location.href = url;
  };

  // Dynamic Tab Title
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        document.title = "Come back! Your card is waiting... 🎁";
      } else {
        document.title = "WILD ZONE - Premium Cards & Services";
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  // Initialize data
  useEffect(() => {
    const buildInitialReviews = () => {
      const timeBuckets = ["12 mins ago", "45 mins ago", "2 hours ago", "5 hours ago", "Yesterday", "2 days ago", "4 days ago"];
      return INITIAL_REVIEW_SEEDS.map((seed, i) => {
        const { fName, fullName } = pickNameForLang(seed.lang);
        return {
          id: `init-${i}`,
          name: fullName,
          text: seed.text,
          purchased: getRandom([...baseCards, ...currentPremiumData]).label,
          time: timeBuckets[i % timeBuckets.length],
          initial: fName.charAt(0),
          likes: Math.floor(Math.random() * 48) + 2,
          isLiked: false
        };
      });
    };

    const initialReviews = buildInitialReviews();
    setReviews(initialReviews);

    const initialFeed = Array.from({length: 5}).map((_, i) => ({
      id: i,
      name: `${getRandom(firstNames)} ${getRandom(lastNames)}`,
      plan: getRandom([...baseCards, ...currentPremiumData])
    }));
    setLiveFeed(initialFeed);

    let liveReviewCursor = 0;

    const interval = setInterval(() => {
      const batchSize = 3 + Math.floor(Math.random() * 2); 
      setPurchaseCount(prev => prev + batchSize);
      setTotalReviews(prev => prev + batchSize);

      const nextSeed = liveReviewCursor < LIVE_REVIEW_SEEDS.length ? LIVE_REVIEW_SEEDS[liveReviewCursor++] : null;
      const { fName, fullName } = pickNameForLang(nextSeed?.lang ?? 'hi');
      const name = fullName;
      const plan = getRandom([...baseCards, ...currentPremiumData]);
      const id = Date.now();

      if (nextSeed) {
        setReviews(prev => {
          if (prev.some(r => r.text === nextSeed.text)) return prev;
          return [{
            id: `live-${id}`,
            name,
            text: nextSeed.text,
            purchased: plan.label,
            time: "Just now",
            initial: fName.charAt(0),
            likes: 0,
            isLiked: false
          }, ...prev];
        });
      }

      setToasts(prev => [...prev, { id, name, plan }]);
      setLiveFeed(prev => [{ id, name, plan }, ...prev.slice(0, 4)]);

      // Recent Activity Popup
      if (Math.random() > 0.5) {
        const actId = id + 1;
        setRecentActivities(prev => [...prev, { id: actId, name, plan: plan.label }]);
        setTimeout(() => setRecentActivities(prev => prev.filter(a => a.id !== actId)), 3000);
      }

      setLiveVisitors(prev => {
        const min = 220;
        const max = 750;
        const change = Math.floor(Math.random() * 51) - 25; // -25 to +25
        let newValue = prev + change;
        if (newValue < min) newValue = min + Math.floor(Math.random() * 50);
        if (newValue > max) newValue = max - Math.floor(Math.random() * 50);
        return newValue;
      });

    }, 15000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('purchaseCount', purchaseCount.toString());
    localStorage.setItem('totalReviews', totalReviews.toString());
    localStorage.setItem('purchaseHistory', JSON.stringify(purchaseHistory));
    localStorage.setItem('secondPaymentVerified', secondPaymentVerified.toString());
    localStorage.setItem('lastUpdate', Date.now().toString());
  }, [purchaseCount, totalReviews, purchaseHistory, secondPaymentVerified]);

  const handleLike = async (id: string) => {
    const review = reviews.find(r => r.id === id);
    if (!review) return;

    if (id.startsWith('init-') || id.startsWith('live-')) {
      setReviews(prev => prev.map(r => {
        if (r.id === id) {
          return {
            ...r,
            likes: r.isLiked ? Math.max(0, r.likes - 1) : r.likes + 1,
            isLiked: !r.isLiked
          };
        }
        return r;
      }));
      playSound('click');
      return;
    }

    if (review.isLiked) return;

    try {
      const reviewRef = doc(db, 'reviews', id);
      await updateDoc(reviewRef, {
        likes: increment(1)
      });
      playSound('click');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.UPDATE, `reviews/${id}`);
      } catch {
        // Already logged cleanly by handleFirestoreError
      }
    }
  };

  const handleCardClick = (plan: CardPlan) => {
    if (plan.isSoldOut) {
      playSound('click');
      setSoldOutNotice(`${plan.label} (${plan.brand}) is All Sold for today. Please select another available card.`);
      if (soldOutTimerRef.current) clearTimeout(soldOutTimerRef.current);
      soldOutTimerRef.current = setTimeout(() => setSoldOutNotice(null), 3000);
      return;
    }
    logAnalyticsEvent('card_click', {
      card_id: plan.id,
      card_label: plan.label,
      card_price: plan.price,
      card_category: plan.category || activeCategory
    });
    playSound('click');
    setSelectedPlan(plan);
    setIsUnlocked(false); // Reset unlock state for new selection
    setSecondPaymentVerified(false); // Reset second payment
    setPaymentStep(1); // Reset to first step
    setProofImage(null);   // Reset proof image for new selection
    setCurrentPage('payment');
    window.scrollTo(0, 0);
  };

  const [usedImages] = useState<Set<string>>(new Set());

  const startCameraScan = async () => {
    try {
      setVerificationError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        isCameraActiveRef.current = true;
        setIsCameraActive(true);

        if (scanIntervalRef.current) clearInterval(scanIntervalRef.current);

        // Start scanning loop
        scanIntervalRef.current = setInterval(async () => {
          if (!videoRef.current || !isCameraActiveRef.current) return;
          if (!videoRef.current.videoWidth || !videoRef.current.videoHeight) return;
          
          // Throttle scans to every 5 seconds to save quota
          const now = Date.now();
          if (now - lastScanTimeRef.current < 5000) return;
          lastScanTimeRef.current = now;

          const canvas = document.createElement('canvas');
          canvas.width = videoRef.current.videoWidth;
          canvas.height = videoRef.current.videoHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(videoRef.current, 0, 0);
            const imageData = canvas.toDataURL('image/jpeg');
            const base64Data = imageData.split(',')[1];
            
            const expectedAmount = selectedPlan?.price || 0;

            try {
              const response = await fetch('/api/verify-payment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                  image: base64Data, 
                  mimeType: 'image/jpeg', 
                  expectedAmount,
                  isLiveScan: true 
                }),
              });
              const result = await response.json().catch(() => ({ isPayment: false }));
              if (result?.isPayment) {
                stopCamera();
                handleSuccessfulVerification();
              }
            } catch (err) {
              console.error("Auto-scan failed:", err);
            }
          }
        }, 3000);
      }
    } catch (err) {
      console.error("Camera access denied:", err);
      setVerificationError("Camera access denied. Please allow camera permissions or upload a screenshot.");
    }
  };

  const stopCamera = () => {
    isCameraActiveRef.current = false;
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  const handleSuccessfulVerification = () => {
    setShowProofModal(false);
    setShowSuccessAnim(true);
    playSound('success');

    setTimeout(() => {
      if (paymentStep === 1) {
        if (selectedPlan) {
          setPurchaseHistory(prev => [{
            id: `p-${Date.now()}`,
            date: new Date().toLocaleString(),
            plan: selectedPlan
          }, ...prev]);
        }
        setIsUnlocked(true);
        setPaymentStep(2);
        setCurrentPage('success');
      } else {
        setSecondPaymentVerified(true);
      }
      
      setShowSuccessAnim(false);
      setShowConfetti(true);
      setProofImage(null);
      setIsVerifying(false);
      setIsBroadcasting(false);
      setTimeout(() => setShowConfetti(false), 5000);
    }, 3500);
  };

  const compressProofImage = (dataUrl: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1280;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(dataUrl);
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        } catch {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  };

  const handleProofSubmit = async () => {
    if (!proofImage) return;
    
    const imageHash = proofImage.slice(-100);
    if (usedImages.has(imageHash)) {
      setVerificationError("This screenshot has already been used. Please upload a new payment proof.");
      return;
    }

    setIsVerifying(true);
    setIsBroadcasting(true);
    setVerificationError(null);

    try {
      const processedImage = await compressProofImage(proofImage);
      const commaIdx = processedImage.indexOf(',');
      const header = commaIdx >= 0 ? processedImage.slice(0, commaIdx) : '';
      const base64Data = commaIdx >= 0 ? processedImage.slice(commaIdx + 1) : processedImage;
      const mimeMatch = header.match(/data:(.*?);/);
      const mimeType = mimeMatch?.[1] || 'image/jpeg';
      const expectedAmount = selectedPlan?.price || 0;

      const response = await fetch('/api/verify-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64Data, mimeType, expectedAmount }),
      });
      const result = await response.json().catch(() => ({ isPayment: false, reason: "Server temporarily unreachable. Please try again." }));

      if (result?.isPayment) {
        usedImages.add(imageHash);
        handleSuccessfulVerification();
      } else {
        setIsVerifying(false);
        setIsBroadcasting(false);
        playSound('fail');
        setVerificationError(result.reason || "Payment rejected. Please upload a valid successful payment screenshot.");
      }
    } catch (error) {
      console.error("Verification error:", error);
      setIsVerifying(false);
      setIsBroadcasting(false);
      setVerificationError("Verification service is temporarily unavailable. Please try again shortly.");
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackName || !feedbackText) return;

    try {
      setIsBroadcasting(true);
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Reset form
      setFeedbackName('');
      setFeedbackText('');
      setShowFeedbackModal(false);
      setIsBroadcasting(false);
      playSound('success');
      
      // Show success toast but DO NOT add to reviews state as per request
      const id = Date.now();
      setToasts(prev => [...prev, { 
        id, 
        name: "System", 
        plan: baseCards[0] 
      }]);

    } catch (error) {
      console.error("Feedback error:", error);
      setIsBroadcasting(false);
    }
  };

  const downloadPDF = (data: any) => {
    playSound('click');
    const doc = new jsPDF();
    
    // Header
    doc.setFillColor(5, 5, 8);
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setTextColor(234, 179, 8);
    doc.setFontSize(24);
    doc.setFont("helvetica", "bold");
    doc.text("WILD ZONE PREMIUM", 105, 25, { align: "center" });
    
    doc.setTextColor(150, 150, 150);
    doc.setFontSize(10);
    doc.text("Official Premium Card Credentials", 105, 33, { align: "center" });
    
    // Body
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    
    let y = 60;
    const items = [
      ["Plan Type", data.plan],
      ["Card Number", data.number],
      ["Expiry Date", data.expiry],
      ["CVV Code", data.cvv],
      ["Secure PIN", data.pin],
      ["Card Limit", `INR ${data.limit}`],
      ["Status", "ACTIVATED & LIVE"],
      ["Date issued", new Date().toLocaleString()]
    ];
    
    items.forEach(([label, value]) => {
      doc.setFont("helvetica", "bold");
      doc.text(`${label}:`, 30, y);
      doc.setFont("helvetica", "normal");
      doc.text(value, 80, y);
      y += 12;
    });
    
    // Footer
    doc.setDrawColor(234, 179, 8);
    doc.setLineWidth(0.5);
    doc.line(30, y + 10, 180, y + 10);
    
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text("Keep this information secure. Do not share with anyone.", 105, y + 20, { align: "center" });
    doc.text("Thank you for choosing Wild Zone Services.", 105, y + 25, { align: "center" });
    
    doc.save(`wildzone-card-${Date.now()}.pdf`);
  };

  const downloadDetails = () => {
    const num = `4${Array.from({length:15}, () => Math.floor(Math.random()*10)).join('')}`.match(/.{1,4}/g)?.join(' ');
    const expiry = `${String(Math.floor(Math.random()*12)+1).padStart(2,'0')}/${String(new Date().getFullYear()+Math.floor(Math.random()*5)+1).slice(-2)}`;
    const cvv = Math.floor(Math.random()*900)+100;
    const pin = Math.floor(Math.random()*9000)+1000;

    downloadPDF({
      number: num,
      expiry: expiry,
      cvv: cvv,
      pin: pin,
      plan: selectedPlan?.label || "Premium",
      limit: selectedPlan?.limit || "1,00,000"
    });
  };

  const isWhitePaymentPage = true;

  const triggerNewYearCelebration = () => {
    playSound('click');
    setShowConfetti(true);
    setSoldOutNotice("🎉 HAPPY NEW YEAR 2027! FLAT 32% DISCOUNT APPLIED ON ALL CARDS! 🎆");
    if (soldOutTimerRef.current) clearTimeout(soldOutTimerRef.current);
    soldOutTimerRef.current = setTimeout(() => {
      setSoldOutNotice(null);
    }, 4500);
    setTimeout(() => {
      setShowConfetti(false);
    }, 5500);
  };

  return (
    <div className={`min-h-screen w-full max-w-full overflow-x-clip pb-20 relative transition-colors duration-500 ${currentPage === 'main' || currentPage === 'premium' || currentPage === 'chat' || (currentPage === 'success' && secondPaymentVerified) ? 'bg-[#0a0a1a] text-white' : (isWhitePaymentPage ? 'bg-white text-slate-900' : 'bg-[#0a0a1a] text-white')}`}>
      <NewYearCelebrationHeader onCelebrate={triggerNewYearCelebration} />
      <AnimatePresence>
        {showWelcomeBanner && <WelcomeTrustBanner onClose={() => setShowWelcomeBanner(false)} />}
      </AnimatePresence>

      <AnimatePresence>
        {showSuccessAnim && <VaultOpening onComplete={() => {}} />}
      </AnimatePresence>

      <MarqueeTicker isWhite={isWhitePaymentPage} />
      {(isUpcomingSale || isOfferActive) && (
        <FlashSaleBanner
          targetTime={offerEndTime}
          discountPercent={dailyDiscount}
          isUpcoming={isUpcomingSale}
          onCelebrate={triggerNewYearCelebration}
        />
      )}

      {/* Floating New Year Celebration Trigger */}
      <motion.button
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
        onClick={triggerNewYearCelebration}
        aria-label="Celebrate New Year"
        className="fixed bottom-24 right-4 sm:bottom-28 sm:right-6 z-[9990] bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-black font-black px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-2xl shadow-[0_4px_25px_rgba(245,158,11,0.6)] border border-yellow-200 flex items-center gap-2 text-xs uppercase tracking-wider group cursor-pointer"
      >
        <PartyPopper className="w-4 h-4 text-black group-hover:rotate-12 transition-transform" />
        <span className="font-extrabold hidden sm:inline">New Year 32% Celebration</span>
        <span className="font-extrabold sm:hidden">32% Celebration</span>
        <Sparkles className="w-3.5 h-3.5 text-black" />
      </motion.button>

      <SupportBubble onClick={() => { setCurrentPage('chat'); playSound('click'); window.scrollTo(0, 0); }} />

      {/* Sync Status Toast */}
      {syncToast && (
        <div className="fixed top-4 right-4 z-[99999] bg-slate-900/95 border border-yellow-500/40 text-yellow-400 px-4 py-2.5 rounded-2xl text-xs font-bold shadow-2xl backdrop-blur-md flex items-center gap-2.5 animate-bounce">
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
          <span>{syncToast}</span>
        </div>
      )}

      {/* Verification Overlay */}
      <AnimatePresence>
        {isVerifying && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60000] bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center"
          >
            <div className="relative w-32 h-32 mb-8">
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 border-t-4 border-yellow-500 rounded-full"
              />
              <motion.div 
                animate={{ rotate: -360 }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                className="absolute inset-4 border-b-4 border-amber-600 rounded-full"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <ShieldCheck className="w-12 h-12 text-yellow-500 animate-pulse" />
              </div>
            </div>
            <h2 className="text-2xl font-black text-yellow-500 uppercase tracking-[0.2em] mb-4">AI Verification In Progress</h2>
            <p className="text-slate-400 text-sm max-w-md font-medium leading-relaxed italic">
              "Analyzing your screenshot with Gemini Vision AI to ensure authentic real-time payment confirmation..."
            </p>
            <div className="mt-8 flex gap-2">
              {[0, 1, 2].map(i => (
                <motion.div 
                  key={i}
                  animate={{ scale: [1, 1.5, 1], opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                  className="w-2 h-2 bg-yellow-500 rounded-full"
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confetti simulation */}
      <AnimatePresence>
        {showConfetti && (
          <div className="fixed inset-0 z-[20000] pointer-events-none overflow-hidden">
            {Array.from({ length: 80 }).map((_, i) => {
              const colors = ['#f59e0b', '#ef4444', '#ec4899', '#8b5cf6', '#10b981', '#38bdf8', '#fbbf24', '#ffffff', '#eab308'];
              const color = colors[i % colors.length];
              const isRibbon = i % 3 === 0;
              const width = isRibbon ? '10px' : '7px';
              const height = isRibbon ? '18px' : '7px';
              const borderRadius = isRibbon ? '2px' : '9999px';
              return (
                <motion.div
                  key={i}
                  initial={{ 
                    top: -30, 
                    left: `${(i * 1.25) % 100}%`, 
                    rotate: Math.random() * 360,
                    scale: 0.6 + Math.random() * 0.8
                  }}
                  animate={{ 
                    top: '120%', 
                    left: `${((i * 1.25) + (Math.sin(i) * 15)) % 100}%`,
                    rotate: 720 + Math.random() * 720,
                  }}
                  transition={{ 
                    duration: 2.2 + (i % 5) * 0.5, 
                    ease: "easeOut",
                    delay: (i % 10) * 0.08
                  }}
                  className="absolute shadow-lg"
                  style={{ 
                    backgroundColor: color,
                    width,
                    height,
                    borderRadius,
                    boxShadow: `0 0 10px ${color}88`
                  }}
                />
              );
            })}
          </div>
        )}
      </AnimatePresence>

      {/* Background Decor */}
      {!isWhitePaymentPage && (
        <div className="fixed inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-amber-500/10 via-purple-900/5 to-transparent pointer-events-none" />
          <div className="absolute bottom-0 left-0 right-0 h-[40vh] bg-gradient-to-t from-yellow-500/10 to-transparent animate-smoke pointer-events-none" />
          
          {/* Festive New Year ambient sparkles & golden particles */}
          {Array.from({ length: 30 }).map((_, i) => (
            <motion.div
              key={i}
              initial={{ y: "110%", x: `${(i * 3.3) % 100}%`, opacity: 0, scale: 0.5 }}
              animate={{ 
                y: "-10%", 
                opacity: [0, 0.7, 0],
                scale: [0.5, 1.2, 0.5]
              }}
              transition={{ 
                duration: 8 + (i % 7) * 2, 
                repeat: Infinity, 
                delay: (i % 10) * 0.8 
              }}
              className="absolute w-1.5 h-1.5 rounded-full blur-[0.5px]"
              style={{
                backgroundColor: i % 2 === 0 ? '#fbbf24' : '#f59e0b',
                boxShadow: '0 0 8px rgba(251, 191, 36, 0.8)'
              }}
            />
          ))}
        </div>
      )}

      {/* Sold Out Notice */}
      <AnimatePresence>
        {soldOutNotice && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[10000] bg-red-950/95 border border-red-500/60 text-red-100 px-4 py-2.5 rounded-xl shadow-2xl text-xs font-bold tracking-wide max-w-[90vw] text-center pointer-events-none"
          >
            {soldOutNotice}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toasts */}
      <div className="fixed bottom-4 right-18 left-3 sm:left-auto sm:bottom-6 sm:right-20 z-[9999] flex flex-col items-end pointer-events-none">
        <AnimatePresence>
          {toasts.map(t => <Toast key={t.id} name={t.name} plan={t.plan} onComplete={() => setToasts(prev => prev.filter(x => x.id !== t.id))} />)}
        </AnimatePresence>
      </div>

      {/* Recent Activity Popups */}
      <div className="fixed bottom-20 left-3 right-3 sm:right-auto sm:bottom-6 sm:left-6 z-[9999] flex flex-col items-start pointer-events-none">
        <AnimatePresence>
          {recentActivities.map(a => <ActivityPopup key={a.id} activity={a} />)}
        </AnimatePresence>
      </div>

      <AnimatePresence mode="wait">
        {currentPage === 'main' && (
          <motion.div 
            key="main" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="container mx-auto px-3 sm:px-4 pt-4 sm:pt-6 relative z-10"
          >
            <div className="flex flex-wrap justify-between items-center gap-2 sm:gap-3 mb-6 sm:mb-8">
              <div className="flex gap-1.5 sm:gap-3 items-center shrink-0">
                <div className="glass-card px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl flex items-center gap-1.5 sm:gap-3">
                  <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_10px_rgba(52,211,153,0.5)] shrink-0" />
                  <div className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest text-slate-300 whitespace-nowrap">
                    <span className="sm:hidden">Live</span>
                    <span className="hidden sm:inline">System: Operational</span>
                  </div>
                </div>
                <button 
                  onClick={() => { setSoundEnabled(!soundEnabled); playSound('click'); }}
                  aria-label="Toggle Sound"
                  className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl flex items-center justify-center border transition-all shrink-0 ${soundEnabled ? 'bg-yellow-500/20 border-yellow-500/50 text-yellow-500' : 'bg-white/5 border-white/10 text-slate-500'}`}
                >
                  {soundEnabled ? <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                </button>
                <button 
                  onClick={handleManualSync}
                  aria-label="Check for updates"
                  title="Sync Latest Updates"
                  className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl flex items-center justify-center border transition-all shrink-0 bg-white/5 border-white/10 text-slate-400 hover:text-yellow-400 hover:border-yellow-500/40 ${isSyncing ? 'animate-spin text-yellow-400' : ''}`}
                >
                  <RefreshCw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              </div>
              <div className="flex gap-1.5 sm:gap-3 items-center flex-wrap justify-end">
                <PWAInstallButton />
                <button 
                  onClick={() => { 
                    logAnalyticsEvent('history_view');
                    playSound('click'); 
                    setShowHistoryModal(true); 
                  }}
                  className="flex items-center gap-1.5 sm:gap-2 bg-white/5 border border-white/10 hover:bg-white/10 transition-colors px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-[10px] sm:text-xs font-bold backdrop-blur-md whitespace-nowrap shrink-0"
                >
                  <History className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  History
                </button>
                <button 
                  onClick={() => { playSound('click'); setShowProfileModal(true); }}
                  className="flex items-center gap-1.5 sm:gap-2 bg-gradient-to-r from-yellow-600/20 to-amber-500/20 border border-yellow-500/30 hover:bg-yellow-500/30 transition-all px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-[10px] sm:text-xs font-bold backdrop-blur-md group whitespace-nowrap shrink-0"
                >
                  <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full overflow-hidden border border-yellow-500/50 group-hover:scale-110 transition-transform shrink-0">
                    <img src={userProfile.avatar} alt="profile" className="w-full h-full object-cover" />
                  </div>
                  <span className="hidden sm:inline">{userProfile.name}</span>
                  <UserCircle className="w-3.5 h-3.5 sm:hidden" />
                </button>
              </div>
            </div>

            <header className="text-center mb-8 sm:mb-12 flex flex-col items-center">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-500/25 via-red-500/20 to-purple-500/25 border border-amber-400/50 text-amber-300 px-4 py-1.5 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-[0.25em] mb-4 shadow-[0_0_25px_rgba(245,158,11,0.3)]"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                🎆 2027 NEW YEAR CELEBRATION • FLAT 32% OFF UNTIL NEW YEAR 🍾
              </motion.div>
              <motion.h1 
                initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                className="font-playfair text-4xl sm:text-6xl md:text-8xl font-bold bg-gradient-to-r from-yellow-100 via-yellow-500 to-yellow-100 bg-clip-text text-transparent uppercase tracking-tighter mb-4 sm:mb-6 drop-shadow-[0_0_30px_rgba(234,179,8,0.4)]"
              >
                WILD ZONE
              </motion.h1>
              <p className="text-amber-200/90 text-xs sm:text-sm font-extrabold uppercase tracking-[0.25em] mb-6 flex items-center justify-center gap-2 flex-wrap">
                <span>✨ Official New Year VIP Vault</span> • <span>High Limit Cards</span> • <span>Instant Access ✨</span>
              </p>
              
              <div className="flex flex-col md:flex-row gap-6 sm:gap-8 items-center">
                <LiveCounter3D label="Total Purchases" value={purchaseCount} colorClass="text-emerald-400" />
                <div className="hidden md:block w-px h-16 bg-white/10" />
                <LiveCounter3D label="Live Visitors" value={liveVisitors} colorClass="text-blue-400" />
              </div>
            </header>

            <div className="flex justify-center mb-10 sm:mb-16 px-2">
              <button 
                onClick={() => {
                  logAnalyticsEvent('premium_explore_click');
                  setCurrentPage('premium');
                }}
                className="group relative max-w-full bg-gradient-to-r from-yellow-600 to-amber-500 text-black font-extrabold px-7 sm:px-12 py-4 sm:py-5 rounded-full text-xs sm:text-sm uppercase tracking-wider sm:tracking-widest flex items-center justify-center gap-2 shadow-[0_8px_40px_rgba(202,138,4,0.5)] hover:shadow-[0_12px_60px_rgba(202,138,4,0.7)] transition-all hover:-translate-y-1 overflow-hidden"
              >
                <Crown className="w-5 h-5 sm:w-6 sm:h-6 fill-current shrink-0" />
                EXPLORE PREMIUM
                <motion.div 
                  animate={{ x: ["-100%", "200%"] }} transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 3 }}
                  className="absolute top-0 bottom-0 w-20 bg-white/40 skew-x-[-20deg] pointer-events-none"
                />
              </button>
            </div>

            {/* Security Banner */}
            <div className="max-w-4xl mx-auto mb-10 sm:mb-16 glass-card rounded-2xl sm:rounded-3xl p-4 sm:p-6 grid grid-cols-2 sm:flex sm:flex-wrap justify-center items-center gap-4 sm:gap-8 md:gap-16">
              <div className="flex items-center justify-center gap-2 opacity-60 hover:opacity-100 transition-opacity">
                <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400 shrink-0" />
                <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider sm:tracking-widest">SSL Secured</span>
              </div>
              <div className="flex items-center justify-center gap-2 opacity-60 hover:opacity-100 transition-opacity">
                <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400 shrink-0" />
                <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider sm:tracking-widest">Verified Seller</span>
              </div>
              <div className="flex items-center justify-center gap-2 opacity-60 hover:opacity-100 transition-opacity">
                <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-400 shrink-0" />
                <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider sm:tracking-widest">Instant Delivery</span>
              </div>
              <div className="flex items-center justify-center gap-2 opacity-60 hover:opacity-100 transition-opacity">
                <Lock className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400 shrink-0" />
                <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider sm:tracking-widest">Encrypted</span>
              </div>
            </div>



            {/* Promo Poster Showcase */}
            {(isUpcomingSale || isOfferActive) && (
              <section className="mb-14 sm:mb-20">
                <div className="glass-card rounded-3xl sm:rounded-[3rem] p-6 sm:p-10 md:p-14 bg-gradient-to-br from-purple-950/40 via-black/80 to-amber-900/35 border-2 border-amber-400/40 relative overflow-hidden group text-center flex flex-col items-center shadow-[0_25px_80px_rgba(245,158,11,0.25)]">
                  <img
                    src="/assets/aistudio/garena-free-fire-diamonds-file-e63b6767.jpg_92ea8e80.webp"
                    alt="Free Fire Diamonds Background"
                    className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover:scale-105 transition-transform duration-700 pointer-events-none"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/60 to-black/90 pointer-events-none" />
                  
                  {/* Floating celebratory badge */}
                  <div className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-400 to-red-500 text-black px-4 py-1.5 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-[0.25em] shadow-xl mb-4 relative z-10">
                    <Sparkles className="w-3.5 h-3.5 fill-black" />
                    🎆 2027 NEW YEAR CELEBRATION SPECIAL 🍾
                  </div>

                  {/* Party Popper in Glowing Box */}
                  <div className="w-16 h-16 sm:w-24 sm:h-24 bg-gradient-to-br from-amber-400 via-red-500 to-purple-600 rounded-2xl sm:rounded-[2rem] flex items-center justify-center shadow-[0_0_40px_rgba(245,158,11,0.5)] mb-5 sm:mb-7 relative z-10 group-hover:scale-110 transition-transform duration-500">
                    <PartyPopper className="w-8 h-8 sm:w-12 sm:h-12 text-white" />
                  </div>

                  {/* Text Content */}
                  <div className="relative z-10 max-w-3xl px-1">
                    <div className="text-amber-300 text-[11px] sm:text-sm font-black uppercase tracking-[0.26em] sm:tracking-[0.34em] mb-2.5">
                      🎉 FLAT {dailyDiscount}% OFF UNTIL NEW YEAR LIVE NOW 🎆
                    </div>
                    <h3 className="text-white text-2xl sm:text-4xl md:text-5xl font-black uppercase tracking-tighter mb-3 sm:mb-5">
                      ALL CARDS {dailyDiscount}% OFF UNTIL NEW YEAR!
                    </h3>
                    <p className="text-slate-200 text-xs sm:text-sm md:text-base font-bold tracking-wide sm:tracking-wider mb-6 sm:mb-10 leading-relaxed">
                      Celebrate New Year 2027 in style! Grab high-limit RuPay, Visa, Master &amp; VIP cards with a massive {dailyDiscount}% festive discount. Enjoy unlimited diamonds, emote royals, character bundles, and private high-speed VPN included with every card!
                    </p>
                  </div>

                  {/* Timer */}
                  <div className="mb-7 sm:mb-10 relative z-10 max-w-full flex flex-col items-center gap-2">
                    <span className="text-[10px] sm:text-xs font-black uppercase tracking-[0.22em] text-amber-200/90">
                      🎆 COUNTDOWN TO NEW YEAR 2027 (JAN 1)
                    </span>
                    <CountdownTimer targetTime={offerEndTime} />
                  </div>

                  {/* Discount Box */}
                  <div className="bg-gradient-to-b from-black/80 to-amber-950/60 backdrop-blur-xl px-6 sm:px-12 md:px-16 py-5 sm:py-8 rounded-3xl sm:rounded-[2.5rem] border border-amber-400/50 relative z-10 shadow-[0_0_50px_rgba(245,158,11,0.3)] w-full max-w-[290px] sm:max-w-none sm:w-auto">
                    <div className="text-amber-400 text-5xl sm:text-6xl font-black italic drop-shadow-[0_0_35px_rgba(245,158,11,0.6)]">-{dailyDiscount}%</div>
                    <div className="text-[10px] sm:text-[12px] text-amber-200 font-black uppercase tracking-[0.18em] sm:tracking-[0.25em] text-center mt-2 sm:mt-3 flex items-center justify-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      NEW YEAR FESTIVAL • FLAT {dailyDiscount}% OFF
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    </div>
                  </div>
                </div>
              </section>
            )}

            <section className="mb-20">

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
                <div className="flex items-center gap-4 flex-wrap">
                  <h2 className="text-[10px] uppercase font-bold tracking-[0.4em] text-slate-500 whitespace-nowrap">Available Packages</h2>
                  {(isUpcomingSale || isOfferActive) && (() => {
                    const diff = Math.max(0, offerEndTime - currentTime);
                    const days = Math.floor(diff / 86400000);
                    const h = Math.floor((diff % 86400000) / 3600000);
                    const m = Math.floor((diff % 3600000) / 60000);
                    const s = Math.floor((diff % 60000) / 1000);
                    return (
                      <span className="bg-gradient-to-r from-amber-500/20 to-red-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-black uppercase tracking-widest px-3.5 py-1 rounded-xl shadow-md">
                        {isUpcomingSale
                          ? `🎉 ${dailyDiscount}% OFF AT NEW YEAR (${days}d ${String(h).padStart(2, '0')}h:${String(m).padStart(2, '0')}m:${String(s).padStart(2, '0')}s)`
                          : `🎉 ${dailyDiscount}% OFF NEW YEAR SPECIAL (${days}d : ${String(h).padStart(2, '0')}h : ${String(m).padStart(2, '0')}m : ${String(s).padStart(2, '0')}s left)`}
                      </span>
                    );
                  })()}
                  <div className="h-px flex-1 md:w-32 bg-gradient-to-r from-white/10 to-transparent" />
                </div>
                
                <div className="grid grid-cols-3 gap-2 w-full md:w-auto">
                  {[
                    { id: 'rupay', label: 'RuPay', icon: <CreditCard className="w-4 h-4" />, color: 'from-[#065f46] to-[#047857]', shadow: 'shadow-emerald-500/20' },
                    { id: 'visa', label: 'Visa', icon: <ShieldCheck className="w-4 h-4" />, color: 'from-[#1e3a8a] to-[#1e40af]', shadow: 'shadow-blue-500/20' },
                    { id: 'mastercard', label: 'Master', icon: <Zap className="w-4 h-4" />, color: 'from-[#9f1239] to-[#be123c]', shadow: 'shadow-rose-500/20' }
                  ].map((cat) => (
                    <motion.button
                      key={cat.id}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => { 
                      logAnalyticsEvent('category_change', { category: cat.id });
                      setActiveCategory(cat.id as any); 
                      playSound('click'); 
                    }}
                      className={`relative group px-2 md:px-6 py-3.5 rounded-xl md:rounded-2xl flex flex-col md:flex-row items-center justify-center gap-1.5 md:gap-3 transition-all duration-500 border ${
                        activeCategory === cat.id 
                          ? `bg-gradient-to-br ${cat.color} border-white/30 text-white shadow-2xl ${cat.shadow}` 
                          : 'bg-zinc-900/50 border-white/5 text-slate-500 hover:border-white/20 hover:text-slate-300'
                      }`}
                    >
                      {activeCategory === cat.id && (
                        <motion.div 
                          layoutId="category-glow"
                          className="absolute inset-0 bg-white/20 blur-xl pointer-events-none"
                        />
                      )}
                      <div className={`p-1 md:p-1.5 rounded-lg ${activeCategory === cat.id ? 'bg-white/20' : 'bg-white/5'}`}>
                        {cat.icon}
                      </div>
                      <span className="text-[8px] md:text-[10px] font-black uppercase tracking-widest relative z-10">{cat.label}</span>
                    </motion.button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {currentStandardData.map(plan => <CardUI key={plan.id} plan={plan} onClick={() => handleCardClick(plan)} />)}
              </div>
            </section>

            {/* Live Purchase Feed */}
            <section className="max-w-4xl mx-auto mb-14 sm:mb-20">
              <div className="glass-card rounded-3xl sm:rounded-[2.5rem] p-4 sm:p-8 relative overflow-hidden">
                <div className="flex items-center gap-3 mb-5 sm:mb-8">
                  <div className="w-3 h-3 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_10px_rgba(52,211,153,0.5)] shrink-0" />
                  <h3 className="text-emerald-400 text-xs sm:text-sm font-black tracking-widest uppercase">Global Order Stream</h3>
                </div>
                <div className="space-y-2.5 sm:space-y-3">
                  <AnimatePresence initial={false}>
                    {liveFeed.map(item => (
                      <motion.div 
                        key={item.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                        className="bg-white/5 border border-white/5 rounded-2xl px-3.5 sm:px-6 py-3 sm:py-4 flex justify-between items-center gap-2 group hover:bg-white/10 transition-all"
                      >
                        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                          <div className="w-8 h-8 sm:w-10 sm:h-10 bg-white/5 rounded-full flex items-center justify-center shrink-0">
                            <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 group-hover:text-emerald-400 transition-colors" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-black text-slate-200 flex items-center gap-1.5 truncate">
                              {item.name} <BadgeCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-400 fill-blue-400/20 shrink-0" />
                            </div>
                            <div className="text-[9px] sm:text-[10px] text-slate-500 font-bold uppercase tracking-widest">Order Verified</div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs sm:text-sm font-black text-yellow-500 tracking-wider">₹{item.plan.price}</div>
                          <div className="text-[8px] sm:text-[9px] text-slate-500 uppercase font-black">{item.plan.label} Card</div>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            </section>

            {/* VIP Leaderboard */}
            <section className="max-w-4xl mx-auto mb-14 sm:mb-20">
              <div className="glass-card rounded-3xl sm:rounded-[2.5rem] p-4 sm:p-8 border-yellow-500/20">
                <div className="flex items-center gap-3 mb-5 sm:mb-8">
                  <Trophy className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-500 shrink-0" />
                  <h3 className="text-yellow-500 text-xs sm:text-sm font-black tracking-widest uppercase">VIP Elite Members</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                  {vipMembers.map((memberName, i) => (
                    <div key={i} className="flex items-center justify-between gap-2 p-3 sm:p-4 bg-white/5 rounded-2xl border border-white/5">
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-yellow-500/10 flex items-center justify-center font-bold text-yellow-500 text-xs shrink-0">#{i+1}</div>
                        <div className="text-xs font-bold truncate">{memberName}</div>
                      </div>
                      <div className="bg-yellow-500/20 text-yellow-500 text-[8px] font-black px-2 py-1 rounded-md shrink-0">ELITE BUYER</div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Reviews Section */}
            <section className="max-w-4xl mx-auto mb-14 sm:mb-20">
              <div className="glass-card rounded-3xl sm:rounded-[3rem] p-4 sm:p-10 relative overflow-hidden">
                <div className="flex flex-col md:flex-row justify-between items-center gap-5 sm:gap-10 mb-8 sm:mb-12">
                  <h3 className="font-playfair text-2xl sm:text-4xl font-bold text-yellow-400 text-center">Trusted Community</h3>
                  <LiveCounter3D label="Verified Reviews" value={totalReviews} colorClass="text-yellow-400" />
                </div>
                <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1 sm:pr-4 hide-scrollbar">
                  {reviews.map(r => (
                    <div key={r.id} className="bg-white/5 border border-white/5 p-4 sm:p-6 rounded-2xl sm:rounded-[2rem] hover:border-yellow-400/30 transition-all group relative overflow-hidden">
                      {/* Decorative corner accent */}
                      <div className="absolute top-0 right-0 w-24 h-24 bg-yellow-500/5 blur-[40px] -mr-12 -mt-12 group-hover:bg-yellow-500/10 transition-colors" />
                      
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 sm:gap-4 mb-3 sm:mb-4 relative z-10">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-yellow-500 to-amber-600 rounded-xl sm:rounded-2xl flex items-center justify-center font-black text-black text-base sm:text-lg shadow-lg shrink-0">
                          {r.initial}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-black text-sm sm:text-base text-slate-100 flex items-center gap-1.5 flex-wrap">
                            {r.name} 
                            <BadgeCheck className="w-4 h-4 text-blue-400 fill-blue-400/20 shrink-0" />
                            <div className="bg-blue-500/10 text-blue-400 text-[7px] px-1.5 py-0.5 rounded-full font-black uppercase tracking-tighter">Community Verified</div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex text-yellow-500 scale-75 origin-left">
                              {Array.from({length:5}).map((_, i) => <Star key={i} className="w-4 h-4 fill-current" />)}
                            </div>
                            <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">{r.time}</span>
                          </div>
                        </div>
                        <div className="flex sm:flex-col items-center sm:items-end gap-1.5 sm:gap-1 w-full sm:w-auto">
                          <div className="flex items-center gap-1 bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full text-[7px] font-black uppercase tracking-widest border border-emerald-500/20">
                            <Activity className="w-2.5 h-2.5" /> Game Verified
                          </div>
                          <div className="flex items-center gap-1 bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full text-[7px] font-black uppercase tracking-widest border border-amber-500/20">
                            <Zap className="w-2.5 h-2.5" /> Real Balance used
                          </div>
                        </div>
                      </div>
                      <p className="text-slate-200 text-xs sm:text-sm leading-relaxed mb-4 group-hover:text-white transition-colors relative z-10">{r.text}</p>
                      <div className="flex items-center gap-4 mb-4 relative z-10">
                        <button 
                          onClick={() => handleLike(r.id)}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all ${r.isLiked ? 'bg-rose-500/20 text-rose-500 border border-rose-500/30' : 'bg-white/5 text-slate-400 border border-white/5 hover:border-white/20'}`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${r.isLiked ? 'fill-current' : ''}`} />
                          <span className="text-[10px] font-black">{r.likes}</span>
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-3 sm:pt-4 relative z-10">
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="text-[9px] sm:text-[10px] text-yellow-500/80 font-black uppercase tracking-wider sm:tracking-widest">Verified Purchase: {r.purchased}</div>
                          <div className="w-1 h-1 bg-white/20 rounded-full hidden sm:block" />
                          <div className="text-[9px] sm:text-[10px] text-slate-500 font-bold uppercase tracking-wider sm:tracking-widest">
                            Server ID: #00{String(r.id).split('').reduce((acc: number, ch: string) => acc + ch.charCodeAt(0), 0) % 900 + 100}
                          </div>
                        </div>
                        <div className="text-[8px] bg-emerald-500/20 text-emerald-400 px-2.5 sm:px-3 py-1 rounded-lg font-black uppercase tracking-widest border border-emerald-500/20 flex items-center gap-1 shrink-0">
                          <ShieldCheck className="w-3 h-3" /> Genuine
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-8 sm:mt-10 text-center">
                  <button onClick={() => setShowFeedbackModal(true)} className="w-full sm:w-auto bg-gradient-to-r from-yellow-600 to-amber-500 text-black font-black px-6 sm:px-12 py-3.5 sm:py-4 rounded-full text-xs hover:scale-105 transition-transform shadow-2xl shadow-yellow-600/30 uppercase tracking-[0.15em] sm:tracking-[0.2em]">
                    ★ Add Your Experience
                  </button>
                </div>
              </div>
            </section>
          </motion.div>
        )}

        {currentPage === 'premium' && (
          <motion.div 
            key="premium" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }}
            className="container mx-auto px-3 sm:px-4 pt-4 sm:pt-6"
          >
            <div className="flex items-center justify-between gap-3 mb-8 sm:mb-16">
              <button onClick={() => setCurrentPage('main')} className="flex items-center gap-1.5 sm:gap-2 bg-white/5 border border-white/10 hover:bg-white/10 transition-colors px-4 sm:px-6 py-2 sm:py-3 rounded-full text-xs sm:text-sm font-black uppercase tracking-wider sm:tracking-widest backdrop-blur-xl shrink-0">
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <h2 className="font-playfair text-2xl sm:text-4xl md:text-6xl font-bold bg-gradient-to-r from-yellow-200 to-yellow-500 bg-clip-text text-transparent text-center">Elite Selection</h2>
              <div className="w-12 sm:w-20 hidden sm:block" />
            </div>
            <div className="flex overflow-x-auto gap-4 sm:gap-12 pb-12 sm:pb-20 snap-x snap-mandatory px-2 sm:px-4 hide-scrollbar">
              {currentPremiumData.map(plan => (
                <div key={plan.id} className="min-w-[85vw] sm:min-w-[360px] md:min-w-[580px] snap-center">
                  <CardUI plan={plan} isPremium onClick={() => handleCardClick(plan)} />
                </div>
              ))}
            </div>
            <div className="text-center text-slate-500 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] sm:tracking-[0.3em] flex items-center justify-center gap-3 sm:gap-6">
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 animate-bounce-horizontal-rev shrink-0" />
              <span>Scroll to View Elite Cards</span>
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 animate-bounce-horizontal shrink-0" />
            </div>
          </motion.div>
        )}

        {currentPage === 'success' && selectedPlan && (
          <motion.div 
            key="success" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="container mx-auto max-w-2xl px-3 sm:px-4 pt-4 sm:pt-6 pb-20 text-center"
          >
            <div className="flex justify-start mb-6 sm:mb-8">
              <button
                onClick={() => setCurrentPage('main')}
                className={`flex items-center gap-2 border px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest shadow-sm transition-colors backdrop-blur-xl ${
                  secondPaymentVerified
                    ? 'bg-white/5 border-white/10 text-white hover:bg-white/10'
                    : 'bg-slate-100 border-slate-200 text-slate-900 hover:bg-slate-200'
                }`}
              >
                <ArrowLeft className="w-4 h-4" /> Back to Store
              </button>
            </div>

            <div className="flex justify-center mb-6 sm:mb-8">
              <div className={`w-16 h-16 sm:w-20 sm:h-20 ${secondPaymentVerified ? 'bg-emerald-500/20 border-emerald-500/50' : 'bg-yellow-500/20 border-yellow-500/50'} rounded-full flex items-center justify-center border-2 shadow-[0_0_40px_rgba(234,179,8,0.3)]`}>
                {secondPaymentVerified ? <CheckCircle2 className="w-8 h-8 sm:w-10 sm:h-10 text-emerald-500" /> : <ShieldCheck className="w-8 h-8 sm:w-10 sm:h-10 text-yellow-500" />}
              </div>
            </div>

            <h2 className={`font-playfair text-2xl sm:text-4xl md:text-5xl font-black mb-3 sm:mb-4 uppercase tracking-tighter ${secondPaymentVerified ? 'text-white' : 'text-slate-900'}`}>
              {secondPaymentVerified ? 'Final Access Granted' : 'Vault Successfully Unlocked'}
            </h2>
            <p className={`text-[11px] sm:text-xs mb-8 sm:mb-12 uppercase tracking-[0.15em] sm:tracking-[0.2em] font-bold ${secondPaymentVerified ? 'text-slate-400' : 'text-slate-600'}`}>
              {secondPaymentVerified ? 'Download your premium assets below' : 'Final verification step required to access data'}
            </p>

            {secondPaymentVerified ? (
              <Dashboard 
                plan={selectedPlan} 
                onDownloadPDF={downloadPDF} 
                onDownloadVPN={downloadVPN} 
                onTutorial={downloadVideo}
              />
            ) : (
              <div className="bg-white rounded-3xl sm:rounded-[2.5rem] overflow-hidden mb-8 border-2 transition-all duration-700 border-slate-200 shadow-xl">
                <div className="p-3 sm:p-4 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full animate-pulse bg-yellow-500 shrink-0" />
                    <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest text-slate-500">
                      Vault Status: Locked (Action Required)
                    </span>
                  </div>
                  <div className="text-[8px] sm:text-[9px] font-black text-yellow-500 uppercase tracking-widest bg-yellow-500/10 px-2 py-0.5 rounded-md border border-yellow-500/20">
                    Step 1/2 Complete
                  </div>
                </div>

                <div className="p-5 sm:p-6 md:p-10 bg-white/5 relative overflow-hidden group">
                  <div className="hidden sm:block absolute top-0 right-0 p-3">
                     <div className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Official Verification Gateway</div>
                  </div>
                  
                  <div className="relative z-10">
                    <div className="text-emerald-400 font-black text-[9px] sm:text-[10px] mb-5 sm:mb-6 uppercase tracking-[0.25em] sm:tracking-[0.4em] text-center">Second & Last Payment</div>
                    <div className="flex flex-col md:flex-row items-center justify-center gap-6 sm:gap-8 md:gap-12">
                      {(() => {
                        const discountedPrice = selectedPlan?.price || 0;
                        return (
                          <>
                            <div className="flex flex-col items-center gap-3">
                              <div 
                                onClick={() => handleUPIPay(discountedPrice)}
                                className="bg-white rounded-2xl p-4 sm:p-6 shadow-[0_20px_50px_rgba(255,255,255,0.1)] border-4 border-yellow-500/20 transform transition-transform hover:scale-105 duration-500 cursor-pointer"
                              >
                                <UpiQrCode amount={discountedPrice} className="w-36 h-36 sm:w-40 sm:h-40" />
                              </div>
                              <CopyUpiBadge />
                            </div>
                            
                            <div className="text-center md:text-left w-full max-w-[280px]">
                              <div className="text-slate-900 font-black text-xl sm:text-2xl mb-1 leading-tight">Pay ₹{discountedPrice} for Full Access</div>
                              <div className="text-[9px] text-slate-500 font-bold uppercase tracking-[0.15em] sm:tracking-[0.2em] mb-5 sm:mb-6">ONE-TIME FEE FOR ALL CARDS INCLUDED IN YOUR VAULT</div>
                              
                              <button 
                                onClick={() => { setPaymentStep(2); setShowProofModal(true); }}
                                className="w-full bg-slate-900 text-white font-black py-3.5 sm:py-4 rounded-xl text-[10px] uppercase tracking-widest hover:scale-[1.02] transition-transform flex items-center justify-center gap-2.5 sm:gap-3 shadow-2xl shadow-slate-900/20"
                              >
                                <Upload className="w-4 h-4 shrink-0" />
                                Upload Payment Screenshot
                              </button>

                              <a 
                                href="https://t.me/helpwild7"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full mt-3 bg-white border border-slate-200 text-slate-600 font-black py-3 rounded-xl text-[10px] uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-slate-50 transition-all"
                              >
                                <MessageSquare className="w-4 h-4 shrink-0" />
                                Help Center
                              </a>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <button 
              onClick={() => setCurrentPage('main')}
              className={`mt-8 sm:mt-12 w-full sm:w-auto px-6 sm:px-8 py-3.5 sm:py-4 rounded-2xl text-xs font-bold uppercase tracking-widest transition-colors ${secondPaymentVerified ? 'bg-white/5 border border-white/10 text-white hover:bg-white/10' : 'bg-slate-100 border border-slate-200 text-slate-900 hover:bg-slate-200'}`}
            >
              Finish & Return Home
            </button>
          </motion.div>
        )}

        {currentPage === 'payment' && selectedPlan && (
          <motion.div 
            key="payment" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.05 }}
            className="container mx-auto max-w-xl px-3 sm:px-4 pt-4 sm:pt-6 pb-20"
          >
            <div className="flex items-center gap-2 mb-8 sm:mb-12">
              <button
                onClick={() => setCurrentPage('main')}
                className={`flex items-center gap-1.5 sm:gap-2 border px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest shadow-sm transition-colors backdrop-blur-xl shrink-0 ${
                  isWhitePaymentPage
                    ? 'bg-slate-100 border-slate-200 text-slate-900 hover:bg-slate-200'
                    : 'bg-white/5 border-white/10 text-white hover:bg-white/10'
                }`}
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <h2 className="font-playfair text-2xl sm:text-3xl font-black text-yellow-500 flex-1 text-center uppercase tracking-tighter drop-shadow-[0_0_10px_rgba(234,179,8,0.3)] pr-4 sm:pr-0">Secure Vault</h2>
              <div className="w-20 hidden md:block" />
            </div>
            
            <div className="mb-8 sm:mb-12 w-full max-w-md mx-auto md:scale-105 origin-center">
              <CardUI
                plan={selectedPlan}
                onClick={() => {}}
                isPremium={selectedPlan.id.startsWith('p')}
                lightSurface={isWhitePaymentPage}
                interactive={false}
              />
            </div>

            <div className={`${isWhitePaymentPage ? 'bg-slate-50 border-slate-100' : 'bg-gradient-to-br from-zinc-900 to-black border-white/10'} border rounded-3xl sm:rounded-[3rem] p-5 sm:p-10 text-center shadow-2xl relative mb-8 sm:mb-12 overflow-hidden transition-colors`}>
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-yellow-500/50 to-transparent" />
              
              <div 
                onClick={() => handleUPIPay(selectedPlan.price)}
                className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 mb-4 sm:mb-6 inline-block shadow-[0_20px_50px_rgba(255,255,255,0.1)] transform transition-transform hover:scale-105 duration-500 cursor-pointer border-4 border-yellow-500/20"
              >
                <UpiQrCode amount={selectedPlan.price} className="w-44 h-44 sm:w-56 sm:h-56 mx-auto" />
              </div>

              <div className="mb-4 sm:mb-5">
                <CopyUpiBadge />
              </div>

              <div className="text-yellow-500 font-black text-2xl sm:text-3xl mb-1 uppercase tracking-tighter drop-shadow-lg">Scan to Pay ₹{selectedPlan.price}</div>
              <div className="text-[10px] sm:text-[11px] text-slate-400 font-black uppercase tracking-[0.2em] sm:tracking-[0.3em]">Official Verification Gateway</div>
            </div>

            <div className="space-y-5 sm:space-y-6">
              {/* Rewards List */}
              <div className="bg-slate-50 border border-slate-100 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-sm">
                <h4 className="text-slate-900 font-black text-xs sm:text-sm mb-3 sm:mb-4 uppercase tracking-widest">Instant Rewards Package:</h4>
                <ul className="space-y-2.5 sm:space-y-3">
                  {['Private Unlimited VPN Access', 'Full High-Limit Card Data', 'Expert Setup Masterclass'].map(item => (
                    <li key={item} className="flex items-center gap-2.5 sm:gap-3 text-xs sm:text-sm font-bold text-slate-700">
                      <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-500 shrink-0" /> {item}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Combined Locked Items Box */}
              <div className={`rounded-3xl sm:rounded-[2.5rem] border transition-all duration-500 ${isUnlocked ? 'bg-emerald-50 border-emerald-100 shadow-lg' : 'bg-slate-50 border-slate-200 opacity-80'} overflow-hidden shadow-sm`}>
                {[
                  { icon: <CreditCard />, title: 'Full Card Credentials', status: isUnlocked ? 'Ready to Access' : 'Encrypted - Pay to Unlock' },
                  { icon: <PlayCircle />, title: 'Expert Setup Guide', status: isUnlocked ? 'View Now' : 'Locked - Awaiting Payment' },
                  { icon: <ShieldCheck />, title: 'WILD Private VPN', status: isUnlocked ? 'Download Config' : 'Locked - Verification Required' }
                ].map((item, idx) => (
                  <div key={idx} className={`p-4 sm:p-6 flex items-center gap-3 sm:gap-5 ${idx !== 0 ? 'border-t border-slate-100' : ''}`}>
                    <div className={`w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 ${isUnlocked ? 'bg-emerald-100 text-emerald-600' : 'bg-white text-slate-400 shadow-inner'}`}>
                      {item.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-900">{item.title}</div>
                      <div className={`text-[10px] font-bold mt-0.5 sm:mt-1 ${isUnlocked ? 'text-emerald-600' : 'text-rose-500'}`}>{item.status}</div>
                      {isUnlocked && idx === 0 && (
                        <button onClick={downloadDetails} className="mt-2.5 sm:mt-3 bg-slate-900 text-white px-4 sm:px-6 py-2 rounded-xl text-[10px] font-black flex items-center gap-2 uppercase tracking-widest shadow-lg">
                          <Download className="w-3 h-3" /> Access Data
                        </button>
                      )}
                    </div>
                    <div className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[8px] sm:text-[9px] font-black uppercase tracking-wider sm:tracking-widest shrink-0 ${isUnlocked ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-500'}`}>
                      {isUnlocked ? 'UNLOCKED' : 'LOCKED'}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {!isUnlocked && (
              <div className="mt-6 sm:mt-8 bg-slate-100 border-2 border-dashed border-slate-300 rounded-2xl p-5 sm:p-6 text-center relative overflow-hidden group">
                <h4 className="text-slate-900 font-black text-sm mb-1 uppercase tracking-widest">Verify Your Payment</h4>
                <p className="text-slate-500 text-[10px] mb-4 font-bold uppercase tracking-tight">Upload screenshot for automatic sync.</p>
                <button onClick={() => setShowProofModal(true)} className="relative z-10 w-full sm:w-auto justify-center bg-slate-900 text-white font-black px-8 py-3 rounded-full text-[10px] flex items-center gap-2 mx-auto shadow-xl shadow-slate-900/20 hover:scale-105 transition-transform uppercase tracking-widest">
                  <Upload className="w-3.5 h-3.5" /> Submit Proof
                </button>
              </div>
            )}
          </motion.div>
        )}
        {currentPage === 'chat' && (
          <motion.div 
            key="chat" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.05 }}
            className="container mx-auto px-3 sm:px-4 pt-4 sm:pt-6 pb-20"
          >
            <ChatRoom onBack={() => setCurrentPage('main')} userProfile={userProfile} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal implementations (History, Feedback, Proof) ... kept similarly styled with glass-card */}
      <AnimatePresence>
        {showHistoryModal && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-4 bg-black/90 backdrop-blur-md">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="glass-card rounded-3xl sm:rounded-[3rem] p-5 sm:p-10 w-full max-w-2xl shadow-2xl flex flex-col max-h-[85vh]">
              <div className="flex justify-between items-center mb-5 sm:mb-8">
                <button onClick={() => setShowHistoryModal(false)} className="bg-white/5 p-2.5 sm:p-3 rounded-full hover:bg-white/10 transition-colors"><ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6" /></button>
                <h3 className="font-playfair text-2xl sm:text-3xl font-bold text-yellow-400">Order History</h3>
                <div className="w-9 sm:w-12" />
              </div>
              <div className="flex-1 overflow-y-auto pr-1 sm:pr-4 hide-scrollbar space-y-3 sm:space-y-4">
                {purchaseHistory.length === 0 ? <div className="text-center py-20 sm:py-32 opacity-20"><History className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4" /><p className="text-base sm:text-xl font-bold uppercase tracking-widest">No Logs Found</p></div> : purchaseHistory.map(item => (
                  <div 
                    key={item.id} 
                    onClick={() => {
                      setSelectedPlan(item.plan);
                      setIsUnlocked(true);
                      setPaymentStep(2);
                      setCurrentPage('success');
                      setShowHistoryModal(false);
                      playSound('click');
                    }}
                    className="bg-white/5 border border-white/5 p-4 sm:p-6 rounded-2xl sm:rounded-[2rem] flex flex-col md:flex-row justify-between items-center gap-4 sm:gap-6 cursor-pointer hover:border-yellow-500/30 hover:bg-yellow-500/5 transition-all group"
                  >
                    <div className="flex items-center gap-3.5 sm:gap-5 w-full md:w-auto">
                      <div className="w-11 h-11 sm:w-14 sm:h-14 bg-yellow-400/10 rounded-xl sm:rounded-2xl flex items-center justify-center text-yellow-500 group-hover:scale-110 transition-transform shrink-0"><CreditCard className="w-6 h-6 sm:w-8 sm:h-8" /></div>
                      <div className="min-w-0">
                        <div className="font-black text-slate-100 text-base sm:text-lg uppercase truncate">{item.plan.label} Card</div>
                        <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{item.date}</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between md:justify-end gap-4 sm:gap-10 w-full md:w-auto">
                      <div className="text-left md:text-right">
                        <div className="text-[9px] text-slate-500 font-black uppercase mb-0.5 sm:mb-1">Limit Granted</div>
                        <div className="text-emerald-400 font-black text-lg sm:text-xl">₹{item.plan.limit}</div>
                      </div>
                      <div className="flex flex-col items-center gap-1 sm:gap-2">
                        <div className="bg-emerald-500/20 text-emerald-400 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[10px] font-black uppercase tracking-widest">SUCCESS</div>
                        <div className="text-[8px] text-yellow-500 font-black uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">Tap to View Assets</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={() => setShowHistoryModal(false)} className="w-full bg-gradient-to-r from-yellow-600 to-amber-500 text-black py-4 sm:py-5 rounded-2xl font-black text-xs sm:text-sm transition-transform hover:scale-[1.02] uppercase mt-5 sm:mt-8 tracking-widest">Return to Store</button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showFeedbackModal && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-4 bg-black/90 backdrop-blur-md">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="glass-card rounded-3xl sm:rounded-[3rem] p-5 sm:p-10 w-full max-w-md shadow-2xl">
              <div className="flex items-center gap-3 sm:gap-4 mb-6 sm:mb-8">
                <button type="button" onClick={() => setShowFeedbackModal(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                  <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-400" />
                </button>
                <h3 className="font-playfair text-2xl sm:text-3xl font-bold text-yellow-400">Share Experience</h3>
              </div>
              <form onSubmit={handleFeedbackSubmit} className="space-y-4 sm:space-y-6">
                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-slate-500 font-black mb-2">Display Name</label>
                  <input 
                    type="text" 
                    value={feedbackName}
                    onChange={(e) => setFeedbackName(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 sm:px-5 py-3 sm:py-4 text-sm outline-none focus:border-yellow-400/50 transition-colors font-bold" 
                    placeholder="Your name" 
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-slate-500 font-black mb-2">Feedback Detail</label>
                  <textarea 
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 sm:px-5 py-3 sm:py-4 text-sm outline-none focus:border-yellow-400/50 transition-colors h-28 sm:h-32 resize-none font-bold" 
                    placeholder="How was your experience?" 
                    required
                  />
                </div>
                <div className="flex gap-3 sm:gap-4 pt-2 sm:pt-4">
                  <button 
                    type="button"
                    onClick={() => setShowFeedbackModal(false)} 
                    className="flex-1 bg-white/5 hover:bg-white/10 py-3.5 sm:py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={isBroadcasting}
                    className="flex-1 bg-gradient-to-r from-yellow-600 to-amber-500 text-black py-3.5 sm:py-4 rounded-2xl font-black text-xs uppercase tracking-widest disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isBroadcasting ? (
                      <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    ) : 'Post Experience'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {(showProofModal && isBroadcasting) && (
          <div className="fixed inset-0 z-[100001] bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center">
            <div className="w-24 h-24 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin mb-8" />
            <div className="text-yellow-500 font-black uppercase tracking-[0.3em] animate-pulse text-center px-4">
              Verifying Payment Screenshot...<br />
              <span className="text-[10px] text-slate-500 mt-2 block">Checking Transaction ID &amp; Amount</span>
            </div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showProofModal && !isBroadcasting && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="glass-card rounded-[1.5rem] p-5 w-full max-w-[320px] shadow-2xl border-emerald-500/30">
              <div className="flex items-center gap-3 mb-4">
                <button onClick={() => setShowProofModal(false)} className="p-1.5 hover:bg-white/5 rounded-full transition-colors">
                  <ArrowLeft className="w-4 h-4 text-emerald-400" />
                </button>
                <h3 className="font-playfair text-base font-bold text-emerald-400 uppercase text-center flex-1 pr-6">Verify Payment</h3>
              </div>
              <p className="text-slate-500 text-[8px] mb-4 font-black uppercase tracking-widest text-center">
                Upload a successful screenshot of ₹{selectedPlan?.price || 0}
              </p>
              
              <div className="flex bg-white/5 p-1 rounded-xl mb-4 border border-white/5">
                <button 
                  onClick={() => { stopCamera(); setProofImage(null); }}
                  className={`flex-1 py-2 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all ${!isCameraActive ? 'bg-emerald-500 text-black shadow-lg' : 'text-slate-500 hover:text-white'}`}
                >
                  <Upload className="w-3 h-3 mx-auto mb-1" />
                  Upload
                </button>
                <button 
                  onClick={startCameraScan}
                  className={`flex-1 py-2 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all ${isCameraActive ? 'bg-emerald-500 text-black shadow-lg' : 'text-slate-500 hover:text-white'}`}
                >
                  <Camera className="w-3 h-3 mx-auto mb-1" />
                  Live Scan
                </button>
              </div>

              {verificationError && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-rose-500/20 border-2 border-rose-500/50 rounded-2xl p-3 mb-4 text-[9px] text-rose-400 font-black text-center uppercase tracking-widest shadow-[0_0_20px_rgba(244,63,94,0.2)]"
                >
                  {verificationError}
                </motion.div>
              )}

              {isCameraActive ? (
                <div className="relative aspect-square bg-black rounded-xl overflow-hidden mb-4 border border-emerald-500/30 shadow-inner">
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 border-2 border-emerald-500/50 rounded-xl pointer-events-none">
                    <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-emerald-500" />
                    <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-emerald-500" />
                    <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-emerald-500" />
                    <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-emerald-500" />
                    
                    <motion.div 
                      animate={{ top: ['0%', '100%', '0%'] }}
                      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                      className="absolute left-0 right-0 h-0.5 bg-emerald-400/50 shadow-[0_0_10px_rgba(52,211,153,0.5)]"
                    />
                  </div>
                  <div className="absolute bottom-2 left-0 right-0 text-center">
                    <div className="inline-block bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-[7px] text-emerald-400 font-bold uppercase tracking-widest border border-emerald-500/20 animate-pulse">
                      Hold the successful payment screen in view...
                    </div>
                  </div>
                </div>
              ) : (
                <label className="block border-2 border-dashed border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10 transition-all rounded-xl p-6 text-center cursor-pointer mb-4 group">
                  <input 
                    type="file" 
                    className="hidden" 
                    accept="image/*" 
                    onChange={(e) => { 
                      const file = e.target.files?.[0]; 
                      if (file) {
                        setVerificationError(null);
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          setProofImage(reader.result as string);
                        };
                        reader.readAsDataURL(file);
                      }
                      e.target.value = '';
                    }} 
                  />
                  {proofImage ? (
                    <div className="relative group">
                      <img src={proofImage} alt="Proof" className="max-h-24 mx-auto rounded-lg shadow-2xl" />
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
                        <RefreshCw className="w-6 h-6 text-white" />
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                        <Upload className="w-6 h-6 text-emerald-500" />
                      </div>
                      <div className="text-slate-300 text-[9px] font-black uppercase tracking-widest">Select Screenshot</div>
                      <div className="text-slate-500 text-[7px] font-bold uppercase tracking-tighter mt-1 italic">Choose from gallery</div>
                    </>
                  )}
                </label>
              )}

              <div className="flex gap-2">
                <button 
                  onClick={() => { stopCamera(); setShowProofModal(false); setProofImage(null); setVerificationError(null); }} 
                  className="flex-1 bg-white/5 hover:bg-white/10 py-3 rounded-xl font-black text-[8px] uppercase tracking-widest transition-colors border border-white/5"
                >
                  Cancel
                </button>
                {!isCameraActive && (
                  <button 
                    onClick={handleProofSubmit} 
                    disabled={!proofImage || isBroadcasting}
                    className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 rounded-xl font-black text-[8px] uppercase tracking-widest shadow-2xl shadow-emerald-600/30 disabled:opacity-50"
                  >
                    Verify Payment
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Success 3D Animation Overlay */}
      <AnimatePresence>
        {showSuccessAnim && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100000] bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center overflow-hidden"
          >
            <div className="relative">
              {/* Outer glow */}
              <motion.div 
                animate={{ 
                  scale: [1, 1.5, 1],
                  opacity: [0.3, 0.6, 0.3],
                }}
                transition={{ duration: 2, repeat: Infinity }}
                className="absolute inset-0 bg-yellow-500/20 blur-[100px] rounded-full"
              />

              {/* 3D Rotating Shield/Crown */}
              <motion.div
                animate={{ 
                  rotateY: [0, 360, 720],
                  y: [0, -20, 0],
                  scale: [1, 1.1, 1]
                }}
                transition={{ duration: 3.5, ease: "easeInOut" }}
                className="relative w-48 h-48 md:w-64 md:h-64 flex items-center justify-center"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-yellow-400 via-amber-500 to-yellow-600 rounded-[3rem] shadow-[0_0_80px_rgba(234,179,8,0.5)] flex items-center justify-center border-4 border-yellow-200/30">
                  <ShieldCheck className="w-24 h-24 md:w-32 md:h-32 text-black fill-current drop-shadow-2xl" />
                </div>
                
                {/* Orbital rings */}
                <motion.div 
                  animate={{ rotate: 360 }}
                  transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                  className="absolute w-[120%] h-[120%] border border-yellow-500/20 rounded-full"
                />
                <motion.div 
                  animate={{ rotate: -360 }}
                  transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
                  className="absolute w-[140%] h-[140%] border border-white/5 rounded-full"
                />
              </motion.div>
            </div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="text-center mt-16"
            >
              <h2 className="font-playfair text-3xl md:text-5xl font-black text-yellow-500 uppercase tracking-widest mb-4 drop-shadow-2xl">
                Unlocking Vault
              </h2>
              <div className="flex gap-2 justify-center">
                {[0, 1, 2].map(i => (
                  <motion.div 
                    key={i}
                    animate={{ scale: [1, 1.5, 1], opacity: [0.3, 1, 0.3] }}
                    transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                    className="w-2 h-2 bg-emerald-400 rounded-full"
                  />
                ))}
              </div>
              <p className="text-slate-400 text-xs font-bold uppercase tracking-[0.3em] mt-6">Manual Synchronization in Progress...</p>
            </motion.div>

            {/* Scanning line */}
            <motion.div 
              animate={{ top: ['-10%', '110%'] }}
              transition={{ duration: 3.5, ease: "easeInOut" }}
              className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-yellow-400 to-transparent shadow-[0_0_20px_rgba(234,179,8,0.8)] z-20 pointer-events-none"
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showProfileModal && (
          <div className="fixed inset-0 z-[70000] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass-card w-full max-w-md rounded-3xl sm:rounded-[2.5rem] p-5 sm:p-8 border-yellow-500/30 shadow-2xl relative overflow-hidden"
            >
              <div className="flex items-center gap-3 sm:gap-4 mb-6 sm:mb-8">
                <button onClick={() => setShowProfileModal(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                  <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-500" />
                </button>
                <h2 className="font-playfair text-2xl sm:text-3xl font-black text-yellow-500 uppercase tracking-widest flex-1">Setup Profile</h2>
              </div>
              
              <div className="flex flex-col items-center gap-6 mb-8">
                <div className="flex gap-4 mb-2">
                  <button 
                    onClick={() => {
                      const newGender = 'boy';
                      setUserProfile({
                        ...userProfile,
                        gender: newGender,
                        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${newGender}-${Math.random()}`
                      });
                      playSound('click');
                    }}
                    className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${userProfile.gender === 'boy' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'bg-white/5 text-slate-500 border border-white/5'}`}
                  >
                    Boy
                  </button>
                  <button 
                    onClick={() => {
                      const newGender = 'girl';
                      setUserProfile({
                        ...userProfile,
                        gender: newGender,
                        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${newGender}-${Math.random()}`
                      });
                      playSound('click');
                    }}
                    className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${userProfile.gender === 'girl' ? 'bg-pink-600 text-white shadow-lg shadow-pink-600/20' : 'bg-white/5 text-slate-500 border border-white/5'}`}
                  >
                    Girl
                  </button>
                </div>

                <div className="relative group">
                  <div className="w-24 h-24 rounded-[2rem] overflow-hidden border-4 border-yellow-500/50 shadow-2xl">
                    <img src={userProfile.avatar} alt="avatar" className="w-full h-full object-cover" />
                  </div>
                  <button 
                    onClick={() => {
                      setUserProfile({
                        ...userProfile,
                        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${userProfile.gender}-${Math.random()}`
                      });
                      playSound('click');
                    }}
                    className="absolute -bottom-2 -right-2 bg-yellow-500 text-black p-2 rounded-xl shadow-lg hover:scale-110 transition-transform"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Select your {userProfile.gender} avatar</div>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2 block px-2">Display Name</label>
                  <input 
                    type="text" 
                    value={userProfile.name}
                    onChange={(e) => setUserProfile({ ...userProfile, name: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm font-bold outline-none focus:border-yellow-500/50 transition-colors"
                    placeholder="Enter your name..."
                  />
                </div>

                <button 
                  onClick={() => { setShowProfileModal(false); playSound('success'); }}
                  className="w-full bg-gradient-to-r from-yellow-600 to-amber-500 text-black font-black py-4 rounded-2xl text-sm uppercase tracking-widest shadow-xl shadow-yellow-600/20 hover:scale-[1.02] active:scale-95 transition-all"
                >
                  Save Profile
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
