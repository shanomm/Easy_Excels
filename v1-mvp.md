# Easy Excels — V1 MVP Requirements

## Product goal

Provide a simple browser-based workspace for viewing, editing, and summarizing
project data stored in local spreadsheet files. Users should not need to write
formulas.

## Target users

People who use Excel to manage project data and want a straightforward way to
inspect, edit, search, and summarize it.

## Functional requirements

### Workbook access

1. The webpage must provide a sample project when it opens.
2. Users must be able to open a local `.xlsx`, `.xls`, `.xlsm`, or `.csv` file.
3. The app must treat each opened file as a project.
4. The app must display each worksheet as a selectable tab.

### Worksheet editing and search

5. The app must display the selected worksheet as an editable table.
6. Users must be able to edit cell values and add blank rows.
7. Users must be able to search values in the selected worksheet.
8. The app must display the number of data rows and columns in the selected
   worksheet.

### Data warnings

9. The app must infer basic data types from cell values.
10. The app must show an informational warning when a column contains multiple
    inferred data types.
11. Warnings must not prevent users from editing values or exporting the file.
12. The app must not automatically convert or correct cell values.

### Data summaries

13. Users must be able to group rows by one selected column.
14. Users must be able to summarize a second selected column using sum, average,
    or count.
15. Users must be able to clear the displayed summary.

### Export

16. Users must be able to export the edited worksheet data as a new `.xlsx`
    workbook.
17. The exported workbook must include the workbook's worksheets, column
    headers, and edited cell values.

## Product constraints

- Workbook processing happens in the browser. The app does not upload workbook
  contents to a server.
- Excel import and export depend on the SheetJS library loaded from its CDN and
  therefore require an internet connection.
- Export rebuilds worksheets from cell values and headers. It does not preserve
  original formatting, formulas, charts, macros, or other advanced Excel
  features.
- Type warnings and grouping behavior are basic in this version and can be
  refined using customer feedback.

## Out of scope

- User accounts, cloud storage, and multi-user collaboration.
- Job-specific templates or workflows.
- Formula editing and preservation of advanced Excel features.
- Automatic data correction or blocking validation.
