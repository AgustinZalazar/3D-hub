import path from "path";
import { readFolderContents } from "@/lib/gcode/reader";
import { ModelGrid } from "@/components/models/model-grid";
import { FolderOpen, ChevronRight } from "lucide-react";
import Link from "next/link";

export default async function ModelsPage({ searchParams }: { searchParams: Promise<{ subfolder?: string }> }) {
  const { subfolder } = await searchParams;
  const folder = process.env.GCODE_FOLDER ?? "";

  // Security: reject subfolder with ".."
  const safeSubfolder = subfolder && !subfolder.includes("..") ? subfolder : undefined;

  const { folders, models } = folder
    ? readFolderContents(folder, safeSubfolder)
    : { folders: [], models: [] };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          {/* Breadcrumb */}
          <div className="flex items-center gap-1.5" style={{ fontSize: "24px", fontWeight: 600, letterSpacing: "-0.02em", color: "var(--t1)" }}>
            {safeSubfolder ? (
              <>
                <Link href="/models" style={{ color: "var(--t3)", textDecoration: "none" }}>
                  Modelos
                </Link>
                <ChevronRight size={18} strokeWidth={1.8} style={{ color: "var(--t3)" }} />
                <span>{safeSubfolder}</span>
              </>
            ) : (
              <span>Modelos</span>
            )}
          </div>
          {folder && (folders.length > 0 || models.length > 0) && (
            <p style={{ fontSize: "12px", color: "var(--t3)", marginTop: "2px" }}>
              {folders.length > 0 && `${folders.length} carpetas · `}{models.length} archivos
            </p>
          )}
        </div>
      </div>

      {!folder && (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <FolderOpen size={32} strokeWidth={1.2} style={{ color: "var(--border)", marginBottom: "12px" }} />
          <p style={{ fontWeight: 500, color: "var(--t2)", marginBottom: "4px" }}>Carpeta no configurada</p>
          <p style={{ fontSize: "13px", color: "var(--t3)" }}>
            Agregá <code style={{ fontSize: "12px", background: "var(--page-bg)", padding: "1px 6px", borderRadius: "4px", border: "1px solid var(--border)" }}>GCODE_FOLDER=C:\ruta</code> a tu archivo <code>.env</code>
          </p>
        </div>
      )}

      {folder && <ModelGrid models={models} folders={folders} currentSubfolder={safeSubfolder} />}
    </div>
  );
}
