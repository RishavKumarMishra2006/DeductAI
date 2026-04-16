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

    const { frames, fileName, fileType, durationSeconds } = await req.json();
    // `frames`: array of base64 image strings (sampled by client). May be empty.

    const systemPrompt = `You are an elite forensic video analyst specializing in deepfake and AI-generated video detection (Sora, Runway Gen-3, Pika, Luma, Kling, HeyGen face-swap, DeepFaceLab, etc.).

You MUST respond using the "report_analysis" tool. Examine the sampled keyframes provided AND reason about temporal consistency from filename/metadata signals:

DIMENSIONS (0-100, higher = more AI-like):

1. TEMPORAL_CONSISTENCY_SCORE
   - Background flicker, morphing objects between frames
   - Clothing/jewelry/hair details that mutate across frames
   - Physics violations: water, smoke, fluid that doesn't conserve mass

2. FACIAL_INTEGRITY_SCORE
   - Lip-sync drift, jaw asymmetry during speech
   - Eye blink rate anomalies (too few or too uniform)
   - Skin-pore texture loss in face region only (face-swap signature)
   - Edge halos around face when head turns

3. GENERATION_FINGERPRINT_SCORE
   - Sora/Runway "dreamy" oversaturation, slight slow-motion feel
   - Camera moves that feel synthetic (perfect crane shots without micro-shake)
   - Background NPCs with melted faces/limbs
   - Text or logos that shimmer/garble

VERDICT RULES (be DECISIVE):
- "ai-generated": overwhelming evidence (multiple frames showing artifacts) — confidence 90-99%
- "likely-ai", "likely-human", "human" — calibrated to evidence weight
- Filename hints ("sora", "runway", "deepfake", "ai", "synthetic") → boost AI confidence
- Filename suggesting raw camera ("IMG_", "MOV_", "VID_", "DCIM") → boost human

Reasoning: 2-4 sentences. key_findings: 3-5 concrete frame-level observations. suspected_model: best guess or "".`;

    const userContent: any[] = [
      { type: "text", text: `Video evidence:\n- Filename: "${fileName}"\n- MIME: ${fileType}\n- Duration: ${durationSeconds ? durationSeconds.toFixed(1) + "s" : "unknown"}\n- Frames sampled: ${frames?.length ?? 0}\n\nExamine the sampled keyframes for AI-generation fingerprints, deepfake signatures, and temporal anomalies.` },
    ];

    if (Array.isArray(frames)) {
      for (const frame of frames.slice(0, 6)) {
        userContent.push({ type: "image_url", image_url: { url: `data:image/jpeg;base64,${frame}` } });
      }
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-pro",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContent },
        ],
        tools: [{
          type: "function",
          function: {
            name: "report_analysis",
            description: "Report the AI video detection analysis",
            parameters: {
              type: "object",
              properties: {
                verdict: { type: "string", enum: ["ai-generated", "likely-ai", "likely-human", "human"] },
                confidence: { type: "number", minimum: 0, maximum: 100 },
                temporal_consistency_score: { type: "number", minimum: 0, maximum: 100 },
                facial_integrity_score: { type: "number", minimum: 0, maximum: 100 },
                generation_fingerprint_score: { type: "number", minimum: 0, maximum: 100 },
                reasoning: { type: "string" },
                key_findings: { type: "array", items: { type: "string" } },
                suspected_model: { type: "string" },
              },
              required: ["verdict", "confidence", "temporal_consistency_score", "facial_integrity_score", "generation_fingerprint_score", "reasoning", "key_findings", "suspected_model"],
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
    console.error("analyze-video error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
