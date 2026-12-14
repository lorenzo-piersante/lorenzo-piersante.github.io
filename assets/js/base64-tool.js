function toggleError(isVisible) {
    document.getElementById('error-msg').classList.toggle('visible', isVisible);
}

function processBase64(mode) {
    const input = document.getElementById('input-text').value;
    const outputField = document.getElementById('output-text');

    toggleError(false);

    try {
        if (mode === 'encode') {
            // Unicode-safe encoding using TextEncoder and btoa.
            const bytes = new TextEncoder().encode(input);
            const binary = Array.from(bytes, (byte) => String.fromCodePoint(byte)).join('');
            outputField.value = btoa(binary);
        } else {
            // Unicode-safe decoding using atob and TextDecoder.
            const binary = atob(input);
            const bytes = Uint8Array.from(binary, (character) => character.codePointAt(0));
            outputField.value = new TextDecoder().decode(bytes);
        }
    } catch (error) {
        if (mode === 'decode') {
            toggleError(true);
            outputField.value = '';
        } else {
            console.error(error);
        }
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
    document.getElementById('encode-button').addEventListener('click', () => processBase64('encode'));
    document.getElementById('decode-button').addEventListener('click', () => processBase64('decode'));
    document.getElementById('clear-button').addEventListener('click', clearAll);
    document.getElementById('copy-button').addEventListener('click', handleCopy);
});
