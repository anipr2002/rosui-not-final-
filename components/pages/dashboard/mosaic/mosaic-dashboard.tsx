"use client";

import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Mosaic,
  MosaicContext,
  MosaicNode,
  MosaicWindow,
  MosaicWindowContext,
} from "react-mosaic-component";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Maximize2,
  PlusSquare,
  RefreshCw,
  SplitSquareVertical,
  X,
} from "lucide-react";

type TileId = string;

const INITIAL_TILES: TileId[] = ["panel-1", "panel-2", "panel-3"];

const INITIAL_LAYOUT: MosaicNode<TileId> = {
  direction: "row",
  first: "panel-1",
  second: {
    direction: "column",
    first: "panel-2",
    second: "panel-3",
  },
};

function titleForId(id: TileId) {
  // Demo-style: simple readable title derived from ID
  return id.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function RosuiZeroState({ createNode }: { createNode: () => TileId }) {
  const { mosaicActions } = React.useContext(MosaicContext);

  return (
    // Zero state: Regular Card outer container pattern
    <div
      className={cn(
        "absolute inset-1 rounded-xl p-1",
        "bg-[#f9f9fb] dark:bg-sidebar",
        "shadow-inner"
      )}
    >
      {/* Inner card */}
      <div
        className={cn(
          "h-full w-full rounded-lg p-6",
          "bg-white dark:bg-background",
          "border border-border shadow-sm",
          "flex flex-col justify-center gap-2"
        )}
      >
        <div className="text-foreground font-medium">No panels yet</div>
        <div className="text-[13px] text-muted-foreground text-pretty max-w-[490px]">
          Add your first panel, then split, replace, expand, or close panels
          just like the React Mosaic demo.
        </div>
        <div className="pt-2">
          <Button
            type="button"
            onClick={() => mosaicActions.replaceWith([], createNode())}
          >
            <PlusSquare className="size-4" />
            Add panel
          </Button>
        </div>
      </div>
    </div>
  );
}

function RosuiWindowToolbar({ title }: { title: string }) {
  const { mosaicActions } = React.useContext(MosaicContext);
  const { mosaicWindowActions } = React.useContext(MosaicWindowContext);

  const path = mosaicWindowActions.getPath();

  // Tailwind classes for title
  const titleClasses = cn(
    "min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap",
    "text-[13px] font-medium text-foreground cursor-grab"
  );

  const draggableTitle = mosaicWindowActions.connectDragSource(
    <div title={title} className={titleClasses}>
      {title}
    </div>
  );

  return (
    // Toolbar: Tailwind flex layout aligned with inner card
    <div
      className={cn(
        "w-full flex items-center justify-between gap-3",
        "h-10 px-3 rounded-t-xl",
        "bg-white dark:bg-background",
        "border border-border"
      )}
    >
      {draggableTitle ?? (
        <div title={title} className={titleClasses}>
          {title}
        </div>
      )}
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="size-7"
          title="Replace Window"
          onClick={() => {
            mosaicWindowActions.replaceWithNew().catch(() => void 0);
          }}
        >
          <RefreshCw className="size-4" />
          <span className="sr-only">Replace Window</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="size-7"
          title="Split Window"
          onClick={() => {
            mosaicWindowActions.split().catch(() => void 0);
          }}
        >
          <SplitSquareVertical className="size-4" />
          <span className="sr-only">Split Window</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="size-7"
          title="Expand"
          onClick={() => {
            mosaicActions.expand(path);
          }}
        >
          <Maximize2 className="size-4" />
          <span className="sr-only">Expand</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="size-7"
          title="Close Window"
          onClick={() => {
            mosaicActions.remove(path);
          }}
        >
          <X className="size-4" />
          <span className="sr-only">Close Window</span>
        </Button>
      </div>
    </div>
  );
}

export function MosaicDashboard() {
  const counterRef = useRef<number>(INITIAL_TILES.length + 1);

  const createNode = useCallback((): TileId => {
    const next = `panel-${counterRef.current++}`;
    return next;
  }, []);

  const [value, setValue] = useState<MosaicNode<TileId> | null>(INITIAL_LAYOUT);

  const zeroStateView = useMemo(
    () => <RosuiZeroState createNode={createNode} />,
    [createNode]
  );

  return (
    <Mosaic<TileId>
      className="rosui-mosaic"
      blueprintNamespace="rosui"
      value={value}
      onChange={setValue}
      zeroStateView={zeroStateView}
      renderTile={(id, path) => {
        const title = titleForId(id);
        return (
          <MosaicWindow<TileId>
            path={path}
            title={title}
            createNode={createNode}
            draggable={false}
            renderToolbar={(props) => (
              <RosuiWindowToolbar title={props.title} />
            )}
            renderPreview={(props) => (
              <div className="mosaic-preview">
                <div className="mosaic-window-toolbar">
                  <div className="mosaic-window-title">{props.title}</div>
                </div>
                <div className="mosaic-window-body">
                  <div className="text-sm font-medium text-muted-foreground">
                    {props.title}
                  </div>
                </div>
              </div>
            )}
          >
            <div className="h-full w-full">{/* empty */}</div>
          </MosaicWindow>
        );
      }}
    />
  );
}
