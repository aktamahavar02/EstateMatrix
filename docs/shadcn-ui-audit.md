# NiveshGhar web UI audit

This is the baseline audit and proposed implementation order. The numbered items describe the UI before migration. Preserve the theme, map interactions, keyboard access and calculation logic.

## 1. High priority — noticeable UX improvements

| # | Existing UI | Recommended component | Goal |
|---|---|---|---|
| 1 | Floating mobile project preview | Drawer | Expand, swipe down to dismiss and keep the map usable |
| 2 | Custom full-screen mobile search | Sheet and Command | Manage focus, dismissal and result navigation |
| 3 | Custom area autocomplete | Combobox | Support keyboard suggestions and custom areas |
| 4 | Custom place autocomplete | Combobox | Make location selection consistent |
| 5 | Native visit status select | Select | Show colored statuses in the editor |
| 6 | Native saved status filter | Select | Match the editor and other filters |
| 7 | Native private notes textarea | Textarea and Field | Show character count and validation |
| 8 | Separate share link and copy button | Input Group | Integrate the copy action |
| 9 | Manual project photo swiping | Carousel | Improve touch and keyboard navigation |
| 10 | Custom map resize handle | Resizable | Standardize pointer and keyboard interaction |
| 11 | Immediate removal from Saved | Alert Dialog | Protect private notes and visit status from accidental deletion |

## 2. Medium priority — consistency and usability

| # | Existing UI | Recommended component |
|---|---|---|
| 12 | List/grid buttons | Toggle Group |
| 13 | Property type disclosure | Accordion |
| 14 | RERA project type disclosure | Accordion |
| 15 | Active filter chips | Badge and Button |
| 16 | Map layers panel | Collapsible |
| 17 | Price visualization radio buttons | Toggle Group |
| 18 | Cost calculator sections | Accordion |
| 19 | Down payment percentage or amount | Toggle Group |
| 20 | Down payment or available savings | Toggle Group |
| 21 | Loan presets | Toggle Group |
| 22 | Yearly EMI details | Collapsible |
| 23 | Quarterly filing buttons | Toggle Group |

## 3. Tables and data presentation

| # | UI | Recommended component |
|---|---|---|
| 24 | Property comparison | Table with consistent spacing and highlighting |
| 25 | Developer comparison | Table using the same comparison styles |
| 26 | EMI schedule | Table with aligned numeric values |
| 27 | Loan eligibility limits | Table |
| 28 | Unit booking grid | Tooltip and Popover for unit details |

## 4. Additional opportunities

29. Command for global keyboard search across projects, developers and locations
30. Kbd for shortcut hints
31. Hover Card for developer information
32. Breadcrumb for project and developer navigation
33. Context Menu for project and marker actions
34. Calendar for scheduling visits
35. Progress for form completion and loading
36. Button Group for map actions
37. Spinner for loading indicators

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
