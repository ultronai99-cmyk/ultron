import { NextResponse } from "next/server";
import { listServerActionLog } from "@/lib/server-store";

export async function GET() {
  return NextResponse.json({
    actionLog: listServerActionLog(),
  });
}
