const BACKEND_BASE = process.env.BACKEND_BASE || "http://127.0.0.1:8000";

export async function POST(req: Request) {
  const { action } = await req.json();

  const path = action === "start" ? "/record/start" : "/record/stop";

  const res = await fetch(`${BACKEND_BASE}${path}`, {
    method: "POST"
  });

  if (!res.ok) {
    return Response.json(
      { error: `backend error ${res.status}` },
      { status: 500 }
    );
  }

  const data = await res.json();
  return Response.json(data);
}

