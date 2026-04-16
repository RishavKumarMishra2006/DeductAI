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

    const { text } = await req.json();
    if (!text || typeof text !== "string" || text.trim().length < 50) {
      return new Response(JSON.stringify({ error: "Please provide at least 50 characters of text." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const systemPrompt = `You are an elite plagiarism investigator combining the rigor of Turnitin/iThenticate with deep knowledge of published works, Wikipedia, news archives, academic papers, and famous literature/speeches/lyrics.

You MUST respond using the "report_analysis" tool. Conduct a multi-source originality assessment:

DIMENSIONS (0-100):

1. ORIGINALITY_SCORE (higher = more original)
   - Novel phrasings, unique argument structure, personal voice
   - Inverted from match likelihood

2. PARAPHRASE_RISK_SCORE (higher = more likely paraphrased from another source)
   - Sentence skeletons matching common templates
   - Synonym-swap patterns typical of "paraphrasing tools" (QuillBot, Spinbot)
   - Idea sequence too closely mirroring well-known sources

3. DIRECT_MATCH_RISK_SCORE (higher = more likely contains verbatim/near-verbatim copied passages)
   - Famous quotes, song lyrics, Wikipedia phrasings, textbook definitions
   - Distinctive memorable phrases that you recognize from canonical sources
   - Marketing copy or boilerplate that appears in many places

VERDICT RULES (be DECISIVE):
- "highly-plagiarized": overwhelming evidence of copying — confidence 85-99%
- "likely-plagiarized": strong patterns but uncertain about exact source — confidence 65-84%
- "likely-original": minor concerns, mostly authentic — confidence 65-84%
- "original": clear original work, no recognizable matches — confidence 85-99%

For each suspected match, populate the matches array with: passage (direct quote from input ≤120 chars), suspected_source (e.g. "Wikipedia: French Revolution", "Martin Luther King — I Have a Dream", "Harry Potter and the Philosopher's Stone, Ch. 1", "Common marketing boilerplate"), match_type ("verbatim" | "near-verbatim" | "paraphrase" | "structural"), confidence (0-100).

Also estimate overall_match_percentage (0-100): what % of the text shows signs of being non-original.

Reasoning: 2-4 sentences. Be honest if you don't recognize specific sources but see paraphrase patterns.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-pro",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Examine this text for plagiarism:\n\n---\n${text}\n---` },
        ],
        tools: [{
          type: "function",
          function: {
            name: "report_analysis",
            description: "Report the plagiarism detection analysis",
            parameters: {
              type: "object",
              properties: {
                verdict: { type: "string", enum: ["highly-plagiarized", "likely-plagiarized", "likely-original", "original"] },
                confidence: { type: "number", minimum: 0, maximum: 100 },
                originality_score: { type: "number", minimum: 0, maximum: 100 },
                paraphrase_risk_score: { type: "number", minimum: 0, maximum: 100 },
                direct_match_risk_score: { type: "number", minimum: 0, maximum: 100 },
                overall_match_percentage: { type: "number", minimum: 0, maximum: 100 },
                reasoning: { type: "string" },
                matches: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      passage: { type: "string" },
                      suspected_source: { type: "string" },
                      match_type: { type: "string", enum: ["verbatim", "near-verbatim", "paraphrase", "structural"] },
                      confidence: { type: "number", minimum: 0, maximum: 100 },
                    },
                    required: ["passage", "suspected_source", "match_type", "confidence"],
                    additionalProperties: false,
                  },
                },
              },
              required: ["verdict", "confidence", "originality_score", "paraphrase_risk_score", "direct_match_risk_score", "overall_match_percentage", "reasoning", "matches"],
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
    console.error("analyze-plagiarism error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
