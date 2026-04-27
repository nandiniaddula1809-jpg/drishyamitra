/**
 * DrishyaMitra AI Agent – Frontend Application
 * Intelligent Photo Management Assistant
 */

// =============================================================
// State
// =============================================================
const API = '';
let currentView = 'gallery';
let allPhotos = [];
let isSearchActive = false;

// =============================================================
// DOM Ready
// =============================================================
document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initUpload();
    initSearch();
    initChat();
    initModals();
    loadPhotos();
    loadAlbumsSidebar();
});

// =============================================================
// Navigation
// =============================================================
function initNavigation() {
    document.querySelectorAll('.nav-item').forEach(btn => {
        btn.addEventListener('click', () => {
            const view = btn.dataset.view;
            switchView(view);
        });
    });
}

function switchView(view) {
    currentView = view;

    // Update nav
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    const activeNav = document.querySelector(`.nav-item[data-view="${view}"]`);
    if (activeNav) activeNav.classList.add('active');

    // Hide all views
    document.getElementById('gallery-view').classList.add('hidden');
    document.getElementById('albums-view').classList.add('hidden');
    document.getElementById('people-view').classList.add('hidden');
    document.getElementById('duplicates-view').classList.add('hidden');
    document.getElementById('upload-zone').classList.add('hidden');

    // Show selected
    switch (view) {
        case 'gallery':
            document.getElementById('gallery-view').classList.remove('hidden');
            loadPhotos();
            break;
        case 'albums':
            document.getElementById('albums-view').classList.remove('hidden');
            loadAlbums();
            break;
        case 'people':
            document.getElementById('people-view').classList.remove('hidden');
            loadPeople();
            break;
        case 'duplicates':
            document.getElementById('duplicates-view').classList.remove('hidden');
            loadDuplicates();
            break;
    }
}

// =============================================================
// Photo Loading & Gallery
// =============================================================
async function loadPhotos() {
    try {
        const res = await fetch(`${API}/api/photos?limit=100`);
        const data = await res.json();
        allPhotos = data.photos || [];
        document.getElementById('total-photo-count').textContent = data.total || 0;
        renderPhotoGrid(allPhotos);
    } catch (err) {
        console.error('Failed to load photos:', err);
    }
}

function renderPhotoGrid(photos, containerId = 'photo-grid') {
    const grid = document.getElementById(containerId);
    const emptyState = document.getElementById('empty-state');

    if (!photos || photos.length === 0) {
        grid.innerHTML = '';
        if (emptyState && !isSearchActive) emptyState.classList.remove('hidden');
        return;
    }

    if (emptyState) emptyState.classList.add('hidden');

    grid.innerHTML = photos.map((photo, idx) => `
        <div class="photo-card ${photo.is_processed ? '' : 'processing'}"
             style="--card-index: ${idx}"
             data-id="${photo.id}"
             onclick="openPhotoModal(${photo.id})">
            <img class="photo-card-image"
                 src="${photo.thumbnail || photo.filepath}"
                 alt="${photo.caption || photo.filename}"
                 loading="lazy"
                 onerror="this.src='${photo.filepath}'">
            <div class="photo-card-overlay">
                <div class="card-tags">
                    ${(photo.tags || []).slice(0, 3).map(t =>
                        `<span class="tag-chip">${t.tag_name}</span>`
                    ).join('')}
                </div>
            </div>
            ${photo.faces && photo.faces.length > 0
                ? `<div class="photo-card-badge">👤 ${photo.faces.length}</div>`
                : ''}
        </div>
    `).join('');
}

