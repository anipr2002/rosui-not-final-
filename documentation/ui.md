# ROSUI Design System

A comprehensive guide to maintaining visual consistency across the application.

---

## Color Tokens

### Ceramic Color System

ROSUI uses the Ceramic design system colors defined in `globals.css`. These colors provide consistent theming across light and dark modes.

### Backgrounds

| Token                          | Light Mode | Dark Mode | Usage                                   |
| ------------------------------ | ---------- | --------- | --------------------------------------- |
| `bg-background`                | White      | `#1b1b1f` | Primary content background              |
| `bg-sidebar`                   | `#fafafb`  | `#111113` | Sidebar and outer container backgrounds |
| `bg-[#f9f9fb] dark:bg-sidebar` | `#f9f9fb`  | `#111113` | Main section card outer container       |
| `bg-[#fafafa] dark:bg-sidebar` | `#fafafa`  | `#111113` | Alternative outer container (tabs)      |
| `bg-white dark:bg-background`  | `#fff`     | `#1b1b1f` | White card/panel backgrounds            |
| `bg-muted`                     | `#f5f5f5`  | `#232328` | Secondary backgrounds, disabled states  |

### Text Colors

| Token                        | Light Mode | Dark Mode | Usage                          |
| ---------------------------- | ---------- | --------- | ------------------------------ |
| `text-foreground`            | `#2b2b34`  | `#f6f6f7` | Primary text, labels, headings |
| `text-muted-foreground`      | `#5f5f6f`  | `#adadb7` | Descriptions, secondary text   |
| `text-[#767684]`             | `#767684`  | `#767684` | Ceramic gray-700, muted text   |
| `text-black dark:text-white` | `#000`     | `#fff`    | High contrast primary text     |
| `text-[13px]`                | -          | -         | Description text size          |
| `text-sm`                    | -          | -         | Label text size (14px)         |

### Accent Colors

| Color                           | Light Mode | Dark Mode | Usage                       |
| ------------------------------- | ---------- | --------- | --------------------------- |
| `bg-primary`                    | `#2b2b34`  | `#ececee` | Primary action buttons      |
| `bg-destructive`                | `#e02e2e`  | `#f73d3d` | Destructive actions         |
| `ring-[#0066ff]`                | `#0066ff`  | `#0066ff` | Focus rings (ceramic-focus) |
| `text-amber-500`                | `#f59e0b`  | `#f59e0b` | Warning indicators          |
| `text-violet-500`               | `#8b5cf6`  | `#8b5cf6` | Accent highlights, charts   |
| `bg-orange-100/text-orange-600` | -          | -         | Avatar fallback             |

---

## Typography

### Font Sizes

- **Page Titles**: `text-2xl` (24px) with `font-semibold`
- **Card Titles**: `text-foreground font-medium` (16px)
- **Labels**: `text-sm` (14px) with `font-medium`
- **Descriptions**: `text-[13px]` with `font-normal`
- **Small Text**: `text-xs` (12px) for metadata, timestamps
- **Metric Values**: `text-sm tabular-nums` for numeric displays

### Text Treatment

- Descriptions use `text-pretty` for optimal line breaks
- Max width for descriptions: `max-w-[490px]`
- Use `font-mono` for technical values (URLs, IDs)

---

## Cards & Containers

### Card Type Overview

ROSUI uses two primary card types:

1. **Main Section Card** - For full-width settings pages with multiple field rows
2. **Regular Card** - For dashboard widgets, metrics, and data displays

---

### Main Section Card

Used for settings pages and configuration panels. Features a two-layer structure with header and content.

#### Structure

