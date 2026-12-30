'use strict';

/* ============================================================================
   12. START APLIKACE
   ============================================================================ */
window.addEventListener('DOMContentLoaded', () => {
    loadSettings();
    initClockTicks();
    initFlipClock();
    updateClock();
    initBoardDOM();
    applySettingsToUI();
    initEventListeners();
    updateDictBadgeUI();

    // Pokus o okamžité zapnutí obou zvukových engine (klapání + rozhlas HIS) hned po spuštění
    if (state.soundEnabled) {
        SoundEngine.tryAutoStart();
        HisRailwayAnnouncer.unlockAudio();
    }

    // Načtení živých číselníků CIS JŘ (stanice + dopravci) a seznamu SŽ na pozadí
    if (getActiveProxyUrl()) {
        loadHisDictionariesFromWorker(null).catch(() => {});
        loadSzStationList(null).catch(() => {});
    }

    // Každou sekundu: hodiny, odpočet a kontrola odjetých vlaků
    setInterval(() => {
        updateClock();
        pruneDepartedTrains();
        if (state.countdown % 10 === 0 && !state.liveBoardStale) {
            HisRailwayAnnouncer.evaluateBoardTriggers(state.departuresQueue, state.boardMode === 'arr', true);
        }
        state.countdown = Math.max(0, Math.ceil((state.nextRefreshAt - Date.now()) / 1000));
        if (state.countdown <= 0) {
            scheduleNextRefresh();
            loadDepartures(true);
        }
        document.getElementById('countdownText').textContent = String(state.countdown);
    }, 1000);

    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => syncStationSignSize(state.stationQuery)).catch(() => {});
    }
    loadDepartures(false);
});

// Offline režim a instalace na plochu (jen přes http/https, ne přes file://).
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
}
