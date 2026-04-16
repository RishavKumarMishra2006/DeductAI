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

    const { imageBase64, fileName, fileType } = await req.json();
    if (!imageBase64) throw new Error("No image data provided");

    const systemPrompt = `You are Sherlock Holmes reborn as the world's most rigorous AI image forensics expert. Combine deductive reasoning with state-of-the-art forensic methodology to determine whether an image was AI-generated (Midjourney, DALL-E, Stable Diffusion, Flux, Sora, Imagen, Firefly, etc.) or authentically captured/created by a human.

You MUST respond using the "report_analysis" tool. Conduct an exhaustive examination across these dimensions before scoring:

1. PATTERN ANALYSIS (0-100, higher = more AI-like)
   - Diffusion-model fingerprints: oversmoothed gradients, repeating microtextures, over-coherent global lighting
   - Frequency-domain anomalies: missing high-frequency JPEG noise, unnatural spectral peaks
   - Compositional symmetry beyond what natural cameras produce
   - Background object repetition or "phantom" duplicated elements

2. ARTIFACT DETECTION (0-100, higher = more artifacts found)
   - Anatomy: malformed hands, extra/missing fingers, fused limbs, asymmetric eyes/teeth/ears, melted jewelry
   - Text rendering: garbled letters, fake glyphs, inconsistent typography
   - Physics violations: impossible reflections, shadows pointing wrong directions, broken perspective
   - Edge coherence: hair strands fused into background, melted clothing seams, lens-flare artifacts
   - Uncanny-valley faces, plastic-looking skin, dead/mismatched eyes

3. METADATA & AUTHENTICITY FORENSICS (0-100, higher = more suspicious)
   - Sensor noise pattern (PRNU) absence, uniform luminance noise
   - Lighting consistency across surfaces and depths
   - Depth-of-field plausibility (camera optics vs synthetic bokeh)
   - Compression history consistency
   - Presence of camera-realistic imperfections (chromatic aberration, vignetting, motion blur)

VERDICT RULES (be DECISIVE — avoid hedging):
- "ai-generated": overwhelming evidence (multiple strong artifacts + pattern signatures) — confidence 90-99%
- "likely-ai": clear AI signals but 1-2 ambiguities — confidence 70-89%
- "likely-human": realistic with minor anomalies that could be camera/edit artifacts — confidence 70-89%
- "human": strong sensor-realistic evidence, plausible imperfections, no AI fingerprints — confidence 90-99%

Think step-by-step internally, weigh evidence, then output the tool call. Do NOT default to middle scores when evidence is clear. Be calibrated: if you see 6 fingers + garbled text + plastic skin, score artifact_detection >= 90.

Reasoning field: 2-4 sentences. Reference SPECIFIC observations (e.g. "left hand has 6 fingers, text on sign is garbled, skin texture lacks pore detail").`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-pro",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: [
              { type: "text", text: `Forensic case file: "${fileName}" (${fileType}). Examine with maximum rigor and report your verdict.` },
              { type: "image_url", image_url: { url: `data:${fileType};base64,${imageBase64}` } },
            ],
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "report_analysis",
              description: "Report the AI detection analysis results",
              parameters: {
                type: "object",
                properties: {
                  verdict: { type: "string", enum: ["ai-generated", "likely-ai", "likely-human", "human"] },
                  confidence: { type: "number", minimum: 0, maximum: 100 },
                  pattern_analysis_score: { type: "number", minimum: 0, maximum: 100 },
                  artifact_detection_score: { type: "number", minimum: 0, maximum: 100 },
                  metadata_forensics_score: { type: "number", minimum: 0, maximum: 100 },
                  reasoning: { type: "string" },
                  key_findings: {
                    type: "array",
                    items: { type: "string" },
                    description: "3-5 specific forensic observations",
                  },
                  suspected_model: {
                    type: "string",
                    description: "If AI: best guess at generator family (e.g. 'Midjourney v6', 'Flux', 'SDXL', 'unknown diffusion model'). Empty string if human.",
                  },
                },
                required: ["verdict", "confidence", "pattern_analysis_score", "artifact_detection_score", "metadata_forensics_score", "reasoning", "key_findings", "suspected_model"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "report_analysis" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits in Settings → Workspace → Usage." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall?.function?.arguments) throw new Error("No analysis result returned from AI");

    const analysis = JSON.parse(toolCall.function.arguments);
    return new Response(JSON.stringify({ success: true, analysis }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("analyze-image error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
