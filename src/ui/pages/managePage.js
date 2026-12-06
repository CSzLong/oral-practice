import { MANAGE_TABLE_META, TABLES, TABS, assertValidTable } from '../../config/constants.js';
import { parseBatchLines } from '../../domain/batchParser.js';
import { formatDateTimeShort, isNewSpellingWord, toDatetimeLocalValue } from '../../domain/spellingCycle.js';
import { $, clearEl, createEl } from '../dom.js';

export function createManagePage({ store, dbService, repo, onDataReset }) {
  const inputEl = $('input');
  const msgEl = $('msg');
  const countEl = $('count');
  const listEl = $('list');
  const hintEl = $('format-hint');
  const spellEnableWrap = $('spell-enable-wrap');
  const spellEnabledAtEl = $('spell-enabled-at');
  const saveBtn = $('btn-save-data');
  const exportBtn = $('btn-export-sqlite');
  const importTriggerBtn = $('btn-import-trigger');
  const importInputEl = $('import-sqlite');
  const clearAllBtn = $('btn-clear-all');

  function showMessage(text, isError = false) {
    msgEl.className = isError ? 'msg err' : 'msg';
    msgEl.textContent = text;
  }

  function renderFormatHint(table) {
    const meta = MANAGE_TABLE_META[table];
    clearEl(hintEl);
    hintEl.append(
      document.createTextNode(meta.formatPrefix),
      createEl('code', { text: meta.example }),
      document.createTextNode('（按 '),
      createEl('code', { text: 'Enter' }),
      document.createTextNode(' 直接保存，'),
      createEl('code', { text: 'Shift+Enter' }),
      document.createTextNode(' 换行）')
    );
  }

  function setTable(table) {
    assertValidTable(table);
    store.state.currentTable = table;
    store.state.editingId = null;

    for (const name of Object.values(TABLES)) {
      $(`seg-${name}`).classList.toggle('active', name === table);
    }

    const isSpell = table === TABLES.SPELLING_WORDS;
    spellEnableWrap.style.display = isSpell ? 'block' : 'none';
    if (isSpell && !spellEnabledAtEl.value) {
      spellEnabledAtEl.value = toDatetimeLocalValue(Date.now());
    }

    renderFormatHint(table);
    showMessage('');
    renderList();
  }

  async function addItems() {
    const table = store.state.currentTable;
    assertValidTable(table);

    const parsed = parseBatchLines(inputEl.value);
    if (parsed.length === 0) {
      showMessage('请先输入内容', true);
      return;
    }

    const dtVal = spellEnabledAtEl.value;
    const enabledMs = dtVal ? new Date(dtVal).getTime() : Date.now();

    try {
      await repo.insertBatch(table, parsed, enabledMs);
    } catch (err) {
      alert(`保存失败：${err.message}`);
      return;
    }

    inputEl.value = '';
    if (table === TABLES.SPELLING_WORDS) {
      spellEnabledAtEl.value = toDatetimeLocalValue(Date.now());
    }
    showMessage(`已保存 ${parsed.length} 条 ✓`);
    renderList();
  }

  function renderEditItem(row, isSpell, nowMs) {
    const itemEl = createEl('div', { className: 'item' });
    const inputsWrap = createEl('div', { className: 'edit-inputs' });

    const inText = createEl('input', { type: 'text', value: row.text });
    const inNote = createEl('input', { type: 'text', value: row.note || '' });
    inputsWrap.append(inText, inNote);

    let inEnabled = null;
    if (isSpell) {
      inEnabled = createEl('input', {
        type: 'datetime-local',
        value: toDatetimeLocalValue(row.enabled_at || nowMs),
      });
      inputsWrap.append(inEnabled);
    }

    const commitEdit = async () => {
      const nextText = inText.value.trim();
      if (!nextText) {
        alert('内容不能为空');
        return;
      }

      const nextMs = inEnabled && inEnabled.value
        ? new Date(inEnabled.value).getTime()
        : (row.enabled_at || nowMs);

      await repo.updateItem(store.state.currentTable, row.id, {
        text: nextText,
        note: inNote.value.trim(),
        enabledAtMs: Number.isFinite(nextMs) ? nextMs : nowMs,
      });

      store.state.editingId = null;
      renderList();
    };

    const onEnterCommit = e => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        commitEdit();
      }
    };
    inText.addEventListener('keydown', onEnterCommit);
    inNote.addEventListener('keydown', onEnterCommit);

    const actionsWrap = createEl('div', { className: 'item-actions' });
    const saveEditBtn = createEl('button', {
      type: 'button',
      className: 'save-btn',
      text: '保存',
      onClick: commitEdit,
    });
    const cancelEditBtn = createEl('button', {
      type: 'button',
      className: 'cancel-btn',
      text: '取消',
      onClick: () => {
        store.state.editingId = null;
        renderList();
      },
    });

    actionsWrap.append(saveEditBtn, cancelEditBtn);
    itemEl.append(inputsWrap, actionsWrap);
    return itemEl;
  }

  function renderDisplayItem(row, isSpell, nowMs) {
    const itemEl = createEl('div', { className: 'item' });
    const infoEl = createEl('div', { className: 'item-info' });

    const titleEl = createEl('div', { className: 't', text: row.text });
    if (isSpell) {
      const isNew = isNewSpellingWord(row.enabled_at, nowMs);
      const badge = createEl('span', {
        className: `badge ${isNew ? 'badge-new' : 'badge-old'}`,
        text: isNew ? '新词' : '旧词',
      });
      badge.style.marginLeft = '8px';
      titleEl.appendChild(badge);
    }

    const noteText = isSpell
      ? `${row.note || '无中文释义'} · 启用：${formatDateTimeShort(row.enabled_at)}`
      : (row.note || '');
    const noteEl = createEl('div', { className: 'n', text: noteText });

    infoEl.append(titleEl, noteEl);

    const actionsWrap = createEl('div', { className: 'item-actions' });
    if (isSpell) {
      const renewBtn = createEl('button', {
        type: 'button',
        className: 'renew-btn',
        text: '设为当前启用',
        onClick: async () => {
          await repo.renewSpellingWord(row.id, Date.now());
          renderList();
        },
      });
      actionsWrap.appendChild(renewBtn);
    }

    const editBtn = createEl('button', {
      type: 'button',
      className: 'edit-btn',
      text: '编辑',
      onClick: () => {
        store.state.editingId = row.id;
        renderList();
      },
    });

    const delBtn = createEl('button', {
      type: 'button',
      className: 'del-btn',
      text: '删除',
      onClick: async () => {
        if (!confirm(`确定删除「${row.text}」吗？`)) return;
        await repo.deleteItem(store.state.currentTable, row.id);
        renderList();
      },
    });

    actionsWrap.append(editBtn, delBtn);
    itemEl.append(infoEl, actionsWrap);
    return itemEl;
  }

  function renderList() {
    const table = store.state.currentTable;
    assertValidTable(table);

    const isSpell = table === TABLES.SPELLING_WORDS;
    const rows = repo.listByTable(table);

    countEl.textContent = `（共 ${rows.length} 条）`;
    clearEl(listEl);

    if (rows.length === 0) {
      const emptyTip = createEl('div', { className: 'tip', text: '暂无数据' });
      emptyTip.style.padding = '16px 0';
      listEl.appendChild(emptyTip);
      return;
    }

    const nowMs = Date.now();
    for (const row of rows) {
      const node = store.state.editingId === row.id
        ? renderEditItem(row, isSpell, nowMs)
        : renderDisplayItem(row, isSpell, nowMs);
      listEl.appendChild(node);
    }
  }

  function exportSqliteFile() {
    const binary = dbService.exportBytes();
    const blob = new Blob([binary], { type: 'application/x-sqlite3' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `practice-${dateStr}.sqlite`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImportFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async e => {
      try {
        const candidate = dbService.inspectBackupBytes(e.target.result);
        if (!candidate) {
          alert('该备份文件中缺少必要的表结构。');
          return;
        }
        if (!confirm('确认导入该备份文件？将覆盖当前设备中的数据。')) {
          candidate.close();
          return;
        }
        await dbService.replaceDatabase(candidate);
        onDataReset();
        renderList();
        alert('导入成功！');
      } catch (err) {
        alert(`导入失败：${err.message}`);
      } finally {
        event.target.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  }

  async function handleClearAll() {
    if (!confirm('确定要清空句式表、连接词表、单词表和拼写词表中的所有数据吗？此操作不可撤销。')) {
      return;
    }
    await repo.clearAllTables();
    onDataReset();
    renderList();
    alert('已清空全部数据');
  }

  function onEnterPage() {
    store.state.editingId = null;
    spellEnabledAtEl.value = toDatetimeLocalValue(Date.now());
    renderFormatHint(store.state.currentTable);
    renderList();
  }

  for (const name of Object.values(TABLES)) {
    $(`seg-${name}`).addEventListener('click', () => setTable(name));
  }

  saveBtn.addEventListener('click', addItems);
  exportBtn.addEventListener('click', exportSqliteFile);
  importTriggerBtn.addEventListener('click', () => importInputEl.click());
  importInputEl.addEventListener('change', handleImportFile);
  clearAllBtn.addEventListener('click', handleClearAll);

  inputEl.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      addItems();
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
    if (store.state.activeTab !== TABS.MANAGE) return;

    const tag = document.activeElement?.tagName || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
    e.preventDefault();
    addItems();
  });

  return {
    onEnterPage,
    setTable,
    renderList,
  };
}
