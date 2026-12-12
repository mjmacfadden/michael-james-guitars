document.addEventListener('DOMContentLoaded', function() {
    const songs = (window.CBG_SONGS || []).slice();

    // Sort songs alphabetically by title
    songs.sort((a, b) => a.title.toLowerCase().localeCompare(b.title.toLowerCase()));

    const INSTRUCTORS = [
        { tag: '#unclemark',           label: 'Uncle Mark' },
        { tag: '#bluesboyjag',         label: 'Bluesboy Jag' },
        { tag: '#brentrobitaille',     label: 'Brent Robitaille' },
        { tag: '#delpuckett',          label: 'Del Puckett' },
        { tag: '#shanespeal',          label: 'Shane Speal' },
        { tag: '#glennwatt',           label: 'Glenn Watt' },
        { tag: '#mikesnowden',         label: 'Mike Snowden' },
        { tag: '#chickenbonejohn',     label: 'Chickenbone John' },
        { tag: '#thatbeardedguitarguy',label: 'That Bearded Guitar Guy' },
        { tag: '#southernfireguitars', label: 'Southern Fire Guitars' },
        { tag: '#cbgitty',             label: 'C.B. Gitty' },
        { tag: '#ukeofcarl',           label: 'UkeofCarl' }
    ];

    const songList = document.getElementById('songList');
    const videoContainer = document.getElementById('videoContainer');
    const songInfo = document.getElementById('songInfo');
    const cbgTabContainer = document.getElementById('cbgTabContainer');
    const searchInput = document.getElementById('searchInput');
    const instructorSelect = document.getElementById('instructorSelect');
    const songCountBadge = document.getElementById('songCountBadge');
    const shuffleSongBtn = document.getElementById('shuffleSongBtn');
    const filterButtons = document.querySelectorAll('.filter-btn');

    let currentSongId = null;
    let activeTag = '';
    let activeInstructor = '';
    let currentFiltered = songs;

    // Populate instructor dropdown with counts
    INSTRUCTORS.forEach(inst => {
        const count = songs.filter(s => s.tags.toLowerCase().includes(inst.tag)).length;
        if (count > 0) {
            const opt = document.createElement('option');
            opt.value = inst.tag;
            opt.textContent = `${inst.label} (${count})`;
            instructorSelect.appendChild(opt);
        }
    });

    function getStoredIds(key) {
        try {
            return JSON.parse(localStorage.getItem(key)) || [];
        } catch {
            return [];
        }
    }

    function setStoredIds(key, ids) {
        localStorage.setItem(key, JSON.stringify(ids));
    }

    function buildUltimateGuitarUrl(song) {
        return song.tabLink || '';
    }

    function applyFilters() {
        const query = searchInput.value.trim().toLowerCase();
        const favoritedSongs = getStoredIds('favoritedSongs');
        const learnedSongs = getStoredIds('learnedSongs');

        currentFiltered = songs.filter(song => {
            if (activeInstructor && !song.tags.toLowerCase().includes(activeInstructor)) {
                return false;
            }
            if (activeTag === 'hasTab' && !song.tabSlug) {
                return false;
            }
            if (activeTag === 'favorited' && !favoritedSongs.includes(song.id)) {
                return false;
            }
            if (activeTag === 'learned' && !learnedSongs.includes(song.id)) {
                return false;
            }
            if (activeTag && activeTag !== 'favorited' && activeTag !== 'learned' && activeTag !== 'hasTab') {
                if (!song.tags.toLowerCase().includes(activeTag.toLowerCase())) {
                    return false;
                }
            }
            if (query) {
                return (
                    song.title.toLowerCase().includes(query) ||
                    song.artist.toLowerCase().includes(query) ||
                    song.description.toLowerCase().includes(query) ||
                    song.tags.toLowerCase().includes(query)
                );
            }
            return true;
        });

        songCountBadge.textContent = currentFiltered.length === songs.length
            ? `${songs.length} songs`
            : `Showing ${currentFiltered.length} of ${songs.length}`;

        displaySongs(currentFiltered);
    }

    function displaySongs(songsToDisplay) {
        songList.innerHTML = '';

        const favoritedSongs = getStoredIds('favoritedSongs');
        const learnedSongs = getStoredIds('learnedSongs');

        if (songsToDisplay.length === 0) {
            const empty = document.createElement('li');
            empty.className = 'list-group-item text-center text-muted py-4';
            empty.textContent = 'No songs match your current filters.';
            songList.appendChild(empty);
            return;
        }

        songsToDisplay.forEach(song => {
            const listItem = document.createElement('li');
            listItem.classList.add('list-group-item', 'song-item');
            listItem.dataset.songId = song.id;
            if (song.id === currentSongId) {
                listItem.classList.add('playing');
            }

            const topRow = document.createElement('div');
            topRow.className = 'd-flex align-items-start justify-content-between gap-2';

            const titleWrap = document.createElement('div');
            titleWrap.className = 'song-item-title';
            const tabBadge = song.tabSlug ? ' <span class="badge cbg-tab-list-badge">TAB</span>' : '';
            titleWrap.innerHTML = `<strong>${escapeHtml(song.title)}</strong>${tabBadge} <span class="song-item-artist">— ${escapeHtml(song.artist)}</span>`;

            const actionsWrap = document.createElement('div');
            actionsWrap.className = 'song-item-actions d-flex align-items-center gap-2 flex-shrink-0';

            // Learned toggle
            const learnedBtn = document.createElement('span');
            learnedBtn.className = 'song-action-icon';
            learnedBtn.title = 'Mark as learned';
            const isLearned = learnedSongs.includes(song.id);
            learnedBtn.innerHTML = isLearned
                ? '<i class="bi bi-check-circle-fill text-success"></i>'
                : '<i class="bi bi-check-circle text-secondary"></i>';

            learnedBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                const list = getStoredIds('learnedSongs');
                const idx = list.indexOf(song.id);
                if (idx !== -1) list.splice(idx, 1);
                else list.push(song.id);
                setStoredIds('learnedSongs', list);
                if (activeTag === 'learned') {
                    applyFilters();
                } else {
                    learnedBtn.innerHTML = list.includes(song.id)
                        ? '<i class="bi bi-check-circle-fill text-success"></i>'
                        : '<i class="bi bi-check-circle text-secondary"></i>';
                }
            });

            // Favorite toggle
            const favBtn = document.createElement('span');
            favBtn.className = 'song-action-icon';
            favBtn.title = 'Favorite song';
            const isFav = favoritedSongs.includes(song.id);
            favBtn.innerHTML = isFav
                ? '<i class="bi bi-star-fill text-warning"></i>'
                : '<i class="bi bi-star text-secondary"></i>';

            favBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                const list = getStoredIds('favoritedSongs');
                const idx = list.indexOf(song.id);
                if (idx !== -1) list.splice(idx, 1);
                else list.push(song.id);
                setStoredIds('favoritedSongs', list);
                if (activeTag === 'favorited') {
                    applyFilters();
                } else {
                    favBtn.innerHTML = list.includes(song.id)
                        ? '<i class="bi bi-star-fill text-warning"></i>'
                        : '<i class="bi bi-star text-secondary"></i>';
                }
            });

            actionsWrap.appendChild(learnedBtn);
            actionsWrap.appendChild(favBtn);
            topRow.appendChild(titleWrap);
            topRow.appendChild(actionsWrap);

            const tagsDiv = document.createElement('div');
            tagsDiv.className = 'song-item-tags';
            tagsDiv.textContent = song.tags;

            listItem.appendChild(topRow);
            listItem.appendChild(tagsDiv);

            listItem.addEventListener('click', () => {
                playSong(song, true);
            });

            songList.appendChild(listItem);
        });
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function playSong(song, pushHistory = true) {
        currentSongId = song.id;
        document.querySelectorAll('#songList .list-group-item').forEach(item => {
            item.classList.toggle('playing', item.dataset.songId === String(song.id));
        });

        const videoId = getYouTubeVideoId(song.youtubeLink);
        const embedUrl = `https://www.youtube.com/embed/${videoId}`;

        videoContainer.innerHTML = `
            <iframe class="embed-responsive-item" src="${embedUrl}" title="${escapeHtml(song.title)}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
        `;

        const ugUrl = buildUltimateGuitarUrl(song);
        const is4String = song.tags.toLowerCase().includes('#4string');
        const chordChartUrl = is4String ? 'chords.html?strings=4&tuning=GDGB' : 'chords.html?strings=3&tuning=GDG';
        const ugBtnHtml = ugUrl
            ? `<a href="${ugUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-accent">
                   <i class="bi bi-music-note-list me-1"></i>Chords &amp; Tabs (Ultimate Guitar)
               </a>`
            : '';

        songInfo.innerHTML = `
            <div class="d-flex flex-wrap align-items-start justify-content-between gap-2 mb-2">
                <div>
                    <h2 class="song-info-title mb-0">${escapeHtml(song.title)}</h2>
                    <div class="song-info-artist">${escapeHtml(song.artist)}</div>
                </div>
                <div class="d-flex flex-wrap gap-2">
                    ${ugBtnHtml}
                    <a href="${chordChartUrl}" class="btn btn-sm btn-outline-secondary">
                        <i class="bi bi-grid-3x3-gap me-1"></i>Chord Chart
                    </a>
                </div>
            </div>
            <p class="song-info-desc mb-2">${escapeHtml(song.description)}</p>
            <div class="song-info-tags">${escapeHtml(song.tags)}</div>
        `;

        // Dynamically load interactive CBG tab sheet if available for this song
        if (window.CBGTabViewer && cbgTabContainer) {
            window.CBGTabViewer.load(song, cbgTabContainer);
        }

        const urlParams = new URLSearchParams(window.location.search);
        urlParams.set('id', song.id);
        const newUrl = `${window.location.origin}${window.location.pathname}?${urlParams.toString()}`;
        if (pushHistory) {
            window.history.pushState({ path: newUrl }, '', newUrl);
        } else {
            window.history.replaceState({ path: newUrl }, '', newUrl);
        }
    }

    function getYouTubeVideoId(url) {
        const regExp = /^.*(youtu\.be\/|v\/|e\/|u\/\w+\/|embed\/|v=)([^#\&\?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length === 11) ? match[2] : 'Invalid video URL';
    }

    // Event listeners
    searchInput.addEventListener('input', applyFilters);

    instructorSelect.addEventListener('change', (e) => {
        activeInstructor = e.target.value;
        applyFilters();
    });

    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            const tag = button.dataset.tag;
            if (activeTag === tag) {
                activeTag = '';
                button.classList.remove('active');
            } else {
                filterButtons.forEach(b => b.classList.remove('active'));
                activeTag = tag;
                button.classList.add('active');
            }
            applyFilters();
        });
    });

    shuffleSongBtn.addEventListener('click', () => {
        const pool = currentFiltered.length > 0 ? currentFiltered : songs;
        if (!pool.length) return;
        let pick = pool[Math.floor(Math.random() * pool.length)];
        if (pool.length > 1 && pick.id === currentSongId) {
            pick = pool[(pool.indexOf(pick) + 1) % pool.length];
        }
        playSong(pick, true);
    });

    // Share button
    const shareButton = document.getElementById('shareButton');
    shareButton.addEventListener('click', function() {
        const shareUrl = window.location.href;
        const shareMessage = `Check out this cigar box guitar lesson: ${shareUrl}`;
        if (navigator.share) {
            navigator.share({ title: document.title, text: shareMessage });
        } else {
            copyToClipboard(shareMessage);
        }
    });

    function displayMessage(message) {
        const messageElement = document.createElement('div');
        messageElement.textContent = message;
        messageElement.className = 'cbg-toast';
        document.body.appendChild(messageElement);
        setTimeout(() => messageElement.remove(), 3000);
    }

    function copyToClipboard(text) {
        const textField = document.createElement('textarea');
        textField.value = text;
        document.body.appendChild(textField);
        textField.select();
        document.execCommand('copy');
        document.body.removeChild(textField);
        displayMessage('Link copied to clipboard!');
    }

    // Initial render & song selection
    applyFilters();

    const urlParams = new URLSearchParams(window.location.search);
    const songId = urlParams.get('id');
    const selectedSong = songId ? songs.find(song => song.id.toString() === songId) : null;
    if (selectedSong) {
        playSong(selectedSong, false);
    } else if (songs.length > 0) {
        const randomSong = songs[Math.floor(Math.random() * songs.length)];
        playSong(randomSong, false);
    }
});

// Hello Bar
function hideHelloBar() {
    document.getElementById('helloBar').style.display = 'none';
}
