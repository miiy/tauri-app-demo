import { useEffect, useState } from "react";
import {
  BaseDirectory,
  exists,
  mkdir,
  readTextFile,
  writeTextFile,
} from "@tauri-apps/plugin-fs";

const TRASH_FOLDER_EVENT = "trash-folder-updated";
const TRASH_FOLDER_CONFIG_DIR = "settings";
const TRASH_FOLDER_CONFIG_FILE = `${TRASH_FOLDER_CONFIG_DIR}/trash-folder.json`;

type TrashFolderConfig = {
  trashFolder: string;
};

async function readTrashFolderConfig() {
  const hasConfig = await exists(TRASH_FOLDER_CONFIG_FILE, {
    baseDir: BaseDirectory.AppConfig,
  });

  if (!hasConfig) {
    return "";
  }

  const content = await readTextFile(TRASH_FOLDER_CONFIG_FILE, {
    baseDir: BaseDirectory.AppConfig,
  });

  try {
    const config = JSON.parse(content) as Partial<TrashFolderConfig>;
    return typeof config.trashFolder === "string" ? config.trashFolder : "";
  } catch {
    return "";
  }
}

async function writeTrashFolderConfig(value: string) {
  await mkdir(TRASH_FOLDER_CONFIG_DIR, {
    baseDir: BaseDirectory.AppConfig,
    recursive: true,
  });

  await writeTextFile(
    TRASH_FOLDER_CONFIG_FILE,
    JSON.stringify({ trashFolder: value.trim() }),
    {
      baseDir: BaseDirectory.AppConfig,
    },
  );

  window.dispatchEvent(
    new CustomEvent(TRASH_FOLDER_EVENT, {
      detail: value.trim(),
    }),
  );
}

export function useTrashFolder() {
  const [trashFolder, setTrashFolderState] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const syncTrashFolder = async () => {
      try {
        const nextTrashFolder = await readTrashFolderConfig();
        if (isMounted) {
          setTrashFolderState(nextTrashFolder);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void syncTrashFolder();

    const handleUpdated = (event: Event) => {
      const customEvent = event as CustomEvent<string>;
      setTrashFolderState(customEvent.detail ?? "");
    };

    window.addEventListener(TRASH_FOLDER_EVENT, handleUpdated);

    return () => {
      isMounted = false;
      window.removeEventListener(TRASH_FOLDER_EVENT, handleUpdated);
    };
  }, []);

  return {
    trashFolder,
    isLoading,
    setTrashFolder: writeTrashFolderConfig,
  };
}
