import { NextRequest, NextResponse } from "next/server";
import { addEntry, getEntries, TriggerEntry } from "@/lib/store";
import { v4 as uuidv4 } from "uuid";

// POST /api/trigger — accept any JSON payload and store it
export async function POST(request: NextRequest) {
  let payload: unknown = null;
  let size = 0;

  try {
    const text = await request.text();
    size = new TextEncoder().encode(text).length;
    payload = text ? JSON.parse(text) : null;
  } catch {
    // If body isn't valid JSON, store the raw text
    payload = { _raw: "Non-JSON body received" };
  }

  const now = new Date();
  const dateStr = now.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const timeStr = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  // Capture relevant request headers
  const headers: Record<string, string> = {};
  const headersToCapture = [
    "content-type",
    "user-agent",
    "x-forwarded-for",
    "x-real-ip",
    "origin",
    "referer",
  ];
  headersToCapture.forEach((key) => {
    const val = request.headers.get(key);
    if (val) headers[key] = val;
  });

  const entry: TriggerEntry = {
    id: uuidv4(),
    timestamp: now.toISOString(),
    date: dateStr,
    time: timeStr,
    method: "POST",
    headers,
    payload,
    size,
  };

  addEntry(entry);

  return NextResponse.json(
    {
      success: true,
      message: "Payload received and stored",
      id: entry.id,
      received_at: entry.timestamp,
    },
    { status: 200 }
  );
}

// GET /api/trigger — return all stored entries
export async function GET() {
  return NextResponse.json({ entries: getEntries() });
}

// DELETE /api/trigger — clear all stored entries
export async function DELETE() {
  const { clearEntries } = await import("@/lib/store");
  clearEntries();
  return NextResponse.json({ success: true, message: "All entries cleared" });
}
