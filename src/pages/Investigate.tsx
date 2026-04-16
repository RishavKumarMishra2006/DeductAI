import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import ResultsPanel, { type AnalysisResult } from '@/components/ResultsPanel';
import {
  Image as ImageIcon, Video, Music, FileText, Copy,
  Brain, Fingerprint, Eye, Upload, X, Sparkles, FileWarning,
  Activity, Mic, Film, GitBranch, Type, Layers,
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { sounds } from '@/lib/sounds';
import { Textarea } from '@/components/ui/textarea';
import { saveCase } from '@/lib/caseStore';

type Mode = 'image' | 'audio' | 'video' | 'text' | 'plagiarism';

const modes: { id: Mode; label: string; icon: any; accent: string; desc: string }[] = [
  { id: 'image',       label: 'Image',       icon: ImageIcon, accent: '38 85% 58%',  desc: 'Detect AI-generated photos' },
  { id: 'video',       label: 'Video',       icon: Video,     accent: '200 70% 58%', desc: 'Unmask deepfakes & synthetic clips' },
  { id: 'audio',       label: 'Audio',       icon: Music,     accent: '280 65% 60%', desc: 'Spot voice clones & TTS' },
  { id: 'text',        label: 'Text',        icon: FileText,  accent: '160 55% 52%', desc: 'Identify LLM-written prose' },
  { id: 'plagiarism',  label: 'Plagiarism',  icon: Copy,      accent: '0 75% 60%',   desc: 'Find copied & paraphrased passages' },
];

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function extractVideoFrames(file: File, count = 5): Promise<{ frames: string[]; duration: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.src = url;
    const frames: string[] = [];

    video.addEventListener('loadedmetadata', () => {
      const duration = isFinite(video.duration) ? video.duration : 0;
      const canvas = document.createElement('canvas');
      canvas.width = Math.min(video.videoWidth || 640, 640);
      canvas.height = Math.min(video.videoHeight || 360, 360);
      const ctx = canvas.getContext('2d')!;

      let i = 0;
      const captureNext = () => {
        if (i >= count || duration === 0) {
          URL.revokeObjectURL(url);
          resolve({ frames, duration });
          return;
        }
        const t = (duration * (i + 0.5)) / count;
        const onSeek = () => {
          video.removeEventListener('seeked', onSeek);
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          frames.push(canvas.toDataURL('image/jpeg', 0.7).split(',')[1]);
          i++;
          captureNext();
        };
        video.addEventListener('seeked', onSeek);
        video.currentTime = t;
      };
      captureNext();
    });

    video.addEventListener('error', () => {
      URL.revokeObjectURL(url);
      resolve({ frames: [], duration: 0 });
    });
  });
}

async function getAudioDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = document.createElement('audio');
    audio.src = url;
    audio.addEventListener('loadedmetadata', () => {
      const d = isFinite(audio.duration) ? audio.duration : 0;
      URL.revokeObjectURL(url);
      resolve(d);
    });
    audio.addEventListener('error', () => { URL.revokeObjectURL(url); resolve(0); });
  });
}