```
┌─ Outer Container ────────────────────────────────────┐
│  bg-[#f9f9fb] dark:bg-[#1a1a1a]                     │
│  rounded-xl p-1 shadow-inner                         │
│                                                      │
│  ┌─ Header ────────────────────────────────────┐    │
│  │  px-6 py-4                                   │    │
│  │  Title: font-medium text-foreground          │    │
│  │  Desc: text-[13px] text-muted-foreground     │    │
│  └──────────────────────────────────────────────┘    │
│                                                      │
│  ┌─ Content Card ───────────────────────────────┐    │
│  │  bg-background rounded-lg border shadow-sm   │    │
│  │  divide-y divide-border                      │    │
│  │                                              │    │
│  │  ┌─ Field Row ─────────────────────────┐    │    │
│  │  │  p-6, gap-x-20                       │    │    │
│  │  │  [Label + Description] ←→ [Control]  │    │    │
│  │  └──────────────────────────────────────┘    │    │
│  │  ─────────────── divider ────────────────    │    │
│  │  ┌─ Field Row ─────────────────────────┐    │    │
│  │  │  ...                                 │    │    │
│  │  └──────────────────────────────────────┘    │    │
│  └──────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────┘
```

#### Classes

```tsx
// Outer Container
className = "bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner";

// Header
className = "px-6 py-4";
// Title
className = "text-foreground font-medium";
// Description
className = "text-[13px] text-muted-foreground text-pretty max-w-[490px]";

// Content Card
className = "bg-background rounded-lg shadow-sm divide-y divide-border";

// Field Row
className = "flex w-full justify-between items-start gap-x-20 p-6";

// Label Container
className = "shrink";
// Label Title
className = "text-sm font-medium text-foreground";
// Label Description
className =
  "text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]";

// Control Container
className = "flex grow justify-end";
// Control Wrapper
className = "w-[260px]";
```

#### Example Usage

```tsx
<div className="bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
  <div className="px-6 py-4">
    <div className="text-foreground font-medium">Section Title</div>
    <div className="text-[13px] text-muted-foreground text-pretty max-w-[490px]">
      Section description explaining what this section configures.
    </div>
  </div>
  <div className="bg-background rounded-lg shadow-sm divide-y divide-border">
    {/* Field rows go here */}
  </div>
</div>
```

---

### Regular Card

Used for dashboard widgets, metrics displays, and data visualizations. Features header at bottom with content area above.

#### Structure

```
┌─ Card Container ─────────────────────────────────────┐
│  bg-[#171717] rounded-lg border border-border       │
│  overflow-hidden                                     │
│                                                      │
│  ┌─ Content Header ────────────────────────────┐    │
│  │  px-4 py-3                                   │    │
│  │  Title: font-medium text-foreground          │    │
│  │  Subtitle (optional): text-muted-foreground  │    │
│  │  Value: text-2xl font-semibold               │    │
│  └──────────────────────────────────────────────┘    │
│                                                      │
│  ┌─ Chart/Content Area ────────────────────────┐    │
│  │  bg-[#1f1f1f] flex-1                         │    │
│  │  [visualization content]                     │    │
│  └──────────────────────────────────────────────┘    │
│                                                      │
│  ┌─ Footer ────────────────────────────────────┐    │
│  │  px-4 py-3 border-t border-border            │    │
│  │  flex justify-between items-center           │    │
│  │  [Timestamp] ←─────────────→ [Action Link]   │    │
│  └──────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────┘
```

#### Classes

```tsx
// Card Container
className =
  "bg-[#171717] rounded-lg border border-border overflow-hidden flex flex-col";

// Content Header
className = "px-4 py-3";
// Title Row
className = "flex items-center gap-2";
// Title
className = "text-foreground font-medium text-sm";
// Info Icon (optional)
className = "text-muted-foreground size-4";
// Large Value
className = "text-2xl font-semibold text-foreground mt-1";
// Subtitle
className = "text-muted-foreground text-xs";

// Chart/Content Area
className = "bg-[#1f1f1f] flex-1 min-h-[120px]";

// Footer
className =
  "px-4 py-3 border-t border-border flex justify-between items-center";
// Timestamp
className = "flex items-center gap-2 text-xs text-muted-foreground";
// Action Link
className =
  "flex items-center gap-1 text-xs text-foreground hover:text-primary transition-colors";
```

