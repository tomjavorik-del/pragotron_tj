'use strict';

/* ============================================================================
   11. OVLÁDÁNÍ UI A UDÁLOSTI
   ============================================================================ */
function updateSoundButtonUI() {
    const btn = document.getElementById('btnSound');
    const icon = document.getElementById('soundIcon');
    const text = document.getElementById('soundText');
    btn.classList.remove('btn-active', 'btn-attention');

    if (state.soundEnabled) {
        icon.textContent = '🔊';
        text.textContent = 'Zvuk zap';
        btn.classList.add('btn-active');
    } else {
        icon.textContent = '🔇';
        text.textContent = 'Zvuk vyp';
    }
}

function updateBoardModeUI() {
    const isArr = state.boardMode === 'arr';
    document.getElementById('btnModeDep').classList.toggle('active', !isArr);
    document.getElementById('btnModeArr').classList.toggle('active', isArr);
    document.getElementById('boardMainTitle').textContent = isArr ? 'PŘÍJEZD' : 'ODJEZD';
    document.getElementById('hdrDest').textContent = isArr ? 'VÝCHOZÍ STANICE' : 'CÍLOVÁ STANICE';
    const hdrVia = document.getElementById('hdrVia');
    if (hdrVia) hdrVia.textContent = isArr ? 'PŘES' : 'SMĚR JÍZDY';
    document.getElementById('hdrTime').textContent = isArr ? 'PRAV. PŘÍJEZD' : 'PRAV. ODJEZD';
    document.querySelectorAll('.slot-dest .mobile-slot-label').forEach(el => {
        el.textContent = isArr ? 'Výchozí stanice' : 'Cílová stanice';
    });
    document.querySelectorAll('.slot-via .mobile-slot-label').forEach(el => {
        el.textContent = isArr ? 'Přes' : 'Směr jízdy';
    });
    document.querySelectorAll('.slot-time .mobile-slot-label').forEach(el => {
        el.textContent = isArr ? 'Příjezd' : 'Odjezd';
    });
}

function openTrainModal(item) {
    state.activeModalItem = item;
    const isArr = state.boardMode === 'arr';
    const badge = document.getElementById('modalTrainBadge');
    badge.textContent = item.trainNumber || item.type || 'Vlak';
    badge.className = 'train-badge' + (RED_TYPES.has(item.type) ? ' is-red' : BLUE_TYPES.has(item.type) ? ' is-blue' : '');

    const lineEl = document.getElementById('modalLinePill');
    if (item.line) {
        lineEl.textContent = `Linka ${item.line}`;
        lineEl.style.display = 'inline-block';
    } else {
        lineEl.style.display = 'none';
    }

    document.getElementById('modalOperator').textContent = item.operator || '';
    document.getElementById('modalRouteLabel').textContent = isArr ? 'Výchozí stanice (odkud)' : 'Cílová stanice (kam)';
    document.getElementById('modalDestTitle').textContent = item.dest || '—';
    document.getElementById('modalTimeLabel').textContent = isArr ? 'Prav. příjezd' : 'Prav. odjezd';
    document.getElementById('modalTimeVal').textContent = `${item.hour}:${item.minute}`;

    const delayEl = document.getElementById('modalDelayVal');
    if (item.isCancelled || item.delay === 'ZRUŠ') {
        delayEl.textContent = 'Odřeknut';
        delayEl.classList.add('is-delay');
    } else {
        delayEl.textContent = item.delayMin > 0 ? `+${item.delayMin} min` : 'Včas';
        delayEl.classList.toggle('is-delay', item.delayMin > 0);
    }

    document.getElementById('modalPlatVal').textContent = item.platform || '—';

    const viaSec = document.getElementById('modalViaSection');
    if (item.fullVia) {
        document.getElementById('modalViaList').textContent = item.fullVia;
        viaSec.style.display = 'block';
    } else {
        viaSec.style.display = 'none';
    }

    const noteSec = document.getElementById('modalNoteSection');
    if (item.notes) {
        document.getElementById('modalNoteBox').textContent = item.notes;
        noteSec.style.display = 'block';
    } else {
        noteSec.style.display = 'none';
    }

    document.getElementById('trainModalBackdrop').classList.add('open');
}

function closeTrainModal() {
    document.getElementById('trainModalBackdrop').classList.remove('open');
}

let nightIgniteTimer = null;

function updateNightUI(triggerIgnition = false) {
    document.body.classList.toggle('night-mode', state.nightMode);
    const btn = document.getElementById('btnNight');
    const icon = document.getElementById('nightIcon');
    const text = document.getElementById('nightText');
    if (btn) btn.classList.toggle('btn-active', state.nightMode);
    if (icon) icon.textContent = state.nightMode ? '☀' : '🌙';
    if (text) text.textContent = state.nightMode ? 'Den' : 'Noc';

    if (nightIgniteTimer) {
        clearTimeout(nightIgniteTimer);
        nightIgniteTimer = null;
    }
    document.body.classList.remove('night-igniting');

    if (state.nightMode && triggerIgnition) {
        void document.body.offsetWidth; // Restart CSS animace
        document.body.classList.add('night-igniting');
        SoundEngine.playFluorescentIgnite();
        nightIgniteTimer = setTimeout(() => {
            document.body.classList.remove('night-igniting');
            nightIgniteTimer = null;
        }, 1100);
    }
}