export default function Investigate() {
  const [mode, setMode] = useState<Mode>('image');
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [currentFile, setCurrentFile] = useState<{ name: string; type: string } | null>(null);
  const [textInput, setTextInput] = useState('');
  const [filePreview, setFilePreview] = useState<{ name: string; size: number; preview?: string } | null>(null);

  const reset = () => {
    setResult(null);
    setError(null);
    setCurrentFile(null);
    setFilePreview(null);
    setTextInput('');
  };

  const switchMode = (m: Mode) => {
    if (m === mode) return;
    sounds.whoosh();
    setMode(m);
    reset();
  };

  const runImage = async (file: File) => {
    const imageBase64 = await fileToBase64(file);
    const { data, error: fnError } = await supabase.functions.invoke('analyze-image', {
      body: { imageBase64, fileName: file.name, fileType: file.type },
    });
    if (fnError) throw new Error(fnError.message || 'Analysis failed');
    if (data?.error) throw new Error(data.error);
    const a = data.analysis;
    return {
      verdict: a.verdict,
      confidence: Math.round(a.confidence),
      reasoning: a.reasoning,
      keyFindings: a.key_findings,
      suspectedModel: a.suspected_model,
      details: [
        { label: 'Pattern Analysis',     score: Math.round(a.pattern_analysis_score), icon: Brain },
        { label: 'Artifact Detection',   score: Math.round(a.artifact_detection_score), icon: Fingerprint },
        { label: 'Metadata Forensics',   score: Math.round(a.metadata_forensics_score), icon: Eye },
      ],
    } as AnalysisResult;
  };

  const runAudio = async (file: File) => {
    const audioBase64 = await fileToBase64(file);
    const durationSeconds = await getAudioDuration(file);
    const { data, error: fnError } = await supabase.functions.invoke('analyze-audio', {
      body: { audioBase64, fileName: file.name, fileType: file.type, durationSeconds },
    });
    if (fnError) throw new Error(fnError.message || 'Analysis failed');
    if (data?.error) throw new Error(data.error);
    const a = data.analysis;
    return {
      verdict: a.verdict,
      confidence: Math.round(a.confidence),
      reasoning: a.reasoning,
      keyFindings: a.key_findings,
      suspectedModel: a.suspected_model,
      details: [
        { label: 'Spectral Coherence',     score: Math.round(a.spectral_coherence_score), icon: Activity },
        { label: 'Prosodic Naturalness',   score: Math.round(a.prosodic_naturalness_score), icon: Mic },
        { label: 'Artifact Detection',     score: Math.round(a.artifact_detection_score), icon: Fingerprint },
      ],
    } as AnalysisResult;
  };

  const runVideo = async (file: File) => {
    const { frames, duration } = await extractVideoFrames(file, 5);
    const { data, error: fnError } = await supabase.functions.invoke('analyze-video', {
      body: { frames, fileName: file.name, fileType: file.type, durationSeconds: duration },
    });
    if (fnError) throw new Error(fnError.message || 'Analysis failed');
    if (data?.error) throw new Error(data.error);
    const a = data.analysis;
    return {
      verdict: a.verdict,
      confidence: Math.round(a.confidence),
      reasoning: a.reasoning,
      keyFindings: a.key_findings,
      suspectedModel: a.suspected_model,
      details: [
        { label: 'Temporal Consistency',    score: Math.round(a.temporal_consistency_score), icon: Film },
        { label: 'Facial Integrity',        score: Math.round(a.facial_integrity_score), icon: Eye },
        { label: 'Generation Fingerprint',  score: Math.round(a.generation_fingerprint_score), icon: Fingerprint },
      ],
    } as AnalysisResult;
  };

  const runText = async (text: string) => {
    const { data, error: fnError } = await supabase.functions.invoke('analyze-text', { body: { text } });
    if (fnError) throw new Error(fnError.message || 'Analysis failed');
    if (data?.error) throw new Error(data.error);
    const a = data.analysis;
    return {
      verdict: a.verdict,
      confidence: Math.round(a.confidence),
      reasoning: a.reasoning,
      keyFindings: a.key_findings,
      suspectedModel: a.suspected_model,
      details: [
        { label: 'Perplexity & Burstiness',  score: Math.round(a.perplexity_score), icon: Activity },
        { label: 'Stylistic Fingerprint',    score: Math.round(a.stylistic_fingerprint_score), icon: Type },
        { label: 'Semantic Coherence',       score: Math.round(a.semantic_coherence_score), icon: Layers },
      ],
    } as AnalysisResult;
  };

  const runPlagiarism = async (text: string) => {
    const { data, error: fnError } = await supabase.functions.invoke('analyze-plagiarism', { body: { text } });
    if (fnError) throw new Error(fnError.message || 'Analysis failed');
    if (data?.error) throw new Error(data.error);
    const a = data.analysis;
    return {
      verdict: a.verdict,
      confidence: Math.round(a.confidence),
      reasoning: a.reasoning,
      matches: a.matches,
      matchPercentage: Math.round(a.overall_match_percentage),
      details: [
        { label: 'Originality',          score: Math.round(a.originality_score), icon: Sparkles },
        { label: 'Paraphrase Risk',      score: Math.round(a.paraphrase_risk_score), icon: GitBranch },
        { label: 'Direct Match Risk',    score: Math.round(a.direct_match_risk_score), icon: FileWarning },
      ],
    } as AnalysisResult;
  };

  const analyze = useCallback(async (input: { file?: File; text?: string }) => {
    setResult(null);
    setError(null);
    setScanning(true);

    try {
      let res: AnalysisResult;
      const labelName = input.file?.name ?? 'Submitted text';
      const labelType = input.file?.type ?? mode;
      setCurrentFile({ name: labelName, type: labelType });

      if (mode === 'image' && input.file)         res = await runImage(input.file);
      else if (mode === 'audio' && input.file)    res = await runAudio(input.file);
      else if (mode === 'video' && input.file)    res = await runVideo(input.file);
      else if (mode === 'text' && input.text)     res = await runText(input.text);
      else if (mode === 'plagiarism' && input.text) res = await runPlagiarism(input.text);
      else throw new Error('Invalid input for selected mode');

      setResult(res);
      saveCase({
        mediaType: mode,
        fileName: labelName,
        verdict: res.verdict,
        confidence: res.confidence,
        reasoning: res.reasoning,
        raw: res,
      });
    } catch (e) {
      console.error('Analysis error:', e);
      setError(e instanceof Error ? e.message : 'An unknown error occurred');
    } finally {
      setScanning(false);
    }
  }, [mode]);

  const handleFile = (file: File) => {
    sounds.upload();
    const validate = () => {
      if (mode === 'image' && !file.type.startsWith('image')) return 'Please select an image file';
      if (mode === 'audio' && !file.type.startsWith('audio')) return 'Please select an audio file';
      if (mode === 'video' && !file.type.startsWith('video')) return 'Please select a video file';
      return null;
    };
    const err = validate();
    if (err) {
      toast({ title: 'Wrong file type', description: err });
      return;
    }
    const fp: any = { name: file.name, size: file.size };
    if (mode === 'image') {
      const r = new FileReader();
      r.onload = (e) => { fp.preview = e.target?.result as string; setFilePreview({ ...fp }); };
      r.readAsDataURL(file);
    }
    setFilePreview(fp);
    analyze({ file });
  };

  const accent = modes.find(m => m.id === mode)!.accent;

  return (
    <div className="min-h-screen pt-24 pb-16 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="font-display text-4xl sm:text-5xl font-bold gaslight-text mb-3">Investigation Room</h1>
          <p className="font-body text-muted-foreground">
            Submit your evidence. The deductive engine shall render its verdict.
          </p>
        </motion.div>

        {/* Mode pills */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-strong rounded-2xl p-2 flex flex-wrap gap-1.5 mb-6 justify-center"
        >
          {modes.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                onClick={() => switchMode(m.id)}
                onMouseEnter={() => sounds.hover()}
                className="relative px-3 sm:px-4 py-2 rounded-xl font-mono text-[11px] tracking-wider uppercase transition-colors flex items-center gap-2"
                style={{ color: active ? `hsl(${m.accent})` : 'hsl(var(--muted-foreground))' }}
              >
                {active && (
                  <motion.div
                    layoutId="mode-active"
                    className="absolute inset-0 rounded-xl"
                    style={{ background: `hsl(${m.accent} / 0.12)`, border: `1px solid hsl(${m.accent} / 0.35)` }}
                    transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                  />
                )}
                <span className="relative flex items-center gap-2">
                  <m.icon className="w-3.5 h-3.5" />
                  <span>{m.label}</span>
                </span>
              </button>
            );
          })}
        </motion.div>

        <motion.p
          key={mode + '-desc'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center font-mono text-xs text-muted-foreground mb-6 tracking-wider"
        >
          {modes.find(m => m.id === mode)!.desc}
        </motion.p>

        {/* Input */}
        <AnimatePresence mode="wait">
          {(mode === 'text' || mode === 'plagiarism') ? (
            <motion.div
              key="text-input"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="glass-strong rounded-2xl p-6"
            >
              <Textarea
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={mode === 'text'
                  ? 'Paste the text in question. Minimum 50 characters for accurate analysis...'
                  : 'Paste the work you suspect of plagiarism. Minimum 50 characters...'}
                className="min-h-[180px] glass-light border-border/40 font-body text-base resize-y"
              />
              <div className="flex items-center justify-between mt-4">
                <span className="font-mono text-[10px] text-muted-foreground tracking-wider">
                  {textInput.length} chars · {textInput.trim().split(/\s+/).filter(Boolean).length} words
                </span>
                <button
                  onClick={() => { sounds.click(); analyze({ text: textInput }); }}
                  disabled={textInput.trim().length < 50 || scanning}
                  onMouseEnter={() => sounds.hover()}
                  className="btn-sherlock text-xs disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Analyze Evidence
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="file-input"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <FileDropZone mode={mode} accent={accent} onFile={handleFile} preview={filePreview} onClear={reset} />
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {currentFile && (scanning || result || error) && (
            <ResultsPanel
              key={currentFile.name + (result?.verdict ?? 'pending')}
              fileName={currentFile.name}
              fileType={currentFile.type}
              result={result}
              scanning={scanning}
              error={error}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function FileDropZone({
  mode, accent, onFile, preview, onClear,
}: {
  mode: Mode;
  accent: string;
  onFile: (f: File) => void;
  preview: { name: string; size: number; preview?: string } | null;
  onClear: () => void;
}) {
  const [drag, setDrag] = useState(false);
  const inputRef = useState<HTMLInputElement | null>(null);
  const ref = (el: HTMLInputElement | null) => inputRef[1](el);
  const accept = mode === 'image' ? 'image/*' : mode === 'audio' ? 'audio/*' : 'video/*';

  return (
    <motion.div
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault(); setDrag(false);
        const f = e.dataTransfer.files[0];
        if (f) onFile(f);
      }}
      onClick={() => { sounds.click(); inputRef[0]?.click(); }}
      onMouseEnter={() => sounds.hover()}
      animate={{
        borderColor: drag ? `hsl(${accent})` : `hsl(${accent} / 0.25)`,
        boxShadow: drag ? `0 0 50px hsl(${accent} / 0.2)` : '0 0 0px transparent',
      }}
      className="glass-strong rounded-2xl border-2 border-dashed p-12 flex flex-col items-center justify-center gap-4 cursor-pointer transition-all min-h-[260px] relative overflow-hidden"
    >
      <AnimatePresence mode="wait">
        {preview ? (
          <motion.div
            key="preview"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="flex flex-col items-center gap-3"
          >
            {preview.preview && (
              <img src={preview.preview} alt="" className="w-36 h-36 object-cover rounded-xl border border-primary/30 shadow-2xl" />
            )}
            <p className="font-mono text-sm text-foreground">{preview.name}</p>
            <p className="font-mono text-xs text-muted-foreground">{(preview.size / 1024 / 1024).toFixed(2)} MB</p>
            <button
              onClick={(e) => { e.stopPropagation(); onClear(); sounds.click(); }}
              className="mt-2 flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive transition-colors font-mono"
            >
              <X className="w-3 h-3" /> Remove
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-4"
          >
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 2.5, repeat: Infinity }}
              className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ background: `hsl(${accent} / 0.12)`, border: `1px solid hsl(${accent} / 0.3)` }}
            >
              <Upload className="w-7 h-7" style={{ color: `hsl(${accent})` }} />
            </motion.div>
            <div className="text-center">
              <p className="font-display text-lg text-foreground">Submit Your Evidence</p>
              <p className="font-mono text-xs text-muted-foreground mt-1 tracking-wide capitalize">
                Drag & drop or click • {mode}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute inset-0 fog-overlay animate-fog-drift opacity-30 pointer-events-none" />

      <input
        ref={ref}
        type="file"
        className="hidden"
        accept={accept}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); }}
      />
    </motion.div>
  );
}
