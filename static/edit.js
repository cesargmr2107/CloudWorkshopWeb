// Editing for the bucket list. Changes are kept only in this browser
// (localStorage); nothing is sent to the server or the database.
(() => {
    const STORAGE_KEY = 'bucket-list-edits';
    const list = document.getElementById('item-list');
    const addForm = document.getElementById('add-form');
    const input = document.getElementById('new-item');

    function loadEdits() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
            if (Array.isArray(saved.added) && Array.isArray(saved.removed)) {
                // Older saved edits may lack "checked" or "renamed"
                return { checked: {}, renamed: {}, ...saved };
            }
        } catch {
            // Nothing saved yet, or unreadable: start fresh
        }
        return { added: [], removed: [], checked: {}, renamed: {} };
    }

    const edits = loadEdits();
    const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(edits));

    function addDeleteButton(row) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'delete-button';
        button.textContent = '✕';
        button.setAttribute('aria-label', 'Remove ' + row.querySelector('.text').textContent);
        button.addEventListener('click', () => {
            const id = row.dataset.id;
            if (edits.added.some(item => item.id === id)) {
                edits.added = edits.added.filter(item => item.id !== id);
            } else {
                edits.removed.push(id);
            }
            delete edits.checked[id];
            delete edits.renamed[id];
            save();
            row.remove();
        });
        row.append(button);
    }

    // Click on the text to change it. Enter or clicking away saves, Escape cancels
    function makeEditable(row) {
        const text = row.querySelector('.text');
        text.contentEditable = 'true';
        text.setAttribute('role', 'textbox');
        let previous;

        text.addEventListener('focus', () => {
            previous = text.textContent;
        });
        text.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
                text.textContent = previous;
                text.blur();
            } else if (event.key === 'Enter' && !event.isComposing) {
                event.preventDefault();
                text.blur();
            }
        });
        text.addEventListener('paste', event => {
            // Paste as plain text, without formatting or line breaks
            event.preventDefault();
            const pasted = event.clipboardData.getData('text/plain').replace(/\s+/g, ' ');
            document.execCommand('insertText', false, pasted);
        });
        text.addEventListener('blur', () => {
            const description = text.textContent.trim().slice(0, 200);
            // An empty line keeps the old text; use the X to remove an item
            text.textContent = description || previous;
            if (!description || description === previous) {
                return;
            }
            const id = row.dataset.id;
            const added = edits.added.find(item => item.id === id);
            if (added) {
                added.description = description;
            } else {
                edits.renamed[id] = description;
            }
            row.querySelector('.delete-button').setAttribute('aria-label', 'Remove ' + description);
            save();
        });
    }

    function showAddedItem(item) {
        const row = document.createElement('div');
        row.className = 'item';
        row.dataset.id = item.id;

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.id = item.id;
        checkbox.setAttribute('aria-label', 'Done');
        checkbox.checked = edits.checked[item.id] === true;

        const text = document.createElement('span');
        text.className = 'text';
        text.textContent = item.description;

        row.append(checkbox, text);
        addDeleteButton(row);
        makeEditable(row);
        list.insertBefore(row, addForm);
    }

    // Apply saved changes on top of the list sent by the server
    list.querySelectorAll('.item').forEach(row => {
        if (edits.removed.includes(row.dataset.id)) {
            row.remove();
        } else {
            const checkbox = row.querySelector('input[type="checkbox"]');
            checkbox.checked = edits.checked[row.dataset.id] ?? checkbox.defaultChecked;
            const text = row.querySelector('.text');
            text.textContent = edits.renamed[row.dataset.id] ?? text.textContent;
            addDeleteButton(row);
            makeEditable(row);
        }
    });
    edits.added.forEach(showAddedItem);

    list.addEventListener('change', event => {
        if (event.target.type === 'checkbox') {
            edits.checked[event.target.closest('.item').dataset.id] = event.target.checked;
            save();
        }
    });

    addForm.addEventListener('submit', event => {
        event.preventDefault();
        const description = input.value.trim();
        if (!description) {
            return;
        }
        const item = { id: 'local-' + Date.now(), description };
        edits.added.push(item);
        save();
        showAddedItem(item);
        input.value = '';
        input.focus();
    });
})();
