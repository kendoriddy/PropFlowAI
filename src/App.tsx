import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Bell,
  Building2,
  Check,
  ChevronRight,
  Clipboard,
  Copy,
  Eye,
  FileText,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  Mail,
  MapPin,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Paperclip,
  Percent,
  Phone,
  Plus,
  Send,
  Settings2,
  Sparkles,
  Trash2,
  Upload,
  Video,
  Wallet,
  X,
  Zap,
} from "lucide-react";

/* ───────────────────────── Types ───────────────────────── */

type NavSection = "ingestion" | "intake" | "listings" | "pipeline";

type FieldType = "text" | "number" | "date" | "select";

type FormField = {
  id: string;
  label: string;
  type: FieldType;
  required: boolean;
  options?: string[];
  deletable: boolean;
};

type PipelineStage = "new" | "qualification" | "high-intent" | "viewing";

type Lead = {
  id: string;
  name: string;
  phone: string;
  email: string;
  budget: string;
  timeline: string;
  location?: string;
  extras: Record<string, string>;
  stage: PipelineStage;
  createdAt: string;
  isNew?: boolean;
};

type MediaItem = {
  id: string;
  type: "image" | "video";
  name: string;
  color: string;
  emoji: string;
};

type ListingBundle = {
  id: string;
  caption: string;
  location: string;
  price: number;
  bedrooms?: number;
  media: MediaItem[];
  createdAt: string;
};

type MatchResult = {
  listing: ListingBundle;
  score: number;
  reasons: string[];
};

type Toast = {
  id: string;
  message: string;
  type: "success" | "info";
};

type Notification = {
  id: string;
  leadId: string;
  message: string;
  read: boolean;
  createdAt: string;
};

type FeedbackCategory = "idea" | "problem" | "question" | "other";

type FeedbackAttachment = {
  id: string;
  name: string;
  size: number;
  kind: string;
  previewUrl?: string;
};

type FeedbackEntry = {
  id: string;
  category: FeedbackCategory;
  message: string;
  attachments: FeedbackAttachment[];
  createdAt: string;
};

type GuideMessage = {
  id: string;
  role: "guide" | "user";
  text: string;
  steps?: string[];
  goTo?: { section: NavSection; label: string };
  openFeedback?: boolean;
};

/* ───────────────────────── Constants ───────────────────────── */

const AGENT_SLUG = "rideonone";
const TRACKING_EMAIL = `${AGENT_SLUG}.leads@propflowai.com`;
const FORM_URL = `propflow.ai/r/${AGENT_SLUG}`;
const GUIDE_SEEN_KEY = "propflow-guide-seen";
const MAX_ATTACHMENTS = 5;
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

