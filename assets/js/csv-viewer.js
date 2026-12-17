const state = {
    rows: [],
    header: [],
    bodyRows: [],
    filteredRows: [],
    sortColumn: null,
    sortDirection: 'asc',
    query: ''
};

const SAMPLE_CSV = [
    'name,city,role,score',
    'Ada Lovelace,London,Engineer,98',
    'Linus Torvalds,Helsinki,Maintainer,95',
    'Grace Hopper,New York,Admiral,99',
    'Margaret Hamilton,Boston,Engineer,97',
    'Alan Turing,London,Researcher,96'
].join('\n');

function detectDelimiter(text) {
    const candidates = [',', ';', '\t', '|'];
    const sampleLines = text.split(/\r?\n/).slice(0, 10).join('\n');
    let best = ',';
    let bestCount = 0;

    candidates.forEach((delimiter) => {
        let count = 0;
        let inQuotes = false;

        for (let i = 0; i < sampleLines.length; i++) {
            const char = sampleLines[i];

            if (char === '"') {
                if (inQuotes && sampleLines[i + 1] === '"') {
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (char === delimiter && !inQuotes) {
                count++;
            }
        }

        if (count > bestCount) {
            bestCount = count;
            best = delimiter;
        }
    });

    return best;
}

function parseCsv(text, delimiter) {
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;
    let fieldStarted = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];

        if (inQuotes) {
            if (char === '"') {
                if (text[i + 1] === '"') {
                    field += '"';
                    i++;
                } else {
                    inQuotes = false;
                }
            } else {
                field += char;
            }
            continue;
        }

        if (char === '"' && !fieldStarted) {
            inQuotes = true;
            fieldStarted = true;
        } else if (char === delimiter) {
            row.push(field);
            field = '';
            fieldStarted = false;
        } else if (char === '\r' || char === '\n') {
            if (char === '\r' && text[i + 1] === '\n') {
                i++;
            }
            row.push(field);
            field = '';
            fieldStarted = false;
            rows.push(row);
            row = [];
        } else {
            field += char;
            fieldStarted = true;
        }
    }

    if (inQuotes) {
        throw new Error('Invalid CSV: an opening quote is never closed.');
    }

    if (field !== '' || fieldStarted || row.length > 0) {
        row.push(field);
        rows.push(row);
    }

    // Drop completely empty trailing or blank lines
    return rows.filter((parsedRow) => parsedRow.some((cell) => cell.trim() !== ''));
}