// =============================================================
// Upload
// =============================================================
function initUpload() {
    const btnUpload = document.getElementById('btn-upload');
    const btnUploadEmpty = document.getElementById('btn-upload-empty');
    const uploadZone = document.getElementById('upload-zone');
    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('file-input');
    const btnBrowse = document.getElementById('btn-browse');

    btnUpload.addEventListener('click', () => {
        uploadZone.classList.toggle('hidden');
        if (!uploadZone.classList.contains('hidden')) {
            document.getElementById('gallery-view').classList.add('hidden');
        } else {
            document.getElementById('gallery-view').classList.remove('hidden');
        }
    });

    if (btnUploadEmpty) {
        btnUploadEmpty.addEventListener('click', () => {
            uploadZone.classList.remove('hidden');
            document.getElementById('gallery-view').classList.add('hidden');
        });
    }

    btnBrowse.addEventListener('click', () => fileInput.click());

    // Drag and drop
    dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('drag-over');
    });
    dropzone.addEventListener('dragleave', () => {
        dropzone.classList.remove('drag-over');
    });
    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('drag-over');
        if (e.dataTransfer.files.length > 0) {
            uploadFiles(e.dataTransfer.files);
        }
    });
    dropzone.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', () => {
        if (fileInput.files.length > 0) {
            uploadFiles(fileInput.files);
        }
    });
}

async function uploadFiles(files) {
    const progressContainer = document.getElementById('upload-progress');
    const progressFill = document.getElementById('progress-fill');
    const statusText = document.getElementById('upload-status-text');

    progressContainer.classList.remove('hidden');

    const formData = new FormData();
    for (const file of files) {
        formData.append('files', file);
    }

    statusText.textContent = `Uploading ${files.length} photo(s)...`;
    progressFill.style.width = '30%';

    try {
        const res = await fetch(`${API}/api/photos/upload`, {
            method: 'POST',
            body: formData,
        });
        const data = await res.json();

        progressFill.style.width = '100%';
        statusText.textContent = data.message || 'Upload complete!';

        // Wait for processing, then reload
        setTimeout(() => {
            progressContainer.classList.add('hidden');
            progressFill.style.width = '0%';
            document.getElementById('upload-zone').classList.add('hidden');
            document.getElementById('gallery-view').classList.remove('hidden');
            document.getElementById('file-input').value = '';

            // Poll for processing completion
            pollForProcessing(data.uploaded || []);
            loadPhotos();
        }, 1500);

    } catch (err) {
        console.error('Upload failed:', err);
        statusText.textContent = 'Upload failed. Please try again.';
        progressFill.style.width = '0%';
    }
}

async function pollForProcessing(uploadedPhotos) {
    if (uploadedPhotos.length === 0) return;

    let attempts = 0;
    const maxAttempts = 30;

    const interval = setInterval(async () => {
        attempts++;
        if (attempts > maxAttempts) {
            clearInterval(interval);
            return;
        }

        try {
            let allDone = true;
            for (const photo of uploadedPhotos) {
                const res = await fetch(`${API}/api/photos/status/${photo.id}`);
                const data = await res.json();
                if (!data.is_processed) {
                    allDone = false;
                    break;
                }
            }

            if (allDone) {
                clearInterval(interval);
                loadPhotos();
                loadAlbumsSidebar();
            }
        } catch (err) {
            // Ignore polling errors
        }
    }, 2000);
}

// =============================================================
// Search
// =============================================================
function initSearch() {
    const input = document.getElementById('search-input');
    const clearBtn = document.getElementById('search-clear');
    const btnClearSearch = document.getElementById('btn-clear-search');

    let debounceTimer;

    input.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        const q = input.value.trim();
        clearBtn.classList.toggle('hidden', !q);

        if (!q) {
            clearSearch();
            return;
        }

        debounceTimer = setTimeout(() => {
            performSearch(q);
        }, 400);
    });

    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            clearTimeout(debounceTimer);
            const q = input.value.trim();
            if (q) performSearch(q);
        }
    });

    clearBtn.addEventListener('click', () => {
        input.value = '';
        clearBtn.classList.add('hidden');
        clearSearch();
    });

    if (btnClearSearch) {
        btnClearSearch.addEventListener('click', () => {
            input.value = '';
            clearBtn.classList.add('hidden');
            clearSearch();
        });
    }
}