#### Example Usage

```tsx
<div className="bg-[#171717] rounded-lg border border-border overflow-hidden flex flex-col">
  {/* Content Header */}
  <div className="px-4 py-3">
    <div className="flex items-center gap-2">
      <span className="text-foreground font-medium text-sm">
        Total sign-ups
      </span>
      <InfoIcon className="text-muted-foreground size-4" />
    </div>
    <div className="text-2xl font-semibold text-foreground mt-1">0</div>
    <div className="text-muted-foreground text-xs">All time</div>
  </div>

  {/* Chart Area */}
  <div className="bg-[#1f1f1f] flex-1 min-h-[120px] relative">
    {/* Chart visualization */}
  </div>

  {/* Footer */}
  <div className="px-4 py-3 border-t border-border flex justify-between items-center">
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <ClockIcon className="size-3" />
      <span>Updated about 1h ago</span>
    </div>
    <a className="flex items-center gap-1 text-xs text-foreground hover:text-primary transition-colors">
      View all users
      <ArrowRightIcon className="size-3" />
    </a>
  </div>
</div>
```

---

### Tab-Based Card

Used for tabbed interfaces with metric displays. Features a ceramic-styled tab list with selected state and content panel below.

#### Structure

```
┌─ Outer Container ────────────────────────────────────┐
│  bg-[#fafafa] dark:bg-sidebar                        │
│  rounded-3xl p-1                                      │
│                                                       │
│  ┌─ Tab List (Grid) ──────────────────────────────┐  │
│  │  grid grid-cols-2 md:grid-cols-4               │  │
│  │                                                 │  │
│  │  [Tab 1] [Tab 2] [Tab 3] [Tab 4]              │  │
│  │   ↑                                             │  │
│  │   Selected (white bg with shadow)               │  │
│  └─────────────────────────────────────────────────┘  │
│                                                       │
│  ┌─ Content Panel ─────────────────────────────────┐  │
│  │  bg-white dark:bg-background                    │  │
│  │  rounded-xl shadow-[...]                        │  │
│  │  min-h-[500px]                                  │  │
│  │                                                  │  │
│  │  [Chart/Content Area]                           │  │
│  └─────────────────────────────────────────────────┘  │
└───────────────────────────────────────────────────────┘
```

#### Classes

```tsx
// Outer Container
className = "bg-[#fafafa] dark:bg-sidebar rounded-3xl p-1";

// Tab List Container
className =
  "relative z-10 isolate grid grid-cols-2 grid-rows-2 md:grid-cols-4 md:grid-rows-1";

// Individual Tab Button
className = cn(
  "group/tab relative flex-1 cursor-pointer px-6 py-4 text-left transition-all outline-none",
  "first:rounded-l-xl last:rounded-r-xl",
  !isSelected && "bg-[#fafafa] dark:bg-sidebar",
  "focus-visible:ring-2 focus-visible:ring-[#0066ff] focus-visible:z-20"
);

// Selected Tab Background (absolute positioned)
className =
  "absolute inset-0 z-[-1] rounded-xl bg-white shadow-[0_0_0_1px_rgba(25,28,33,0.04),0_1px_2px_rgba(25,28,33,0.06),0px_0px_2px_rgba(0,0,0,0.08)] dark:bg-background dark:shadow-none";

// Tab Label (Selected)
className = "text-[13px] font-medium text-black dark:text-white";
// Tab Label (Unselected)
className = "text-[13px] font-medium text-[#767684]";

// Tab Value (Selected)
className = "text-2xl font-semibold text-black dark:text-white";
// Tab Value (Unselected)
className = "text-2xl font-semibold text-[#767684]";

// Tab Subtitle
className = "text-[13px] text-[#767684]";

// Content Panel
className =
  "mt-1 rounded-xl bg-white dark:bg-background min-h-[500px] shadow-[0_0_0_1px_rgba(25,28,33,0.04),0_1px_2px_rgba(25,28,33,0.06),0px_0px_2px_rgba(0,0,0,0.08)]";
```

