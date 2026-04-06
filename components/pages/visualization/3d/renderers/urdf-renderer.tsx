"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useThree, useFrame } from "@react-three/fiber";
import URDFLoader from "urdf-loader";
import { STLLoader, ColladaLoader } from "three-stdlib";
import type { URDFLayerConfig } from "@/lib/3d/types";
import { useScene3DStore } from "@/lib/panels/PanelStoreContext";
import { connectionManager } from "@/lib/connections/ConnectionManager";

interface URDFRendererProps {
  config: URDFLayerConfig;
}

// ==================== URL Resolution ====================

function resolvePackageUrl(
  meshPath: string,
  assetBaseUrl: string,
  urdfUrl: string
): string {
  const normalizedBase = assetBaseUrl.endsWith("/")
    ? assetBaseUrl.slice(0, -1)
    : assetBaseUrl;

  // Handle package:// URLs
  if (meshPath.startsWith("package://")) {
    const packagePath = meshPath.replace("package://", "");
    const [packageName, ...pathParts] = packagePath.split("/");
    const relativePath = pathParts.join("/");

    // Standard ROS install layout: {base}/{pkg}/share/{pkg}/{path}
    const resolved = `${normalizedBase}/${packageName}/share/${packageName}/${relativePath}`;
    console.log(`[URDF] Resolving mesh: ${meshPath} -> ${resolved}`);
    return resolved;
  }

  // Handle file:// URLs
  if (meshPath.startsWith("file://")) {
    meshPath = meshPath.replace("file://", "");
  }

  // Handle paths like /package_name/meshes/...
  if (meshPath.startsWith("/") && meshPath.includes("_description/")) {
    const pathMatch = meshPath.match(/\/([^/]+_description)\/(.+)/);
    if (pathMatch) {
      const packageName = pathMatch[1];
      const relativePath = pathMatch[2];
      const resolved = `${normalizedBase}/${packageName}/share/${packageName}/${relativePath}`;
      console.log(`[URDF] Resolving mesh: ${meshPath} -> ${resolved}`);
      return resolved;
    }
  }

  // Handle already-resolved HTTP URLs
  if (meshPath.startsWith("http")) {
    return meshPath;
  }

  // Relative path - resolve from URDF base
  if (urdfUrl) {
    const basePath = urdfUrl.substring(0, urdfUrl.lastIndexOf("/") + 1);
    return basePath + meshPath;
  }

  return meshPath;
}

// ==================== Blob URL Mesh Resolution ====================

function findBlobUrl(
  meshPath: string,
  blobUrls: Record<string, string>
): string | null {
  // Strip package:// or file:// prefix
  let cleanPath = meshPath
    .replace(/^package:\/\//, "")
    .replace(/^file:\/\//, "");

  // Try exact key match
  for (const [key, url] of Object.entries(blobUrls)) {
    if (key === cleanPath || key.endsWith("/" + cleanPath)) return url;
  }

  // Try matching by filename only
  const filename = cleanPath.split("/").pop()!;
  for (const [key, url] of Object.entries(blobUrls)) {
    if (key.endsWith("/" + filename) || key === filename) return url;
  }

  // Try matching by suffix (e.g., "meshes/visual/body.stl")
  const pathParts = cleanPath.split("/");
  for (let i = 1; i < pathParts.length; i++) {
    const suffix = pathParts.slice(i).join("/");
    for (const [key, url] of Object.entries(blobUrls)) {
      if (key.endsWith(suffix)) return url;
    }
  }

  return null;
}

function resolveMeshUrl(
  path: string,
  config: URDFLayerConfig
): string {
  // For file uploads, look up in the blob URL map first
  if (config.sourceType === "file" && config.meshBlobUrls) {
    const blobUrl = findBlobUrl(path, config.meshBlobUrls);
    if (blobUrl) {
      console.log("[URDF] Resolved mesh from blob URL:", path);
      return blobUrl;
    }
    console.warn("[URDF] Mesh not found in uploaded files:", path);
  }
  // Fall back to HTTP resolution
  return resolvePackageUrl(path, config.assetBaseUrl, config.url);
}

// ==================== Frame Axes Helpers ====================

function createFrameAxesGroup(scale: number): THREE.Group {
  const group = new THREE.Group();
  group.userData.isFrameAxes = true;

  const headLength = scale * 0.2;
  const headWidth = scale * 0.08;

  // X axis - Red
  group.add(
    new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 0, 0),
      scale,
      0xff0000,
      headLength,
      headWidth
    )
  );

  // Y axis - Green
  group.add(
    new THREE.ArrowHelper(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 0, 0),
      scale,
      0x00ff00,
      headLength,
      headWidth
    )
  );

  // Z axis - Blue
  group.add(
    new THREE.ArrowHelper(
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(0, 0, 0),
      scale,
      0x0000ff,
      headLength,
      headWidth
    )
  );

  return group;
}

