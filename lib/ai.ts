import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("GEMINI_API_KEY is not configured");
}

const ai = new GoogleGenAI({
  apiKey,
});

export type ReviewFinding = {
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  category: string;
  issue: string;
  explanation: string;
  suggestedFix: string | null;
  fileName: string | null;
  lineNumber: number | null;
};

export type CodeReviewResult = {
  summary: string;
  overallScore: number;
  findings: ReviewFinding[];
};

export async function reviewCode(
  code: string,
  language: string,
  fileName?: string
): Promise<CodeReviewResult> {
  if (!code.trim()) {
    throw new Error("Source code cannot be empty");
  }

  const prompt = `
You are a senior software engineer performing a professional code review.

PROGRAMMING LANGUAGE:
${language}

FILE NAME:
${fileName ?? "Unknown"}

SOURCE CODE:
${code}

Analyze the source code carefully.

Check for:

1. Bugs and logical errors
2. Runtime errors
3. Security vulnerabilities
4. Performance problems
5. Code quality issues
6. Maintainability problems
7. Best-practice violations
8. Error handling problems
9. Type safety problems
10. Edge cases

IMPORTANT INSTRUCTIONS:

Return ONLY valid JSON.

Do not return markdown.

Do not return code fences.

Do not include any text before or after the JSON.

If the code contains ANY issue, add it to the findings array.

Do not mention an issue only in the summary while leaving findings empty.

Each separate issue should have its own finding.

Use exactly this JSON structure:

{
  "summary": "Short overall code review summary",
  "overallScore": 75,
  "findings": [
    {
      "severity": "HIGH",
      "category": "BUG",
      "issue": "Short issue title",
      "explanation": "Detailed explanation of the issue",
      "suggestedFix": "Detailed explanation of how to fix it",
      "fileName": "${fileName ?? "Unknown"}",
      "lineNumber": 1
    }
  ]
}

overallScore must be an integer between 0 and 100.

severity must be exactly one of:

LOW
MEDIUM
HIGH
CRITICAL

category should preferably be one of:

BUG
SECURITY
PERFORMANCE
CODE_QUALITY
BEST_PRACTICE
MAINTAINABILITY
ERROR_HANDLING
TYPE_SAFETY

lineNumber must be:

- an integer when the problematic line can be identified
- null when the exact line cannot be determined

fileName must be:

- "${fileName ?? "Unknown"}" when a filename is available
- null when no filename is available

If there are genuinely no issues, findings may be an empty array.

Make sure the JSON is valid and parseable by JSON.parse().
`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",

      contents: prompt,

      config: {
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });

    const text = response.text;

    if (!text) {
      throw new Error("AI returned an empty response");
    }

    const cleanedText = text
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    let parsed: any;

    try {
      parsed = JSON.parse(cleanedText);
    } catch {
      console.error("INVALID AI RESPONSE:", cleanedText);

      throw new Error("AI returned invalid JSON");
    }

    const rawFindings = Array.isArray(parsed.findings)
      ? parsed.findings
      : [];

    const findings: ReviewFinding[] = rawFindings.map(
      (finding: any): ReviewFinding => ({
        severity: normalizeSeverity(finding.severity),

        category:
          typeof finding.category === "string"
            ? finding.category
            : "CODE_QUALITY",

        // Supports both the old "title" format
        // and the new "issue" format.
        issue:
          typeof finding.issue === "string"
            ? finding.issue
            : typeof finding.title === "string"
              ? finding.title
              : "Code review issue",

        explanation:
          typeof finding.explanation === "string"
            ? finding.explanation
            : "No explanation provided",

        suggestedFix:
          typeof finding.suggestedFix === "string"
            ? finding.suggestedFix
            : null,

        fileName:
          typeof finding.fileName === "string"
            ? finding.fileName
            : fileName ?? null,

        lineNumber:
          typeof finding.lineNumber === "number"
            ? Math.trunc(finding.lineNumber)
            : null,
      })
    );

    const scoreValue =
      parsed.overallScore ??
      parsed.score ??
      null;

    const overallScore =
      typeof scoreValue === "number"
        ? Math.max(0, Math.min(100, Math.round(scoreValue)))
        : 0;

    const summary =
      typeof parsed.summary === "string"
        ? parsed.summary
        : "Code review completed.";

    return {
      summary,
      overallScore,
      findings,
    };
  } catch (error) {
    console.error("GEMINI REVIEW ERROR:", error);

    throw error;
  }
}

function normalizeSeverity(
  severity: unknown
): ReviewFinding["severity"] {
  const value = String(severity ?? "").toUpperCase();

  if (
    value === "LOW" ||
    value === "MEDIUM" ||
    value === "HIGH" ||
    value === "CRITICAL"
  ) {
    return value;
  }

  return "MEDIUM";
}