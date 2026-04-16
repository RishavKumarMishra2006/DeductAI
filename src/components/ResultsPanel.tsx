import { motion } from 'framer-motion';
import { Shield, AlertTriangle, CheckCircle, Eye, Sparkles, FileWarning } from 'lucide-react';
import { useEffect } from 'react';
import { sounds } from '@/lib/sounds';

export interface DetailMetric {
  label: string;
  score: number;
  icon: React.ElementType;
}

export interface PlagiarismMatch {
  passage: string;
  suspected_source: string;
  match_type: string;
  confidence: number;
}

export interface AnalysisResult {
  verdict: string;
  confidence: number;
  details: DetailMetric[];
  reasoning?: string;
  keyFindings?: string[];
  suspectedModel?: string;
  matches?: PlagiarismMatch[];
  matchPercentage?: number;
}

const verdictMap: Record<string, { color: string; label: string; icon: React.ElementType; bg: string }> = {
  // AI-detection verdicts
  'ai-generated':   { color: 'hsl(0 75% 55%)',   label: 'AI Generated',     icon: AlertTriangle, bg: 'hsl(0 75% 55% / 0.12)' },
  'likely-ai':      { color: 'hsl(38 85% 58%)',  label: 'Likely AI',        icon: AlertTriangle, bg: 'hsl(38 85% 58% / 0.12)' },
  'likely-human':   { color: 'hsl(200 70% 58%)', label: 'Likely Human',     icon: Shield,        bg: 'hsl(200 70% 58% / 0.12)' },
  'human':          { color: 'hsl(140 55% 52%)', label: 'Authentic Human',  icon: CheckCircle,   bg: 'hsl(140 55% 52% / 0.12)' },
  // Plagiarism verdicts
  'highly-plagiarized': { color: 'hsl(0 75% 55%)',   label: 'Highly Plagiarized', icon: FileWarning,  bg: 'hsl(0 75% 55% / 0.12)' },
  'likely-plagiarized': { color: 'hsl(38 85% 58%)',  label: 'Likely Plagiarized', icon: FileWarning,  bg: 'hsl(38 85% 58% / 0.12)' },
  'likely-original':    { color: 'hsl(200 70% 58%)', label: 'Likely Original',    icon: Sparkles,     bg: 'hsl(200 70% 58% / 0.12)' },
  'original':           { color: 'hsl(140 55% 52%)', label: 'Original Work',      icon: CheckCircle,  bg: 'hsl(140 55% 52% / 0.12)' },
};

interface ResultsPanelProps {
  fileName: string;
  fileType: string;
  result: AnalysisResult | null;
  scanning: boolean;
  error?: string | null;
}

