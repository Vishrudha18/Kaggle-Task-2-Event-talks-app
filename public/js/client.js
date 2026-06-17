/* ==========================================================================
   BigQuery Release Notes Tracker - Client-side Logic (Vanilla JS)
   ========================================================================== */

// App State
let state = {
    updates: [],
    filteredUpdates: [],
    selectedUpdate: null,
    activeCategory: 'all',
    searchQuery: '',
    lastSynced: null
};

// DOM Elements
const elements = {
    refreshBtn: document.getElementById('refresh-btn'),
    syncText: document.getElementById('sync-text'),
    searchInput: document.getElementById('search-input'),
    searchClearBtn: document.getElementById('search-clear-btn'),
    categoryFilters: document.getElementById('category-filters'),
    notesContainer: document.getElementById('notes-container'),
    shimmerLoader: document.getElementById('shimmer-loader'),
    emptyState: document.getElementById('empty-state'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),
    
    // Category Badges in Filter
    badgeAll: document.getElementById('badge-all'),
    badgeFeature: document.getElementById('badge-feature'),
    badgeAnnouncement: document.getElementById('badge-announcement'),
    badgeIssue: document.getElementById('badge-issue'),
    badgeDeprecated: document.getElementById('badge-deprecated'),
    
    // Composer elements
    composerSidebar: document.getElementById('composer-sidebar'),
    composerEmptyState: document.getElementById('composer-empty-state'),
    composerActiveState: document.getElementById('composer-active-state'),
    composerBadge: document.getElementById('composer-update-badge'),
    composerDate: document.getElementById('composer-update-date'),
    composerSnippetText: document.getElementById('composer-snippet-text'),
    tweetTextarea: document.getElementById('tweet-textarea'),
    charCount: document.getElementById('char-count'),
    tweetAutoFillBtn: document.getElementById('tweet-auto-fill-btn'),
    hashtagBtns: document.querySelectorAll('.hashtag-btn'),
    cancelSelectionBtn: document.getElementById('cancel-selection-btn'),
    sendTweetBtn: document.getElementById('send-tweet-btn')
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    fetchReleaseNotes();
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    // Refresh button
    elements.refreshBtn.addEventListener('click', () => {
        fetchReleaseNotes();
    });

    // Search Input
    elements.searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value.toLowerCase().trim();
        
        // Show/hide clear button
        if (state.searchQuery.length > 0) {
            elements.searchClearBtn.style.display = 'flex';
        } else {
            elements.searchClearBtn.style.display = 'none';
        }
        
        applyFiltersAndSearch();
    });

    // Clear Search Button
    elements.searchClearBtn.addEventListener('click', () => {
        elements.searchInput.value = '';
        state.searchQuery = '';
        elements.searchClearBtn.style.display = 'none';
        applyFiltersAndSearch();
        elements.searchInput.focus();
    });

    // Category Tags
    elements.categoryFilters.addEventListener('click', (e) => {
        const targetBtn = e.target.closest('.filter-tag');
        if (!targetBtn) return;
        
        // Update active class
        document.querySelectorAll('.filter-tag').forEach(btn => btn.classList.remove('active'));
        targetBtn.classList.add('active');
        
        state.activeCategory = targetBtn.dataset.category;
        applyFiltersAndSearch();
    });

    // Reset Filters button
    elements.resetFiltersBtn.addEventListener('click', () => {
        // Reset Search
        elements.searchInput.value = '';
        state.searchQuery = '';
        elements.searchClearBtn.style.display = 'none';
        
        // Reset category
        document.querySelectorAll('.filter-tag').forEach(btn => btn.classList.remove('active'));
        const allBtn = document.querySelector('[data-category="all"]');
        if (allBtn) allBtn.classList.add('active');
        state.activeCategory = 'all';
        
        applyFiltersAndSearch();
    });

    // Tweet text editor character count and validation
    elements.tweetTextarea.addEventListener('input', () => {
        updateCharacterCount();
    });

    // Auto-draft fill button
    elements.tweetAutoFillBtn.addEventListener('click', () => {
        if (state.selectedUpdate) {
            resetTweetToAutoDraft(state.selectedUpdate);
        }
    });

    // Hashtags quick selection clicks
    elements.hashtagBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const hashtag = btn.dataset.tag;
            const currentVal = elements.tweetTextarea.value;
            
            // Check if hashtag already in text
            if (currentVal.includes(hashtag)) return;
            
            // Add hashtag with spacing
            const connector = currentVal.endsWith(' ') || currentVal.length === 0 ? '' : ' ';
            
            // Verify if it exceeds max limit before adding
            if ((currentVal + connector + hashtag).length <= 280) {
                elements.tweetTextarea.value = currentVal + connector + hashtag;
                updateCharacterCount();
            }
        });
    });

    // Cancel selection button
    elements.cancelSelectionBtn.addEventListener('click', () => {
        clearSelection();
    });

    // Send Tweet to X
    elements.sendTweetBtn.addEventListener('click', () => {
        if (!state.selectedUpdate) return;
        
        const tweetText = elements.tweetTextarea.value.trim();
        if (tweetText.length === 0) return;
        if (tweetText.length > 280) {
            alert("Your tweet exceeds the 280-character limit.");
            return;
        }

        const twitterIntentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
        window.open(twitterIntentUrl, '_blank', 'noopener,noreferrer');
    });
}

