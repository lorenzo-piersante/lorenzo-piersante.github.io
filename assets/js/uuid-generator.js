function fallbackUuid() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
        const random = Math.random() * 16 | 0;
        const value = character === 'x' ? random : (random & 0x3 | 0x8);
        return value.toString(16);
    });
}

function generateUuid() {
    const display = document.getElementById('uuid-display');
    const uuid = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : fallbackUuid();

    display.textContent = uuid;
}

function handleCopy() {
    const text = document.getElementById('uuid-display').textContent;
    copyTextToClipboard(text, document.getElementById('copy-button'));
}

document.addEventListener('DOMContentLoaded', () => {
    generateUuid();
    document.getElementById('copy-button').addEventListener('click', handleCopy);
});