async function performSearch(query) {
    isSearchActive = true;
    switchView('gallery');
    document.getElementById('gallery-title').textContent = 'Search Results';

    try {
        const res = await fetch(`${API}/api/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();

        const info = document.getElementById('search-results-info');
        const infoText = document.getElementById('search-results-text');
        info.classList.remove('hidden');
        infoText.textContent = `Found ${data.total} result(s) for "${query}"`;

        renderPhotoGrid(data.photos || []);

    } catch (err) {
        console.error('Search failed:', err);
    }
}

function clearSearch() {
    isSearchActive = false;
    document.getElementById('gallery-title').textContent = 'All Photos';
    document.getElementById('search-results-info').classList.add('hidden');
    loadPhotos();
}

// =============================================================
// Albums
// =============================================================
async function loadAlbums() {
    try {
        const res = await fetch(`${API}/api/albums`);
        const data = await res.json();
        renderAlbums(data.albums || []);
    } catch (err) {
        console.error('Failed to load albums:', err);
    }
}

function renderAlbums(albums) {
    const grid = document.getElementById('albums-grid');

    if (albums.length === 0) {
        grid.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📁</div>
                <h3>No smart albums yet</h3>
                <p>Upload photos and click "Generate Albums" to auto-create albums based on AI analysis.</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = albums.map(album => `
        <div class="album-card" onclick="openAlbum(${album.id})">
            <img class="album-card-cover"
                 src="${album.cover_photo || '/static/css/style.css'}"
                 alt="${album.name}"
                 onerror="this.style.background='var(--bg-glass)'; this.style.minHeight='120px';">
            <div class="album-card-info">
                <h3>${album.name}</h3>
                <p>${album.photo_count} photo(s) • ${album.album_type}</p>
            </div>
        </div>
    `).join('');
}

async function openAlbum(albumId) {
    try {
        const res = await fetch(`${API}/api/albums/${albumId}`);
        const data = await res.json();

        switchView('gallery');
        document.getElementById('gallery-title').textContent = data.album.name;
        isSearchActive = true;
        renderPhotoGrid(data.photos || []);

    } catch (err) {
        console.error('Failed to open album:', err);
    }
}

async function loadAlbumsSidebar() {
    try {
        const res = await fetch(`${API}/api/albums`);
        const data = await res.json();
        const container = document.getElementById('sidebar-albums-container');

        if (!data.albums || data.albums.length === 0) {
            container.innerHTML = '<p class="empty-text">No albums yet</p>';
            return;
        }

        container.innerHTML = data.albums.slice(0, 8).map(album => `
            <button class="sidebar-album-item" onclick="openAlbum(${album.id})">
                ${album.name} <span style="margin-left:auto;color:var(--text-muted);font-size:12px;">${album.photo_count}</span>
            </button>
        `).join('');

    } catch (err) {
        // Ignore
    }
}

// Generate albums buttons
document.addEventListener('DOMContentLoaded', () => {
    const btn1 = document.getElementById('btn-generate-albums');
    const btn2 = document.getElementById('btn-generate-albums-2');

    async function generateAlbums() {
        try {
            const res = await fetch(`${API}/api/albums/generate`, { method: 'POST' });
            const data = await res.json();
            alert(data.message || 'Albums generated!');
            loadAlbums();
            loadAlbumsSidebar();
        } catch (err) {
            alert('Failed to generate albums.');
        }
    }

    if (btn1) btn1.addEventListener('click', generateAlbums);
    if (btn2) btn2.addEventListener('click', generateAlbums);
});

// =============================================================
// People
// =============================================================
async function loadPeople() {
    try {
        const res = await fetch(`${API}/api/search/people`);
        const data = await res.json();
        renderPeople(data.people || []);
    } catch (err) {
        console.error('Failed to load people:', err);
    }
}

function renderPeople(people) {
    const grid = document.getElementById('people-grid');

    if (people.length === 0) {
        grid.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">👤</div>
                <h3>No people detected yet</h3>
                <p>Upload photos with faces and the AI will detect and group them.</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = people.map(person => `
        <div class="person-card" onclick="searchByPerson('${person.name}')">
            <div class="person-avatar">👤</div>
            <h3>${person.name}</h3>
            <p>${person.photo_count} photo(s)</p>
            <button class="btn-ghost" onclick="event.stopPropagation(); openRenamePerson(${person.id}, '${person.name}')">
                ✏️ Rename
            </button>
        </div>
    `).join('');
}

function searchByPerson(name) {
    document.getElementById('search-input').value = name;
    performSearch(name);
}

// =============================================================
// Rename Person Modal
// =============================================================
function openRenamePerson(personId, currentName) {
    document.getElementById('rename-modal').classList.remove('hidden');
    document.getElementById('rename-input').value = currentName === 'Unknown' ? '' : currentName;
    document.getElementById('rename-person-id').value = personId;
    document.getElementById('rename-input').focus();
}

document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('rename-modal');
    const close = document.getElementById('rename-modal-close');
    const overlay = document.getElementById('rename-modal-overlay');
    const cancel = document.getElementById('btn-rename-cancel');
    const save = document.getElementById('btn-rename-save');

    function closeRenameModal() { modal.classList.add('hidden'); }
    close.addEventListener('click', closeRenameModal);
    overlay.addEventListener('click', closeRenameModal);
    cancel.addEventListener('click', closeRenameModal);

    save.addEventListener('click', async () => {
        const id = document.getElementById('rename-person-id').value;
        const name = document.getElementById('rename-input').value.trim();
        if (!name) return;

        try {
            await fetch(`${API}/api/search/people/${id}?name=${encodeURIComponent(name)}`, { method: 'PUT' });
            closeRenameModal();
            loadPeople();
            loadPhotos();
        } catch (err) {
            alert('Failed to rename person.');
        }
    });
});

// =============================================================
// Duplicates
// =============================================================
async function loadDuplicates() {
    try {
        const res = await fetch(`${API}/api/search/duplicates`);
        const data = await res.json();
        renderDuplicates(data.groups || []);
    } catch (err) {
        console.error('Failed to load duplicates:', err);
    }
}

function renderDuplicates(groups) {
    const container = document.getElementById('duplicates-container');

    if (groups.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">✅</div>
                <h3>No duplicates found</h3>
                <p>Your photo library is clean! No duplicate images were detected.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = groups.map((group, idx) => `
        <div class="duplicate-group">
            <h3>⚠️ Duplicate Group ${idx + 1} (${group.length} similar photos)</h3>
            <div class="photo-grid">
                ${group.map(photo => `
                    <div class="photo-card" style="--card-index: 0">
                        <img class="photo-card-image"
                             src="${photo.thumbnail || photo.filepath}"
                             alt="${photo.filename}"
                             loading="lazy">
                        <div class="photo-card-overlay">
                            <button class="btn-danger" style="font-size:11px;padding:4px 10px;"
                                    onclick="event.stopPropagation(); deletePhoto(${photo.id})">
                                🗑️ Remove
                            </button>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `).join('');
}

// =============================================================
// Photo Detail Modal
// =============================================================
function initModals() {
    const modal = document.getElementById('photo-modal');
    const close = document.getElementById('modal-close');
    const overlay = document.getElementById('modal-overlay');

    close.addEventListener('click', () => modal.classList.add('hidden'));
    overlay.addEventListener('click', () => modal.classList.add('hidden'));

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            modal.classList.add('hidden');
            document.getElementById('rename-modal').classList.add('hidden');
        }
    });

    document.getElementById('btn-delete-photo').addEventListener('click', async () => {
        const id = modal.dataset.photoId;
        if (id && confirm('Delete this photo permanently?')) {
            await deletePhoto(parseInt(id));
            modal.classList.add('hidden');
        }
    });

    document.getElementById('btn-refresh').addEventListener('click', () => {
        loadPhotos();
    });
}

