"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useTfStore } from "@/lib/stores/tfStore";
import { queryTfTransform } from "@/lib/tf/client";
import type { TfQueryResult } from "@/lib/tf/types";

function fmtAge(ms: number | null | undefined): string {
  if (ms == null) return "—";
  if (!Number.isFinite(ms)) return "—";
  if (ms < 1000) return `${ms.toFixed(0)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

interface TruncatedTextProps {
  text: string;
  className?: string;
}

function TruncatedText({ text, className }: TruncatedTextProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className={cn("truncate block max-w-full", className)}>
          {text}
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-[300px] break-all">
        {text}
      </TooltipContent>
    </Tooltip>
  );
}

interface TfInspectorProps {
  selectedFrame: string | null;
}

export function TfInspector({ selectedFrame }: TfInspectorProps) {
  const snapshot = useTfStore((s) => s.snapshot);

  const frameList = useMemo(() => {
    const frames = snapshot?.frames?.map((f) => f.frame) ?? [];
    return frames.slice().sort();
  }, [snapshot?.frames]);

  const selectedRecord = useMemo(() => {
    if (!snapshot || !selectedFrame) return null;
    return snapshot.frames.find((f) => f.frame === selectedFrame) ?? null;
  }, [snapshot, selectedFrame]);

  // Selected frame: compute parent->child transform
  const [selectedParentTf, setSelectedParentTf] =
    useState<TfQueryResult | null>(null);
  const [selectedTfBusy, setSelectedTfBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setSelectedParentTf(null);
    if (!selectedRecord?.parent || !selectedRecord.frame) return;
    setSelectedTfBusy(true);
    void (async () => {
      try {
        const res = await queryTfTransform(
          selectedRecord.parent!,
          selectedRecord.frame
        );
        if (!cancelled) setSelectedParentTf(res);
      } finally {
        if (!cancelled) setSelectedTfBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedRecord?.parent, selectedRecord?.frame]);

  const selectedRotation3x3 = useMemo(() => {
    const m = selectedParentTf?.ok ? selectedParentTf.matrix4x4RowMajor : null;
    if (!m || m.length !== 16) return null;
    return [
      [m[0], m[1], m[2]],
      [m[4], m[5], m[6]],
      [m[8], m[9], m[10]],
    ];
  }, [selectedParentTf]);

  // Transform query UI
  const [sourceFrame, setSourceFrame] = useState("");
  const [targetFrame, setTargetFrame] = useState("");
  const [querying, setQuerying] = useState(false);
  const [queryRes, setQueryRes] = useState<TfQueryResult | null>(null);

  async function runQuery() {
    setQuerying(true);
    try {
      const res = await queryTfTransform(sourceFrame, targetFrame);
      setQueryRes(res);
    } finally {
      setQuerying(false);
    }
  }

  if (!snapshot) {
    return (
      <div className="w-[340px] border-l border-border bg-background flex-shrink-0 overflow-auto">
        <div className="p-4 border-b border-border">
          <div className="text-sm font-medium text-foreground">Inspector</div>
          <div className="text-[13px] text-muted-foreground">
            Waiting for TF data...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-[340px] border-l border-border bg-background flex-shrink-0 overflow-auto">
      <div className="p-4 border-b border-border">
        <div className="text-sm font-medium text-foreground">Inspector</div>
        <div className="text-[13px] text-muted-foreground">
          Click a frame to inspect, or compute a transform between two frames.
        </div>
      </div>

      <div className="p-4 space-y-4">
        <div className="rounded-md border p-3">
          <div className="text-xs text-muted-foreground mb-2">
            Selected frame
          </div>
          <div className="font-mono text-sm overflow-hidden">
            {selectedFrame ? <TruncatedText text={selectedFrame} /> : "—"}
          </div>
          {selectedRecord && (
            <div className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
              <div className="text-muted-foreground">parent</div>
              <div className="font-mono overflow-hidden">
                {selectedRecord.parent ? (
                  <TruncatedText text={selectedRecord.parent} />
                ) : (
                  "—"
                )}
              </div>
              <div className="text-muted-foreground">children</div>
              <div className="font-mono">{selectedRecord.childCount}</div>
              <div className="text-muted-foreground">last rx</div>
              <div className="font-mono">
                {fmtAge(
                  snapshot.atMs -
                    (selectedRecord.lastReceivedAtMs ?? snapshot.atMs)
                )}
              </div>
              <div className="text-muted-foreground">stamp</div>
              <div className="font-mono text-[12px]">
                {selectedRecord.lastStampMs ?? "—"}
              </div>
            </div>
          )}
          {selectedRecord?.parent && (
            <div className="mt-3 rounded-md border bg-muted/30 p-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs text-muted-foreground">
                  Rotation matrix (parent → frame)
                </div>
                <div className="text-xs text-muted-foreground">
                  {selectedTfBusy ? "computing…" : ""}
                </div>
              </div>
              {!selectedParentTf ? (
                <div className="mt-1 text-sm text-muted-foreground">—</div>
              ) : !selectedParentTf.ok ? (
                <div className="mt-1 text-sm text-destructive">
                  {selectedParentTf.error ?? "Failed to compute"}
                </div>
              ) : selectedRotation3x3 ? (
                <div className="mt-2 font-mono text-[12px] tabular-nums whitespace-pre">
                  {selectedRotation3x3
                    .map((row) =>
                      row.map((v) => v.toFixed(6).padStart(10)).join(" ")
                    )
                    .join("\n")}
                </div>
              ) : (
                <div className="mt-1 text-sm text-muted-foreground">—</div>
              )}
            </div>
          )}
        </div>

        <div className="rounded-md border p-3 space-y-3">
          <div>
            <div className="text-xs text-muted-foreground mb-2">
              Transform query (source → target)
            </div>
            <datalist id="rosui-tf-frames" className="rosui-datalist-light">
              {frameList.slice(0, 2000).map((f) => (
                <option key={f} value={f} />
              ))}
            </datalist>
            <div className="grid grid-cols-1 gap-2">
              <Input
                value={sourceFrame}
                onChange={(e) => setSourceFrame(e.target.value)}
                placeholder="source frame (e.g. map)"
                list="rosui-tf-frames"
                className="h-8 text-sm bg-background"
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
              />
              <Input
                value={targetFrame}
                onChange={(e) => setTargetFrame(e.target.value)}
                placeholder="target frame (e.g. base_link)"
                list="rosui-tf-frames"
                className="h-8 text-sm bg-background"
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
              />
              <Button
                onClick={runQuery}
                disabled={
                  querying || !sourceFrame.trim() || !targetFrame.trim()
                }
                className={cn(querying ? "opacity-80" : "")}
              >
                {querying ? "Computing…" : "Compute"}
              </Button>
            </div>
          </div>

          {queryRes && (
            <div className="space-y-2">
              {!queryRes.ok ? (
                <div className="text-sm text-destructive">
                  {queryRes.error ?? "Query failed"}
                </div>
              ) : (
                <>
                  <div className="text-xs text-muted-foreground">Result</div>
                  <div className="text-sm grid grid-cols-[auto_1fr] gap-x-3 gap-y-2">
                    <div className="text-muted-foreground">xyz</div>
                    <div className="font-mono text-[12px]">
                      {queryRes.translation
                        ? `${queryRes.translation.x.toFixed(
                            4
                          )}, ${queryRes.translation.y.toFixed(
                            4
                          )}, ${queryRes.translation.z.toFixed(4)}`
                        : "—"}
                    </div>
                    <div className="text-muted-foreground">quat</div>
                    <div className="font-mono text-[12px]">
                      {queryRes.rotation
                        ? `${queryRes.rotation.x.toFixed(
                            4
                          )}, ${queryRes.rotation.y.toFixed(
                            4
                          )}, ${queryRes.rotation.z.toFixed(
                            4
                          )}, ${queryRes.rotation.w.toFixed(4)}`
                        : "—"}
                    </div>
                    <div className="text-muted-foreground">rpy(rad)</div>
                    <div className="font-mono text-[12px]">
                      {queryRes.rpyRad
                        ? `${queryRes.rpyRad.roll.toFixed(
                            4
                          )}, ${queryRes.rpyRad.pitch.toFixed(
                            4
                          )}, ${queryRes.rpyRad.yaw.toFixed(4)}`
                        : "—"}
                    </div>
                  </div>

                  <div className="pt-2">
                    <div className="text-xs text-muted-foreground mb-1">
                      Chain ({queryRes.chain.length})
                    </div>
                    <div className="max-h-[160px] overflow-auto rounded-md border">
                      {queryRes.chain.length === 0 ? (
                        <div className="p-2 text-sm text-muted-foreground">
                          —
                        </div>
                      ) : (
                        queryRes.chain.map((c, idx) => (
                          <div
                            key={`${c.parent}-${c.child}-${idx}`}
                            className="px-2 py-1 border-b last:border-b-0 flex items-center justify-between gap-3"
                          >
                            <div className="font-mono text-[12px] truncate flex-1 min-w-0">
                              <TruncatedText
                                text={
                                  c.direction === "forward"
                                    ? `${c.parent} → ${c.child}`
                                    : `${c.child} → ${c.parent}`
                                }
                              />
                            </div>
                            <div
                              className={cn(
                                "text-[12px] font-mono tabular-nums flex-shrink-0",
                                c.stale
                                  ? "text-destructive"
                                  : "text-muted-foreground"
                              )}
                            >
                              {c.isStatic ? "static" : fmtAge(c.ageMs)}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {snapshot.warnings.length > 0 && (
          <div className="rounded-md border p-3">
            <div className="text-xs text-muted-foreground mb-2">Warnings</div>
            <div className="space-y-1">
              {snapshot.warnings.slice(0, 8).map((w) => (
                <div key={w} className="text-sm text-muted-foreground">
                  {w}
                </div>
              ))}
              {snapshot.warnings.length > 8 && (
                <div className="text-xs text-muted-foreground">
                  +{snapshot.warnings.length - 8} more…
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
