import { useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { FolderOpen, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/page-layout";
import { Button } from "@/components/ui/button";
import { useTrashFolder } from "@/hooks/use-trash-folder";

function SettingsPage() {
  const { trashFolder, setTrashFolder } = useTrashFolder();
  const [isPicking, setIsPicking] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const { t } = useTranslation("settings");

  const handlePickFolder = async () => {
    setIsPicking(true);
    setStatusMessage("");

    try {
      const selected = await open({
        directory: true,
        multiple: false,
      });

      if (typeof selected === "string" && selected) {
        await setTrashFolder(selected);
        setStatusMessage(t("folderUpdated"));
      }
    } catch (error) {
      setStatusMessage(
        error instanceof Error ? error.message : t("selectFailed"),
      );
    } finally {
      setIsPicking(false);
    }
  };

  const handleClear = async () => {
    await setTrashFolder("");
    setStatusMessage(t("folderCleared"));
  };

  return (
    <PageLayout>
      <section className="rounded-3xl bg-card p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-4">
          <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Trash2 className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-semibold text-foreground">{t("title")}</h1>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              {t("description")}
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-2xl bg-muted/40 p-4">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {t("trashFolderLabel")}
          </p>
          <code className="mt-3 block break-all font-mono text-sm leading-6 text-foreground">
            {trashFolder || t("trashFolderNotSet")}
          </code>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <Button type="button" onClick={handlePickFolder} disabled={isPicking}>
            <FolderOpen />
            {isPicking ? t("selecting") : t("selectFolder")}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleClear()}
            disabled={!trashFolder}
          >
            {t("clear")}
          </Button>
        </div>

        {statusMessage ? (
          <p className="mt-4 text-sm text-muted-foreground">{statusMessage}</p>
        ) : null}
      </section>
    </PageLayout>
  );
}

export default SettingsPage;
