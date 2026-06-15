/* ═══════════════════════════════════════════════════════════
   WINDOWS 7 AERO GLASS PORTFOLIO — CORE ENGINE
   Handles: Dragging, Focus, Clock, Start Menu, Tab Navigation
   ═══════════════════════════════════════════════════════════ */

(function () {
    'use strict';

    // ── State ────────────────────────────────────────────────
    let topZ = 100;
    let activeWindow = null;
    let startMenuOpen = false;

    // ── DOM References ───────────────────────────────────────
    const desktop = document.getElementById('desktop');
    const taskbarApps = document.getElementById('taskbar-apps');
    const startBtn = document.getElementById('start-button');
    const startMenu = document.getElementById('start-menu');
    const clockTime = document.getElementById('clock-time');
    const clockDate = document.getElementById('clock-date');

    const windows = document.querySelectorAll('.app-window');
    const desktopIcons = document.querySelectorAll('.desktop-icon');

    // ── Window Title → Taskbar label mapping ─────────────────
    const windowMeta = {
        'skills-window':   { label: 'My Skills',        icon: '📁' },
        'projects-window': { label: 'Projects Archive',  icon: '📄' },
        'cmd-window':      { label: 'Command Prompt',    icon: '💻' },
        'about-window':    { label: 'About Me',          icon: '👤' }
    };

    // ═════════════════════════════════════════════════════════
    //  1. SYSTEM CLOCK
    // ═════════════════════════════════════════════════════════
    function updateClock() {
        const now = new Date();
        let hours = now.getHours();
        const mins = now.getMinutes().toString().padStart(2, '0');
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12 || 12;

        clockTime.textContent = `${hours}:${mins} ${ampm}`;

        const month = now.getMonth() + 1;
        const day = now.getDate();
        const year = now.getFullYear();
        clockDate.textContent = `${month}/${day}/${year}`;
    }

    updateClock();
    setInterval(updateClock, 1000);

    // ═════════════════════════════════════════════════════════
    //  2. WINDOW FOCUS MANAGEMENT
    // ═════════════════════════════════════════════════════════
    function focusWindow(win) {
        if (!win) return;
        windows.forEach(w => w.classList.remove('focused'));
        win.classList.add('focused');
        topZ++;
        win.style.zIndex = topZ;
        activeWindow = win.id;

        // Update taskbar active state
        document.querySelectorAll('.taskbar-item').forEach(ti => {
            ti.classList.toggle('active', ti.dataset.window === win.id);
        });
    }

    // ═════════════════════════════════════════════════════════
    //  3. OPEN / CLOSE WINDOWS
    // ═════════════════════════════════════════════════════════
    function openWindow(id) {
        const win = document.getElementById(id);
        if (!win) return;

        if (win.style.display === 'none' || !win.style.display) {
            win.style.display = 'flex';
            win.classList.add('opening');
            setTimeout(() => win.classList.remove('opening'), 260);
        }

        focusWindow(win);
        ensureTaskbarItem(id);
        closeStartMenu();
    }

    function closeWindow(id) {
        const win = document.getElementById(id);
        if (!win) return;

        win.classList.add('closing');
        setTimeout(() => {
            win.style.display = 'none';
            win.classList.remove('closing', 'focused');
            removeTaskbarItem(id);
        }, 200);
    }

    // ═════════════════════════════════════════════════════════
    //  4. TASKBAR ITEM MANAGEMENT
    // ═════════════════════════════════════════════════════════
    function ensureTaskbarItem(windowId) {
        if (document.querySelector(`.taskbar-item[data-window="${windowId}"]`)) return;

        const meta = windowMeta[windowId];
        if (!meta) return;

        const item = document.createElement('div');
        item.className = 'taskbar-item active';
        item.dataset.window = windowId;
        item.innerHTML = `
            <span class="taskbar-item-icon">${meta.icon}</span>
            <span class="taskbar-item-text">${meta.label}</span>
        `;
        item.addEventListener('click', () => {
            const win = document.getElementById(windowId);
            if (win.style.display === 'none') {
                openWindow(windowId);
            } else if (win.classList.contains('focused')) {
                // Minimize behavior — hide if already focused
                win.style.display = 'none';
                win.classList.remove('focused');
                item.classList.remove('active');
            } else {
                focusWindow(win);
            }
        });

        taskbarApps.appendChild(item);
    }

    function removeTaskbarItem(windowId) {
        const item = document.querySelector(`.taskbar-item[data-window="${windowId}"]`);
        if (item) item.remove();
    }

    // ═════════════════════════════════════════════════════════
    //  5. DRAGGABLE WINDOWS
    // ═════════════════════════════════════════════════════════
    function makeDraggable(win) {
        const titleBar = win.querySelector('.title-bar');
        if (!titleBar) return;

        let isDragging = false;
        let offsetX = 0;
        let offsetY = 0;

        titleBar.addEventListener('mousedown', (e) => {
            // Ignore clicks on buttons
            if (e.target.closest('.title-bar-controls')) return;

            isDragging = true;
            offsetX = e.clientX - win.offsetLeft;
            offsetY = e.clientY - win.offsetTop;

            focusWindow(win);
            document.body.style.cursor = 'grabbing';
            e.preventDefault();
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;

            let newX = e.clientX - offsetX;
            let newY = e.clientY - offsetY;

            // Clamp to viewport
            const maxX = window.innerWidth - 50;
            const maxY = window.innerHeight - 88; // taskbar height
            newX = Math.max(-win.offsetWidth + 100, Math.min(newX, maxX));
            newY = Math.max(0, Math.min(newY, maxY));

            win.style.left = newX + 'px';
            win.style.top = newY + 'px';
        });

        document.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                document.body.style.cursor = '';
            }
        });
    }

    // ═════════════════════════════════════════════════════════
    //  6. RESIZE HANDLES
    // ═════════════════════════════════════════════════════════
    function makeResizable(win) {
        const handle = document.createElement('div');
        handle.className = 'resize-handle';
        win.appendChild(handle);

        let isResizing = false;
        let startX, startY, startW, startH;

        handle.addEventListener('mousedown', (e) => {
            isResizing = true;
            startX = e.clientX;
            startY = e.clientY;
            startW = win.offsetWidth;
            startH = win.offsetHeight;
            focusWindow(win);
            e.preventDefault();
            e.stopPropagation();
        });

        document.addEventListener('mousemove', (e) => {
            if (!isResizing) return;
            const newW = Math.max(400, startW + (e.clientX - startX));
            const newH = Math.max(250, startH + (e.clientY - startY));
            win.style.width = newW + 'px';
            win.style.height = newH + 'px';
        });

        document.addEventListener('mouseup', () => {
            isResizing = false;
        });
    }

    // ═════════════════════════════════════════════════════════
    //  7. START MENU
    // ═════════════════════════════════════════════════════════
    function toggleStartMenu() {
        startMenuOpen = !startMenuOpen;
        startMenu.classList.toggle('visible', startMenuOpen);
        startBtn.classList.toggle('active', startMenuOpen);
    }

    function closeStartMenu() {
        startMenuOpen = false;
        startMenu.classList.remove('visible');
        startBtn.classList.remove('active');
    }

    startBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleStartMenu();
    });

    // Close start menu when clicking elsewhere
    document.addEventListener('click', (e) => {
        if (startMenuOpen && !startMenu.contains(e.target) && e.target !== startBtn) {
            closeStartMenu();
        }
    });

    // ═════════════════════════════════════════════════════════
    //  8. SKILLS TAB NAVIGATION
    // ═════════════════════════════════════════════════════════
    const sidebarItems = document.querySelectorAll('.sidebar-section li[data-tab]');
    const skillTabs = document.querySelectorAll('.skill-tab');

    sidebarItems.forEach(item => {
        item.addEventListener('click', () => {
            const tabId = item.dataset.tab;

            sidebarItems.forEach(s => s.classList.remove('active'));
            item.classList.add('active');

            skillTabs.forEach(t => t.classList.remove('active'));
            const target = document.getElementById('tab-' + tabId);
            if (target) target.classList.add('active');
        });
    });

    // ═════════════════════════════════════════════════════════
    //  9. INITIALIZE ALL WINDOWS
    // ═════════════════════════════════════════════════════════
    windows.forEach(win => {
        // Make draggable
        makeDraggable(win);

        // Make resizable
        makeResizable(win);

        // Focus on click
        win.addEventListener('mousedown', () => focusWindow(win));

        // Close button
        const closeBtn = win.querySelector('.btn-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                closeWindow(win.id);
            });
        }

        // Minimize button
        const minBtn = win.querySelector('.btn-minimize');
        if (minBtn) {
            minBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                win.style.display = 'none';
                win.classList.remove('focused');
                const tbItem = document.querySelector(`.taskbar-item[data-window="${win.id}"]`);
                if (tbItem) tbItem.classList.remove('active');
            });
        }
    });

    // ═════════════════════════════════════════════════════════
    //  10. DESKTOP ICON DOUBLE-CLICK
    // ═════════════════════════════════════════════════════════
    desktopIcons.forEach(icon => {
        icon.addEventListener('dblclick', () => {
            const windowId = icon.dataset.window;
            if (windowId) openWindow(windowId);
        });

        // Single click just selects (focus style via CSS)
        icon.addEventListener('click', () => {
            desktopIcons.forEach(i => i.classList.remove('selected'));
            icon.classList.add('selected');
        });
    });

    // ═════════════════════════════════════════════════════════
    //  11. START MENU ITEM CLICKS
    // ═════════════════════════════════════════════════════════
    document.querySelectorAll('#start-menu [data-window]').forEach(item => {
        item.addEventListener('click', () => {
            openWindow(item.dataset.window);
        });
    });

    // ═════════════════════════════════════════════════════════
    //  12. SHUTDOWN ANIMATION (Easter egg)
    // ═════════════════════════════════════════════════════════
    const shutdownBtn = document.getElementById('shutdown-btn');
    if (shutdownBtn) {
        shutdownBtn.addEventListener('click', () => {
            closeStartMenu();
            const overlay = document.createElement('div');
            overlay.style.cssText = `
                position: fixed; inset: 0; background: #000;
                z-index: 99999; opacity: 0;
                transition: opacity 1.5s ease;
                display: flex; align-items: center; justify-content: center;
                flex-direction: column; gap: 16px;
            `;
            overlay.innerHTML = `
                <div style="
                    width: 40px; height: 40px;
                    border: 3px solid rgba(100,170,240,0.3);
                    border-top-color: #5DADE2;
                    border-radius: 50%;
                    animation: spin 1s linear infinite;
                "></div>
                <span style="color: rgba(255,255,255,0.6); font-family: 'Segoe UI', sans-serif; font-size: 14px;">
                    Shutting down...
                </span>
                <style>@keyframes spin { to { transform: rotate(360deg); } }</style>
            `;
            document.body.appendChild(overlay);
            requestAnimationFrame(() => overlay.style.opacity = '1');

            setTimeout(() => {
                overlay.innerHTML = `
                    <span style="color: rgba(255,255,255,0.4); font-family: 'Segoe UI', sans-serif; font-size: 13px;">
                        Thank you for visiting Soham's Portfolio.<br>
                        <span style="font-size:11px; opacity:0.5;">Click anywhere to restart.</span>
                    </span>
                `;
                overlay.addEventListener('click', () => {
                    overlay.style.opacity = '0';
                    setTimeout(() => overlay.remove(), 600);
                });
            }, 2500);
        });
    }

    // ═════════════════════════════════════════════════════════
    //  13. AUTO-OPEN "About Me" ON LOAD
    // ═════════════════════════════════════════════════════════
    setTimeout(() => openWindow('about-window'), 400);
    setTimeout(() => openWindow('cmd-window'), 700);

})();
