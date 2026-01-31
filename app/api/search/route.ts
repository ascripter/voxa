import { NextRequest, NextResponse } from "next/server";

// Let TypeScript know about the Node `process` global in this file.
declare const process: any;

const BACKEND_BASE = process.env.BACKEND_BASE || "http://127.0.0.1:8000";

export async function POST(req: NextRequest) {
  const { query, mode } = await req.json();

  const res = await fetch(`${BACKEND_BASE}/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, mode })
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: `backend error ${res.status}` },
      { status: 500 }
    );
  }

  const data = await res.json();
  return NextResponse.json(data);
}