export default function ResultsPanel({ fileName, fileType, result, scanning, error }: ResultsPanelProps) {
  useEffect(() => { if (scanning) sounds.scan(); }, [scanning]);

  useEffect(() => {
    if (result) {
      const v = result.verdict;
      if (v === 'human' || v === 'likely-human' || v === 'original' || v === 'likely-original') sounds.success();
      else sounds.alert();
    }
  }, [result]);

  if (error) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-strong rounded-2xl p-8 max-w-2xl mx-auto mt-8"
      >
        <div className="text-center">
          <AlertTriangle className="w-10 h-10 text-destructive mx-auto mb-3" />
          <h3 className="font-display text-xl text-foreground mb-2">Analysis Failed</h3>
          <p className="font-mono text-xs text-muted-foreground">{error}</p>
        </div>
      </motion.div>
    );
  }

  if (scanning) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-strong rounded-2xl p-8 max-w-2xl mx-auto mt-8 relative overflow-hidden"
      >
        <div className="text-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'linear' }}
            className="w-16 h-16 mx-auto mb-4 rounded-full border-2 border-primary/30 border-t-primary flex items-center justify-center"
          >
            <Eye className="w-6 h-6 text-primary" />
          </motion.div>
          <h3 className="font-display text-xl text-foreground mb-2">Analyzing Evidence...</h3>
          <p className="font-mono text-xs text-muted-foreground tracking-wider">
            {fileName} • {fileType.toUpperCase()}
          </p>
          <p className="font-mono text-[10px] text-muted-foreground/60 mt-2 tracking-wider">
            Engaging Gemini 2.5 Pro forensic deduction engine
          </p>
        </div>
        <div className="absolute left-0 right-0 h-px bg-primary/60 animate-scan-line" style={{ boxShadow: '0 0 12px hsl(38 85% 58% / 0.6)' }} />
      </motion.div>
    );
  }

  if (!result) return null;

  const vc = verdictMap[result.verdict] ?? verdictMap['likely-human'];
  const VerdictIcon = vc.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-strong rounded-2xl p-8 max-w-2xl mx-auto mt-8"
    >
      <div className="flex items-center justify-between mb-6">
        <h3 className="case-file-header text-sm">Case Report</h3>
        <span className="font-mono text-[10px] text-muted-foreground tracking-widest">CONFIDENTIAL</span>
      </div>

      {/* Verdict */}
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.15 }}
        className="flex items-center gap-4 mb-6 p-4 rounded-xl"
        style={{ background: vc.bg, border: `1px solid ${vc.color}40`, boxShadow: `inset 0 1px 0 hsl(0 0% 100% / .06)` }}
      >
        <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: `${vc.color}25` }}>
          <VerdictIcon className="w-6 h-6" style={{ color: vc.color }} />
        </div>
        <div className="flex-1">
          <p className="font-display text-xl" style={{ color: vc.color }}>{vc.label}</p>
          <p className="font-mono text-xs text-muted-foreground">
            Confidence: {result.confidence}% • {fileName}
          </p>
        </div>
        {result.suspectedModel && (
          <div className="hidden sm:block text-right">
            <p className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">Suspect</p>
            <p className="font-mono text-xs text-foreground/80">{result.suspectedModel}</p>
          </div>
        )}
      </motion.div>

      {/* Match % bar (plagiarism only) */}
      {typeof result.matchPercentage === 'number' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25 }}
          className="mb-6"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Overall Match</span>
            <span className="font-mono text-xs text-foreground">{result.matchPercentage}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-secondary/50 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${result.matchPercentage}%` }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
              className="h-full rounded-full"
              style={{ background: `linear-gradient(90deg, ${vc.color}80, ${vc.color})` }}
            />
          </div>
        </motion.div>
      )}

      {/* Detail scores */}
      <div className="space-y-3">
        {result.details.map((d, i) => (
          <motion.div
            key={d.label}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 + i * 0.08 }}
            className="flex items-center gap-3"
          >
            <d.icon className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            <span className="font-mono text-[11px] text-muted-foreground w-44">{d.label}</span>
            <div className="flex-1 h-2 rounded-full bg-secondary/40 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${d.score}%` }}
                transition={{ duration: 1, delay: 0.5 + i * 0.08, ease: 'easeOut' }}
                className="h-full rounded-full"
                style={{ background: `linear-gradient(90deg, ${vc.color}80, ${vc.color})` }}
              />
            </div>
            <span className="font-mono text-xs text-foreground w-10 text-right">{d.score}%</span>
          </motion.div>
        ))}
      </div>

      {/* Key findings */}
      {result.keyFindings && result.keyFindings.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="mt-6 p-4 rounded-xl glass-light"
        >
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mb-2">Key Findings</p>
          <ul className="space-y-1.5">
            {result.keyFindings.map((f, i) => (
              <li key={i} className="font-body text-sm text-foreground/85 leading-relaxed flex gap-2">
                <span className="text-primary mt-1">◆</span>
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </motion.div>
      )}

      {/* Plagiarism matches */}
      {result.matches && result.matches.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.75 }}
          className="mt-4 space-y-2"
        >
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mb-2">Suspected Matches</p>
          {result.matches.map((m, i) => (
            <div key={i} className="p-3 rounded-lg glass-light">
              <div className="flex items-start justify-between gap-2 mb-1">
                <p className="font-mono text-[10px] uppercase tracking-wider text-primary">{m.match_type}</p>
                <span className="font-mono text-[10px] text-muted-foreground">{m.confidence}%</span>
              </div>
              <p className="font-body text-sm text-foreground/90 italic mb-1">"{m.passage}"</p>
              <p className="font-mono text-[10px] text-muted-foreground">→ {m.suspected_source}</p>
            </div>
          ))}
        </motion.div>
      )}

      {/* Reasoning */}
      {result.reasoning && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="mt-6 p-4 rounded-xl glass-light"
        >
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mb-2">Forensic Notes</p>
          <p className="font-body text-sm text-foreground/85 leading-relaxed">{result.reasoning}</p>
        </motion.div>
      )}

      <div className="mt-8 pt-4 border-t border-border/40">
        <p className="font-body text-xs text-muted-foreground italic text-center">
          "When you have eliminated the impossible, whatever remains, however improbable, must be the truth."
        </p>
      </div>
    </motion.div>
  );
}
