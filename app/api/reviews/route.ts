import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { reviewCode } from "@/lib/ai";

export async function POST(request: NextRequest) {
  try {
    // 1. Get JWT token from cookie
    const token = request.cookies.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        {
          message: "Unauthorized. Please login",
        },
        {
          status: 401,
        }
      );
    }

    // 2. Verify JWT token
    let decoded;

    try {
      decoded = verifyToken(token);
    } catch {
      return NextResponse.json(
        {
          message: "Invalid or expired token",
        },
        {
          status: 401,
        }
      );
    }

    if (!decoded || !decoded.userId) {
      return NextResponse.json(
        {
          message: "Invalid authentication token",
        },
        {
          status: 401,
        }
      );
    }

    const userId = decoded.userId;

    // 3. Read request body
    const body = await request.json();

    const {
      projectName,
      code,
      language,
      fileName = "main.txt",
    } = body;

    // 4. Validate input
    if (
      typeof projectName !== "string" ||
      !projectName.trim()
    ) {
      return NextResponse.json(
        {
          message: "Project name is required",
        },
        {
          status: 400,
        }
      );
    }

    if (
      typeof code !== "string" ||
      !code.trim()
    ) {
      return NextResponse.json(
        {
          message: "Source code is required",
        },
        {
          status: 400,
        }
      );
    }

    if (
      typeof language !== "string" ||
      !language.trim()
    ) {
      return NextResponse.json(
        {
          message: "Programming language is required",
        },
        {
          status: 400,
        }
      );
    }

    // 5. Send code to Gemini AI
    const aiReview = await reviewCode(
      code,
      language,
      fileName
    );

    console.log("AI REVIEW RESULT:", aiReview);

    // 6. Save Project + Review + Findings
    // Transaction prevents partially saved data.
    const result = await prisma.$transaction(
      async (tx) => {
        const project = await tx.project.create({
          data: {
            userId,

            projectName: projectName.trim(),

            sourceType: "PASTE",

            fileName:
              typeof fileName === "string"
                ? fileName
                : null,

            language: language.trim(),

            sourceCode: code,
          },
        });

        const review = await tx.review.create({
          data: {
            projectId: project.id,

            reviewType: "AI_CODE_REVIEW",

            overallScore: aiReview.overallScore,

            summary: aiReview.summary,

            findings: {
              create: aiReview.findings.map(
                (finding) => ({
                  severity: finding.severity,

                  category: finding.category,

                  issue: finding.issue,

                  explanation:
                    finding.explanation,

                  suggestedFix:
                    finding.suggestedFix,

                  fileName:
                    finding.fileName ??
                    (typeof fileName === "string"
                      ? fileName
                      : null),

                  lineNumber:
                    finding.lineNumber,
                })
              ),
            },
          },

          include: {
            findings: true,
          },
        });

        return {
          project,
          review,
        };
      }
    );

    // 7. Return response
    return NextResponse.json(
      {
        message: "Code reviewed successfully",

        project: result.project,

        review: result.review,
      },
      {
        status: 201,
      }
    );
  } catch (error) {
    console.error("CREATE REVIEW ERROR:", error);

    return NextResponse.json(
      {
        message: "Failed to review code",

        error:
          error instanceof Error
            ? error.message
            : String(error),
      },
      {
        status: 500,
      }
    );
  }
}