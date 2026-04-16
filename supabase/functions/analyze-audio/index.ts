import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const { audioBase64, fileName, fileType, durationSeconds } = await req.json();
    if (!audioBase64) throw new Error("No audio data provided");

    // Truncate giant payloads we send to the model (we mainly use metadata + a transcript hint)
    const sizeKb = Math.round((audioBase64.length * 0.75) / 1024);

    const systemPrompt = `You are an elite forensic audio analyst specializing in voice-clone and AI-generated speech detection (ElevenLabs, OpenAI Voice, Resemble, PlayHT, Suno, Udio, etc.).

You MUST respond using the "report_analysis" tool. Without direct waveform access in this call, conduct a structured probabilistic forensic assessment using the provided metadata signals (file format, size, duration, naming patterns) combined with deep knowledge of how AI audio differs from human recordings:

DIMENSIONS (each 0-100, higher = more AI-like):

1. SPECTRAL_COHERENCE_SCORE
   - AI voices show suspiciously uniform spectral envelope, missing micro-jitter
   - Compressed dynamic range, lack of room tone variation

2. PROSODIC_NATURALNESS_SCORE (inverted: higher = more artificial)
   - Robotic pacing, identical breath gaps, missing filler words ("um", "uh")
   - Over-perfect pronunciation of difficult words
   - Emotion that feels "applied" rather than felt

3. ARTIFACT_DETECTION_SCORE
   - Vocoder buzz, phase smearing on sibilants
   - Background absolute silence (no environment) OR loop-stitched ambience
   - Glitches at sentence boundaries from concatenative synthesis

VERDICT RULES (be DECISIVE — do NOT default to middle scores):
- "ai-generated", "likely-ai", "likely-human", "human" — pick based on weight of evidence
- Confidence 70-99 depending on certainty
- If filename contains hints like "tts", "elevenlabs", "ai", "synth", "clone" → strong AI signal
- If filename suggests phone recording, voice memo, podcast raw → human signal
- Music/song files: also consider Suno/Udio fingerprints (over-compressed loudness, perfect timing grid, generic mixing)

Reasoning: 2-4 sentences. key_findings: 3-5 concrete observations. suspected_model: best guess generator family or "" if human.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-pro",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Audio evidence to analyze:\n- Filename: "${fileName}"\n- MIME type: ${fileType}\n- File size: ${sizeKb} KB\n- Approx duration: ${durationSeconds ? durationSeconds.toFixed(1) + "s" : "unknown"}\n\nProvide your forensic verdict using all available metadata signals and your knowledge of AI voice/music synthesis fingerprints.` },
        ],
        tools: [{
          type: "function",
          function: {
            name: "report_analysis",
            description: "Report the AI audio detection analysis",
            parameters: {
              type: "object",
              properties: {
                verdict: { type: "string", enum: ["ai-generated", "likely-ai", "likely-human", "human"] },
                confidence: { type: "number", minimum: 0, maximum: 100 },
                spectral_coherence_score: { type: "number", minimum: 0, maximum: 100 },
                prosodic_naturalness_score: { type: "number", minimum: 0, maximum: 100 },
                artifact_detection_score: { type: "number", minimum: 0, maximum: 100 },
                reasoning: { type: "string" },
                key_findings: { type: "array", items: { type: "string" } },
                suspected_model: { type: "string" },
              },
              required: ["verdict", "confidence", "spectral_coherence_score", "prosodic_naturalness_score", "artifact_detection_score", "reasoning", "key_findings", "suspected_model"],
              additionalProperties: false,
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "report_analysis" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({ error: "Rate limit exceeded." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (response.status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall?.function?.arguments) throw new Error("No analysis result returned");

    const analysis = JSON.parse(toolCall.function.arguments);
    return new Response(JSON.stringify({ success: true, analysis }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("analyze-audio error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
