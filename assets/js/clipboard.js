function flashCopiedState(button) {
    const originalContent = button.innerHTML;

    button.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i> Copied!';
    button.style.backgroundColor = 'var(--color-success-hover)';

    window.setTimeout(() => {
        button.innerHTML = originalContent;
        button.style.backgroundColor = '';
    }, 2000);
}

function copyTextToClipboard(text, button) {
    if (!text) return;

    navigator.clipboard.writeText(text)
        .then(() => flashCopiedState(button))
        .catch((error) => console.error('Copy to clipboard failed:', error));
}
