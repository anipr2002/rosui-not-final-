// TF Processor Worker
// Handles TF tree building, layout computation, and transform queries off the main thread

import { expose } from "comlink";
import type {
  TfTransform,
  TfFrameRecord,
  TfGraphSnapshot,
  TfLayoutNode,
  TfLayoutEdge,
  TfNodeData,
  TfEdgeData,
  TfSettings,
  TfQueryResult,
  TfChainLink,
  TfLayoutConfig,
} from "../tf/types";
import { DEFAULT_TF_SETTINGS } from "../tf/types";

// Internal frame storage
interface FrameData {
  frame: string;
  parent: string | null;
  children: Set<string>;
  lastTransform: TfTransform | null;
  lastReceivedAtMs: number;
  isStatic: boolean;
}

class TfProcessor {
  private frames = new Map<string, FrameData>();
  private settings: TfSettings = DEFAULT_TF_SETTINGS;

  /**
   * Update settings
   */
  updateSettings(settings: Partial<TfSettings>): void {
    this.settings = { ...this.settings, ...settings };
  }

  /**
   * Process incoming transforms and update internal state
   */
  processTransforms(transforms: TfTransform[]): void {
    const now = Date.now();

    for (const tf of transforms) {
      // Get or create child frame
      let childData = this.frames.get(tf.childFrame);
      if (!childData) {
        childData = {
          frame: tf.childFrame,
          parent: null,
          children: new Set(),
          lastTransform: null,
          lastReceivedAtMs: now,
          isStatic: tf.isStatic,
        };
        this.frames.set(tf.childFrame, childData);
      }

      // Update child frame
      childData.parent = tf.parentFrame;
      childData.lastTransform = tf;
      childData.lastReceivedAtMs = now;
      childData.isStatic = tf.isStatic;

      // Ensure parent frame exists
      let parentData = this.frames.get(tf.parentFrame);
      if (!parentData) {
        parentData = {
          frame: tf.parentFrame,
          parent: null,
          children: new Set(),
          lastTransform: null,
          lastReceivedAtMs: now,
          isStatic: false,
        };
        this.frames.set(tf.parentFrame, parentData);
      }

      // Add child to parent's children
      parentData.children.add(tf.childFrame);
    }
  }

  /**
   * Build a complete graph snapshot
   */
  buildSnapshot(): TfGraphSnapshot {
    const now = Date.now();
    const warnings: string[] = [];

    // Find root frames (frames with no parent)
    const roots: string[] = [];
    for (const [frame, data] of this.frames) {
      if (!data.parent) {
        roots.push(frame);
      }
    }

    // Build frame records
    const frameRecords: TfFrameRecord[] = [];
    for (const [frame, data] of this.frames) {
      frameRecords.push({
        frame,
        parent: data.parent,
        childCount: data.children.size,
        lastReceivedAtMs: data.lastReceivedAtMs,
        lastStampMs: data.lastTransform?.stampMs ?? null,
        isStatic: data.isStatic,
      });
    }

    // Compute layout
    const layout = this.computeLayout(roots, now);

    // Add warnings for limits
    if (layout.nodes.length >= this.settings.layout.maxNodes) {
      warnings.push(
        `Node limit reached (${this.settings.layout.maxNodes}). Some frames are not displayed.`
      );
    }
    if (layout.edges.length >= this.settings.layout.maxEdges) {
      warnings.push(
        `Edge limit reached (${this.settings.layout.maxEdges}). Some transforms are not displayed.`
      );
    }

    return {
      atMs: now,
      frames: frameRecords,
      layout,
      warnings,
    };
  }

