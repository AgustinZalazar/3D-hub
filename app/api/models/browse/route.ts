import { NextRequest, NextResponse } from "next/server";
import { readFolderContents } from "@/lib/gcode/reader";

export async function GET(req: NextRequest) {
  const folder = process.env.GCODE_FOLDER ?? "";
  if (!folder) return NextResponse.json({ folders: [], models: [] });

  const subfolder = req.nextUrl.searchParams.get("subfolder") ?? "";

  if (subfolder.includes("..")) {
    return NextResponse.json({ folders: [], models: [] });
  }

  const { folders, models } = readFolderContents(folder, subfolder || undefined);

  return NextResponse.json({
    folders,
    models: models.map((m) => ({
      fileName: subfolder ? `${subfolder}/${m.fileName}` : m.fileName,
      thumbnailEntry: m.thumbnailEntry,
      filaments: m.filaments,
      totalGrams: m.totalGrams,
      estimatedSeconds: m.estimatedSeconds,
      layerHeight: m.layerHeight,
      dataSource: m.dataSource,
      plates: m.plates,
    })),
  });
}
