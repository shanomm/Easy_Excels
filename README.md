# Easy Excels MVP

A plain browser-based prototype with Excel and Easy modes for local workbook
editing and formula-free queries.

## Run it

Open `index.html` in a modern browser. Excel import and export require an
internet connection to load the SheetJS browser library from its CDN. The sample
project is available immediately.

## MVP features

- Open `.xlsx`, `.xls`, `.xlsm`, and `.csv` files from the local device.
- Switch between workbook worksheet tabs.
- Switch between Excel mode and Easy mode.
- Choose whether the first worksheet row is a table title or column headers.
- Edit cell values in Excel mode.
- Filter worksheet rows and view grouped summaries in Easy mode.
- See mixed-type warning highlights directly on worksheet cells, including
  recognition of valid Thai Buddhist Era date ranges in `D/M/YYYY - D/M/YYYY`
  format.
- Group by one column and calculate a sum, average, or count for another.
- Export the edited table data to a new `.xlsx` workbook.

## Current scope

The MVP focuses on cell data. Export rebuilds the workbook from worksheet values
and headers, so original formatting, formulas, charts, and other advanced
workbook features are not preserved. Column types are inferred for warnings;
values are not blocked or automatically converted.

## Keyboard shortcuts

- `Ctrl+O`: open a workbook.
- `Ctrl+S`: export the edited workbook.
- `Alt+1` / `Alt+2`: switch to Excel / Easy mode.
- `Ctrl+Enter`: run the Easy mode query.
- `Left` / `Right`: move between worksheet tabs when a tab is focused.
