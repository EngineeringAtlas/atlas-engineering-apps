# Engineering Tools

Single-file web app for **Atlas Manufacturing Corporation**: truck loading plans, quotation material summaries and door summaries in one workspace.

**Live app:** https://atlas-engineering-apps.vercel.app/

## Workspaces

| Workspace | What it does |
|---|---|
| **Truck plan** | Stacks panels onto trucks and produces the truck drawing, packing lists and cutting list. |
| **Quotation** | Builds the material summary: panels, bended materials, hardware and T-Runner accessories. |
| **Door summary** | Lists doors, groups them by size and type, and totals the door materials. |

All three share one **Project details** card.

## How to use

1. Pick a workspace in the header.
2. Fill in the tables. You can paste cells straight from Excel; click a column title or row number to select it.
3. Click **CREATE TRUCK PACKING**, **CREATE QUOTATION** or **CREATE DOOR SUMMARY**.
4. Print or save as PDF (**Print / Save PDF**, or **Save PDF** in the header to pick sections). Pages are US Letter.

## Saving your work

The app starts blank every time, so save a project file.

- **Save Project** (header): truck plan, quotation and door summary together, as `ProjectName.json`.
- **Save project** (inside a workspace): that workspace only.
- **Open**: loads any saved project file.

## Admin Tools

The gear icon opens a password-protected editor for the calculation settings (truck sizes, hardware per piece, round-ups, door materials). Settings are stored in the browser, not in project files. Ask the repository owner for access.

## Deployment

Static site hosted on Vercel. There is no build step: push `index.html` to the repository and Vercel publishes it.

Everything runs in the browser and no data is sent anywhere.

## Files

```
index.html   the complete app
README.md
```
