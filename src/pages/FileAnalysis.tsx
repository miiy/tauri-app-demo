import { useEffect, useRef, useState } from "react";
import {
  exists,
  mkdir,
  readDir,
  rename,
  size,
  stat,
} from "@tauri-apps/plugin-fs";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { FileUp, FolderCog, FolderOpen, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { PageLayout } from "@/components/page-layout";
import { Button } from "@/components/ui/button";
import { useTrashFolder } from "@/hooks/use-trash-folder";
import { cn } from "@/lib/utils";

type PathAnalysis = {
  path: string;
  name: string;
  kind: "file" | "directory" | "other";
  parent: string | null;
  extension: string | null;
  sizeBytes: number | null;
  itemCount: number | null;
  modifiedUnixMs: number | null;
};

function isPositionInsideZone(
  position: { x: number; y: number },
  element: HTMLDivElement | null,
) {
  if (!element) {
    return false;
  }

  const rect = element.getBoundingClientRect();
  const scale = window.devicePixelRatio || 1;
  const x = position.x / scale;
  const y = position.y / scale;

  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

function formatBytes(value: number | null) {
  if (value == null) {
    return "-";
  }

  if (value < 1024) {
    return `${value} B`;
  }

  const units = ["KB", "MB", "GB", "TB"];
  let sizeValue = value / 1024;
  let unitIndex = 0;

  while (sizeValue >= 1024 && unitIndex < units.length - 1) {
    sizeValue /= 1024;
    unitIndex += 1;
  }

  return `${sizeValue.toFixed(sizeValue >= 10 ? 0 : 1)} ${units[unitIndex]}`;
}

function getPathName(path: string) {
  const segments = path.split(/[/\\]/).filter(Boolean);
  return segments[segments.length - 1] ?? path;
}

function getParentPath(path: string) {
  const normalized = path.replace(/[\\/]+$/, "");
  const lastSlashIndex = Math.max(
    normalized.lastIndexOf("/"),
    normalized.lastIndexOf("\\"),
  );

  return lastSlashIndex > 0 ? normalized.slice(0, lastSlashIndex) : null;
}

function getExtension(path: string, isFile: boolean) {
  if (!isFile) {
    return null;
  }

  const name = getPathName(path);
  const extensionIndex = name.lastIndexOf(".");
  return extensionIndex > 0 ? name.slice(extensionIndex + 1) : null;
}

async function analyzePath(path: string): Promise<PathAnalysis> {
  const fileInfo = await stat(path);
  const kind: PathAnalysis["kind"] = fileInfo.isDirectory
    ? "directory"
    : fileInfo.isFile
      ? "file"
      : "other";

  const totalSize = await size(path);
  const itemCount = fileInfo.isDirectory ? (await readDir(path)).length : null;

  return {
    path,
    name: getPathName(path),
    kind,
    parent: getParentPath(path),
    extension: getExtension(path, fileInfo.isFile),
    sizeBytes: totalSize,
    itemCount,
    modifiedUnixMs: fileInfo.mtime ? fileInfo.mtime.getTime() : null,
  };
}

async function getUniqueTargetPath(sourcePath: string, trashFolder: string) {
  const fileName = getPathName(sourcePath);
  const dotIndex = fileName.lastIndexOf(".");
  const stem = dotIndex > 0 ? fileName.slice(0, dotIndex) : fileName;
  const extension = dotIndex > 0 ? fileName.slice(dotIndex) : "";

  let candidate = `${trashFolder}/${fileName}`;
  let index = 1;

  while (await exists(candidate)) {
    candidate = `${trashFolder}/${stem} (${index})${extension}`;
    index += 1;
  }

  return candidate;
}

function FileAnalysisPage() {
  const dropZoneRef = useRef<HTMLDivElement | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [paths, setPaths] = useState<string[]>([]);
  const [analyses, setAnalyses] = useState<PathAnalysis[]>([]);
  const [statusMessage, setStatusMessage] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isMoving, setIsMoving] = useState(false);
  const { trashFolder, isLoading: isTrashFolderLoading } = useTrashFolder();
  const { t } = useTranslation("fileAnalysis");
  const { t: tc } = useTranslation("common");
  const { i18n } = useTranslation();

  function formatModifiedTime(value: number | null) {
    if (value == null) {
      return "-";
    }

    return new Intl.DateTimeFormat(i18n.language, {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  }

  function getKindLabel(kind: PathAnalysis["kind"]) {
    if (kind === "directory") {
      return t("kind.directory");
    }

    if (kind === "file") {
      return t("kind.file");
    }

    return t("kind.other");
  }

  useEffect(() => {
    if (!("__TAURI_INTERNALS__" in window)) {
      return;
    }

    let isMounted = true;
    let unlisten: (() => void) | null = null;

    const analyzeDroppedPaths = async (nextPaths: string[]) => {
      setIsAnalyzing(true);
      setStatusMessage("");

      try {
        const nextAnalyses = await Promise.all(nextPaths.map(analyzePath));

        if (isMounted) {
          setAnalyses(nextAnalyses);
        }
      } catch (error) {
        if (isMounted) {
          setAnalyses([]);
          setStatusMessage(
            error instanceof Error ? error.message : t("analysisFailed"),
          );
        }
      } finally {
        if (isMounted) {
          setIsAnalyzing(false);
        }
      }
    };

    const setupDragDropListener = async () => {
      const currentWindow = getCurrentWindow();

      unlisten = await currentWindow.onDragDropEvent((event) => {
        if (!isMounted) {
          return;
        }

        const payload = event.payload;

        if (payload.type === "leave") {
          setIsDraggingOver(false);
          return;
        }

        if (payload.type === "enter" || payload.type === "over") {
          setIsDraggingOver(
            isPositionInsideZone(payload.position, dropZoneRef.current),
          );
          return;
        }

        const isInsideDropZone = isPositionInsideZone(
          payload.position,
          dropZoneRef.current,
        );

        setIsDraggingOver(false);

        if (isInsideDropZone) {
          setPaths(payload.paths);
          void analyzeDroppedPaths(payload.paths);
        }
      });
    };

    void setupDragDropListener();

    return () => {
      isMounted = false;
      setIsDraggingOver(false);

      if (unlisten) {
        unlisten();
      }
    };
  }, []);

  const handleMoveToTrash = async () => {
    if (!paths.length || !trashFolder) {
      return;
    }

    setIsMoving(true);
    setStatusMessage("");

    try {
      const trashFolderExists = await exists(trashFolder);
      if (!trashFolderExists) {
        await mkdir(trashFolder, { recursive: true });
      }

      for (const sourcePath of paths) {
        const targetPath = await getUniqueTargetPath(sourcePath, trashFolder);
        await rename(sourcePath, targetPath);
      }

      setPaths([]);
      setAnalyses([]);
      setStatusMessage(t("movedToTrash", { count: paths.length }));
    } catch (error) {
      setStatusMessage(
        error instanceof Error ? error.message : t("moveFailed"),
      );
    } finally {
      setIsMoving(false);
    }
  };

  const pathText = paths.join(" | ");

  return (
    <PageLayout>
      <div
        ref={dropZoneRef}
        className={cn(
          "grid min-h-[120px] place-items-center rounded-3xl border-2 border-dashed border-border bg-card p-5 transition sm:min-h-[140px] sm:p-6",
          isDraggingOver && "border-primary bg-primary/5",
        )}
        onDragEnter={(event) => event.preventDefault()}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => event.preventDefault()}
        onDrop={(event) => event.preventDefault()}
      >
        <div className="flex flex-col items-center text-center">
          <div
            className={cn(
              "mb-3 flex size-10 items-center justify-center rounded-2xl bg-muted text-muted-foreground",
              isDraggingOver && "bg-primary/10 text-primary",
            )}
          >
            <FileUp className="size-5" />
          </div>
          <p className="text-sm font-medium text-foreground sm:text-base">
            {isDraggingOver ? t("dropZone.active") : t("dropZone.prompt")}
          </p>
        </div>
      </div>

      <section className="rounded-3xl bg-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="overflow-x-auto">
                <p className="whitespace-nowrap text-sm leading-7 text-foreground sm:text-base">
                  <span className="font-medium">{t("pathLabel")}</span>
                  <code className="font-mono text-muted-foreground">
                    {pathText}
                  </code>
                </p>
              </div>
              <div className="flex items-start gap-2 text-sm text-muted-foreground">
                <FolderOpen className="mt-0.5 size-4 shrink-0" />
                <p className="break-all">
                  {t("trashFolderLabel")}
                  <span className="ml-1 font-mono">
                    {isTrashFolderLoading
                      ? tc("loading")
                      : trashFolder || t("trashFolderNotSet")}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" asChild>
                <Link to="/settings">
                  <FolderCog />
                  {t("settingsButton")}
                </Link>
              </Button>
              <Button
                type="button"
                onClick={handleMoveToTrash}
                disabled={!paths.length || !trashFolder || isMoving}
              >
                <Trash2 />
                {isMoving ? t("moving") : t("moveToTrashButton")}
              </Button>
            </div>
          </div>

          {statusMessage ? (
            <p className="text-sm text-muted-foreground">{statusMessage}</p>
          ) : null}

          {isAnalyzing ? (
            <p className="text-sm text-muted-foreground">{t("analyzing")}</p>
          ) : analyses.length > 0 ? (
            <div className="grid gap-3 xl:grid-cols-2">
              {analyses.map((item) => (
                <article
                  key={item.path}
                  className="rounded-2xl bg-muted/35 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {item.name}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {getKindLabel(item.kind)}
                      </p>
                    </div>
                  </div>

                  <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-muted-foreground">{t("results.extension")}</dt>
                      <dd className="mt-1 text-sm text-foreground">
                        {item.extension || "-"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">
                        {item.kind === "directory" ? t("results.itemCount") : t("results.size")}
                      </dt>
                      <dd className="mt-1 text-sm text-foreground">
                        {item.kind === "directory"
                          ? item.itemCount ?? 0
                          : formatBytes(item.sizeBytes)}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-muted-foreground">{t("results.parentDirectory")}</dt>
                      <dd className="mt-1 break-all text-sm text-foreground">
                        {item.parent || "-"}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-muted-foreground">{t("results.modifiedTime")}</dt>
                      <dd className="mt-1 text-sm text-foreground">
                        {formatModifiedTime(item.modifiedUnixMs)}
                      </dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {t("emptyState")}
            </p>
          )}
        </div>
      </section>
    </PageLayout>
  );
}

export default FileAnalysisPage;
