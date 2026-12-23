# Easy Excels MVP

A browser-based prototype for opening local Excel workbooks, editing worksheet
cells, reviewing data warnings, and creating simple grouped summaries.

## Run it

Open `index.html` in a modern browser. Excel import and export require an
internet connection to load the SheetJS browser library from its CDN. The sample
project is available immediately.

## MVP features

- Open `.xlsx`, `.xls`, `.xlsm`, and `.csv` files from the local device.
- Switch between workbook worksheet tabs.
- Edit cell values, add rows, and search across the current worksheet.
- See informational warnings when a column contains mixed data types.
- Group by one column and calculate a sum, average, or count for another.
- Export the edited table data to a new `.xlsx` workbook.

## Current scope

The MVP focuses on cell data. Export rebuilds the workbook from worksheet values
and headers, so original formatting, formulas, charts, and other advanced
workbook features are not preserved. Column types are inferred for warnings;
values are not blocked or automatically converted.
