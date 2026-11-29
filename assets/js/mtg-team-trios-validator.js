const PLAYER_LABELS = ['Player 1', 'Player 2', 'Player 3'];

const BASIC_LANDS = new Set([
    'plains',
    'island',
    'swamp',
    'mountain',
    'forest',
    'wastes'
]);

const MIN_MAINDECK_SIZE = 60;
const MAX_SIDEBOARD_SIZE = 15;
const MAX_CARD_COPIES = 4;

const SIDEBOARD_HEADER = /^sideboard:?$/i;
const CARD_LINE = /^(\d+)(?:\s*[xX])?\s+(.+)$/;

function normalizeCardName(name) {
    return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

function countCards(cards) {
    let total = 0;
    cards.forEach((card) => {
        total += card.quantity;
    });
    return total;
}

function parseDecklist(text) {
    const deck = {
        maindeck: new Map(),
        sideboard: new Map(),
        errors: [],
        maindeckCount: 0,
        sideboardCount: 0
    };

    let inSideboard = false;

    text.split(/\r?\n/).forEach((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) return;

        if (SIDEBOARD_HEADER.test(line)) {
            inSideboard = true;
            return;
        }

        const match = line.match(CARD_LINE);
        if (!match) {
            deck.errors.push(
                `line ${index + 1}: "${line}" does not follow the "<quantity> <card name>" format`
            );
            return;
        }

        const quantity = Number.parseInt(match[1], 10);
        if (quantity <= 0) {
            deck.errors.push(`line ${index + 1}: quantity must be greater than zero`);
            return;
        }

        const name = match[2].trim().replace(/\s+/g, ' ');
        if (!name) {
            deck.errors.push(`line ${index + 1}: missing card name`);
            return;
        }

        const key = normalizeCardName(name);
        const cards = inSideboard ? deck.sideboard : deck.maindeck;
        const existing = cards.get(key);

        if (existing) {
            existing.quantity += quantity;
        } else {
            cards.set(key, { name: name, quantity: quantity });
        }
    });

    deck.maindeckCount = countCards(deck.maindeck);
    deck.sideboardCount = countCards(deck.sideboard);

    return deck;
}

function pluralizeCards(count) {
    return count === 1 ? '1 card' : `${count} cards`;
}

function describeSharedCard(players, name) {
    const labels = players.map((index) => PLAYER_LABELS[index]);

    if (labels.length === 2) {
        return `${labels[0]} and ${labels[1]} both contain "${name}"`;
    }

    const last = labels[labels.length - 1];
    return `${labels.slice(0, -1).join(', ')} and ${last} all contain "${name}"`;
}

function validateTeam(deckTexts) {
    const errors = [];
    const decks = deckTexts.map(parseDecklist);
    const parsedPlayers = [];

    decks.forEach((deck, index) => {
        const label = PLAYER_LABELS[index];

        if (!deckTexts[index].trim()) {
            errors.push(`${label} has no decklist submitted`);
            return;
        }

        if (deck.errors.length > 0) {
            deck.errors.forEach((message) => {
                errors.push(`${label}, ${message}`);
            });
            return;
        }

        parsedPlayers.push(index);

        if (deck.maindeckCount < MIN_MAINDECK_SIZE) {
            errors.push(
                `${label} maindeck has ${pluralizeCards(deck.maindeckCount)} ` +
                `(minimum ${MIN_MAINDECK_SIZE} required)`
            );
        }

        if (deck.sideboardCount > MAX_SIDEBOARD_SIZE) {
            errors.push(
                `${label} sideboard has ${pluralizeCards(deck.sideboardCount)} ` +
                `(maximum ${MAX_SIDEBOARD_SIZE} allowed)`
            );
        }

        const combined = new Map();
        [deck.maindeck, deck.sideboard].forEach((cards) => {
            cards.forEach((card, key) => {
                const existing = combined.get(key);
                if (existing) {
                    existing.quantity += card.quantity;
                } else {
                    combined.set(key, { name: card.name, quantity: card.quantity });
                }
            });
        });

        combined.forEach((card, key) => {
            if (!BASIC_LANDS.has(key) && card.quantity > MAX_CARD_COPIES) {
                errors.push(
                    `${label} has ${card.quantity} copies of "${card.name}" across maindeck and ` +
                    `sideboard (maximum ${MAX_CARD_COPIES} allowed)`
                );
            }
        });
    });

    const owners = new Map();

    parsedPlayers.forEach((index) => {
        const deck = decks[index];
        [deck.maindeck, deck.sideboard].forEach((cards) => {
            cards.forEach((card, key) => {
                if (BASIC_LANDS.has(key)) return;

                let entry = owners.get(key);
                if (!entry) {
                    entry = { name: card.name, players: [] };
                    owners.set(key, entry);
                }

                if (!entry.players.includes(index)) {
                    entry.players.push(index);
                }
            });
        });
    });

    owners.forEach((entry) => {
        if (entry.players.length > 1) {
            errors.push(describeSharedCard(entry.players, entry.name));
        }
    });

    return errors;
}

function renderResults(errors) {
    const container = document.getElementById('validation-results');
    container.innerHTML = '';

    if (errors.length === 0) {
        const card = document.createElement('div');
        card.className = 'validation-card success';

        const icon = document.createElement('i');
        icon.className = 'fa-solid fa-circle-check';
        icon.setAttribute('aria-hidden', 'true');

        const message = document.createElement('p');
        message.textContent = 'All three decklists are valid for Team Trios play.';

        card.appendChild(icon);
        card.appendChild(message);
        container.appendChild(card);
    } else {
        errors.forEach((error) => {
            const card = document.createElement('div');
            card.className = 'validation-card error';

            const icon = document.createElement('i');
            icon.className = 'fa-solid fa-circle-exclamation';
            icon.setAttribute('aria-hidden', 'true');

            const message = document.createElement('p');
            message.textContent = error;

            card.appendChild(icon);
            card.appendChild(message);
            container.appendChild(card);
        });
    }

    container.classList.add('visible');
}

function getDeckTexts() {
    return [1, 2, 3].map((player) => {
        return document.getElementById(`player-${player}-deck`).value;
    });
}

function handleValidate() {
    renderResults(validateTeam(getDeckTexts()));
}

function handleClear() {
    [1, 2, 3].forEach((player) => {
        document.getElementById(`player-${player}-deck`).value = '';
    });

    const container = document.getElementById('validation-results');
    container.innerHTML = '';
    container.classList.remove('visible');

    document.getElementById('player-1-deck').focus();
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('validate-button').addEventListener('click', handleValidate);
    document.getElementById('clear-button').addEventListener('click', handleClear);
});