function renderTable() {
    const table = document.getElementById('csv-table');
    const wrapper = document.getElementById('table-wrapper');
    const status = document.getElementById('csv-status');

    table.textContent = '';

    if (state.filteredRows.length === 0) {
        wrapper.hidden = true;
        if (state.rows.length > 0) {
            status.textContent = 'No rows match the current search.';
        } else if (state.header.length > 0) {
            status.textContent = 'The CSV contains only a header row.';
        }
        return;
    }

    const columnCount = Math.max(
        state.header.length,
        ...state.filteredRows.map((row) => row.length)
    );

    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');

    if (state.header.length > 0) {
        for (let col = 0; col < columnCount; col++) {
            const th = document.createElement('th');
            th.scope = 'col';
            th.tabIndex = 0;
            th.setAttribute('role', 'button');
            th.setAttribute('aria-sort', 'none');

            const label = document.createElement('span');
            label.textContent = state.header[col] !== undefined && state.header[col] !== ''
                ? state.header[col]
                : `Column ${col + 1}`;
            th.appendChild(label);

            const icon = document.createElement('i');
            icon.className = 'fa-solid fa-sort csv-sort-icon';
            icon.setAttribute('aria-hidden', 'true');
            th.appendChild(icon);

            if (state.sortColumn === col) {
                th.setAttribute('aria-sort', state.sortDirection === 'asc' ? 'ascending' : 'descending');
                icon.className = state.sortDirection === 'asc'
                    ? 'fa-solid fa-sort-up csv-sort-icon'
                    : 'fa-solid fa-sort-down csv-sort-icon';
            }

            th.addEventListener('click', () => sortByColumn(col));
            th.addEventListener('keydown', (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    sortByColumn(col);
                }
            });
            headerRow.appendChild(th);
        }
        thead.appendChild(headerRow);
        table.appendChild(thead);
    }

    const tbody = document.createElement('tbody');

    state.filteredRows.forEach((row) => {
        const tr = document.createElement('tr');
        for (let col = 0; col < columnCount; col++) {
            const td = document.createElement('td');
            td.textContent = row[col] !== undefined ? row[col] : '';
            tr.appendChild(td);
        }
        tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    wrapper.hidden = false;

    const rowLabel = state.filteredRows.length === 1 ? 'row' : 'rows';
    const total = state.rows.length;
    const shown = state.filteredRows.length;
    status.textContent = state.query
        ? `Showing ${shown} of ${total} ${rowLabel} across ${columnCount} columns.`
        : `${total} ${rowLabel} across ${columnCount} columns.`;
}

function applyFilterAndSort() {
    const query = state.query.trim().toLowerCase();

    state.filteredRows = query
        ? state.bodyRows.filter((row) =>
            row.some((cell) => cell.toLowerCase().includes(query)))
        : state.bodyRows.slice();

    if (state.sortColumn !== null) {
        const direction = state.sortDirection === 'asc' ? 1 : -1;
        state.filteredRows.sort((a, b) => {
            const valueA = (a[state.sortColumn] || '').trim();
            const valueB = (b[state.sortColumn] || '').trim();
            const numberA = Number(valueA);
            const numberB = Number(valueB);
            const bothNumeric = valueA !== '' && valueB !== ''
                && Number.isFinite(numberA) && Number.isFinite(numberB);

            if (bothNumeric) {
                return (numberA - numberB) * direction;
            }

            return valueA.localeCompare(valueB, undefined, { numeric: true, sensitivity: 'base' }) * direction;
        });
    }

    renderTable();
}

function sortByColumn(column) {
    if (state.sortColumn === column) {
        state.sortDirection = state.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
        state.sortColumn = column;
        state.sortDirection = 'asc';
    }
    applyFilterAndSort();
}

function showError(message) {
    const errorBox = document.getElementById('error-msg');
    errorBox.textContent = message;
    errorBox.classList.toggle('visible', Boolean(message));
}

function loadCsv(text) {
    showError('');
    const cleaned = text.replace(/^\uFEFF/, '');

    if (cleaned.trim() === '') {
        state.rows = [];
        state.header = [];
        state.bodyRows = [];
        state.filteredRows = [];
        state.sortColumn = null;
        state.query = '';
        document.getElementById('search-input').value = '';
        document.getElementById('table-wrapper').hidden = true;
        document.getElementById('csv-status').textContent = 'Paste CSV data or upload a file to get started.';
        return;
    }

    const selected = document.getElementById('delimiter-select').value;
    const delimiter = selected === 'auto' ? detectDelimiter(cleaned) : selected;
    const hasHeader = document.getElementById('header-checkbox').checked;

    let parsed;
    try {
        parsed = parseCsv(cleaned, delimiter);
    } catch (error) {
        showError(error.message);
        document.getElementById('table-wrapper').hidden = true;
        document.getElementById('csv-status').textContent = 'Could not display the CSV data.';
        return;
    }

    if (parsed.length === 0) {
        showError('No rows were found in the CSV data.');
        document.getElementById('table-wrapper').hidden = true;
        document.getElementById('csv-status').textContent = 'Could not display the CSV data.';
        return;
    }

    state.sortColumn = null;
    state.sortDirection = 'asc';

    if (hasHeader) {
        state.header = parsed[0];
        state.bodyRows = parsed.slice(1);
    } else {
        state.header = [];
        state.bodyRows = parsed;
    }

    state.rows = state.bodyRows;
    applyFilterAndSort();
}

function handleUpload(file) {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
        document.getElementById('csv-input').value = String(reader.result);
        loadCsv(String(reader.result));
    };
    reader.onerror = () => showError('Could not read the selected file.');
    reader.readAsText(file);
}

document.addEventListener('DOMContentLoaded', () => {
    const input = document.getElementById('csv-input');
    const fileInput = document.getElementById('file-input');

    document.getElementById('view-button').addEventListener('click', () => {
        loadCsv(input.value);
    });

    document.getElementById('upload-button').addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', (event) => {
        handleUpload(event.target.files[0]);
        fileInput.value = '';
    });

    document.getElementById('sample-button').addEventListener('click', () => {
        input.value = SAMPLE_CSV;
        loadCsv(input.value);
    });

    document.getElementById('clear-button').addEventListener('click', () => {
        input.value = '';
        document.getElementById('delimiter-select').value = 'auto';
        document.getElementById('header-checkbox').checked = true;
        loadCsv('');
    });

    document.getElementById('delimiter-select').addEventListener('change', () => {
        if (input.value.trim() !== '') loadCsv(input.value);
    });

    document.getElementById('header-checkbox').addEventListener('change', () => {
        if (input.value.trim() !== '') loadCsv(input.value);
    });

    document.getElementById('search-input').addEventListener('input', (event) => {
        state.query = event.target.value;
        if (state.rows.length > 0) applyFilterAndSort();
    });
});
