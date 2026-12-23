import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  Film,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  FranchiseBible,
  TrailerProjectConfig,
  TrailerSceneClip,
  TrailerVisualPreset,
} from '../types';
import { createDefaultTrailerProject } from '../data/ultimaTelaDepartments';
import { ensureStudioState } from '../utils/studioVersioning';
import { badgeToneClasses, computeTrailerBadge } from '../utils/statusBadges';

interface TrailerStudioPanelProps {
  bible: FranchiseBible;
  onUpdateBible: (updated: FranchiseBible) => void;
}

const CANVAS_W = 720;
const CANVAS_H = 1280;

const PRESET_LABELS: Array<{ id: TrailerVisualPreset; label: string }> = [
  { id: 'glitch_cell_1pct', label: 'Celular 1% & Apagão' },
  { id: 'blackout_skyline', label: 'Cidade Desligando (Skyline)' },
  { id: 'moss_bridge_dawn', label: 'Ponte Velha & Hera (Capa)' },
  { id: 'campfire_circle', label: 'Fogueira & 5 Amigos' },
  { id: 'subway_lead_case', label: 'Caixa de Chumbo (4 Slots)' },
  { id: 'nanomesh_awaken', label: 'Trama no Braço (Traje)' },
  { id: 'four_seconds_late', label: 'Mão Fria de Téo (+4s)' },
  { id: 'porcelain_tower_ring', label: 'Torre de Porcelana (Vilão)' },
  { id: 'split_amber_blue', label: 'Split Âmbar vs Azul-Vidro' },
  { id: 'colosso_silhouette', label: 'Colosso 9m & Título Final' },
];

const SOUND_LABELS: Array<{ id: TrailerSceneClip['somCamada']; label: string }> = [
  { id: 'toque_notificacao_400', label: 'Toque -400% (Apagão)' },
  { id: 'subgrave_torre', label: 'Subgrave Estéril Torre' },
  { id: 'fogueira_violao', label: 'Fogueira + Violão Quente' },
  { id: 'estalo_metal_trama', label: 'Estalo Metálico da Trama' },
  { id: 'silencio_1s', label: 'Corte Seco — Silêncio Total' },
];

const CAMERA_LABELS: Array<{ id: TrailerSceneClip['cameraMovimento']; label: string }> = [
  { id: 'push_in', label: 'Push-in Lento' },
  { id: 'pan_vertical', label: 'Pan Vertical 9:16' },
  { id: 'split_screen', label: 'Tela Dividida' },
  { id: 'shake_impact', label: 'Impacto / Micro-tremor' },
  { id: 'slow_zoom_out', label: 'Zoom-out Épico' },
];

function drawHighlightedCaption(
  ctx: CanvasRenderingContext2D,
  legendaCurta: string,
  yBottomRatio: number,
  isColdScene: boolean
) {
  const clean = (legendaCurta || '').trim();
  if (!clean) return;

  // Parse [HIGHLIGHT] tokens
  const tokens: Array<{ text: string; highlight: boolean }> = [];
  const regex = /\[([^\]]+)\]|([^\[\]]+)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(clean)) !== null) {
    if (match[1]) {
      tokens.push({ text: match[1], highlight: true });
    } else if (match[2]) {
      tokens.push({ text: match[2], highlight: false });
    }
  }

  ctx.save();
  ctx.font = '800 54px "Space Grotesk", "Inter", system-ui, sans-serif';
  ctx.textBaseline = 'middle';

  const totalWidth = tokens.reduce((acc, t) => acc + ctx.measureText(t.text).width, 0);
  let cursorX = CANVAS_W / 2 - totalWidth / 2;
  const centerY = CANVAS_H * yBottomRatio;

  // Dark backing slab behind text for guaranteed mobile legibility
  const padX = 28;
  const boxW = Math.min(CANVAS_W - 64, totalWidth + padX * 2);
  ctx.fillStyle = 'rgba(14, 14, 16, 0.72)';
  ctx.beginPath();
  ctx.roundRect(CANVAS_W / 2 - boxW / 2, centerY - 40, boxW, 80, 10);
  ctx.fill();

  for (const tok of tokens) {
    ctx.fillStyle = tok.highlight ? (isColdScene ? '#3A7CA5' : '#D49A45') : '#F4F1EA';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 12;
    ctx.fillText(tok.text, cursorX, centerY);
    cursorX += ctx.measureText(tok.text).width;
  }
  ctx.restore();
}

