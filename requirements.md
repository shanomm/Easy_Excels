# Easy Excels — v1 Requirements

## Purpose
Easy Excels is a browser-based app for people who use Excel project data and
want a simple way to view, edit, and summarize it without writing formulas.

## Functional requirements

1. The app must let users open an Excel workbook stored on their local device.
2. The app must treat each opened workbook as a project.
3. The app must support workbooks with multiple worksheets and let users select
   a worksheet to view and edit.
4. The app must display worksheet data in an editable spreadsheet interface.
5. The app must display warnings when values do not match an inferred column
   type or when a column contains mixed data types. Warnings must not block
   editing.
6. The app must provide a simple, formula-free interface for querying,
   filtering, grouping, and aggregating worksheet data.
7. The app must let users export or save their edited workbook as an Excel file.

## Product constraints

- Version 1 prioritizes working with cell data over preserving advanced Excel features.
- Grouping and aggregation may not match every user's workflow; improve these behaviors based on customer feedback.
- Type and mixed-data warnings are informational in version 1.

## Out of scope for version 1

- Preserving advanced workbook features such as charts, macros, and complex formatting.
- Job-specific workflows or templates.
