import { NextResponse } from "next/server";
import { isOwner } from "@/lib/admin";

export async function GET() {
  return NextResponse.json({ owner: await isOwner() });
}
