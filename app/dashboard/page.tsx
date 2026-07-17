"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type ReviewFinding = {
  id?: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  category: string | null;
  issue: string;
  explanation: string;
  suggestedFix: string | null;
  fileName: string | null;
  lineNumber: number | null;
};

type ReviewResult = {
  message: string;

  project: {
    id: string;
    projectName: string;
    sourceType: string;
    fileName: string | null;
    language: string | null;
  };

  review: {
    id: string;
    reviewType: string;
    overallScore: number | null;
    summary: string | null;
    findings: ReviewFinding[];
  };
};

const SEVERITY_META: Record<
  ReviewFinding["severity"],
  { label: string; dot: string; text: string; border: string; bg: string }
> = {
  CRITICAL: {
    label: "Critical",
    dot: "bg-[#F2665A]",
    text: "text-[#F2665A]",
    border: "border-[#3A2226]",
    bg: "bg-[#1A1113]",
  },
  HIGH: {
    label: "High",
    dot: "bg-[#F2924B]",
    text: "text-[#F2924B]",
    border: "border-[#3A2A1C]",
    bg: "bg-[#1A1510]",
  },
  MEDIUM: {
    label: "Medium",
    dot: "bg-[#F2B84B]",
    text: "text-[#F2B84B]",
    border: "border-[#3A331C]",
    bg: "bg-[#1A1710]",
  },
  LOW: {
    label: "Low",
    dot: "bg-[#6FCF97]",
    text: "text-[#6FCF97]",
    border: "border-[#1C3327]",
    bg: "bg-[#0F1713]",
  },
};

function scoreColor(score: number) {
  if (score >= 80) return "#6FCF97";
  if (score >= 50) return "#F2B84B";
  return "#F2665A";
}

