import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageManager } from '../js/storageManager.js';
import { TaskManager } from '../js/taskManager.js';

function restore(records) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: { getItem: () => JSON.stringify(records) }
    });
    try {
        const tasks = new TaskManager();
        for (const t of new StorageManager().loadTasks()) {
            tasks.addTask(t.description, t.time, t.completed, t.id);
        }
        return tasks.getTasks().map(t => t.description);
    } finally {
        if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
        else delete globalThis.localStorage;
    }
}

test('keeps usable tasks on both sides of malformed records', () => {
    assert.deepEqual(restore([
        { description: 'Later', time: '17:00' },
        null, {}, { description: '   ' }, { description: 5 },
        { description: 'Invalid', time: 123 },
        { description: 'Early', time: '08:00' }
    ]), ['Early', 'Later']);
});

test('preserves untimed tasks and the midnight slot', () => {
    assert.deepEqual(restore([
        { description: 'Anytime', time: null },
        { description: 'Next' },
        { description: 'Midnight', time: '00:00' }
    ]), ['Midnight', 'Anytime', 'Next']);
});
