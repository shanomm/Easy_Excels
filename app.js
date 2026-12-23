(() => {
  const sample = {
    name: 'Northstar renovation',
    sheets: [
      {
        name: '2024',
        rows: [
          ['Task', 'Owner', 'Category', 'Status', 'Budget', 'Actual', 'Hours'],
          ['Site survey', 'Maya Chen', 'Planning', 'Complete', 1200, 1180, 14],
          ['Electrical work', 'Jordan Lee', 'Build', 'In progress', 8600, 5200, 63],
          ['Cabinet install', 'Sam Rivera', 'Build', 'Not started', 5400, 'TBD', 0],
          ['Permits', 'Maya Chen', 'Planning', 'Complete', 950, 875, 8],
          ['Painting', 'Jordan Lee', 'Finish', 'Not started', 3100, 0, 0],
          ['Inspection', 'Sam Rivera', 'Finish', 'Scheduled', 700, 'pending', 4],
          ['Flooring', 'Jordan Lee', 'Build', 'In progress', 4900, 2300, 28],
        ],
      },
      {
        name: '2025',
        rows: [
          ['Task', 'Owner', 'Category', 'Status', 'Budget', 'Actual', 'Hours'],
          ['Design update', 'Maya Chen', 'Planning', 'Complete', 1800, 1750, 22],
          ['Roof repair', 'Sam Rivera', 'Build', 'In progress', 7200, 4100, 47],
          ['Landscaping', 'Jordan Lee', 'Finish', 'Not started', 2600, 0, 0],
          ['Final review', 'Maya Chen', 'Finish', 'Scheduled', 800, 'TBD', 3],
        ],
      },
    ],
  };

  const state = {
    workbook: null,
    fileName: '',
    sheetIndex: 0,
    search: '',
    summary: null,
    toastTimer: null,
  };

  const $ = (id) => document.getElementById(id);
  const dom = {
    title: $('project-title'),
    crumb: $('crumb-name'),
    subtitle: $('project-subtitle'),
    file: $('file-input'),
    export: $('export-button'),
    tabs: $('sheet-tabs'),
    table: $('data-table'),
    search: $('search-input'),
    group: $('group-column'),
    aggregate: $('aggregate-column'),
    fn: $('aggregate-function'),
    run: $('run-group'),
    clear: $('clear-group'),
    results: $('group-results'),
    empty: $('empty-state'),
    count: $('table-count'),
    rows: $('row-stat'),
    cols: $('column-stat'),
    warningStat: $('warning-stat'),
    warningCard: $('warning-card'),
    warningCount: $('warning-count'),
    warningList: $('warning-list'),
    toast: $('toast'),
  };

  function matrixToSheet(rows) {
    const maxColumns = Math.max(0, ...rows.map((row) => row.length));
    const rawHeaders = Array.from(
      { length: maxColumns },
      (_, index) => String(rows[0]?.[index] ?? '').trim() || `Column ${index + 1}`,
    );
    const seenHeaders = new Map();
    const headers = rawHeaders.map((header) => {
      const count = (seenHeaders.get(header) || 0) + 1;
      seenHeaders.set(header, count);
      return count === 1 ? header : `${header} (${count})`;
    });
    const dataRows = rows.slice(1).map((row) =>
      Array.from({ length: maxColumns }, (_, index) => row[index] ?? ''),
    );

    return { name: '', headers, rows: dataRows };
  }

  function setWorkbook(name, sheets) {
    state.fileName = name;
    state.workbook = {
      sheets: sheets.map((sheet) => ({
        ...matrixToSheet(sheet.rows),
        name: sheet.name,
      })),
    };
    state.sheetIndex = 0;
    state.search = '';
    state.summary = null;

    dom.title.textContent = name.replace(/\.(xlsx|xlsm|xls|csv)$/i, '');
    dom.crumb.textContent = 'Project data';
    dom.subtitle.textContent = `${state.workbook.sheets.length} worksheet${
      state.workbook.sheets.length === 1 ? '' : 's'
    } · Changes stay on this device until you export.`;
    dom.export.disabled = false;
    dom.search.value = '';

    render();
    toast('Project opened');
  }

  function currentSheet() {
    return state.workbook?.sheets[state.sheetIndex];
  }

  function escapeHtml(value) {
    const replacements = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };

    return String(value).replace(/[&<>"']/g, (character) => replacements[character]);
  }

  function valueType(value) {
    if (value === null || value === undefined || String(value).trim() === '') {
      return 'empty';
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      return 'number';
    }
    if (typeof value === 'boolean') {
      return 'boolean';
    }
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
      return 'date';
    }

    const text = String(value).trim();
    const isDate =
      /^\d{4}-\d{1,2}-\d{1,2}$/.test(text) ||
      /^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(text);
    if (isDate) {
      return 'date';
    }
    if (/^[-+]?\d+(\.\d+)?%?$/.test(text)) {
      return 'number';
    }
    return 'text';
  }

  function render() {
    if (!state.workbook) return;

    renderTabs();
    renderSelectors();
    renderTable();
    renderWarnings();
  }

  function renderTabs() {
    dom.tabs.innerHTML = state.workbook.sheets
      .map((sheet, index) => {
        const active = index === state.sheetIndex;
        return `<button class="sheet-tab ${active ? 'active' : ''}" role="tab"
          aria-selected="${active}" data-index="${index}">${escapeHtml(sheet.name)}</button>`;
      })
      .join('');

    dom.tabs.querySelectorAll('button').forEach((button) => {
      button.addEventListener('click', () => {
        state.sheetIndex = Number(button.dataset.index);
        state.summary = null;
        render();
      });
    });
  }

  function renderSelectors() {
    const sheet = currentSheet();
    const groupValue = dom.group.value;
    const aggregateValue = dom.aggregate.value;
    const options = sheet.headers
      .map((header, index) => `<option value="${index}">${escapeHtml(header)}</option>`)
      .join('');

    dom.group.innerHTML = `<option value="">Group by…</option>${options}`;
    dom.aggregate.innerHTML = `<option value="">Summarize…</option>${options}`;

    if ([...dom.group.options].some((option) => option.value === groupValue)) {
      dom.group.value = groupValue;
    }
    if ([...dom.aggregate.options].some((option) => option.value === aggregateValue)) {
      dom.aggregate.value = aggregateValue;
    }
  }

  function getFilteredRows(sheet) {
    const query = state.search.toLowerCase().trim();
    return sheet.rows
      .map((row, index) => ({ row, index }))
      .filter(({ row }) =>
        !query || row.some((value) => String(value).toLowerCase().includes(query)),
      );
  }

  function renderTable() {
    const sheet = currentSheet();
    const matches = getFilteredRows(sheet);
    const headerCells = sheet.headers
      .map((header) => `<th title="${escapeHtml(header)}">${escapeHtml(header)}</th>`)
      .join('');
    dom.table.querySelector('thead').innerHTML = `<tr><th class="row-number">#</th>${headerCells}</tr>`;

    dom.table.querySelector('tbody').innerHTML = matches
      .map(({ row, index }) => {
        const cells = sheet.headers
          .map((header, column) => {
            const value = escapeHtml(row[column] ?? '');
            return `<td><input aria-label="Row ${index + 1}, ${escapeHtml(header)}"
              data-row="${index}" data-col="${column}" value="${value}" /></td>`;
          })
          .join('');
        return `<tr><td class="row-number">${index + 1}</td>${cells}</tr>`;
      })
      .join('');

    dom.table.querySelectorAll('tbody input').forEach((input) => {
      input.addEventListener('change', (event) => {
        const { row, col } = event.target.dataset;
        currentSheet().rows[Number(row)][Number(col)] = event.target.value;
        renderWarnings();
        if (state.summary) renderSummary();
      });
    });

    dom.empty.hidden = matches.length > 0;
    dom.count.textContent = `Showing ${matches.length} of ${sheet.rows.length} rows`;
    dom.rows.textContent = sheet.rows.length;
    dom.cols.textContent = sheet.headers.length;
    if (state.summary) renderSummary();
  }

  function getWarnings(sheet) {
    const warnings = [];

    sheet.headers.forEach((header, column) => {
      const values = sheet.rows
        .map((row, index) => ({ value: row[column], row: index + 2 }))
        .map((item) => ({ ...item, type: valueType(item.value) }))
        .filter((item) => item.type !== 'empty');
      const types = [...new Set(values.map((item) => item.type))];

      if (types.length < 2) return;

      const counts = Object.fromEntries(
        types.map((type) => [type, values.filter((item) => item.type === type).length]),
      );
      const dominantType = [...types].sort((first, second) => counts[second] - counts[first])[0];
      const differingRows = values
        .filter((item) => item.type !== dominantType)
        .slice(0, 3)
        .map((item) => item.row);

      warnings.push({
        header,
        message: `Mixed data types: ${types.join(', ')}. Values in rows ${
          differingRows.join(', ')
        } differ from the most common type (${dominantType}).`,
      });
    });

    return warnings;
  }

  function renderWarnings() {
    const warnings = getWarnings(currentSheet());
    dom.warningStat.textContent = warnings.length;
    dom.warningCard.hidden = warnings.length === 0;
    dom.warningCount.textContent = `${warnings.length} ${
      warnings.length === 1 ? 'warning' : 'warnings'
    }`;
    dom.warningList.innerHTML = warnings
      .map(
        (warning) =>
          `<div class="warning-line"><strong>${escapeHtml(warning.header)}:</strong> ` +
          `${escapeHtml(warning.message)}</div>`,
      )
      .join('');
  }

  function calculateSummary(values, operation) {
    if (operation === 'count') {
      return values.filter((value) => String(value).trim() !== '').length;
    }

    const numbers = values.map(Number).filter(Number.isFinite);
    const total = numbers.reduce((sum, value) => sum + value, 0);
    if (operation === 'average') {
      return numbers.length ? total / numbers.length : 0;
    }
    return total;
  }

  function formatNumber(value) {
    return Number.isInteger(value) ? value : value.toFixed(2);
  }

  function renderSummary() {
    if (!state.summary) return;

    const sheet = currentSheet();
    const groupColumn = Number(state.summary.group);
    const valueColumn = Number(state.summary.aggregate);
    const groups = new Map();

    sheet.rows.forEach((row) => {
      const key = String(row[groupColumn] ?? '');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(row[valueColumn]);
    });

    const heading = `<strong class="group-chip">${escapeHtml(
      sheet.headers[groupColumn],
    )} → ${escapeHtml(sheet.headers[valueColumn])} (${escapeHtml(state.summary.fn)})</strong>`;
    const chips = [...groups]
      .map(([key, values]) => {
        const result = calculateSummary(values, state.summary.fn);
        const label = key || '(blank)';
        return `<span class="group-chip">${escapeHtml(label)} ` +
          `<strong>${formatNumber(result)}</strong></span>`;
      })
      .join('');

    dom.results.innerHTML = heading + chips;
    dom.results.hidden = false;
    dom.clear.hidden = false;
  }

  function toast(message) {
    dom.toast.textContent = message;
    dom.toast.classList.add('show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => dom.toast.classList.remove('show'), 2400);
  }

  dom.file.addEventListener('change', async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (!window.XLSX) {
      toast('Excel support could not load. Check your internet connection.');
      return;
    }

    try {
      const bytes = await file.arrayBuffer();
      const workbook = XLSX.read(bytes, { type: 'array', cellDates: true });
      const sheets = workbook.SheetNames.map((name) => ({
        name,
        rows: XLSX.utils.sheet_to_json(workbook.Sheets[name], {
          header: 1,
          defval: '',
          raw: true,
          blankrows: false,
        }),
      }));

      if (!sheets.length || !sheets.some((sheet) => sheet.rows.length)) {
        toast('No worksheet data found in this file.');
        return;
      }
      setWorkbook(file.name, sheets);
    } catch (error) {
      console.error(error);
      toast('Could not open this workbook. Try an .xlsx or .csv file.');
    } finally {
      event.target.value = '';
    }
  });

  $('add-row').addEventListener('click', () => {
    if (!currentSheet()) return;
    currentSheet().rows.push(Array(currentSheet().headers.length).fill(''));
    renderTable();
    toast('Blank row added');
  });

  dom.search.addEventListener('input', (event) => {
    state.search = event.target.value;
    renderTable();
  });

  dom.run.addEventListener('click', () => {
    if (!dom.group.value || !dom.aggregate.value) {
      toast('Choose a group and a column to summarize');
      return;
    }

    state.summary = {
      group: dom.group.value,
      aggregate: dom.aggregate.value,
      fn: dom.fn.value,
    };
    renderSummary();
  });

  dom.clear.addEventListener('click', () => {
    state.summary = null;
    dom.results.hidden = true;
    dom.clear.hidden = true;
  });

  dom.export.addEventListener('click', () => {
    if (!state.workbook) return;
    if (!window.XLSX) {
      toast('Excel support could not load. Check your internet connection.');
      return;
    }

    const workbook = XLSX.utils.book_new();
    state.workbook.sheets.forEach((sheet) => {
      const rows = [sheet.headers, ...sheet.rows];
      const worksheet = XLSX.utils.aoa_to_sheet(rows);
      XLSX.utils.book_append_sheet(workbook, worksheet, sheet.name.slice(0, 31) || 'Sheet');
    });

    const baseName = state.fileName.replace(/\.[^.]+$/, '') || 'easy-excels-project';
    XLSX.writeFile(workbook, `${baseName}-edited.xlsx`);
    toast('Edited workbook exported');
  });

  // The sample makes the interaction model available before users import a workbook.
  setWorkbook(sample.name, sample.sheets);
})();