function createRotationRing(
  axis: THREE.Vector3,
  scale: number
): THREE.Group {
  const ringGroup = new THREE.Group();
  ringGroup.userData.isFrameAxes = true;

  const radius = scale * 0.6;
  const segments = 48;
  const arcAngle = Math.PI * 1.5; // 270-degree arc

  // Build arc points
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * arcAngle;
    points.push(
      new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0)
    );
  }

  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color: 0x00ff00,
    linewidth: 2,
  });
  const arc = new THREE.Line(geometry, material);

  // Small arrowhead at arc tip
  const tipAngle = arcAngle;
  const tipDir = new THREE.Vector3(
    -Math.sin(tipAngle),
    Math.cos(tipAngle),
    0
  ).normalize();
  const tipPos = new THREE.Vector3(
    Math.cos(tipAngle) * radius,
    Math.sin(tipAngle) * radius,
    0
  );
  const arrowHead = new THREE.ArrowHelper(
    tipDir,
    tipPos,
    scale * 0.001,
    0x00ff00,
    scale * 0.12,
    scale * 0.06
  );
  arc.add(arrowHead);

  ringGroup.add(arc);

  // Orient ring so its normal aligns with the joint axis
  const defaultNormal = new THREE.Vector3(0, 0, 1);
  const normalizedAxis = axis.clone().normalize();
  if (defaultNormal.distanceTo(normalizedAxis) > 0.001) {
    const quat = new THREE.Quaternion().setFromUnitVectors(
      defaultNormal,
      normalizedAxis
    );
    ringGroup.quaternion.copy(quat);
  }

  return ringGroup;
}

function disposeFrameAxes(objects: THREE.Object3D[]) {
  objects.forEach((obj) => {
    obj.parent?.remove(obj);
    obj.traverse((c) => {
      if (c instanceof THREE.Mesh || c instanceof THREE.Line) {
        c.geometry?.dispose();
        if (Array.isArray(c.material)) {
          c.material.forEach((m) => m.dispose());
        } else {
          (c.material as THREE.Material)?.dispose();
        }
      }
    });
  });
}

// ==================== Material Factory ====================

function createMaterial(
  color: number | string,
  options?: {
    opacity?: number;
    overrideColor?: string | null;
  }
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: options?.overrideColor || color,
    metalness: 0.3,
    roughness: 0.7,
    transparent: options?.opacity !== undefined && options.opacity < 1,
    opacity: options?.opacity ?? 1.0,
    side: THREE.DoubleSide,
  });
}

// ==================== URDF Component ====================