#### Example Usage

```tsx
<div className="bg-[#fafafa] dark:bg-sidebar rounded-3xl p-1">
  {/* Tab List */}
  <div
    className="relative z-10 isolate grid grid-cols-2 md:grid-cols-4"
    role="tablist"
  >
    {tabs.map((tab) => {
      const isSelected = selectedTab === tab.id;
      return (
        <button
          key={tab.id}
          role="tab"
          aria-selected={isSelected}
          onClick={() => setSelectedTab(tab.id)}
          className={cn(
            "group/tab relative flex-1 cursor-pointer px-6 py-4 text-left transition-all outline-none",
            "first:rounded-l-xl last:rounded-r-xl",
            !isSelected && "bg-[#fafafa] dark:bg-sidebar",
            "focus-visible:ring-2 focus-visible:ring-[#0066ff] focus-visible:z-20"
          )}
        >
          {isSelected && (
            <span className="absolute inset-0 z-[-1] rounded-xl bg-white shadow-[0_0_0_1px_rgba(25,28,33,0.04),0_1px_2px_rgba(25,28,33,0.06),0px_0px_2px_rgba(0,0,0,0.08)] dark:bg-background dark:shadow-none" />
          )}
          <div className="relative z-10 flex flex-col gap-1">
            <span
              className={cn(
                "text-[13px] font-medium transition-colors duration-200",
                isSelected ? "text-black dark:text-white" : "text-[#767684]"
              )}
            >
              {tab.label}
            </span>
            <span
              className={cn(
                "text-2xl font-semibold transition-colors duration-200",
                isSelected ? "text-black dark:text-white" : "text-[#767684]"
              )}
            >
              {tab.value}
            </span>
            <span className="text-[13px] text-[#767684]">{tab.subtitle}</span>
          </div>
        </button>
      );
    })}
  </div>

  {/* Content Panel */}
  <div className="mt-1 rounded-xl bg-white dark:bg-background min-h-[500px] shadow-[0_0_0_1px_rgba(25,28,33,0.04),0_1px_2px_rgba(25,28,33,0.06),0px_0px_2px_rgba(0,0,0,0.08)]">
    {/* Chart/Content */}
  </div>
</div>
```

---

### Card Shadows

| Type     | Class          | Usage                               |
| -------- | -------------- | ----------------------------------- |
| Inner    | `shadow-inner` | Main section card outer container   |
| Soft     | `shadow-sm`    | Content cards, inner panels         |
| Elevated | `shadow-lg`    | Floating elements, modals, popovers |

---

## Buttons

### Variants

| Variant     | Classes                                                  |
| ----------- | -------------------------------------------------------- |
| Primary     | `bg-primary text-primary-foreground hover:bg-primary/90` |
| Destructive | `bg-destructive text-white hover:bg-destructive/90`      |
| Outline     | `border bg-background shadow-xs hover:bg-accent`         |
| Ghost       | `hover:bg-accent hover:text-accent-foreground`           |

### Sizes

| Size      | Height   | Padding |
| --------- | -------- | ------- |
| `sm`      | `h-8`    | `px-3`  |
| `default` | `h-9`    | `px-4`  |
| `lg`      | `h-10`   | `px-6`  |
| `icon`    | `size-9` | -       |

---

## Form Inputs

### Standard Input

```tsx
className = "h-8 text-sm bg-background";
// Focus: ring-[3px] with ring color
// Border radius: rounded-md
```

### Input Width in Settings

- Fixed width: `w-[260px]` for form controls in settings field rows

### Disabled State

```tsx
className = "cursor-not-allowed opacity-70";
```