// Fetch release notes from backend API
async function fetchReleaseNotes() {
    // Visual indicators
    elements.refreshBtn.classList.add('btn-loading');
    elements.refreshBtn.disabled = true;
    elements.shimmerLoader.style.display = 'flex';
    elements.notesContainer.style.display = 'none';
    elements.emptyState.style.display = 'none';
    elements.syncText.textContent = "Fetching feed updates...";

    try {
        const response = await fetch('/api/release-notes');
        if (!response.ok) {
            throw new Error(`Server returned HTTP ${response.status}`);
        }
        
        const data = await response.json();
        
        state.updates = data.updates || [];
        state.lastSynced = new Date();
        
        // Update synced timestamp on UI
        const timeStr = state.lastSynced.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        elements.syncText.textContent = `Last synced at ${timeStr}`;
        elements.syncText.classList.remove('out-of-sync');
        document.querySelector('.pulse-indicator').classList.remove('out-of-sync');

        // Apply search & filters and update UI counts
        updateCategoryBadgeCounts();
        applyFiltersAndSearch();

    } catch (err) {
        console.error('Error fetching release notes:', err);
        elements.syncText.textContent = "Sync failed. Network error.";
        elements.syncText.classList.add('out-of-sync');
        document.querySelector('.pulse-indicator').classList.add('out-of-sync');
        
        // Display fallback empty state if we have no loaded data
        if (state.updates.length === 0) {
            elements.notesContainer.innerHTML = '';
            elements.emptyState.style.display = 'flex';
        }
    } finally {
        elements.refreshBtn.classList.remove('btn-loading');
        elements.refreshBtn.disabled = false;
        elements.shimmerLoader.style.display = 'none';
    }
}

// Update filter counts
function updateCategoryBadgeCounts() {
    const counts = {
        all: state.updates.length,
        Feature: 0,
        Announcement: 0,
        Issue: 0,
        Deprecated: 0
    };

    state.updates.forEach(item => {
        const type = item.type;
        if (counts[type] !== undefined) {
            counts[type]++;
        }
    });

    elements.badgeAll.textContent = counts.all;
    elements.badgeFeature.textContent = counts.Feature;
    elements.badgeAnnouncement.textContent = counts.Announcement;
    elements.badgeIssue.textContent = counts.Issue;
    elements.badgeDeprecated.textContent = counts.Deprecated;
}

// Filter and Search processor
function applyFiltersAndSearch() {
    state.filteredUpdates = state.updates.filter(item => {
        // 1. Filter by category
        const matchesCategory = (state.activeCategory === 'all' || item.type === state.activeCategory);
        
        // 2. Filter by search query
        const matchesSearch = !state.searchQuery || 
            item.type.toLowerCase().includes(state.searchQuery) ||
            item.date.toLowerCase().includes(state.searchQuery) ||
            item.plainText.toLowerCase().includes(state.searchQuery);

        return matchesCategory && matchesSearch;
    });

    renderReleaseNotes();
}

// Render filtered cards to the container
function renderReleaseNotes() {
    elements.notesContainer.innerHTML = '';
    
    if (state.filteredUpdates.length === 0) {
        elements.emptyState.style.display = 'flex';
        elements.notesContainer.style.display = 'none';
        return;
    }

    elements.emptyState.style.display = 'none';
    elements.notesContainer.style.display = 'grid';

    state.filteredUpdates.forEach(item => {
        const card = document.createElement('article');
        card.className = `card note-card type-${item.type.toLowerCase()}`;
        card.dataset.id = item.id;
        
        if (state.selectedUpdate && state.selectedUpdate.id === item.id) {
            card.classList.add('selected');
        }

        // Setup badge class name
        let badgeClass = 'badge-general';
        if (item.type === 'Feature') badgeClass = 'badge-feature';
        if (item.type === 'Announcement') badgeClass = 'badge-announcement';
        if (item.type === 'Issue') badgeClass = 'badge-issue';
        if (item.type === 'Deprecated') badgeClass = 'badge-deprecated';

        card.innerHTML = `
            <div class="note-header">
                <span class="badge-type ${badgeClass}">${item.type}</span>
                <div class="note-date-badge">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                    </svg>
                    <span>${item.date}</span>
                </div>
            </div>
            <div class="note-body">${item.body}</div>
            <div class="note-footer">
                <a href="${item.link}" target="_blank" rel="noopener" class="note-card-link" title="Open official GCP documentation release page">
                    <span>docs.cloud.google.com</span>
                    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
                    </svg>
                </a>
                <div class="note-action-btns">
                    <button class="btn btn-secondary btn-xs btn-copy" data-text="${encodeURIComponent(item.plainText)}" title="Copy text to clipboard">
                        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                        </svg>
                        <span>Copy</span>
                    </button>
                    <button class="btn btn-primary btn-xs btn-select-tweet" title="Compose a Tweet about this update">
                        <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                        </svg>
                        <span>Share & Tweet</span>
                    </button>
                </div>
            </div>
        `;

        // Card Selection Event (clicking card select it in composer)
        card.addEventListener('click', (e) => {
            // Prevent trigger if they clicked a link or copy button
            if (e.target.closest('a') || e.target.closest('.btn-copy')) {
                return;
            }
            selectUpdateForTweet(item);
        });

        // Copy button event handler
        const copyBtn = card.querySelector('.btn-copy');
        copyBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const textToCopy = decodeURIComponent(copyBtn.dataset.text);
            copyTextToClipboard(textToCopy, copyBtn);
        });

        // "Share & Tweet" button event
        const shareBtn = card.querySelector('.btn-select-tweet');
        shareBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            selectUpdateForTweet(item);
            
            // On mobile, expand sidebar drawer
            if (window.innerWidth <= 1024) {
                elements.composerSidebar.classList.add('open');
            }
        });

        elements.notesContainer.appendChild(card);
    });
}

