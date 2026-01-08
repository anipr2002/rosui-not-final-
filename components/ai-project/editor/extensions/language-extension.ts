import { Extension } from "@codemirror/state";
import { python } from "@codemirror/lang-python";
import { cpp } from "@codemirror/lang-cpp";
import { xml } from "@codemirror/lang-xml";
import { yaml } from "@codemirror/lang-yaml";
import { markdown } from "@codemirror/lang-markdown";
import { javascript } from "@codemirror/lang-javascript";

/**
 * Get the appropriate CodeMirror language extension based on file extension
 * Supports ROS2 common file types:
 * - Python (.py)
 * - C++ (.cpp, .cxx, .cc, .hpp, .h, .hxx)
 * - XML (.xml, .launch.xml, .xacro)
 * - YAML (.yaml, .yml)
 * - CMake (CMakeLists.txt, .cmake)
 * - Shell scripts (.sh, .bash)
 * - Markdown (.md, .mdx)
 * - JavaScript/TypeScript (.js, .jsx, .ts, .tsx)
 */
export const getLanguageExtension = (fileName: string): Extension => {
  const extension = fileName.split(".").pop()?.toLowerCase() || "";
  const lowerFileName = fileName.toLowerCase();

  // Python files
  if (extension === "py") {
    return python();
  }

  // C++ files
  if (["cpp", "cxx", "cc", "c++"].includes(extension)) {
    return cpp();
  }

  // C++ header files
  if (["hpp", "hxx", "h++", "h"].includes(extension)) {
    return cpp();
  }

  // XML files (ROS2 launch files, URDF, Xacro)
  if (
    extension === "xml" ||
    lowerFileName.endsWith(".launch.xml") ||
    lowerFileName.endsWith(".xacro")
  ) {
    return xml();
  }

  // YAML files (ROS2 config files)
  if (extension === "yaml" || extension === "yml") {
    return yaml();
  }

  // CMake files
  if (lowerFileName === "cmakelists.txt" || extension === "cmake") {
    // CMake uses a syntax similar to shell scripts, but we'll use a basic mode
    // For now, return empty extension - CMake syntax highlighting can be added later
    // if a package becomes available
    return [];
  }

  // Shell scripts
  if (
    extension === "sh" ||
    extension === "bash" ||
    lowerFileName.startsWith(".")
  ) {
    // Shell script support - basic mode for now
    return [];
  }

  // Markdown files
  if (extension === "md" || extension === "mdx") {
    return markdown();
  }

  // JavaScript/TypeScript files
  if (["js", "jsx", "ts", "tsx", "mjs", "cjs"].includes(extension)) {
    return javascript({
      typescript: extension === "ts" || extension === "tsx",
      jsx: extension === "jsx" || extension === "tsx",
    });
  }

  // Default: no language extension
  return [];
};
