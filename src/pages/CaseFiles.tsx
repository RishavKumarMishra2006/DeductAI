import { motion } from 'framer-motion';
import { FileText, Clock, AlertTriangle, CheckCircle, Shield, Trash2, Download, Image as ImageIcon, Music, Video, Copy } from 'lucide-react';
import { sounds } from '@/lib/sounds';
import { useEffect, useState } from 'react';
import { loadCases, clearCases, timeAgo, type CaseRecord } from '@/lib/caseStore';

const verdictMeta: Record<string, { color: string; icon: any }> = {
  'ai-generated':       { color: 'hsl(0 75% 55%)',   icon: AlertTriangle },
  'likely-ai':          { color: 'hsl(38 85% 58%)',  icon: AlertTriangle },
  'likely-human':       { color: 'hsl(200 70% 58%)', icon: Shield },
  'human':              { color: 'hsl(140 55% 52%)', icon: CheckCircle },
  'highly-plagiarized': { color: 'hsl(0 75% 55%)',   icon: AlertTriangle },
  'likely-plagiarized': { color: 'hsl(38 85% 58%)',  icon: AlertTriangle },
  'likely-original':    { color: 'hsl(200 70% 58%)', icon: Shield },
  'original':           { color: 'hsl(140 55% 52%)', icon: CheckCircle },
};

const mediaIcon: Record<string, any> = {
  image: ImageIcon, audio: Music, video: Video, text: FileText, plagiarism: Copy,
};

export default function CaseFiles() {
  const [cases, setCases] = useState<CaseRecord[]>([]);

  useEffect(() => { setCases(loadCases()); }, []);

  const handleClear = () => {
    sounds.alert();
    clearCases();
    setCases([]);
  };

  const handleExport = () => {
    sounds.success();
    const dossier = {
      generated: new Date().toISOString(),
      bureau: 'DeductAI Forensic Bureau',
      total_cases: cases.length,
      cases,
    };
    const blob = new Blob([JSON.stringify(dossier, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deductai-dossier-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen pt-24 pb-16 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="font-display text-4xl sm:text-5xl font-bold gaslight-text mb-3">Case Files</h1>
          <p className="font-body text-muted-foreground">
            A chronicle of your investigations, archived in the evidence locker.
          </p>
        </motion.div>

        {cases.length > 0 && (
          <div className="flex justify-end gap-2 mb-4">
            <button
              onClick={handleExport}
              onMouseEnter={() => sounds.hover()}
              className="glass-light rounded-lg px-3 py-2 font-mono text-[11px] tracking-wider uppercase text-foreground/80 hover:text-primary transition-colors flex items-center gap-2"
            >
              <Download className="w-3.5 h-3.5" /> Export Dossier
            </button>
            <button
              onClick={handleClear}
              onMouseEnter={() => sounds.hover()}
              className="glass-light rounded-lg px-3 py-2 font-mono text-[11px] tracking-wider uppercase text-foreground/80 hover:text-destructive transition-colors flex items-center gap-2"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear
            </button>
          </div>
        )}

        {cases.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="glass-strong rounded-2xl p-12 text-center"
          >
            <FileText className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
            <p className="font-display text-xl text-foreground mb-2">The Evidence Locker is Empty</p>
            <p className="font-body text-muted-foreground">
              Submit evidence on the Investigation page to begin building your case file archive.
            </p>
          </motion.div>
        ) : (
          <div className="space-y-3">
            {cases.map((c, i) => {
              const meta = verdictMeta[c.verdict] ?? verdictMeta['likely-human'];
              const Icon = meta.icon;
              const MIcon = mediaIcon[c.mediaType] ?? FileText;
              return (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: Math.min(i * 0.05, 0.5) }}
                  whileHover={{ x: 4 }}
                  onMouseEnter={() => sounds.hover()}
                  onClick={() => sounds.click()}
                  className="glass-panel rounded-xl p-4 sm:p-5 flex items-center gap-4 cursor-pointer hover:border-primary/30 transition-colors"
                >
                  <div className="w-10 h-10 rounded-lg glass-light flex items-center justify-center flex-shrink-0">
                    <MIcon className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-primary">{c.id}</span>
                      <span className="font-display text-sm text-foreground truncate">{c.fileName}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                      <span className="font-mono text-[10px] tracking-wider uppercase text-muted-foreground">{c.mediaType}</span>
                      <span className="font-mono text-[10px] text-muted-foreground flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" /> {timeAgo(c.createdAt)}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">{c.confidence}% conf.</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Icon className="w-4 h-4" style={{ color: meta.color }} />
                    <span className="font-mono text-[11px] hidden sm:inline" style={{ color: meta.color }}>
                      {c.verdict.replace(/-/g, ' ')}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