async function openPhotoModal(photoId) {
    try {
        const res = await fetch(`${API}/api/photos/${photoId}`);
        const photo = await res.json();

        const modal = document.getElementById('photo-modal');
        modal.dataset.photoId = photoId;

        document.getElementById('modal-image').src = photo.filepath;
        document.getElementById('modal-filename').textContent = photo.filename;
        document.getElementById('modal-caption').textContent = photo.caption || 'No caption generated yet.';

        // Tags
        const tagsContainer = document.getElementById('modal-tags');
        if (photo.tags && photo.tags.length > 0) {
            tagsContainer.innerHTML = photo.tags.map(t => `
                <span class="tag-badge">
                    ${t.tag_name}
                    <span class="tag-confidence">${Math.round(t.confidence * 100)}%</span>
                </span>
            `).join('');
        } else {
            tagsContainer.innerHTML = '<span class="empty-text">No tags detected</span>';
        }

        // Faces
        const facesContainer = document.getElementById('modal-faces');
        if (photo.faces && photo.faces.length > 0) {
            facesContainer.innerHTML = photo.faces.map(f => `
                <div class="face-badge">
                    <span class="face-icon">👤</span>
                    ${f.person_name || 'Unknown'}
                </div>
            `).join('');
        } else {
            facesContainer.innerHTML = '<span class="empty-text">No faces detected</span>';
        }

        // Meta
        const metaContainer = document.getElementById('modal-meta');
        metaContainer.innerHTML = `
            <div class="meta-row">
                <span class="label">Dimensions</span>
                <span>${photo.width || '?'} × ${photo.height || '?'}</span>
            </div>
            <div class="meta-row">
                <span class="label">File Size</span>
                <span>${photo.file_size ? formatBytes(photo.file_size) : 'Unknown'}</span>
            </div>
            <div class="meta-row">
                <span class="label">Uploaded</span>
                <span>${photo.upload_date ? new Date(photo.upload_date).toLocaleDateString() : 'Unknown'}</span>
            </div>
            <div class="meta-row">
                <span class="label">Processed</span>
                <span>${photo.is_processed ? '✅ Yes' : '⏳ Processing...'}</span>
            </div>
        `;

        modal.classList.remove('hidden');

    } catch (err) {
        console.error('Failed to open photo modal:', err);
    }
}

