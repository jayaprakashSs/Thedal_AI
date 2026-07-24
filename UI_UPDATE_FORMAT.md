# UI Update Format For This Project

This project uses **Next.js App Router**, so we do **not** use a root `App.jsx`.

Use these files instead:

- Login page: `src/app/auth/page.tsx`
- Workspace/chat page: `src/app/workspace/page.tsx`
- Global styling: `src/app/globals.css`
- Shared chat UI: `src/components/chat/*`
- Shared workspace UI: `src/components/workspace/*`
- Main AI panel shell: `src/components/AIChatPanel.tsx`

## The Format You Want

When you ask me to improve UI in this project, I will follow this clear format:

### 1. Open the correct file

Example:

- Open `src/app/auth/page.tsx`
- Open `src/app/workspace/page.tsx`
- Open `src/app/globals.css`

### 2. Analyze the existing UI

I will give a short analysis like this:

- Current layout
- What looks good
- What feels weak
- What should change

Example:

- The auth page already has a split layout and glass card
- The visual style is clean but too generic
- The page needs stronger brand identity, motion, and better spacing
- The form actions need more premium buttons and better focus states

### 3. State the update requirement clearly

Example:

- Add a stronger hero section
- Improve the login card styling
- Add a more premium primary button
- Improve background effects
- Add subtle animation

### 4. Update the file directly

I will then edit the actual project file, not just describe it.

Example:

- Update `src/app/auth/page.tsx`
- Update `src/components/chat/WelcomeScreen.tsx`
- Update `src/app/globals.css`

### 5. Show the result clearly

I will summarize like this:

- File updated
- What changed
- What the UI now does better

## Example Request Format

Use this style when giving me work:

```text
Open src/app/auth/page.tsx
Analyze the current UI
Improve the layout
Add a better button
Add motion
Then update the file directly
```

## Example For A Button Update In This Project

Since this project does not use `App.jsx`, here is the correct kind of example for this codebase.

### Example target

File:

- `src/app/auth/page.tsx`

Requirement:

- Add a stronger login button
- Make it more premium
- Add glow, hover, and loading state polish

### Example button JSX

```tsx
<button
  type="submit"
  disabled={loading}
  className="group relative w-full overflow-hidden rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-500 to-blue-500 px-4 py-3 text-sm font-semibold text-slate-950 shadow-[0_12px_40px_rgba(77,163,255,0.35)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_48px_rgba(77,163,255,0.45)] disabled:cursor-not-allowed disabled:opacity-60"
>
  <span className="absolute inset-0 bg-white/10 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
  <span className="relative z-10 flex items-center justify-center gap-2">
    {loading ? 'Signing in...' : 'Access Workspace'}
  </span>
</button>
```

## Example Full Workflow

### Example prompt

```text
Open src/app/workspace/page.tsx
Analyze the current layout
Improve the chat area
Add better buttons
Add cleaner panel styling
Then update the file directly
```

### My response format

```text
1. Opened:
   - src/app/workspace/page.tsx
   - src/components/AIChatPanel.tsx
   - src/app/globals.css

2. Analysis:
   - The layout is functional
   - The panel hierarchy is too flat
   - The input area needs stronger focus and better visual weight

3. Requirements applied:
   - Improved background depth
   - Upgraded buttons
   - Refined panel borders and spacing
   - Added motion polish

4. Updated files:
   - src/app/workspace/page.tsx
   - src/components/AIChatPanel.tsx
   - src/app/globals.css
```

## Important Note

If you say `update App.jsx`, I will map that to the correct file in this repo:

- login screen -> `src/app/auth/page.tsx`
- home redirect/root -> `src/app/page.tsx`
- workspace/chat screen -> `src/app/workspace/page.tsx`

## Best Way To Ask Me Next Time

Use one of these:

```text
Open src/app/auth/page.tsx and improve the button design
```

```text
Open src/app/workspace/page.tsx and make the chat UI more professional
```

```text
Open src/app/globals.css and improve the visual system for the whole app
```
