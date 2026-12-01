---
name: responsive-ui-patterns
description: >-
  Use this skill whenever creating or modifying modals, dialogs, popups,
  contextual or overflow menus, side sheets, detail drawers, or mobile views in
  BuzMag-Client to enforce the Mobile Drawer-first UX standard without editing
  src/components/ui/**.
---

# Responsive UI & Mobile Drawer Patterns

On mobile viewports (`useIsMobile()` from `@/hooks/use-mobile`), `BuzMag-Client` **always prefers `@/components/ui/drawer`** (swipeable bottom drawer with `swipeDirection="down"` and `showSwipeHandle`) over centered modal `Dialog`, side `Sheet`, or cramped mobile popups/menus.

> **Never modify `src/components/ui/**`.** Compose existing primitives inside `src/components/<feature>/`.

## Pattern Selection Matrix

| Use Case | Desktop (`!isMobile`) | Mobile (`isMobile`) | Reference File |
| :--- | :--- | :--- | :--- |
| Form / Action Modal | `Dialog` (`@/components/ui/dialog`) | Bottom `Drawer` (`swipeDirection="down"`, `showSwipeHandle`) | `src/components/chat/chat-responsive-modal.tsx` |
| Detail / Info Panel | `Sheet` (`side="right"`) | Tall Bottom `Drawer` (`[--drawer-height:82dvh]` or `86dvh`) | `src/components/chat/chat-responsive-panel.tsx`, `src/components/files/file-details-sheet.tsx` |
| Additional / Context Menu | `DropdownMenu` / `Popover` / inline actions | Bottom `Drawer` action list | `src/components/chat/chat-mobile-message-drawer.tsx`, `src/components/shell/mobile-profile-drawer.tsx` |
| Brief Destructive Confirm | `AlertDialog` | `AlertDialog` (only allowed modal exception) | `src/components/files/file-delete-dialog.tsx` |

## Standard Mobile Drawer Layout Recipe
1. Use `useIsMobile()` (or pass `isMobile` prop from the feature container).
2. Configure `Drawer` with `swipeDirection="down"` and `showSwipeHandle`.
3. Keep inner scrollable regions constrained with `min-h-0 flex-1 overflow-y-auto` (or `<ScrollArea className="min-h-0 flex-1 overflow-hidden">`) so the drawer body scrolls smoothly without breaking swipe gestures.
4. Base UI (`base-nova`) `DrawerHeader` centers text on `swipe-axis="y"`. For left-aligned detail headers, pass:
   `className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left"`

## Keeping Complexity Low (`pnpm lint` Compliance)
- **Never duplicate form/body JSX** inside both desktop and mobile branches—extract shared `<FeatureContent />` and `<FeatureFooter variant="dialog" | "drawer" />` subcomponents.
- Keep each component file under `250` lines and each function under `100` lines with nesting depth `<= 3`.
- Always verify with `pnpm lint` after UI edits.
