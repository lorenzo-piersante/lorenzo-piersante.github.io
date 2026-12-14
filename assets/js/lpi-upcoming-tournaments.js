// The LPI API only sends CORS headers for legapauperitalia.it, so browsers
// cannot read it directly. A scheduled GitHub Action calls the API and keeps
// this local snapshot up to date.
const DATA_URL = '../assets/data/lpi-tournaments.json';
const ROME_TIME_ZONE = 'Europe/Rome';
const DATA_STALE_MS = 48 * 60 * 60 * 1000;

const datePartsFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: ROME_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
});

const dayFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: ROME_TIME_ZONE,
    day: 'numeric'
});

const monthFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: ROME_TIME_ZONE,
    month: 'short'
});

const weekdayFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: ROME_TIME_ZONE,
    weekday: 'short'
});

const timeFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: ROME_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
});

function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

function createBadge(iconName, text) {
    const badge = createElement('span', 'lpi-badge');
    const icon = createElement('i', `fa-solid ${iconName}`);
    icon.setAttribute('aria-hidden', 'true');
    badge.append(icon, document.createTextNode(text));
    return badge;
}

function getRomeDateKey(date) {
    const parts = datePartsFormatter.formatToParts(date);
    const values = {};
    parts.forEach((part) => {
        values[part.type] = part.value;
    });
    return `${values.year}-${values.month}-${values.day}`;
}

function dayNumber(dateKey) {
    return Date.parse(`${dateKey}T00:00:00Z`) / 86400000;
}

function describeRelativeDate(date, todayKey) {
    const difference = Math.round(dayNumber(getRomeDateKey(date)) - dayNumber(todayKey));

    if (difference <= 0) return 'Today';
    if (difference === 1) return 'Tomorrow';
    if (difference < 31) return `In ${difference} days`;
    if (difference < 365) return `In about ${Math.round(difference / 30)} months`;
    return 'Next year';
}

function getUpcomingTournaments(tournaments) {
    const todayKey = getRomeDateKey(new Date());

    return tournaments
        .filter((tournament) => tournament && tournament.date && !tournament.isDone)
        .filter((tournament) => {
            const date = new Date(tournament.date);
            return !Number.isNaN(date.getTime()) && getRomeDateKey(date) >= todayKey;
        })
        .sort((a, b) => new Date(a.date) - new Date(b.date));
}

function renderTournament(tournament, todayKey) {
    const date = new Date(tournament.date);

    const card = createElement('a', 'lpi-card');
    card.href = `https://www.legapauperitalia.it/tournaments/${encodeURIComponent(tournament.id)}/`;
    card.target = '_blank';
    card.rel = 'noopener noreferrer';

    const dateBlock = createElement('div', 'lpi-date');
    dateBlock.append(
        createElement('span', 'lpi-day', dayFormatter.format(date)),
        createElement('span', 'lpi-month', monthFormatter.format(date)),
        createElement('span', 'lpi-weekday', weekdayFormatter.format(date))
    );

    const details = createElement('div', 'lpi-details');

    const top = createElement('div', 'lpi-card-top');
    top.append(
        createElement('h3', 'lpi-title', tournament.name || 'Unnamed tournament'),
        createElement('span', 'lpi-relative', describeRelativeDate(date, todayKey))
    );

    const meta = createElement('div', 'lpi-meta');

    if (tournament.type && tournament.type.desc) {
        let typeLabel = tournament.type.desc;
        const multiplier = tournament.type.multiplier;
        if (typeof multiplier === 'number' && multiplier !== 1) {
            typeLabel += ` · x${multiplier}`;
        }
        meta.appendChild(createBadge('fa-tag', typeLabel));
    }

    const leagueName = tournament.leagueInfos ? tournament.leagueInfos.leagueName : '';
    const place = (tournament.place || '').trim();
    const locationLabel = [place, leagueName].filter(Boolean).join(' · ');
    if (locationLabel) {
        meta.appendChild(createBadge('fa-location-dot', locationLabel));
    }

    if (tournament.playerCap) {
        const attendance = tournament.playerAttendancy || 0;
        const playersLabel = attendance > 0
            ? `${attendance}/${tournament.playerCap} players`
            : `${tournament.playerCap} player cap`;
        meta.appendChild(createBadge('fa-users', playersLabel));
    }

    const timeLabel = timeFormatter.format(date);
    if (timeLabel !== '00:00' && timeLabel !== '24:00') {
        meta.appendChild(createBadge('fa-clock', timeLabel));
    }

    details.append(top, meta);
    card.append(dateBlock, details);

    return card;
}