async function requestWakeLock() {
    if (!('wakeLock' in navigator)) return false;
    try {
        if (state.wakeLockSentinel && !state.wakeLockSentinel.released) return true;
        state.wakeLockSentinel = await navigator.wakeLock.request('screen');
        state.wakeLockSentinel.addEventListener('release', () => {
            updateExitCleanButton();
        });
        updateExitCleanButton();
        return true;
    } catch {
        return false;
    }
}

async function releaseWakeLock() {
    if (state.wakeLockSentinel) {
        try { await state.wakeLockSentinel.release(); } catch {}
        state.wakeLockSentinel = null;
        updateExitCleanButton();
    }
}

function updateExitCleanButton() {
    const btn = document.getElementById('btnExitClean');
    if (!btn) return;
    if (state.kioskMode) {
        const wlActive = Boolean(state.wakeLockSentinel && !state.wakeLockSentinel.released);
        btn.innerHTML = wlActive
            ? '<span class="wakelock-dot" title="Displej zůstane zapnutý"></span> Ukončit režim Na zeď'
            : '⛶ Ukončit režim Na zeď';
    } else {
        btn.textContent = '👁 Zobrazit lištu';
    }
}

async function enterKioskMode() {
    state.kioskMode = true;
    state.cleanMode = true;
    document.body.classList.add('clean-mode');
    document.getElementById('btnKiosk').classList.add('btn-active');

    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        try { await document.documentElement.requestFullscreen(); } catch {}
    }
    await requestWakeLock();
    updateExitCleanButton();
}

async function exitKioskMode() {
    state.kioskMode = false;
    state.cleanMode = false;
    document.body.classList.remove('clean-mode');
    document.getElementById('btnKiosk').classList.remove('btn-active');

    if (document.fullscreenElement && document.exitFullscreen) {
        try { await document.exitFullscreen(); } catch {}
    }
    await releaseWakeLock();
    updateExitCleanButton();
}

function applySettingsToUI() {
    updateBoardModeUI();
    document.body.classList.toggle('theme-wall', state.wallTheme);
    document.body.classList.toggle('patina-on', state.patina);
    document.getElementById('btnWall').classList.toggle('btn-active', state.wallTheme);
    updateNightUI(false);
    const clockAsm = document.getElementById('clockAssembly');
    if (clockAsm) clockAsm.classList.toggle('mode-flip', state.clockStyle === 'flip');
    document.getElementById('sceneTopStrip')?.classList.toggle('clock-mode-flip', state.clockStyle === 'flip');
    const patinaCb = document.getElementById('patinaCheckbox');
    if (patinaCb) patinaCb.checked = state.patina;
    const gongCb = document.getElementById('gongCheckbox');
    if (gongCb) gongCb.checked = state.gongEnabled;
    const voiceCb = document.getElementById('voiceCheckbox');
    if (voiceCb) voiceCb.checked = state.voiceEnabled;
    const paCb = document.getElementById('chkHisPaEffect');
    if (paCb) paCb.checked = state.hisPaEffect;
    const autoCb = document.getElementById('chkHisAutoPhases');
    if (autoCb) autoCb.checked = state.hisAutoPhases;
    const foreignCb = document.getElementById('chkHisForeignNative');
    if (foreignCb) foreignCb.checked = state.hisForeignNative;
    document.getElementById('btnHisDensityCompact')?.classList.toggle('active', state.hisDensity === 'compact');
    document.getElementById('btnHisDensityFull')?.classList.toggle('active', state.hisDensity === 'full');
    HisRailwayAnnouncer.syncPaEffect();
    const voiceBadge = document.getElementById('hisVoiceBadge');
    if (voiceBadge) voiceBadge.textContent = HisRailwayAnnouncer.getVoiceLabel();
    document.getElementById('sourceSelect').value = state.source;
    syncStationSignSize(state.stationQuery);
    document.getElementById('customProxyInput').value = state.customProxy || DEFAULT_PROXY_URL;
    updateSoundButtonUI();
    renderQuickChips();
}