const PIPELINE_COLUMNS: { id: PipelineStage; label: string; tint: string }[] = [
  {
    id: "new",
    label: "New buyers",
    tint: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  },
  {
    id: "qualification",
    label: "Checking details",
    tint: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  {
    id: "high-intent",
    label: "Ready to buy",
    tint: "bg-teal-500/15 text-teal-300 border-teal-500/30",
  },
  {
    id: "viewing",
    label: "Visit booked",
    tint: "bg-violet-500/15 text-violet-300 border-violet-500/30",
  },
];

const FIELD_TYPE_OPTIONS: { value: FieldType; label: string }[] = [
  { value: "text", label: "Short answer" },
  { value: "number", label: "Number" },
  { value: "date", label: "Date" },
  { value: "select", label: "Choose from a list" },
];

const FEEDBACK_CATEGORIES: { value: FeedbackCategory; label: string }[] = [
  { value: "idea", label: "I have an idea" },
  { value: "problem", label: "Something is not working" },
  { value: "question", label: "I have a question" },
  { value: "other", label: "Something else" },
];

const GALLERY_POOL: MediaItem[] = [
  {
    id: "g1",
    type: "image",
    name: "living-room.jpg",
    color: "from-teal-700 to-zinc-800",
    emoji: "🛋️",
  },
  {
    id: "g2",
    type: "image",
    name: "kitchen.jpg",
    color: "from-amber-700 to-zinc-900",
    emoji: "🍳",
  },
  {
    id: "g3",
    type: "video",
    name: "tour-walkthrough.mp4",
    color: "from-indigo-700 to-zinc-900",
    emoji: "🎥",
  },
  {
    id: "g4",
    type: "image",
    name: "exterior.jpg",
    color: "from-stone-600 to-zinc-800",
    emoji: "🏡",
  },
  {
    id: "g5",
    type: "image",
    name: "bedroom.jpg",
    color: "from-rose-800 to-zinc-900",
    emoji: "🛏️",
  },
  {
    id: "g6",
    type: "image",
    name: "pool-view.jpg",
    color: "from-cyan-800 to-zinc-800",
    emoji: "🏊",
  },
  {
    id: "g7",
    type: "video",
    name: "drone-aerial.mp4",
    color: "from-teal-800 to-zinc-900",
    emoji: "🚁",
  },
  {
    id: "g8",
    type: "image",
    name: "parking.jpg",
    color: "from-zinc-600 to-zinc-900",
    emoji: "🚗",
  },
];

const DEFAULT_FIELDS: FormField[] = [
  { id: "name", label: "Name", type: "text", required: true, deletable: false },
  {
    id: "phone",
    label: "Phone Number",
    type: "text",
    required: true,
    deletable: false,
  },
  {
    id: "email",
    label: "Email",
    type: "text",
    required: true,
    deletable: false,
  },
  {
    id: "budget",
    label: "Budget",
    type: "text",
    required: true,
    deletable: false,
  },
  {
    id: "timeline",
    label: "When they want to move",
    type: "select",
    required: true,
    deletable: false,
    options: ["Immediately", "1–3 months", "3–6 months", "6+ months"],
  },
];

const SEED_LISTINGS: ListingBundle[] = [
  {
    id: "lst-1",
    caption:
      "Luxury 3-Bedroom Apartment in Dubai Marina, $850,000 — fitted kitchen, balcony, 24-hour concierge",
    location: "Dubai Marina",
    price: 850000,
    bedrooms: 3,
    media: [GALLERY_POOL[0], GALLERY_POOL[1], GALLERY_POOL[2]],
    createdAt: "2026-07-08T10:00:00Z",
  },
  {
    id: "lst-2",
    caption:
      "Spacious 4-Bedroom Home in Austin Downtown, $625,000 — quiet street, dual parking",
    location: "Austin Downtown",
    price: 625000,
    bedrooms: 4,
    media: [GALLERY_POOL[3], GALLERY_POOL[7]],
    createdAt: "2026-07-09T14:30:00Z",
  },
  {
    id: "lst-3",
    caption:
      "Modern 2-Bedroom Flat in London Canary Wharf, $720,000 — river views, prepaid utilities",
    location: "London Canary Wharf",
    price: 720000,
    bedrooms: 2,
    media: [GALLERY_POOL[4], GALLERY_POOL[5]],
    createdAt: "2026-07-10T09:15:00Z",
  },
];

const SEED_LEADS: Lead[] = [
  {
    id: "lead-1",
    name: "Maya Chen",
    phone: "14155550123",
    email: "maya.chen@email.com",
    budget: "$800,000",
    timeline: "1–3 months",
    location: "Dubai",
    extras: {},
    stage: "new",
    createdAt: "2026-07-10T11:00:00Z",
  },
  {
    id: "lead-2",
    name: "James Okello",
    phone: "447700900123",
    email: "james.okello@email.com",
    budget: "$700,000",
    timeline: "Immediately",
    location: "London",
    extras: {},
    stage: "qualification",
    createdAt: "2026-07-09T16:45:00Z",
  },
];

const GREETING_TEMPLATE = `Hello! Welcome to RideOnOne Properties.

Thanks for your interest. To help me find the right home for you, please fill this short form:
https://${FORM_URL}

I will review what you need and send matching homes shortly.`;

const AWAY_TEMPLATE = `Hi there. I am currently away from my desk.

Please leave what you are looking for on this form and I will get back to you as soon as I can:
https://${FORM_URL}

— RideOnOne Properties | PropFlow AI`;

const GUIDE_CHIPS = [
  "Catch new buyer messages",
  "Post a home for sale",
  "See my buyers",
  "Change the buyer form",
  "Send feedback",
];

const WELCOME_GUIDE: GuideMessage = {
  id: "welcome",
  role: "guide",
  text: "Hello. I am your PropFlow guide. I help real estate agents save time — catch buyer messages, post homes, and match buyers to the right properties.\n\nYou do not need any special training. Tell me what you want to do, and I will walk you through it step by step.",
};

/* ───────────────────────── Helpers ───────────────────────── */

function uid(prefix = "id") {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function parseBudget(value: string): number {
  const cleaned = value.replace(/[$£€₦,\s]/g, "").toLowerCase();
  const match = cleaned.match(/([\d.]+)\s*(m|million|bn|b|billion|k)?/);
  if (!match) return 0;
  let num = parseFloat(match[1]);
  const unit = match[2];
  if (unit === "k") num *= 1_000;
  else if (unit === "m" || unit === "million") num *= 1_000_000;
  else if (unit === "bn" || unit === "b" || unit === "billion")
    num *= 1_000_000_000;
  return num;
}

function formatMoney(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function extractLocation(text: string): string {
  const locations = [
    "Dubai Marina",
    "Dubai",
    "Austin Downtown",
    "Austin",
    "Canary Wharf",
    "London",
    "Manhattan",
    "Singapore",
    "Toronto",
    "Miami",
    "Lisbon",
    "Nairobi",
  ];
  const found = locations.find((loc) =>
    text.toLowerCase().includes(loc.toLowerCase()),
  );
  return found ?? text.split(",")[0]?.trim() ?? "City not specified";
}

function scoreMatch(lead: Lead, listing: ListingBundle): MatchResult {
  let score = 20;
  const reasons: string[] = [];
  const budget = parseBudget(lead.budget);
  const leadLoc = (
    lead.location ||
    lead.extras["Preferred Location"] ||
    ""
  ).toLowerCase();
  const listingLoc = listing.location.toLowerCase();
  const caption = listing.caption.toLowerCase();

  if (budget > 0) {
    const ratio = listing.price / budget;
    if (ratio <= 1.05) {
      score += 45;
      reasons.push("Within budget");
    } else if (ratio <= 1.2) {
      score += 30;
      reasons.push("Slightly above budget");
    } else if (ratio <= 1.5) {
      score += 15;
      reasons.push("Above budget range");
    } else {
      score += 5;
      reasons.push("Outside budget");
    }
  }

  if (leadLoc) {
    if (
      listingLoc.includes(leadLoc) ||
      leadLoc.includes(listingLoc.split(" ")[0]) ||
      caption.includes(leadLoc)
    ) {
      score += 35;
      reasons.push(`Location match: ${listing.location}`);
    } else {
      score += 5;
      reasons.push("Different location");
    }
  } else {
    score += 15;
    reasons.push("No location preference set");
  }

  score = Math.min(98, Math.max(12, Math.round(score)));
  return { listing, score, reasons };
}

function getMatches(lead: Lead, listings: ListingBundle[]): MatchResult[] {
  return listings
    .map((listing) => scoreMatch(lead, listing))
    .sort((a, b) => b.score - a.score);
}

function waLink(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits}`;
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function replyToGuide(raw: string): Omit<GuideMessage, "id" | "role"> {
  const t = raw.toLowerCase();

  if (
    /(feedback|bug|broken|issue|complaint|suggest|report|not working)/.test(t)
  ) {
    return {
      text: "You can send us a note any time. Tell us what happened, and you can attach a screenshot or file so we can see it clearly.",
      steps: [
        "Click Send feedback at the top of the screen (or the button below).",
        "Choose why you are writing — idea, problem, or question.",
        "Write a short message in everyday words. No need for technical language.",
        "Optional: attach a photo, PDF, or document.",
        "Click Send. We will receive it.",
      ],
      openFeedback: true,
    };
  }

  if (
    /(lead|buyer message|email|whatsapp|forward|catch|inquiry|enquiry|new buyer)/.test(
      t,
    )
  ) {
    return {
      text: "This is how you catch new buyer messages automatically, so you do not miss anyone who contacts you.",
      steps: [
        "Open Catch new leads from the left menu.",
        "Copy your private tracking email and set your inbox to forward property-website emails to it.",
        "On the same page, write the WhatsApp greeting you want buyers to see. Your form link is already inside the message.",
        "When a buyer writes to you, they fill the form. Their name then appears under Your clients.",
      ],
      goTo: { section: "ingestion", label: "Take me to Catch new leads" },
    };
  }

  if (
    /(post|list|property|home|house|photo|caption|upload|listing|advertise)/.test(
      t,
    )
  ) {
    return {
      text: "Posting a home is like sharing photos in a chat: pick the pictures, write one description, and publish.",
      steps: [
        "Open Post properties from the left menu.",
        "Click Add photos & videos.",
        "Tap every photo or video that belongs to the same home.",
        "Write one description — include the area and the price, for example “3-bedroom in Dubai Marina, $850,000”.",
        "Click Publish. PropFlow can then match this home to buyers who can afford it.",
      ],
      goTo: { section: "listings", label: "Take me to Post properties" },
    };
  }

  if (
    /(client|pipeline|kanban|match|buyer list|who is interested|your clients|deals)/.test(
      t,
    )
  ) {
    return {
      text: "Your clients is a simple board of people who want a home. Each column is a stage, from first contact to a booked visit.",
      steps: [
        "Open Your clients from the left menu.",
        "Click a buyer’s name to see what they asked for.",
        "On the right, PropFlow shows homes that fit their budget and area, with a match score.",
        "Use Chat on WhatsApp to message them, or Send matches to share the best homes.",
        "Change their stage (for example to Visit booked) when they move forward.",
      ],
      goTo: { section: "pipeline", label: "Take me to Your clients" },
    };
  }

  if (/(form|question|intake|field|what buyers fill)/.test(t)) {
    return {
      text: "The buyer form is the short questionnaire people fill when they want a home. You choose the questions.",
      steps: [
        "Open Catch new leads to add or remove questions (for example Preferred area).",
        "Open Buyer form to see exactly what a buyer sees on their phone.",
        "Fill it in as a test and click Submit. A new buyer will appear under Your clients.",
      ],
      goTo: { section: "intake", label: "Take me to the buyer form" },
    };
  }

  if (
    /(help|start|how|what can|overview|explain|begin|lost|confused)/.test(t)
  ) {
    return {
      text: "Here is PropFlow in four simple jobs. Pick one, or type what you need in your own words.",
      steps: [
        "Catch new leads — collect buyer messages from email and WhatsApp.",
        "Buyer form — the questions buyers answer about budget and timing.",
        "Post properties — add photos and a description of a home.",
        "Your clients — see every buyer and which homes fit them.",
      ],
    };
  }

  return {
    text: "I did not quite catch that, but I can still help. Try one of these, or type it in your own words — for example “I want to add a house” or “show me my buyers”.",
    steps: [
      "Catch new buyer messages",
      "Post a home for sale",
      "See my buyers",
      "Change the buyer form",
      "Send feedback",
    ],
  };
}

/* ───────────────────────── UI Atoms ───────────────────────── */

function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: Toast[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-[min(100%-2rem,380px)] flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="toast-enter pointer-events-auto flex items-start gap-3 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 shadow-2xl"
        >
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-500/15 text-teal-400">
            <Check className="h-4 w-4" />
          </div>
          <p className="flex-1 text-sm leading-snug text-zinc-100">
            {toast.message}
          </p>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="rounded-md p-1 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

function SectionCard({
  title,
  subtitle,
  icon,
  children,
  action,
}: {
  title: string;
  subtitle?: string;
  icon: ReactNode;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="fade-up rounded-xl border border-zinc-800 bg-zinc-900">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 px-5 py-4 sm:px-6">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-500/10 text-teal-400">
            {icon}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-zinc-50">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 text-sm text-zinc-400">{subtitle}</p>
            )}
          </div>
        </div>
        {action}
      </div>
      <div className="px-5 py-5 sm:px-6">{children}</div>
    </section>
  );
}

function MatchBadge({ score }: { score: number }) {
  const tone =
    score >= 75
      ? "bg-teal-500/15 text-teal-300 border-teal-500/30"
      : score >= 50
        ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
        : "bg-zinc-800 text-zinc-300 border-zinc-700";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${tone}`}
    >
      <Percent className="h-3 w-3" />
      {score}% match
    </span>
  );
}

