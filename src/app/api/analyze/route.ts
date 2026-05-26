import { type NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const description: string = body.input || "";
    if (!description.trim()) return NextResponse.json({ error: "No description provided" }, { status: 400 });

    const apiKey = process.env.MIMO_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "MIMO_API_KEY not configured" }, { status: 500 });

    const systemPrompt = `You are RegexForge, an expert regex engineer. Given a plain English description, generate the perfect regular expression.

Respond with these exact sections:

## 📝 Generated Regex
The regex pattern in a code block. Include flags if needed (g, m, i, etc).

## 🔍 Explanation
Break down each part of the regex explaining what it matches.

## 🧪 Test Cases
Provide 3 example strings that should match and 2 that should NOT match.

## ⚡ Performance Notes
Any performance considerations or potential catastrophic backtracking warnings.

## 🔄 Alternatives
1-2 alternative regex patterns that achieve the same result differently.`;

    const response = await fetch("https://token-plan-sgp.xiaomimimo.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "mimo-v2.5-pro",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Generate a regex for: ${description}` },
        ],
        max_tokens: 2000,
        temperature: 0.2,
        stream: true,
      }),
    });

    if (!response.ok) return NextResponse.json({ error: `MiMo API error: ${response.status}` }, { status: 502 });

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const reader = response.body?.getReader();
        if (!reader) { controller.close(); return; }
        const decoder = new TextDecoder();
        let buffer = "";
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";
            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed || !trimmed.startsWith("data: ")) continue;
              const data = trimmed.slice(6);
              if (data === "[DONE]") continue;
              try {
                const parsed = JSON.parse(data);
                const content = parsed.choices?.[0]?.delta?.content;
                if (content) controller.enqueue(encoder.encode(content));
              } catch { /* skip */ }
            }
          }
        } catch (err) { console.error("Stream error:", err); }
        finally { controller.close(); }
      },
    });

    return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache" } });
  } catch {
    return NextResponse.json({ error: "Generation failed" }, { status: 500 });
  }
}