function initEventListeners() {
    document.getElementById('btnTogglePanel').addEventListener('click', () => {
        document.getElementById('controlPanel').classList.toggle('hidden');
    });

    document.getElementById('btnRefresh').addEventListener('click', () => loadDepartures(false));
    document.getElementById('btnTestBoard').addEventListener('click', runBoardTestWave);

    const patinaCb = document.getElementById('patinaCheckbox');
    if (patinaCb) {
        patinaCb.addEventListener('change', (e) => {
            state.patina = e.target.checked;
            document.body.classList.toggle('patina-on', state.patina);
            saveSettings();
        });
    }

    const gestureEvents = ['pointerdown', 'touchstart', 'touchend', 'mousedown', 'click', 'keydown'];
    const unlockBothAudioEngines = async () => {
        if (!state.soundEnabled) return;
        const [r1, r2] = await Promise.all([
            SoundEngine.tryAutoStart(),
            HisRailwayAnnouncer.unlockAudio()
        ]);
        if (r1 && r2) {
            gestureEvents.forEach(ev => document.removeEventListener(ev, unlockBothAudioEngines, true));
        }
    };
    gestureEvents.forEach(ev => document.addEventListener(ev, unlockBothAudioEngines, { capture: true, passive: true }));

    document.getElementById('btnSound').addEventListener('click', () => {
        state.soundEnabled = !state.soundEnabled;
        if (state.soundEnabled) {
            SoundEngine.unlockAndTest();
            HisRailwayAnnouncer.unlockAudio();
        } else {
            HisRailwayAnnouncer.stopAll();
        }
        updateSoundButtonUI();
        saveSettings();
    });

    document.getElementById('btnWall').addEventListener('click', () => {
        state.wallTheme = !state.wallTheme;
        document.body.classList.toggle('theme-wall', state.wallTheme);
        document.getElementById('btnWall').classList.toggle('btn-active', state.wallTheme);
        saveSettings();
    });

    const toggleNightMode = () => {
        state.nightMode = !state.nightMode;
        updateNightUI(state.nightMode);
        saveSettings();
    };
    document.getElementById('btnNight').addEventListener('click', toggleNightMode);
    const hoodEl = document.getElementById('fluorescentHood');
    if (hoodEl) {
        hoodEl.addEventListener('click', toggleNightMode);
        hoodEl.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggleNightMode();
            }
        });
    }

    const clockAsm = document.getElementById('clockAssembly');
    if (clockAsm) {
        clockAsm.addEventListener('click', () => {
            state.clockStyle = state.clockStyle === 'analog' ? 'flip' : 'analog';
            clockAsm.classList.toggle('mode-flip', state.clockStyle === 'flip');
            document.getElementById('sceneTopStrip')?.classList.toggle('clock-mode-flip', state.clockStyle === 'flip');
            if (state.clockStyle === 'flip') {
                const now = new Date();
                updateFlipClock(now.getHours(), now.getMinutes(), true);
                SoundEngine.playFlapClick(0.95);
            } else {
                SoundEngine.playClockImpulse();
            }
            requestAnimationFrame(() => syncStationSignSize(state.stationQuery));
            saveSettings();
        });
    }

    window.addEventListener('resize', () => {
        const signEl = document.getElementById('szStationSign');
        const input = document.getElementById('stationSignInput');
        const activeText = (signEl && signEl.classList.contains('is-editing') && input)
            ? (input.value || input.placeholder)
            : state.stationQuery;
        syncStationSignSize(activeText);
    });

    document.getElementById('btnKiosk').addEventListener('click', () => {
        if (state.kioskMode) exitKioskMode();
        else enterKioskMode();
    });

    const setCleanMode = (on) => {
        if (!on && state.kioskMode) {
            exitKioskMode();
            return;
        }
        state.cleanMode = on;
        document.body.classList.toggle('clean-mode', on);
        updateExitCleanButton();
        requestAnimationFrame(() => syncStationSignSize(state.stationQuery));
    };
    document.getElementById('btnCleanMode').addEventListener('click', () => setCleanMode(true));
    document.getElementById('btnExitClean').addEventListener('click', () => setCleanMode(false));

    document.addEventListener('fullscreenchange', () => {
        if (!document.fullscreenElement && state.kioskMode) {
            exitKioskMode();
        }
    });

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible') return;
        if (state.kioskMode) requestWakeLock();
        if (Date.now() >= state.nextRefreshAt) {
            scheduleNextRefresh();
            loadDepartures(true);
        }
    });
    const setBoardMode = (mode) => {
        if (state.boardMode === mode) return;
        HisRailwayAnnouncer.resetSession();
        state.boardMode = mode;
        updateBoardModeUI();
        saveSettings();
        loadDepartures(false);
    };
    document.getElementById('btnModeDep').addEventListener('click', () => setBoardMode('dep'));
    document.getElementById('btnModeArr').addEventListener('click', () => setBoardMode('arr'));
    document.getElementById('boardMainTitle').addEventListener('click', () => {
        setBoardMode(state.boardMode === 'dep' ? 'arr' : 'dep');
    });

    document.getElementById('btnCloseModal').addEventListener('click', closeTrainModal);
    const btnModalAnn = document.getElementById('btnModalAnnounce');
    if (btnModalAnn) {
        btnModalAnn.addEventListener('click', () => {
            if (state.activeModalItem) announceTrain(state.activeModalItem, true);
        });
    }

    const gongCb = document.getElementById('gongCheckbox');
    if (gongCb) {
        gongCb.addEventListener('change', (e) => {
            state.gongEnabled = e.target.checked;
            saveSettings();
        });
    }
    const voiceCb = document.getElementById('voiceCheckbox');
    if (voiceCb) {
        voiceCb.addEventListener('change', (e) => {
            state.voiceEnabled = e.target.checked;
            saveSettings();
        });
    }
    document.getElementById('chkHisPaEffect')?.addEventListener('change', (e) => {
        state.hisPaEffect = e.target.checked;
        HisRailwayAnnouncer.syncPaEffect();
        saveSettings();
    });
    document.getElementById('chkHisAutoPhases')?.addEventListener('change', (e) => {
        state.hisAutoPhases = e.target.checked;
        saveSettings();
    });
    document.getElementById('chkHisForeignNative')?.addEventListener('change', (e) => {
        state.hisForeignNative = e.target.checked;
        saveSettings();
    });
    const setHisDensity = (mode) => {
        state.hisDensity = mode;
        document.getElementById('btnHisDensityCompact')?.classList.toggle('active', mode === 'compact');
        document.getElementById('btnHisDensityFull')?.classList.toggle('active', mode === 'full');
        saveSettings();
    };
    document.getElementById('btnHisDensityCompact')?.addEventListener('click', () => setHisDensity('compact'));
    document.getElementById('btnHisDensityFull')?.addEventListener('click', () => setHisDensity('full'));

    document.getElementById('btnTestGong').addEventListener('click', () => {
        HisRailwayAnnouncer.playJingle('standard');
    });
    document.getElementById('btnAnnounceFirst').addEventListener('click', () => {
        const first = getEffectiveQueue()[0];
        if (first) announceTrain(first, true);
    });
    document.getElementById('btnHisStop')?.addEventListener('click', () => {
        HisRailwayAnnouncer.stopAll();
    });

    const testPhase = (phase, isArrOverride = null, stopKind = undefined) => {
        const first = getEffectiveQueue()[0];
        if (!first) return;
        const isArr = isArrOverride !== null ? isArrOverride : (state.boardMode === 'arr');
        HisRailwayAnnouncer.enqueueAnnouncement(first, phase, isArr, true, stopKind ? { stopKind } : {});
    };
    document.getElementById('btnHisTestReady')?.addEventListener('click', () => testPhase('boarding_ready', false));
    document.getElementById('btnHisTestCall')?.addEventListener('click', () => testPhase('boarding_call', false));
    document.getElementById('btnHisTestClose')?.addEventListener('click', () => testPhase('boarding_close', false));
    document.getElementById('btnHisTestThrough')?.addEventListener('click', () => testPhase('through_pre', false, 'through'));
    document.getElementById('btnHisTestArrivalThrough')?.addEventListener('click', () => testPhase('arriving', true, 'through'));
    document.getElementById('btnHisTestArrivalTerm')?.addEventListener('click', () => testPhase('arriving', true, 'terminating'));
    document.getElementById('btnHisTestArrival')?.addEventListener('click', () => testPhase('arriving', true));
    document.getElementById('btnHisTestDelay')?.addEventListener('click', () => testPhase('delay_change'));

    document.getElementById('btnApplyCustomRow').addEventListener('click', () => {
        const dest = normalizeStationName(document.getElementById('customDestInput').value || 'VLASTNÍ HLÁŠKA');
        const via = normalizeStationName(document.getElementById('customViaInput').value || '');
        const type = document.getElementById('customTypeSelect').value || 'Ex';
        const timeRaw = (document.getElementById('customTimeInput').value || '').trim();
        const tm = timeRaw.match(/^(\d{1,2}):(\d{2})$/);
        const now = new Date();
        const hour = tm ? tm[1].padStart(2, '0') : String(now.getHours()).padStart(2, '0');
        const minute = tm ? tm[2].padStart(2, '0') : String(now.getMinutes()).padStart(2, '0');
        const delayRaw = (document.getElementById('customDelayInput').value || '').trim();
        const delayNum = parseInt(delayRaw.replace(/[^0-9]/g, ''), 10) || 0;
        const delay = delayRaw ? (delayNum > 0 ? `+${delayNum}` : delayRaw.toUpperCase()) : '';
        const platform = normalizePlatform(document.getElementById('customPlatInput').value || '');

        state.customRow = {
            dest,
            via,
            fullVia: via || '',
            type,
            trainNumber: `${type} 1`,
            trainNumOnly: '1',
            viaAll: via ? [via] : [],
            operator: '',
            line: '',
            notes: '',
            hour,
            minute,
            delay,
            delayMin: delayNum,
            isCancelled: false,
            platform,
            depTs: Date.now() + 86400000
        };
        document.getElementById('customRowStatus').textContent = 'Hláška je aktivní na 1. řádku.';
        renderQueueToBoard(getEffectiveQueue());
    });

    document.getElementById('btnClearCustomRow').addEventListener('click', () => {
        state.customRow = null;
        document.getElementById('customRowStatus').textContent = 'Hláška zrušena.';
        renderQueueToBoard(getEffectiveQueue());
    });
    document.getElementById('trainModalBackdrop').addEventListener('click', (e) => {
        if (e.target.id === 'trainModalBackdrop') closeTrainModal();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const modal = document.getElementById('trainModalBackdrop');
            const signEl = document.getElementById('szStationSign');
            if (modal.classList.contains('open')) {
                closeTrainModal();
            } else if (signEl && signEl.classList.contains('is-editing')) {
                closeStationSignSearch(true);
            } else if (state.cleanMode) {
                setCleanMode(false);
            }
        }
    });

    // Vyhledávání stanice přímo kliknutím na modrou nádražní ceduli SŽ
    const stationSignEl = document.getElementById('szStationSign');
    const stationSignInput = document.getElementById('stationSignInput');
    if (stationSignEl && stationSignInput) {
        stationSignEl.addEventListener('click', (e) => {
            if (e.target.closest('#stationSignSuggestions')) return;
            if (!stationSignEl.classList.contains('is-editing')) {
                openStationSignSearch();
            }
        });
        stationSignEl.addEventListener('keydown', (e) => {
            if (!stationSignEl.classList.contains('is-editing') && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                openStationSignSearch();
            }
        });
        stationSignInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                handleSmartSearchSubmit();
            } else if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                closeStationSignSearch(true);
            }
        });
        stationSignInput.addEventListener('input', () => {
            syncStationSignSize(stationSignInput.value || stationSignInput.placeholder);
            clearTimeout(state.suggestTimer);
            state.suggestTimer = setTimeout(() => showSuggestions(stationSignInput.value), 220);
        });
        stationSignInput.addEventListener('blur', () => {
            setTimeout(() => {
                if (!stationSignEl.contains(document.activeElement)) {
                    closeStationSignSearch(true);
                }
            }, 160);
        });
        document.addEventListener('click', (e) => {
            if (!stationSignEl.contains(e.target)) {
                closeStationSignSearch(true);
            }
        });
    }

    // Pokročilé nastavení
    document.getElementById('sourceSelect').addEventListener('change', (e) => {
        state.source = e.target.value;
        saveSettings();
        loadDepartures(false);
    });

    document.getElementById('customProxyInput').addEventListener('change', (e) => {
        state.customProxy = sanitizeProxyUrl(e.target.value) || sanitizeProxyUrl(DEFAULT_PROXY_URL);
        e.target.value = state.customProxy;
        saveSettings();
        loadDepartures(false);
    });

    document.querySelectorAll('.chip').forEach(bindChip);

    // Diagnostika a test zkratek (vestavěný test + kontrola aktuálně načtené tabule)
    const EMBEDDED_ABBREV_TESTS = [
        ['Č. Budějovice již. zast.', 'České Budějovice jižní zastávka'],
        ['Č.Třebová', 'Česká Třebová'],
        ['Č. Třebová zast.', 'Česká Třebová zastávka'],
        ['Třebechovice p.O', 'Třebechovice pod Orebem'],
        ['Třebechovice p. O.', 'Třebechovice pod Orebem'],
        ['Č. Lípa stř.', 'Česká Lípa střed'],
        ['Lysá n. Labem', 'Lysá nad Labem'],
        ['Lysá n.Lab.', 'Lysá nad Labem'],
        ['Veselí n. Lužnicí', 'Veselí nad Lužnicí'],
        ['Veselí n. L.', 'Veselí nad Lužnicí'],
        ['Veselí n. M.', 'Veselí nad Moravou'],
        ['Ústí n. L. hl. n.', 'Ústí nad Labem hlavní nádraží'],
        ['Ústí n. L.-Střekov', 'Ústí nad Labem-Střekov'],
        ['Ústí n. Orlicí', 'Ústí nad Orlicí'],
        ['Chlumec n. Cidlinou', 'Chlumec nad Cidlinou'],
        ['Nové Město n. Metují', 'Nové Město nad Metují'],
        ['Nové Město na Moravě', 'Nové Město na Moravě'],
        ['Brandýs n. Labem-St. Boleslav', 'Brandýs nad Labem-Stará Boleslav'],
        ['K.Vary dol.n.', 'Karlovy Vary dolní nádraží'],
        ['Plzeň-Již.Předm.', 'Plzeň-Jižní Předměstí'],
        ['Brno-Král.Pole', 'Brno-Královo Pole'],
        ['Ostrava-Kunč.', 'Ostrava-Kunčice'],
        ['Praha-Holeš.zast.', 'Praha-Holešovice zastávka'],
        ['Praha-Host.', 'Praha-Hostivař'],
        ['Praha hl. nádr.', 'Praha hlavní nádraží'],
        ['St.Město u Uh.Hrad.', 'Staré Město u Uherského Hradiště'],
        ['Hranice na Mor.', 'Hranice na Moravě'],
        ['Hranice n. M.', 'Hranice na Moravě'],
        ['Zábřeh na Mor.', 'Zábřeh na Moravě'],
        ['Vyškov na Mor.', 'Vyškov na Moravě'],
        ['Dvůr Král. n. L.', 'Dvůr Králové nad Labem'],
        ['Rožnov p. Radh.', 'Rožnov pod Radhoštěm'],
        ['Frenštát p. Radh.', 'Frenštát pod Radhoštěm'],
        ['Rožmitál p. Třemš.', 'Rožmitál pod Třemšínem'],
        ['Bělá p. Bezd.', 'Bělá pod Bezdězem'],
        ['Benešov n. Plouč.', 'Benešov nad Ploučnicí'],
        ['Hrušovany n. Jeviš.', 'Hrušovany nad Jevišovkou'],
        ['Skalice n. Svit.', 'Skalice nad Svitavou'],
        ['Kouty n. Des.', 'Kouty nad Desnou'],
        ['Lipník n. Beč.', 'Lipník nad Bečvou'],
        ['Frýdlant n. Ostr.', 'Frýdlant nad Ostravicí'],
        ['Mosty u Jablunk.', 'Mosty u Jablunkova'],
        ['Blatno u Jes.', 'Blatno u Jesenice'],
        ['Lužná u Rak.', 'Lužná u Rakovníka'],
        ['Prostějov míst. n.', 'Prostějov místní nádraží'],
        ['Břeclav předn.', 'Břeclav přednádraží'],
        ['Žel. Ruda-Alžbětín', 'Železná Ruda-Alžbětín'],
        ['Kralupy n. Vlt. předm.', 'Kralupy nad Vltavou předměstí'],
        ['Kamenný Újezd u Č. Budějovic', 'Kamenný Újezd u Českých Budějovic'],
        ['Slaný předm.', 'Slaný předměstí'],
        ['Rakovník záp.', 'Rakovník západ'],
        ['Opava vých.', 'Opava východ'],
        ['Kladno-Rozd.', 'Kladno-Rozdělov'],
        ['Kladno-Ostr.', 'Kladno-Ostrovec'],
        ['Val. Klobouky', 'Valašské Klobouky'],
        ['Valaš.Meziříčí', 'Valašské Meziříčí'],
        ['Planá n. Lužnicí', 'Planá nad Lužnicí'],
        ['Klášterec n.Ohří', 'Klášterec nad Ohří'],
        ['Ostrov n. Ohří', 'Ostrov nad Ohří'],
        ['Žďár n.Sáz.', 'Žďár nad Sázavou'],
        ['Warszawa Gł.', 'Warszawa Główny'],
        ['Wodzislaw Sl.', 'Wodzisław Śląski'],
        ['Wodzisław Śl.', 'Wodzisław Śląski'],
        ['Wien Franz.J. Bf.', 'Wien Franz-Josefs-Bahnhof'],
        ['Wr. Neustadt', 'Wiener Neustadt'],
        ['Wr.Neustadt', 'Wiener Neustadt'],
        ['Wr. Neustadt Hbf', 'Wiener Neustadt Hauptbahnhof'],
        ['Budapest Ny.', 'Budapest Nyugati pályaudvar'],
        ['Budapest-Kelenföld', 'Budapest-Kelenföld'],
        ['Bratislava hl. st.', 'Bratislava hlavná stanica'],
        ['Nové Mesto n. Váhom', 'Nové Mesto nad Váhom'],
        ['Žiar n. Hronom', 'Žiar nad Hronom'],
        ['Frankfurt a.M.', 'Frankfurt am Main'],
        ['Plauen i.V.', 'Plauen im Vogtland'],
        ['Cottbus Bf.', 'Cottbus Bahnhof'],
        ['St. Pölten Hbf', 'Sankt Pölten Hauptbahnhof'],
        ['Bruck a.d. Mur', 'Bruck an der Mur'],
        ['Zürich HB', 'Zürich Hauptbahnhof'],
        ['Basel SBB', 'Basel SBB'],
        ['Gdynia Gł.', 'Gdynia Główna'],
        ['Kudowa-Zdr.', 'Kudowa-Zdrój'],
        ['København H', 'København Hovedbanegård'],
        ['Kbh. H', 'København Hovedbanegård'],
        ['Aarhus H', 'Aarhus Hovedbanegård'],
        ['Malmö C', 'Malmö Central'],
        ['Stockholm C', 'Stockholm Central'],
        ['Amsterdam CS', 'Amsterdam Centraal'],
        ['Rotterdam C.S.', 'Rotterdam Centraal'],
        ['Antwerpen-Centr.', 'Antwerpen-Centraal'],
        ['Bruxelles-Midi', 'Bruxelles-Midi'],
        ['Zagreb Gl. kol.', 'Zagreb Glavni kolodvor'],
        ['Ljubljana (SLO)', 'Ljubljana'],
        ['Venezia S. Lucia', 'Venezia Santa Lucia'],
        ['Milano C.le', 'Milano Centrale'],
        ['Verona P.N.', 'Verona Porta Nuova'],
        ['Paris-Est', 'Paris-Est'],
        ['St. Louis (FR)', 'Saint Louis'],
        ['Kyjev-Pas.', 'Kyjev-Pasažyrskyj'],
        ['Praha hl. n. – Ústí n. L. hl. n.', 'Praha hlavní nádraží – Ústí nad Labem hlavní nádraží']
    ];

    document.getElementById('btnRunSelfTest')?.addEventListener('click', async () => {
        const outEl = document.getElementById('diagTestOutput');
        if (!outEl) return;
        if (pendingDictsPromise) {
            outEl.innerHTML = 'Čekám na dokončení načítání číselníků z Workeru…';
            outEl.classList.add('open');
            await pendingDictsPromise.catch(() => {});
        }
        const lines = [];
        let pass = 0;
        const failLines = [];
        for (const [inp, exp] of EMBEDDED_ABBREV_TESTS) {
            const got = HisRailwayAnnouncer.formatStationText(inp);
            if (got.toLowerCase() === exp.toLowerCase()) {
                pass++;
            } else {
                failLines.push(`<span class="diag-fail">✗ ${escapeHtml(inp)} → "${escapeHtml(got)}" (oček.: "${escapeHtml(exp)}")</span>`);
            }
        }
        const carrierChecks = [
            ['ČD, a.s.', 'České dráhy'],
            ['RJ', 'regyjo džet'],
            ['RJET', 'regyjo džet'],
            ['RegioJet, a.s.', 'regyjo džet'],
            ['RegioJet ÚK', 'regyjo džet uu ká'],
            ['RegioJet UK', 'regyjo džet uu ká'],
            ['RegioJET ÚK, s.r.o.', 'regyjo džet uu ká'],
            ['ARRIVA vlaky s.r.o.', 'Arryva vlaky'],
            ['GWTR', 'GéWé Trejn Régio'],
            ['KŽC', 'Ká Žé Cé Doprava'],
            ['AŽD', 'aa žet dé Praha'],
            ['Die Länderbahn CZ s.r.o.', 'Dý Lendrbán'],
            ['DB', 'Dojče bán'],
            ['KD', 'Koleje Dolnošlonské'],
            ['ÖBB', 'Rakouské spolkové dráhy'],
            ['ZSSK', 'Železničná spoločnosť Slovensko'],
            ['DSB', 'Dánské státní dráhy'],
            ['ES', 'juropijen slípr']
        ];
        let cPass = 0;
        for (const [cIn, cExp] of carrierChecks) {
            const got = HisRailwayAnnouncer.resolveCarrier(cIn);
            if (got === cExp) cPass++;
            else failLines.push(`<span class="diag-fail">✗ Dopravce ${escapeHtml(cIn)} → "${escapeHtml(got)}" (oček.: "${escapeHtml(cExp)}")</span>`);
        }

        const categoryChecks = [
            ['IC', 'vlak inter sity'],
            ['EC', 'vlak Eurosity'],
            ['SC', 'vlak super sity'],
            ['EN', 'vlak Euronajt'],
            ['rj', 'vlak Rejldžet'],
            ['RJ', 'vlak regyjo džet']
        ];
        let categoryPass = 0;
        for (const [type, expected] of categoryChecks) {
            const text = HisRailwayAnnouncer.buildAnnouncementText({
                type, trainNumber: `${type} 123`, trainNumOnly: '123',
                operator: 'ČD', dest: 'Praha', hour: '12', minute: '00'
            });
            if (text.includes(expected)) categoryPass++;
            else failLines.push(`<span class="diag-fail">✗ Kategorie ${escapeHtml(type)} → "${escapeHtml(text)}" (oček.: "${escapeHtml(expected)}")</span>`);
        }

        const lineChecks = [
            ['U12', 'linky uu dvanáct'],
            ['u2', 'linky uu dva'],
            ['U12/S9', 'linky uu dvanáct a es devět'],
            ['A1', 'linky aa jedna'],
            ['E2', 'linky ee dva'],
            ['I3', 'linky ii tři'],
            ['O4', 'linky oo čtyři'],
            ['Y5', 'linky yy pět'],
            ['S9e', 'linky es devět ee']
        ];
        let lPass = 0;
        for (const [lineIn, lineExp] of lineChecks) {
            const got = HisRailwayAnnouncer.formatLine(lineIn);
            if (got === lineExp) lPass++;
            else failLines.push(`<span class="diag-fail">✗ Linka ${escapeHtml(lineIn)} → "${escapeHtml(got)}" (oček.: "${escapeHtml(lineExp)}")</span>`);
        }

        const platformChecks = [
            ['1', 'od nástupiště číslo jedna', ''],
            ['7S', 'od nástupiště číslo sedm, severní část', ''],
            ['2J', 'od nástupiště číslo dva, jižní část', ''],
            ['3V', 'od nástupiště číslo tři, východní část', ''],
            ['4Z', 'od nástupiště číslo čtyři, západní část', ''],
            ['7L', 'od nástupiště číslo sedm vlevo', ''],
            ['2P', 'od nástupiště číslo dva vpravo', ''],
            ['1A', 'od nástupiště číslo jedna aa', ''],
            ['1B', 'od nástupiště číslo jedna bé', ''],
            ['1A-B', 'od nástupiště číslo jedna, sektory aa a bé', ''],
            ['1AB', 'od nástupiště číslo jedna, sektory aa a bé', ''],
            ['2D-F', 'od nástupiště číslo dva, sektory dé, ee, ef', ''],
            ['1E', 'od nástupiště číslo jedna ee', ''],
            ['1I', 'od nástupiště číslo jedna ii', ''],
            ['1O', 'od nástupiště číslo jedna oo', ''],
            ['1U', 'od nástupiště číslo jedna uu', ''],
            ['1Y', 'od nástupiště číslo jedna yy', ''],
            ['3A-D', 'od nástupiště číslo tři, sektory aa, bé, cé, dé', ''],
            ['1S-J', 'od nástupiště číslo jedna, severní a jižní část', ''],
            ['BUS', 'ze zastávky náhradní autobusové dopravy', ''],
            ['B', 'od bechyňského nástupiště', 'Tábor'],
            ['ŠTR', 'od štramberského nástupiště', 'Veřovice'],
            ['OSOBLAH', 'od osoblážského nástupiště', 'Třemešná ve Slezsku'],
            ['J4', 'od nástupiště číslo čtyři, jižní část', 'Suchdol nad Odrou'],
            ['H', 'od nástupiště há', 'Staré Město u Uherského Hradiště'],
            ['MN', 'z místního nádraží', 'Čáslav']
        ];
        let pPass = 0;
        for (const [pIn, pExp, pSt] of platformChecks) {
            const got = HisRailwayAnnouncer.formatPlatform(pIn, 'od', pSt);
            if (got === pExp) pPass++;
            else failLines.push(`<span class="diag-fail">✗ Nástupiště ${escapeHtml(pIn)} → "${escapeHtml(got)}" (oček.: "${escapeHtml(pExp)}")</span>`);
        }

        const timeChecks = [
            ['00', '00', 'v nula hodin nula minut'],
            ['00', '01', 'v nula hodin jednu minutu'],
            ['01', '00', 'v jednu hodinu nula minut'],
            ['01', '01', 'v jednu hodinu jednu minutu'],
            ['01', '02', 'v jednu hodinu dvě minuty'],
            ['02', '01', 've dvě hodiny jednu minutu'],
            ['14', '01', 've čtrnáct hodin jednu minutu'],
            ['21', '01', 've dvacet jedna hodin jednu minutu']
        ];
        let tPass = 0;
        for (const [hh, mm, tExp] of timeChecks) {
            const got = HisRailwayAnnouncer.formatTime(hh, mm);
            if (got === tExp) tPass++;
            else failLines.push(`<span class="diag-fail">✗ Čas ${hh}:${mm} → "${escapeHtml(got)}" (oček.: "${escapeHtml(tExp)}")</span>`);
        }

        const st = HisRailwayAnnouncer.getDictionaryStats();
        lines.push(`<span class="${pass === EMBEDDED_ABBREV_TESTS.length ? 'diag-ok' : 'diag-fail'}">Stanice: ${pass}/${EMBEDDED_ABBREV_TESTS.length} OK</span> | <span class="${cPass === carrierChecks.length ? 'diag-ok' : 'diag-fail'}">Dopravci: ${cPass}/${carrierChecks.length} OK</span> | <span class="${categoryPass === categoryChecks.length ? 'diag-ok' : 'diag-fail'}">Kategorie: ${categoryPass}/${categoryChecks.length} OK</span> | <span class="${lPass === lineChecks.length ? 'diag-ok' : 'diag-fail'}">Linky: ${lPass}/${lineChecks.length} OK</span> | <span class="${pPass === platformChecks.length ? 'diag-ok' : 'diag-fail'}">Nástupiště: ${pPass}/${platformChecks.length} OK</span> | <span class="${tPass === timeChecks.length ? 'diag-ok' : 'diag-fail'}">Časy: ${tPass}/${timeChecks.length} OK</span>`);
        const workerErrInfo = st.lastError || (st.errors && (st.errors.stations || st.errors.carriers)) || '';
        const verTag = st.workerVersion ? ` (${escapeHtml(st.workerVersion)})` : '';
        lines.push(`Worker${verTag}: ${st.fromWorker ? `<span class="diag-ok">${st.stations} stanic${st.pairs > 0 ? `, ${st.pairs} párů` : ''}</span>` : `<span class="diag-warn">nejsou načtena data stanice.csv${workerErrInfo ? ' – ' + escapeHtml(workerErrInfo) : ''}</span>`}, ${st.carriers} dopravců`);

        // Kontrola všech vlaků aktuálně na tabuli (hledá zbytkové tečky v hlášení)
        const boardWarn = [];
        for (const t of state.departuresQueue) {
            const checkNames = [t.destRaw || t.dest, ...(t.viaAll || []).filter(v => !/náhradní\s+doprava|alternate\s+transport/i.test(v))].filter(Boolean);
            for (const raw of checkNames) {
                const expanded = HisRailwayAnnouncer.formatStationText(raw);
                if (expanded.includes('.')) {
                    boardWarn.push(`<span class="diag-warn">⚠ Nerozbaleno na tabuli: "${escapeHtml(raw)}" → "${escapeHtml(expanded)}"</span>`);
                }
            }
            if (t.operator && !HisRailwayAnnouncer.resolveCarrier(t.operator)) {
                boardWarn.push(`<span class="diag-warn">⚠ Neznámý dopravce na tabuli: "${escapeHtml(t.operator)}"</span>`);
            }
        }
        if (failLines.length) lines.push(...failLines);
        if (boardWarn.length) lines.push(...Array.from(new Set(boardWarn)));
        else lines.push(`<span class="diag-ok">✓ Na aktuální tabuli (${state.departuresQueue.length} spojů) nezůstala žádná tečka ve zkratce.</span>`);

        outEl.innerHTML = lines.join('\n');
        outEl.classList.add('open');
    });

    document.getElementById('btnRefreshDicts')?.addEventListener('click', async () => {
        const badge = document.getElementById('hisDictBadge');
        const outEl = document.getElementById('diagTestOutput');
        if (badge) badge.textContent = 'Obnovuji z Workeru…';
        try { localStorage.removeItem(HIS_DICTS_CACHE_KEY); } catch {}
        await loadHisDictionariesFromWorker(null, true);
        const st = HisRailwayAnnouncer.getDictionaryStats();
        if (outEl) {
            const errMsg = st.lastError || (st.errors && (st.errors.stations || st.errors.carriers)) || '';
            outEl.innerHTML = st.fromWorker
                ? `<span class="diag-ok">✓ Obnoveno z Workeru${st.workerVersion ? ' (' + escapeHtml(st.workerVersion) + ')' : ''}: ${st.stations} stanic, ${st.carriers} dopravců</span>`
                : `<span class="diag-fail">✗ Nepodařilo se načíst stanice.csv: ${escapeHtml(errMsg || 'neznámá chyba')}</span>`;
            outEl.classList.add('open');
        }
    });

    const previewSingleStation = () => {
        const raw = (document.getElementById('testStationInput')?.value || '').trim();
        const prev = document.getElementById('testSinglePreview');
        if (!prev) return;
        if (!raw) { prev.textContent = ''; return; }
        const meta = HisRailwayAnnouncer.formatStationMeta(raw);
        prev.textContent = `Hlášení [${meta.langs.join(', ')}]: ${meta.text}`;
        return meta;
    };
    document.getElementById('btnTestSingleStation')?.addEventListener('click', previewSingleStation);
    document.getElementById('testStationInput')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') previewSingleStation();
    });
    document.getElementById('btnSpeakSingleStation')?.addEventListener('click', () => {
        const meta = previewSingleStation();
        if (!meta || !meta.text || !('speechSynthesis' in window)) return;
        try {
            window.speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance(meta.text);
            u.lang = meta.langs[0] || 'cs-CZ';
            u.rate = 1.0;
            window.speechSynthesis.speak(u);
        } catch {}
    });
}
