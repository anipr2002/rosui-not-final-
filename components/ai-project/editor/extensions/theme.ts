import { EditorView } from "codemirror";

export const getCustomTheme = (isDark: boolean) => {
  const bgColor = isDark ? "#1b1b1f" : "#ffffff";

  return EditorView.theme({
    "&": {
      outline: "none !important",
      height: "100%",
      backgroundColor: `${bgColor} !important`,
    },
    ".cm-gutters": {
      backgroundColor: `${bgColor} !important`,
      border: "none",
    },
    ".cm-content": {
      fontSize: "14px",
    },
    ".cm-scroller": {
      scrollbarWidth: "thin",
      scrollbarColor: "var(--color-border) transparent",
    },
  });
};
