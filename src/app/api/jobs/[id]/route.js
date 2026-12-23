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

export async function GET(_request, { params }) {
  const { session, error } = await requireCompanySession();
  if (error) return error;

  const { id } = await params;
  try {
    const headers = {};
    if (process.env.BACKEND_INTERNAL_KEY) {
      headers["x-internal-key"] = process.env.BACKEND_INTERNAL_KEY;
    }
    const res = await fetch(`${BACKEND_URL}/jobpost/${encodeURIComponent(id)}`, {
      cache: "no-store",
      headers,
    });
    const data = await res.json();
    if (res.ok && data.companyId && data.companyId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    console.error("GET /api/jobs/[id] proxy failed:", err);
    return NextResponse.json(
      { error: "Backend server is unreachable. Make sure chakrikhuji_backend is running on port 5000." },
      { status: 502 },
    );
  }
}

export async function PATCH(request, { params }) {
  const { session, error } = await requireCompanySession();
  if (error) return error;

  const { id } = await params;
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  try {
    const headers = { "Content-Type": "application/json" };
    if (process.env.BACKEND_INTERNAL_KEY) {
      headers["x-internal-key"] = process.env.BACKEND_INTERNAL_KEY;
    }
    const res = await fetch(`${BACKEND_URL}/jobpost/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ ...body, companyId: session.user.id }),
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    console.error("PATCH /api/jobs/[id] proxy failed:", err);
    return NextResponse.json(
      { error: "Backend server is unreachable. Make sure chakrikhuji_backend is running on port 5000." },
      { status: 502 },
    );
  }
}

export async function DELETE(_request, { params }) {
  const { session, error } = await requireCompanySession();
  if (error) return error;

  const { id } = await params;
  try {
    const url = new URL(`${BACKEND_URL}/jobpost/${encodeURIComponent(id)}`);
    url.searchParams.set("companyId", session.user.id);
    const headers = {};
    if (process.env.BACKEND_INTERNAL_KEY) {
      headers["x-internal-key"] = process.env.BACKEND_INTERNAL_KEY;
    }
    const res = await fetch(url, { method: "DELETE", headers });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    console.error("DELETE /api/jobs/[id] proxy failed:", err);
    return NextResponse.json(
      { error: "Backend server is unreachable. Make sure chakrikhuji_backend is running on port 5000." },
      { status: 502 },
    );
  }
}
