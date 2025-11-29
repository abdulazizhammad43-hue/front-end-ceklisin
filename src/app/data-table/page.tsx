"use client";

/**
 * DataTable & Report Defect UI
 *
 * Highlights:
 * - Image capture via in-app camera with timestamp overlay.
 * - Client-side timestamp rendering onto image via Canvas (configurable on/off, format, and position).
 * - Client-side compression/resizing before upload for faster transfers.
 * - Upload to local Next.js API, which saves under /public/uploads and returns a URL.
 * - Inline attach from the detail dialog to set Before/After images for a specific item.
 * - Sidebar workflow also supports save + attach.
 * - Progress column intentionally removed per user request.
 */

import { useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogActions,
  Chip,
  Container,
  Drawer,
  FormControl,
  IconButton,
  InputLabel,
  List,
  ListItemButton,
  ListItemText,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import TableSortLabel from "@mui/material/TableSortLabel";
import Checkbox from "@mui/material/Checkbox";
import Menu from "@mui/material/Menu";
import Divider from "@mui/material/Divider";
// Switch removed along with timestamp toggle
import SvgIcon, { SvgIconProps } from "@mui/material/SvgIcon";
import type { SelectChangeEvent } from "@mui/material/Select";
import { apiFetch, API_BASE } from "../../lib/api";

type ProjectStatus = 'On Progress' | 'Completed';
type DefectType = 'kolom' | 'balok' | 'plat';

interface Project {
  id: string;
  name: string;
  owner: string;
  status: ProjectStatus;
  updatedAt: string; // ISO date
  progress: number;
  defectType: DefectType;
  floor: number;
  zone: string;
  asDetail: string;
  createdAt: string; // ISO date
  timerHours?: number;
  photoBefore?: string;
  photoAfter?: string;
}

const projects: Project[] = [
  {
    id: "PRJ-1024",
    name: "Abdul Studio Platform Refresh",
    owner: "Aisyah F.",
    status: "On Progress" as const,
    updatedAt: "2025-10-02",
    progress: 64,
    defectType: 'kolom',
    floor: 14,
    zone: 'Zone 2',
    asDetail: 'A-B/1-2',
    createdAt: '2025-10-02',
    timerHours: 24,
    photoBefore: '/images/defects/kolom-before.jpg',
    photoAfter: undefined,
  },
  {
    id: "PRJ-1019",
    name: "Marketing Automation Rollout",
    owner: "Rizky N.",
    status: "On Progress" as const,
    updatedAt: "2025-09-28",
    progress: 28,
    defectType: 'balok',
    floor: 10,
    zone: 'Zone 3',
    asDetail: 'C-D/5-6',
    createdAt: '2025-09-28',
    timerHours: 48,
    photoBefore: '/images/defects/balok-before.jpg',
    photoAfter: undefined,
  },
  {
    id: "PRJ-1007",
    name: "Client Portal Migration",
    owner: "Siti K.",
    status: "Completed" as const,
    updatedAt: "2025-09-10",
    progress: 100,
    defectType: 'plat',
    floor: 8,
    zone: 'Zone 1',
    asDetail: 'E-F/7-8',
    createdAt: '2025-09-10',
    timerHours: undefined,
    photoBefore: '/images/defects/plat-before.jpg',
    photoAfter: '/images/defects/plat-after.jpg',
  },
  {
    id: "PRJ-0994",
    name: "Payments Compliance Audit",
    owner: "Bagas L.",
    status: "On Progress" as const,
    updatedAt: "2025-09-22",
    progress: 52,
    defectType: 'kolom',
    floor: 5,
    zone: 'Zone 4',
    asDetail: 'G-H/2-3',
    createdAt: '2025-09-22',
    timerHours: 12,
    photoBefore: '/images/defects/kolom-before-2.jpg',
    photoAfter: undefined,
  },
  {
    id: "PRJ-0985",
    name: "Mobile Dashboard Beta",
    owner: "Nadia P.",
    status: "On Progress" as const,
    updatedAt: "2025-09-05",
    progress: 15,
    defectType: 'balok',
    floor: 3,
    zone: 'Zone 2',
    asDetail: 'I-J/1-2',
    createdAt: '2025-09-05',
    timerHours: 24,
    photoBefore: '/images/defects/balok-before-2.jpg',
    photoAfter: undefined,
  },
];

// Helper for formatting dates consistently (SSR-safe)
// Use a fixed, locale-independent format to avoid hydration mismatch
const fmtDate = (iso: string) => {
  const d = new Date(iso);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

// Sidebar links removed per request
const sidebarLinks: never[] = [];

const notificationOptions = ['12', '24', '48', '72'] as const;
const MAX_CAPTURE_DIM = 1600;
const LAST_CAPTURE_KEY = 'reports.lastCapture.v1';

// Simpler, modern label styling suitable for light surfaces
const reportLabelStyles = {
  color: 'text.secondary',
  fontWeight: 600,
  letterSpacing: '0.02em',
};

const createReportFieldSx = (borderRadius = 2) => ({
  '& .MuiOutlinedInput-root': {
    bgcolor: 'common.white',
    borderRadius,
    transition: 'box-shadow .2s ease, border-color .2s ease',
    boxShadow: '0 0 0 0 rgba(56,189,248,0)',
    '& fieldset': {
      borderColor: 'rgba(2, 6, 23, 0.12)',
    },
    '&:hover fieldset': {
      borderColor: 'rgba(2, 6, 23, 0.28)',
    },
    '&.Mui-focused fieldset': {
      borderColor: 'primary.main',
    },
    '&.Mui-focused': {
      boxShadow: '0 0 0 3px rgba(56,189,248,0.25)',
    },
  },
  '& .MuiInputLabel-root': reportLabelStyles,
  '& .MuiInputLabel-root.Mui-focused': reportLabelStyles,
  '& .MuiInputLabel-root.MuiFormLabel-filled': reportLabelStyles,
});

const reportSelectLabelSx = {
  '& .MuiInputLabel-root': reportLabelStyles,
  '& .MuiInputLabel-root.Mui-focused': reportLabelStyles,
  '& .MuiInputLabel-root.MuiFormLabel-filled': reportLabelStyles,
};

// Backend mapping helpers for bridging UI enums to API enums
const toApiStatus = (status: ProjectStatus) => (status === 'Completed' ? 'COMPLETED' : 'ON_PROGRESS');
const fromApiStatus = (status?: string): ProjectStatus =>
  status === 'COMPLETED' ? 'Completed' : 'On Progress';
const toApiDefect = (defect: DefectType) => defect.toUpperCase();
const fromApiDefect = (defect?: string): DefectType => {
  const val = (defect || '').toLowerCase();
  return val === 'balok' || val === 'plat' ? (val as DefectType) : 'kolom';
};

const toAbsolute = (url?: string | null) =>
  url ? (url.startsWith('http') ? url : `${API_BASE}${url}`) : undefined;
const toRelative = (url?: string | null) =>
  url && url.startsWith(API_BASE) ? url.slice(API_BASE.length) : url || null;

const mapApiProjectToUi = (p: any): Project => ({
  id: p.id,
  name: p.name ?? '-',
  owner: p.owner ?? '-',
  status: fromApiStatus(p.status),
  updatedAt: p.updatedAt ?? new Date().toISOString(),
  progress: typeof p.progress === 'number' ? p.progress : 0,
  defectType: fromApiDefect(p.defectType),
  floor: typeof p.floor === 'number' ? p.floor : 0,
  zone: p.zone ?? '-',
  asDetail: p.asDetail ?? '-',
  createdAt: p.createdAt ?? p.updatedAt ?? new Date().toISOString(),
  timerHours: typeof p.timerHours === 'number' ? p.timerHours : undefined,
  photoBefore: toAbsolute(p.photoBeforeUrl),
  photoAfter: toAbsolute(p.photoAfterUrl),
});


type SidebarLink = never;

function MenuBarsIcon(props: SvgIconProps) {
  return (
    <SvgIcon {...props}>
      <path fill="currentColor" d="M4 7h16v2H4zm0 4h16v2H4zm0 4h16v2H4z" />
    </SvgIcon>
  );
}

function CloseGlyphIcon(props: SvgIconProps) {
  return (
    <SvgIcon {...props}>
      <path
        fill="currentColor"
        d="M6.41 4L4 6.41 9.59 12 4 17.59 6.41 20 12 14.41 17.59 20 20 17.59 14.41 12 20 6.41 17.59 4 12 9.59z"
      />
    </SvgIcon>
  );
}

function PlusGlyphIcon(props: SvgIconProps) {
  return (
    <SvgIcon {...props}>
      <path fill="currentColor" d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z" />
    </SvgIcon>
  );
}

function getStatusColor(
  status: ProjectStatus
): 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' {
  switch (status) {
    case 'Completed':
      return 'success';
    case 'On Progress':
      return 'info';
    default:
      return 'default';
  }
}

export default function DataTablePage() {
  // Drawer open/close state for the left sidebar
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<typeof notificationOptions[number]>('24');
  // Row item selected for the detail dialog
  const [selectedItem, setSelectedItem] = useState<Project | null>(null);
  // Filter for the top status pills
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'All'>('All');
  // Holds the last processed image (with timestamp) as a data URL for preview
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string | null>(null);
  // Timestamp configuration is fixed: format + bottom-left position
  const TS_FORMAT: 'YYYY-MM-DD HH:mm:ss' = 'YYYY-MM-DD HH:mm:ss';
  // Upload state for Save to Server action
  const [saving, setSaving] = useState(false);
  const [savedUrl, setSavedUrl] = useState<string | null>(null);
  // Target to attach the uploaded image (from sidebar controls)
  const [attachItemId, setAttachItemId] = useState<string>("");
  const [attachAs, setAttachAs] = useState<'before' | 'after'>('before');
  // Local overrides to reflect attached images immediately without mutating the seed array
  const [photoOverrides, setPhotoOverrides] = useState<Record<string, { photoBefore?: string; photoAfter?: string }>>({});
  // When uploading from the dialog, keep intent (item + before/after) to auto-attach after processing
  const [pendingAttach, setPendingAttach] = useState<null | { itemId: string; as: 'before' | 'after' }>(null);
  // In-app camera dialog state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraOverlayTs, setCameraOverlayTs] = useState<string>("");
  // Detail camera states (separate from sidebar camera)
  const [detailCameraOpen, setDetailCameraOpen] = useState(false);
  const [detailCameraReady, setDetailCameraReady] = useState(false);
  const [detailCameraFacing, setDetailCameraFacing] = useState<'environment' | 'user'>('environment');
  const [detailCameraError, setDetailCameraError] = useState<string | null>(null);
  const detailVideoRef = useRef<HTMLVideoElement | null>(null);
  const [detailCameraOverlayTs, setDetailCameraOverlayTs] = useState<string>("");

  // Hydrate last captured preview so the sidebar never looks empty
  useEffect(() => {
    try {
      if (typeof window === 'undefined') return;
      const cached = localStorage.getItem(LAST_CAPTURE_KEY);
      if (cached) setUploadedPhotoUrl(cached);
    } catch (err) {
      console.warn('Failed to hydrate last capture', err);
    }
  }, []);

  // Live timestamp overlay while camera dialog is open (bottom-left)
  useEffect(() => {
    if (!cameraOpen) return;
    const tick = () => setCameraOverlayTs(formatTs(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [cameraOpen]);

  // Ensure camera stream starts when dialog opens and stops when it closes
  useEffect(() => {
    if (cameraOpen) {
      // small delay to ensure <video> is mounted
      const t = setTimeout(() => startCamera(cameraFacing), 50);
      return () => clearTimeout(t);
    } else {
      stopCamera();
    }
  }, [cameraOpen, cameraFacing]);

  // Detail camera timers and lifecycle
  useEffect(() => {
    if (!detailCameraOpen) return;
    const tick = () => setDetailCameraOverlayTs(formatTs(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [detailCameraOpen]);

  useEffect(() => {
    if (detailCameraOpen) {
      const t = setTimeout(() => startDetailCamera(detailCameraFacing), 50);
      return () => clearTimeout(t);
    } else {
      stopDetailCamera();
    }
  }, [detailCameraOpen, detailCameraFacing]);

  const stopCamera = () => {
    const stream = videoRef.current?.srcObject as MediaStream | null | undefined;
    if (stream) stream.getTracks().forEach((t) => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraReady(false);
  };

  // Ensure a video element has real frame dimensions before capturing
  const ensureVideoReady = async (video: HTMLVideoElement) => {
    const hasFrame = () =>
      Boolean(video.videoWidth && video.videoHeight && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA);
    if (hasFrame()) { setCameraReady(true); return; }
    try { await video.play(); } catch {}
    await new Promise((resolve) => {
      let timer: ReturnType<typeof setTimeout>;
      const onFrame = () => { cleanup(); resolve(null); };
      const cleanup = () => {
        video.removeEventListener('loadedmetadata', onFrame);
        video.removeEventListener('loadeddata', onFrame);
        video.removeEventListener('timeupdate', onFrame);
        clearTimeout(timer);
      };
      video.addEventListener('loadedmetadata', onFrame, { once: true });
      video.addEventListener('loadeddata', onFrame, { once: true });
      video.addEventListener('timeupdate', onFrame, { once: true });
      timer = setTimeout(onFrame, 700);
    });
    if (hasFrame()) setCameraReady(true);
  };

  const startCamera = async (facing: 'environment' | 'user') => {
    try {
      setCameraError(null);
      setCameraReady(false);
      const constraints: MediaStreamConstraints = {
        video: { facingMode: { ideal: facing } as any },
        audio: false,
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        // Ensure autoplay works across browsers
        try { await video.play(); } catch {}
        video.onloadedmetadata = () => {
          try { video.play(); } catch {}
          if (video.videoWidth && video.videoHeight) setCameraReady(true);
        };
        // As a last resort, check after a short delay whether frames are visible
        setTimeout(() => {
          if (video.videoWidth === 0 || video.videoHeight === 0) {
            setCameraError('Camera stream active but no frames. Try Flip Camera.');
            setCameraReady(false);
          }
        }, 500);
      }
    } catch (e: any) {
      console.error('Camera error', e);
      if (facing === 'environment') {
        // fallback to user-facing camera if environment fails
        startCamera('user');
      } else {
        setCameraError(e?.message ?? 'Cannot access camera');
        setCameraReady(false);
      }
    }
  };

  const openCameraDialog = async () => {
    setCameraOpen(true);
    setCameraFacing('environment');
    setCameraReady(false);
    setTimeout(() => startCamera('environment'), 0);
  };

  const closeCameraDialog = () => {
    stopCamera();
    setCameraOpen(false);
  };

  // Detail camera controls
  const stopDetailCamera = () => {
    const stream = detailVideoRef.current?.srcObject as MediaStream | null | undefined;
    if (stream) stream.getTracks().forEach((t) => t.stop());
    if (detailVideoRef.current) detailVideoRef.current.srcObject = null;
    setDetailCameraReady(false);
  };
  const startDetailCamera = async (facing: 'environment' | 'user') => {
    try {
      setDetailCameraError(null);
      setDetailCameraReady(false);
      const constraints: MediaStreamConstraints = { video: { facingMode: { ideal: facing } as any }, audio: false };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      const video = detailVideoRef.current;
      if (video) {
        video.srcObject = stream;
        try { await video.play(); } catch {}
        video.onloadedmetadata = () => { try { video.play(); } catch {}; if (video.videoWidth && video.videoHeight) setDetailCameraReady(true); };
        setTimeout(() => {
          if (video.videoWidth === 0 || video.videoHeight === 0) {
            setDetailCameraError('Camera stream active but no frames. Try Flip Camera.');
            setDetailCameraReady(false);
          }
        }, 500);
      }
    } catch (e: any) {
      console.error('Camera error', e);
      if (facing === 'environment') {
        startDetailCamera('user');
      } else {
        setDetailCameraError(e?.message ?? 'Cannot access camera');
        setDetailCameraReady(false);
      }
    }
  };
  const openDetailCameraDialog = () => { setDetailCameraOpen(true); setDetailCameraFacing('environment'); setDetailCameraReady(false); setTimeout(() => startDetailCamera('environment'), 50); };
  const closeDetailCameraDialog = () => { stopDetailCamera(); setDetailCameraOpen(false); };

  // Detail camera open/close helpers already declared above — duplicate removed

  // Data rows rendered in the table (seeded from projects)
  const [rows, setRows] = useState<Project[]>(projects);

  // Simple sorting state (floor only for now)
  const [sortBy, setSortBy] = useState<'none' | 'floor'>('none');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  // Floor filter (multi-select). Keep as strings for simpler Select typing.
  const [selectedFloors, setSelectedFloors] = useState<string[]>([]);
  const [filterAnchorEl, setFilterAnchorEl] = useState<null | HTMLElement>(null);

  // Report Defect form state
  const [reportTitle, setReportTitle] = useState("");
  const [reportDefectType, setReportDefectType] = useState<'kolom' | 'balok' | 'plat' | ''>('');
  const [reportFloor, setReportFloor] = useState("");
  const [reportZone, setReportZone] = useState("");
  const [reportAsDetail, setReportAsDetail] = useState("");

  useEffect(() => {
    if (selectedItem) setAttachItemId(selectedItem.id);
  }, [selectedItem]);

  // Persist rows to localStorage and hydrate on mount; fallback to API if LS empty
  const LS_KEY = 'reports.rows.v1';
  useEffect(() => {
    let hydrated = false;
    try {
      const raw = typeof window !== 'undefined' ? localStorage.getItem(LS_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const migrated = (parsed as Project[]).map((r) =>
            (r as any).status === 'New' ? { ...r, status: 'On Progress' as ProjectStatus } : r
          );
          setRows(migrated);
          hydrated = true;
        }
      }
    } catch (e) {
      console.error('Failed to load from localStorage', e);
    }
    if (!hydrated) {
      (async () => {
        try {
          const res = await apiFetch('/projects', { cache: 'no-store' as RequestCache });
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data) && data.length) setRows(data.map(mapApiProjectToUi));
          }
        } catch (err) {
          console.error('Failed to load from backend', err);
          // ignore if API not available
        }
      })();
    }
  }, []);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') localStorage.setItem(LS_KEY, JSON.stringify(rows));
    } catch (e) {
      console.error('Failed to save to localStorage', e);
    }
  }, [rows]);

  // Optional: persist all reports to API (JSON file) when we change rows
  const saveReports = async (nextRows: Project[]) => {
    try {
      const payload = nextRows.map((r) => ({
        id: r.id,
        name: r.name,
        owner: r.owner,
        status: toApiStatus(r.status),
        defectType: toApiDefect(r.defectType),
        floor: r.floor,
        zone: r.zone,
        asDetail: r.asDetail,
        progress: r.progress,
        timerHours: r.timerHours ?? null,
        photoBeforeUrl: toRelative(r.photoBefore),
        photoAfterUrl: toRelative(r.photoAfter),
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      }));
      await apiFetch('/projects', {
        method: 'PUT',
        body: JSON.stringify({ rows: payload }),
      });
    } catch (err) {
      console.error('Failed to persist projects to backend', err);
    }
  };

  // Primary plus button opens the in-app camera dialog
  const handleOpenCamera = () => {
    openCameraDialog();
  };

  // Draw timestamp on the selected image and return a data URL
  /**
   * formatTs
   * Lightweight date formatting without external libraries.
   */
  const formatTs = (d: Date) => {
    // Fixed format: YYYY-MM-DD HH:mm:ss
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
  };

  // Upload helper for dialog auto flow
  /**
   * uploadDataUrl
   * - Sends the processed data URL to the API to persist in /public/uploads.
   * - Returns a relative URL for immediate use in the UI.
   */
  const uploadDataUrl = async (dataUrl: string): Promise<string> => {
    const res = await apiFetch('/upload', {
      method: 'POST',
      body: JSON.stringify({ dataUrl }),
    });
    if (!res.ok) throw new Error('Upload failed');
    const json = await res.json();
    const raw = json.url as string;
    return raw.startsWith('http') ? raw : `${API_BASE}${raw}`;
  };

  const saveLastCapture = (dataUrl: string) => {
    try {
      if (typeof window !== 'undefined') localStorage.setItem(LAST_CAPTURE_KEY, dataUrl);
    } catch {}
  };

  const bitmapToCanvas = (bitmap: ImageBitmap) => {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Cannot create canvas context');
    ctx.drawImage(bitmap, 0, 0);
    if (typeof bitmap.close === 'function') {
      try { bitmap.close(); } catch {}
    }
    return canvas;
  };

  const resizeCanvas = (source: HTMLCanvasElement, maxDim = MAX_CAPTURE_DIM) => {
    const { width: srcW, height: srcH } = source;
    const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
    if (scale === 1) return source;
    const w = Math.round(srcW * scale);
    const h = Math.round(srcH * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Cannot create canvas context');
    ctx.drawImage(source, 0, 0, w, h);
    return canvas;
  };

  // Try to grab a real frame; prefer ImageCapture (mobile reliable) then grabFrame then video draw
  const captureFrameToCanvas = async (video: HTMLVideoElement) => {
    const stream = video.srcObject as MediaStream | null;
    const track = stream?.getVideoTracks?.()[0];
    const ImageCaptureCtor = (typeof window !== 'undefined' ? (window as any).ImageCapture : undefined);
    if (track && ImageCaptureCtor) {
      try {
        const imgCapture = new ImageCaptureCtor(track);
        try {
          const blob: Blob = await imgCapture.takePhoto();
          const bitmap = await createImageBitmap(blob);
          return resizeCanvas(bitmapToCanvas(bitmap));
        } catch {
          const frame = await imgCapture.grabFrame();
          return resizeCanvas(bitmapToCanvas(frame));
        }
      } catch (err) {
        console.warn('ImageCapture failed, falling back to video frame', err);
      }
    }

    // Video fallback with aggressive frame wait
    await ensureVideoReady(video);
    const waitForDims = async () => {
      let attempts = 0;
      while (attempts < 10) {
        if (video.videoWidth && video.videoHeight) return;
        await new Promise((r) => setTimeout(r, 80));
        attempts += 1;
      }
    };
    await waitForDims();
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
    }
    const srcW = video.videoWidth || video.clientWidth || 1280;
    const srcH = video.videoHeight || video.clientHeight || 720;
    if (!srcW || !srcH) throw new Error('Camera frame unavailable. Try Flip Camera.');
    const canvas = document.createElement('canvas');
    canvas.width = srcW;
    canvas.height = srcH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Cannot create canvas context');
    const drawFrame = () => ctx.drawImage(video, 0, 0, srcW, srcH);
    try { drawFrame(); } catch { await new Promise((resolve) => requestAnimationFrame(() => resolve(null))); drawFrame(); }
    return resizeCanvas(canvas);
  };

  // Add timestamp overlay and return data URL
  const canvasToStampedDataUrl = (canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Cannot create canvas context');
    const now = new Date();
    const ts = formatTs(now);
    const fontSize = Math.max(16, Math.round(canvas.width * 0.035));
    ctx.font = `${fontSize}px sans-serif`;
    ctx.textBaseline = 'bottom';
    const padding = Math.max(8, Math.round(fontSize * 0.4));
    const metrics = ctx.measureText(ts);
    const textWidth = metrics.width;
    const textHeight = fontSize;
    const x = padding;
    const y = canvas.height - padding;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(x - padding * 0.5, y - textHeight - padding * 0.5, textWidth + padding, textHeight + padding);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(ts, x, y);
    return canvas.toDataURL('image/jpeg', 0.85);
  };

  // Reusable: apply a captured/stamped dataUrl to UI and upload/attach flows
  const applyCapturedDataUrl = async (dataUrl: string) => {
    setUploadedPhotoUrl(dataUrl);
    setSavedUrl(dataUrl);
    saveLastCapture(dataUrl);
    if (!isSidebarOpen) setSidebarOpen(true);

    try {
      const url = await uploadDataUrl(dataUrl);
      setSavedUrl(url);
      if (pendingAttach) {
        setPhotoOverrides((prev) => {
          const existing = prev[pendingAttach.itemId] ?? {};
          const updated = { ...existing } as { photoBefore?: string; photoAfter?: string };
          if (pendingAttach.as === 'before') updated.photoBefore = url;
          else updated.photoAfter = url;
          return { ...prev, [pendingAttach.itemId]: updated };
        });
        const nowIso = new Date().toISOString();
        setRows((prev) => {
          const next = prev.map((r) =>
            r.id === pendingAttach.itemId
              ? {
                  ...r,
                  photoBefore: pendingAttach.as === 'before' ? url : r.photoBefore,
                  photoAfter: pendingAttach.as === 'after' ? url : r.photoAfter,
                  owner: 'You',
                  updatedAt: nowIso,
                }
              : r
          );
          saveReports(next);
          return next;
        });
        if (selectedItem && selectedItem.id === pendingAttach.itemId) {
          setSelectedItem({
            ...selectedItem,
            photoBefore: pendingAttach.as === 'before' ? url : selectedItem.photoBefore,
            photoAfter: pendingAttach.as === 'after' ? url : selectedItem.photoAfter,
            owner: 'You',
            updatedAt: nowIso,
          } as any);
        }
        try {
          await saveAttachmentMetadata({
            itemId: pendingAttach.itemId,
            as: pendingAttach.as,
            url,
            withTimestamp: true,
            tsFormat: TS_FORMAT,
            tsPosition: 'bottom-left',
            atISO: new Date().toISOString(),
          });
        } catch (err) {
          console.error('Failed to save attachment metadata', err);
        }
        setAttachItemId(pendingAttach.itemId);
        setAttachAs(pendingAttach.as);
        setPendingAttach(null);
      }
    } catch (err) {
      console.error('Upload failed, showing local preview', err);
      setCameraError('Upload failed, showing local preview');
    }
  };

  // File upload fallback (mobile gallery / desktop file picker)
  // File picker fallback removed per request

  // Capture current video frame, apply timestamp overlay and compression
  const handleCaptureFromCamera = async () => {
    setCameraError(null);
    let dataUrl: string | null = null;
    try {
      const video = videoRef.current;
      if (!video) { setCameraError('Camera not ready'); return; }
      if (!video.srcObject) { setCameraError('Camera stream unavailable. Reopen the camera.'); return; }
      const canvas = await captureFrameToCanvas(video);
      setCameraReady(true);

      dataUrl = canvasToStampedDataUrl(canvas);
      await applyCapturedDataUrl(dataUrl);
      closeCameraDialog();
    } catch (e: any) {
      console.error('Capture failed', e);
      setCameraError(e?.message ?? 'Capture failed');
      if (dataUrl) {
        await applyCapturedDataUrl(dataUrl);
      }
    }
  };

  /**
   * uploadToServer (sidebar button)
   * - Convenience action to upload the last preview image.
   */
  const uploadToServer = async () => {
    if (!uploadedPhotoUrl) return;
    setSaving(true);
    setSavedUrl(null);
    try {
      const url = await uploadDataUrl(uploadedPhotoUrl);
      setSavedUrl(url);
    } catch (e) {
      console.error(e);
      alert('Gagal upload ke server');
    } finally {
      setSaving(false);
    }
  };

  /**
   * attachToItem (sidebar)
   * - Applies the last saved URL to the selected item as Before/After
   *   and persists a log entry via /api/attach for auditing.
   */
  const attachToItem = () => {
    if (!savedUrl || !attachItemId) return;
    setPhotoOverrides((prev) => {
      const existing = prev[attachItemId] ?? {};
      const updated = { ...existing };
      if (attachAs === 'before') updated.photoBefore = savedUrl;
      else updated.photoAfter = savedUrl;
      return { ...prev, [attachItemId]: updated };
    });
    // Mirror into rows so it persists
    setRows((prev) => {
      const updated = prev.map((r) =>
        r.id === attachItemId
          ? {
              ...r,
              photoBefore: attachAs === 'before' ? (savedUrl as string) : r.photoBefore,
              photoAfter: attachAs === 'after' ? (savedUrl as string) : r.photoAfter,
              updatedAt: new Date().toISOString(),
            }
          : r
      );
      // fire-and-forget save
      saveReports(updated);
      return updated;
    });
    // Persist metadata
    saveAttachmentMetadata({
      itemId: attachItemId,
      as: attachAs,
      url: savedUrl,
      withTimestamp: true,
      tsFormat: TS_FORMAT,
      tsPosition: 'bottom-left',
      atISO: new Date().toISOString(),
    }).catch((e) => console.error('Failed to save attachment metadata', e));
  };

  /**
   * saveAttachmentMetadata
   * - Stores a simple JSON log of attachments. Replace with DB in production.
   */
  const saveAttachmentMetadata = async (payload: {
    itemId: string;
    as: 'before' | 'after';
    url: string;
    withTimestamp: boolean;
    tsFormat: string;
    tsPosition: string;
    atISO: string;
  }) => {
    await apiFetch('/attachments', {
      method: 'POST',
      body: JSON.stringify({
        projectId: payload.itemId,
        type: payload.as.toUpperCase(),
        url: toRelative(payload.url),
        withTimestamp: payload.withTimestamp,
        tsFormat: payload.tsFormat,
        tsPosition: payload.tsPosition,
        atISO: payload.atISO,
      }),
    });
  };

  const handleNotificationChange = (event: SelectChangeEvent<typeof notificationOptions[number]>) => {
    setSelectedNotification(event.target.value);
  };

  const toggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  // Update status from Detail dialog dropdown and persist
  const handleDialogStatusChange = (value: ProjectStatus) => {
    if (!selectedItem) return;
    const updated: Project = { ...selectedItem, status: value, updatedAt: new Date().toISOString() } as Project;
    setSelectedItem(updated);
    setRows((prev) => {
      const next = prev.map((r) => (r.id === updated.id ? updated : r));
      saveReports(next);
      return next;
    });
  };

  // Create a new table row from the Report Defect form
  const handleSubmitReport = () => {
    if (!reportTitle || !reportDefectType) {
      alert('Mohon isi Title dan Defect Type');
      return;
    }
    // Generate a simple unique ID
    const genId = () => {
      let id: string;
      do {
        const n = Math.floor(1000 + Math.random() * 9000);
        id = `PRJ-${n}`;
      } while (rows.some(r => r.id === id));
      return id;
    };
    const now = new Date();
    const iso = now.toISOString();
    const newRow: Project = {
      id: genId(),
      name: reportTitle,
      owner: 'You',
      status: 'On Progress',
      updatedAt: iso,
      progress: 0,
      defectType: reportDefectType,
      floor: reportFloor ? Number(reportFloor) : 0,
      zone: reportZone || '-',
      asDetail: reportAsDetail || '-',
      createdAt: iso,
      timerHours: Number(selectedNotification),
      photoBefore: savedUrl ?? undefined,
      photoAfter: undefined,
    };
    setRows(prev => {
      const next = [...prev, newRow];
      saveReports(next);
      return next;
    });
    // Reset basic form fields (keep uploaded preview and savedUrl for optional attach)
    setReportTitle("");
    setReportDefectType('');
    setReportFloor("");
    setReportZone("");
    setReportAsDetail("");
    // Ensure the newly created item is targetable for attach dropdown
    setAttachItemId(newRow.id);
  };

  const statusCounts = rows.reduce(
    (acc, p) => {
      acc[p.status] = (acc[p.status] ?? 0) + 1;
      return acc;
    },
    { 'On Progress': 0, Completed: 0 } as Record<ProjectStatus, number>
  );

  // Prepare rows after filter + optional sort
  const availableFloors = Array.from(new Set(rows.map((r) => r.floor))).sort((a, b) => a - b);
  const filteredRows = rows
    .filter((p) => statusFilter === 'All' || p.status === statusFilter)
    .filter((p) => selectedFloors.length === 0 || selectedFloors.includes(String(p.floor)));
  const displayRows = sortBy === 'floor'
    ? [...filteredRows].sort((a, b) => (sortDir === 'asc' ? (a.floor - b.floor) : (b.floor - a.floor)))
    : filteredRows;

  const toggleSortByFloor = () => {
    if (sortBy !== 'floor') {
      setSortBy('floor');
      setSortDir('asc');
    } else {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    }
  };

  const toggleFloorFilter = (floor: number) => {
    setSelectedFloors((prev) => {
      const key = String(floor);
      return prev.includes(key) ? prev.filter((v) => v !== key) : [...prev, key];
    });
  };

  return (
    <Box
      component="main"
      sx={{
        minHeight: "100vh",
        bgcolor: "white",
        py: { xs: 6, md: 10 },
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={4}>
          <Stack direction={{ xs: "column", md: "row" }} spacing={3} justifyContent="space-between">
            <Stack spacing={1}>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <IconButton
                  color="inherit"
                  onClick={toggleSidebar}
                  sx={{
                    border: "1px solid",
                    borderColor: "rgba(15,23,42,0.16)",
                    borderRadius: 3,
                    width: 48,
                    height: 48,
                  }}
                  aria-label="Toggle navigation sidebar"
                >
                  {isSidebarOpen ? <CloseGlyphIcon fontSize="small" /> : <MenuBarsIcon fontSize="small" />}
                </IconButton>
                <Typography variant="overline" sx={{ letterSpacing: "0.35em", color: "text.secondary", fontWeight: 600 }}>
                  Project overview
                </Typography>
              </Stack>
              <Typography variant="h4" sx={{ fontWeight: 700 }}>
                Checklisin Yuk!
              </Typography>
              {/* Subtitle removed per request */}
            </Stack>
            {/* Action buttons removed per request */}
          </Stack>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', sm: 'center' }}>
            <Stack direction="row" spacing={1}>
              <Button variant="outlined" size="small" onClick={(e) => setFilterAnchorEl(e.currentTarget)} sx={{ textTransform: 'none', borderRadius: 9999 }}>
                Filter Floor{selectedFloors.length ? ` (${selectedFloors.length})` : ''}
              </Button>
              <Menu anchorEl={filterAnchorEl} open={Boolean(filterAnchorEl)} onClose={() => setFilterAnchorEl(null)}>
                <MenuItem onClick={() => { setSelectedFloors([]); }}>
                  <ListItemText primary="All Floors" />
                </MenuItem>
                <Divider />
                {availableFloors.map((f) => {
                  const key = String(f);
                  const checked = selectedFloors.includes(key);
                  return (
                    <MenuItem key={key} onClick={() => toggleFloorFilter(f)}>
                      <Checkbox size="small" checked={checked} />
                      <ListItemText primary={`Floor ${key}`} />
                    </MenuItem>
                  );
                })}
              </Menu>
            </Stack>
            <FormControl size="small" sx={{ minWidth: 160 }}>
              <InputLabel id="sort-floor-label">Sortir Floor</InputLabel>
              <Select
                labelId="sort-floor-label"
                label="Sortir Floor"
                value={sortBy === 'floor' ? (sortDir === 'asc' ? 'floor-asc' : 'floor-desc') : 'none'}
                onChange={(e) => {
                  const v = e.target.value as 'none' | 'floor-asc' | 'floor-desc';
                  if (v === 'none') { setSortBy('none'); }
                  else if (v === 'floor-asc') { setSortBy('floor'); setSortDir('asc'); }
                  else { setSortBy('floor'); setSortDir('desc'); }
                }}
              >
                <MenuItem value={'none'}>None</MenuItem>
                <MenuItem value={'floor-asc'}>Floor ?</MenuItem>
                <MenuItem value={'floor-desc'}>Floor ?</MenuItem>
              </Select>
            </FormControl>
            {/* Removed 'New' status filter */}
            <Button
              variant="contained"
              disableElevation
              sx={{
                borderRadius: 9999,
                px: 3,
                bgcolor: statusFilter === 'All' ? '#0ea5e9' : '#38bdf8',
                color: 'common.white',
                textTransform: 'none',
                '&:hover': { bgcolor: '#0ea5e9' },
              }}
              onClick={() => setStatusFilter('All')}
            >
              {rows.length} Semua Data
            </Button>
            <Button
              variant="contained"
              disableElevation
              sx={{
                borderRadius: 9999,
                px: 3,
                bgcolor: statusFilter === 'On Progress' ? '#0ea5e9' : '#38bdf8',
                color: 'common.white',
                textTransform: 'none',
                '&:hover': { bgcolor: '#0ea5e9' },
              }}
              onClick={() => setStatusFilter('On Progress')}
            >
              {statusCounts['On Progress']} On Progress
            </Button>
            <Button
              variant="contained"
              disableElevation
              sx={{
                borderRadius: 9999,
                px: 3,
                bgcolor: statusFilter === 'Completed' ? '#0ea5e9' : '#38bdf8',
                color: 'common.white',
                textTransform: 'none',
                '&:hover': { bgcolor: '#0ea5e9' },
              }}
              onClick={() => setStatusFilter('Completed')}
            >
              {statusCounts['Completed']} Done
            </Button>
          </Stack>

          <TableContainer component={Paper} elevation={12} sx={{ borderRadius: 1 }}>
            <Table size="medium">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700, textTransform: "uppercase", fontSize: 12, letterSpacing: "0.1em", color: "text.secondary" }}>
                    DEFECT
                  </TableCell>
                  <TableCell sx={{ width: 100, fontWeight: 700, textTransform: "uppercase", fontSize: 12, letterSpacing: "0.1em", color: "text.secondary" }}>
                    <TableSortLabel
                      active={sortBy === 'floor'}
                      direction={sortBy === 'floor' ? sortDir : 'asc'}
                      onClick={toggleSortByFloor}
                    >
                      Floor
                    </TableSortLabel>
                  </TableCell>
                  <TableCell sx={{ width: 160, fontWeight: 700, textTransform: "uppercase", fontSize: 12, letterSpacing: "0.1em", color: "text.secondary" }}>
                    Upload by
                  </TableCell>
                  <TableCell sx={{ width: 140, fontWeight: 700, textTransform: "uppercase", fontSize: 12, letterSpacing: "0.1em", color: "text.secondary" }}>
                    Status
                  </TableCell>
                  
                  <TableCell sx={{ width: 160, fontWeight: 700, textTransform: "uppercase", fontSize: 12, letterSpacing: "0.1em", color: "text.secondary" }}>
                    Updated
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {displayRows.map((project) => (
                  <TableRow
                    key={project.id}
                    hover
                    onClick={() => setSelectedItem(project)}
                    sx={{ '&:last-of-type td': { border: 0 }, cursor: 'pointer' }}
                  >
                    <TableCell>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        {project.defectType}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ fontWeight: 500 }}>{project.floor}</TableCell>
                    <TableCell sx={{ fontWeight: 500 }}>{project.owner}</TableCell>
                    <TableCell>
                      <Chip
                        label={project.status === 'Completed' ? 'Done' : project.status}
                        color={getStatusColor(project.status)}
                        sx={{ borderRadius: 3, fontWeight: 600 }}
                      />
                    </TableCell>
                    <TableCell sx={{ color: 'text.secondary', fontWeight: 500 }}>
                      {fmtDate(project.updatedAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <Dialog open={!!selectedItem} onClose={() => setSelectedItem(null)} maxWidth="md" fullWidth>
            <DialogTitle sx={{ fontWeight: 700 }}>Detail Defect</DialogTitle>
            <DialogContent dividers>
              {selectedItem && (
                <Stack spacing={2.5}>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3}>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>Title</Typography>
                      <Typography sx={{ fontWeight: 600, textTransform: 'capitalize' }}>{selectedItem.defectType}</Typography>
                    </Box>
                    <Box sx={{ minWidth: 100 }}>
                      <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>Floor</Typography>
                      <Typography sx={{ fontWeight: 600 }}>{selectedItem.floor}</Typography>
                    </Box>
                    <Box sx={{ minWidth: 140 }}>
                      <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>Zone</Typography>
                      <Typography sx={{ fontWeight: 600 }}>{selectedItem.zone}</Typography>
                    </Box>
                    <Box sx={{ minWidth: 160 }}>
                      <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>As</Typography>
                      <Typography sx={{ fontWeight: 600 }}>{selectedItem.asDetail}</Typography>
                    </Box>
                  </Stack>

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3}>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="subtitle2" sx={{ color: 'text.secondary', mb: 1 }}>Photo (Before)</Typography>
                      {(() => { const o = photoOverrides[selectedItem.id]?.photoBefore ?? selectedItem.photoBefore; return o; })() ? (
                        <Box component="img" src={photoOverrides[selectedItem.id]?.photoBefore ?? selectedItem.photoBefore!} alt="Before" sx={{ width: '100%', maxHeight: 260, objectFit: 'cover', borderRadius: 2, border: '1px solid', borderColor: 'divider' }} />
                      ) : (
                        <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderStyle: 'dashed' }}>No image</Paper>
                      )}
                      {/* Per-photo metadata */}
                      <Paper elevation={0} sx={{ mt: 1, p: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                        <Stack direction="row" spacing={2}>
                          <Box sx={{ minWidth: 220 }}>
                            <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>Uploaded By</Typography>
                            <Typography sx={{ fontWeight: 600 }}>{selectedItem.owner}</Typography>
                          </Box>
                          <Box sx={{ minWidth: 220 }}>
                            <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>Upload Date</Typography>
                            <Typography sx={{ fontWeight: 600 }}>{fmtDate(selectedItem.createdAt)}</Typography>
                          </Box>
                        </Stack>
                      </Paper>
                      {/* Before photo actions removed; managed via sidebar */}
                    </Box>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="subtitle2" sx={{ color: 'text.secondary', mb: 1 }}>Photo (After)</Typography>
                      {(photoOverrides[selectedItem.id]?.photoAfter ?? selectedItem.photoAfter) ? (
                        <Box component="img" src={photoOverrides[selectedItem.id]?.photoAfter ?? selectedItem.photoAfter!} alt="After" sx={{ width: '100%', maxHeight: 260, objectFit: 'cover', borderRadius: 2, border: '1px solid', borderColor: 'divider' }} />
                      ) : (
                        <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderStyle: 'dashed' }}>No image</Paper>
                      )}
                      {/* Per-photo metadata */}
                      <Paper elevation={0} sx={{ mt: 1, p: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                        <Stack direction="row" spacing={2}>
                          <Box sx={{ minWidth: 220 }}>
                            <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>Uploaded By</Typography>
                            <Typography sx={{ fontWeight: 600 }}>{selectedItem.owner}</Typography>
                          </Box>
                          <Box sx={{ minWidth: 220 }}>
                            <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>Upload Date</Typography>
                            <Typography sx={{ fontWeight: 600 }}>{fmtDate(selectedItem.updatedAt)}</Typography>
                          </Box>
                        </Stack>
                      </Paper>
                      <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                        <Button variant="outlined" size="small" sx={{ textTransform: 'none' }}
                          onClick={() => { setPendingAttach({ itemId: selectedItem.id, as: 'after' }); openDetailCameraDialog(); }}>
                          Take Photo
                        </Button>
                      </Stack>
                    </Box>
                  </Stack>

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3}>
                    
                    <Box sx={{ minWidth: 220 }}>
                      <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>Status</Typography>
                      <FormControl fullWidth size="small">
                        <Select
                          value={selectedItem.status}
                          onChange={(e) => handleDialogStatusChange(e.target.value as ProjectStatus)}
                          displayEmpty
                          sx={{
                            bgcolor: 'common.white',
                            '& .MuiOutlinedInput-root': {
                              borderRadius: 2,
                              '& fieldset': { borderColor: 'rgba(2, 6, 23, 0.12)' },
                              '&:hover fieldset': { borderColor: 'rgba(2, 6, 23, 0.28)' },
                              '&.Mui-focused fieldset': { borderColor: 'primary.main' },
                            },
                          }}
                        >
                          <MenuItem value={'On Progress'}>On Progress</MenuItem>
                          <MenuItem value={'Completed'} disabled={!((photoOverrides[selectedItem.id]?.photoAfter ?? selectedItem.photoAfter))}>Done</MenuItem>
                        </Select>
                      </FormControl>
                    </Box>
                    {(selectedItem.status === 'On Progress') && (
                      <Box sx={{ minWidth: 220 }}>
                        <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>Timer</Typography>
                        <Typography sx={{ fontWeight: 600 }}>{selectedItem.timerHours ?? '-'} hours</Typography>
                      </Box>
                    )}
                  </Stack>
                </Stack>
              )}
            </DialogContent>
          </Dialog>
        </Stack>
      </Container>

      <Drawer
        anchor="left"
        open={isSidebarOpen}
        onClose={closeSidebar}
        PaperProps={{
          sx: {
            width: 340,
            p: 2.5,
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
            backgroundImage: 'none',
            borderRadius: 0,
            borderRight: 'none',
            borderLeft: '1px solid',
            borderColor: 'divider',
            boxShadow: '4px 0 16px rgba(2, 6, 23, 0.06)',
          },
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Report Defect
          </Typography>
          <IconButton onClick={closeSidebar} aria-label="Close navigation sidebar">
            <CloseGlyphIcon fontSize="small" />
          </IconButton>
        </Stack>
        {/* Sidebar links removed */}
        <Paper elevation={6} sx={{ mt: 1, p: 2, borderRadius: 1, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', boxShadow: '0 8px 24px rgba(2, 6, 23, 0.12)', display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary' }}>
            Quick Form
          </Typography>
          <TextField
            label="Title"
            placeholder="Describe the issue"
            fullWidth
            size="small"
            variant="outlined"
            sx={createReportFieldSx(1)}
            value={reportTitle}
            onChange={(e) => setReportTitle(e.target.value)}
          />
          <FormControl fullWidth size="small" sx={reportSelectLabelSx}>
            <InputLabel id="defect-type-label">Defect Type</InputLabel>
            <Select
              labelId="defect-type-label"
              label="Defect Type"
              value={reportDefectType}
              onChange={(e) => setReportDefectType(e.target.value as 'kolom' | 'balok' | 'plat' | '')}
              sx={{
                bgcolor: 'common.white',
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                  transition: 'box-shadow .2s ease, border-color .2s ease',
                  boxShadow: '0 0 0 0 rgba(56,189,248,0)',
                  '& fieldset': { borderColor: 'rgba(2, 6, 23, 0.12)' },
                  '&:hover fieldset': { borderColor: 'rgba(2, 6, 23, 0.28)' },
                  '&.Mui-focused fieldset': { borderColor: 'primary.main' },
                  '&.Mui-focused': { boxShadow: '0 0 0 3px rgba(56,189,248,0.25)' },
                },
              }}
            >
              <MenuItem value={'kolom'}>Kolom</MenuItem>
              <MenuItem value={'balok'}>Balok</MenuItem>
              <MenuItem value={'plat'}>Plat</MenuItem>
            </Select>
          </FormControl>
          <Stack direction="column" spacing={1.5}>
            <TextField
              label="Floor"
              placeholder="Level"
              fullWidth
              size="small"
              variant="outlined"
              sx={createReportFieldSx()}
              value={reportFloor}
              onChange={(e) => setReportFloor(e.target.value)}
              inputProps={{ style: { textTransform: 'capitalize' } }}
            />
            <TextField
              label="Zone"
              placeholder="Area"
              fullWidth
              size="small"
              variant="outlined"
              sx={createReportFieldSx()}
              value={reportZone}
              onChange={(e) => setReportZone(e.target.value)}
            />
            <TextField
              label="As"
              placeholder="Role"
              fullWidth
              size="small"
              variant="outlined"
              sx={createReportFieldSx(1)}
              value={reportAsDetail}
              onChange={(e) => setReportAsDetail(e.target.value)}
            />
          </Stack>
          <Box
            sx={{
              mt: 1,
              borderRadius: 0.75,
              bgcolor: 'common.white',
              border: '2px dashed rgba(30,64,175,0.35)',
              py: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
              gap: 1.5,
              boxShadow: 'inset 0 0 0 1px rgba(2, 6, 23, 0.06)',
              backgroundColor: 'rgba(2, 6, 23, 0.02)',
            }}
          >
            <IconButton
              color="primary"
              size="large"
              sx={{
                width: 72,
                height: 72,
                borderRadius: '24px',
                border: '3px solid',
                borderColor: 'primary.main',
                bgcolor: 'common.white',
                '&:hover': {
                  bgcolor: 'primary.light',
                  color: 'primary.dark',
                },
              }}
              aria-label="Upload defect photo"
              onClick={handleOpenCamera}
            >
              <PlusGlyphIcon sx={{ fontSize: 36 }} />
            </IconButton>
            <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
              Ambil Foto
            </Typography>
            {/* Timestamp toggle removed: timestamps are always embedded */}
            {/* Timestamp format/position controls removed since stamping is always on and fixed */}
            {uploadedPhotoUrl && (
              <Box sx={{ mt: 2, width: '100%', px: 2 }}>
                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                  Preview (with timestamp)
                </Typography>
                <Box
                  component="img"
                  src={uploadedPhotoUrl}
                  alt="Uploaded preview"
                  sx={{
                    width: '100%',
                    maxHeight: 260,
                    objectFit: 'cover',
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'divider',
                  }}
                />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 1.5 }}>
                  <Button onClick={uploadToServer} variant="contained" disabled={saving} sx={{ textTransform: 'none' }}>
                    {saving ? 'Uploading...' : 'Save to Server'}
                  </Button>
                  {savedUrl && (
                    <Typography variant="caption" sx={{ alignSelf: 'center' }}>Saved: {savedUrl}</Typography>
                  )}
                </Stack>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 1.5 }}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="attach-item-label">Attach to item</InputLabel>
                    <Select labelId="attach-item-label" label="Attach to item" value={attachItemId} onChange={(e) => setAttachItemId(e.target.value)}>
                      {rows.map((p) => (
                        <MenuItem key={p.id} value={p.id}>{p.id} - {p.name}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <FormControl fullWidth size="small">
                    <InputLabel id="attach-as-label">As</InputLabel>
                    <Select labelId="attach-as-label" label="As" value={attachAs} onChange={(e) => setAttachAs(e.target.value as 'before' | 'after')}>
                      <MenuItem value={'before'}>Before</MenuItem>
                      <MenuItem value={'after'}>After</MenuItem>
                    </Select>
                  </FormControl>
                  <Button variant="outlined" onClick={attachToItem} disabled={!savedUrl || !attachItemId} sx={{ textTransform: 'none' }}>
                    Attach
                  </Button>
                </Stack>
              </Box>
            )}
            <Button onClick={handleSubmitReport} variant="contained" color="secondary" sx={{ textTransform: 'none', mt: 1 }}>
              Submit report
            </Button>
          </Box>

          {/* Camera Dialog for capturing photos directly */}
          <Dialog open={cameraOpen} onClose={closeCameraDialog} fullScreen keepMounted
            slotProps={{ backdrop: { sx: { zIndex: 1600, backgroundColor: 'rgba(0,0,0,0.32)' } }, paper: { sx: { overflow: 'hidden', bgcolor: 'rgba(15,23,42,0.75)', backdropFilter: 'blur(4px)', pointerEvents: 'auto' } } }}>
            <DialogTitle sx={{ fontWeight: 700 }}>Ambil Foto</DialogTitle>
            <DialogContent sx={{ pointerEvents: 'auto' }}>
              <Box sx={{ position: 'relative' }}>
                {cameraError ? (
                  <Typography color="error">{cameraError}</Typography>
                ) : (
                  <>
                    <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', maxWidth: 820, borderRadius: 12, background: '#000', border: '3px solid rgba(255,255,255,0.16)', boxShadow: '0 12px 40px rgba(0,0,0,0.45)' }} />
                    <Box sx={{ position: 'absolute', left: 12, bottom: 12, bgcolor: 'rgba(0,0,0,0.55)', color: 'common.white', px: 1.25, py: 0.5, borderRadius: 1, fontSize: 14, fontWeight: 700, letterSpacing: 0.25, pointerEvents: 'none' }}>
                      {cameraOverlayTs}
                    </Box>
                  </>
                )}
              </Box>
            </DialogContent>
            <DialogActions sx={{ px: 3, py: 2.5, bgcolor: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(6px)', pointerEvents: 'auto', position: 'relative', zIndex: 5 }}>
              <Button
                variant="contained"
                color="info"
                onClick={() => { stopCamera(); startCamera(cameraFacing === 'environment' ? 'user' : 'environment'); setCameraFacing((p) => (p === 'environment' ? 'user' : 'environment')); }}
                sx={{ textTransform: 'none', minWidth: 120 }}
              >
                Flip Camera
              </Button>
              <Button variant="outlined" color="inherit" type="button" onClick={closeCameraDialog} sx={{ textTransform: 'none', minWidth: 120, pointerEvents: 'auto', zIndex: 6 }}>
                Cancel
              </Button>
              <Button variant="contained" color="success" type="button" onClick={handleCaptureFromCamera} sx={{ textTransform: 'none', minWidth: 120, cursor: 'pointer', pointerEvents: 'auto', zIndex: 6 }}>
                Capture
              </Button>
            </DialogActions>
          </Dialog>
                    {/* Detail Camera Dialog (used in Detail section) */}
          <Dialog open={detailCameraOpen} onClose={closeDetailCameraDialog} fullScreen keepMounted
            slotProps={{ backdrop: { sx: { zIndex: 1700, backgroundColor: 'rgba(0,0,0,0.32)' } }, paper: { sx: { overflow: 'hidden', bgcolor: 'rgba(15,23,42,0.75)', backdropFilter: 'blur(4px)', pointerEvents: 'auto' } } }}>
            <DialogTitle sx={{ fontWeight: 700 }}>Ambil Foto (After)</DialogTitle>
            <DialogContent sx={{ pointerEvents: 'auto' }}>
              <Box sx={{ position: 'relative' }}>
                {detailCameraError ? (
                  <Typography color="error">{detailCameraError}</Typography>
                ) : (
                  <>
                    <video ref={detailVideoRef} autoPlay playsInline muted style={{ width: '100%', borderRadius: 8, background: '#000' }} />
                    <Box sx={{ position: 'absolute', left: 12, bottom: 12, bgcolor: 'rgba(0,0,0,0.55)', color: 'common.white', px: 1.25, py: 0.5, borderRadius: 1, fontSize: 14, fontWeight: 700, letterSpacing: 0.25, pointerEvents: 'none' }}>
                      {detailCameraOverlayTs}
                    </Box>
                  </>
                )}
              </Box>
            </DialogContent>
            <DialogActions sx={{ px: 3, py: 2.5, bgcolor: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(6px)', pointerEvents: 'auto', position: 'relative', zIndex: 5 }}>
              <Button
                variant="contained"
                color="info"
                onClick={() => { stopDetailCamera(); startDetailCamera(detailCameraFacing === 'environment' ? 'user' : 'environment'); setDetailCameraFacing((p) => (p === 'environment' ? 'user' : 'environment')); }}
                sx={{ textTransform: 'none', minWidth: 120 }}
              >
                Flip Camera
              </Button>
              <Button variant="outlined" color="inherit" type="button" onClick={closeDetailCameraDialog} sx={{ textTransform: 'none', minWidth: 120, pointerEvents: 'auto', zIndex: 6 }}>
                Cancel
              </Button>
              <Button variant="contained" color="success" type="button" onClick={async () => {
                try {
                  const video = detailVideoRef.current;
                  if (!video) { setDetailCameraError('Camera not ready'); return; }
                  if (!video.srcObject) { setDetailCameraError('Camera stream unavailable. Reopen the camera.'); return; }
                  const canvas = await captureFrameToCanvas(video);
                  setDetailCameraReady(true);
                  const dataUrl = canvasToStampedDataUrl(canvas);
                  await applyCapturedDataUrl(dataUrl);
                  closeDetailCameraDialog();
                } catch (e) { console.error('Capture failed', e); setDetailCameraError('Capture failed'); }
              }} sx={{ textTransform: 'none', cursor: 'pointer', pointerEvents: 'auto', zIndex: 6 }}>
                Capture
              </Button>
            </DialogActions>
          </Dialog><Paper elevation={3} sx={{ mt: 2, p: 2, borderRadius: 0.75, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', boxShadow: '0 6px 16px rgba(2, 6, 23, 0.08)' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: 'text.primary' }}>
              Set Notification
            </Typography>
            <FormControl fullWidth size="small" sx={reportSelectLabelSx}>
              <InputLabel id="notification-interval-label">Reminder</InputLabel>
              <Select
                labelId="notification-interval-label"
                value={selectedNotification}
                label="Reminder"
                onChange={handleNotificationChange}
                sx={{
                  bgcolor: 'common.white',
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    transition: 'box-shadow .2s ease, border-color .2s ease',
                    boxShadow: '0 0 0 0 rgba(56,189,248,0)',
                    '& fieldset': { borderColor: 'rgba(2, 6, 23, 0.12)' },
                    '&:hover fieldset': { borderColor: 'rgba(2, 6, 23, 0.28)' },
                    '&.Mui-focused fieldset': { borderColor: 'primary.main' },
                    '&.Mui-focused': { boxShadow: '0 0 0 3px rgba(56,189,248,0.25)' },
                  },
                }}
              >
                {notificationOptions.map((option) => (
                  <MenuItem key={option} value={option}>
                    {option} hour{option === '12' ? '' : 's'}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Paper>
        </Paper>
        <Box sx={{ mt: "auto", pt: 2 }}>
          <Button
            fullWidth
            variant="outlined"
            color="inherit"
            sx={{ textTransform: "none", borderRadius: 3 }}
            onClick={closeSidebar}
          >
            Hide sidebar
          </Button>
        </Box>
      </Drawer>
    </Box>
  );
}