---

## Animations

### Standard Reveal Animation

Used for floating elements, toasts, and slide-in components:

```tsx
// Duration
duration-[400ms]

// Easing (smooth overshoot)
ease-[cubic-bezier(1,-0.004,0.039,0.997)]

// States
show: "translate-y-0 opacity-100 blur-0"
hide: "translate-y-[120%] opacity-0 blur-sm"
```

### Blur Fade Reveal

Elements transition from blurred to clear as they appear:

- **Hidden**: `blur-sm` + `opacity-0`
- **Visible**: `blur-0` + `opacity-100`

### Loading Spinner

```tsx
<Spinner className="size-4" />
// Or with Lucide
<LoaderIcon className="h-4 w-4 animate-spin" />
```

---

## Floating UI Components

### Unsaved Changes Bar

Fixed position at bottom center with dark theme:

```tsx
className={cn(
  "fixed bottom-6 left-1/2 -translate-x-1/2 z-50",
  "bg-zinc-900/95 backdrop-blur-md text-white",
  "px-4 py-2.5 rounded-lg shadow-lg",
  "border border-zinc-700/50"
)}
```

---

## Spacing Guidelines

### Field Rows (Main Section Card)

- Padding: `p-6`
- Gap between label and control: `gap-x-20`
- Controls fixed width: `w-[260px]`

### Regular Card Spacing

- Header padding: `px-4 py-3`
- Footer padding: `px-4 py-3`
- Content area: flexible with `min-h-[120px]`

### Section Spacing

- Between sections: `space-y-4`
- Page padding: `px-4 py-6`

---

## Layout Patterns

### Centered Content Page

```tsx
<div className="flex flex-col items-center w-full px-4 py-6">
  <div className="w-full max-w-4xl">{/* content */}</div>
</div>
```

### Horizontal Field Layout (Main Section Card)

```tsx
<div className="flex w-full justify-between items-start gap-x-20 p-6">
  <div className="shrink">
    <div className="text-sm font-medium text-foreground">Label</div>
    <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
      Description
    </div>
  </div>
  <div className="flex grow justify-end">
    <div className="w-[260px]">{/* control */}</div>
  </div>
</div>
```

### Dashboard Grid (Regular Cards)

```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
  {/* Regular cards */}
</div>
```

---

## Avatar Component

### Sizes

| Size  | Class     |
| ----- | --------- |
| Small | `size-8`  |
| Large | `size-20` |

### Fallback Styling

```tsx
className = "text-2xl font-medium bg-orange-100 text-orange-600";
```

---

## Quick Reference

### Common Transitions

```tsx
transition-all duration-[400ms] ease-[cubic-bezier(1,-0.004,0.039,0.997)]
```

### Z-Index Scale

| Layer         | z-index |
| ------------- | ------- |
| Floating bars | `z-50`  |
| Modals        | `z-40`  |
| Dropdowns     | `z-30`  |

### Border Radius Scale

| Size   | Class        | Value |
| ------ | ------------ | ----- |
| Small  | `rounded-md` | 6px   |
| Medium | `rounded-lg` | 8px   |
| Large  | `rounded-xl` | 12px  |

---

## Component Reference

### Main Section Card Component

Location: Use for settings pages and configuration panels.

```tsx
import { MainSectionCard, FieldRow } from "@/components/ui/section-card";

<MainSectionCard title="Section Title" description="Section description">
  <FieldRow label="Field Label" description="Field description">
    <Input />
  </FieldRow>
</MainSectionCard>;
```

### Regular Card Component

Location: Use for dashboard widgets and data displays.

```tsx
import { MetricCard } from "@/components/ui/metric-card";

<MetricCard
  title="Total sign-ups"
  value={0}
  subtitle="All time"
  timestamp="Updated about 1h ago"
  actionLabel="View all users"
  actionHref="/users"
>
  {/* Chart content */}
</MetricCard>;
```
