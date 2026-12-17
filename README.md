# Atlas Engineering Tools

A single-file engineering web application for preparing panel loading plans, material takeoffs, door summaries, panel-combination schedules, and area summaries.

**Live app:** https://atlas-engineering-apps.vercel.app/

## Workspaces

| Workspace | Purpose |
|---|---|
| **Truck Plan** | Organizes panels into truck loads and generates truck loading layouts, packing lists, and cutting lists. |
| **Material Summary** | Calculates panel, bended-material, hardware, and T-Runner accessory requirements. |
| **Door Summary** | Groups door information by opening size and door type, and prepares the related door-material summary. |
| **Combine Panels** | Calculates panel-length combinations for production and generates a Combine Panels Summary and Production Order. Includes an optional Same Length grouping preference. |
| **Area Summary** | Organizes room areas by wall, ceiling, roof, and slab, with thickness-based visual identification and area totals. |

The workspaces use shared **Project details**, so customer, project, location, and date information can be reused across reports.

## Getting started

1. Open the application and choose a workspace from the navigation.
2. Complete the shared Project details and enter the required information in the selected workspace.
3. Use the available row controls to add, clear, or delete rows as needed.
4. You can paste tabular data directly from Excel. Click a column heading to select a column or a row number to select a row where supported.
5. Use the workspace's **Create** button to generate its results.
6. Review the generated output, then print or save it as a PDF.

## Saving and opening projects

Use the project controls to keep your work:

- **Save Project** in the header saves the project data across the workspaces in one JSON file.
- Each workspace also has its own **Save project** option for saving that workspace's data separately.
- **Open** in the header loads a previously saved project file. Individual workspaces also provide their own Open control where applicable.
- Project files are JSON files. Keep a backup of important project files.

The application also retains working data in the browser where supported. Browser data can be cleared, so use project files for dependable backups and transfer between devices.

## PDF and printing

Use **Save PDF** in the header to choose which generated report sections to include.

Available sections include:

- Truck Packing List
- Material Summary
- Door Summary
- Cutting List
- Truck Plan
- Combine Panels Summary
- Production Order
- Area Summary

You can create one combined multi-page PDF or save separate PDFs by workspace/section group. Individual report views also provide print or PDF controls where available. Printing is handled by the browser, so choose **Save as PDF** in the print dialog when you want a PDF file.

Check the print preview and paper settings before saving.

## Admin Tools

Open **Admin Tools** using the gear icon in the header. Access is password-protected.

The settings editor provides configurable calculation values for supported modules, including truck-plan settings, Material Summary values (such as bended sizes, hardware quantities, and rounding allowances), and Door Summary material quantities.

Admin settings are stored in the browser and are separate from project JSON files. Changing browser data or using another browser/device may mean the settings need to be configured again. Keep access credentials private and request access from the tool administrator if needed.

## Display

- Supports light and dark themes.
- Uses a responsive layout for desktop and mobile screens.
- The website footer identifies the tool as intended for Atlas Manufacturing Corporation employees and credits its creator.
- The footer is hidden when printing reports.

## Use and attribution

**FOR ATLAS MANUFACTURING CORPORATION EMPLOYEES ONLY — NOT FOR PUBLIC DISTRIBUTION**

© 2026 Created and Developed by **Ezekiel Cunanan**.

This application is an internal-use engineering tool. Its presence or branding should not be interpreted as a statement that it is a publicly released product.
