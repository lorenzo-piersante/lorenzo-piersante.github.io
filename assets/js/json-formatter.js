function toggleError(isVisible) {
    document.getElementById('error-msg').classList.toggle('visible', isVisible);
}

function formatJson() {
    const input = document.getElementById('input-text').value;
    const outputField = document.getElementById('output-text');

    toggleError(false);

    try {
        const jsonObject = JSON.parse(input);
        outputField.value = JSON.stringify(jsonObject, null, 4);
    } catch (error) {
        toggleError(true);
        outputField.value = '';
    }
}

function clearAll() {
    document.getElementById('input-text').value = '';
    document.getElementById('output-text').value = '';
    toggleError(false);
}

function handleCopy() {
    const text = document.getElementById('output-text').value;
    copyTextToClipboard(text, document.getElementById('copy-button'));
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('format-button').addEventListener('click', formatJson);
    document.getElementById('clear-button').addEventListener('click', clearAll);
    document.getElementById('copy-button').addEventListener('click', handleCopy);
});
