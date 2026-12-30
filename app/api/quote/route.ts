import { NextRequest, NextResponse } from "next/server";
import { handleQuotePost } from "@/lib/quoteHandler";

export async function POST(request: NextRequest) {
  return handleQuotePost(request);
}

function methodNotAllowed() {
  return NextResponse.json(
    { ok: false, error: "Method not allowed. Use POST." },
    {
      status: 405,
      headers: {
        Allow: "POST",
        "X-Content-Type-Options": "nosniff",
      },
    }
  );
}

export async function GET() {
  return methodNotAllowed();
}
export async function PUT() {
  return methodNotAllowed();
}
export async function PATCH() {
  return methodNotAllowed();
}
export async function DELETE() {
  return methodNotAllowed();
}