// Select an update to load into the Composer Sidebar
function selectUpdateForTweet(item) {
    state.selectedUpdate = item;
    
    // Highlight active card
    document.querySelectorAll('.note-card').forEach(card => {
        if (card.dataset.id === item.id) {
            card.classList.add('selected');
        } else {
            card.classList.remove('selected');
        }
    });

    // Populate Sidebar Details
    elements.composerBadge.textContent = item.type;
    elements.composerBadge.className = `badge-type badge-${item.type.toLowerCase()}`;
    elements.composerDate.textContent = item.date;
    elements.composerSnippetText.textContent = item.plainText;
    
    // Set auto draft text
    resetTweetToAutoDraft(item);
    
    // Toggle composer view
    elements.composerEmptyState.style.display = 'none';
    elements.composerActiveState.style.display = 'flex';
}

// Clear active composer selection
function clearSelection() {
    state.selectedUpdate = null;
    document.querySelectorAll('.note-card').forEach(card => card.classList.remove('selected'));
    
    // Hide drawer on mobile
    elements.composerSidebar.classList.remove('open');
    
    elements.composerActiveState.style.display = 'none';
    elements.composerEmptyState.style.display = 'flex';
}

// Helper to construct auto-tweet formatted draft with perfect character constraints
function resetTweetToAutoDraft(item) {
    const hashtags = " #BigQuery #GoogleCloud";
    const linkSuffix = `\n\nDetails: ${item.link}`;
    const headerPrefix = `📢 ${item.type} (${item.date}): `;
    
    // Calculate space for description body
    const maxDescLength = 280 - headerPrefix.length - linkSuffix.length - hashtags.length;
    
    let description = item.plainText;
    if (description.length > maxDescLength) {
        description = description.substring(0, maxDescLength - 3) + "...";
    }
    
    const draftText = `${headerPrefix}${description}${linkSuffix}${hashtags}`;
    elements.tweetTextarea.value = draftText;
    
    updateCharacterCount();
}

// Character counter styling updates
function updateCharacterCount() {
    const length = elements.tweetTextarea.value.length;
    elements.charCount.textContent = length;
    
    // Update styling depending on limit proximity
    if (length > 280) {
        elements.charCount.className = 'error';
        elements.sendTweetBtn.disabled = true;
    } else if (length >= 260) {
        elements.charCount.className = 'warning';
        elements.sendTweetBtn.disabled = false;
    } else {
        elements.charCount.className = '';
        elements.sendTweetBtn.disabled = false;
    }
}

// Helper: Copy Text utility with instant UI success response
function copyTextToClipboard(text, buttonEl) {
    if (!navigator.clipboard) {
        // Fallback for older browsers
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        try {
            document.execCommand('copy');
            showCopySuccess(buttonEl);
        } catch (err) {
            console.error('Fallback copy failed', err);
        }
        document.body.removeChild(textarea);
        return;
    }

    navigator.clipboard.writeText(text).then(() => {
        showCopySuccess(buttonEl);
    }, (err) => {
        console.error('Could not copy text: ', err);
    });
}

// Temporary "Copied!" button feedback animation
function showCopySuccess(buttonEl) {
    const originalContent = buttonEl.innerHTML;
    buttonEl.classList.add('btn-success');
    buttonEl.innerHTML = `
        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"/>
        </svg>
        <span style="color: #10b981;">Copied!</span>
    `;
    buttonEl.disabled = true;
    
    setTimeout(() => {
        buttonEl.classList.remove('btn-success');
        buttonEl.innerHTML = originalContent;
        buttonEl.disabled = false;
    }, 1500);
}
