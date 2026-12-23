import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth-session";
import { getAccountType } from "@/lib/roles";

const BACKEND_URL = (process.env.BACKEND_URL || "http://localhost:5000").replace(/\/$/, "");

async function requireCompanySession() {
  const session = await getSession();
  if (!session || !session.user?.emailVerified) {
    return { error: NextResponse.json({ error: "Unauthorized." }, { status: 401 }) };
  }
  if (getAccountType(session.user) !== "company") {
    return { error: NextResponse.json({ error: "Company account required." }, { status: 403 }) };
  }
  return { session };
}

export async function GET() {
  const { session, error } = await requireCompanySession();
  if (error) return error;

  try {
    const url = new URL(`${BACKEND_URL}/jobpost`);
    url.searchParams.set("companyId", session.user.id);

    const headers = {};
    if (process.env.BACKEND_INTERNAL_KEY) {
      headers["x-internal-key"] = process.env.BACKEND_INTERNAL_KEY;
    }
    const res = await fetch(url, { cache: "no-store", headers });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    console.error("GET /api/jobs proxy failed:", err);
    return NextResponse.json(
      { error: "Backend server is unreachable. Make sure chakrikhuji_backend is running on port 5000." },
      { status: 502 },
    );
  }
}

export async function POST(request) {
  const { session, error } = await requireCompanySession();
  if (error) return error;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  try {
    const payload = {
      ...body,
      companyId: session.user.id,
      companyName: session.user.companyName || session.user.name || "",
      createdBy: session.user.email || session.user.id,
    };

    const headers = { "Content-Type": "application/json" };
    if (process.env.BACKEND_INTERNAL_KEY) {
      headers["x-internal-key"] = process.env.BACKEND_INTERNAL_KEY;
    }
    const res = await fetch(`${BACKEND_URL}/jobpost`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    console.error("POST /api/jobs proxy failed:", err);
    return NextResponse.json(
      { error: "Backend server is unreachable. Make sure chakrikhuji_backend is running on port 5000." },
      { status: 502 },
    );
  }
}
