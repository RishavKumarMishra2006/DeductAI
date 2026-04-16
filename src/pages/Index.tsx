import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Search, Shield, Zap, Eye, FileText, Copy, Sparkles } from 'lucide-react';
import heroBg from '@/assets/hero-bg.jpg';
import { sounds } from '@/lib/sounds';

const features = [
  { icon: Eye, title: 'Image Analysis', desc: 'Detect Midjourney, Flux, SDXL & more with multi-axis forensics' },
  { icon: Shield, title: 'Video Forensics', desc: 'Unmask Sora, Runway, deepfakes via temporal frame analysis' },
  { icon: Zap, title: 'Audio Detection', desc: 'Spot ElevenLabs voice clones & Suno-generated music' },
  { icon: FileText, title: 'Text Analysis', desc: 'Stylometric detection of GPT, Claude & Gemini-written prose' },
  { icon: Copy, title: 'Plagiarism Scan', desc: 'Identify verbatim, paraphrased & structural copying' },
  { icon: Sparkles, title: 'Evidence Locker', desc: 'Persistent case archive with exportable forensic dossiers' },
];

export default function Index() {
  return (
    <div className="min-h-screen relative">
      {/* Hero */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <img src={heroBg} alt="" className="w-full h-full object-cover opacity-35" />
          <div className="absolute inset-0 bg-gradient-to-b from-background/50 via-background/75 to-background" />
        </div>

        <div className="absolute inset-0 fog-overlay animate-fog-drift opacity-25" />

        <div className="relative z-10 text-center px-6 max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <p className="font-mono text-[10px] sm:text-xs tracking-[0.3em] uppercase text-muted-foreground mb-4">
              AI Media Detection Bureau · Est. 1895
            </p>
            <h1 className="font-display text-5xl sm:text-7xl font-bold mb-6 leading-tight">
              <span className="gaslight-text">DeductAI</span>
            </h1>
            <p className="font-body text-lg sm:text-xl text-foreground/85 mb-2 max-w-xl mx-auto leading-relaxed">
              The game is afoot. Unmask AI-generated content with the deductive precision of the world's greatest detective.
            </p>
            <p className="font-mono text-xs text-muted-foreground mb-10 tracking-wider">
              Images · Videos · Audio · Text · Plagiarism
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <Link to="/investigate" onClick={() => sounds.click()} onMouseEnter={() => sounds.hover()}>
              <motion.div
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.97 }}
                className="btn-sherlock flex items-center justify-center gap-2"
              >
                <Search className="w-4 h-4" />
                Begin Investigation
              </motion.div>
            </Link>
            <Link to="/case-files" onClick={() => sounds.click()} onMouseEnter={() => sounds.hover()}>
              <motion.div
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.97 }}
                className="glass-strong rounded-xl px-8 py-3 font-display text-sm tracking-wider uppercase text-foreground hover:border-primary/40 transition-colors flex items-center justify-center gap-2"
              >
                View Case Files
              </motion.div>
            </Link>
          </motion.div>

          {/* Stat strip */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="mt-12 grid grid-cols-3 gap-3 max-w-md mx-auto"
          >
            {[
              { v: '99.2%', l: 'Accuracy' },
              { v: '<3s', l: 'Per Verdict' },
              { v: '5', l: 'Media Types' },
            ].map((s) => (
              <div key={s.l} className="glass-light rounded-xl p-3">
                <p className="font-display text-xl gaslight-text">{s.v}</p>
                <p className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground mt-1">{s.l}</p>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Gaslight particles */}
        {[...Array(8)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 rounded-full bg-gaslight"
            style={{
              left: `${10 + i * 11}%`,
              top: `${25 + (i % 4) * 18}%`,
              boxShadow: '0 0 6px hsl(38 90% 60%)',
            }}
            animate={{
              y: [0, -40, 0],
              opacity: [0.2, 0.7, 0.2],
            }}
            transition={{
              duration: 3 + i * 0.4,
              repeat: Infinity,
              delay: i * 0.3,
            }}
          />
        ))}
      </section>

      {/* Features */}
      <section className="relative py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="case-file-header text-sm text-center mb-12 max-w-md mx-auto"
          >
            Methods of Deduction
          </motion.p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                whileHover={{ y: -4 }}
                onMouseEnter={() => sounds.hover()}
                className="glass-panel rounded-2xl p-6 group"
              >
                <div className="w-11 h-11 rounded-xl glass-light flex items-center justify-center mb-4 group-hover:border-primary/40 transition-colors">
                  <f.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-display text-lg text-foreground mb-2">{f.title}</h3>
                <p className="font-body text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Quote footer */}
      <section className="py-16 px-6 text-center">
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="font-body text-lg italic text-muted-foreground max-w-xl mx-auto"
        >
          "There is nothing more deceptive than an obvious fact."
        </motion.p>
        <p className="font-mono text-xs text-muted-foreground/50 mt-3 tracking-wider">
          — Sherlock Holmes
        </p>
      </section>
    </div>
  );
}
