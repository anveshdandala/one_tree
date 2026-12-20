import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

async function forwardToBackend(method, pathSegments, { headers = {}, body } = {}) {
  const { getToken } = await auth();
  const token = await getToken();
  const targetPath = pathSegments.join("/");

  console.log(`Proxy ${method} auth:`, {
    path: targetPath,
    hasToken: Boolean(token),
  });

  let res;
  try {
    res = await fetch(`${process.env.API_URL}/api/${targetPath}`, {
      method,
      headers: {
        ...headers,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body !== undefined ? { body } : {}),
    });
  } catch (error) {
    console.error(`Proxy ${method} network error for ${targetPath}:`, error);
    return NextResponse.json(
      { error: "Backend service is unreachable." },
      { status: 502 },
    );
  }

  const rawText = await res.text();
  if (!rawText) {
    return NextResponse.json({}, { status: res.status });
  }

  try {
    const data = JSON.parse(rawText);
    return NextResponse.json(data, { status: res.status });
  } catch {
    console.error(`Proxy ${method} received non-JSON response (${res.status}) from ${targetPath}`);
    return NextResponse.json(
      {
        error: `Backend returned non-JSON response (HTTP ${res.status}). Make sure the backend server is restarted and up to date.`,
      },
      { status: res.status >= 400 ? res.status : 502 },
    );
  }
}

export async function GET(_request, { params }) {
  const { path } = await params;
  return forwardToBackend("GET", path);
}

export async function POST(request, { params }) {
  const { path } = await params;
  const contentType = request.headers.get("content-type") || "";
  const body = contentType.includes("multipart/form-data")
    ? await request.arrayBuffer()
    : JSON.stringify(await request.json());

  return forwardToBackend("POST", path, {
    headers: contentType ? { "Content-Type": contentType } : {},
    body,
  });
}

export async function PATCH(request, { params }) {
  const { path } = await params;
  let body = {};
  try {
    body = await request.json();
  } catch {}

  return forwardToBackend("PATCH", path, {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function DELETE(_request, { params }) {
  const { path } = await params;
  return forwardToBackend("DELETE", path);
}
