"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Finding = {
  id: string;
  severity: string;
  category: string;
  title: string;
  explanation: string;
  suggestedFix: string | null;
  fileName: string | null;
  lineNumber: number | null;
};

type Review = {
  id: string;
  reviewType: string;
  overallScore: number | null;
  summary: string;
  createdAt: string;
  findings: Finding[];
};

type Project = {
  id: string;
  projectName: string;
  language: string;
  fileName: string | null;
  createdAt: string;
  reviews: Review[];
};

export default function HistoryPage() {
  const router = useRouter();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchHistory();
  }, []);

  async function fetchHistory() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/reviews/history", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const data = await response.json();

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch review history");
      }

      setProjects(data.projects || []);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Failed to fetch review history"
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
    });

    router.push("/login");
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <header className="border-b border-zinc-800">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <h1
            onClick={() => router.push("/dashboard")}
            className="cursor-pointer text-2xl font-bold"
          >
            AI Code Review Assistant
          </h1>

          <div className="flex gap-3">
            <button
              onClick={() => router.push("/dashboard")}
              className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold hover:bg-blue-700"
            >
              Dashboard
            </button>

            <button
              onClick={handleLogout}
              className="rounded-lg bg-red-600 px-5 py-2.5 font-semibold hover:bg-red-700"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-12">
        <div className="mb-10">
          <h2 className="text-4xl font-bold">Review History</h2>

          <p className="mt-3 text-zinc-400">
            View your previous AI code reviews.
          </p>
        </div>

        {loading && (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-8">
            <p className="text-zinc-400">Loading review history...</p>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-xl border border-red-900 bg-red-950/30 p-6">
            <p className="text-red-400">{error}</p>

            <button
              onClick={fetchHistory}
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 font-semibold hover:bg-blue-700"
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && projects.length === 0 && (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-10 text-center">
            <h3 className="text-2xl font-bold">No Reviews Yet</h3>

            <p className="mt-3 text-zinc-400">
              Submit code from the dashboard to create your first AI review.
            </p>

            <button
              onClick={() => router.push("/dashboard")}
              className="mt-6 rounded-lg bg-blue-600 px-5 py-3 font-semibold hover:bg-blue-700"
            >
              Review Code
            </button>
          </div>
        )}

        {!loading && !error && projects.length > 0 && (
          <div className="space-y-6">
            {projects.map((project) => {
              const review = project.reviews?.[0];

              return (
                <article
                  key={project.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 p-6"
                >
                  <div className="flex flex-col justify-between gap-5 md:flex-row">
                    <div>
                      <h3 className="text-2xl font-bold">
                        {project.projectName}
                      </h3>

                      <div className="mt-3 flex flex-wrap gap-2 text-sm">
                        <span className="rounded-full bg-zinc-800 px-3 py-1 text-zinc-300">
                          {project.language}
                        </span>

                        {project.fileName && (
                          <span className="rounded-full bg-zinc-800 px-3 py-1 text-zinc-300">
                            {project.fileName}
                          </span>
                        )}

                        <span className="rounded-full bg-zinc-800 px-3 py-1 text-zinc-400">
                          {new Date(project.createdAt).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {review?.overallScore !== null &&
                      review?.overallScore !== undefined && (
                        <div className="rounded-xl bg-zinc-950 px-7 py-4 text-center">
                          <p className="text-xs font-semibold uppercase text-zinc-500">
                            Score
                          </p>

                          <p className="mt-1 text-3xl font-bold">
                            {review.overallScore}
                            <span className="text-base text-zinc-500"> / 100</span>
                          </p>
                        </div>
                      )}
                  </div>

                  {review ? (
                    <>
                      <div className="mt-6 border-t border-zinc-800 pt-6">
                        <h4 className="text-lg font-bold">Summary</h4>

                        <p className="mt-3 leading-7 text-zinc-300">
                          {review.summary}
                        </p>
                      </div>

                      <div className="mt-6">
                        <div className="flex items-center justify-between">
                          <h4 className="text-lg font-bold">Findings</h4>

                          <span className="rounded-full bg-zinc-800 px-3 py-1 text-sm text-zinc-300">
                            {review.findings?.length || 0} issues
                          </span>
                        </div>

                        {review.findings?.length > 0 ? (
                          <div className="mt-4 space-y-4">
                            {review.findings.map((finding) => (
                              <div
                                key={finding.id}
                                className="rounded-xl border border-zinc-800 bg-zinc-950 p-5"
                              >
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="rounded-full bg-red-950 px-3 py-1 text-xs font-bold text-red-400">
                                    {finding.severity}
                                  </span>

                                  <span className="rounded-full bg-zinc-800 px-3 py-1 text-xs font-semibold text-zinc-300">
                                    {finding.category}
                                  </span>

                                  {(finding.fileName ||
                                    finding.lineNumber !== null) && (
                                    <span className="text-sm text-zinc-500">
                                      {finding.fileName || project.fileName}

                                      {finding.lineNumber !== null &&
                                        ` · Line ${finding.lineNumber}`}
                                    </span>
                                  )}
                                </div>

                                <h5 className="mt-4 text-xl font-bold">
                                  {finding.title}
                                </h5>

                                <p className="mt-3 leading-7 text-zinc-300">
                                  {finding.explanation}
                                </p>

                                {finding.suggestedFix && (
                                  <div className="mt-5 rounded-lg border border-zinc-800 bg-zinc-900 p-4">
                                    <p className="font-bold text-green-400">
                                      Suggested Fix
                                    </p>

                                    <pre className="mt-3 overflow-x-auto whitespace-pre-wrap font-mono text-sm leading-6 text-zinc-300">
                                      {finding.suggestedFix}
                                    </pre>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-950 p-5">
                            <p className="text-zinc-400">
                              No findings for this review.
                            </p>
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className="mt-6 text-zinc-400">
                      No review data found for this project.
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}