function URDFModel({ config }: URDFRendererProps) {
  const { scene, invalidate } = useThree();
  const groupRef = useRef<THREE.Group>(new THREE.Group());
  const robotRef = useRef<THREE.Object3D | null>(null);
  const [urdfData, setUrdfData] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [robotLoaded, setRobotLoaded] = useState(false); // Track when robot is ready for JointState

  // Get the store hook (panel-scoped or global fallback)
  const store = useScene3DStore();
  const transforms = store((state) => state.transforms);

  // Add group to scene
  useEffect(() => {
    scene.add(groupRef.current);
    return () => {
      scene.remove(groupRef.current);
    };
  }, [scene]);

  // Fetch URDF from URL, Topic, Parameter, or File based on sourceType
  useEffect(() => {
    if (!config.enabled) {
      setUrdfData(null);
      return;
    }

    let unsubscribeFn: (() => void) | null = null;

    const processUrdfData = (data: string, fromRosTopic: boolean = false) => {
      console.log("[URDF] URDF data received, length:", data.length);

      // Check if it's unprocessed xacro (needs preprocessing)
      // Only check for actual xacro elements/macros, not just string mentions
      // Processed URDF from ROS topics may still contain "xacro:" in comments/namespaces
      const hasXacroElements =
        /<xacro:(include|macro|property|arg|if|unless|insert_block)\b/.test(
          data
        );

      if (hasXacroElements && !fromRosTopic) {
        console.warn("[URDF] ⚠️ This appears to be an unprocessed XACRO file!");
        console.warn(
          "[URDF] Please use a processed URDF or fetch from /robot_description topic/parameter"
        );
        setError("XACRO files need preprocessing. Use processed URDF instead.");
        setIsLoading(false);
        return;
      }

      // If from ROS topic/parameter but has xacro elements, just warn but continue
      if (hasXacroElements && fromRosTopic) {
        console.warn(
          "[URDF] ⚠️ URDF contains xacro elements but continuing since it came from ROS"
        );
      }

      setUrdfData(data);
      setIsLoading(false);
    };

    // Handle different source types
    if (config.sourceType === "url") {
      // URL source - fetch from HTTP URL
      if (!config.url) {
        setUrdfData(null);
        return;
      }

      let urdfUrl = config.url;

      // Handle package:// URLs
      if (urdfUrl.startsWith("package://")) {
        urdfUrl = resolvePackageUrl(urdfUrl, config.assetBaseUrl, "");
      }

      console.log("[URDF] Fetching URDF from URL:", urdfUrl);
      setIsLoading(true);
      setError(null);

      fetch(urdfUrl)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
          return res.text();
        })
        .then(processUrdfData)
        .catch((err) => {
          console.error("[URDF] ❌ Failed to fetch URDF from URL:", err);
          setError(err.message);
          setIsLoading(false);
        });
    } else if (config.sourceType === "topic") {
      // Topic source - subscribe to ROS topic
      if (!config.topic) {
        setUrdfData(null);
        return;
      }

      console.log("[URDF] Subscribing to topic:", config.topic);
      setIsLoading(true);
      setError(null);

      try {
        // Subscribe to the topic - URDF is typically published as std_msgs/String
        unsubscribeFn = connectionManager.subscribeToTopic(
          "primary",
          config.topic,
          "std_msgs/msg/String", // ROS2 String message type
          (message: unknown) => {
            const msg = message as { data?: string };
            if (msg.data && typeof msg.data === "string") {
              processUrdfData(msg.data, true); // fromRosTopic = true
            } else {
              console.error(
                "[URDF] Invalid message format from topic:",
                message
              );
              setError("Invalid URDF message format received from topic");
              setIsLoading(false);
            }
          }
        );
      } catch (err) {
        console.error("[URDF] ❌ Failed to subscribe to topic:", err);
        setError(
          err instanceof Error ? err.message : "Failed to subscribe to topic"
        );
        setIsLoading(false);
      }
    } else if (config.sourceType === "parameter") {
      // Parameter source - fetch from ROS parameter
      if (!config.parameter) {
        setUrdfData(null);
        return;
      }

      console.log("[URDF] Fetching URDF from parameter:", config.parameter);
      setIsLoading(true);
      setError(null);

      connectionManager
        .getParam("primary", config.parameter)
        .then((value) => {
          if (typeof value === "string") {
            processUrdfData(value, true); // fromRosTopic = true
          } else {
            console.error("[URDF] Parameter value is not a string:", value);
            setError("Parameter value is not a valid URDF string");
            setIsLoading(false);
          }
        })
        .catch((err) => {
          console.error("[URDF] ❌ Failed to fetch parameter:", err);
          setError(
            err instanceof Error ? err.message : "Failed to fetch parameter"
          );
          setIsLoading(false);
        });
    } else if (config.sourceType === "file") {
      // File upload source - use stored file content directly
      if (!config.urdfFileContent) {
        setUrdfData(null);
        return;
      }

      console.log(
        "[URDF] Using uploaded file content, length:",
        config.urdfFileContent.length
      );
      setIsLoading(true);
      setError(null);
      processUrdfData(config.urdfFileContent, false);
    }

    // Cleanup function
    return () => {
      if (unsubscribeFn) {
        console.log("[URDF] Unsubscribing from topic:", config.topic);
        unsubscribeFn();
      }
    };
  }, [
    config.enabled,
    config.sourceType,
    config.url,
    config.topic,
    config.parameter,
    config.assetBaseUrl,
    config.urdfFileContent,
  ]);

  // Parse and load URDF
  useEffect(() => {
    if (!urdfData) return;

    console.log("[URDF] Parsing URDF data...");

    // Clean up existing robot
    if (robotRef.current) {
      groupRef.current.remove(robotRef.current);
      robotRef.current.traverse((child: THREE.Object3D) => {
        if (child instanceof THREE.Mesh) {
          child.geometry?.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else if (child.material) {
            child.material.dispose();
          }
        }
      });
      robotRef.current = null;
    }

    try {
      const manager = new THREE.LoadingManager();
      const loader = new URDFLoader(manager);

      // Auto-detect packages from URDF
      const packageMatches = urdfData.match(/package:\/\/([^/]+)/g) || [];
      const packages: Record<string, string> = {};
      packageMatches.forEach((match) => {
        const pkgName = match.replace("package://", "");
        packages[pkgName] = `/${pkgName}`;
      });
      loader.packages = packages;
      console.log("[URDF] Detected packages:", Object.keys(packages));

      // Custom mesh loading callback
      loader.loadMeshCb = (
        path: string,
        manager: THREE.LoadingManager,
        done: (mesh: THREE.Object3D) => void
      ) => {
        const meshUrl = resolveMeshUrl(path, config);
        // Derive extension from original path (blob URLs have no extension)
        const extension = path.split(".").pop()?.toLowerCase();

        console.log("[URDF] Loading mesh:", meshUrl);

        const handleError = (err: unknown) => {
          console.warn(
            "[URDF] Mesh load failed, using placeholder:",
            path,
            err
          );
          const geometry = new THREE.SphereGeometry(0.02, 8, 8);
          const material = createMaterial(0xff9800, {
            opacity: config.opacity,
          });
          done(new THREE.Mesh(geometry, material));
        };

        if (extension === "stl") {
          const stlLoader = new STLLoader(manager);
          stlLoader.load(
            meshUrl,
            (geometry) => {
              geometry.computeVertexNormals();
              const material = createMaterial(0xcccccc, {
                opacity: config.opacity,
                overrideColor: config.color,
              });
              const mesh = new THREE.Mesh(geometry, material);
              mesh.castShadow = true;
              mesh.receiveShadow = true;
              done(mesh);
            },
            undefined,
            handleError
          );
        } else if (extension === "dae") {
          const colladaLoader = new ColladaLoader(manager);
          colladaLoader.load(
            meshUrl,
            (collada) => {
              // Apply opacity and color if needed
              collada.scene.traverse((child) => {
                if (child instanceof THREE.Mesh) {
                  child.castShadow = true;
                  child.receiveShadow = true;
                  if (config.opacity < 1 || config.color) {
                    child.material = createMaterial(0xcccccc, {
                      opacity: config.opacity,
                      overrideColor: config.color,
                    });
                  }
                }
              });
              done(collada.scene);
            },
            undefined,
            handleError
          );
        } else {
          // Unsupported format
          console.warn("[URDF] Unsupported mesh format:", extension);
          const geometry = new THREE.BoxGeometry(0.02, 0.02, 0.02);
          const material = createMaterial(0x9e9e9e, {
            opacity: config.opacity,
          });
          done(new THREE.Mesh(geometry, material));
        }
      };

      // Parse the URDF
      const robot = loader.parse(urdfData);

      if (robot) {
        console.log("[URDF] ✅ Robot parsed successfully!");
        console.log("[URDF] Children:", robot.children.length);

        // Scene is already configured for Z-up (matching ROS convention)
        // No rotation needed

        robotRef.current = robot;
        groupRef.current.add(robot);
        setRobotLoaded(true); // Trigger JointState subscription

        // Log structure
        robot.traverse((child: THREE.Object3D) => {
          const urdfChild = child as THREE.Object3D & {
            isURDFJoint?: boolean;
            isURDFLink?: boolean;
            jointType?: string;
          };
          if (urdfChild.isURDFJoint) {
            console.log("[URDF] Joint:", child.name, urdfChild.jointType);
          } else if (urdfChild.isURDFLink) {
            console.log("[URDF] Link:", child.name);
          }
          if (child instanceof THREE.Mesh) {
            console.log("[URDF] Mesh:", child.name, child.geometry?.type);
          }
        });

        // Compute bounding box
        const box = new THREE.Box3().setFromObject(robot);
        const size = new THREE.Vector3();
        box.getSize(size);
        console.log("[URDF] Robot size:", size);

        invalidate();
      }
    } catch (err) {
      console.error("[URDF] ❌ Parse error:", err);
      setError(err instanceof Error ? err.message : "Failed to parse URDF");
    }

    return () => {
      if (robotRef.current) {
        groupRef.current.remove(robotRef.current);
        robotRef.current = null;
        setRobotLoaded(false); // Reset loaded state
      }
    };
  }, [
    urdfData,
    config.assetBaseUrl,
    config.url,
    config.opacity,
    config.color,
    config.sourceType,
    config.meshBlobUrls,
    invalidate,
  ]);

  // Subscribe to JointState for articulated robots (optional)
  useEffect(() => {
    if (
      !config.enabled ||
      !config.jointStateTopic ||
      !robotLoaded ||
      !robotRef.current
    ) {
      return;
    }

    const robot = robotRef.current as THREE.Object3D & {
      joints?: Record<
        string,
        THREE.Object3D & {
          setJointValue?: (v: number) => void;
          jointType?: string;
        }
      >;
    };

    if (!robot.joints) {
      console.warn(
        "[URDF] Robot has no joints, skipping JointState subscription"
      );
      return;
    }

    console.log(
      "[URDF] Subscribing to JointState topic:",
      config.jointStateTopic
    );
    console.log("[URDF] Available joints:", Object.keys(robot.joints));

    let unsubscribeFn: (() => void) | null = null;

    try {
      unsubscribeFn = connectionManager.subscribeToTopic(
        "primary",
        config.jointStateTopic,
        "sensor_msgs/msg/JointState",
        (message: unknown) => {
          const jointState = message as {
            name?: string[];
            position?: number[];
            velocity?: number[];
            effort?: number[];
          };

          if (!jointState.name || !jointState.position) {
            console.warn("[URDF] Invalid JointState message:", jointState);
            return;
          }

          // Update each joint position
          for (let i: number = 0; i < jointState.name.length; i++) {
            const jointName: string = jointState.name[i];
            const position: number = jointState.position[i];

            // Apply frame prefix if configured
            const lookupName = config.framePrefix
              ? jointName.replace(config.framePrefix, "")
              : jointName;

            const joint = robot.joints?.[lookupName];
            if (joint && joint.setJointValue) {
              // setJointValue expects radians for revolute joints, meters for prismatic
              joint.setJointValue(position);
            }
          }

          invalidate();
        }
      );
    } catch (err) {
      console.error("[URDF] ❌ Failed to subscribe to JointState:", err);
    }

    return () => {
      if (unsubscribeFn) {
        console.log(
          "[URDF] Unsubscribing from JointState topic:",
          config.jointStateTopic
        );
        unsubscribeFn();
      }
    };
  }, [
    config.enabled,
    config.jointStateTopic,
    config.framePrefix,
    robotLoaded,
    invalidate,
  ]);

  // Apply manual joint values from slider panel
  useEffect(() => {
    if (!config.manualJointValues || !robotLoaded || !robotRef.current) return;

    const robot = robotRef.current as THREE.Object3D & {
      joints?: Record<
        string,
        THREE.Object3D & {
          setJointValue?: (v: number) => void;
        }
      >;
    };

    if (!robot.joints) return;

    for (const [jointName, position] of Object.entries(
      config.manualJointValues
    )) {
      const joint = robot.joints[jointName];
      if (joint && joint.setJointValue) {
        joint.setJointValue(position);
      }
    }

    invalidate();
  }, [config.manualJointValues, robotLoaded, invalidate]);

  // Show/hide frame axes on joints
  useEffect(() => {
    if (!robotLoaded || !robotRef.current) return;

    if (!config.showFrameAxes) return;

    const scale = config.frameAxesScale ?? 0.2;
    const axesObjects: THREE.Object3D[] = [];

    robotRef.current.traverse((child: THREE.Object3D) => {
      const obj = child as THREE.Object3D & {
        isURDFJoint?: boolean;
        isURDFLink?: boolean;
        jointType?: string;
        axis?: THREE.Vector3;
      };

      if (obj.isURDFJoint || obj.isURDFLink) {
        // Add XYZ arrows
        const axes = createFrameAxesGroup(scale);
        child.add(axes);
        axesObjects.push(axes);

        // Add rotation ring for revolute/continuous joints
        if (
          obj.isURDFJoint &&
          (obj.jointType === "revolute" || obj.jointType === "continuous")
        ) {
          const ring = createRotationRing(
            obj.axis || new THREE.Vector3(0, 0, 1),
            scale
          );
          child.add(ring);
          axesObjects.push(ring);
        }
      }
    });

    invalidate();

    return () => {
      disposeFrameAxes(axesObjects);
      invalidate();
    };
  }, [config.showFrameAxes, config.frameAxesScale, robotLoaded, invalidate]);

  // Force frame updates
  useFrame(() => {});

  return null;
}

// ==================== Main Renderer ====================

export function URDFRenderer({ config }: URDFRendererProps) {
  console.log(
    "[URDF] Renderer:",
    config.enabled ? "enabled" : "disabled",
    config.url
  );

  if (!config.enabled) {
    return null;
  }

  return <URDFModel config={config} />;
}