export default function DashboardPage() {
  const router = useRouter();

  const [projectName, setProjectName] = useState("");
  const [fileName, setFileName] = useState("main.py");
  const [language, setLanguage] = useState("python");
  const [code, setCode] = useState("");

  const [result, setResult] = useState<ReviewResult | null>(null);

  const [loading, setLoading] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);

  const [error, setError] = useState("");

  async function handleReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setResult(null);

    if (!projectName.trim()) {
      setError("Please enter project name.");
      return;
    }

    if (!code.trim()) {
      setError("Please paste your source code.");
      return;
    }

    if (!language.trim()) {
      setError("Please select programming language.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch("/api/reviews", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        credentials: "include",

        body: JSON.stringify({
          projectName: projectName.trim(),
          fileName: fileName.trim() || null,
          language,
          code,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          router.push("/login");
          router.refresh();
          return;
        }

        throw new Error(data.error || data.message || "Failed to review code");
      }

      setResult(data as ReviewResult);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    try {
      setLogoutLoading(true);

      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      router.push("/login");
      router.refresh();
    } catch {
      setError("Failed to logout.");
    } finally {
      setLogoutLoading(false);
    }
  }

  const lineCount = code ? code.split("\n").length : 0;

  return (
    <main className="min-h-screen bg-[#0A0D12] text-[#E7EAF0]">
      {/* HEADER */}

      <header className="border-b border-[#1E242F] bg-[#0D1117]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#4F8EF7]/15">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path
                  d="M8 4L2 12L8 20M16 4L22 12L16 20"
                  stroke="#4F8EF7"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h1 className="font-mono text-[14px] font-semibold tracking-tight">
              AI Code Review Assistant
            </h1>
          </div>

          <button
            onClick={handleLogout}
            disabled={logoutLoading}
            className="rounded-md border border-[#1E242F] px-3.5 py-1.5 text-[12.5px] font-medium text-[#8891A3] transition-colors hover:border-[#333B49] hover:text-[#E7EAF0] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {logoutLoading ? "Logging out…" : "Log out"}
          </button>
        </div>
      </header>

      {/* DASHBOARD */}

      <section className="mx-auto max-w-6xl px-6 py-10">
        <div className="mb-8">
          <h2 className="text-[22px] font-semibold tracking-tight">
            Code Review Dashboard
          </h2>

          <p className="mt-1 text-[13.5px] text-[#8891A3]">
            Submit your code and receive an AI-powered code review.
          </p>
        </div>

        <form onSubmit={handleReview}>
          {/* INPUT ROW */}

          <div className="grid gap-3 md:grid-cols-3">
            <input
              type="text"
              value={projectName}
              onChange={(event) => setProjectName(event.target.value)}
              placeholder="Project name"
              className="rounded-md border border-[#1E242F] bg-[#12161D] px-3.5 py-2.5 text-[13.5px] outline-none transition-colors placeholder:text-[#5B6272] focus:border-[#4F8EF7]"
            />

            <div className="flex items-center gap-2 rounded-md border border-[#1E242F] bg-[#12161D] px-3.5 py-2.5">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="shrink-0 text-[#5B6272]">
                <path
                  d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
                <path d="M14 2v6h6" stroke="currentColor" strokeWidth="1.6" />
              </svg>
              <input
                type="text"
                value={fileName}
                onChange={(event) => setFileName(event.target.value)}
                placeholder="File name"
                className="w-full bg-transparent font-mono text-[13.5px] outline-none placeholder:text-[#5B6272]"
              />
            </div>

            <select
              value={language}
              onChange={(event) => {
                const newLanguage = event.target.value;

                setLanguage(newLanguage);

                if (newLanguage === "python") {
                  setFileName("main.py");
                } else if (newLanguage === "javascript") {
                  setFileName("main.js");
                } else if (newLanguage === "typescript") {
                  setFileName("main.ts");
                } else if (newLanguage === "java") {
                  setFileName("Main.java");
                } else if (newLanguage === "cpp") {
                  setFileName("main.cpp");
                } else if (newLanguage === "c") {
                  setFileName("main.c");
                }
              }}
              className="rounded-md border border-[#1E242F] bg-[#12161D] px-3.5 py-2.5 text-[13.5px] outline-none transition-colors focus:border-[#4F8EF7]"
            >
              <option value="python">Python</option>
              <option value="javascript">JavaScript</option>
              <option value="typescript">TypeScript</option>
              <option value="java">Java</option>
              <option value="cpp">C++</option>
              <option value="c">C</option>
            </select>
          </div>

          {/* CODE EDITOR */}

          <div className="mt-4 overflow-hidden rounded-lg border border-[#1E242F]">
            <div className="flex items-center justify-between border-b border-[#1E242F] bg-[#0D1117] px-4 py-2">
              <span className="font-mono text-[12px] text-[#8891A3]">
                {fileName || "untitled"}
              </span>
              <span className="font-mono text-[11px] text-[#5B6272]">
                {lineCount} line{lineCount === 1 ? "" : "s"}
              </span>
            </div>

            <textarea
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="Paste your code here..."
              spellCheck={false}
              className="min-h-[420px] w-full resize-y bg-[#0A0D12] p-4 font-mono text-[13px] leading-6 text-[#D7DCE5] outline-none placeholder:text-[#4A5262]"
            />
          </div>

          {/* ERROR */}

          {error && (
            <div className="mt-4 rounded-md border border-[#3A2226] bg-[#1A1113] px-4 py-3 text-[13px] text-[#F2665A]">
              {error}
            </div>
          )}

          {/* REVIEW BUTTON */}

          <button
            type="submit"
            disabled={loading}
            className="mt-5 flex items-center gap-2 rounded-md bg-[#4F8EF7] px-5 py-2.5 text-[13.5px] font-medium text-white transition-colors hover:bg-[#4380E0] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && (
              <svg
                className="h-3.5 w-3.5 animate-spin"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                  stroke="currentColor"
                  strokeWidth="3"
                  className="opacity-25"
                />
                <path
                  d="M21 12a9 9 0 0 0-9-9"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  className="opacity-90"
                />
              </svg>
            )}
            {loading ? "Reviewing code…" : "Review code"}
          </button>
        </form>

        {/* RESULTS */}

        {result && (
          <section className="mt-12">
            <h2 className="mb-5 text-[19px] font-semibold tracking-tight">
              Review result
            </h2>

            {/* SCORE + SUMMARY */}

            <div className="grid gap-4 md:grid-cols-[200px_1fr]">
              <div className="rounded-lg border border-[#1E242F] bg-[#12161D] p-5">
                <p className="text-[11px] font-mono uppercase tracking-wide text-[#5B6272]">
                  Overall score
                </p>

                <div className="mt-2 flex items-end gap-1.5">
                  <span
                    className="text-[38px] font-semibold leading-none"
                    style={{ color: scoreColor(result.review.overallScore ?? 0) }}
                  >
                    {result.review.overallScore ?? 0}
                  </span>
                  <span className="mb-1 text-[14px] text-[#5B6272]">/100</span>
                </div>

                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#1E242F]">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${result.review.overallScore ?? 0}%`,
                      backgroundColor: scoreColor(result.review.overallScore ?? 0),
                    }}
                  />
                </div>
              </div>

              <div className="rounded-lg border border-[#1E242F] bg-[#12161D] p-5">
                <p className="text-[11px] font-mono uppercase tracking-wide text-[#5B6272]">
                  Summary
                </p>
                <p className="mt-2 whitespace-pre-wrap text-[13.5px] leading-6 text-[#D7DCE5]">
                  {result.review.summary || "No summary returned."}
                </p>
              </div>
            </div>

            {/* FINDINGS */}

            <div className="mt-8">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold tracking-tight">Findings</h3>

                <span className="rounded-full border border-[#1E242F] px-2.5 py-1 text-[11.5px] text-[#8891A3]">
                  {result.review.findings.length} issue
                  {result.review.findings.length === 1 ? "" : "s"}
                </span>
              </div>

              {result.review.findings.length === 0 ? (
                <div className="mt-4 rounded-lg border border-[#1E242F] bg-[#12161D] px-5 py-4 text-[13.5px] text-[#8891A3]">
                  No issues found in the submitted code.
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {result.review.findings.map((finding: ReviewFinding, index: number) => {
                    const meta = SEVERITY_META[finding.severity];

                    return (
                      <article
                        key={finding.id ?? index}
                        className="rounded-lg border border-[#1E242F] bg-[#12161D] p-5"
                      >
                        {/* FINDING HEADER */}

                        <div className="flex flex-wrap items-center gap-2.5">
                          <span
                            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${meta.border} ${meta.bg} ${meta.text}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                            {meta.label}
                          </span>

                          {finding.category && (
                            <span className="rounded-full border border-[#1E242F] bg-[#0D1117] px-2.5 py-1 text-[11px] text-[#8891A3]">
                              {finding.category}
                            </span>
                          )}

                          {finding.fileName && (
                            <span className="font-mono text-[11.5px] text-[#5B6272]">
                              {finding.fileName}
                              {finding.lineNumber !== null ? ` · line ${finding.lineNumber}` : ""}
                            </span>
                          )}
                        </div>

                        {/* ISSUE */}

                        <h4 className="mt-4 text-[15px] font-medium text-[#E7EAF0]">
                          {finding.issue}
                        </h4>

                        {/* EXPLANATION */}

                        <p className="mt-2 whitespace-pre-wrap text-[13px] leading-6 text-[#8891A3]">
                          {finding.explanation}
                        </p>

                        {/* SUGGESTED FIX */}

                        {finding.suggestedFix && (
                          <div className="mt-4 overflow-hidden rounded-md border border-[#1E242F]">
                            <div className="border-b border-[#1E242F] bg-[#0D1117] px-3.5 py-1.5">
                              <p className="text-[11px] font-mono uppercase tracking-wide text-[#6FCF97]">
                                Suggested fix
                              </p>
                            </div>
                            <pre className="overflow-x-auto whitespace-pre-wrap bg-[#0A0D12] p-3.5 font-mono text-[12.5px] leading-6 text-[#D7DCE5]">
                              {finding.suggestedFix}
                            </pre>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}
      </section>
    </main>
  );
}