  /**
   * Compute layout positions using simple hierarchical layout
   */
  private computeLayout(
    roots: string[],
    now: number
  ): { nodes: TfLayoutNode[]; edges: TfLayoutEdge[] } {
    const nodes: TfLayoutNode[] = [];
    const edges: TfLayoutEdge[] = [];
    const visited = new Set<string>();
    const { nodeXSpacing, nodeYSpacing, maxNodes, maxEdges } =
      this.settings.layout;

    // Track nodes per depth level for horizontal positioning
    const depthWidths = new Map<number, number>();

    const traverse = (frame: string, depth: number): void => {
      if (visited.has(frame) || nodes.length >= maxNodes) return;
      visited.add(frame);

      const data = this.frames.get(frame);
      if (!data) return;

      // Calculate x position based on how many nodes are at this depth
      const xIndex = depthWidths.get(depth) ?? 0;
      depthWidths.set(depth, xIndex + 1);

      // Compute RPY in degrees from quaternion if transform exists
      let translation: { x: number; y: number; z: number } | undefined;
      let rotation: { x: number; y: number; z: number; w: number } | undefined;
      let rpyDeg: { roll: number; pitch: number; yaw: number } | undefined;

      if (data.lastTransform) {
        translation = data.lastTransform.translation;
        rotation = data.lastTransform.rotation;
        const rpy = this.quaternionToRPY(data.lastTransform.rotation);
        rpyDeg = {
          roll: (rpy.roll * 180) / Math.PI,
          pitch: (rpy.pitch * 180) / Math.PI,
          yaw: (rpy.yaw * 180) / Math.PI,
        };
      }

      const nodeData: TfNodeData = {
        label: frame,
        parent: data.parent,
        childCount: data.children.size,
        isRoot: !data.parent,
        translation,
        rotation,
        rpyDeg,
      };

      nodes.push({
        id: frame,
        position: {
          x: xIndex * nodeXSpacing,
          y: depth * nodeYSpacing,
        },
        data: nodeData,
      });

      // Create edge from parent to this frame
      if (data.parent && edges.length < maxEdges) {
        const ageMs = now - data.lastReceivedAtMs;
        const stale = !data.isStatic && ageMs > this.settings.stalenessMs;

        const edgeData: TfEdgeData = {
          stale,
          isStatic: data.isStatic,
          ageMs,
        };

        edges.push({
          id: `${data.parent}->${frame}`,
          source: data.parent,
          target: frame,
          data: edgeData,
        });
      }

      // Traverse children
      const sortedChildren = Array.from(data.children).sort();
      for (const child of sortedChildren) {
        traverse(child, depth + 1);
      }
    };

    // Start traversal from roots
    const sortedRoots = roots.slice().sort();
    for (const root of sortedRoots) {
      traverse(root, 0);
    }

    // Center the nodes horizontally
    this.centerLayout(nodes, depthWidths, nodeXSpacing);

    return { nodes, edges };
  }

  /**
   * Center nodes at each depth level
   */
  private centerLayout(
    nodes: TfLayoutNode[],
    depthWidths: Map<number, number>,
    nodeXSpacing: number
  ): void {
    // Find max width
    let maxWidth = 0;
    for (const width of depthWidths.values()) {
      maxWidth = Math.max(maxWidth, (width - 1) * nodeXSpacing);
    }

    // Group nodes by depth (y position)
    const nodesByDepth = new Map<number, TfLayoutNode[]>();
    for (const node of nodes) {
      const depth = node.position.y;
      if (!nodesByDepth.has(depth)) {
        nodesByDepth.set(depth, []);
      }
      nodesByDepth.get(depth)!.push(node);
    }

    // Center each depth level
    for (const [depth, depthNodes] of nodesByDepth) {
      const depthWidth = (depthNodes.length - 1) * nodeXSpacing;
      const offset = (maxWidth - depthWidth) / 2;
      for (const node of depthNodes) {
        node.position.x += offset;
      }
    }
  }

  /**
   * Query transform between two frames
   */
  queryTransform(source: string, target: string): TfQueryResult {
    const now = Date.now();

    // Find path from source to target
    const path = this.findPath(source, target);
    if (!path) {
      return {
        ok: false,
        error: `No transform path found from "${source}" to "${target}"`,
        chain: [],
      };
    }

    // Build chain and compute transform
    const chain: TfChainLink[] = [];
    let composedTranslation = { x: 0, y: 0, z: 0 };
    let composedRotation = { x: 0, y: 0, z: 0, w: 1 };

    for (const link of path) {
      const frameData = this.frames.get(link.child);
      if (!frameData?.lastTransform) {
        return {
          ok: false,
          error: `Missing transform data for frame "${link.child}"`,
          chain,
        };
      }

      const tf = frameData.lastTransform;
      const ageMs = now - frameData.lastReceivedAtMs;
      const stale = !tf.isStatic && ageMs > this.settings.stalenessMs;

      chain.push({
        parent: link.parent,
        child: link.child,
        direction: link.direction,
        isStatic: tf.isStatic,
        ageMs,
        stale,
      });

      // Compose transforms
      if (link.direction === "forward") {
        composedTranslation = this.addTranslation(
          composedTranslation,
          this.rotateVector(tf.translation, composedRotation)
        );
        composedRotation = this.multiplyQuaternion(
          composedRotation,
          tf.rotation
        );
      } else {
        // Inverse transform
        const invRotation = this.invertQuaternion(tf.rotation);
        const invTranslation = this.rotateVector(
          { x: -tf.translation.x, y: -tf.translation.y, z: -tf.translation.z },
          invRotation
        );
        composedTranslation = this.addTranslation(
          composedTranslation,
          this.rotateVector(invTranslation, composedRotation)
        );
        composedRotation = this.multiplyQuaternion(
          composedRotation,
          invRotation
        );
      }
    }

    // Compute RPY from quaternion
    const rpyRad = this.quaternionToRPY(composedRotation);

    // Build 4x4 matrix
    const matrix4x4RowMajor = this.buildMatrix4x4(
      composedTranslation,
      composedRotation
    );

    return {
      ok: true,
      translation: composedTranslation,
      rotation: composedRotation,
      rpyRad,
      matrix4x4RowMajor,
      chain,
    };
  }

