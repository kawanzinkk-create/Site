import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardCopy,
  Film,
  MessageSquare,
  ShieldCheck,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import {
  EP1_KLING_STORYBOARD,
  buildEp1KlingMarkdown,
} from '../data/ep1KlingStoryboard';
import {
  EP1_COUNCIL_TRANSCRIPT,
  buildCouncilTranscriptMarkdown,
  type CouncilEntry,
  type CouncilVote,
} from '../data/ep1CouncilTranscript';

function useCopyState() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    }
  };
  return { copiedKey, copy };
}

function CopyButton({
  id,
  label,
  text,
  copiedKey,
  onCopy,
  accent = false,
}: {
  id: string;
  label: string;
  text: string;
  copiedKey: string | null;
  onCopy: (key: string, value: string) => void;
  accent?: boolean;
}) {
  const isCopied = copiedKey === id;
  return (
    <button
      type="button"
      onClick={() => onCopy(id, text)}
      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
        accent
          ? 'bg-[#D4A14B] text-[#0E0E10] hover:bg-[#E1B262]'
          : 'border border-white/15 bg-[#0E0E10] text-[#D8D4CB] hover:border-[#D4A14B] hover:text-[#D4A14B]'
      }`}
    >
      {isCopied ? (
        <>
          <Check className="h-3.5 w-3.5" />
          Copiado
        </>
      ) : (
        <>
          <ClipboardCopy className="h-3.5 w-3.5" />
          {label}
        </>
      )}
    </button>
  );
}

export function KlingEp1Tab() {
  const { copiedKey, copy } = useCopyState();
  const [selectedScene, setSelectedScene] = useState<string>('todas');
  const sb = EP1_KLING_STORYBOARD;
  const scenes = Array.from(new Set(sb.shots.map((s) => s.cena)));
  const visibleShots =
    selectedScene === 'todas'
      ? sb.shots
      : sb.shots.filter((s) => s.cena === selectedScene);

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-[#D4A14B]/40 bg-[#161619] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#D4A14B]">
              <Film className="h-4 w-4" />
              <span>Ep. {String(sb.episodioNumero).padStart(2, '0')} · {sb.versao}</span>
              <span className="text-[#9C9A93]">· {sb.duracaoTotal} · {sb.shots.length} cortes</span>
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
              {sb.titulo} — Pacote Kling AI (2D)
            </h3>
            <p className="text-xs text-[#9C9A93]">
              {sb.estiloVisual} · {sb.formato}. Aprovado 14/14 na releitura do conselho.
            </p>
          </div>
          <CopyButton
            id="kling-full-md"
            label="Copiar pacote completo"
            text={buildEp1KlingMarkdown(sb)}
            copiedKey={copiedKey}
            onCopy={copy}
            accent
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
          <div className="rounded-md border border-white/10 bg-[#0E0E10] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#D4A14B]">Style Lock (colar em todos os Keyframes)</p>
              <CopyButton id="style-lock" label="Copiar" text={sb.styleLockEn} copiedKey={copiedKey} onCopy={copy} />
            </div>
            <p className="text-[11px] leading-relaxed text-[#D8D4CB] font-mono">{sb.styleLockEn}</p>
          </div>
          <div className="rounded-md border border-white/10 bg-[#0E0E10] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#E07A6B]">Negative Prompt (todas as gerações)</p>
              <CopyButton id="neg-prompt" label="Copiar" text={sb.negativePromptEn} copiedKey={copiedKey} onCopy={copy} />
            </div>
            <p className="text-[11px] leading-relaxed text-[#D8D4CB] font-mono">{sb.negativePromptEn}</p>
          </div>
        </div>

        <div className="space-y-2 border-t border-white/10 pt-4">
          <p className="text-xs font-medium text-[#F4F1EA]">Character Locks (consistência no Kling AI)</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sb.characterLocks.map((char) => (
              <div
                key={char.nome}
                className="rounded-md border border-white/10 bg-[#0E0E10] p-3 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-3 w-3 rounded-sm shrink-0 border border-white/20"
                      style={{ backgroundColor: char.corHex }}
                    />
                    <span className="font-semibold text-[#F4F1EA] truncate">{char.nome}</span>
                    <span className="font-mono text-[10px] text-[#9C9A93]">{char.corHex}</span>
                  </div>
                  <CopyButton
                    id={`char-${char.nome}`}
                    label="Copiar"
                    text={char.lockPromptEn}
                    copiedKey={copiedKey}
                    onCopy={copy}
                  />
                </div>
                <p className="text-[11px] text-[#9C9A93]">{char.papel}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 border-t border-white/10 pt-4 text-xs text-[#D8D4CB]">
          <p className="font-medium text-[#F4F1EA]">Regras de áudio, legenda e edição (CapCut)</p>
          <ul className="space-y-1 text-[11px] text-[#9C9A93]">
            {sb.regrasAudioEdicao.map((r, i) => (
              <li key={i}>• {r}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedScene('todas')}
          className={`rounded border px-2.5 py-1 text-xs cursor-pointer transition-colors ${
            selectedScene === 'todas'
              ? 'border-[#D4A14B] bg-[#D4A14B]/10 text-[#D4A14B]'
              : 'border-white/15 bg-[#0E0E10] text-[#9C9A93] hover:text-[#F4F1EA]'
          }`}
        >
          Todos ({sb.shots.length})
        </button>
        {scenes.map((cena) => (
          <button
            key={cena}
            type="button"
            onClick={() => setSelectedScene(cena)}
            className={`rounded border px-2.5 py-1 text-xs cursor-pointer transition-colors ${
              selectedScene === cena
                ? 'border-[#D4A14B] bg-[#D4A14B]/10 text-[#D4A14B]'
                : 'border-white/15 bg-[#0E0E10] text-[#9C9A93] hover:text-[#F4F1EA]'
            }`}
          >
            {cena}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {visibleShots.map((shot) => (
          <article
            key={shot.id}
            className="rounded-lg border border-white/10 bg-[#161619] p-5 space-y-4 text-xs"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-semibold text-[#D4A14B]">{shot.id}</span>
                <span className="font-mono text-[#9C9A93] tabular-nums">
                  {shot.tempo} ({shot.duracaoSeg.toFixed(1)}s)
                </span>
                <span className="text-[#D8D4CB]">· {shot.cena}</span>
              </div>
              <span className="font-mono text-[11px] text-[#E6E9EC] bg-[#0E0E10] border border-white/10 px-2.5 py-1 rounded">
                Legenda: {shot.legendaCentral}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-[#F4F1EA] leading-relaxed">
                  <span className="text-[#9C9A93]">VO (1ª pessoa): </span>"{shot.narracao}"
                </p>
                <p className="text-[#D8D4CB] leading-relaxed">
                  <span className="text-[#9C9A93]">Visual (pt-BR): </span>{shot.acaoVisualPt}
                </p>
                <p className="text-[#9C9A93] leading-relaxed">
                  <span className="text-[#D4A14B]">Áudio / SFX: </span>{shot.audioSfx}
                </p>
                <p className="text-[#9C9A93] leading-relaxed">
                  <span className="text-[#7DB88E]">Corte no CapCut: </span>{shot.corteCapCut}
                </p>
              </div>
              <div className="space-y-3">
                <div className="rounded-md border border-white/10 bg-[#0E0E10] p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#D8D4CB]">1. Keyframe 2D (estático 9:16)</span>
                    <CopyButton
                      id={`kf-${shot.id}`}
                      label="Copiar Keyframe"
                      text={shot.keyframePrompt2D}
                      copiedKey={copiedKey}
                      onCopy={copy}
                    />
                  </div>
                  <p className="font-mono text-[10px] leading-relaxed text-[#9C9A93] line-clamp-3">
                    {shot.keyframePrompt2D}
                  </p>
                </div>
                <div className="rounded-md border border-[#D4A14B]/30 bg-[#0E0E10] p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#D4A14B]">2. Kling AI Image-to-Video (5s)</span>
                    <CopyButton
                      id={`kl-${shot.id}`}
                      label="Copiar Kling"
                      text={shot.klingVideoPrompt}
                      copiedKey={copiedKey}
                      onCopy={copy}
                      accent
                    />
                  </div>
                  <p className="font-mono text-[10px] leading-relaxed text-[#D8D4CB] line-clamp-3">
                    {shot.klingVideoPrompt}
                  </p>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function VoteBadge({ vote }: { vote: CouncilVote }) {
  if (vote === 'aprovar') {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-[#7DB88E]/15 border border-[#7DB88E]/40 px-2 py-0.5 font-mono text-[10px] uppercase text-[#7DB88E]">
        <CheckCircle2 className="h-3 w-3" />
        Aprovou
      </span>
    );
  }
  if (vote === 'aprovar_com_ressalvas') {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-[#D4A14B]/15 border border-[#D4A14B]/40 px-2 py-0.5 font-mono text-[10px] uppercase text-[#D4A14B]">
        <AlertTriangle className="h-3 w-3" />
        Com ressalvas
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded bg-[#E07A6B]/15 border border-[#E07A6B]/40 px-2 py-0.5 font-mono text-[10px] uppercase text-[#E07A6B]">
      <XCircle className="h-3 w-3" />
      Bloqueou
    </span>
  );
}

function CouncilChatCard({ entry }: { entry: CouncilEntry }) {
  return (
    <article className="rounded-lg border border-white/10 bg-[#161619] p-4 sm:p-5 space-y-3 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/10 pb-2.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <MessageSquare className="h-3.5 w-3.5 text-[#D4A14B] shrink-0" />
            <h4 className="font-semibold text-[#F4F1EA]">{entry.agentName}</h4>
          </div>
          <p className="text-[11px] text-[#9C9A93] mt-0.5">{entry.especialidade}</p>
        </div>
        <VoteBadge vote={entry.voto} />
      </div>

      <p className="text-sm leading-relaxed text-[#F4F1EA]">{entry.falaNoChat}</p>

      <div className="rounded-md border border-white/10 bg-[#0E0E10] p-3 space-y-1.5 text-[11px]">
        <p className="text-[#D4A14B] font-medium">Prova de leitura ({entry.scriptVersion}):</p>
        <p className="text-[#D8D4CB] leading-relaxed">{entry.leuVersaoConfirmacao}</p>
      </div>

      {entry.objecoesConcretas.length > 0 && (
        <div className="space-y-1 text-[11px]">
          <p className="text-[#E07A6B] font-medium">Objeções levantadas:</p>
          <ul className="space-y-1 text-[#D8D4CB]">
            {entry.objecoesConcretas.map((obj, idx) => (
              <li key={idx}>• {obj}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="text-[11px] text-[#7DB88E] leading-relaxed">
        <strong>Decisão:</strong> {entry.mudancaExigidaOuAprovada}
      </p>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 border-t border-white/5 font-mono text-[10px] text-[#9C9A93]">
        <span>Modelo: {entry.modelId}</span>
        <span>Latência: {entry.duracaoMs}ms</span>
        <span>~{entry.tokensEstimados.toLocaleString('pt-BR')} tokens est.</span>
        <span>SHA-256: {entry.scriptSha256.slice(0, 12)}…</span>
        <span>{new Date(entry.executadoEm).toLocaleString('pt-BR')}</span>
      </div>
    </article>
  );
}

export function Council14Tab() {
  const { copiedKey, copy } = useCopyState();
  const [roundView, setRoundView] = useState<'r2' | 'r1' | 'fixes'>('r2');
  const t = EP1_COUNCIL_TRANSCRIPT;

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-[#7DB88E]/40 bg-[#161619] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono text-[#7DB88E]">
              <ShieldCheck className="h-4 w-4" />
              <span>Execução real verificada · 2 rodadas · 14 departamentos</span>
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
              Conselho Completo — {t.episodio}
            </h3>
            <p className="text-xs text-[#9C9A93] max-w-3xl">{t.notaMetodologica}</p>
          </div>
          <CopyButton
            id="council-full-md"
            label="Copiar ata completa"
            text={buildCouncilTranscriptMarkdown(t)}
            copiedKey={copiedKey}
            onCopy={copy}
            accent
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 text-xs">
          <div className="rounded-md border border-white/10 bg-[#0E0E10] p-4 space-y-1.5">
            <p className="font-mono text-[#D4A14B]">
              Rodada 1 · {t.versaoInicial} · SHA-256: {t.sha256Inicial.slice(0, 12)}…
            </p>
            <p className="text-[#F4F1EA] font-medium">
              {t.rodada1.summary.aprovar} aprovar · {t.rodada1.summary.aprovar_com_ressalvas} com ressalvas · {t.rodada1.summary.bloquear} bloquear
            </p>
            <p className="text-[11px] text-[#9C9A93]">
              Showrunner bloqueou a v1.0-draft por inversão causal (E1-S14/E1-S15), quebra de POV (E1-S13) e tese prematura (E1-S23).
            </p>
          </div>
          <div className="rounded-md border border-[#7DB88E]/40 bg-[#0E0E10] p-4 space-y-1.5">
            <p className="font-mono text-[#7DB88E]">
              Rodada 2 · {t.versaoFinal} · SHA-256: {t.sha256Final.slice(0, 12)}…
            </p>
            <p className="text-[#F4F1EA] font-medium">
              {t.rodada2.summary.aprovar} aprovar · {t.rodada2.summary.aprovar_com_ressalvas} com ressalvas · {t.rodada2.summary.bloquear} bloquear
            </p>
            <p className="text-[11px] text-[#9C9A93]">
              Todos os 14 departamentos releram o documento revisado e aprovaram por unanimidade.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setRoundView('r2')}
          className={`rounded border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
            roundView === 'r2'
              ? 'border-[#7DB88E] bg-[#7DB88E]/10 text-[#7DB88E]'
              : 'border-white/15 bg-[#0E0E10] text-[#9C9A93] hover:text-[#F4F1EA]'
          }`}
        >
          Rodada 2 · Releitura (14/14 Aprovado)
        </button>
        <button
          type="button"
          onClick={() => setRoundView('fixes')}
          className={`rounded border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
            roundView === 'fixes'
              ? 'border-[#D4A14B] bg-[#D4A14B]/10 text-[#D4A14B]'
              : 'border-white/15 bg-[#0E0E10] text-[#9C9A93] hover:text-[#F4F1EA]'
          }`}
        >
          Correções aplicadas ({t.correcoesAplicadas.length})
        </button>
        <button
          type="button"
          onClick={() => setRoundView('r1')}
          className={`rounded border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
            roundView === 'r1'
              ? 'border-[#D4A14B] bg-[#D4A14B]/10 text-[#D4A14B]'
              : 'border-white/15 bg-[#0E0E10] text-[#9C9A93] hover:text-[#F4F1EA]'
          }`}
        >
          Rodada 1 · Críticas iniciais (5/8/1)
        </button>
      </div>

      {roundView === 'fixes' ? (
        <div className="rounded-lg border border-white/10 bg-[#161619] p-5 sm:p-6 space-y-3 text-xs">
          <h4 className="font-semibold text-[#F4F1EA] text-sm">
            Mudanças reais aplicadas entre v1.0-draft e v2.0-consensus
          </h4>
          <ul className="space-y-2 text-[#D8D4CB] leading-relaxed">
            {t.correcoesAplicadas.map((fix, i) => (
              <li key={i} className="rounded-md border border-white/10 bg-[#0E0E10] p-3">
                {fix}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {(roundView === 'r2' ? t.rodada2.entries : t.rodada1.entries).map((entry) => (
            <CouncilChatCard key={`${roundView}-${entry.agentId}`} entry={entry} />
          ))}
        </div>
      )}
    </div>
  );
}
