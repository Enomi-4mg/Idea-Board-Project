import { NextResponse } from "next/server";
import { buildBackupJson, getBackupData } from "@/lib/backup";
import { AuthenticationError } from "@/lib/supabase";

function apiError(error: unknown, status = 400) {
  if (error instanceof AuthenticationError) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }

  const message = error instanceof Error ? error.message : "Export failed.";
  return NextResponse.json({ error: message }, { status });
}

export async function GET() {
  try {
    const data = await getBackupData();
    const body = buildBackupJson(data);
    const date = data.exported_at.slice(0, 10);

    return new NextResponse(body, {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": `attachment; filename="idea-board-backup-${date}.json"`
      }
    });
  } catch (error) {
    return apiError(error);
  }
}
