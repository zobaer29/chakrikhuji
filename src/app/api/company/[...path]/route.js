import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth-session";
import { getAccountType } from "@/lib/roles";

const BACKEND_URL = (process.env.BACKEND_URL || "http://localhost:5000").replace(/\/$/, "");

async function proxyCompany(request, { params }) {
  const session = await getSession();
  if (!session || !session.user?.emailVerified) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (getAccountType(session.user) !== "company") {
    return NextResponse.json({ error: "Company account required." }, { status: 403 });
  }

  const { path = [] } = await params;
  const targetPath = path.map((seg) => encodeURIComponent(seg)).join("/");
  const incomingUrl = new URL(request.url);
  const targetUrl = new URL(`${BACKEND_URL}/company/${targetPath}`);
  targetUrl.search = incomingUrl.search;

  const headers = {
    "x-user-id": session.user.id,
    "x-user-name": session.user.name || "",
    "x-user-email": session.user.email || "",
    "x-company-name": session.user.companyName || session.user.name || "",
  };
  if (process.env.BACKEND_INTERNAL_KEY) {
    headers["x-internal-key"] = process.env.BACKEND_INTERNAL_KEY;
  }

  let body;
  if (request.method !== "GET" && request.method !== "HEAD") {
    headers["Content-Type"] = "application/json";
    try {
      body = await request.text();
    } catch {
      body = undefined;
    }
  }

  try {
    const res = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: body && body.length > 0 ? body : undefined,
      cache: "no-store",
    });
    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    console.error(`Company proxy ${request.method} /${targetPath} failed:`, err);
    return NextResponse.json(
      { error: "Backend server is unreachable. Make sure chakrikhuji_backend is running on port 5000." },
      { status: 502 },
    );
  }
}

export { proxyCompany as GET, proxyCompany as POST, proxyCompany as PATCH, proxyCompany as DELETE };
