# Easy Excels — v1 Requirements

## Purpose
Easy Excels is a browser-based app for people who use Excel project data and
want a simple way to view, edit, and summarize it without writing formulas.

## Functional requirements

1. The app must let users open an Excel workbook stored on their local device.
2. The app must treat each opened workbook as a project.
3. The app must provide a checked-by-default **First row has title** checkbox
   for workbook import.
4. When selected, the app must use the first row of each worksheet as its table
   title and the next row as its column headers.
5. When cleared, the app must use the file name as the table title and the first
   row of each worksheet as its column headers.
6. Changing the checkbox must immediately reload the currently opened workbook
   using the selected row interpretation.
7. The webpage must provide a switch between **Excel** mode and **Easy** mode.
8. In **Excel** mode, the app must display the selected worksheet in a
   spreadsheet layout similar to Excel.
9. In **Easy** mode, the app must display query selections and their output
   table.
10. The app must support workbooks with multiple worksheets and let users select
   a worksheet to view and edit.
11. The app must display worksheet data in an editable spreadsheet interface.
12. The app must highlight cells whose values differ from the most common
   inferred data type in their column. Single dates and date ranges are
   compatible types for this check. It must recognize valid Thai Buddhist Era
   date ranges in `D/M/YYYY - D/M/YYYY` format as the **date range** type.
   Highlighting must not block editing.
13. The app must provide a simple, formula-free interface for querying,
   filtering, grouping, and aggregating worksheet data.
14. The app must let users export or save their edited workbook as an Excel
    file.

## Product constraints

- Version 1 prioritizes working with cell data over preserving advanced Excel features.
- Grouping and aggregation may not match every user's workflow; improve these behaviors based on customer feedback.
- Type and mixed-data warnings are informational in version 1.

## Keyboard shortcuts

- `Ctrl+O` opens a workbook and `Ctrl+S` exports the edited workbook.
- `Alt+1` switches to Excel mode and `Alt+2` switches to Easy mode.
- `Ctrl+Enter` runs a query in Easy mode.
- Left and right arrow keys switch worksheet tabs when a tab is focused.

## Out of scope for version 1

- Preserving advanced workbook features such as charts, macros, and complex formatting.
- Job-specific workflows or templates.
