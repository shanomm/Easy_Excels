(() => {
  const sample = {
    name: 'Northstar renovation',
    sheets: [
      {
        name: '2024',
        rows: [
          ['Northstar renovation · 2024'],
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
          ['Northstar renovation · 2025'],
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
    titleRowEnabled: false,
    sheetIndex: 0,
    mode: 'excel',
    search: '',
    toastTimer: null,
  };

  const $ = (id) => document.getElementById(id);
  const dom = {
    title: $('project-title'),
    file: $('file-input'),
    titleRowToggle: $('title-row-toggle'),
    export: $('export-button'),
    excelMode: $('excel-mode'),
    easyMode: $('easy-mode'),
    excelPanel: $('excel-panel'),
    easyPanel: $('easy-panel'),
    tabs: $('sheet-tabs'),
    table: $('data-table'),
    outputTable: $('output-table'),
    search: $('search-input'),
    group: $('group-column'),
    aggregate: $('aggregate-column'),
    fn: $('aggregate-function'),
    queryForm: $('query-form'),
    count: $('table-count'),
    outputCount: $('output-count'),
    toast: $('toast'),
  };

  function matrixToSheet(rows, hasTitleRow) {
    const columnCount = Math.max(0, ...rows.map((row) => row.length));
    const headerRowIndex = hasTitleRow ? 1 : 0;
    const sourceHeaders = Array.from(
      { length: columnCount },
      (_, index) =>
        String(rows[headerRowIndex]?.[index] ?? '').trim() || `Column ${index + 1}`,
    );
    const usedHeaders = new Map();
    const headers = sourceHeaders.map((header) => {
      const count = (usedHeaders.get(header) || 0) + 1;
      usedHeaders.set(header, count);
      return count === 1 ? header : `${header} (${count})`;
    });
    const title = hasTitleRow
      ? (rows[0] || []).map((value) => String(value ?? '').trim()).filter(Boolean).join(' ')
      : '';
    const dataStart = hasTitleRow ? 2 : 1;
    const data = rows.slice(dataStart).map((row) =>
      Array.from({ length: columnCount }, (_, index) => row[index] ?? ''),
    );

    return { name: '', title, hasTitleRow, headers, rows: data };
  }

  function setWorkbook(name, sheets, hasTitleRow = false) {
    state.fileName = name;
    state.titleRowEnabled = hasTitleRow;
    state.workbook = {
      sheets: sheets.map((sheet) => ({
        ...matrixToSheet(sheet.rows, hasTitleRow),
        name: sheet.name,
        sourceRows: sheet.rows.map((row) => [...row]),
      })),
    };
    state.sheetIndex = 0;
    state.search = '';

    dom.export.disabled = false;
    dom.search.value = '';
    render();
    toast('Workbook opened');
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
    if (typeof value === 'number' && Number.isFinite(value)) return 'number';
    if (typeof value === 'boolean') return 'boolean';
    if (value instanceof Date && !Number.isNaN(value.getTime())) return 'date';

    const text = String(value).trim();
    if (isThaiDateRange(text)) return 'date range';
    if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(text)) return 'date';
    if (/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(text)) return 'date';
    if (/^[-+]?\d+(\.\d+)?%?$/.test(text)) return 'number';
    return 'text';
  }

  function makeUtcDate(day, month, buddhistYear) {
    const gregorianYear = buddhistYear - 543;
    const date = new Date(0);
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCFullYear(gregorianYear, month - 1, day);

    const isValid =
      gregorianYear > 0 &&
      date.getUTCFullYear() === gregorianYear &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day;

    return isValid ? date : null;
  }

  function isThaiDateRange(value) {
    const match = value.match(
      /^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*-\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/,
    );
    if (!match) return false;

    const [, startDay, startMonth, startYear, endDay, endMonth, endYear] = match;
    const start = makeUtcDate(Number(startDay), Number(startMonth), Number(startYear));
    const end = makeUtcDate(Number(endDay), Number(endMonth), Number(endYear));

    return Boolean(start && end && start <= end);
  }

  function render() {
    if (!state.workbook) return;
    const fileTitle = state.fileName.replace(/\.(xlsx|xlsm|xls|csv)$/i, '');
    dom.title.textContent =
      state.titleRowEnabled && currentSheet().title ? currentSheet().title : fileTitle;
    renderTabs();
    renderSelectors();
    renderExcelTable();
    renderWarnings();
    renderEasyOutput();
  }

  function setMode(mode) {
    state.mode = mode;
    const showingExcel = mode === 'excel';
    dom.excelMode.setAttribute('aria-pressed', String(showingExcel));
    dom.easyMode.setAttribute('aria-pressed', String(!showingExcel));
    dom.excelPanel.hidden = !showingExcel;
    dom.easyPanel.hidden = showingExcel;
  }

  function renderTabs() {
    dom.tabs.innerHTML = state.workbook.sheets
      .map((sheet, index) => {
        const selected = index === state.sheetIndex;
        return `<button class="sheet-tab ${selected ? 'active' : ''}" role="tab"
          aria-selected="${selected}" aria-keyshortcuts="ArrowLeft ArrowRight"
          tabindex="${selected ? '0' : '-1'}" data-index="${index}">${escapeHtml(
            sheet.name,
          )}</button>`;
      })
      .join('');

    dom.tabs.querySelectorAll('button').forEach((button) => {
      button.addEventListener('click', () => {
        state.sheetIndex = Number(button.dataset.index);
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

    dom.group.innerHTML = `<option value="">No grouping</option>${options}`;
    dom.aggregate.innerHTML = `<option value="">Choose a column</option>${options}`;
    dom.group.value = groupValue;
    dom.aggregate.value = aggregateValue;
  }

  function getFilteredRows(sheet) {
    const query = state.search.toLowerCase().trim();
    return sheet.rows
      .map((row, index) => ({ row, index }))
      .filter(({ row }) =>
        !query || row.some((value) => String(value).toLowerCase().includes(query)),
      );
  }

  function renderExcelTable() {
    const sheet = currentSheet();
    const headerCells = sheet.headers
      .map((header) => `<th>${escapeHtml(header)}</th>`)
      .join('');
    dom.table.querySelector('thead').innerHTML = `<tr>${headerCells}</tr>`;
    dom.table.querySelector('tbody').innerHTML = sheet.rows
      .map((row, rowIndex) => {
        const cells = sheet.headers
          .map((header, columnIndex) => {
            const value = escapeHtml(row[columnIndex] ?? '');
            return `<td><input aria-label="Row ${rowIndex + 1}, ${escapeHtml(header)}"
              data-row="${rowIndex}" data-col="${columnIndex}" value="${value}" /></td>`;
          })
          .join('');
        return `<tr>${cells}</tr>`;
      })
      .join('');

    dom.table.querySelectorAll('tbody input').forEach((input) => {
      input.addEventListener('change', (event) => {
        const { row, col } = event.target.dataset;
        const sheet = currentSheet();
        const rowIndex = Number(row);
        const columnIndex = Number(col);
        const sourceRowIndex = rowIndex + (sheet.hasTitleRow ? 2 : 1);
        sheet.rows[rowIndex][columnIndex] = event.target.value;
        sheet.sourceRows[sourceRowIndex][columnIndex] = event.target.value;
        renderWarnings();
        renderEasyOutput();
      });
    });

    dom.count.textContent = `${sheet.rows.length} rows · ${sheet.headers.length} columns`;
  }

  function getWarningCells(sheet) {
    const warningCells = new Set();
    sheet.headers.forEach((header, column) => {
      const values = sheet.rows
        .map((row, index) => ({ value: row[column], rowIndex: index }))
        .map((item) => ({ ...item, type: valueType(item.value) }))
        .filter((item) => item.type !== 'empty');

      const compatibleType = (type) => (type === 'date range' ? 'date' : type);
      const types = [...new Set(values.map((item) => compatibleType(item.type)))];
      if (types.length < 2) return;

      const counts = Object.fromEntries(
        types.map((type) => [
          type,
          values.filter((item) => compatibleType(item.type) === type).length,
        ]),
      );
      const commonType = [...types].sort((a, b) => counts[b] - counts[a])[0];
      values
        .filter((item) => compatibleType(item.type) !== commonType)
        .forEach((item) => warningCells.add(`${item.rowIndex}:${column}`));
    });

    return warningCells;
  }

  function renderWarnings() {
    const warningCells = getWarningCells(currentSheet());
    dom.table.querySelectorAll('tbody input').forEach((input) => {
      const { row, col } = input.dataset;
      const isWarning = warningCells.has(`${row}:${col}`);
      input.classList.toggle('warning-cell', isWarning);
      input.title = isWarning ? 'This value has a different data type from most values in this column.' : '';
      input.setAttribute('aria-invalid', String(isWarning));
    });
  }

  function calculateSummary(values, operation) {
    if (operation === 'count') {
      return values.filter((value) => String(value).trim() !== '').length;
    }

    const numbers = values
      .filter((value) => String(value).trim() !== '')
      .map(Number)
      .filter(Number.isFinite);
    const sum = numbers.reduce((total, value) => total + value, 0);
    if (operation === 'average') return numbers.length ? sum / numbers.length : 0;
    return sum;
  }

  function formatNumber(value) {
    return Number.isInteger(value) ? value : value.toFixed(2);
  }

  function renderEasyOutput() {
    const sheet = currentSheet();
    const rows = getFilteredRows(sheet);
    const groupColumn = dom.group.value;
    const valueColumn = dom.aggregate.value;
    const hasSummary = groupColumn !== '' && valueColumn !== '';

    if (hasSummary) {
      const groups = new Map();
      rows.forEach(({ row }) => {
        const key = String(row[Number(groupColumn)] ?? '') || '(blank)';
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(row[Number(valueColumn)]);
      });

      const body = [...groups]
        .map(([key, values]) => {
          const result = calculateSummary(values, dom.fn.value);
          return `<tr><td>${escapeHtml(key)}</td><td>${formatNumber(result)}</td></tr>`;
        })
        .join('');
      dom.outputTable.innerHTML = `<thead><tr><th>${escapeHtml(
        sheet.headers[Number(groupColumn)],
      )}</th><th>${escapeHtml(dom.fn.options[dom.fn.selectedIndex].text)} ${escapeHtml(
        sheet.headers[Number(valueColumn)],
      )}</th></tr></thead><tbody>${body}</tbody>`;
      dom.outputCount.textContent = `${groups.size} groups · ${rows.length} matching rows`;
      return;
    }

    const headers = sheet.headers.map((header) => `<th>${escapeHtml(header)}</th>`).join('');
    const body = rows
      .map(({ row }) => `<tr>${row.map((value) => `<td>${escapeHtml(value)}</td>`).join('')}</tr>`)
      .join('');
    dom.outputTable.innerHTML = `<thead><tr>${headers}</tr></thead><tbody>${body}</tbody>`;
    dom.outputCount.textContent = `${rows.length} matching rows`;
  }

  function toast(message) {
    dom.toast.textContent = message;
    dom.toast.classList.add('show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => dom.toast.classList.remove('show'), 2000);
  }

  dom.excelMode.addEventListener('click', () => setMode('excel'));
  dom.easyMode.addEventListener('click', () => setMode('easy'));

  dom.tabs.addEventListener('keydown', (event) => {
    const activeTab = event.target.closest('.sheet-tab');
    if (!activeTab || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;

    event.preventDefault();
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    const sheetCount = state.workbook.sheets.length;
    state.sheetIndex = (state.sheetIndex + direction + sheetCount) % sheetCount;
    render();
    dom.tabs.querySelector(`[data-index="${state.sheetIndex}"]`)?.focus();
  });

  document.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const commandKey = event.ctrlKey || event.metaKey;

    if (commandKey && key === 'o') {
      event.preventDefault();
      dom.file.click();
    } else if (commandKey && key === 's') {
      event.preventDefault();
      dom.export.click();
    } else if (event.altKey && key === '1') {
      event.preventDefault();
      setMode('excel');
    } else if (event.altKey && key === '2') {
      event.preventDefault();
      setMode('easy');
    } else if (commandKey && key === 'enter' && state.mode === 'easy') {
      event.preventDefault();
      dom.queryForm.requestSubmit();
    }
  });

  dom.titleRowToggle.addEventListener('change', () => {
    if (!state.workbook) return;

    state.titleRowEnabled = dom.titleRowToggle.checked;
    state.workbook.sheets = state.workbook.sheets.map((sheet) => ({
      ...matrixToSheet(sheet.sourceRows, state.titleRowEnabled),
      name: sheet.name,
      sourceRows: sheet.sourceRows,
    }));
    render();
    toast('Table reloaded');
  });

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
        toast('No worksheet data found.');
        return;
      }
      setWorkbook(file.name, sheets, dom.titleRowToggle.checked);
    } catch (error) {
      console.error(error);
      toast('Could not open this workbook.');
    } finally {
      event.target.value = '';
    }
  });

  dom.search.addEventListener('input', (event) => {
    state.search = event.target.value;
    renderEasyOutput();
  });

  dom.queryForm.addEventListener('submit', (event) => {
    event.preventDefault();
    renderEasyOutput();
  });

  dom.group.addEventListener('change', renderEasyOutput);
  dom.aggregate.addEventListener('change', renderEasyOutput);
  dom.fn.addEventListener('change', renderEasyOutput);

  dom.export.addEventListener('click', () => {
    if (!state.workbook || !window.XLSX) return;

    const workbook = XLSX.utils.book_new();
    state.workbook.sheets.forEach((sheet) => {
      const titleRows = sheet.hasTitleRow ? [[sheet.title]] : [];
      const worksheet = XLSX.utils.aoa_to_sheet([
        ...titleRows,
        sheet.headers,
        ...sheet.rows,
      ]);
      XLSX.utils.book_append_sheet(workbook, worksheet, sheet.name.slice(0, 31) || 'Sheet');
    });
    const baseName = state.fileName.replace(/\.[^.]+$/, '') || 'easy-excels-project';
    XLSX.writeFile(workbook, `${baseName}-edited.xlsx`);
  });

  setMode('excel');
  setWorkbook(sample.name, sample.sheets, dom.titleRowToggle.checked);
})();
