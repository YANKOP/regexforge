import { type NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const pattern: string = body.input || "";
    if (!pattern.trim()) return NextResponse.json({ error: "No regex provided" }, { status: 400 });

    // Validate regex
    let isValid = false;
    let flags = "";
    let matchCount = 0;
    let groupCount = 0;
    let hasAnchors = false;
    let hasQuantifiers = false;
    let hasGroups = false;
    let hasLookahead = false;
    let hasLookbehind = false;
    let hasCharacterClass = false;
    let complexity = "simple";

    try {
      const regex = new RegExp(pattern, "g");
      isValid = true;
      hasAnchors = /^|\$/.test(pattern);
      hasQuantifiers = /[*+?]|\{\d/.test(pattern);
      hasGroups = /\(/.test(pattern);
      hasLookahead = /\(\?=|\(?!/.test(pattern);
      hasLookbehind = /\(\?<=|\(\?<!/.test(pattern);
      hasCharacterClass = /\[/.test(pattern);
      groupCount = (pattern.match(/\((?!\?)/g) || []).length;

      const specialFeatures = [hasLookahead, hasLookbehind, hasCharacterClass, hasGroups, hasAnchors].filter(Boolean).length;
      complexity = specialFeatures >= 4 ? "advanced" : specialFeatures >= 2 ? "medium" : "simple";
    } catch {
      isValid = false;
    }

    // Test against sample text if provided
    const testText: string = body.testText || "";
    let matches: string[] = [];
    if (isValid && testText) {
      try {
        const regex = new RegExp(pattern, "gm");
        let match;
        while ((match = regex.exec(testText)) !== null && matches.length < 20) {
          matches.push(match[0]);
          matchCount++;
        }
      } catch { /* skip */ }
    }

    return NextResponse.json({
      input: pattern,
      processed: {
        isValid,
        matchCount,
        groupCount,
        flags,
        hasAnchors, hasQuantifiers, hasGroups, hasLookahead, hasLookbehind, hasCharacterClass,
        complexity,
        matches,
        testText,
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to process regex" }, { status: 500 });
  }
}