async function deletePhoto(photoId) {
    try {
        await fetch(`${API}/api/photos/${photoId}`, { method: 'DELETE' });
        loadPhotos();
    } catch (err) {
        console.error('Failed to delete photo:', err);
    }
}

function formatBytes(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

// =============================================================
// Chat
// =============================================================
function initChat() {
    const toggle = document.getElementById('btn-toggle-chat');
    const panel = document.getElementById('chat-panel');
    const close = document.getElementById('btn-close-chat');
    const input = document.getElementById('chat-input');
    const sendBtn = document.getElementById('btn-send-chat');

    toggle.addEventListener('click', () => {
        panel.classList.remove('hidden');
        // Use requestAnimationFrame to ensure the hidden class is removed before toggling visible
        requestAnimationFrame(() => {
            panel.classList.toggle('visible');
        });
    });

    close.addEventListener('click', () => {
        panel.classList.remove('visible');
    });

    function sendMessage() {
        const text = input.value.trim();
        if (!text) return;
        input.value = '';
        addChatMessage('user', text);
        fetchChatResponse(text);
    }

    sendBtn.addEventListener('click', sendMessage);
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') sendMessage();
    });
}

function addChatMessage(role, text, photos = []) {
    const container = document.getElementById('chat-messages');
    const div = document.createElement('div');
    div.className = `chat-message ${role}`;

    let photosHtml = '';
    if (photos && photos.length > 0) {
        photosHtml = `
            <div class="chat-photos-strip">
                ${photos.slice(0, 6).map(p => `
                    <img class="chat-photo-thumb"
                         src="${p.thumbnail || p.filepath}"
                         alt="${p.filename}"
                         onclick="openPhotoModal(${p.id})"
                         onerror="this.src='${p.filepath}'">
                `).join('')}
            </div>
        `;
    }

    // Parse basic markdown bold
    const formattedText = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');

    div.innerHTML = `
        <div class="chat-avatar">${role === 'user' ? '👤' : '🤖'}</div>
        <div class="chat-bubble">
            ${formattedText}
            ${photosHtml}
        </div>
    `;

    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
}

async function fetchChatResponse(message) {
    try {
        const res = await fetch(`${API}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message }),
        });
        const data = await res.json();
        addChatMessage('bot', data.response || 'I encountered an error.', data.photos || []);
    } catch (err) {
        addChatMessage('bot', 'Sorry, I encountered an error. Please try again.');
    }
}
