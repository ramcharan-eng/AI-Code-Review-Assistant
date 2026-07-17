import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    // Get JWT token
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

    // Verify JWT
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

    // Get projects belonging only to logged-in user
    const projects = await prisma.project.findMany({
      where: {
        userId: decoded.userId,
      },

      orderBy: {
        createdAt: "desc",
      },

      include: {
        reviews: {
          orderBy: {
            createdAt: "desc",
          },

          include: {
            findings: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        message: "Review history fetched successfully",
        projects,
      },
      {
        status: 200,
      }
    );
  } catch (error) {
    console.error("GET REVIEW HISTORY ERROR:", error);

    return NextResponse.json(
      {
        message: "Failed to fetch review history",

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