function renderMessage(iconName, title, message, extraClass) {
    const container = createElement('div', `lpi-message ${extraClass || ''}`.trim());
    const icon = createElement('i', `fa-solid ${iconName}`);
    icon.setAttribute('aria-hidden', 'true');
    container.append(icon, createElement('p', 'lpi-message-title', title));
    if (message) {
        container.appendChild(createElement('p', 'lpi-message-text', message));
    }
    return container;
}

function setLoading(isLoading) {
    document.getElementById('lpi-list').setAttribute('aria-busy', String(isLoading));
}

function setStatus(text) {
    document.getElementById('lpi-status').textContent = text;
}

function showError(error) {
    const list = document.getElementById('lpi-list');
    list.replaceChildren(renderMessage(
        'fa-triangle-exclamation',
        'Could not load tournaments',
        `The tournament data could not be loaded (${error.message}). Please try refreshing in a moment.`,
        'lpi-error'
    ));
    setStatus('Unable to load tournament data.');
}

function showEmpty() {
    const list = document.getElementById('lpi-list');
    list.replaceChildren(renderMessage(
        'fa-mug-hot',
        'No upcoming tournaments',
        'The league has not published any upcoming events yet. Check back soon.',
        'lpi-empty'
    ));
    setStatus('No upcoming tournaments found.');
}

async function fetchSnapshot() {
    const response = await fetch(DATA_URL, { cache: 'no-store' });

    if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
    }

    const snapshot = await response.json();
    if (!snapshot || !Array.isArray(snapshot.payLoad)) {
        throw new Error('Unexpected response format');
    }

    const fetchedAt = snapshot.fetchedAt ? new Date(snapshot.fetchedAt) : null;

    return {
        tournaments: snapshot.payLoad,
        fetchedAt: fetchedAt && !Number.isNaN(fetchedAt.getTime()) ? fetchedAt : null
    };
}

function describeUpdatedAt(fetchedAt) {
    if (!fetchedAt) return 'Data updated: unknown';

    const formatted = fetchedAt.toLocaleString([], {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
    });

    if (Date.now() - fetchedAt.getTime() > DATA_STALE_MS) {
        return `Data updated ${formatted} (refresh pending)`;
    }

    return `Data updated ${formatted}`;
}

async function loadTournaments() {
    setLoading(true);
    setStatus('Loading tournaments...');

    try {
        const snapshot = await fetchSnapshot();
        const upcoming = getUpcomingTournaments(snapshot.tournaments);

        if (upcoming.length === 0) {
            showEmpty();
            setStatus(describeUpdatedAt(snapshot.fetchedAt));
            return;
        }

        const todayKey = getRomeDateKey(new Date());
        const fragment = document.createDocumentFragment();
        upcoming.forEach((tournament) => {
            fragment.appendChild(renderTournament(tournament, todayKey));
        });

        document.getElementById('lpi-list').replaceChildren(fragment);

        const label = upcoming.length === 1 ? 'upcoming tournament' : 'upcoming tournaments';
        setStatus(`${upcoming.length} ${label} · ${describeUpdatedAt(snapshot.fetchedAt)}`);
    } catch (error) {
        showError(error);
    } finally {
        setLoading(false);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    loadTournaments();
});