function drawTrailerFrame(params: {
  ctx: CanvasRenderingContext2D;
  clip: TrailerSceneClip;
  progress: number; // 0..1 inside clip
  globalTime: number;
  imageCache: Map<string, HTMLImageElement>;
}) {
  const { ctx, clip, progress, globalTime, imageCache } = params;
  const p = Math.max(0, Math.min(1, progress));
  const bg = clip.paletaDominanteHex[0] || '#1A2024';

  // Clear
  ctx.fillStyle = '#0E0E10';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Camera Transform
  ctx.save();
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  if (clip.cameraMovimento === 'push_in') {
    scale = 1 + p * 0.14;
  } else if (clip.cameraMovimento === 'slow_zoom_out') {
    scale = 1.15 - p * 0.14;
  } else if (clip.cameraMovimento === 'pan_vertical') {
    scale = 1.12;
    offsetY = (0.5 - p) * 90;
  } else if (clip.cameraMovimento === 'shake_impact') {
    scale = 1.06 + Math.sin(p * Math.PI) * 0.04;
    const decay = Math.max(0, 1 - p * 1.4);
    offsetX = Math.sin(globalTime * 48) * 14 * decay;
    offsetY = Math.cos(globalTime * 39) * 11 * decay;
  }

  ctx.translate(CANVAS_W / 2 + offsetX, CANVAS_H / 2 + offsetY);
  ctx.scale(scale, scale);
  ctx.translate(-CANVAS_W / 2, -CANVAS_H / 2);

  // 1. Draw real asset image if present & loaded
  const img = clip.assetImageUrl ? imageCache.get(clip.assetImageUrl) : undefined;
  if (img && img.complete && img.naturalWidth > 0) {
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const canvasRatio = CANVAS_W / CANVAS_H;
    let drawW = CANVAS_W;
    let drawH = CANVAS_H;
    if (imgRatio > canvasRatio) {
      drawH = CANVAS_H;
      drawW = CANVAS_H * imgRatio;
    } else {
      drawW = CANVAS_W;
      drawH = CANVAS_W / imgRatio;
    }
    ctx.drawImage(img, (CANVAS_W - drawW) / 2, (CANVAS_H - drawH) / 2, drawW, drawH);
    ctx.fillStyle = 'rgba(14,14,16,0.28)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  } else {
    // 2. Stylized 2D Vector Scene matching visualPreset
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    grad.addColorStop(0, '#0E0E10');
    grad.addColorStop(0.55, bg);
    grad.addColorStop(1, '#0A0B0D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    if (clip.visualPreset === 'glitch_cell_1pct') {
      // Dark bedroom silhouettes + glowing blue 1% phone frame
      ctx.fillStyle = '#07090C';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      const glitchShift = p > 0.72 ? (Math.random() - 0.5) * 18 : 0;
      const phoneAlpha = p > 0.85 ? Math.max(0, 1 - (p - 0.85) * 7) : 1;
      ctx.save();
      ctx.globalAlpha = phoneAlpha;
      ctx.strokeStyle = '#3A7CA5';
      ctx.lineWidth = 6;
      ctx.fillStyle = '#112233';
      ctx.beginPath();
      ctx.roundRect(CANVAS_W / 2 - 115 + glitchShift, CANVAS_H * 0.28, 230, 410, 26);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = p > 0.55 ? '#E07A6B' : '#3A7CA5';
      ctx.font = '700 68px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(p > 0.82 ? '0%' : '1%', CANVAS_W / 2 + glitchShift, CANVAS_H * 0.44);
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.fillStyle = '#E6E9EC';
      ctx.fillText('21:14 · SINAL PERDIDO', CANVAS_W / 2 + glitchShift, CANVAS_H * 0.51);
      ctx.restore();
    } else if (clip.visualPreset === 'blackout_skyline') {
      // Skyline buildings shutting off rows of windows
      const buildings = [
        { x: 40, w: 120, h: 680 },
        { x: 175, w: 145, h: 820 },
        { x: 340, w: 130, h: 740 },
        { x: 485, w: 185, h: 870 },
      ];
      buildings.forEach((b, bIdx) => {
        const top = CANVAS_H - b.h;
        ctx.fillStyle = '#111519';
        ctx.strokeStyle = '#242B32';
        ctx.lineWidth = 3;
        ctx.fillRect(b.x, top, b.w, b.h);
        ctx.strokeRect(b.x, top, b.w, b.h);

        const cutoff = bIdx * 0.18 + 0.15;
        for (let wy = top + 30; wy < CANVAS_H - 180; wy += 42) {
          for (let wx = b.x + 18; wx < b.x + b.w - 22; wx += 28) {
            const threshold = cutoff + ((wy - top) / b.h) * 0.55;
            if (p < threshold) {
              ctx.fillStyle = '#3A7CA5';
              ctx.fillRect(wx, wy, 14, 20);
            }
          }
        }
      });
    } else if (clip.visualPreset === 'campfire_circle') {
      // Misty bridge arch + glowing amber campfire & rising embers
      ctx.strokeStyle = '#1F2A24';
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.arc(CANVAS_W / 2, CANVAS_H * 0.65, 360, Math.PI, 0);
      ctx.stroke();

      const glow = ctx.createRadialGradient(
        CANVAS_W / 2,
        CANVAS_H * 0.66,
        15,
        CANVAS_W / 2,
        CANVAS_H * 0.66,
        360
      );
      glow.addColorStop(0, 'rgba(212, 154, 69, 0.9)');
      glow.addColorStop(0.4, 'rgba(184, 93, 59, 0.35)');
      glow.addColorStop(1, 'rgba(14, 14, 16, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Silhouettes around fire
      [-210, -110, 0, 110, 210].forEach((dx, idx) => {
        ctx.fillStyle = '#101417';
        ctx.beginPath();
        ctx.arc(CANVAS_W / 2 + dx, CANVAS_H * 0.62 + (idx % 2) * 18, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(CANVAS_W / 2 + dx - 34, CANVAS_H * 0.65 + (idx % 2) * 18, 68, 170);
      });

      // Rising embers
      for (let i = 0; i < 24; i++) {
        const ey = CANVAS_H * 0.72 - ((globalTime * 110 + i * 73) % 720);
        const ex = CANVAS_W / 2 + Math.sin(globalTime * 2 + i * 1.9) * 170;
        ctx.fillStyle = i % 2 === 0 ? '#D49A45' : '#B85D3B';
        ctx.beginPath();
        ctx.arc(ex, ey, 3 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (clip.visualPreset === 'subway_lead_case') {
      // Dark flooded concrete + heavy lead box opening with 4 glowing amber slots
      ctx.fillStyle = '#1A2024';
      ctx.strokeStyle = '#636A70';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(120, CANVAS_H * 0.34, 480, 320, 14);
      ctx.fill();
      ctx.stroke();

      // 4 exact slots
      for (let i = 0; i < 4; i++) {
        const sx = 175 + i * 102;
        const sy = CANVAS_H * 0.45;
        ctx.fillStyle = '#0E0E10';
        ctx.fillRect(sx, sy, 68, 108);
        const pulse = 0.65 + 0.35 * Math.sin(globalTime * 5 + i * 0.7);
        ctx.fillStyle = `rgba(212, 154, 69, ${pulse})`;
        ctx.beginPath();
        ctx.arc(sx + 34, sy + 54, 22, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (clip.visualPreset === 'four_seconds_late') {
      // Cold metallic case vs hand approaching slowly in grey monochrome
      ctx.fillStyle = '#121518';
      ctx.fillRect(140, CANVAS_H * 0.48, 440, 210);
      ctx.strokeStyle = '#636A70';
      ctx.lineWidth = 4;
      ctx.strokeRect(140, CANVAS_H * 0.48, 440, 210);

      // Outstretched stylized hand coming down slowly
      const handY = CANVAS_H * (0.28 + Math.min(0.16, p * 0.22));
      ctx.fillStyle = '#8C9298';
      ctx.beginPath();
      ctx.roundRect(CANVAS_W / 2 - 42, handY, 84, 150, 24);
      ctx.fill();
      ctx.font = '700 26px "JetBrains Mono", monospace';
      ctx.fillStyle = '#636A70';
      ctx.textAlign = 'center';
      ctx.fillText('VAZIO · SELO FRIO', CANVAS_W / 2, CANVAS_H * 0.59);
    } else if (clip.visualPreset === 'split_amber_blue') {
      // Vertical 50/50 split warm campfire left vs cold glass blue right
      ctx.fillStyle = '#2A1D12';
      ctx.fillRect(0, 0, CANVAS_W / 2, CANVAS_H);
      ctx.fillStyle = '#0F1C28';
      ctx.fillRect(CANVAS_W / 2, 0, CANVAS_W / 2, CANVAS_H);

      const leftGlow = ctx.createRadialGradient(180, CANVAS_H * 0.48, 10, 180, CANVAS_H * 0.48, 280);
      leftGlow.addColorStop(0, 'rgba(212, 154, 69, 0.85)');
      leftGlow.addColorStop(1, 'rgba(212, 154, 69, 0)');
      ctx.fillStyle = leftGlow;
      ctx.fillRect(0, 0, CANVAS_W / 2, CANVAS_H);

      const rightGlow = ctx.createRadialGradient(540, CANVAS_H * 0.48, 10, 540, CANVAS_H * 0.48, 260);
      rightGlow.addColorStop(0, 'rgba(58, 124, 165, 0.85)');
      rightGlow.addColorStop(1, 'rgba(58, 124, 165, 0)');
      ctx.fillStyle = rightGlow;
      ctx.fillRect(CANVAS_W / 2, 0, CANVAS_W / 2, CANVAS_H);

      // Divider seam
      ctx.fillStyle = '#F4F1EA';
      ctx.fillRect(CANVAS_W / 2 - 2, 0, 4, CANVAS_H);
    } else if (clip.visualPreset === 'colosso_silhouette') {
      // 9-meter giant porcelain silhouette + glowing embers
      const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      sky.addColorStop(0, '#0D1318');
      sky.addColorStop(0.55, '#1D2933');
      sky.addColorStop(1, '#1A130D');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Towering 9m Colosso outline
      ctx.fillStyle = '#E6E9EC';
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.roundRect(CANVAS_W / 2 - 125, CANVAS_H * 0.14, 250, 520, 46);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Glowing glass-blue ring on faceless head
      ctx.strokeStyle = '#3A7CA5';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(CANVAS_W / 2, CANVAS_H * 0.21, 34, 0, Math.PI * 2);
      ctx.stroke();

      // Tiny foreground hero silhouette with amber glow
      ctx.fillStyle = '#0E0E10';
      ctx.fillRect(CANVAS_W / 2 - 22, CANVAS_H * 0.67, 44, 120);
      ctx.strokeStyle = '#D49A45';
      ctx.lineWidth = 4;
      ctx.strokeRect(CANVAS_W / 2 - 28, CANVAS_H * 0.72, 14, 42);
    }
  }

  ctx.restore();

  // Animated overlay accents even when assetImageUrl is drawn
  if (clip.visualPreset === 'nanomesh_awaken') {
    ctx.save();
    ctx.strokeStyle = '#D49A45';
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(globalTime * 6);
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(CANVAS_W * 0.5, CANVAS_H * 0.45, 70 + i * 38, -0.4 + p, 1.2 + p);
      ctx.stroke();
    }
    ctx.restore();
  } else if (clip.visualPreset === 'porcelain_tower_ring') {
    ctx.save();
    ctx.strokeStyle = '#3A7CA5';
    ctx.lineWidth = 5;
    ctx.globalAlpha = 0.45 + 0.3 * Math.sin(globalTime * 4);
    ctx.beginPath();
    ctx.arc(CANVAS_W * 0.5, CANVAS_H * 0.34, 92 + Math.sin(globalTime * 3) * 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Bottom vignette for safe 9:16 subtitle legibility
  const botGrad = ctx.createLinearGradient(0, CANVAS_H * 0.5, 0, CANVAS_H);
  botGrad.addColorStop(0, 'rgba(14, 14, 16, 0)');
  botGrad.addColorStop(0.6, 'rgba(14, 14, 16, 0.72)');
  botGrad.addColorStop(1, 'rgba(14, 14, 16, 0.94)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, CANVAS_H * 0.5, CANVAS_W, CANVAS_H * 0.5);

  // Subtle top bar (Act + clip number)
  ctx.save();
  ctx.fillStyle = 'rgba(14, 14, 16, 0.65)';
  ctx.fillRect(0, 0, CANVAS_W, 88);
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillStyle = '#D49A45';
  ctx.textAlign = 'left';
  ctx.fillText('A ÚLTIMA TELA · TRAILER 9:16', 32, 38);
  ctx.fillStyle = '#9C9A93';
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillText(clip.ato.toUpperCase(), 32, 66);
  ctx.restore();

  // Centered synchronized caption in the golden zone (0.72 height — clear above TikTok bottom UI)
  const isCold =
    clip.visualPreset === 'glitch_cell_1pct' ||
    clip.visualPreset === 'porcelain_tower_ring' ||
    clip.visualPreset === 'split_amber_blue';
  drawHighlightedCaption(ctx, clip.legendaCurta, 0.72, isCold);
}

// Web Audio synthesizer per trailer layer
function triggerLayerSound(
  ctx: AudioContext,
  masterGain: GainNode,
  layer: TrailerSceneClip['somCamada'],
  durSec: number
) {
  const now = ctx.currentTime;
  const stopAt = now + Math.max(0.4, durSec - 0.05);

  if (layer === 'silencio_1s') {
    // Hard silence cut for dramatic weight
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.setValueAtTime(0.85, stopAt);
    return;
  }

  masterGain.gain.setTargetAtTime(0.85, now, 0.03);

  if (layer === 'toque_notificacao_400') {
    // Slowed-down crystalline chime dropping in pitch
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + Math.min(2.4, durSec));
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + Math.min(2.6, durSec));
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(stopAt);
  } else if (layer === 'subgrave_torre') {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(62, now);
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.26, now + 0.4);
    g.gain.linearRampToValueAtTime(0.001, stopAt);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(stopAt);
  } else if (layer === 'estalo_metal_trama') {
    // Crisp copper-hex click + harmonic ring
    [220, 440, 660].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      g.gain.setValueAtTime(0.16 / (idx + 1), now + idx * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + Math.min(1.6, durSec));
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now + idx * 0.06);
      osc.stop(stopAt);
    });
  } else if (layer === 'fogueira_violao') {
    // Warm acoustic chord arpeggio (D minor triad warmth) + soft filtered noise
    const notes = [146.83, 220, 293.66, 349.23];
    notes.forEach((f, idx) => {
      const t0 = now + idx * 0.25;
      if (t0 >= stopAt) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t0);
      g.gain.setValueAtTime(0.14, t0);
      g.gain.exponentialRampToValueAtTime(0.001, Math.min(stopAt, t0 + 1.8));
      osc.connect(g);
      g.connect(masterGain);
      osc.start(t0);
      osc.stop(Math.min(stopAt, t0 + 1.9));
    });
  }
}

export function TrailerStudioPanel({ bible, onUpdateBible }: TrailerStudioPanelProps) {
  const studio = ensureStudioState(bible);
  const project: TrailerProjectConfig = studio.trailerProjeto || createDefaultTrailerProject();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const streamDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [muted, setMuted] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  // AI assemble state
  const [focoTrailer, setFocoTrailer] = useState('');
  const [isAssembling, setIsAssembling] = useState(false);
  const [assembleError, setAssembleError] = useState<string | null>(null);
  const [copiedPack, setCopiedPack] = useState(false);

  const clips = project.clips;

  // Compute clip intervals
  const timeline = useMemo(() => {
    let cursor = 0;
    const entries = clips.map((clip) => {
      const start = cursor;
      const dur = Math.max(1, Number(clip.duracaoSeg) || 4);
      cursor += dur;
      return { clip, start, end: cursor, dur };
    });
    return { entries, totalDur: Math.max(1, cursor) };
  }, [clips]);

  // Preload clip asset images cleanly
  useEffect(() => {
    for (const c of clips) {
      if (c.assetImageUrl && !imageCacheRef.current.has(c.assetImageUrl)) {
        const img = new Image();
        img.src = c.assetImageUrl;
        imageCacheRef.current.set(c.assetImageUrl, img);
      }
    }
  }, [clips]);

  // Draw current frame whenever paused or playing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const clamped = Math.max(0, Math.min(timeline.totalDur - 0.001, currentTime));
    const entry =
      timeline.entries.find((e) => clamped >= e.start && clamped < e.end) ||
      timeline.entries[timeline.entries.length - 1];
    if (!entry) return;

    const prog = (clamped - entry.start) / entry.dur;
    drawTrailerFrame({
      ctx,
      clip: entry.clip,
      progress: prog,
      globalTime: clamped,
      imageCache: imageCacheRef.current,
    });
  }, [currentTime, timeline]);

  // Cleanup speech on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const ensureAudioGraph = () => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      const ctx = new Ctx();
      const gain = ctx.createGain();
      gain.gain.value = muted ? 0 : 0.85;
      const dest = ctx.createMediaStreamDestination();
      gain.connect(ctx.destination);
      gain.connect(dest);
      audioCtxRef.current = ctx;
      masterGainRef.current = gain;
      streamDestRef.current = dest;
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume();
    }
    if (masterGainRef.current) {
      masterGainRef.current.gain.value = muted ? 0 : 0.85;
    }
    return {
      ctx: audioCtxRef.current,
      gain: masterGainRef.current!,
      dest: streamDestRef.current!,
    };
  };

  // Playback loop with clip boundary audio + TTS trigger
  const lastTriggeredClipIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isPlaying) {
      lastTriggeredClipIdRef.current = null;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= timeline.totalDur) {
          setIsPlaying(false);
          return timeline.totalDur;
        }
        const entry = timeline.entries.find((e) => next >= e.start && next < e.end);
        if (entry && entry.clip.id !== lastTriggeredClipIdRef.current) {
          lastTriggeredClipIdRef.current = entry.clip.id;
          if (!muted) {
            const audio = ensureAudioGraph();
            if (audio) {
              triggerLayerSound(audio.ctx, audio.gain, entry.clip.somCamada, entry.dur);
            }
          }
          if (ttsEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window && entry.clip.narracao) {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(entry.clip.narracao);
            utter.lang = 'pt-BR';
            utter.rate = 1.05;
            window.speechSynthesis.speak(utter);
          }
        }
        return next;
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, timeline, muted, ttsEnabled]);

  const activeEntry =
    timeline.entries.find((e) => currentTime >= e.start && currentTime < e.end) ||
    timeline.entries[timeline.entries.length - 1];

  const updateProject = (nextClips: TrailerSceneClip[], nextTitle?: string) => {
    const nextStudio = ensureStudioState(bible);
    nextStudio.trailerProjeto = {
      ...project,
      titulo: nextTitle ?? project.titulo,
      atualizadoEm: new Date().toISOString(),
      clips: nextClips.map((c, idx) => ({ ...c, ordem: idx + 1 })),
    };
    onUpdateBible({
      ...bible,
      atualizadoEm: new Date().toISOString(),
      studio: nextStudio,
    });
  };

  const handleMoveClip = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= clips.length) return;
    const copy = [...clips];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    updateProject(copy);
  };

  const handleEditClip = (id: string, patch: Partial<TrailerSceneClip>) => {
    updateProject(clips.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const handleAddClip = () => {
    const nextClip: TrailerSceneClip = {
      id: `tr-custom-${Date.now().toString(36)}`,
      ordem: clips.length + 1,
      titulo: `${String(clips.length + 1).padStart(2, '0')} · Nova Cena`,
      ato: 'Bloco Extra',
      duracaoSeg: 4,
      narracao: 'Linha de narração sincronizada para esta cena vertical.',
      legendaCurta: 'NOVA [CENA]',
      palavraDestaque: 'CENA',
      visualPreset: 'campfire_circle',
      paletaDominanteHex: ['#D49A45', '#1A2024'],
      somCamada: 'fogueira_violao',
      cameraMovimento: 'push_in',
      promptKeyframe2D: 'Vertical 9:16 2D stylized animation frame matching #1A2024 and #D49A45 palette.',
    };
    updateProject([...clips, nextClip]);
  };

  const handleDeleteClip = (id: string) => {
    if (clips.length <= 1) return;
    updateProject(clips.filter((c) => c.id !== id));
  };

  const handleResetDefault = () => {
    const def = createDefaultTrailerProject();
    updateProject(def.clips, def.titulo);
    setCurrentTime(0);
    setIsPlaying(false);
  };

  const handlePlayToggle = () => {
    if (!isPlaying && currentTime >= timeline.totalDur - 0.05) {
      setCurrentTime(0);
    }
    ensureAudioGraph();
    setIsPlaying((prev) => !prev);
  };

  // Real browser WebM video capture & download via MediaRecorder
  const handleExportWebm = async () => {
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') {
      setExportStatus('Seu navegador não suporta exportação direta por MediaRecorder.');
      return;
    }

    setIsExportingVideo(true);
    setExportStatus('Gravando vídeo sincronizado 9:16...');
    setIsPlaying(false);
    setCurrentTime(0);

    try {
      const audio = ensureAudioGraph();
      const canvasStream = canvas.captureStream(30);
      const tracks = [...canvasStream.getVideoTracks()];
      if (audio?.dest?.stream) {
        tracks.push(...audio.dest.stream.getAudioTracks());
      }
      const combined = new MediaStream(tracks);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : 'video/webm';

      const recorder = new MediaRecorder(combined, { mimeType });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const donePromise = new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
      });

      recorder.start(250);

      let t = 0;
      let lastTriggered: string | null = null;
      const startPerf = performance.now();
      const ctx2d = canvas.getContext('2d')!;

      await new Promise<void>((resolvePlay) => {
        const tick = (now: number) => {
          t = (now - startPerf) / 1000;
          if (t >= timeline.totalDur) {
            resolvePlay();
            return;
          }
          setCurrentTime(t);
          const entry =
            timeline.entries.find((e) => t >= e.start && t < e.end) ||
            timeline.entries[timeline.entries.length - 1];
          if (entry) {
            if (entry.clip.id !== lastTriggered) {
              lastTriggered = entry.clip.id;
              if (audio) {
                triggerLayerSound(audio.ctx, audio.gain, entry.clip.somCamada, entry.dur);
              }
            }
            drawTrailerFrame({
              ctx: ctx2d,
              clip: entry.clip,
              progress: (t - entry.start) / entry.dur,
              globalTime: t,
              imageCache: imageCacheRef.current,
            });
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });

      recorder.stop();
      await donePromise;

      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'a_ultima_tela_trailer_9x16.webm';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setExportStatus('Trailer .webm baixado com áudio e legendas sincronizadas!');
    } catch (err) {
      setExportStatus(
        err instanceof Error ? err.message : 'Falha ao gravar vídeo no navegador.'
      );
    } finally {
      setIsExportingVideo(false);
    }
  };

  const handleAssembleWithAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (focoTrailer.trim().length < 4) return;
    setIsAssembling(true);
    setAssembleError(null);
    try {
      const resp = await fetch('/api/v1/departments/trailer-assemble', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bible,
          focoTrailer: focoTrailer.trim(),
          duracaoAlvoSeg: 48,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error?.message || data?.error || 'Falha ao montar trailer com IA.');
      }
      const assembled = data.trailerProjeto as TrailerProjectConfig;
      updateProject(assembled.clips, assembled.titulo);
      setCurrentTime(0);
      setIsPlaying(false);
      setFocoTrailer('');
    } catch (err) {
      setAssembleError(err instanceof Error ? err.message : 'Erro ao montar corte.');
    } finally {
      setIsAssembling(false);
    }
  };

  const handleCopyPromptPack = () => {
    const md = [
      `# ${project.titulo} (${timeline.totalDur.toFixed(1)}s · 9:16 Vertical)`,
      '',
      ...clips.map(
        (c, i) =>
          `## Plano ${i + 1}: ${c.titulo} (${c.duracaoSeg}s · ${c.cameraMovimento})\n- Legenda na tela: ${c.legendaCurta}\n- Narração: "${c.narracao}"\n- Áudio/SFX: ${c.somCamada}\n- Prompt Keyframe Kling AI:\n\`\`\`\n${c.promptKeyframe2D}\n\`\`\``
      ),
    ].join('\n\n');
    navigator.clipboard.writeText(md);
    setCopiedPack(true);
    setTimeout(() => setCopiedPack(false), 2000);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 max-w-3xl">
          <p className="text-xs font-medium text-[#D4A14B]">
            Pré-Visualização & Montagem no Navegador
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-3xl font-semibold text-[#F4F1EA]">
              Estúdio de Trailer 9:16
            </h2>
            {(() => {
              const badge = computeTrailerBadge(bible);
              return (
                <span
                  className={`inline-flex items-center rounded-md border px-2.5 py-1 text-[11px] font-mono ${badgeToneClasses(badge.tone)}`}
                >
                  {badge.label}
                </span>
              );
            })()}
          </div>
          <p className="text-sm leading-relaxed text-[#9C9A93]">
            Assista agora mesmo ao trailer vertical com câmera animada, legendas sincronizadas em #D49A45 / #3A7CA5, sintetizador de camadas sonoras (incluindo o corte seco de 1 segundo em silêncio) e baixe o vídeo em <span className="font-mono text-[#F4F1EA]">.webm</span> ou copie os prompts para o Kling AI.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyPromptPack}
          className="inline-flex items-center gap-2 rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] cursor-pointer whitespace-nowrap shrink-0"
        >
          {copiedPack ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#7DB88E]" />
              Prompts do Trailer Copiados
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copiar Prompts Kling AI do Trailer
            </>
          )}
        </button>
      </div>

      {/* Main Split: Player Left / Editor Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* LEFT: Vertical 9:16 Stage */}
        <div className="xl:col-span-5 space-y-4">
          <div className="mx-auto w-full max-w-[360px] rounded-xl border border-white/15 bg-[#09090B] p-3 space-y-3">
            <div className="aspect-[9/16] w-full overflow-hidden rounded-lg bg-[#0E0E10] border border-white/10">
              <canvas
                ref={canvasRef}
                width={CANVAS_W}
                height={CANVAS_H}
                className="h-full w-full object-contain"
              />
            </div>

            {/* Scrubber */}
            <div className="space-y-1.5">
              <input
                type="range"
                min={0}
                max={timeline.totalDur}
                step={0.05}
                value={currentTime}
                disabled={isExportingVideo}
                onChange={(e) => {
                  setIsPlaying(false);
                  setCurrentTime(Number(e.target.value));
                }}
                className="w-full accent-[#D4A14B] cursor-pointer"
              />
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#9C9A93]">
                <span>{currentTime.toFixed(1)}s</span>
                <span className="truncate max-w-[180px] text-[#D8D4CB]">
                  {activeEntry?.clip.titulo}
                </span>
                <span>{timeline.totalDur.toFixed(1)}s</span>
              </div>
            </div>

            {/* Player Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePlayToggle}
                  disabled={isExportingVideo}
                  className="inline-flex items-center gap-1.5 rounded bg-[#D4A14B] px-3.5 py-2 text-xs font-semibold text-[#0E0E10] hover:bg-[#E1B262] disabled:opacity-50 cursor-pointer"
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {isPlaying ? 'Pausar' : 'Assistir'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setCurrentTime(0);
                  }}
                  disabled={isExportingVideo}
                  title="Reiniciar"
                  className="rounded border border-white/15 p-2 text-[#D8D4CB] hover:text-[#F4F1EA] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  title={muted ? 'Ativar áudio' : 'Silenciar'}
                  className="rounded border border-white/15 p-2 text-[#D8D4CB] hover:text-[#F4F1EA] cursor-pointer"
                >
                  {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                </button>
              </div>

              <label className="inline-flex items-center gap-1.5 text-[11px] text-[#D8D4CB] cursor-pointer">
                <input
                  type="checkbox"
                  checked={ttsEnabled}
                  onChange={(e) => setTtsEnabled(e.target.checked)}
                  className="accent-[#D4A14B]"
                />
                Voz TTS pt-BR
              </label>
            </div>

            {/* Active Narration Preview */}
            {activeEntry && (
              <div className="rounded border border-white/10 bg-[#161619] p-3 text-xs space-y-1">
                <p className="font-mono text-[10px] text-[#D4A14B]">
                  NARRAÇÃO SINCRONIZADA · {activeEntry.clip.somCamada}
                </p>
                <p className="text-[#F4F1EA] leading-relaxed">"{activeEntry.clip.narracao}"</p>
              </div>
            )}

            {/* Video Export Button */}
            <button
              type="button"
              onClick={handleExportWebm}
              disabled={isExportingVideo}
              className="w-full inline-flex items-center justify-center gap-2 rounded-md border border-[#D4A14B]/60 bg-[#161619] px-4 py-2.5 text-xs font-semibold text-[#F4F1EA] hover:bg-[#D4A14B] hover:text-[#0E0E10] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isExportingVideo ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Exportando Vídeo (.webm)...
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  Baixar Trailer 9:16 (.webm com áudio)
                </>
              )}
            </button>

            {exportStatus && (
              <p className="text-[11px] text-[#D8D4CB] text-center">{exportStatus}</p>
            )}
          </div>
        </div>

        {/* RIGHT: AI Trailer Assembler & Clip Editor */}
        <div className="xl:col-span-7 space-y-6">
          {/* AI Assembler */}
          <form
            onSubmit={handleAssembleWithAi}
            className="rounded-lg border border-white/10 bg-[#161619] p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#F4F1EA] flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#D4A14B]" />
                Montar Novo Corte de Trailer com IA (Diretor + Roteirista)
              </h3>
              <button
                type="button"
                onClick={handleResetDefault}
                className="text-[11px] text-[#9C9A93] hover:text-[#D4A14B] cursor-pointer"
              >
                Restaurar Corte Oficial T1
              </button>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={focoTrailer}
                onChange={(e) => setFocoTrailer(e.target.value)}
                disabled={isAssembling}
                placeholder="Ex: Trailer focado na tentação de Téo e na diferença entre calor humano e a Torre..."
                className="flex-1 rounded-md border border-white/15 bg-[#0E0E10] px-3.5 py-2 text-xs text-[#F4F1EA] placeholder:text-[#9C9A93]/70 focus:border-[#D4A14B] focus:outline-none"
              />
              <button
                type="submit"
                disabled={isAssembling || focoTrailer.trim().length < 4}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#F4F1EA] px-4 py-2 text-xs font-semibold text-[#0E0E10] hover:bg-[#D4A14B] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                {isAssembling ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Montando...
                  </>
                ) : (
                  <>
                    <Film className="h-3.5 w-3.5" />
                    Gerar Novo Corte
                  </>
                )}
              </button>
            </div>
            {assembleError && <p className="text-xs text-[#E07A6B]">{assembleError}</p>}
          </form>

          {/* Clip Sequence Editor */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Planos da Linha do Tempo ({clips.length} planos · {timeline.totalDur.toFixed(1)}s)
              </h3>
              <button
                type="button"
                onClick={handleAddClip}
                className="inline-flex items-center gap-1.5 rounded border border-white/15 px-3 py-1.5 text-xs text-[#F4F1EA] hover:border-[#D4A14B] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar Plano
              </button>
            </div>

            <div className="space-y-3">
              {timeline.entries.map(({ clip, start, end }, idx) => {
                const isCurrent = activeEntry?.clip.id === clip.id;
                return (
                  <article
                    key={clip.id}
                    className={`rounded-lg border p-4 space-y-3 transition-colors ${
                      isCurrent
                        ? 'border-[#D4A14B] bg-[#1A1814]'
                        : 'border-white/10 bg-[#161619]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          setCurrentTime(start + 0.05);
                        }}
                        className="text-left cursor-pointer"
                      >
                        <span className="font-mono text-[11px] text-[#D4A14B] mr-2">
                          {start.toFixed(1)}s–{end.toFixed(1)}s
                        </span>
                        <span className="font-semibold text-sm text-[#F4F1EA]">{clip.titulo}</span>
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveClip(idx, -1)}
                          disabled={idx === 0}
                          className="rounded border border-white/10 p-1 text-[#9C9A93] hover:text-[#F4F1EA] disabled:opacity-30 cursor-pointer"
                          title="Subir plano"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveClip(idx, 1)}
                          disabled={idx === clips.length - 1}
                          className="rounded border border-white/10 p-1 text-[#9C9A93] hover:text-[#F4F1EA] disabled:opacity-30 cursor-pointer"
                          title="Descer plano"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClip(clip.id)}
                          disabled={clips.length <= 1}
                          className="rounded border border-white/10 p-1 text-[#9C9A93] hover:text-[#E07A6B] disabled:opacity-30 cursor-pointer"
                          title="Remover plano"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      <div>
                        <label className="text-[11px] text-[#9C9A93]">Legenda [DESTAQUE]</label>
                        <input
                          type="text"
                          value={clip.legendaCurta}
                          onChange={(e) => handleEditClip(clip.id, { legendaCurta: e.target.value })}
                          className="mt-1 w-full rounded border border-white/10 bg-[#0E0E10] px-2.5 py-1.5 text-xs text-[#F4F1EA]"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-[#9C9A93]">Cena Visual</label>
                        <select
                          value={clip.visualPreset}
                          onChange={(e) =>
                            handleEditClip(clip.id, {
                              visualPreset: e.target.value as TrailerVisualPreset,
                            })
                          }
                          className="mt-1 w-full rounded border border-white/10 bg-[#0E0E10] px-2.5 py-1.5 text-xs text-[#F4F1EA]"
                        >
                          {PRESET_LABELS.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] text-[#9C9A93]">Duração (s)</label>
                          <input
                            type="number"
                            min={1.5}
                            max={12}
                            step={0.5}
                            value={clip.duracaoSeg}
                            onChange={(e) =>
                              handleEditClip(clip.id, { duracaoSeg: Number(e.target.value) || 3 })
                            }
                            className="mt-1 w-full rounded border border-white/10 bg-[#0E0E10] px-2 py-1.5 text-xs text-[#F4F1EA]"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-[#9C9A93]">Câmera</label>
                          <select
                            value={clip.cameraMovimento}
                            onChange={(e) =>
                              handleEditClip(clip.id, {
                                cameraMovimento: e.target.value as TrailerSceneClip['cameraMovimento'],
                              })
                            }
                            className="mt-1 w-full rounded border border-white/10 bg-[#0E0E10] px-2 py-1.5 text-xs text-[#F4F1EA]"
                          >
                            {CAMERA_LABELS.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      <div className="sm:col-span-2">
                        <label className="text-[11px] text-[#9C9A93]">Narração sincronizada</label>
                        <input
                          type="text"
                          value={clip.narracao}
                          onChange={(e) => handleEditClip(clip.id, { narracao: e.target.value })}
                          className="mt-1 w-full rounded border border-white/10 bg-[#0E0E10] px-2.5 py-1.5 text-xs text-[#F4F1EA]"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-[#9C9A93]">Camada Sonora</label>
                        <select
                          value={clip.somCamada}
                          onChange={(e) =>
                            handleEditClip(clip.id, {
                              somCamada: e.target.value as TrailerSceneClip['somCamada'],
                            })
                          }
                          className="mt-1 w-full rounded border border-white/10 bg-[#0E0E10] px-2.5 py-1.5 text-xs text-[#F4F1EA]"
                        >
                          {SOUND_LABELS.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
