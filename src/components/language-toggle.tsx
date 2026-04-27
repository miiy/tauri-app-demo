import { ChevronDown, Languages } from "lucide-react";
import { useTranslation } from "react-i18next";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenuButton,
} from "@/components/ui/sidebar";

const languageOptions = [
  { label: "中文", value: "zh-CN" },
  { label: "English", value: "en" },
];

export function LanguageToggle() {
  const { i18n } = useTranslation();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton
          size="lg"
          className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
        >
          <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-accent text-sidebar-accent-foreground">
            <Languages className="size-4" />
          </div>
          <div className="grid min-w-0 flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
            <span className="truncate text-sm font-medium">Language</span>
            <span className="truncate text-xs text-sidebar-foreground/70">
              {languageOptions.find((l) => l.value === i18n.language)?.label}
            </span>
          </div>
          <ChevronDown className="ml-auto group-data-[collapsible=icon]:hidden" />
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="top" className="w-36">
        {languageOptions.map((option) => (
          <DropdownMenuItem
            key={option.value}
            className={
              i18n.language === option.value
                ? "bg-accent text-accent-foreground"
                : undefined
            }
            onClick={() => i18n.changeLanguage(option.value)}
          >
            <span>{option.label}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