function BrandMark() {
  return (
    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-600 text-sm font-bold text-white">
      PF
    </div>
  );
}

function GuideBubble({
  message,
  onGo,
  onFeedback,
}: {
  message: GuideMessage;
  onGo?: (section: NavSection) => void;
  onFeedback?: () => void;
}) {
  const isGuide = message.role === "guide";
  return (
    <div className={`flex ${isGuide ? "justify-start" : "justify-end"}`}>
      <div
        className={`max-w-[92%] rounded-xl px-3.5 py-3 text-sm leading-relaxed ${
          isGuide
            ? "rounded-tl-md bg-zinc-800 text-zinc-100"
            : "rounded-tr-md bg-teal-600 text-white"
        }`}
      >
        <p className="whitespace-pre-wrap">{message.text}</p>
        {message.steps && message.steps.length > 0 && (
          <ol className="mt-3 list-decimal space-y-1.5 pl-4 text-zinc-200">
            {message.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        )}
        {message.goTo && onGo && (
          <button
            type="button"
            onClick={() => onGo(message.goTo!.section)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-500"
          >
            {message.goTo.label}
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        )}
        {message.openFeedback && onFeedback && (
          <button
            type="button"
            onClick={onFeedback}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-500"
          >
            Open feedback form
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

/* ───────────────────────── Main App ───────────────────────── */

export default function App() {
  const [section, setSection] = useState<NavSection>("ingestion");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [formFields, setFormFields] = useState<FormField[]>(DEFAULT_FIELDS);
  const [addingField, setAddingField] = useState(false);
  const [newFieldLabel, setNewFieldLabel] = useState("");
  const [newFieldType, setNewFieldType] = useState<FieldType>("text");
  const [newFieldOptions, setNewFieldOptions] = useState("Option 1, Option 2");

  const [greetingMsg, setGreetingMsg] = useState(GREETING_TEMPLATE);
  const [awayMsg, setAwayMsg] = useState(AWAY_TEMPLATE);

  const [intakeValues, setIntakeValues] = useState<Record<string, string>>({});
  const [showPhonePreview, setShowPhonePreview] = useState(true);

  const [listings, setListings] = useState<ListingBundle[]>(SEED_LISTINGS);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedGallery, setSelectedGallery] = useState<string[]>([]);
  const [draftCaption, setDraftCaption] = useState("");
  const [usedGalleryIds, setUsedGalleryIds] = useState<string[]>(
    SEED_LISTINGS.flatMap((l) => l.media.map((m) => m.id)),
  );

  const [leads, setLeads] = useState<Lead[]>(SEED_LEADS);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [highlightLeadId, setHighlightLeadId] = useState<string | null>(null);

  const [toasts, setToasts] = useState<Toast[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);

  const [guideOpen, setGuideOpen] = useState(false);
  const [guideWelcome, setGuideWelcome] = useState(false);
  const [guideMessages, setGuideMessages] = useState<GuideMessage[]>([
    WELCOME_GUIDE,
  ]);
  const [guideInput, setGuideInput] = useState("");
  const guideEndRef = useRef<HTMLDivElement>(null);

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackCategory, setFeedbackCategory] =
    useState<FeedbackCategory>("idea");
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [feedbackFiles, setFeedbackFiles] = useState<FeedbackAttachment[]>([]);
  const [feedbackDrag, setFeedbackDrag] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState<FeedbackEntry[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedLead = leads.find((l) => l.id === selectedLeadId) ?? null;
  const unreadCount = notifications.filter((n) => !n.read).length;

  const navItems: {
    id: NavSection;
    label: string;
    hint: string;
    icon: ReactNode;
    badge?: number;
  }[] = [
    {
      id: "ingestion",
      label: "Catch new leads",
      hint: "Collect buyer messages",
      icon: <Settings2 className="h-4 w-4" />,
    },
    {
      id: "intake",
      label: "Buyer form",
      hint: "What buyers fill in",
      icon: <Eye className="h-4 w-4" />,
    },
    {
      id: "listings",
      label: "Post properties",
      hint: "Add photos of a home",
      icon: <ImageIcon className="h-4 w-4" />,
    },
    {
      id: "pipeline",
      label: "Your clients",
      hint: "Buyers and matching homes",
      icon: <Layers className="h-4 w-4" />,
      badge: leads.filter((l) => l.isNew).length || undefined,
    },
  ];

  function pushToast(message: string, type: Toast["type"] = "success") {
    const id = uid("toast");
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }

  async function copyText(text: string, successMsg: string) {
    try {
      await navigator.clipboard.writeText(text);
      pushToast(successMsg);
    } catch {
      pushToast(successMsg);
    }
  }

  function dismissGuide() {
    setGuideOpen(false);
    setGuideWelcome(false);
    try {
      localStorage.setItem(GUIDE_SEEN_KEY, "1");
    } catch {
      /* ignore */
    }
  }

  function openGuide() {
    setGuideOpen(true);
    setGuideWelcome(false);
  }

  function sendGuide(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userMsg: GuideMessage = {
      id: uid("g"),
      role: "user",
      text: trimmed,
    };
    const reply = replyToGuide(trimmed);
    const guideMsg: GuideMessage = {
      id: uid("g"),
      role: "guide",
      ...reply,
    };
    setGuideMessages((prev) => [...prev, userMsg, guideMsg]);
    setGuideInput("");
  }

  function addFormField() {
    if (!newFieldLabel.trim()) return;
    const field: FormField = {
      id: uid("field"),
      label: newFieldLabel.trim(),
      type: newFieldType,
      required: false,
      deletable: true,
      options:
        newFieldType === "select"
          ? newFieldOptions
              .split(",")
              .map((o) => o.trim())
              .filter(Boolean)
          : undefined,
    };
    setFormFields((prev) => [...prev, field]);
    setNewFieldLabel("");
    setNewFieldType("text");
    setNewFieldOptions("Option 1, Option 2");
    setAddingField(false);
    pushToast(`Question “${field.label}” added to the buyer form`);
  }

  function deleteFormField(id: string) {
    setFormFields((prev) => prev.filter((f) => f.id !== id || !f.deletable));
  }

  function handleIntakeSubmit(e: FormEvent) {
    e.preventDefault();
    const name = intakeValues.name || "New buyer";
    const phone = intakeValues.phone || "10000000000";
    const email = intakeValues.email || "";
    const budget = intakeValues.budget || "$0";
    const timeline = intakeValues.timeline || "Not specified";
    const location =
      intakeValues["preferred-location"] ||
      intakeValues.location ||
      Object.entries(intakeValues).find(([k]) =>
        k.toLowerCase().includes("location"),
      )?.[1] ||
      "";

    const coreIds = new Set(["name", "phone", "email", "budget", "timeline"]);
    const extras: Record<string, string> = {};
    formFields.forEach((f) => {
      if (!coreIds.has(f.id) && intakeValues[f.id]) {
        extras[f.label] = intakeValues[f.id];
      }
    });

    const lead: Lead = {
      id: uid("lead"),
      name,
      phone,
      email,
      budget,
      timeline,
      location: location || undefined,
      extras,
      stage: "new",
      createdAt: new Date().toISOString(),
      isNew: true,
    };

    setLeads((prev) => [lead, ...prev]);
    setNotifications((prev) => [
      {
        id: uid("notif"),
        leadId: lead.id,
        message: `New buyer: ${name} filled in the form`,
        read: false,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    setIntakeValues({});
    pushToast(
      "Form sent. This buyer is now on Your clients, and matching has started.",
    );
    setSection("pipeline");
    setSelectedLeadId(lead.id);
    setHighlightLeadId(lead.id);
    window.setTimeout(() => setHighlightLeadId(null), 3500);
  }

  function toggleGalleryItem(id: string) {
    setSelectedGallery((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function publishListing() {
    if (selectedGallery.length === 0 || !draftCaption.trim()) return;
    const media = GALLERY_POOL.filter((g) => selectedGallery.includes(g.id));
    const location = extractLocation(draftCaption);
    const priceMatch = draftCaption.match(/[$£€]\s?[\d,]+/);
    const price = priceMatch ? parseBudget(priceMatch[0]) : 0;
    const bedMatch = draftCaption.match(/(\d)[\s-]*(bed|bedroom)/i);

    const listing: ListingBundle = {
      id: uid("lst"),
      caption: draftCaption.trim(),
      location,
      price: price || 250000,
      bedrooms: bedMatch ? Number(bedMatch[1]) : undefined,
      media,
      createdAt: new Date().toISOString(),
    };

    setListings((prev) => [listing, ...prev]);
    setUsedGalleryIds((prev) => [...prev, ...selectedGallery]);
    setSelectedGallery([]);
    setDraftCaption("");
    setPickerOpen(false);
    pushToast("Home published — it can now be matched to buyers");
  }

  function openNotification(notif: Notification) {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n)),
    );
    setNotifOpen(false);
    setSection("pipeline");
    setSelectedLeadId(notif.leadId);
    setHighlightLeadId(notif.leadId);
    setLeads((prev) =>
      prev.map((l) => (l.id === notif.leadId ? { ...l, isNew: false } : l)),
    );
    window.setTimeout(() => setHighlightLeadId(null), 3500);
  }

  function moveLead(leadId: string, stage: PipelineStage) {
    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, stage, isNew: false } : l)),
    );
  }

  function sendMatchesToWhatsApp(lead: Lead) {
    const matches = getMatches(lead, listings).slice(0, 3);
    const template = [
      `Hi ${lead.name.split(" ")[0]}!`,
      `Based on your budget (${lead.budget}) and what you asked for, here are homes that fit:`,
      "",
      ...matches.map(
        (m, i) =>
          `${i + 1}. ${m.listing.caption.split(",")[0]} — ${formatMoney(m.listing.price)} (${m.score}% match)`,
      ),
      "",
      "Shall I book a visit?",
    ].join("\n");

    copyText(
      template,
      "Message copied. Opening WhatsApp so you can paste and send it.",
    );
    window.open(waLink(lead.phone), "_blank", "noopener,noreferrer");
  }

  function addAttachments(fileList: FileList | File[]) {
    const incoming = Array.from(fileList);
    const next: FeedbackAttachment[] = [];
    for (const file of incoming) {
      if (feedbackFiles.length + next.length >= MAX_ATTACHMENTS) {
        pushToast(`You can attach up to ${MAX_ATTACHMENTS} files`);
        break;
      }
      if (file.size > MAX_ATTACHMENT_BYTES) {
        pushToast(`${file.name} is larger than 10 MB`);
        continue;
      }
      const attachment: FeedbackAttachment = {
        id: uid("file"),
        name: file.name,
        size: file.size,
        kind: file.type || "file",
        previewUrl: file.type.startsWith("image/")
          ? URL.createObjectURL(file)
          : undefined,
      };
      next.push(attachment);
    }
    if (next.length) setFeedbackFiles((prev) => [...prev, ...next]);
  }

  function removeAttachment(id: string) {
    setFeedbackFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((f) => f.id !== id);
    });
  }

  function resetFeedback() {
    feedbackFiles.forEach((f) => {
      if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
    });
    setFeedbackCategory("idea");
    setFeedbackMessage("");
    setFeedbackFiles([]);
    setFeedbackDrag(false);
  }

  function submitFeedback(e: FormEvent) {
    e.preventDefault();
    if (!feedbackMessage.trim()) return;
    const entry: FeedbackEntry = {
      id: uid("fb"),
      category: feedbackCategory,
      message: feedbackMessage.trim(),
      attachments: feedbackFiles,
      createdAt: new Date().toISOString(),
    };
    setFeedbackSent((prev) => [entry, ...prev]);
    setFeedbackOpen(false);
    setFeedbackCategory("idea");
    setFeedbackMessage("");
    setFeedbackFiles([]);
    pushToast(
      entry.attachments.length
        ? `Thanks — your note and ${entry.attachments.length} file${entry.attachments.length === 1 ? "" : "s"} were sent.`
        : "Thanks — your feedback was sent.",
    );
  }

  function onDropzoneDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setFeedbackDrag(false);
    if (e.dataTransfer.files.length) addAttachments(e.dataTransfer.files);
  }

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileNavOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    try {
      if (!localStorage.getItem(GUIDE_SEEN_KEY)) {
        setGuideOpen(true);
        setGuideWelcome(true);
      }
    } catch {
      setGuideOpen(true);
      setGuideWelcome(true);
    }
  }, []);

  useEffect(() => {
    guideEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [guideMessages, guideOpen]);

  const availableGallery = useMemo(
    () =>
      GALLERY_POOL.filter(
        (g) => !usedGalleryIds.includes(g.id) || selectedGallery.includes(g.id),
      ),
    [usedGalleryIds, selectedGallery],
  );

  /* ───────── Section Renderers ───────── */

  function renderIngestion() {
    return (
      <div className="space-y-6">
        <p className="max-w-2xl text-sm leading-relaxed text-zinc-400">
          This page is for collecting new buyers. Copy your private email so
          website inquiries land here, choose the questions buyers answer, and
          write the WhatsApp messages they see first.
        </p>
        <SectionCard
          title="Your private lead email"
          subtitle="Forward emails from property websites to this address. New buyers then appear under Your clients."
          icon={<Mail className="h-5 w-5" />}
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
            <div className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                Copy this email
              </p>
              <p className="mt-1 font-mono text-sm text-teal-300 sm:text-base">
                {TRACKING_EMAIL}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                copyText(
                  TRACKING_EMAIL,
                  "Email address copied. You can paste it in Gmail or Outlook.",
                )
              }
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-teal-500"
            >
              <Clipboard className="h-4 w-4" />
              Copy email
            </button>
          </div>

          <ol className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              {
                step: "1",
                title: "Copy the email",
                desc: "Use the button above. This address is only for you.",
              },
              {
                step: "2",
                title: "Forward website emails",
                desc: "In Gmail or Outlook, auto-forward alerts from the property websites you already use.",
              },
              {
                step: "3",
                title: "Buyers appear here",
                desc: "New inquiries show up under Your clients, in New buyers.",
              },
            ].map((item) => (
              <li
                key={item.step}
                className="rounded-lg border border-zinc-800 bg-zinc-950 p-4"
              >
                <div className="mb-2 flex h-7 w-7 items-center justify-center rounded-full bg-teal-500/15 text-xs font-bold text-teal-300">
                  {item.step}
                </div>
                <p className="font-medium text-zinc-50">{item.title}</p>
                <p className="mt-1 text-sm text-zinc-400">{item.desc}</p>
              </li>
            ))}
          </ol>
        </SectionCard>

        <SectionCard
          title="Questions on the buyer form"
          subtitle="These are the questions a buyer answers. Keep them short and clear."
          icon={<Layers className="h-5 w-5" />}
          action={
            !addingField ? (
              <button
                type="button"
                onClick={() => setAddingField(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm font-medium text-zinc-200 transition hover:border-teal-500/40 hover:text-teal-300"
              >
                <Plus className="h-4 w-4" />
                Add a question
              </button>
            ) : null
          }
        >
          <ul className="space-y-2">
            {formFields.map((field) => (
              <li
                key={field.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-zinc-100">
                    {field.label}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {
                      FIELD_TYPE_OPTIONS.find((o) => o.value === field.type)
                        ?.label
                    }
                    {field.required ? " · Always asked" : " · Optional"}
                    {field.options ? ` · ${field.options.join(", ")}` : ""}
                  </p>
                </div>
                {field.deletable ? (
                  <button
                    type="button"
                    onClick={() => deleteFormField(field.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-rose-300 transition hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-4 w-4" />
                    Remove
                  </button>
                ) : (
                  <span className="rounded-md bg-zinc-800 px-2 py-1 text-xs text-zinc-500">
                    Required
                  </span>
                )}
              </li>
            ))}
          </ul>

          {addingField && (
            <div className="mt-4 rounded-lg border border-zinc-700 bg-zinc-950 p-4">
              <p className="mb-3 text-sm font-medium text-zinc-200">
                New question
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-sm">
                  <span className="mb-1.5 block text-zinc-400">
                    What should it ask? (for example Preferred area)
                  </span>
                  <input
                    value={newFieldLabel}
                    onChange={(e) => setNewFieldLabel(e.target.value)}
                    placeholder="e.g. Preferred area"
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-zinc-100 outline-none ring-teal-500/40 focus:ring-2"
                  />
                </label>
                <label className="block text-sm">
                  <span className="mb-1.5 block text-zinc-400">
                    How should they answer?
                  </span>
                  <select
                    value={newFieldType}
                    onChange={(e) =>
                      setNewFieldType(e.target.value as FieldType)
                    }
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-zinc-100 outline-none ring-teal-500/40 focus:ring-2"
                  >
                    {FIELD_TYPE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {newFieldType === "select" && (
                <label className="mt-3 block text-sm">
                  <span className="mb-1.5 block text-zinc-400">
                    Choices, separated by commas
                  </span>
                  <input
                    value={newFieldOptions}
                    onChange={(e) => setNewFieldOptions(e.target.value)}
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-zinc-100 outline-none ring-teal-500/40 focus:ring-2"
                  />
                </label>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={addFormField}
                  className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-500"
                >
                  Save question
                </button>
                <button
                  type="button"
                  onClick={() => setAddingField(false)}
                  className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="WhatsApp greetings"
          subtitle={`Your form link is already in these messages: https://${FORM_URL}`}
          icon={<MessageSquare className="h-5 w-5" />}
        >
          <div className="grid gap-5 lg:grid-cols-2">
            {[
              {
                label: "When they text you for the first time",
                value: greetingMsg,
                set: setGreetingMsg,
              },
              {
                label: "When you are away",
                value: awayMsg,
                set: setAwayMsg,
              },
            ].map((tpl) => (
              <div
                key={tpl.label}
                className="rounded-lg border border-zinc-800 bg-zinc-950 p-4"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-zinc-200">
                    {tpl.label}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        tpl.value,
                        `${tpl.label} copied. Paste it into WhatsApp.`,
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-teal-500/40 hover:text-teal-300"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy message
                  </button>
                </div>
                <textarea
                  value={tpl.value}
                  onChange={(e) => tpl.set(e.target.value)}
                  rows={8}
                  className="w-full resize-y rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm leading-relaxed text-zinc-200 outline-none ring-teal-500/30 focus:ring-2"
                />
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    );
  }

  function renderIntake() {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-zinc-50">
              What buyers fill in
            </h2>
            <p className="mt-1 max-w-xl text-sm text-zinc-400">
              This is the form a buyer sees after they tap your WhatsApp link.
              Try it yourself — submitting adds a test buyer to Your clients.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPhonePreview((v) => !v)}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-200 hover:border-teal-500/40"
          >
            <Eye className="h-4 w-4 text-teal-400" />
            {showPhonePreview ? "Hide" : "Show"} phone preview
          </button>
        </div>

        <div
          className={`grid gap-8 ${showPhonePreview ? "lg:grid-cols-[1fr_320px]" : ""}`}
        >
          <SectionCard
            title="Buyer form"
            subtitle={`https://${FORM_URL}`}
            icon={<Zap className="h-5 w-5" />}
          >
            <form
              onSubmit={handleIntakeSubmit}
              className="mx-auto max-w-lg space-y-4"
            >
              {formFields.map((field) => (
                <label key={field.id} className="block text-sm">
                  <span className="mb-1.5 block font-medium text-zinc-300">
                    {field.label}
                    {field.required && (
                      <span className="text-teal-400"> *</span>
                    )}
                  </span>
                  {field.type === "select" ? (
                    <select
                      required={field.required}
                      value={intakeValues[field.id] || ""}
                      onChange={(e) =>
                        setIntakeValues((v) => ({
                          ...v,
                          [field.id]: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-zinc-100 outline-none ring-teal-500/40 focus:ring-2"
                    >
                      <option value="">Choose…</option>
                      {(field.options || []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={
                        field.type === "number"
                          ? "number"
                          : field.type === "date"
                            ? "date"
                            : "text"
                      }
                      required={field.required}
                      value={intakeValues[field.id] || ""}
                      onChange={(e) =>
                        setIntakeValues((v) => ({
                          ...v,
                          [field.id]: e.target.value,
                        }))
                      }
                      placeholder={
                        field.id === "budget"
                          ? "e.g. $500,000"
                          : field.id === "phone"
                            ? "e.g. +1 415 555 0123"
                            : `Enter ${field.label.toLowerCase()}`
                      }
                      className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-zinc-100 outline-none ring-teal-500/40 focus:ring-2"
                    />
                  )}
                </label>
              ))}
              <button
                type="submit"
                className="mt-2 w-full rounded-lg bg-teal-600 py-3 text-sm font-semibold text-white transition hover:bg-teal-500"
              >
                Submit form
              </button>
            </form>
          </SectionCard>

          {showPhonePreview && (
            <div className="fade-up flex justify-center lg:pt-4">
              <div className="phone-frame w-[280px] overflow-hidden rounded-[2rem] bg-zinc-950">
                <div className="bg-teal-700 px-4 pb-3 pt-8 text-center text-white">
                  <p className="text-xs opacity-80">WhatsApp · RideOnOne</p>
                  <p className="mt-1 text-sm font-semibold">
                    Home inquiry form
                  </p>
                </div>
                <div className="max-h-[420px] space-y-2.5 overflow-y-auto bg-[#0b141a] p-3 scrollbar-thin">
                  <div className="rounded-lg rounded-tl-none bg-[#005c4b] px-3 py-2 text-[11px] leading-relaxed text-white">
                    Tap the link to tell us what you need — we will send homes
                    that fit.
                    <p className="mt-1 text-teal-200 underline">
                      https://{FORM_URL}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white p-3 text-zinc-800 shadow">
                    <p className="mb-2 text-xs font-semibold text-zinc-900">
                      Questions on this form
                    </p>
                    <ul className="space-y-1.5">
                      {formFields.map((f) => (
                        <li
                          key={f.id}
                          className="rounded-md bg-zinc-100 px-2 py-1.5 text-[10px] text-zinc-600"
                        >
                          {f.label}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="border-t border-zinc-800 bg-zinc-900 px-3 py-2 text-center text-[10px] text-zinc-500">
                  Buyer phone view
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  function renderListings() {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-zinc-50">Post a home</h2>
            <p className="mt-1 max-w-xl text-sm text-zinc-400">
              Pick photos like you would in a chat, write one description, and
              publish. Include the area and the price so matching works well.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-500"
          >
            <Upload className="h-4 w-4" />
            Add photos & videos
          </button>
        </div>

        {pickerOpen && (
          <SectionCard
            title="Choose photos and videos"
            subtitle="Select every file for the same home, then write one description for all of them."
            icon={<ImageIcon className="h-5 w-5" />}
            action={
              <button
                type="button"
                onClick={() => {
                  setPickerOpen(false);
                  setSelectedGallery([]);
                  setDraftCaption("");
                }}
                className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            }
          >
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {availableGallery.map((item) => {
                const selected = selectedGallery.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleGalleryItem(item.id)}
                    className={`relative aspect-square overflow-hidden rounded-lg bg-gradient-to-br ${item.color} transition ring-2 ${
                      selected
                        ? "scale-[0.98] ring-teal-400"
                        : "ring-transparent hover:ring-zinc-500"
                    }`}
                  >
                    <span className="absolute inset-0 flex items-center justify-center text-4xl">
                      {item.emoji}
                    </span>
                    <span className="absolute bottom-0 left-0 right-0 truncate bg-black/50 px-2 py-1 text-[10px] text-white">
                      {item.name}
                    </span>
                    <span className="absolute right-2 top-2 rounded-md bg-black/40 p-1 text-white">
                      {item.type === "video" ? (
                        <Video className="h-3.5 w-3.5" />
                      ) : (
                        <ImageIcon className="h-3.5 w-3.5" />
                      )}
                    </span>
                    {selected && (
                      <span className="absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-teal-600 text-white">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}
              {availableGallery.length === 0 && (
                <p className="col-span-full py-8 text-center text-sm text-zinc-400">
                  All sample photos are in use. Existing homes still match to
                  buyers.
                </p>
              )}
            </div>

            <div className="mt-5 space-y-3">
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-zinc-300">
                  Description ({selectedGallery.length} files selected)
                </span>
                <textarea
                  value={draftCaption}
                  onChange={(e) => setDraftCaption(e.target.value)}
                  rows={3}
                  placeholder='e.g. "Luxury 3-Bedroom Apartment in Dubai Marina, $850,000"'
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none ring-teal-500/40 focus:ring-2"
                />
              </label>
              <button
                type="button"
                disabled={selectedGallery.length === 0 || !draftCaption.trim()}
                onClick={publishListing}
                className="rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition enabled:hover:bg-teal-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Publish this home
              </button>
            </div>
          </SectionCard>
        )}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {listings.map((listing) => (
            <article
              key={listing.id}
              className="fade-up overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900"
            >
              <div className="grid grid-cols-3 gap-0.5 bg-zinc-950 p-0.5">
                {listing.media.slice(0, 3).map((m) => (
                  <div
                    key={m.id}
                    className={`relative flex aspect-square items-center justify-center bg-gradient-to-br text-2xl ${m.color}`}
                  >
                    {m.emoji}
                    {m.type === "video" && (
                      <span className="absolute bottom-1 right-1 rounded bg-black/50 p-0.5">
                        <Video className="h-3 w-3 text-white" />
                      </span>
                    )}
                  </div>
                ))}
              </div>
              <div className="border-t border-zinc-800 p-4">
                <div className="mb-2 flex items-center gap-2 text-xs text-teal-400">
                  <MapPin className="h-3.5 w-3.5" />
                  {listing.location}
                  <span className="text-zinc-600">·</span>
                  <Wallet className="h-3.5 w-3.5" />
                  {formatMoney(listing.price)}
                </div>
                <p className="text-sm leading-relaxed text-zinc-200">
                  {listing.caption}
                </p>
                <p className="mt-3 text-xs text-zinc-500">
                  {listing.media.length} files ·{" "}
                  {relativeTime(listing.createdAt)}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    );
  }

  function renderPipeline() {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-xl font-semibold text-zinc-50">Your clients</h2>
          <p className="mt-1 max-w-2xl text-sm text-zinc-400">
            Each card is a buyer. Click a name to see what they want and which
            homes fit. You have {listings.length} homes to match against.
          </p>
        </div>

        <div className="scrollbar-thin flex gap-4 overflow-x-auto pb-2">
          {PIPELINE_COLUMNS.map((col) => {
            const columnLeads = leads.filter((l) => l.stage === col.id);
            return (
              <div
                key={col.id}
                className="flex w-[280px] shrink-0 flex-col rounded-xl border border-zinc-800 bg-zinc-900/80"
              >
                <div className="flex items-center justify-between border-b border-zinc-800 px-3 py-3">
                  <span
                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${col.tint}`}
                  >
                    {col.label}
                  </span>
                  <span className="text-xs font-medium text-zinc-500">
                    {columnLeads.length}
                  </span>
                </div>
                <div className="flex max-h-[calc(100vh-260px)] flex-col gap-2.5 overflow-y-auto p-2.5 scrollbar-thin">
                  {columnLeads.map((lead) => {
                    const topMatch = getMatches(lead, listings)[0];
                    const highlighted = highlightLeadId === lead.id;
                    return (
                      <button
                        key={lead.id}
                        type="button"
                        onClick={() => {
                          setSelectedLeadId(lead.id);
                          setLeads((prev) =>
                            prev.map((l) =>
                              l.id === lead.id ? { ...l, isNew: false } : l,
                            ),
                          );
                        }}
                        className={`rounded-lg border p-3 text-left transition ${
                          highlighted
                            ? "border-teal-400 bg-teal-500/10"
                            : selectedLeadId === lead.id
                              ? "border-teal-500/40 bg-zinc-850"
                              : "border-zinc-800 bg-zinc-950 hover:border-zinc-600"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-medium text-zinc-100">
                            {lead.name}
                          </p>
                          {lead.isNew && (
                            <span className="rounded-full bg-teal-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                              NEW
                            </span>
                          )}
                        </div>
                        <p className="mt-1 truncate text-xs text-zinc-400">
                          {lead.budget}
                          {lead.location ? ` · ${lead.location}` : ""}
                        </p>
                        {topMatch && (
                          <div className="mt-2">
                            <MatchBadge score={topMatch.score} />
                          </div>
                        )}
                      </button>
                    );
                  })}
                  {columnLeads.length === 0 && (
                    <p className="px-2 py-6 text-center text-xs text-zinc-600">
                      No buyers in this stage yet
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  function renderLeadDrawer() {
    if (!selectedLead) return null;
    const matches = getMatches(selectedLead, listings);

    return (
      <div className="fixed inset-0 z-50 flex justify-end">
        <button
          type="button"
          aria-label="Close details"
          className="absolute inset-0 bg-zinc-950/60 backdrop-blur-sm"
          onClick={() => setSelectedLeadId(null)}
        />
        <aside className="drawer-enter relative flex h-full w-full max-w-2xl flex-col border-l border-zinc-800 bg-zinc-900 shadow-2xl">
          <div className="flex items-start justify-between gap-3 border-b border-zinc-800 px-5 py-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-teal-400">
                Buyer details & matching homes
              </p>
              <h3 className="mt-1 text-xl font-semibold text-zinc-50">
                {selectedLead.name}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedLeadId(null)}
              className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto scrollbar-thin">
            <div className="grid gap-0 md:grid-cols-2">
              <div className="border-b border-zinc-800 p-5 md:border-b-0 md:border-r">
                <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-zinc-200">
                  <Sparkles className="h-4 w-4 text-teal-400" />
                  What this buyer asked for
                </h4>
                <dl className="space-y-3 text-sm">
                  {[
                    {
                      label: "Phone",
                      value: selectedLead.phone,
                      icon: <Phone className="h-3.5 w-3.5" />,
                    },
                    { label: "Email", value: selectedLead.email || "—" },
                    { label: "Budget", value: selectedLead.budget },
                    {
                      label: "When they want to move",
                      value: selectedLead.timeline,
                    },
                    {
                      label: "Area",
                      value: selectedLead.location || "Not specified",
                    },
                    ...Object.entries(selectedLead.extras).map(([k, v]) => ({
                      label: k,
                      value: v,
                    })),
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="rounded-lg bg-zinc-950 px-3 py-2.5"
                    >
                      <dt className="text-xs text-zinc-500">{row.label}</dt>
                      <dd className="mt-0.5 flex items-center gap-1.5 text-zinc-100">
                        {"icon" in row && row.icon}
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <label className="mt-4 block text-xs text-zinc-500">
                  Move this buyer to
                  <select
                    value={selectedLead.stage}
                    onChange={(e) =>
                      moveLead(selectedLead.id, e.target.value as PipelineStage)
                    }
                    className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                  >
                    {PIPELINE_COLUMNS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="p-5">
                <h4 className="mb-1 flex items-center gap-2 text-sm font-semibold text-zinc-200">
                  <Building2 className="h-4 w-4 text-teal-400" />
                  Homes that fit
                </h4>
                <p className="mb-4 text-xs text-zinc-500">
                  Compared with {listings.length} homes by budget and area
                </p>
                <ul className="space-y-3">
                  {matches.length === 0 && (
                    <li className="rounded-xl border border-dashed border-zinc-700 p-4 text-center text-sm text-zinc-500">
                      No homes yet — add some under Post properties
                    </li>
                  )}
                  {matches.map((m) => (
                    <li
                      key={m.listing.id}
                      className="rounded-lg border border-zinc-800 bg-zinc-950 p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-zinc-100">
                          {m.listing.location}
                        </p>
                        <MatchBadge score={m.score} />
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                        {m.listing.caption}
                      </p>
                      <p className="mt-2 text-xs font-medium text-teal-400/90">
                        {formatMoney(m.listing.price)}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {m.reasons.map((r) => (
                          <span
                            key={r}
                            className="rounded-md bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400"
                          >
                            {r}
                          </span>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 border-t border-zinc-800 p-4 sm:flex-row">
            <a
              href={waLink(selectedLead.phone)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-3 text-sm font-semibold text-zinc-100 transition hover:border-teal-500/40 hover:text-teal-300"
            >
              <MessageSquare className="h-4 w-4" />
              Chat on WhatsApp
            </a>
            <button
              type="button"
              onClick={() => sendMatchesToWhatsApp(selectedLead)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-teal-500"
            >
              <Sparkles className="h-4 w-4" />
              Send matching homes on WhatsApp
            </button>
          </div>
        </aside>
      </div>
    );
  }

  function renderGuidePanel() {
    if (!guideOpen) return null;

    const panel = (
      <div
        className={`flex flex-col overflow-hidden border border-zinc-800 bg-zinc-900 shadow-2xl ${
          guideWelcome
            ? "modal-enter h-[min(640px,85vh)] w-full max-w-xl rounded-xl"
            : "drawer-enter h-full w-full max-w-md border-l"
        }`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-zinc-800 px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-500/10 text-teal-400">
              <HelpCircle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-zinc-50">
                {guideWelcome ? "Welcome to PropFlow" : "Ask for help"}
              </h2>
              <p className="mt-0.5 text-sm text-zinc-400">
                Operational assistant for agents — tell me what you want to do.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissGuide}
            className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white"
            aria-label="Close guide"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4 scrollbar-thin">
          {guideMessages.map((msg) => (
            <GuideBubble
              key={msg.id}
              message={msg}
              onGo={(id) => {
                setSection(id);
                dismissGuide();
              }}
              onFeedback={() => {
                dismissGuide();
                setFeedbackOpen(true);
              }}
            />
          ))}
          <div ref={guideEndRef} />
        </div>

        <div className="border-t border-zinc-800 p-4">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {GUIDE_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => sendGuide(chip)}
                className="rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-teal-500/40 hover:text-teal-300"
              >
                {chip}
              </button>
            ))}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              sendGuide(guideInput);
            }}
          >
            <input
              value={guideInput}
              onChange={(e) => setGuideInput(e.target.value)}
              placeholder="Type what you want to do…"
              className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none ring-teal-500/40 focus:ring-2"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-lg bg-teal-600 px-3 text-white hover:bg-teal-500"
              aria-label="Send"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
          {guideWelcome && (
            <button
              type="button"
              onClick={dismissGuide}
              className="mt-3 w-full text-center text-xs text-zinc-500 hover:text-zinc-300"
            >
              Skip — I will look around myself
            </button>
          )}
        </div>
      </div>
    );

    if (guideWelcome) {
      return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close welcome"
            className="absolute inset-0 bg-zinc-950/70 backdrop-blur-sm"
            onClick={dismissGuide}
          />
          <div className="relative z-10 w-full max-w-xl">{panel}</div>
        </div>
      );
    }

    return (
      <div className="fixed inset-0 z-[60] flex justify-end">
        <button
          type="button"
          aria-label="Close help"
          className="absolute inset-0 bg-zinc-950/50 backdrop-blur-sm"
          onClick={dismissGuide}
        />
        <div className="relative z-10 h-full">{panel}</div>
      </div>
    );
  }

  function renderFeedbackModal() {
    if (!feedbackOpen) return null;

    return (
      <div className="fixed inset-0 z-[70] flex items-end justify-center p-0 sm:items-center sm:p-4">
        <button
          type="button"
          aria-label="Close feedback"
          className="absolute inset-0 bg-zinc-950/70 backdrop-blur-sm"
          onClick={() => {
            setFeedbackOpen(false);
            resetFeedback();
          }}
        />
        <div className="modal-enter relative z-10 flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-xl border border-zinc-800 bg-zinc-900 shadow-2xl sm:rounded-xl">
          <div className="flex items-start justify-between gap-3 border-b border-zinc-800 px-5 py-4">
            <div>
              <h2 className="text-lg font-semibold text-zinc-50">
                Send feedback
              </h2>
              <p className="mt-0.5 text-sm text-zinc-400">
                Tell us what is working, what is confusing, or what to add.
                Attach a screenshot if it helps.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFeedbackOpen(false);
                resetFeedback();
              }}
              className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form
            onSubmit={submitFeedback}
            className="flex-1 space-y-4 overflow-y-auto p-5 scrollbar-thin"
          >
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-zinc-300">
                What is this about?
              </span>
              <select
                value={feedbackCategory}
                onChange={(e) =>
                  setFeedbackCategory(e.target.value as FeedbackCategory)
                }
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-zinc-100 outline-none ring-teal-500/40 focus:ring-2"
              >
                {FEEDBACK_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-zinc-300">
                Your message
              </span>
              <textarea
                required
                value={feedbackMessage}
                onChange={(e) => setFeedbackMessage(e.target.value)}
                rows={5}
                placeholder="Write in your own words. For example: “I cannot find where to add a new house.”"
                className="w-full resize-y rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm leading-relaxed text-zinc-100 outline-none ring-teal-500/40 focus:ring-2"
              />
            </label>

            <div>
              <p className="mb-1.5 text-sm font-medium text-zinc-300">
                Attachments{" "}
                <span className="font-normal text-zinc-500">
                  (optional, up to {MAX_ATTACHMENTS} files, 10 MB each)
                </span>
              </p>
              <input
                ref={fileInputRef}
                id="feedback-files"
                type="file"
                multiple
                accept="image/*,.pdf,.doc,.docx,.txt"
                className="sr-only"
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  if (e.target.files) addAttachments(e.target.files);
                  e.target.value = "";
                }}
              />
              <label
                htmlFor="feedback-files"
                onDragOver={(e) => {
                  e.preventDefault();
                  setFeedbackDrag(true);
                }}
                onDragLeave={() => setFeedbackDrag(false)}
                onDrop={onDropzoneDrop}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-4 py-8 text-center transition ${
                  feedbackDrag
                    ? "border-teal-500 bg-teal-500/10"
                    : "border-zinc-600 bg-zinc-950 hover:border-zinc-400"
                }`}
              >
                <Paperclip className="mb-2 h-5 w-5 text-zinc-400" />
                <span className="text-sm font-semibold text-zinc-200">
                  Drop files here, or click to choose
                </span>
                <span className="mt-1 text-xs text-zinc-500">
                  Photos, PDFs, or documents
                </span>
              </label>

              {feedbackFiles.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {feedbackFiles.map((file) => (
                    <li
                      key={file.id}
                      className="flex items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2"
                    >
                      {file.previewUrl ? (
                        <img
                          src={file.previewUrl}
                          alt=""
                          className="h-10 w-10 rounded object-cover"
                        />
                      ) : (
                        <span className="flex h-10 w-10 items-center justify-center rounded bg-zinc-800 text-zinc-400">
                          <FileText className="h-4 w-4" />
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-zinc-100">
                          {file.name}
                        </span>
                        <span className="text-xs text-zinc-500">
                          {formatBytes(file.size)}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => removeAttachment(file.id)}
                        className="rounded-md p-1.5 text-zinc-400 hover:bg-rose-500/10 hover:text-rose-300"
                        aria-label={`Remove ${file.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {feedbackSent.length > 0 && (
              <p className="text-xs text-zinc-500">
                You have sent {feedbackSent.length} note
                {feedbackSent.length === 1 ? "" : "s"} in this session.
              </p>
            )}

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  setFeedbackOpen(false);
                  resetFeedback();
                }}
                className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-500"
              >
                Send feedback
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  /* ───────── Shell ───────── */

  return (
    <div className="flex min-h-screen bg-zinc-950 text-zinc-100">
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-zinc-800 bg-zinc-950 transition-all lg:flex ${
          sidebarOpen ? "w-64" : "w-[72px]"
        }`}
      >
        <div
          className={`flex items-center gap-3 border-b border-zinc-800 px-4 py-5 ${sidebarOpen ? "" : "justify-center"}`}
        >
          <BrandMark />
          {sidebarOpen && (
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-zinc-50">
                PropFlow AI
              </p>
              <p className="truncate text-[11px] text-zinc-500">
                Assistant for agents
              </p>
            </div>
          )}
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                title={`${item.label} — ${item.hint}`}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition ${
                  active
                    ? "bg-zinc-800 text-zinc-50"
                    : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
                } ${sidebarOpen ? "" : "justify-center"}`}
              >
                <span className={active ? "text-teal-400" : ""}>
                  {item.icon}
                </span>
                {sidebarOpen && (
                  <>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{item.label}</span>
                      <span className="block truncate text-[11px] font-normal text-zinc-500">
                        {item.hint}
                      </span>
                    </span>
                    {item.badge ? (
                      <span className="rounded-full bg-teal-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {item.badge}
                      </span>
                    ) : null}
                  </>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-zinc-800 p-3">
          <button
            type="button"
            onClick={openGuide}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200 ${sidebarOpen ? "" : "justify-center"}`}
          >
            <HelpCircle className="h-4 w-4" />
            {sidebarOpen && "Ask for help"}
          </button>
          <button
            type="button"
            onClick={() => setFeedbackOpen(true)}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200 ${sidebarOpen ? "" : "justify-center"}`}
          >
            <MessageSquare className="h-4 w-4" />
            {sidebarOpen && "Send feedback"}
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-800 px-3 py-2 text-xs text-zinc-500 hover:bg-zinc-900 hover:text-zinc-300"
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
            {sidebarOpen && "Collapse"}
          </button>
        </div>
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-zinc-950/70"
            aria-label="Close menu"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="absolute left-0 top-0 flex h-full w-72 flex-col bg-zinc-950 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-4">
              <div className="flex items-center gap-3">
                <BrandMark />
                <div>
                  <p className="font-semibold text-zinc-50">PropFlow AI</p>
                  <p className="text-[11px] text-zinc-500">
                    Assistant for agents
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-2 text-zinc-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="space-y-1 p-3">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium ${
                    section === item.id
                      ? "bg-zinc-800 text-zinc-50"
                      : "text-zinc-400"
                  }`}
                >
                  {item.icon}
                  <span>
                    <span className="block">{item.label}</span>
                    <span className="block text-[11px] font-normal text-zinc-500">
                      {item.hint}
                    </span>
                  </span>
                </button>
              ))}
            </nav>
            <div className="mt-auto space-y-1 border-t border-zinc-800 p-3">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  openGuide();
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-zinc-300"
              >
                <HelpCircle className="h-4 w-4" />
                Ask for help
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setFeedbackOpen(true);
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-zinc-300"
              >
                <MessageSquare className="h-4 w-4" />
                Send feedback
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-950/80 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-lg border border-zinc-700 p-2 text-zinc-300 lg:hidden"
              onClick={() => setMobileNavOpen(true)}
            >
              <PanelLeftOpen className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                {navItems.find((n) => n.id === section)?.hint}
              </p>
              <p className="text-sm font-semibold text-zinc-50 sm:text-base">
                {navItems.find((n) => n.id === section)?.label}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openGuide}
              className="hidden items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-medium text-zinc-200 transition hover:border-teal-500/40 hover:text-teal-300 sm:inline-flex"
            >
              <HelpCircle className="h-4 w-4" />
              Ask for help
            </button>
            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-medium text-zinc-200 transition hover:border-teal-500/40 hover:text-teal-300"
            >
              <MessageSquare className="h-4 w-4" />
              <span className="hidden sm:inline">Send feedback</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative rounded-lg border border-zinc-700 bg-zinc-900 p-2.5 text-zinc-300 transition hover:border-teal-500/40 hover:text-teal-300"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 shadow-2xl">
                  <div className="border-b border-zinc-800 px-4 py-3 text-sm font-semibold text-zinc-50">
                    Notifications
                  </div>
                  <div className="max-h-72 overflow-y-auto scrollbar-thin">
                    {notifications.length === 0 && (
                      <p className="px-4 py-8 text-center text-sm text-zinc-500">
                        No notifications yet
                      </p>
                    )}
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => openNotification(n)}
                        className={`flex w-full items-start gap-3 border-b border-zinc-800/80 px-4 py-3 text-left transition hover:bg-zinc-800/50 ${
                          n.read ? "opacity-60" : ""
                        }`}
                      >
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-500/15 text-teal-400">
                          <Bell className="h-3.5 w-3.5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm text-zinc-200">
                            {n.message}
                          </span>
                          <span className="mt-0.5 block text-xs text-zinc-500">
                            {relativeTime(n.createdAt)}
                          </span>
                        </span>
                        <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-zinc-600" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">
          {section === "ingestion" && renderIngestion()}
          {section === "intake" && renderIntake()}
          {section === "listings" && renderListings()}
          {section === "pipeline" && renderPipeline()}
        </main>
      </div>

      {!guideOpen && (
        <button
          type="button"
          onClick={openGuide}
          className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-100 shadow-xl hover:border-teal-500/40 hover:text-teal-300 lg:hidden"
        >
          <HelpCircle className="h-4 w-4" />
          Ask for help
        </button>
      )}

      {renderLeadDrawer()}
      {renderGuidePanel()}
      {renderFeedbackModal()}
      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
