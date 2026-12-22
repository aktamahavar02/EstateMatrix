# NiveshGhar web UI audit

This is the baseline audit and proposed implementation order. The numbered items describe the UI before migration. Preserve the theme, map interactions, keyboard access and calculation logic.

## 1. High priority — noticeable UX improvements

| # | Existing UI | Recommended component | Goal | Status |
|---|---|---|---|---|
| 1 | Floating mobile project preview | Drawer | Expand, swipe down to dismiss and keep the map usable | Done |
| 2 | Custom full-screen mobile search | Sheet and Command | Manage focus, dismissal and result navigation | Done |
| 3 | Custom area autocomplete | Combobox | Support keyboard suggestions and custom areas | Done |
| 4 | Custom place autocomplete | Combobox | Make location selection consistent | Done |
| 5 | Native visit status select | Select | Show colored statuses in the editor | Done |
| 6 | Native saved status filter | Select | Match the editor and other filters | Done |
| 7 | Native private notes textarea | Textarea and Field | Show character count and validation | Done |
| 8 | Separate share link and copy button | Input Group | Integrate the copy action | Done |
| 9 | Manual project photo swiping | Carousel | Improve touch and keyboard navigation | Done |
| 10 | Custom map resize handle | Resizable | Standardize pointer and keyboard interaction | Done |
| 11 | Immediate removal from Saved | Alert Dialog | Protect private notes and visit status from accidental deletion | Done |

## 2. Medium priority — consistency and usability

| # | Existing UI | Recommended component | Status |
|---|---|---|---|
| 12 | List/grid buttons | Toggle Group | Done |
| 13 | Property type disclosure | Accordion | Done |
| 14 | RERA project type disclosure | Accordion | Done |
| 15 | Active filter chips | Badge and Button | Done |
| 16 | Map layers panel | Collapsible | Done |
| 17 | Price visualization radio buttons | Toggle Group | Done |
| 18 | Cost calculator sections | Accordion | Done |
| 19 | Down payment percentage or amount | Toggle Group | Done |
| 20 | Down payment or available savings | Toggle Group | Done |
| 21 | Loan presets | Toggle Group | Done |
| 22 | Yearly EMI details | Collapsible | Done |
| 23 | Quarterly filing buttons | Toggle Group | Done |

## 3. Tables and data presentation

| # | UI | Recommended component | Status |
|---|---|---|---|
| 24 | Property comparison | Table with consistent spacing and highlighting | Done |
| 25 | Developer comparison | Table using the same comparison styles | Done |
| 26 | EMI schedule | Table with aligned numeric values | Done |
| 27 | Loan eligibility limits | Table | Done |
| 28 | Unit booking grid | Tooltip and Popover for unit details | Done |

## 4. Additional opportunities

| # | Opportunity | Status |
|---|---|---|
| 29 | Command for global keyboard search across projects, developers and locations | Pending |
| 30 | Kbd for shortcut hints | Pending |
| 31 | Hover Card for developer information | Pending |
| 32 | Breadcrumb for project and developer navigation | Pending |
| 33 | Context Menu for project and marker actions | Pending |
| 34 | Calendar for scheduling visits | Pending |
| 35 | Progress for form completion and loading | Pending |
| 36 | Button Group for map actions | Pending |
| 37 | Spinner for loading indicators | Pending |

## 5. Keep custom

Keep map markers, clustering, heatmaps, unit grid layout, property cards, construction timelines, desktop map preview positioning and EMI business logic specific to NiveshGhar.

## 6. Already in use

Buttons, badges, cards, dialogs, dropdown menus, charts, progress bars, sliders, checkboxes, tabs, tooltips, skeletons, empty states, notifications and most property filter controls already use shared shadcn components.

## Suggested phases

| Phase | Items | Focus |
|---|---|---|
| 1 | 5–8, 11–15 | Forms and consistency |
| 2 | 1–4, 9–10 | Mobile and map interactions |
| 3 | 16–23 | Controls and calculator |
| 4 | 24–28 | Data presentation |
| 5 | 29–37 | Additional features |
