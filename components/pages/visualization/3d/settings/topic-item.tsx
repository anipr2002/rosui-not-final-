import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff } from "lucide-react";
import type { TopicConfig } from "@/lib/3d/types";

export function TopicItem({
  config,
  onToggle,
  onToggleVisible,
}: {
  config: TopicConfig;
  onToggle: () => void;
  onToggleVisible: () => void;
}) {
  return (
    <div className="flex items-center justify-between p-4">
      <div className="flex items-center gap-3">
        <Switch checked={config.enabled} onCheckedChange={onToggle} />
        <div>
          <div className="text-sm font-medium text-foreground">
            {config.topic}
          </div>
          <div className="text-xs text-muted-foreground">
            {config.messageType}
          </div>
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon"
        onClick={onToggleVisible}
        disabled={!config.enabled}
      >
        {config.visible ? (
          <Eye className="h-4 w-4" />
        ) : (
          <EyeOff className="h-4 w-4 text-muted-foreground" />
        )}
      </Button>
    </div>
  );
}
