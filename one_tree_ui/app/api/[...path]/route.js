import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export async function GET(_request, { params }) {
  const { getToken } = await auth();
  const token = await getToken();
  console.log("Token in GET:", token);
  const { path } = await params; // ← await params

  const res = await fetch(`${process.env.API_URL}/api/${path.join("/")}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  const data = await res.json();
  return NextResponse.json(data);
}

export async function POST(request, { params }) {
  const { getToken } = await auth();
  const token = await getToken();
  const { path } = await params; // ← await params

  const contentType = request.headers.get("content-type") || "";
  const body = contentType.includes("multipart/form-data")
    ? await request.arrayBuffer()
    : JSON.stringify(await request.json());

  const res = await fetch(`${process.env.API_URL}/api/${path.join("/")}`, {
    method: "POST",
    headers: {
      "Content-Type": contentType,
      Authorization: `Bearer ${token}`,
    },
    body,
  });

  const data = await res.json();
  return NextResponse.json(data);
}

export async function PATCH(request, { params }) {
  const { getToken } = await auth();
  const token = await getToken();
  const { path } = await params;

  let body = {};
  try {
    body = await request.json();
  } catch {}

  const res = await fetch(`${process.env.API_URL}/api/${path.join("/")}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  return NextResponse.json(data);
}

export async function DELETE(_request, { params }) {
  const { getToken } = await auth();
  const token = await getToken();
  const { path } = await params;

  const res = await fetch(`${process.env.API_URL}/api/${path.join("/")}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });

  const data = await res.json();
  return NextResponse.json(data);
}
