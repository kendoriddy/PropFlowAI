import {
  useEffect,
  useMemo,
  useState,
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
  Image as ImageIcon,
  Layers,
  Mail,
  MapPin,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Percent,
  Phone,
  Plus,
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

/* ───────────────────────── Constants ───────────────────────── */

const AGENT_SLUG = "rideonone";
const TRACKING_EMAIL = `${AGENT_SLUG}.leads@propflowai.com`;
const FORM_URL = `propflow.ai/r/${AGENT_SLUG}`;

const PIPELINE_COLUMNS: { id: PipelineStage; label: string; tint: string }[] = [
  {
    id: "new",
    label: "New Inflow",
    tint: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  },
  {
    id: "qualification",
    label: "In-Qualification",
    tint: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  {
    id: "high-intent",
    label: "High Intent",
    tint: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  {
    id: "viewing",
    label: "Viewing Scheduled",
    tint: "bg-violet-500/15 text-violet-300 border-violet-500/30",
  },
];

const FIELD_TYPE_OPTIONS: { value: FieldType; label: string }[] = [
  { value: "text", label: "Text Field" },
  { value: "number", label: "Number Field" },
  { value: "date", label: "Date Field" },
  { value: "select", label: "Dropdown Select" },
];

const GALLERY_POOL: MediaItem[] = [
  {
    id: "g1",
    type: "image",
    name: "lekki-living.jpg",
    color: "from-teal-600 to-slate-800",
    emoji: "🛋️",
  },
  {
    id: "g2",
    type: "image",
    name: "lekki-kitchen.jpg",
    color: "from-amber-600 to-slate-900",
    emoji: "🍳",
  },
  {
    id: "g3",
    type: "video",
    name: "tour-walkthrough.mp4",
    color: "from-indigo-600 to-slate-900",
    emoji: "🎥",
  },
  {
    id: "g4",
    type: "image",
    name: "ibadan-exterior.jpg",
    color: "from-orange-600 to-slate-800",
    emoji: "🏡",
  },
  {
    id: "g5",
    type: "image",
    name: "yaba-bedroom.jpg",
    color: "from-rose-600 to-slate-900",
    emoji: "🛏️",
  },
  {
    id: "g6",
    type: "image",
    name: "pool-view.jpg",
    color: "from-cyan-600 to-slate-800",
    emoji: "🏊",
  },
  {
    id: "g7",
    type: "video",
    name: "drone-aerial.mp4",
    color: "from-emerald-700 to-slate-900",
    emoji: "🚁",
  },
  {
    id: "g8",
    type: "image",
    name: "parking.jpg",
    color: "from-slate-600 to-slate-900",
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
    label: "Moving Timeline",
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
      "Luxury 3-Bedroom Flat in Lekki Phase 1, ₦85,000,000 total package — fitted kitchen, BQ, 24hr power",
    location: "Lekki Phase 1",
    price: 85000000,
    bedrooms: 3,
    media: [GALLERY_POOL[0], GALLERY_POOL[1], GALLERY_POOL[2]],
    createdAt: "2026-07-08T10:00:00Z",
  },
  {
    id: "lst-2",
    caption:
      "Spacious 4-Bedroom Duplex in Ibadan Bodija, ₦45,000,000 — serene estate, dual parking",
    location: "Ibadan Bodija",
    price: 45000000,
    bedrooms: 4,
    media: [GALLERY_POOL[3], GALLERY_POOL[7]],
    createdAt: "2026-07-09T14:30:00Z",
  },
  {
    id: "lst-3",
    caption:
      "Modern 2-Bedroom Apartment in Yaba, ₦28,000,000 — close to UI/Unilag corridor, prepaid meter",
    location: "Yaba",
    price: 28000000,
    bedrooms: 2,
    media: [GALLERY_POOL[4], GALLERY_POOL[5]],
    createdAt: "2026-07-10T09:15:00Z",
  },
];

const SEED_LEADS: Lead[] = [
  {
    id: "lead-1",
    name: "Adaora Okonkwo",
    phone: "2348012345678",
    email: "adaora.okonkwo@email.com",
    budget: "₦80,000,000",
    timeline: "1–3 months",
    location: "Lekki",
    extras: {},
    stage: "new",
    createdAt: "2026-07-10T11:00:00Z",
  },
  {
    id: "lead-2",
    name: "Tunde Bakare",
    phone: "2348098765432",
    email: "tunde.bakare@email.com",
    budget: "₦30,000,000",
    timeline: "Immediately",
    location: "Yaba",
    extras: {},
    stage: "qualification",
    createdAt: "2026-07-09T16:45:00Z",
  },
];

const GREETING_TEMPLATE = `Hello! 👋 Welcome to RideOnOne Properties.

Thanks for your interest. To help me find the perfect home for you, please fill this short form:
👉 https://${FORM_URL}

I'll review your preferences and send matching listings shortly.`;

const AWAY_TEMPLATE = `Hi there! I'm currently away from my desk.

Please leave your property requirements via this form and I'll get back to you ASAP:
👉 https://${FORM_URL}

— RideOnOne Properties | PropFlow AI`;

/* ───────────────────────── Helpers ───────────────────────── */

function uid(prefix = "id") {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function parseBudget(value: string): number {
  const cleaned = value.replace(/[₦,\s]/g, "").toLowerCase();
  const match = cleaned.match(/([\d.]+)\s*(m|million|bn|b|billion|k)?/);
  if (!match) return 0;
  let num = parseFloat(match[1]);
  const unit = match[2];
  if (unit === "k") num *= 1_000;
  else if (unit === "m" || unit === "million") num *= 1_000_000;
  else if (unit === "bn" || unit === "b" || unit === "billion")
    num *= 1_000_000_000;
  else if (num < 1000) num *= 1_000_000;
  return num;
}

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString("en-NG")}`;
}

function extractLocation(text: string): string {
  const locations = [
    "Lekki",
    "Ibadan",
    "Yaba",
    "Ikoyi",
    "Victoria Island",
    "VI",
    "Ajah",
    "Ikeja",
    "Surulere",
    "Bodija",
  ];
  const found = locations.find((loc) =>
    text.toLowerCase().includes(loc.toLowerCase()),
  );
  return found ?? text.split(",")[0]?.trim() ?? "Lagos";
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
  const normalized = digits.startsWith("0") ? `234${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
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
          className="toast-enter pointer-events-auto flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-slate-900/95 px-4 py-3 shadow-2xl backdrop-blur"
        >
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
            <Check className="h-4 w-4" />
          </div>
          <p className="flex-1 text-sm leading-snug text-slate-100">
            {toast.message}
          </p>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="rounded-md p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white"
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
    <section className="fade-up rounded-2xl border border-slate-700/60 bg-slate-900/70 shadow-xl shadow-black/20">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 px-5 py-4 sm:px-6">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            {icon}
          </div>
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-white">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-sm text-slate-400">{subtitle}</p>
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
      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
      : score >= 50
        ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
        : "bg-slate-700/60 text-slate-300 border-slate-600";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${tone}`}
    >
      <Percent className="h-3 w-3" />
      {score}% Match
    </span>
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

  const selectedLead = leads.find((l) => l.id === selectedLeadId) ?? null;
  const unreadCount = notifications.filter((n) => !n.read).length;

  const navItems: {
    id: NavSection;
    label: string;
    icon: ReactNode;
    badge?: number;
  }[] = [
    {
      id: "ingestion",
      label: "Ingestion & WhatsApp",
      icon: <Settings2 className="h-4 w-4" />,
    },
    {
      id: "intake",
      label: "Client Intake Preview",
      icon: <Eye className="h-4 w-4" />,
    },
    {
      id: "listings",
      label: "Quick Listings",
      icon: <ImageIcon className="h-4 w-4" />,
    },
    {
      id: "pipeline",
      label: "Smart Pipeline",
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
    pushToast(`Field "${field.label}" added to intake form`);
  }

  function deleteFormField(id: string) {
    setFormFields((prev) => prev.filter((f) => f.id !== id || !f.deletable));
  }

  function handleIntakeSubmit(e: FormEvent) {
    e.preventDefault();
    const name = intakeValues.name || "New Lead";
    const phone = intakeValues.phone || "2348000000000";
    const email = intakeValues.email || "";
    const budget = intakeValues.budget || "₦0";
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
        message: `New lead: ${name} submitted intake form`,
        read: false,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    setIntakeValues({});
    pushToast(
      "Form submitted successfully! Lead added to pipeline & AI matching started.",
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
    const priceMatch = draftCaption.match(/₦[\d,]+/);
    const price = priceMatch ? parseBudget(priceMatch[0]) : 0;
    const bedMatch = draftCaption.match(/(\d)[\s-]*(bed|bedroom)/i);

    const listing: ListingBundle = {
      id: uid("lst"),
      caption: draftCaption.trim(),
      location,
      price: price || 25_000_000,
      bedrooms: bedMatch ? Number(bedMatch[1]) : undefined,
      media,
      createdAt: new Date().toISOString(),
    };

    setListings((prev) => [listing, ...prev]);
    setUsedGalleryIds((prev) => [...prev, ...selectedGallery]);
    setSelectedGallery([]);
    setDraftCaption("");
    setPickerOpen(false);
    pushToast("Listing published — instantly available for AI matching");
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
      `Hi ${lead.name.split(" ")[0]}! 🏠`,
      `Based on your budget (${lead.budget}) and preferences, here are AI-matched properties:`,
      "",
      ...matches.map(
        (m, i) =>
          `${i + 1}. ${m.listing.caption.split(",")[0]} — ${formatNaira(m.listing.price)} (${m.score}% match)`,
      ),
      "",
      "Shall I schedule a viewing?",
    ].join("\n");

    copyText(
      template,
      "AI Match template copied to clipboard & redirected to WhatsApp conversation!",
    );
    window.open(waLink(lead.phone), "_blank", "noopener,noreferrer");
  }

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileNavOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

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
        <SectionCard
          title="Email Forwarding Config"
          subtitle="Auto-capture portal leads into PropFlow AI"
          icon={<Mail className="h-5 w-5" />}
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
            <div className="flex-1 rounded-xl border border-slate-700 bg-slate-950/60 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Your private tracking email
              </p>
              <p className="mt-1 font-mono text-sm text-emerald-300 sm:text-base">
                {TRACKING_EMAIL}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                copyText(TRACKING_EMAIL, "Tracking email copied to clipboard")
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              <Clipboard className="h-4 w-4" />
              Copy Link
            </button>
          </div>

          <ol className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              {
                step: "1",
                title: "Copy email",
                desc: "Copy your PropFlow tracking address above.",
              },
              {
                step: "2",
                title: "Set auto-forward",
                desc: "In Gmail/Outlook, forward PropertyPro, Jiji & Nestoria alerts.",
              },
              {
                step: "3",
                title: "Leads appear",
                desc: "New portal inquiries land in New Inflow automatically.",
              },
            ].map((item) => (
              <li
                key={item.step}
                className="rounded-xl border border-slate-700/80 bg-slate-850/50 p-4"
              >
                <div className="mb-2 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-300">
                  {item.step}
                </div>
                <p className="font-medium text-white">{item.title}</p>
                <p className="mt-1 text-sm text-slate-400">{item.desc}</p>
              </li>
            ))}
          </ol>
        </SectionCard>

        <SectionCard
          title="Dynamic Form Customizer"
          subtitle="Fields shown on your public client intake form"
          icon={<Layers className="h-5 w-5" />}
          action={
            !addingField ? (
              <button
                type="button"
                onClick={() => setAddingField(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm font-medium text-emerald-300 transition hover:bg-emerald-500/20"
              >
                <Plus className="h-4 w-4" />
                Add New Field
              </button>
            ) : null
          }
        >
          <ul className="space-y-2">
            {formFields.map((field) => (
              <li
                key={field.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-700/70 bg-slate-950/40 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-100">
                    {field.label}
                  </p>
                  <p className="text-xs text-slate-500">
                    {
                      FIELD_TYPE_OPTIONS.find((o) => o.value === field.type)
                        ?.label
                    }
                    {field.required ? " · Required" : " · Optional"}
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
                    Delete
                  </button>
                ) : (
                  <span className="rounded-md bg-slate-800 px-2 py-1 text-xs text-slate-500">
                    Core
                  </span>
                )}
              </li>
            ))}
          </ul>

          {addingField && (
            <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
              <p className="mb-3 text-sm font-medium text-emerald-300">
                New field
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-sm">
                  <span className="mb-1.5 block text-slate-400">
                    Field label
                  </span>
                  <input
                    value={newFieldLabel}
                    onChange={(e) => setNewFieldLabel(e.target.value)}
                    placeholder="e.g. Preferred Location"
                    className="w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2.5 text-slate-100 outline-none ring-emerald-500/40 focus:ring-2"
                  />
                </label>
                <label className="block text-sm">
                  <span className="mb-1.5 block text-slate-400">
                    Field type
                  </span>
                  <select
                    value={newFieldType}
                    onChange={(e) =>
                      setNewFieldType(e.target.value as FieldType)
                    }
                    className="w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2.5 text-slate-100 outline-none ring-emerald-500/40 focus:ring-2"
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
                  <span className="mb-1.5 block text-slate-400">
                    Dropdown options (comma-separated)
                  </span>
                  <input
                    value={newFieldOptions}
                    onChange={(e) => setNewFieldOptions(e.target.value)}
                    className="w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2.5 text-slate-100 outline-none ring-emerald-500/40 focus:ring-2"
                  />
                </label>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={addFormField}
                  className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  Save Field
                </button>
                <button
                  type="button"
                  onClick={() => setAddingField(false)}
                  className="rounded-lg border border-slate-600 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Customizable WhatsApp Greetings"
          subtitle={`Form URL injected: https://${FORM_URL}`}
          icon={<MessageSquare className="h-5 w-5" />}
        >
          <div className="grid gap-5 lg:grid-cols-2">
            {[
              {
                label: "Business Greeting",
                value: greetingMsg,
                set: setGreetingMsg,
              },
              { label: "Away Message", value: awayMsg, set: setAwayMsg },
            ].map((tpl) => (
              <div
                key={tpl.label}
                className="rounded-xl border border-slate-700/80 bg-slate-950/40 p-4"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-slate-200">
                    {tpl.label}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(tpl.value, `${tpl.label} template copied`)
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy Message Template
                  </button>
                </div>
                <textarea
                  value={tpl.value}
                  onChange={(e) => tpl.set(e.target.value)}
                  rows={8}
                  className="w-full resize-y rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm leading-relaxed text-slate-200 outline-none ring-emerald-500/30 focus:ring-2"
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
            <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-white">
              Client-Facing Intake Form
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Simulated live preview — fields sync from your Form Customizer
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPhonePreview((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 hover:border-emerald-500/40"
          >
            <Eye className="h-4 w-4 text-emerald-400" />
            {showPhonePreview ? "Hide" : "Show"} Mobile Preview
          </button>
        </div>

        <div
          className={`grid gap-8 ${showPhonePreview ? "lg:grid-cols-[1fr_320px]" : ""}`}
        >
          <SectionCard
            title="Public Intake Form"
            subtitle={`https://${FORM_URL}`}
            icon={<Zap className="h-5 w-5" />}
          >
            <form
              onSubmit={handleIntakeSubmit}
              className="mx-auto max-w-lg space-y-4"
            >
              {formFields.map((field) => (
                <label key={field.id} className="block text-sm">
                  <span className="mb-1.5 block font-medium text-slate-300">
                    {field.label}
                    {field.required && (
                      <span className="text-emerald-400"> *</span>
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
                      className="w-full rounded-xl border border-slate-600 bg-slate-950 px-3 py-2.5 text-slate-100 outline-none ring-emerald-500/40 focus:ring-2"
                    >
                      <option value="">Select…</option>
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
                          ? "e.g. ₦50,000,000"
                          : field.id === "phone"
                            ? "e.g. 08012345678"
                            : `Enter ${field.label.toLowerCase()}`
                      }
                      className="w-full rounded-xl border border-slate-600 bg-slate-950 px-3 py-2.5 text-slate-100 outline-none ring-emerald-500/40 focus:ring-2"
                    />
                  )}
                </label>
              ))}
              <button
                type="submit"
                className="mt-2 w-full rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
              >
                Submit Form
              </button>
            </form>
          </SectionCard>

          {showPhonePreview && (
            <div className="fade-up flex justify-center lg:pt-4">
              <div className="phone-frame w-[280px] overflow-hidden rounded-[2rem] bg-slate-950">
                <div className="bg-emerald-600 px-4 pb-3 pt-8 text-center text-white">
                  <p className="text-xs opacity-80">WhatsApp · RideOnOne</p>
                  <p className="mt-1 font-[family-name:var(--font-display)] text-sm font-semibold">
                    Property Inquiry Form
                  </p>
                </div>
                <div className="max-h-[420px] space-y-2.5 overflow-y-auto bg-[#0b141a] p-3 scrollbar-thin">
                  <div className="rounded-lg rounded-tl-none bg-[#005c4b] px-3 py-2 text-[11px] leading-relaxed text-white">
                    Tap the link to share your requirements — we&apos;ll match
                    listings for you.
                    <p className="mt-1 text-emerald-200 underline">
                      https://{FORM_URL}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white p-3 text-slate-800 shadow">
                    <p className="mb-2 text-xs font-semibold text-slate-900">
                      Live form fields
                    </p>
                    <ul className="space-y-1.5">
                      {formFields.map((f) => (
                        <li
                          key={f.id}
                          className="rounded-md bg-slate-100 px-2 py-1.5 text-[10px] text-slate-600"
                        >
                          {f.label}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="border-t border-slate-800 bg-slate-900 px-3 py-2 text-center text-[10px] text-slate-500">
                  Buyer mobile view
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
            <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-white">
              WhatsApp-Style Quick Listings
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Pick media like a Status, caption once, publish as a bundled
              listing
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <Upload className="h-4 w-4" />
            Add Media Bundle
          </button>
        </div>

        {pickerOpen && (
          <SectionCard
            title="Media Ingestion Grid"
            subtitle="Select multiple photos & videos, then write one master caption"
            icon={<ImageIcon className="h-5 w-5" />}
            action={
              <button
                type="button"
                onClick={() => {
                  setPickerOpen(false);
                  setSelectedGallery([]);
                  setDraftCaption("");
                }}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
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
                    className={`relative aspect-square overflow-hidden rounded-xl bg-gradient-to-br ${item.color} transition ring-2 ${
                      selected
                        ? "ring-emerald-400 scale-[0.98]"
                        : "ring-transparent hover:ring-slate-500"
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
                      <span className="absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-slate-950">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}
              {availableGallery.length === 0 && (
                <p className="col-span-full py-8 text-center text-sm text-slate-400">
                  All gallery items used — listings still match against existing
                  inventory.
                </p>
              )}
            </div>

            <div className="mt-5 space-y-3">
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-slate-300">
                  Group Caption ({selectedGallery.length} media selected)
                </span>
                <textarea
                  value={draftCaption}
                  onChange={(e) => setDraftCaption(e.target.value)}
                  rows={3}
                  placeholder='e.g. "Luxury 3-Bedroom Flat in Lekki Phase 1, ₦8,000,000 total package"'
                  className="w-full rounded-xl border border-slate-600 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 outline-none ring-emerald-500/40 focus:ring-2"
                />
              </label>
              <button
                type="button"
                disabled={selectedGallery.length === 0 || !draftCaption.trim()}
                onClick={publishListing}
                className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition enabled:hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Publish Listing Bundle
              </button>
            </div>
          </SectionCard>
        )}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {listings.map((listing) => (
            <article
              key={listing.id}
              className="fade-up overflow-hidden rounded-2xl border border-slate-700/70 bg-slate-900/70 shadow-lg"
            >
              <div className="grid grid-cols-3 gap-0.5 bg-slate-950 p-0.5">
                {listing.media.slice(0, 3).map((m) => (
                  <div
                    key={m.id}
                    className={`relative aspect-square bg-gradient-to-br ${m.color} flex items-center justify-center text-2xl`}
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
              <div className="border-t border-slate-800 p-4">
                <div className="mb-2 flex items-center gap-2 text-xs text-emerald-400">
                  <MapPin className="h-3.5 w-3.5" />
                  {listing.location}
                  <span className="text-slate-600">·</span>
                  <Wallet className="h-3.5 w-3.5" />
                  {formatNaira(listing.price)}
                </div>
                <p className="text-sm leading-relaxed text-slate-200">
                  {listing.caption}
                </p>
                <p className="mt-3 text-xs text-slate-500">
                  {listing.media.length} media ·{" "}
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
          <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-white">
            Smart Kanban Pipeline
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Click a lead card to open AI Match detail · {listings.length}{" "}
            listings in inventory
          </p>
        </div>

        <div className="scrollbar-thin flex gap-4 overflow-x-auto pb-2">
          {PIPELINE_COLUMNS.map((col) => {
            const columnLeads = leads.filter((l) => l.stage === col.id);
            return (
              <div
                key={col.id}
                className="flex w-[280px] shrink-0 flex-col rounded-2xl border border-slate-700/60 bg-slate-900/50"
              >
                <div className="flex items-center justify-between border-b border-slate-800 px-3 py-3">
                  <span
                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${col.tint}`}
                  >
                    {col.label}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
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
                        className={`rounded-xl border p-3 text-left transition ${
                          highlighted
                            ? "border-emerald-400 bg-emerald-500/10 shadow-lg shadow-emerald-500/10"
                            : selectedLeadId === lead.id
                              ? "border-emerald-500/50 bg-slate-850"
                              : "border-slate-700/80 bg-slate-950/50 hover:border-slate-500"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-medium text-slate-100">
                            {lead.name}
                          </p>
                          {lead.isNew && (
                            <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                              NEW
                            </span>
                          )}
                        </div>
                        <p className="mt-1 truncate text-xs text-slate-400">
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
                    <p className="px-2 py-6 text-center text-xs text-slate-600">
                      No leads yet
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
          aria-label="Close drawer"
          className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
          onClick={() => setSelectedLeadId(null)}
        />
        <aside className="drawer-enter relative flex h-full w-full max-w-2xl flex-col border-l border-slate-700 bg-slate-900 shadow-2xl">
          <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-emerald-400">
                AI Match Detail
              </p>
              <h3 className="mt-1 font-[family-name:var(--font-display)] text-xl font-semibold text-white">
                {selectedLead.name}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedLeadId(null)}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto scrollbar-thin">
            <div className="grid gap-0 md:grid-cols-2">
              <div className="border-b border-slate-800 p-5 md:border-b-0 md:border-r">
                <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-200">
                  <Sparkles className="h-4 w-4 text-emerald-400" />
                  Client Criteria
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
                    { label: "Timeline", value: selectedLead.timeline },
                    {
                      label: "Location",
                      value: selectedLead.location || "Not specified",
                    },
                    ...Object.entries(selectedLead.extras).map(([k, v]) => ({
                      label: k,
                      value: v,
                    })),
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="rounded-lg bg-slate-950/50 px-3 py-2.5"
                    >
                      <dt className="text-xs text-slate-500">{row.label}</dt>
                      <dd className="mt-0.5 flex items-center gap-1.5 text-slate-100">
                        {"icon" in row && row.icon}
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <label className="mt-4 block text-xs text-slate-500">
                  Move stage
                  <select
                    value={selectedLead.stage}
                    onChange={(e) =>
                      moveLead(selectedLead.id, e.target.value as PipelineStage)
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-slate-100"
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
                <h4 className="mb-1 flex items-center gap-2 text-sm font-semibold text-slate-200">
                  <Building2 className="h-4 w-4 text-emerald-400" />
                  AI Match Engine Status
                </h4>
                <p className="mb-4 text-xs text-slate-500">
                  Scored against {listings.length} listings by budget & location
                </p>
                <ul className="space-y-3">
                  {matches.length === 0 && (
                    <li className="rounded-xl border border-dashed border-slate-700 p-4 text-center text-sm text-slate-500">
                      No listings yet — add some in Quick Listings
                    </li>
                  )}
                  {matches.map((m) => (
                    <li
                      key={m.listing.id}
                      className="rounded-xl border border-slate-700/80 bg-slate-950/40 p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-slate-100">
                          {m.listing.location}
                        </p>
                        <MatchBadge score={m.score} />
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">
                        {m.listing.caption}
                      </p>
                      <p className="mt-2 text-xs font-medium text-emerald-400/90">
                        {formatNaira(m.listing.price)}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {m.reasons.map((r) => (
                          <span
                            key={r}
                            className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400"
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

          <div className="flex flex-col gap-2 border-t border-slate-800 p-4 sm:flex-row">
            <a
              href={waLink(selectedLead.phone)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
            >
              <MessageSquare className="h-4 w-4" />
              Chat on WhatsApp
            </a>
            <button
              type="button"
              onClick={() => sendMatchesToWhatsApp(selectedLead)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
            >
              <Sparkles className="h-4 w-4" />
              Send Matches to Client via WhatsApp
            </button>
          </div>
        </aside>
      </div>
    );
  }

  /* ───────── Shell ───────── */

  return (
    <div className="flex min-h-screen bg-[radial-gradient(ellipse_at_top,_#132033_0%,_#0b1220_55%)] text-slate-100">
      {/* Desktop sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-slate-800/80 bg-slate-950/80 backdrop-blur transition-all lg:flex ${
          sidebarOpen ? "w-64" : "w-[72px]"
        }`}
      >
        <div
          className={`flex items-center gap-3 border-b border-slate-800 px-4 py-5 ${sidebarOpen ? "" : "justify-center"}`}
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 font-[family-name:var(--font-display)] text-sm font-bold text-slate-950">
            PF
          </div>
          {sidebarOpen && (
            <div className="min-w-0">
              <p className="truncate font-[family-name:var(--font-display)] text-base font-bold text-white">
                PropFlow AI
              </p>
              <p className="truncate text-[11px] text-slate-500">
                @{AGENT_SLUG}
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
                title={item.label}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                  active
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "text-slate-400 hover:bg-slate-800/80 hover:text-slate-200"
                } ${sidebarOpen ? "" : "justify-center"}`}
              >
                <span className={active ? "text-emerald-400" : ""}>
                  {item.icon}
                </span>
                {sidebarOpen && (
                  <>
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.badge ? (
                      <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                        {item.badge}
                      </span>
                    ) : null}
                  </>
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => setSidebarOpen((v) => !v)}
          className="m-3 flex items-center justify-center gap-2 rounded-xl border border-slate-800 px-3 py-2 text-xs text-slate-500 hover:bg-slate-900 hover:text-slate-300"
        >
          {sidebarOpen ? (
            <PanelLeftClose className="h-4 w-4" />
          ) : (
            <PanelLeftOpen className="h-4 w-4" />
          )}
          {sidebarOpen && "Collapse"}
        </button>
      </aside>

      {/* Mobile nav drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-slate-950/70"
            aria-label="Close menu"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="absolute left-0 top-0 flex h-full w-72 flex-col bg-slate-950 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 font-[family-name:var(--font-display)] text-sm font-bold text-slate-950">
                  PF
                </div>
                <p className="font-[family-name:var(--font-display)] font-bold text-white">
                  PropFlow AI
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-2 text-slate-400"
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
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium ${
                    section === item.id
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "text-slate-400"
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </nav>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-800/80 bg-slate-950/70 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-lg border border-slate-700 p-2 text-slate-300 lg:hidden"
              onClick={() => setMobileNavOpen(true)}
            >
              <PanelLeftOpen className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Agent workspace
              </p>
              <p className="font-[family-name:var(--font-display)] text-sm font-semibold text-white sm:text-base">
                {navItems.find((n) => n.id === section)?.label}
              </p>
            </div>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              className="relative rounded-xl border border-slate-700 bg-slate-900 p-2.5 text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-slate-950">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-2xl">
                <div className="border-b border-slate-800 px-4 py-3 text-sm font-semibold text-white">
                  Notifications
                </div>
                <div className="max-h-72 overflow-y-auto scrollbar-thin">
                  {notifications.length === 0 && (
                    <p className="px-4 py-8 text-center text-sm text-slate-500">
                      No notifications yet
                    </p>
                  )}
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => openNotification(n)}
                      className={`flex w-full items-start gap-3 border-b border-slate-800/80 px-4 py-3 text-left transition hover:bg-slate-800/50 ${
                        n.read ? "opacity-60" : ""
                      }`}
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                        <Bell className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm text-slate-200">
                          {n.message}
                        </span>
                        <span className="mt-0.5 block text-xs text-slate-500">
                          {relativeTime(n.createdAt)}
                        </span>
                      </span>
                      <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-slate-600" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">
          {section === "ingestion" && renderIngestion()}
          {section === "intake" && renderIntake()}
          {section === "listings" && renderListings()}
          {section === "pipeline" && renderPipeline()}
        </main>
      </div>

      {renderLeadDrawer()}
      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