  /**
   * Find path between two frames using BFS
   */
  private findPath(
    source: string,
    target: string
  ): Array<{
    parent: string;
    child: string;
    direction: "forward" | "inverse";
  }> | null {
    if (source === target) return [];

    // BFS to find path
    const visited = new Set<string>();
    const queue: Array<{
      frame: string;
      path: Array<{
        parent: string;
        child: string;
        direction: "forward" | "inverse";
      }>;
    }> = [{ frame: source, path: [] }];

    while (queue.length > 0) {
      const { frame, path } = queue.shift()!;
      if (visited.has(frame)) continue;
      visited.add(frame);

      const data = this.frames.get(frame);
      if (!data) continue;

      // Check parent (inverse direction)
      if (data.parent && !visited.has(data.parent)) {
        const newPath = [
          ...path,
          { parent: data.parent, child: frame, direction: "inverse" as const },
        ];
        if (data.parent === target) return newPath;
        queue.push({ frame: data.parent, path: newPath });
      }

      // Check children (forward direction)
      for (const child of data.children) {
        if (!visited.has(child)) {
          const newPath = [
            ...path,
            { parent: frame, child, direction: "forward" as const },
          ];
          if (child === target) return newPath;
          queue.push({ frame: child, path: newPath });
        }
      }
    }

    return null;
  }

  // Quaternion math helpers
  private multiplyQuaternion(
    q1: { x: number; y: number; z: number; w: number },
    q2: { x: number; y: number; z: number; w: number }
  ) {
    return {
      x: q1.w * q2.x + q1.x * q2.w + q1.y * q2.z - q1.z * q2.y,
      y: q1.w * q2.y - q1.x * q2.z + q1.y * q2.w + q1.z * q2.x,
      z: q1.w * q2.z + q1.x * q2.y - q1.y * q2.x + q1.z * q2.w,
      w: q1.w * q2.w - q1.x * q2.x - q1.y * q2.y - q1.z * q2.z,
    };
  }

  private invertQuaternion(q: { x: number; y: number; z: number; w: number }) {
    return { x: -q.x, y: -q.y, z: -q.z, w: q.w };
  }

  private rotateVector(
    v: { x: number; y: number; z: number },
    q: { x: number; y: number; z: number; w: number }
  ) {
    const qv = { x: v.x, y: v.y, z: v.z, w: 0 };
    const qConj = this.invertQuaternion(q);
    const result = this.multiplyQuaternion(
      this.multiplyQuaternion(q, qv),
      qConj
    );
    return { x: result.x, y: result.y, z: result.z };
  }

  private addTranslation(
    a: { x: number; y: number; z: number },
    b: { x: number; y: number; z: number }
  ) {
    return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
  }

  private quaternionToRPY(q: { x: number; y: number; z: number; w: number }) {
    // Roll (x-axis rotation)
    const sinr_cosp = 2 * (q.w * q.x + q.y * q.z);
    const cosr_cosp = 1 - 2 * (q.x * q.x + q.y * q.y);
    const roll = Math.atan2(sinr_cosp, cosr_cosp);

    // Pitch (y-axis rotation)
    const sinp = 2 * (q.w * q.y - q.z * q.x);
    const pitch =
      Math.abs(sinp) >= 1 ? (Math.sign(sinp) * Math.PI) / 2 : Math.asin(sinp);

    // Yaw (z-axis rotation)
    const siny_cosp = 2 * (q.w * q.z + q.x * q.y);
    const cosy_cosp = 1 - 2 * (q.y * q.y + q.z * q.z);
    const yaw = Math.atan2(siny_cosp, cosy_cosp);

    return { roll, pitch, yaw };
  }

  private buildMatrix4x4(
    t: { x: number; y: number; z: number },
    q: { x: number; y: number; z: number; w: number }
  ): number[] {
    const { x, y, z, w } = q;

    // Rotation matrix from quaternion
    const r00 = 1 - 2 * (y * y + z * z);
    const r01 = 2 * (x * y - z * w);
    const r02 = 2 * (x * z + y * w);
    const r10 = 2 * (x * y + z * w);
    const r11 = 1 - 2 * (x * x + z * z);
    const r12 = 2 * (y * z - x * w);
    const r20 = 2 * (x * z - y * w);
    const r21 = 2 * (y * z + x * w);
    const r22 = 1 - 2 * (x * x + y * y);

    // Row-major 4x4 homogeneous matrix
    return [
      r00,
      r01,
      r02,
      t.x,
      r10,
      r11,
      r12,
      t.y,
      r20,
      r21,
      r22,
      t.z,
      0,
      0,
      0,
      1,
    ];
  }

  /**
   * Clear all frames
   */
  clear(): void {
    this.frames.clear();
  }

  /**
   * Get frame count
   */
  getFrameCount(): number {
    return this.frames.size;
  }
}

const processor = new TfProcessor();
expose(processor);
