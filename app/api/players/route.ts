import { NextResponse } from "next/server";
import { SERVER_IP } from "@/lib/config";

export const revalidate = 30;

export async function GET() {
  try {
    const res = await fetch(`https://api.mcstatus.io/v2/status/java/${SERVER_IP}`, {
      headers: { "User-Agent": "anarchia-website" },
      next: { revalidate: 30 },
    });
    if (!res.ok) throw new Error(String(res.status));
    const data = await res.json();
    return NextResponse.json({
      online: Boolean(data.online),
      players: typeof data.players?.online === "number" ? data.players.online : null,
      max: data.players?.max ?? null,
    });
  } catch {
    return NextResponse.json({ online: false, players: null, max: null });
  }
}
