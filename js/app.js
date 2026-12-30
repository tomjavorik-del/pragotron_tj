    // === SEM DOPLŇTE ADRESU SVÉ CORS PROXY ===
    const DEFAULT_PROXY_URL = "https://sz-proxy.tomjavorik.workers.dev/?url=";

    (() => {
        'use strict';

        /* ============================================================================
           1. KONSTANTY, SLOVNÍKY BUBNŮ A STAV APLIKACE
           ============================================================================ */
        const ROW_COUNT = 10;
        const REFRESH_INTERVAL_SEC = 60;
        const STORAGE_KEY = 'pragotron_settings_v10';
        const LEGACY_STORAGE_KEYS = ['pragotron_settings_v9', 'pragotron_settings_v8', 'pragotron_settings_v7', 'pragotron_settings_v6'];
        const SZ_MEMORY_KEY = 'pragotron_sz_memory_v6';
        const SZ_LIST_CACHE_KEY = 'pragotron_sz_list_cache_v6';
        const HIS_DICTS_CACHE_KEY = 'pragotron_his_dicts_v6';
        const LIVE_BOARD_CACHE_KEY = 'pragotron_live_board_v1';
        const LIVE_BOARD_CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

        const RED_TYPES = new Set(['R', 'Ex', 'IC', 'EC', 'SC', 'RJ', 'RJET', 'EN', 'NJ', 'LE']);
        const BLUE_TYPES = new Set(['Sp']);

        // Pevné kruhové sady listů pro každý typ bubnu (realistické počty listů)
        const DRUM_CONFIGS = {
            dest: {
                stepMs: 72,
                maxSteps: 26,
                pitch: 0.72,
                align: 'left',
                baseList: [
                    '', 'PRAHA HL. N.', 'BRNO HL. N.', 'PLZEŇ HL. N.', 'CHEB', 'MOST',
                    'DĚČÍN HL. N.', 'ÚSTÍ N. L. HL. N.', 'KADAŇ PŘEDMĚSTÍ', 'LUŽNÁ U RAKOVNÍKA',
                    'VEJPRTY', 'JIRKOV', 'KRALUPY N. VLT.', 'SLANÝ', 'PRAHA-BUBNY',
                    'PRAHA MASARYK. N.', 'PARDUBICE HL. N.', 'OSTRAVA HL. N.', 'KARLOVY VARY',
                    'ŽATEC', 'BEROUN', 'KOLÍN', 'ROUDNICE N. L.', 'LIBEREC',
                    'ČESKÉ BUDĚJOVICE', 'OLOMOUC HL. N.', 'KLADNO', 'RAKOVNÍK', 'LOUNY',
                    'TEPLICE V Č.', 'CHOMUTOV', 'HRADEC KRÁLOVÉ HL. N.', 'JIHLAVA', 'TÁBOR',
                    'BENEŠOV U PRAHY', 'NYMBURK HL. N.', 'MLADÁ BOLESLAV HL. N.', 'ČESKÁ LÍPA HL. N.',
                    'LITOMĚŘICE MĚSTO', 'LOVOSICE', 'BÍLINA', 'KLÁŠTEREC N. OHŘÍ', 'SOKOLOV', 'MARIÁNSKÉ LÁZNĚ'
                ]
            },
            via: {
                stepMs: 72,
                maxSteps: 26,
                pitch: 0.78,
                align: 'left',
                baseList: [
                    '', 'ŽATEC', 'KADAŇ', 'ÚSTÍ N. L. HL. N.', 'KARLOVY VARY', 'MOST',
                    'BÍLINA', 'TEPLICE V Č.', 'LOVOSICE', 'KRALUPY N. VLT.', 'BEROUN',
                    'KOLÍN', 'ČESKÁ TŘEBOVÁ', 'PARDUBICE', 'NÝŘANY', 'PODBOŘANY',
                    'NEUMĚŘICE', 'KADAŇ-PRUNÉŘOV', 'JIRKOV', 'CHOMUTOV', 'LOUNY',
                    'KLADNO', 'RAKOVNÍK', 'ROUDNICE N. L.', 'DĚČÍN', 'LITOMĚŘICE',
                    'NYMBURK', 'PODĚBRADY', 'VELVARY', 'SLANÝ', 'KLÁŠTEREC N. OHŘÍ',
                    'OSTROV N. OHŘÍ', 'SOKOLOV', 'ROKYCANY', 'PŘÍBRAM', 'TÁBOR'
                ]
            },
            type: {
                stepMs: 75,
                maxSteps: 14,
                pitch: 0.96,
                align: 'left',
                baseList: ['', 'Os', 'Sp', 'R', 'Ex', 'IC', 'EC', 'SC', 'RJ', 'EN', 'NJ', 'LE', 'TL', 'S']
            },
            hour: {
                stepMs: 58,
                maxSteps: 25,
                pitch: 1.08,
                align: 'center',
                baseList: ['', ...Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))]
            },
            minute: {
                stepMs: 42,
                maxSteps: 32,
                pitch: 1.24,
                align: 'center',
                baseList: ['', ...Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'))]
            },
            delay: {
                stepMs: 65,
                maxSteps: 24,
                pitch: 1.02,
                align: 'center',
                baseList: [
                    '', '+5', '+10', '+15', '+20', '+25', '+30', '+35', '+40', '+45',
                    '+50', '+55', '+60', '+70', '+80', '+90', '+100', '+120', '+150', '+180',
                    '1', '2', '3', '4'
                ]
            },
            platform: {
                stepMs: 68,
                maxSteps: 16,
                pitch: 1.18,
                align: 'right',
                baseList: ['', '1', '1A', '1B', '2', '2A', '2B', '3', '3A', '4', '5', '6', '7', '8', '9', '10']
            }
        };

        const state = {
            source: 'sz',
            boardMode: 'dep', // 'dep' = Odjezdy, 'arr' = Příjezdy
            stationQuery: 'Chomutov',
            szKey: '1622',
            customProxy: DEFAULT_PROXY_URL,
            soundEnabled: true,
            wallTheme: true,
            nightMode: false,
            clockStyle: 'analog', // 'analog' | 'flip'
            flipClockDrums: null,
            patina: true,
            gongEnabled: true,
            voiceEnabled: true,
            hisPaEffect: true,
            hisAutoPhases: true,
            hisForeignNative: true,
            hisDensity: 'full', // 'compact' (výzva + ukončení + mimořádnosti) | 'full' (všechny 3 fáze vč. přistavení)
            customRow: null,
            activeModalItem: null,
            cleanMode: false,
            kioskMode: false,
            wakeLockSentinel: null,
            countdown: REFRESH_INTERVAL_SEC,
            nextRefreshAt: Date.now() + REFRESH_INTERVAL_SEC * 1000,
            failStreak: 0,
            activeController: null,
            suggestTimer: null,
            szMemory: [],
            departuresQueue: [],
            liveBoardMeta: null,
            liveBoardStale: false,
            drums: [] // [rowIdx] -> { dest, via, type, hour, minute, delay, platform }
        };

        /* ============================================================================
           2. ZVUKOVÝ ENGINE PRAGOTRON (WEB AUDIO API + DYNAMICS COMPRESSOR)
           ============================================================================ */
        const SoundEngine = (() => {
            let ctx = null;
            let compressor = null;
            let noiseBuffer = null;
            let lastClickMs = 0;

            function ensureContext() {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return null;
                if (!ctx) {
                    ctx = new AudioCtx();
                    compressor = ctx.createDynamicsCompressor();
                    compressor.threshold.setValueAtTime(-16, ctx.currentTime);
                    compressor.knee.setValueAtTime(18, ctx.currentTime);
                    compressor.ratio.setValueAtTime(8, ctx.currentTime);
                    compressor.attack.setValueAtTime(0.002, ctx.currentTime);
                    compressor.release.setValueAtTime(0.08, ctx.currentTime);
                    compressor.connect(ctx.destination);

                    // Krátký šumový buffer (28 ms) pro ostrý plastový dopad lamelky
                    const len = Math.floor(ctx.sampleRate * 0.028);
                    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
                    const data = noiseBuffer.getChannelData(0);
                    for (let i = 0; i < len; i++) {
                        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
                    }
                }
                if (ctx.state === 'suspended') {
                    ctx.resume().catch(() => {});
                }
                return ctx;
            }

            function isRunning() {
                return Boolean(ctx && ctx.state === 'running');
            }

            async function tryAutoStart() {
                const c = ensureContext();
                if (!c) return false;
                if (c.state === 'suspended') {
                    try { await c.resume(); } catch {}
                }
                return c.state === 'running';
            }

            function unlockAndTest() {
                const c = ensureContext();
                if (!c) return false;
                playFlapClick(0.85, true);
                setTimeout(() => playFlapClick(1.15, true), 90);
                return true;
            }

            function playFlapClick(pitch = 1.0, force = false, dull = false) {
                if (!force && !state.soundEnabled) return;
                const nowMs = performance.now();
                if (!force && nowMs - lastClickMs < 18) return; // Throttling proti přebuzení
                lastClickMs = nowMs;

                const c = ensureContext();
                if (!c || c.state !== 'running') return;

                const t = c.currentTime;
                const freqScale = dull ? 0.78 : 1.0;

                // 1) Plastový šumový impuls
                const noise = c.createBufferSource();
                noise.buffer = noiseBuffer;
                const filter = c.createBiquadFilter();
                filter.type = 'bandpass';
                filter.frequency.setValueAtTime(1400 * pitch * freqScale + (Math.random() * 140 - 70), t);
                filter.Q.setValueAtTime(dull ? 1.2 : 1.6, t);

                const nGain = c.createGain();
                nGain.gain.setValueAtTime(dull ? 0.30 : 0.38, t);
                nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.026);

                noise.connect(filter);
                filter.connect(nGain);
                nGain.connect(compressor);
                noise.start(t);

                // 2) Mechanické rezonanční tělo dopadu
                const osc = c.createOscillator();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(210 * pitch * freqScale, t);
                osc.frequency.exponentialRampToValueAtTime(75 * pitch * freqScale, t + 0.022);

                const oGain = c.createGain();
                oGain.gain.setValueAtTime(dull ? 0.20 : 0.24, t);
                oGain.gain.exponentialRampToValueAtTime(0.001, t + 0.024);

                osc.connect(oGain);
                oGain.connect(compressor);
                osc.start(t);
                osc.stop(t + 0.026);
            }

            // Elektromagnetický minutový impuls podružných hodin Pragotron
            function playClockImpulse() {
                if (!state.soundEnabled) return;
                const c = ensureContext();
                if (!c || c.state !== 'running') return;

                const t = c.currentTime;

                const osc = c.createOscillator();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(155, t);
                osc.frequency.exponentialRampToValueAtTime(52, t + 0.045);

                const gain = c.createGain();
                gain.gain.setValueAtTime(0.28, t);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

                osc.connect(gain);
                gain.connect(compressor);
                osc.start(t);
                osc.stop(t + 0.055);

                // Jemné cvaknutí kotvy relé
                const noise = c.createBufferSource();
                noise.buffer = noiseBuffer;
                const filter = c.createBiquadFilter();
                filter.type = 'bandpass';
                filter.frequency.setValueAtTime(920, t);
                filter.Q.setValueAtTime(2.2, t);

                const nGain = c.createGain();
                nGain.gain.setValueAtTime(0.18, t);
                nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.02);

                noise.connect(filter);
                filter.connect(nGain);
                nGain.connect(compressor);
                noise.start(t);
            }

            // Zvuk 2× cvaknutí startéru a tichého brumu při rozsvícení zářivky
            function playFluorescentIgnite() {
                if (!state.soundEnabled) return;
                const c = ensureContext();
                if (!c || c.state !== 'running') return;

                const t = c.currentTime;
                const pingAt = (offset) => {
                    const osc = c.createOscillator();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(1750, t + offset);
                    osc.frequency.exponentialRampToValueAtTime(620, t + offset + 0.025);
                    const g = c.createGain();
                    g.gain.setValueAtTime(0.11, t + offset);
                    g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.03);
                    osc.connect(g);
                    g.connect(compressor);
                    osc.start(t + offset);
                    osc.stop(t + offset + 0.035);
                };

                // 2× zablikání startéru sladěné s CSS animací
                pingAt(0.11);
                pingAt(0.46);

                // Jemný 100Hz tlumivkový brum při rozsvícení
                const hum = c.createOscillator();
                hum.type = 'sawtooth';
                hum.frequency.setValueAtTime(100, t + 0.46);
                const lp = c.createBiquadFilter();
                lp.type = 'lowpass';
                lp.frequency.setValueAtTime(240, t + 0.46);
                const hg = c.createGain();
                hg.gain.setValueAtTime(0.0001, t + 0.46);
                hg.gain.linearRampToValueAtTime(0.055, t + 0.56);
                hg.gain.exponentialRampToValueAtTime(0.0008, t + 1.35);

                hum.connect(lp);
                lp.connect(hg);
                hg.connect(compressor);
                hum.start(t + 0.46);
                hum.stop(t + 1.38);
            }

            return { isRunning, tryAutoStart, unlockAndTest, playFlapClick, playClockImpulse, playFluorescentIgnite };
        })();

        /* ============================================================================
           3. FORMÁTOVÁNÍ TEXTU, NORMALIZACE A POMOCNÉ FUNKCE
           ============================================================================ */
        function escapeHtml(str) {
            return String(str || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;');
        }

        function stripDiacritics(str) {
            return String(str || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase();
        }

        function hashString(str) {
            let h = 2166136261;
            for (let i = 0; i < str.length; i++) {
                h ^= str.charCodeAt(i);
                h = Math.imul(h, 16777619);
            }
            return Math.abs(h);
        }

        function cleanHeaderStationName(raw) {
            return String(raw || '')
                .replace(/\(\s*\)/g, '')
                .replace(/\s+/g, ' ')
                .trim();
        }

        function normalizeStationName(raw) {
            if (!raw) return '';
            let s = String(raw)
                .replace(/\(\s*\)/g, '')
                .replace(/\s+/g, ' ')
                .trim();
            s = s.replace(/hlavn[íi]\s+n[áa]dra[žz][íi]/gi, ' HL. N.');
            s = s.replace(/hl\.\s*n\.?/gi, ' HL. N.');
            s = s.replace(/Masarykovo\s+n[áa]dra[žz][íi]/gi, 'MASARYK. N.');
            s = s.replace(/(?:nad|n\.)\s*Lab(?:em|\.)/gi, ' N. L. ');
            s = s.replace(/(?:nad|n\.)\s*L\./gi, ' N. L. ');
            s = s.replace(/(?:nad|n\.)\s*Vlt(?:avou|\.)/gi, ' N. VLT. ');
            s = s.replace(/(?:nad|n\.)\s*Oh[řr][íi]/gi, ' N. OHŘÍ ');
            s = s.replace(/v\s+[ČC]ech[áa]ch/gi, 'V Č.');
            s = s.replace(/\b([NP])\.([A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ])/gi, '$1. $2');
            s = s.replace(/\s+/g, ' ').trim().toUpperCase();
            return s;
        }

        function stationMatchKey(name) {
            return stripDiacritics(normalizeStationName(name))
                .replace(/[^a-z0-9]/g, '');
        }

        function normalizePlatform(raw) {
            if (raw === null || raw === undefined) return '';
            const s = String(raw)
                .replace(/[–—]/g, '-')
                .replace(/\s+/g, ' ')
                .trim();
            // Odmítnout prázdné hodnoty, samotné pomlčky/lomítka ("–", "/") nebo omylem zachycený název trasy
            if (!s || /^[-\/0\s]+$/.test(s) || /^n\/a$/i.test(s)) return '';
            if (s.length > 24 || /\s-\s/.test(s)) return '';

            const cleanPart = (p) => p.replace(/\s*-\s*/g, '-').replace(/\s+/g, '').toUpperCase();
            const isEmptyPart = (p) => !p || /^[-0]+$/.test(p);

            // Formát SŽ: "nástupiště / kolej" (např. "1/2", "1A-B / 2", "4 / 7S", "– / 1", "– / MN", "/")
            const slashIdx = s.indexOf('/');
            if (slashIdx >= 0) {
                const left = cleanPart(s.slice(0, slashIdx));
                const right = cleanPart(s.slice(slashIdx + 1));
                if (isEmptyPart(left)) {
                    // Stanice bez číslovaného nástupiště ("– / 1" -> prázdné), výjimka pro speciální část nádraží ("– / MN" v Čáslavi)
                    if (right === 'MN') return 'MN';
                    return '';
                }
                if (/^\d{1,2}$/.test(left)) {
                    const rightSector = right.match(/^\d{1,2}([A-Z](?:-[A-Z])?)$/);
                    if (rightSector) return `${left}${rightSector[1]}`;
                }
                return left;
            }
            const cleaned = cleanPart(s);
            return isEmptyPart(cleaned) ? '' : cleaned;
        }

        function normalizeTrainType(raw) {
            const s = String(raw || '').trim();
            if (!s) return '';
            const up = s.toUpperCase();
            if (up === 'OS') return 'Os';
            if (up === 'SP') return 'Sp';
            if (up === 'EX') return 'Ex';
            if (up === 'RJET') return 'RJ';
            if (['R', 'IC', 'EC', 'SC', 'RJ', 'EN', 'NJ', 'LE', 'TL', 'S'].includes(up)) return up;
            if (/^R\d/.test(up)) return 'R';
            if (/^OS\d/.test(up)) return 'Os';
            if (/^SP\d/.test(up)) return 'Sp';
            if (/^S\d/.test(up)) return 'Os';
            return s.slice(0, 3);
        }

        function formatFlapHtml(value, drumType) {
            const val = String(value || '');
            if (!val) return '';

            if (drumType === 'type') {
                if (val === 'Os') return '<span class="sf-inline">O<span class="text-lower">s</span></span>';
                if (val === 'Sp') return '<span class="sf-inline">S<span class="text-lower">p</span></span>';
                if (val === 'Ex') return '<span class="sf-inline">E<span class="text-lower">x</span></span>';
                return escapeHtml(val);
            }

            if (drumType === 'dest' || drumType === 'via') {
                const escaped = escapeHtml(val);
                if (/\s+HL\.\s*N\.$/i.test(escaped)) {
                    return `<span class="sf-inline">${escaped.replace(/\s+(HL\.\s*N\.)$/i, '<span class="text-sub">$1</span>')}</span>`;
                }
                return escaped;
            }

            return escapeHtml(val);
        }

        function getFlapTone(value, drumType) {
            if (drumType === 'type') {
                if (RED_TYPES.has(value)) return 'tone-red';
                if (BLUE_TYPES.has(value)) return 'tone-blue';
            }
            if (drumType === 'delay' && value) {
                return 'tone-delay';
            }
            return '';
        }

        function extractSzKeyFromInput(raw) {
            if (!raw) return '';
            const t = String(raw).trim();
            if (/^\d{1,6}$/.test(t)) return t;
            const m = t.match(/[?&]Key=(\d+)/i) || t.match(/\bKey\s*=\s*(\d+)/i);
            return m ? m[1] : '';
        }

        function sanitizeProxyUrl(raw) {
            let v = String(raw || '').trim();
            const md = v.match(/^\[(https?:\/\/[^\]]+)\]\((https?:\/\/[^)]+)\)$/i);
            if (md) v = md[1];
            return v.trim();
        }

        function getActiveProxyUrl() {
            const userVal = sanitizeProxyUrl(state.customProxy);
            return userVal || sanitizeProxyUrl(DEFAULT_PROXY_URL);
        }

        // Sestaví vyhledávací URL proxy bez parametru ?url= (připojí ?search=...)
        function getProxySearchUrl(query) {
            const proxyBase = getActiveProxyUrl();
            if (!proxyBase) return '';
            const cleanBase = proxyBase.replace(/\/?\?url=.*$/i, '').replace(/\/+$/, '');
            return `${cleanBase}/?search=${encodeURIComponent(query.trim())}`;
        }

        // Sestaví URL pro živé číselníky CIS JŘ (stanice + dopravci) z Cloudflare Workeru
        function getProxyDictionariesUrl(refresh = false) {
            const proxyBase = getActiveProxyUrl();
            if (!proxyBase) return '';
            const cleanBase = proxyBase.replace(/\/?\?url=.*$/i, '').replace(/\/+$/, '');
            return `${cleanBase}/?dictionaries=1${refresh ? '&refresh=1' : ''}`;
        }

        function getProxyDebugUrl() {
            const proxyBase = getActiveProxyUrl();
            if (!proxyBase) return '';
            const cleanBase = proxyBase.replace(/\/?\?url=.*$/i, '').replace(/\/+$/, '');
            return `${cleanBase}/?debug=1`;
        }

        // Výpočet skutečného timestampu odjezdu se správným přechodem přes půlnoc
        function computeDepartureTimestamp(hourStr, minStr, delayMin = 0, refDate = new Date()) {
            const h = parseInt(hourStr, 10);
            const m = parseInt(minStr, 10);
            if (Number.isNaN(h) || Number.isNaN(m)) return 0;

            const d = new Date(refDate.getTime());
            d.setHours(h, m, 0, 0);

            const diffMs = d.getTime() - refDate.getTime();
            if (diffMs < -6 * 3600 * 1000) {
                d.setDate(d.getDate() + 1);
            } else if (diffMs > 18 * 3600 * 1000) {
                d.setDate(d.getDate() - 1);
            }
            return d.getTime() + (delayMin || 0) * 60000;
        }

        /* ============================================================================
           4. TŘÍDA SPLITFLAPDRUM – SKUTEČNÁ 4VRSTVÁ 3D FYZIKA BUBNU PRAGOTRON
           ============================================================================ */
        class SplitFlapDrum {
            constructor(containerEl, drumType) {
                this.type = drumType;
                this.cfg = DRUM_CONFIGS[drumType];
                this.list = [...this.cfg.baseList];
                this.currentIndex = 0;
                this.currentValue = '';
                this.targetValue = '';
                this.isFlipping = false;
                this.rafId = null;
                this.delayTimer = null;
                this.stepQueue = [];
                this.onComplete = null;

                // Individuální mechanický charakter bubnu (pro režim Patina)
                const isTired = Math.random() < 0.12;
                this.speedFactor = isTired
                    ? (1.16 + Math.random() * 0.14)
                    : (0.88 + Math.random() * 0.24);
                this.pitchJitter = 0.94 + Math.random() * 0.12;

                this.el = document.createElement('div');
                this.el.className = `sf-drum sf-align-${this.cfg.align}`;
                this.el.innerHTML = `
                    <div class="sf-half sf-half-top sf-static-top"><div class="sf-text"></div></div>
                    <div class="sf-half sf-half-bottom sf-static-bottom"><div class="sf-text"></div></div>
                    <div class="sf-half sf-half-top sf-flip-top"><div class="sf-text"></div></div>
                    <div class="sf-half sf-half-bottom sf-flip-bottom"><div class="sf-text"></div></div>
                `;
                containerEl.appendChild(this.el);

                this.staticTop = this.el.querySelector('.sf-static-top');
                this.staticBottom = this.el.querySelector('.sf-static-bottom');
                this.flipTop = this.el.querySelector('.sf-flip-top');
                this.flipBottom = this.el.querySelector('.sf-flip-bottom');

                this._paintHalf(this.staticTop, '');
                this._paintHalf(this.staticBottom, '');
            }

            _paintHalf(halfEl, value) {
                const isTop = halfEl.classList.contains('sf-half-top');
                const baseCls = isTop ? 'sf-half sf-half-top' : 'sf-half sf-half-bottom';
                const roleCls = halfEl === this.staticTop ? 'sf-static-top'
                    : halfEl === this.staticBottom ? 'sf-static-bottom'
                    : halfEl === this.flipTop ? 'sf-flip-top' : 'sf-flip-bottom';
                const tone = getFlapTone(value, this.type);
                halfEl.className = `${baseCls} ${roleCls}${tone ? ' ' + tone : ''}`;
                halfEl.firstElementChild.innerHTML = formatFlapHtml(value, this.type);
            }

            _ensureValueInDrum(value) {
                const idx = this.list.indexOf(value);
                if (idx !== -1) return idx;
                const pos = 1 + (hashString(value) % (this.list.length - 1));
                this.list.splice(pos, 0, value);
                if (pos <= this.currentIndex) this.currentIndex++;
                return pos;
            }

            _cancelFrame() {
                if (this.rafId !== null) {
                    cancelAnimationFrame(this.rafId);
                    this.rafId = null;
                }
            }

            _finishIfIdle() {
                const cb = this.onComplete;
                this.onComplete = null;
                if (cb) cb();
            }

            setTarget(newValue, startDelayMs = 0, onComplete = null) {
                const val = String(newValue || '');
                this.targetValue = val;
                this.onComplete = onComplete;

                if (this.delayTimer) {
                    clearTimeout(this.delayTimer);
                    this.delayTimer = null;
                }

                if (val === this.currentValue && !this.isFlipping) {
                    this._finishIfIdle();
                    return;
                }

                const targetIdx = this._ensureValueInDrum(val);
                const size = this.list.length;
                let totalSteps = (targetIdx - this.currentIndex + size) % size;

                if (totalSteps === 0) {
                    this.stepQueue = [];
                    if (!this.isFlipping) this._finishIfIdle();
                    return;
                }

                const steps = [];
                if (totalSteps <= this.cfg.maxSteps) {
                    for (let i = 1; i <= totalSteps; i++) {
                        steps.push((this.currentIndex + i) % size);
                    }
                } else {
                    const tailCount = this.cfg.maxSteps;
                    const startFrom = (targetIdx - tailCount + size) % size;
                    for (let i = 1; i <= tailCount; i++) {
                        steps.push((startFrom + i) % size);
                    }
                }

                this.stepQueue = steps;

                if (!this.isFlipping) {
                    if (startDelayMs > 0) {
                        this.delayTimer = setTimeout(() => {
                            this.delayTimer = null;
                            this._runNextStep();
                        }, startDelayMs);
                    } else {
                        this._runNextStep();
                    }
                }
            }

            _runNextStep() {
                this._cancelFrame();
                if (this.stepQueue.length === 0) {
                    this.isFlipping = false;
                    this.flipTop.style.display = 'none';
                    this.flipBottom.style.display = 'none';
                    this._paintHalf(this.staticTop, this.currentValue);
                    this._paintHalf(this.staticBottom, this.currentValue);
                    this._finishIfIdle();
                    return;
                }

                this.isFlipping = true;
                const nextIdx = this.stepQueue.shift();
                const nextVal = this.list[nextIdx];
                const prevVal = this.currentValue;
                const usePatina = state.patina;
                const duration = usePatina ? Math.round(this.cfg.stepMs * this.speedFactor) : this.cfg.stepMs;
                const halfDur = duration * 0.5;
                // Občasné mechanické „zaváhání“ lamely uprostřed překlopení (Patina)
                const hesitateMs = (usePatina && Math.random() < 0.028) ? (70 + Math.random() * 45) : 0;
                const totalDur = duration + hesitateMs;
                const drumPitch = usePatina ? (this.cfg.pitch * this.pitchJitter) : this.cfg.pitch;

                this._paintHalf(this.staticTop, nextVal);
                this._paintHalf(this.staticBottom, prevVal);
                this._paintHalf(this.flipTop, prevVal);
                this._paintHalf(this.flipBottom, nextVal);

                this.flipTop.style.display = 'block';
                this.flipTop.style.transform = 'rotateX(0deg)';
                this.flipTop.style.filter = 'brightness(1)';

                this.flipBottom.style.display = 'none';
                this.flipBottom.style.transform = 'rotateX(90deg)';
                this.flipBottom.style.filter = 'brightness(1.18)';

                const startTime = performance.now();
                let clickFired = false;

                const tick = (now) => {
                    const elapsed = now - startTime;
                    if (elapsed < halfDur) {
                        const p = elapsed / halfDur;
                        const deg = -90 * p;
                        const bright = 1 - 0.55 * p;
                        this.flipTop.style.transform = `rotateX(${deg.toFixed(1)}deg)`;
                        this.flipTop.style.filter = `brightness(${bright.toFixed(2)})`;
                        this.rafId = requestAnimationFrame(tick);
                    } else if (hesitateMs > 0 && elapsed < halfDur + hesitateMs) {
                        // Lamela se na zlomek sekundy zachytí téměř kolmo před pádem
                        const wobble = Math.sin((elapsed - halfDur) * 0.09) * 1.4;
                        this.flipTop.style.transform = `rotateX(${(-85 + wobble).toFixed(1)}deg)`;
                        this.flipTop.style.filter = 'brightness(0.48)';
                        this.rafId = requestAnimationFrame(tick);
                    } else if (elapsed < totalDur) {
                        if (!clickFired) {
                            clickFired = true;
                            this.flipTop.style.display = 'none';
                            this.flipBottom.style.display = 'block';
                            SoundEngine.playFlapClick(drumPitch, false, hesitateMs > 0);
                        }
                        const p = (elapsed - halfDur - hesitateMs) / halfDur;
                        const deg = 90 * (1 - p);
                        const bright = 1.22 - 0.22 * p;
                        this.flipBottom.style.transform = `rotateX(${deg.toFixed(1)}deg)`;
                        this.flipBottom.style.filter = `brightness(${bright.toFixed(2)})`;
                        this.rafId = requestAnimationFrame(tick);
                    } else {
                        this.currentIndex = nextIdx;
                        this.currentValue = nextVal;
                        this.flipTop.style.display = 'none';
                        this.flipBottom.style.display = 'none';
                        this._paintHalf(this.staticTop, nextVal);
                        this._paintHalf(this.staticBottom, nextVal);
                        this._runNextStep();
                    }
                };

                this.rafId = requestAnimationFrame(tick);
            }

            // Spustí testovací protočení bubnu o zvolený počet lamel a vrátí se na cílovou hodnotu
            spinTest(extraSteps = 10, startDelayMs = 0, onComplete = null) {
                this.onComplete = onComplete;
                if (this.delayTimer) {
                    clearTimeout(this.delayTimer);
                    this.delayTimer = null;
                }
                const targetIdx = this._ensureValueInDrum(this.targetValue);
                const size = this.list.length;
                const count = Math.max(4, Math.min(extraSteps, this.cfg.maxSteps));
                const steps = [];
                for (let i = 1; i < count; i++) {
                    steps.push((this.currentIndex + i) % size);
                }
                steps.push(targetIdx);
                this.stepQueue = steps;

                if (!this.isFlipping) {
                    if (startDelayMs > 0) {
                        this.delayTimer = setTimeout(() => {
                            this.delayTimer = null;
                            this._runNextStep();
                        }, startDelayMs);
                    } else {
                        this._runNextStep();
                    }
                }
            }
        }

        /* ============================================================================
           5. ANALOGOVÉ HODINY PRAGOTRON (BEZ SEKUNDOVÉ RUČIČKY)
           ============================================================================ */
        function initClockTicks() {
            const g = document.getElementById('clockTicks');
            if (!g) return;
            let svg = '';
            for (let i = 0; i < 60; i++) {
                const angle = i * 6;
                const isMajor = i % 5 === 0;
                const y1 = isMajor ? 5.5 : 6.5;
                const y2 = isMajor ? 15.5 : 11.5;
                const w = isMajor ? 2.4 : 1.1;
                svg += `<line x1="50" y1="${y1}" x2="50" y2="${y2}" stroke="#141619" stroke-width="${w}" transform="rotate(${angle} 50 50)" />`;
            }
            g.innerHTML = svg;
        }

        let lastClockMinute = -1;
        let clockImpulseRaf = null;

        function setClockHands(hourDeg, minDeg) {
            const hourEl = document.getElementById('hourHand');
            const minEl = document.getElementById('minuteHand');
            if (hourEl) hourEl.setAttribute('transform', `rotate(${hourDeg.toFixed(2)} 50 50)`);
            if (minEl) minEl.setAttribute('transform', `rotate(${minDeg.toFixed(2)} 50 50)`);
        }

        function animateMinuteImpulse(fromHourDeg, toHourDeg, fromMinDeg, toMinDeg) {
            if (clockImpulseRaf) cancelAnimationFrame(clockImpulseRaf);
            const dur = 260;
            const start = performance.now();
            const minDelta = ((toMinDeg - fromMinDeg + 540) % 360) - 180;
            const hourDelta = ((toHourDeg - fromHourDeg + 540) % 360) - 180;
            const overshoot = state.patina ? 1.85 : 1.35;

            SoundEngine.playClockImpulse();

            const step = (now) => {
                const p = Math.min(1, (now - start) / dur);
                let curMinDeg;
                if (p < 0.42) {
                    // Rychlý mechanický skok vpřed s lehkým přesahem
                    const t = p / 0.42;
                    const ease = 1 - Math.pow(1 - t, 3);
                    curMinDeg = fromMinDeg + (minDelta + overshoot) * ease;
                } else if (p < 0.74) {
                    // První zpětný dokmit
                    const t = (p - 0.42) / 0.32;
                    curMinDeg = toMinDeg + overshoot * (1 - t) - (overshoot * 0.28) * t;
                } else {
                    // Dosednutí na přesnou minutovou rysku
                    const t = (p - 0.74) / 0.26;
                    curMinDeg = toMinDeg - (overshoot * 0.28) * (1 - t);
                }
                const curHourDeg = fromHourDeg + hourDelta * Math.min(1, p * 1.4);
                setClockHands(curHourDeg, curMinDeg);

                if (p < 1) {
                    clockImpulseRaf = requestAnimationFrame(step);
                } else {
                    clockImpulseRaf = null;
                    setClockHands(toHourDeg, toMinDeg);
                }
            };
            clockImpulseRaf = requestAnimationFrame(step);
        }

        function initFlipClock() {
            const hSlot = document.getElementById('flipClockHourSlot');
            const mSlot = document.getElementById('flipClockMinSlot');
            if (!hSlot || !mSlot) return;
            hSlot.innerHTML = '';
            mSlot.innerHTML = '';
            state.flipClockDrums = {
                hour: new SplitFlapDrum(hSlot, 'hour'),
                minute: new SplitFlapDrum(mSlot, 'minute')
            };
        }

        function updateFlipClock(h24, m, instant = false) {
            if (!state.flipClockDrums) return;
            const hh = String(h24).padStart(2, '0');
            const mm = String(m).padStart(2, '0');
            if (instant) {
                const setNow = (drum, val) => {
                    const idx = drum._ensureValueInDrum(val);
                    drum.currentIndex = idx;
                    drum.currentValue = val;
                    drum.targetValue = val;
                    drum._paintHalf(drum.staticTop, val);
                    drum._paintHalf(drum.staticBottom, val);
                };
                setNow(state.flipClockDrums.hour, hh);
                setNow(state.flipClockDrums.minute, mm);
            } else {
                state.flipClockDrums.hour.setTarget(hh, 0);
                state.flipClockDrums.minute.setTarget(mm, 0);
            }
        }

        function updateClock() {
            const now = new Date();
            const h24 = now.getHours();
            const h = h24 % 12;
            const m = now.getMinutes();
            const targetHourDeg = (h * 30) + (m * 0.5);
            const targetMinDeg = m * 6;

            if (lastClockMinute === -1) {
                lastClockMinute = m;
                setClockHands(targetHourDeg, targetMinDeg);
                updateFlipClock(h24, m, true);
                return;
            }

            if (m !== lastClockMinute) {
                const prevM = lastClockMinute;
                const prevH = (m === 0 && prevM === 59) ? ((h + 11) % 12) : h;
                const fromHourDeg = (prevH * 30) + (prevM * 0.5);
                const fromMinDeg = prevM * 6;
                lastClockMinute = m;
                animateMinuteImpulse(fromHourDeg, targetHourDeg, fromMinDeg, targetMinDeg);
                updateFlipClock(h24, m, false);
            }
        }

        /* ============================================================================
           6. INICIALIZACE JEDNOTNÉHO DOMU TABULE (10 ŘÁDKŮ × 7 NEZÁVISLÝCH BUBNŮ)
           ============================================================================ */
        function initBoardDOM() {
            const container = document.getElementById('boardRows');
            container.innerHTML = '';
            state.drums = [];

            for (let i = 0; i < ROW_COUNT; i++) {
                const rowEl = document.createElement('div');
                rowEl.className = 'board-row';

                const slotDest = createSlot('slot-dest', 'Cílová stanice');
                const drumDest = new SplitFlapDrum(slotDest, 'dest');

                const slotVia = createSlot('slot-via', 'Směr jízdy');
                const drumVia = new SplitFlapDrum(slotVia, 'via');

                const slotType = createSlot('slot-type', 'Druh');
                const drumType = new SplitFlapDrum(slotType, 'type');

                const slotTime = createSlot('slot-time', 'Odjezd');
                const timePair = document.createElement('div');
                timePair.className = 'time-pair';
                const drumHour = new SplitFlapDrum(timePair, 'hour');
                const drumMin = new SplitFlapDrum(timePair, 'minute');
                slotTime.appendChild(timePair);

                const slotDelay = createSlot('slot-delay', 'Zpožd.');
                const drumDelay = new SplitFlapDrum(slotDelay, 'delay');

                const slotPlat = createSlot('slot-platform', 'Nást.');
                const drumPlat = new SplitFlapDrum(slotPlat, 'platform');

                rowEl.append(slotDest, slotVia, slotType, slotTime, slotDelay, slotPlat);
                rowEl.addEventListener('click', () => {
                    const item = getEffectiveQueue()[i];
                    if (item) openTrainModal(item);
                });
                container.appendChild(rowEl);

                state.drums.push({
                    rowEl,
                    dest: drumDest,
                    via: drumVia,
                    type: drumType,
                    hour: drumHour,
                    minute: drumMin,
                    delay: drumDelay,
                    platform: drumPlat
                });
            }
        }

        function createSlot(cls, mobileLabel) {
            const div = document.createElement('div');
            div.className = `cell-slot ${cls}`;
            const lbl = document.createElement('div');
            lbl.className = 'mobile-slot-label';
            lbl.textContent = mobileLabel;
            div.appendChild(lbl);
            return div;
        }

        let boardSeqToken = 0;

        // Skutečné řádkové přestavování Pragotron: další řádek se spustí až po doklapání předchozího
        function renderQueueToBoard(queue) {
            const token = ++boardSeqToken;
            const cols = ['dest', 'via', 'type', 'hour', 'minute', 'delay', 'platform'];

            const runRow = (rowIdx) => {
                if (token !== boardSeqToken || rowIdx >= ROW_COUNT) return;
                const item = queue[rowIdx] || null;
                const rowDrums = state.drums[rowIdx];
                if (rowDrums.rowEl) {
                    rowDrums.rowEl.classList.toggle('has-train', Boolean(item));
                    rowDrums.rowEl.title = item ? 'Klikněte pro detail spoje' : '';
                }

                let remaining = cols.length;
                let anyChanged = false;
                const onDrumDone = () => {
                    if (token !== boardSeqToken) return;
                    remaining--;
                    if (remaining === 0) {
                        // Krátká reléová pauza mezi přepnutím na další řádek (pokud se řádek měnil)
                        const pauseMs = anyChanged ? 75 : 0;
                        if (pauseMs > 0) {
                            setTimeout(() => runRow(rowIdx + 1), pauseMs);
                        } else {
                            runRow(rowIdx + 1);
                        }
                    }
                };

                cols.forEach((col, c) => {
                    const nextVal = item ? String(item[col] || '') : '';
                    if (nextVal !== rowDrums[col].currentValue || rowDrums[col].isFlipping) {
                        anyChanged = true;
                    }
                    rowDrums[col].setTarget(nextVal, c * 14, onDrumDone);
                });
            };

            runRow(0);
        }

        function runBoardTestWave() {
            const btn = document.getElementById('btnTestBoard');
            if (btn) btn.classList.add('btn-active');

            const token = ++boardSeqToken;
            const cols = ['dest', 'via', 'type', 'hour', 'minute', 'delay', 'platform'];
            const stepCounts = { dest: 8, via: 8, type: 6, hour: 8, minute: 10, delay: 6, platform: 6 };

            const runRow = (rowIdx) => {
                if (token !== boardSeqToken || rowIdx >= ROW_COUNT) {
                    if (token === boardSeqToken && btn) btn.classList.remove('btn-active');
                    return;
                }
                const rowDrums = state.drums[rowIdx];
                let remaining = cols.length;
                const onDrumDone = () => {
                    if (token !== boardSeqToken) return;
                    remaining--;
                    if (remaining === 0) {
                        setTimeout(() => runRow(rowIdx + 1), 65);
                    }
                };

                cols.forEach((col, c) => {
                    rowDrums[col].spinTest(stepCounts[col], c * 16, onDrumDone);
                });
            };

            runRow(0);
        }

        /* ============================================================================
           6B. FÁZE 4: SYSTÉM HLÁŠENÍ HIS (STYL VÁCLAVA KNOPA)
           ============================================================================ */
        function getEffectiveQueue() {
            if (state.customRow) {
                return [state.customRow, ...state.departuresQueue];
            }
            return state.departuresQueue;
        }

        const HisRailwayAnnouncer = (() => {
            /* --- 1. ČESKÁ ŽELEZNIČNÍ GRAMATIKA A SLOVNÍKY (UPRAVENÁ FRAZEOLOGIE HIS) --- */
            const UNITS_M = ['nula', 'jeden', 'dva', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět'];
            const UNITS_COUNT = ['nula', 'jedna', 'dva', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět'];
            const UNITS_F = ['nula', 'jedna', 'dvě', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět'];
            const UNITS_F_ACC = ['nula', 'jednu', 'dvě', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět'];
            const TEENS = ['deset', 'jedenáct', 'dvanáct', 'třináct', 'čtrnáct', 'patnáct', 'šestnáct', 'sedmnáct', 'osmnáct', 'devatenáct'];
            const TENS = ['', '', 'dvacet', 'třicet', 'čtyřicet', 'padesát', 'šedesát', 'sedmdesát', 'osmdesát', 'devadesát'];
            const HUNDREDS = ['', 'sto', 'dvě stě', 'tři sta', 'čtyři sta', 'pět set', 'šest set', 'sedm set', 'osm set', 'devět set'];

            // Dvojice bez diakritiky omezuje čtení názvu izolovaného znaku ("ú s čárkou").
            const VOWEL_LETTER_SPEECH = { A: 'aa', E: 'ee', I: 'ii', O: 'oo', U: 'uu', Y: 'yy' };
            const LINE_LETTER_SPEECH = {
                S: 'es',
                R: 'er',
                L: 'el',
                ...VOWEL_LETTER_SPEECH,
                T: 'té',
                P: 'pé',
                B: 'bé',
                C: 'cé',
                D: 'dé',
                EX: 'Ex',
                OS: 'Os',
                SP: 'Sp'
            };

            const CARRIER_NAMES = {
                'ČD': 'České dráhy',
                'CD': 'České dráhy',
                'ČESKÉ DRÁHY': 'České dráhy',
                'RJ': 'regyjo džet',
                'RJET': 'regyjo džet',
                'RJET ÚK': 'regyjo džet uu ká',
                'RJET UK': 'regyjo džet uu ká',
                'REGJ': 'regyjo džet',
                'REGIOJET': 'regyjo džet',
                'REGIODŽET': 'regyjo džet',
                'REGIODZET': 'regyjo džet',
                'REGIOJET ÚK': 'regyjo džet uu ká',
                'REGIOJET UK': 'regyjo džet uu ká',
                'REGIODŽET ÚK': 'regyjo džet uu ká',
                'REGIODŽET UK': 'regyjo džet uu ká',
                'REGIODZET ÚK': 'regyjo džet',
                'REGIODZET UK': 'regyjo džet',
                'RJÚK': 'regyjo džet',
                'RJUK': 'regyjo džet',
                'RJ ÚK': 'regyjo džet',
                'RJ UK': 'regyjo džet',
                'ARR': 'Arryva vlaky',
                'ARRV': 'Arryva vlaky',
                'ARRIVA': 'Arryva vlaky',
                'ARRIVA VLAKY': 'Arryva vlaky',
                'LE': 'Leo Express',
                'LEO': 'Leo Express',
                'LEO EXPRESS': 'Leo Express',
                'LET': 'Leo Express Tenders',
                'GWTR': 'GéWé Trejn Régio',
                'GWT': 'GéWé Trejn Régio',
                'GW TRAIN': 'GéWé Trejn Régio',
                'GW TRAIN REGIO': 'GéWé Trejn Régio',
                'DLB': 'Dý Lendrbán',
                'DIE LÄNDERBAHN': 'Dý Lendrbán',
                'DIE LÄNDERBAHN CZ': 'Dý Lendrbán',
                'TL': 'Trilex',
                'TLX': 'Trilex',
                'TRILEX': 'Trilex',
                'VBG': 'Vogtlandbán',
                'ALEX': 'Alex',
                'KŽC': 'Ká Žé Cé Doprava',
                'KZC': 'Ká Žé Cé Doprava',
                'KŽC DOPRAVA': 'Ká Žé Cé Doprava',
                'AŽD': 'aa žet dé Praha',
                'AZD': 'aa žet dé Praha',
                'AŽD PRAHA': 'aa žet dé Praha',
                'MBM': 'eM Bé eM rejl',
                'MBM RAIL': 'eM Bé eM rejl',
                'GEP': 'Gepard Express',
                'GEPARD': 'Gepard Express',
                'GEPARD EXPRESS': 'Gepard Express',
                'JHMD': 'Jindřichohradecké místní dráhy',
                'KPT': 'Ká Pé Té rail',
                'KDS': 'Kladenská dopravní a strojní',
                'RLT': 'Rejltrans',
                'RCM': 'Rejlvej Kepitl',
                'RC': 'Rejlvej Kepitl',
                'PSŽ': 'Prvá Slovenská železničná',
                'PSZ': 'Prvá Slovenská železničná',
                'ČDC': 'České dráhy Kargo',
                'CDC': 'České dráhy Kargo',
                'SŽ': 'Správa železnic',
                'SZ': 'Správa železnic',
                'ÖBB': 'Rakouské spolkové dráhy',
                'OBB': 'Rakouské spolkové dráhy',
                'OBBPV': 'Rakouské spolkové dráhy',
                'ÖBB-PV': 'Rakouské spolkové dráhy',
                'ZSSK': 'Železničná spoločnosť Slovensko',
                'DB': 'Dojče bán',
                'DBR': 'DB Regio',
                'DB REGIO': 'DB Regio',
                'PKP': 'PKP Intercity',
                'PKPIC': 'PKP Intercity',
                'PKP IC': 'PKP Intercity',
                'KD': 'Koleje Dolnošlonské',
                'KS': 'Koleje šlonské',
                'PR': 'Polregio',
                'MÁV': 'Maďarské státní dráhy',
                'MAV': 'Maďarské státní dráhy',
                'MÁV-START': 'Maďarské státní dráhy',
                'MAVSTART': 'Maďarské státní dráhy',
                'GYSEV': 'GYSEV',
                'SBB': 'Švýcarské spolkové dráhy',
                'WB': 'Westbahn',
                'ODEG': 'ODEG',
                'LT': 'LokoTrain',
                'VIAMONT': 'Viamont',
                'DSB': 'Dánské státní dráhy',
                'SJ': 'Švédské státní dráhy',
                'NS': 'Nizozemské dráhy',
                'SNCB': 'Belgické státní dráhy',
                'NMBS': 'Belgické státní dráhy',
                'ES': 'juropijen slípr',
                'EUROPEAN SLEEPER': 'juropijen slípr',
                'SNCF': 'Francouzské státní dráhy',
                'FS': 'Italské státní dráhy',
                'TRENITALIA': 'Trenitalia',
                'HŽ': 'Chorvatské dráhy',
                'HZ': 'Chorvatské dráhy',
                'HŽPP': 'Chorvatské dráhy',
                'HZPP': 'Chorvatské dráhy',
                'SŽ-PP': 'Slovinské železnice',
                'SZ-PP': 'Slovinské železnice',
                'UZ': 'Ukrajinské železnice',
                'PKPPR': 'Polregio'
            };

            function cleanCarrierSpokenName(raw) {
                return String(raw || '')
                    .replace(/,\s*(?:a\.?\s*s\.?|s\.?\s*r\.?\s*o\.?|spol\.\s*s\s*r\.?\s*o\.?|o\.?\s*p\.?\s*s\.?|z\.?\s*s\.?|v\.?\s*o\.?\s*s\.?|k\.?\s*s\.?|s\.?\s*p\.?|GmbH|AG|SE|z\.\s*ú\.)\.?/gi, '')
                    .replace(/\s+(?:a\.?\s*s\.?|s\.?\s*r\.?\s*o\.?|spol\.\s*s\s*r\.?\s*o\.?|o\.?\s*p\.?\s*s\.?|z\.?\s*s\.?|GmbH|AG|SE|z\.\s*ú\.)\.?$/gi, '')
                    .replace(/[,.;]+$/, '')
                    .replace(/\bregio\s*jet\b/gi, 'Regiodžet')
                    .replace(/\s+/g, ' ')
                    .trim();
            }

            // Vrátí mluvený název dopravce; odstraní právní formaly (a.s., s.r.o.), zkusí varianty bez diakritiky
            function resolveSingleCarrier(rawOperator) {
                const raw = String(rawOperator || '').trim();
                if (!raw) return '';
                const cleaned = cleanCarrierSpokenName(raw);
                const candidates = [
                    raw.toUpperCase(),
                    cleaned.toUpperCase(),
                    stripDiacritics(raw).toUpperCase().replace(/[^A-Z0-9 ]+/g, '').trim(),
                    stripDiacritics(cleaned).toUpperCase().replace(/[^A-Z0-9]+/g, '')
                ];
                for (const key of candidates) {
                    if (key && CARRIER_NAMES[key]) return CARRIER_NAMES[key];
                }
                // Pokud už obsahuje mezery nebo malá písmena (např. neznámý plný název z CIS JŘ), očistíme a vrátíme
                if (cleaned.length >= 6 && (cleaned.includes(' ') || /[a-záčďéěíňóřšťúůýž]/.test(cleaned))) {
                    return cleaned;
                }
                // Jinak neznámá krátká zkratka -> raději nevyřknout nesrozumitelný shluk písmen
                return '';
            }

            function resolveCarrierSpokenName(rawOperator) {
                const raw = String(rawOperator || '').trim();
                if (!raw) return '';
                const direct = resolveSingleCarrier(raw);
                const normalizeVowels = (text) => text.replace(
                    /(^|[\s,(])([ÁÉÍÓÚÝ])(?=$|[\s,.)])/gi,
                    (_, prefix, vowel) => prefix + VOWEL_LETTER_SPEECH[stripDiacritics(vowel).toUpperCase()]
                );
                if (direct) return normalizeVowels(direct);
                if (raw.includes('/')) {
                    const parts = raw.split('/').map(p => resolveSingleCarrier(p)).filter(Boolean);
                    if (parts.length > 0) return normalizeVowels(Array.from(new Set(parts)).join(' a '));
                }
                return '';
            }

            // Dynamický fond plných názvů stanic a párů zkratka -> plný název z Cloudflare Workeru
            let workerFullStations = [];
            let workerStationPairs = {};
            let workerDictStats = {
                stations: 0,
                pairs: 0,
                carriers: Object.keys(CARRIER_NAMES).length,
                fromWorker: false,
                workerVersion: null,
                errors: {},
                lastError: '',
                updatedAt: null
            };

            function setDictionaryError(msg) {
                workerDictStats = { ...workerDictStats, lastError: String(msg || '') };
            }

            function applyExternalDictionaries(data) {
                if (!data || typeof data !== 'object') return;
                if (Array.isArray(data.stations) && data.stations.length > 0) {
                    workerFullStations = data.stations.filter(s => typeof s === 'string' && s.trim().length >= 2);
                }
                if (data.stationPairs && typeof data.stationPairs === 'object') {
                    workerStationPairs = { ...workerStationPairs, ...data.stationPairs };
                }
                if (data.carriers && typeof data.carriers === 'object') {
                    for (const [code, spoken] of Object.entries(data.carriers)) {
                        const k = String(code || '').trim().toUpperCase();
                        const v = cleanCarrierSpokenName(spoken);
                        if (k && v && !CARRIER_NAMES[k]) {
                            CARRIER_NAMES[k] = resolveSingleCarrier(v) || v;
                        }
                    }
                }
                workerDictStats = {
                    stations: workerFullStations.length,
                    pairs: Object.keys(workerStationPairs).length,
                    carriers: Object.keys(CARRIER_NAMES).length,
                    fromWorker: workerFullStations.length > 0,
                    workerVersion: data.workerVersion || null,
                    errors: data.errors || {},
                    lastError: '',
                    updatedAt: data.updatedAt || null
                };
            }

            function numberToCzechWords(n, gender = 'm') {
                const num = parseInt(n, 10);
                if (Number.isNaN(num) || num < 0) return String(n || '');
                if (num === 0) return 'nula';
                const units = gender === 'count' ? UNITS_COUNT
                    : gender === 'f' ? UNITS_F
                    : gender === 'f_acc' ? UNITS_F_ACC
                    : UNITS_M;

                const under1000 = (x, gUnits) => {
                    const parts = [];
                    const h = Math.floor(x / 100);
                    const r = x % 100;
                    if (h > 0) parts.push(HUNDREDS[h]);
                    if (r >= 10 && r < 20) {
                        parts.push(TEENS[r - 10]);
                    } else {
                        const t = Math.floor(r / 10);
                        const u = r % 10;
                        if (t > 0) parts.push(TENS[t]);
                        if (u > 0) parts.push(gUnits[u]);
                    }
                    return parts.join(' ');
                };

                if (num < 1000) return under1000(num, units);
                const th = Math.floor(num / 1000);
                const rem = num % 1000;
                let thStr = '';
                if (th === 1) thStr = 'tisíc';
                else if (th >= 2 && th <= 4) thStr = `${UNITS_M[th]} tisíce`;
                else thStr = `${under1000(th, UNITS_M)} tisíc`;

                return rem > 0 ? `${thStr} ${under1000(rem, units)}` : thStr;
            }

            // Autentické skupinové čtení čísel vlaků v HIS:
            // 670 -> šest set sedmdesát | 9443 -> devadesát čtyři čtyřicet tři | 19001 -> devatenáct nula nula jedna
            function formatTrainNumberHis(numRaw) {
                const digits = String(numRaw || '').replace(/\D/g, '');
                if (!digits) return '';
                const len = digits.length;

                if (len <= 3) {
                    return numberToCzechWords(digits, 'count');
                }

                const speakTwoDigits = (pair) => {
                    if (pair === '00') return 'nula nula';
                    if (pair[0] === '0') return `nula ${UNITS_COUNT[parseInt(pair[1], 10)]}`;
                    return numberToCzechWords(pair, 'count');
                };

                if (len === 4) {
                    const p1 = digits.slice(0, 2);
                    const p2 = digits.slice(2, 4);
                    return `${speakTwoDigits(p1)} ${speakTwoDigits(p2)}`;
                }

                if (len === 5) {
                    const p1 = digits.slice(0, 2);
                    const rest = digits.slice(2, 5);
                    if (rest[0] === '0') {
                        return `${speakTwoDigits(p1)} nula ${speakTwoDigits(rest.slice(1))}`;
                    }
                    return `${speakTwoDigits(p1)} ${numberToCzechWords(rest, 'count')}`;
                }

                return digits.split('').map(d => UNITS_COUNT[parseInt(d, 10)]).join(' ');
            }

            // Linka IDS: S9 -> linky es devět | R20 -> linky er dvacet | S9a -> linky es devět á | S4/S40 -> linky es čtyři a es čtyřicet
            function formatLineHis(lineRaw) {
                const clean = String(lineRaw || '').replace(/^linka\s+/i, '').trim();
                if (!clean || /^[-–—]+$/.test(clean)) return '';

                const speakOne = (token) => {
                    const t = token.trim();
                    const m = t.match(/^([A-Za-z]+)\s*(\d+)([A-Za-z])?$/);
                    if (m) {
                        const prefixUp = m[1].toUpperCase();
                        const spokenPrefix = LINE_LETTER_SPEECH[prefixUp] || m[1];
                        const numPart = numberToCzechWords(m[2], 'count');
                        const tail = m[3] ? ` ${SECTOR_LETTER_SPEECH[m[3].toUpperCase()] || m[3]}` : '';
                        return `${spokenPrefix} ${numPart}${tail}`;
                    }
                    const num = t.match(/^(\d+)([A-Za-z])?$/);
                    if (num) {
                        const tail = num[2] ? ` ${SECTOR_LETTER_SPEECH[num[2].toUpperCase()] || num[2]}` : '';
                        return `${numberToCzechWords(num[1], 'count')}${tail}`;
                    }
                    return t;
                };

                if (/[\/,]/.test(clean)) {
                    const parts = clean.split(/\s*[\/,]\s*/).filter(Boolean).map(speakOne);
                    if (parts.length > 0) return `linky ${parts.join(' a ')}`;
                }
                return `linky ${speakOne(clean)}`;
            }

            // Čas ve 4. pádě po předložce v/ve: 01:01 -> "v jednu hodinu jednu minutu"; při :00 "nula minut"
            function formatCzechTimeHis(hourStr, minStr) {
                const h = parseInt(hourStr, 10);
                const m = parseInt(minStr, 10);
                if (Number.isNaN(h) || Number.isNaN(m)) return '';

                const prep = ([2, 3, 4, 12, 13, 14].includes(h) || h >= 20) ? 've' : 'v';
                let hWord;
                if (h === 0) hWord = 'nula hodin';
                else if (h === 1) hWord = 'jednu hodinu';
                else if (h >= 2 && h <= 4) hWord = `${UNITS_F[h]} hodiny`;
                else hWord = `${numberToCzechWords(h, 'count')} hodin`;

                let mWord;
                if (m === 0) mWord = 'nula minut';
                else if (m === 1) mWord = 'jednu minutu';
                else if (m >= 2 && m <= 4) mWord = `${UNITS_F[m]} minuty`;
                else mWord = `${numberToCzechWords(m, 'count')} minut`;

                return `${prep} ${hWord} ${mWord}`;
            }

            // Zpoždění ve 4. pádě (jednu minutu, dvě minuty, patnáct minut)
            function formatDelayHis(delayMin) {
                const d = parseInt(delayMin, 10) || 0;
                if (d <= 0) return '';
                if (d === 1) return 'jednu minutu';
                if (d >= 2 && d <= 4) return `${UNITS_F[d]} minuty`;
                return `${numberToCzechWords(d, 'count')} minut`;
            }

            // Česká výslovnost částí nástupišť a písmenných sektorů
            const PLATFORM_DIRECTION_PART = {
                S: 'severní část',
                J: 'jižní část',
                V: 'východní část',
                Z: 'západní část'
            };

            const PLATFORM_SIDE_PART = {
                L: 'vlevo',
                P: 'vpravo'
            };

            // Speciální pojmenovaná nástupiště v konkrétních stanicích (ověřeno skenem všech 2 689 stanic SŽ)
            const SPECIAL_STATION_PLATFORMS = {
                'tabor': {
                    'B': { od: 'od bechyňského nástupiště', k: 'k bechyňskému nástupišti', u: 'u bechyňského nástupiště' },
                    'BECH': { od: 'od bechyňského nástupiště', k: 'k bechyňskému nástupišti', u: 'u bechyňského nástupiště' },
                    'BECHYNSKE': { od: 'od bechyňského nástupiště', k: 'k bechyňskému nástupišti', u: 'u bechyňského nástupiště' }
                },
                'verovice': {
                    'S': { od: 'od štramberského nástupiště', k: 'k štramberskému nástupišti', u: 'u štramberského nástupiště' },
                    'STR': { od: 'od štramberského nástupiště', k: 'k štramberskému nástupišti', u: 'u štramberského nástupiště' },
                    'STRAMBERSKE': { od: 'od štramberského nástupiště', k: 'k štramberskému nástupišti', u: 'u štramberského nástupiště' }
                },
                'praha smichov': {
                    'S': { od: 'od severního nástupiště', k: 'k severnímu nástupišti', u: 'u severního nástupiště' },
                    'SN': { od: 'od severního nástupiště', k: 'k severnímu nástupišti', u: 'u severního nástupiště' },
                    'SEVERNI': { od: 'od severního nástupiště', k: 'k severnímu nástupišti', u: 'u severního nástupiště' }
                },
                'tremesna ve slezsku': {
                    'OSOBLAH': { od: 'od osoblážského nástupiště', k: 'k osoblážskému nástupišti', u: 'u osoblážského nástupiště' },
                    'OSOBLAHA': { od: 'od osoblážského nástupiště', k: 'k osoblážskému nástupišti', u: 'u osoblážského nástupiště' }
                },
                'caslav': {
                    'MN': { od: 'z místního nádraží', k: 'k místnímu nádraží', u: 'u místního nádraží' }
                },
                'stare mesto u uherskeho hradiste': {
                    'H': { od: 'od nástupiště há', k: 'k nástupišti há', u: 'u nástupiště há' }
                }
            };

            const SECTOR_LETTER_SPEECH = {
                ...VOWEL_LETTER_SPEECH,
                B: 'bé', C: 'cé', D: 'dé', F: 'ef',
                G: 'gé', H: 'há', J: 'jé', K: 'ká', L: 'el',
                M: 'em', N: 'en', P: 'pé', Q: 'kvé', R: 'er',
                S: 'es', T: 'té', V: 'vé', W: 'dvojité vé',
                X: 'iks', Z: 'zet'
            };

            // Převod přípony nástupiště (vč. čárky/mezery) na autentickou železniční podobu:
            //  - Světové strany S/J/V/Z  -> ", severní část" / ", jižní část" / ", východní část" / ", západní část"
            //  - Strany L/P              -> " vlevo" / " vpravo"
            //  - Jednopísmenné (1A, 1B)  -> " a" / " bé" (krátké "a", bez slova sektor)
            //  - Písmenné intervaly      -> ", sektory a a bé" | ", sektory dé, é, ef" (vždy množné číslo "sektory")
            function formatPlatformSuffixHis(suffixRaw) {
                const s = String(suffixRaw || '')
                    .replace(/[–—]/g, '-')
                    .replace(/\s+/g, '')
                    .toUpperCase();
                if (!s) return '';

                // Směrové/polohové páry (např. S-J, V-Z, L-P)
                if (s === 'S-J' || s === 'J-S') return ', severní a jižní část';
                if (s === 'V-Z' || s === 'Z-V') return ', východní a západní část';
                if (s === 'L-P' || s === 'P-L') return ' vlevo a vpravo';

                // Interval v abecedě, např. A-B, D-F, A-D -> množné číslo "sektory"
                const rangeMatch = s.match(/^([A-Z])-([A-Z])$/);
                if (rangeMatch) {
                    const startCode = rangeMatch[1].charCodeAt(0);
                    const endCode = rangeMatch[2].charCodeAt(0);
                    if (startCode < endCode && (endCode - startCode) <= 12) {
                        const letters = [];
                        for (let code = startCode; code <= endCode; code++) {
                            const ch = String.fromCharCode(code);
                            letters.push(SECTOR_LETTER_SPEECH[ch] || ch);
                        }
                        if (letters.length === 2) {
                            return `, sektory ${letters[0]} a ${letters[1]}`;
                        }
                        return `, sektory ${letters.join(', ')}`;
                    }
                }

                // Dvě sousední písmena bez pomlčky (např. 1AB, 2BC) -> ", sektory a a bé"
                if (/^[A-Z]{2}$/.test(s) && s.charCodeAt(0) < s.charCodeAt(1) && (s.charCodeAt(1) - s.charCodeAt(0)) <= 6) {
                    const letters = [];
                    for (let code = s.charCodeAt(0); code <= s.charCodeAt(1); code++) {
                        const ch = String.fromCharCode(code);
                        letters.push(SECTOR_LETTER_SPEECH[ch] || ch);
                    }
                    return letters.length === 2
                        ? `, sektory ${letters[0]} a ${letters[1]}`
                        : `, sektory ${letters.join(', ')}`;
                }

                // Jednopísmenné označení: světová strana -> část, L/P -> vlevo/vpravo, ostatní (1A, 1B) -> písmeno přímo za číslem
                if (/^[A-Z]$/.test(s)) {
                    if (PLATFORM_DIRECTION_PART[s]) {
                        return `, ${PLATFORM_DIRECTION_PART[s]}`;
                    }
                    if (PLATFORM_SIDE_PART[s]) {
                        return ` ${PLATFORM_SIDE_PART[s]}`;
                    }
                    return ` ${SECTOR_LETTER_SPEECH[s] || s}`;
                }

                // Výčet více sektorů oddělený čárkou nebo plus (např. A,B nebo D,E,F) -> množné číslo "sektory"
                if (/^[A-Z](?:[,+][A-Z])+$/.test(s)) {
                    const parts = s.split(/[,+]/).map(ch => SECTOR_LETTER_SPEECH[ch] || ch);
                    if (parts.length === 2) return `, sektory ${parts[0]} a ${parts[1]}`;
                    return `, sektory ${parts.join(', ')}`;
                }

                return ` ${s}`;
            }

            // Nástupiště vždy s číslovkou v 1. pádě (1 -> "jedna") + podpora BUS/NAD a pojmenovaných nástupišť
            function formatPlatformHis(platformRaw, prepositionMode = 'od', stationNameRaw = '') {
                const raw = String(platformRaw || '')
                    .replace(/[–—]/g, '-')
                    .replace(/\s+/g, ' ')
                    .trim()
                    .toUpperCase();
                if (!raw) return '';

                // Náhradní autobusová doprava místo čísla nástupiště
                if (/^(?:BUS|NAD|AUT|AUTOBUS)$/.test(raw)) {
                    if (prepositionMode === 'k') return 'k zastávce náhradní autobusové dopravy';
                    if (prepositionMode === 'u') return 'u zastávky náhradní autobusové dopravy';
                    return 'ze zastávky náhradní autobusové dopravy';
                }

                // Speciální pojmenovaná nástupiště konkrétní stanice (např. Tábor B -> bechyňské nástupiště, Veřovice -> štramberské)
                const stKey = normalizeStationLookupKey(stationNameRaw || state.stationQuery || '');
                const platKey = stripDiacritics(raw).replace(/[^a-z0-9]/g, '').toUpperCase();
                if (stKey && SPECIAL_STATION_PLATFORMS[stKey] && SPECIAL_STATION_PLATFORMS[stKey][platKey]) {
                    const entry = SPECIAL_STATION_PLATFORMS[stKey][platKey];
                    return entry[prepositionMode] || entry.od;
                }

                const prepPhrase = prepositionMode === 'k' ? 'k nástupišti číslo'
                    : prepositionMode === 'u' ? 'u nástupiště číslo'
                    : 'od nástupiště číslo';
                const prepNoNum = prepositionMode === 'k' ? 'k nástupišti'
                    : prepositionMode === 'u' ? 'u nástupiště'
                    : 'od nástupiště';

                // Světová strana před číslem nástupiště (např. Suchdol nad Odrou "J 4" / "J4")
                const leadDirMatch = raw.match(/^([SJVZ])\s*(\d{1,2})$/);
                if (leadDirMatch) {
                    const dirPart = PLATFORM_DIRECTION_PART[leadDirMatch[1]];
                    const numWord = numberToCzechWords(parseInt(leadDirMatch[2], 10), 'count');
                    return `${prepPhrase} ${numWord}, ${dirPart}`;
                }

                const match = raw.match(/^(\d{1,2})\s*([A-Z]{1,2}(?:\s*[-,+]\s*[A-Z])*)?$/);
                if (!match) {
                    const numLead = raw.match(/^(\d{1,2})\b(.*)$/);
                    if (numLead) {
                        const numWord = numberToCzechWords(parseInt(numLead[1], 10), 'count');
                        const rest = numLead[2].trim();
                        return rest ? `${prepPhrase} ${numWord}${formatPlatformSuffixHis(rest)}` : `${prepPhrase} ${numWord}`;
                    }
                    // Čistě písmenné nástupiště bez čísla (např. "B", "S") -> bez slova "číslo"
                    if (/^[A-Z]$/.test(raw)) {
                        return `${prepNoNum} ${SECTOR_LETTER_SPEECH[raw] || raw}`;
                    }
                    // Slovní pojmenování nástupiště (např. "BECHYŇSKÉ", "ŠTRAMBERSKÉ", "SEVERNÍ")
                    const lowerWord = raw.toLocaleLowerCase('cs-CZ');
                    if (/[éí]$/.test(lowerWord) && lowerWord.length >= 4) {
                        const stem = lowerWord.slice(0, -1);
                        const isSoft = lowerWord.endsWith('í');
                        if (prepositionMode === 'k') return `k ${stem}${isSoft ? 'ímu' : 'ému'} nástupišti`;
                        if (prepositionMode === 'u') return `u ${stem}${isSoft ? 'ího' : 'ého'} nástupiště`;
                        return `od ${stem}${isSoft ? 'ího' : 'ého'} nástupiště`;
                    }
                    return `${prepNoNum} ${toNaturalCase(raw)}`;
                }

                const num = parseInt(match[1], 10);
                const sectorCode = match[2] || '';
                const base = `${prepPhrase} ${numberToCzechWords(num, 'count')}`;

                if (!sectorCode) return base;
                return `${base}${formatPlatformSuffixHis(sectorCode)}`;
            }

            const CS_WORD_CHAR = 'A-Za-z0-9ÁČĎÉĚÍŇÓŘŠŤÚŮÝŽáčďéěíňóřšťúůýžŁłŚśŹźŻżĆćŃńÓóĘęĄąÄäÖöÜüßÉéŰűŐőÚúÍíØøÆæÅåÔôĽľĹĺŔŕĐđÀàÈèÊêËëÎîÏïÙùÛûÇçŒœÌìÒò';

            // Unicode-bezpečná náhrada celých tokenů (opravuje chybu JS ASCII \b u Č, Ř, Š, Ž, Á, É, Í, Ě, Ł...)
            function replaceCsToken(str, bodyPattern, replacement) {
                const re = new RegExp(`(^|[^${CS_WORD_CHAR}])(${bodyPattern})(?=[^${CS_WORD_CHAR}]|$)`, 'gi');
                return str.replace(re, (_, prefix) => `${prefix}${replacement}`);
            }

            // Bezpečná náhrada pro začátek/konec slovní fráze s diakritikou
            function replaceCsCaseWord(str, bodyPattern, replacement) {
                const re = new RegExp(`(^|[^${CS_WORD_CHAR}])(${bodyPattern})(?=[^${CS_WORD_CHAR}]|$)`, 'gi');
                return str.replace(re, (_, prefix) => `${prefix}${replacement}`);
            }

            function normalizeStationLookupKey(raw) {
                return stripDiacritics(String(raw || ''))
                    .replace(/\.([a-z0-9])/g, '. $1')
                    .replace(/[.,\-\/()]+/g, ' ')
                    .replace(/\s+/g, ' ')
                    .trim();
            }

            function toNaturalCase(raw) {
                const lowerPreps = new Set([
                    'u', 'v', 've', 'na', 'nad', 'pod', 'před', 'za', 'z', 'ze', 's', 'se', 'k', 'ke', 'a',
                    'an', 'der', 'am', 'im', 'bei', 'ob', 'in', 'zu',
                    'de', 'du', 'des', 'la', 'le', 'les', 'sur', 'en',
                    'di', 'da', 'del', 'della',
                    'aan', 'den', 'van', 'w'
                ]);
                const keepUpper = new Set(['SBB', 'CFF', 'FFS', 'TGV', 'ICE', 'DB', 'ÖBB', 'NS', 'DSB', 'SJ']);
                const cleaned = String(raw || '').replace(/\s+/g, ' ').trim();
                if (!cleaned) return '';

                return cleaned.split(' ').map((word, wIdx) => {
                    return word.split('-').map((part, pIdx) => {
                        if (!part) return '';
                        const up = part.toUpperCase();
                        if (keepUpper.has(up)) return up;
                        if (/^[IVX]{1,4}$/.test(part) && (wIdx > 0 || pIdx > 0)) return part;
                        const low = part.toLocaleLowerCase('cs-CZ');
                        if (wIdx > 0 && pIdx === 0 && lowerPreps.has(low)) return low;
                        return low.charAt(0).toLocaleUpperCase('cs-CZ') + low.slice(1);
                    }).join('-');
                }).join(' ');
            }

            // Rozšířený slovník častých i nejednoznačných zkratek stanic SŽ
            const EXACT_STATION_EXPANSIONS = {
                'st mesto u uh h': 'Staré Město u Uherského Hradiště',
                'st mesto u uh hr': 'Staré Město u Uherského Hradiště',
                'st mesto u uh hrad': 'Staré Město u Uherského Hradiště',
                'st mesto u uh hradiste': 'Staré Město u Uherského Hradiště',
                'stare mesto u uh h': 'Staré Město u Uherského Hradiště',
                'stare mesto u uh hradiste': 'Staré Město u Uherského Hradiště',
                'uh hradiste': 'Uherské Hradiště',
                'uh brod': 'Uherský Brod',
                'uh ostroh': 'Uherský Ostroh',
                'veseli n l': 'Veselí nad Lužnicí',
                'veseli n luz': 'Veselí nad Lužnicí',
                'veseli n luznici': 'Veselí nad Lužnicí',
                'veseli n m': 'Veselí nad Moravou',
                'veseli n mor': 'Veselí nad Moravou',
                'usti n l': 'Ústí nad Labem',
                'usti n l hl n': 'Ústí nad Labem hlavní nádraží',
                'usti n l zap': 'Ústí nad Labem západ',
                'usti n l zapad': 'Ústí nad Labem západ',
                'usti n l str': 'Ústí nad Labem-Střekov',
                'usti n l strekov': 'Ústí nad Labem-Střekov',
                'usti n o': 'Ústí nad Orlicí',
                'usti n orl': 'Ústí nad Orlicí',
                'usti n orlici': 'Ústí nad Orlicí',
                'usti n orl m': 'Ústí nad Orlicí město',
                'tyniste n o': 'Týniště nad Orlicí',
                'tyniste n orl': 'Týniště nad Orlicí',
                'kostelec n o': 'Kostelec nad Orlicí',
                'kostelec n orl': 'Kostelec nad Orlicí',
                'kostelec n l': 'Kostelec nad Labem',
                'klasterec n o': 'Klášterec nad Ohří',
                'klasterec n ohri': 'Klášterec nad Ohří',
                'ostrov n o': 'Ostrov nad Ohří',
                'ostrov n ohri': 'Ostrov nad Ohří',
                'frydlant n o': 'Frýdlant nad Ostravicí',
                'frydlant n ostr': 'Frýdlant nad Ostravicí',
                'namest n o': 'Náměšť nad Oslavou',
                'namest n osl': 'Náměšť nad Oslavou',
                'nove mesto n m': 'Nové Město na Moravě',
                'n mesto n m': 'Nové Město na Moravě',
                'nove mesto n met': 'Nové Město nad Metují',
                'n mesto n met': 'Nové Město nad Metují',
                'nove mesto n metuji': 'Nové Město nad Metují',
                'jablonec n n': 'Jablonec nad Nisou',
                'jabl n n': 'Jablonec nad Nisou',
                'jablonec n nisou': 'Jablonec nad Nisou',
                'hradek n n': 'Hrádek nad Nisou',
                'zdar n s': 'Žďár nad Sázavou',
                'zdar n saz': 'Žďár nad Sázavou',
                'svetla n s': 'Světlá nad Sázavou',
                'svetla n saz': 'Světlá nad Sázavou',
                'svetla n sazavou': 'Světlá nad Sázavou',
                'ledec n s': 'Ledeč nad Sázavou',
                'tynec n s': 'Týnec nad Sázavou',
                'tynec n l': 'Týnec nad Labem',
                'recany n l': 'Řečany nad Labem',
                'chlumec n c': 'Chlumec nad Cidlinou',
                'chlumec n cidl': 'Chlumec nad Cidlinou',
                'rychnov n kn': 'Rychnov nad Kněžnou',
                'roznov p r': 'Rožnov pod Radhoštěm',
                'roznov p radh': 'Rožnov pod Radhoštěm',
                'frenstat p r': 'Frenštát pod Radhoštěm',
                'frenstat p radh': 'Frenštát pod Radhoštěm',
                'rozmit p trems': 'Rožmitál pod Třemšínem',
                'rozmital p trems': 'Rožmitál pod Třemšínem',
                'bela p bezd': 'Bělá pod Bezdězem',
                'lipnik n bec': 'Lipník nad Bečvou',
                'lipnik n becvou': 'Lipník nad Bečvou',
                'skalice n svit': 'Skalice nad Svitavou',
                'skalice n svitavou': 'Skalice nad Svitavou',
                'kouty n des': 'Kouty nad Desnou',
                'hrusovany n jevis': 'Hrušovany nad Jevišovkou',
                'benesov n plouc': 'Benešov nad Ploučnicí',
                'plana n luz': 'Planá nad Lužnicí',
                'plana n luznici': 'Planá nad Lužnicí',
                'plana u m l': 'Planá u Mariánských Lázní',
                'plana u mar laz': 'Planá u Mariánských Lázní',
                'blatno u jes': 'Blatno u Jesenice',
                'luzna u rak': 'Lužná u Rakovníka',
                'benesov u pr': 'Benešov u Prahy',
                'roztoky u pr': 'Roztoky u Prahy',
                'mosty u jabl': 'Mosty u Jablunkova',
                'mosty u jablunk': 'Mosty u Jablunkova',
                'kamenny ujezd u c budejovic': 'Kamenný Újezd u Českých Budějovic',
                'hranice n m': 'Hranice na Moravě',
                'hranice na mor': 'Hranice na Moravě',
                'hranice na morave': 'Hranice na Moravě',
                'hranice na morave mesto': 'Hranice na Moravě město',
                'vyskov n m': 'Vyškov na Moravě',
                'vyskov na mor': 'Vyškov na Moravě',
                'vyskov na morave': 'Vyškov na Moravě',
                'zabreh n m': 'Zábřeh na Moravě',
                'zabreh na mor': 'Zábřeh na Moravě',
                'zabreh na morave': 'Zábřeh na Moravě',
                'dvur kral n l': 'Dvůr Králové nad Labem',
                'dvur kralove n l': 'Dvůr Králové nad Labem',
                'pardubice rosice n l': 'Pardubice-Rosice nad Labem',
                'lysa n l': 'Lysá nad Labem',
                'lysa n lab': 'Lysá nad Labem',
                'lysa n labem': 'Lysá nad Labem',
                'roudnice n l': 'Roudnice nad Labem',
                'roudnice n lab': 'Roudnice nad Labem',
                'roudnice n labem': 'Roudnice nad Labem',
                'brandys n l': 'Brandýs nad Labem',
                'brandys n labem': 'Brandýs nad Labem',
                'brandys n l st boleslav': 'Brandýs nad Labem-Stará Boleslav',
                'brandys n labem st boleslav': 'Brandýs nad Labem-Stará Boleslav',
                'kralupy n v': 'Kralupy nad Vltavou',
                'kralupy n vlt': 'Kralupy nad Vltavou',
                'hluboka n vlt': 'Hluboká nad Vltavou',
                'tyn n vlt': 'Týn nad Vltavou',
                'plzen jiz predm': 'Plzeň-Jižní Předměstí',
                'plzen doubr': 'Plzeň-Doubravka',
                'brno kral pole': 'Brno-Královo Pole',
                'brno ziden': 'Brno-Židenice',
                'brno chrl': 'Brno-Chrlice',
                'brno hor hersp': 'Brno-Horní Heršpice',
                'ostrava svin': 'Ostrava-Svinov',
                'ostrava kunc': 'Ostrava-Kunčice',
                'kladno roz': 'Kladno-Rozdělov',
                'kladno rozd': 'Kladno-Rozdělov',
                'kladno ostr': 'Kladno-Ostrovec',
                'praha smich': 'Praha-Smíchov',
                'praha vysoc': 'Praha-Vysočany',
                'praha vrsov': 'Praha-Vršovice',
                'praha holes': 'Praha-Holešovice',
                'praha holes zast': 'Praha-Holešovice zastávka',
                'praha host': 'Praha-Hostivař',
                'praha bech': 'Praha-Běchovice',
                'praha jinon': 'Praha-Jinonice',
                'praha zlic': 'Praha-Zličín',
                'praha cak': 'Praha-Čakovice',
                'praha hor poc': 'Praha-Horní Počernice',
                'praha dol mech': 'Praha-Dolní Měcholupy',
                'praha hor mech': 'Praha-Horní Měcholupy',
                'praha klan': 'Praha-Klánovice',
                'praha uhr': 'Praha-Uhříněves',
                'praha radot': 'Praha-Radotín',
                'praha zahr mesto': 'Praha-Zahradní Město',
                'praha masaryk n': 'Praha Masarykovo nádraží',
                'praha masarykovo n': 'Praha Masarykovo nádraží',
                'praha hl nadr': 'Praha hlavní nádraží',
                'kadan prun': 'Kadaň-Prunéřov',
                'kadan predm': 'Kadaň předměstí',
                'kral dvur': 'Králův Dvůr',
                'havl brod': 'Havlíčkův Brod',
                'h brod': 'Havlíčkův Brod',
                'jindr hradec': 'Jindřichův Hradec',
                'j hradec': 'Jindřichův Hradec',
                'hr kralove': 'Hradec Králové',
                'hr kralove hl n': 'Hradec Králové hlavní nádraží',
                'ml boleslav': 'Mladá Boleslav',
                'ml boleslav hl n': 'Mladá Boleslav hlavní nádraží',
                'ml boleslav m': 'Mladá Boleslav město',
                'st boleslav': 'Stará Boleslav',
                'st paka': 'Stará Paka',
                'n paka': 'Nová Paka',
                'n jicin': 'Nový Jičín',
                'n bydzov': 'Nový Bydžov',
                'n bor': 'Nový Bor',
                'val mezirici': 'Valašské Meziříčí',
                'valas mezirici': 'Valašské Meziříčí',
                'val klobouky': 'Valašské Klobouky',
                'vel mezirici': 'Velké Meziříčí',
                'v mezirici': 'Velké Meziříčí',
                'marian lazne': 'Mariánské Lázně',
                'mar lazne': 'Mariánské Lázně',
                'frant lazne': 'Františkovy Lázně',
                'karl vary': 'Karlovy Vary',
                'k vary': 'Karlovy Vary',
                'k vary dol n': 'Karlovy Vary dolní nádraží',
                'karl vary dol n': 'Karlovy Vary dolní nádraží',
                'c budejovice': 'České Budějovice',
                'c trebova': 'Česká Třebová',
                'c lipa': 'Česká Lípa',
                'c lipa hl n': 'Česká Lípa hlavní nádraží',
                'c lipa str': 'Česká Lípa střed',
                'c brod': 'Český Brod',
                'c krumlov': 'Český Krumlov',
                'c tesin': 'Český Těšín',
                'c velenice': 'České Velenice',
                'mor trebova': 'Moravská Třebová',
                'mor budejovice': 'Moravské Budějovice',
                'mor krumlov': 'Moravský Krumlov',
                'mor pisek': 'Moravský Písek',
                'mor beroun': 'Moravský Beroun',
                'vys myto': 'Vysoké Mýto',
                'vys myto m': 'Vysoké Mýto město',
                'vys myto mesto': 'Vysoké Mýto město',
                'zel brod': 'Železný Brod',
                'zel ruda': 'Železná Ruda',
                'zel ruda alzb': 'Železná Ruda-Alžbětín',
                'zel ruda alzbetin': 'Železná Ruda-Alžbětín',
                'zel ruda centrum': 'Železná Ruda centrum',
                'vys brod': 'Vyšší Brod',
                'hor dvoriste': 'Horní Dvořiště',
                'hor lidec': 'Horní Lideč',
                'hor cerekev': 'Horní Cerekev',
                'dol lipka': 'Dolní Lipka',
                'dol poustevna': 'Dolní Poustevna',
                'dol dvoriste': 'Dolní Dvořiště',
                'breclav predn': 'Břeclav přednádraží',
                'prostejov mist n': 'Prostějov místní nádraží',
                'mikulasovice dol n': 'Mikulášovice dolní nádraží',
                'litomerice hor n': 'Litoměřice horní nádraží',
                'litomerice dol n': 'Litoměřice dolní nádraží',
                'wr neustadt': 'Wiener Neustadt',
                'wr neustadt hbf': 'Wiener Neustadt Hauptbahnhof',
                'wr neudorf': 'Wiener Neudorf',
                'kyjev pas': 'Kyjev-Pasažyrskyj',
                'kyiv pas': 'Kyjev-Pasažyrskyj'
            };

            // Známé přípony stanic, které oddělíme, aby se základní město mohlo snadno najít ve slovníku / CIS JŘ
            const KNOWN_SUFFIX_RULES = [
                { re: /\s+ji[žz]\.\s*zast\.?$/i, exp: 'jižní zastávka' },
                { re: /\s+sev\.\s*zast\.?$/i, exp: 'severní zastávka' },
                { re: /\s+sev\.\s*n[áa]st\.?$/i, exp: 'severní nástupiště' },
                { re: /\s+ji[žz]\.\s*n[áa]st\.?$/i, exp: 'jižní nástupiště' },
                { re: /\s+n[áa]st\.?$/i, exp: 'nástupiště' },
                { re: /\s+hl\.\s*n[áa]dr\.?$/i, exp: 'hlavní nádraží' },
                { re: /\s+hl\.\s*n\.?$/i, exp: 'hlavní nádraží' },
                { re: /\s+dol\.\s*n[áa]dr\.?$/i, exp: 'dolní nádraží' },
                { re: /\s+dol\.\s*n\.?$/i, exp: 'dolní nádraží' },
                { re: /\s+hor\.\s*n[áa]dr\.?$/i, exp: 'horní nádraží' },
                { re: /\s+hor\.\s*n\.?$/i, exp: 'horní nádraží' },
                { re: /\s+m[íi]st\.\s*n[áa]dr\.?$/i, exp: 'místní nádraží' },
                { re: /\s+m[íi]st\.\s*n\.?$/i, exp: 'místní nádraží' },
                { re: /\s+masaryk(?:ovo)?\.\s*n\.?$/i, exp: 'Masarykovo nádraží' },
                { re: /\s+p[řr]edn\.?$/i, exp: 'přednádraží' },
                { re: /\s+p[řr]edm\.?$/i, exp: 'předměstí' },
                { re: /\s+zast\.?$/i, exp: 'zastávka' },
                { re: /\s+st[řr]\.$/i, exp: 'střed' },
                { re: /\s+v[ýy]ch\.$/i, exp: 'východ' },
                { re: /\s+z[áa]p\.$/i, exp: 'západ' },
                { re: /\s+sev\.$/i, exp: 'sever' },
                { re: /\s+ji[žz]\.$/i, exp: 'jižní' },
                { re: /\s+m\.$/i, exp: 'město' },
                { re: /\s+l[áa]z\.$/i, exp: 'lázně' },
                { re: /\s+centrum$/i, exp: 'centrum' },
                { re: /\s+m[ěe]sto$/i, exp: 'město' }
            ];

            // Vyhledá plný název zkrácené stanice v CIS JŘ (Cloudflare Worker) i v seznamu stanic SŽ
            function resolveAbbrevFromSzMemory(raw) {
                if (!raw) return '';
                const lookupKey = normalizeStationLookupKey(raw);
                if (workerStationPairs[lookupKey]) {
                    return workerStationPairs[lookupKey];
                }

                const pool = [];
                if (workerFullStations.length > 0) {
                    for (const name of workerFullStations) pool.push(name);
                }
                if (Array.isArray(state.szMemory) && state.szMemory.length > 0) {
                    for (const st of state.szMemory) {
                        if (st && st.name) pool.push(st.name);
                    }
                }
                if (pool.length < 15) return '';

                const spaced = String(raw)
                    .replace(/\.([A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽa-záčďéěíňóřšťúůýž])/g, '. $1')
                    .replace(/\s+/g, ' ')
                    .trim();
                const tokens = spaced.split(/[\s\-,\/()]+/).filter(Boolean);
                if (tokens.length === 0) return '';

                const parsedTokens = tokens.map(t => ({
                    isAbbrev: t.endsWith('.'),
                    norm: stripDiacritics(t.replace(/\.+$/, ''))
                })).filter(t => t.norm.length > 0);
                if (parsedTokens.length === 0) return '';
                // Krátký jednoslovný fragment (např. "Pas.", "St.", "Dol.") nikdy nepárovat proti celým obcím v CIS JŘ (jinak "Pas." -> "Paskov")
                if (parsedTokens.length === 1 && parsedTokens[0].isAbbrev && parsedTokens[0].norm.length < 4) {
                    return '';
                }

                const dotFreeCandidates = [];
                const anyCandidates = [];
                const seen = new Set();

                for (const candName of pool) {
                    if (!candName || seen.has(candName)) continue;
                    seen.add(candName);

                    const candTokens = candName
                        .replace(/\.([A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽa-záčďéěíňóřšťúůýž])/g, '. $1')
                        .split(/[\s\-,\/()]+/)
                        .map(t => stripDiacritics(t.replace(/\.+$/, '')))
                        .filter(Boolean);

                    if (candTokens.length !== parsedTokens.length) continue;

                    let allMatch = true;
                    for (let i = 0; i < parsedTokens.length; i++) {
                        const pt = parsedTokens[i];
                        const ct = candTokens[i];
                        if (pt.isAbbrev) {
                            if (!ct.startsWith(pt.norm)) { allMatch = false; break; }
                        } else {
                            if (ct !== pt.norm && !(pt.norm.length >= 4 && ct.startsWith(pt.norm))) {
                                allMatch = false;
                                break;
                            }
                        }
                    }
                    if (allMatch) {
                        if (!candName.includes('.')) dotFreeCandidates.push(candName);
                        else anyCandidates.push(candName);
                    }
                }

                if (dotFreeCandidates.length === 1) return dotFreeCandidates[0];
                if (dotFreeCandidates.length > 1) {
                    // Upřednostnit typické železniční shody (hlavní nádraží, nad, staré, nové, české)
                    const score = (name) => {
                        const low = stripDiacritics(name);
                        let s = 0;
                        if (low.includes(' hlavni nadrazi')) s += 4;
                        if (low.includes(' nad ')) s += 3;
                        if (low.includes(' pod ')) s += 2;
                        if (low.includes(' cesk')) s += 2;
                        if (low.includes('predmesti') || low.includes('zastavka')) s += 1;
                        return s;
                    };
                    dotFreeCandidates.sort((a, b) => score(b) - score(a) || a.length - b.length);
                    return dotFreeCandidates[0];
                }
                return anyCandidates[0] || '';
            }

            // Základní převod jednoho názvu (po rozdělení úseků a odlepení známých přípon)
            function expandSingleCzechStation(raw, allowSplitHyphen = true) {
                let cs = String(raw || '').replace(/\s+/g, ' ').trim();
                if (!cs) return '';

                // 0) Odstranění technických kódů v závorkách např. (CZ), (D), (DB)
                cs = cs.replace(/\s*\((?:CZ|D|DB|A|AT|ÖBB|OBB|CH|SBB|PL|PKP|SK|ZSSK|H|HU|MÁV|MAV|DK|DSB|SE|SJ|NL|NS|B|BE|SNCB|HR|HŽ|HZ|SLO|SI|I|IT|FS|F|FR|SNCF|UA|UZ)\)\s*/gi, ' ').replace(/\s+/g, ' ').trim();

                // 1) Doplnění chybějících mezer za tečkami ("ST.MĚSTO U UH.H." -> "ST. MĚSTO U UH. H.")
                cs = cs.replace(/\.([A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽa-záčďéěíňóřšťúůýž])/g, '. $1').replace(/\s+/g, ' ').trim();

                // 2) Přesný slovník (nejednoznačné i běžné zkratky)
                const lookupKey = normalizeStationLookupKey(cs);
                if (EXACT_STATION_EXPANSIONS[lookupKey]) {
                    return EXACT_STATION_EXPANSIONS[lookupKey];
                }
                if (workerStationPairs[lookupKey]) {
                    return workerStationPairs[lookupKey];
                }

                // 3) Odlepení známé přípony (např. "Č. Budějovice již. zast." -> "Č. Budějovice" + "jižní zastávka")
                for (const sfx of KNOWN_SUFFIX_RULES) {
                    const m = cs.match(sfx.re);
                    if (m && m.index > 1) {
                        const base = cs.slice(0, m.index).trim();
                        const expandedBase = expandSingleCzechStation(base, true);
                        return `${expandedBase} ${sfx.exp}`.replace(/\s+/g, ' ').trim();
                    }
                }

                // 4) Dohledání plného oficiálního názvu v CIS JŘ / SŽ seznamu (jen na celém názvu, nikdy na odtržené půlce za pomlčkou)
                if (allowSplitHyphen && cs.includes('.')) {
                    const fromList = resolveAbbrevFromSzMemory(cs);
                    if (fromList && !fromList.includes('.')) {
                        return fromList;
                    }
                    if (fromList) {
                        cs = fromList.replace(/\.([A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽa-záčďéěíňóřšťúůýž])/g, '. $1').trim();
                    }
                }

                // 5) Složené názvy s pomlčkou bez mezer ("Brandýs n. Labem-St. Boleslav", "Ústí n. L.-Střekov")
                if (allowSplitHyphen && cs.includes('-') && cs.includes('.')) {
                    const hyphenParts = cs.split(/\s*-\s*/).map(p => p.trim()).filter(Boolean);
                    if (hyphenParts.length >= 2) {
                        return hyphenParts.map(p => expandSingleCzechStation(p, false)).join('-');
                    }
                }

                // 6) Unicode-bezpečná pravidlová expanze (žádné ASCII \b chyby, žádné zdvojení přípon!)
                const rules = [
                    ['HL\\.\\s*N[ÁA]DR\\.?', 'hlavní nádraží'],
                    ['HL\\.\\s*N\\.?', 'hlavní nádraží'],
                    ['MASARYK(?:OVO)?\\.\\s*N[ÁA]DR\\.?', 'Masarykovo nádraží'],
                    ['MASARYK(?:OVO)?\\.\\s*N\\.?', 'Masarykovo nádraží'],
                    ['DOL\\.\\s*N[ÁA]DR\\.?', 'dolní nádraží'],
                    ['DOL\\.\\s*N\\.?', 'dolní nádraží'],
                    ['HOR\\.\\s*N[ÁA]DR\\.?', 'horní nádraží'],
                    ['HOR\\.\\s*N\\.?', 'horní nádraží'],
                    ['M[ÍI]ST\\.\\s*N[ÁA]DR\\.?', 'místní nádraží'],
                    ['M[ÍI]ST\\.\\s*N\\.?', 'místní nádraží'],
                    ['U\\s+UH\\.\\s*HRAD\\.?', 'u Uherského Hradiště'],
                    ['U\\s+UH\\.\\s*HR\\.?', 'u Uherského Hradiště'],
                    ['U\\s+UH\\.\\s*H\\.?', 'u Uherského Hradiště'],
                    ['UH\\.\\s*HRAD\\.?', 'Uherské Hradiště'],
                    ['UH\\.\\s*HRADI[ŠS]T[ĚE]', 'Uherské Hradiště'],
                    ['UH\\.\\s*BROD', 'Uherský Brod'],
                    ['UH\\.\\s*OSTROH', 'Uherský Ostroh'],
                    ['ZAHR\\.\\s*M[ĚE]STO', 'Zahradní Město'],
                    ['VALA[ŠS]\\.', 'Valašské'],
                    ['VAL\\.', 'Valašské'],
                    ['VEL\\.', 'Velké'],
                    ['MARI[ÁA]N\\.', 'Mariánské'],
                    ['MAR\\.', 'Mariánské'],
                    ['FRANT\\.', 'Františkovy'],
                    ['KARL\\.\\s*VARY', 'Karlovy Vary'],
                    ['K\\.\\s*VARY', 'Karlovy Vary'],
                    ['ML\\.\\s*BOLESLAV', 'Mladá Boleslav'],
                    ['HR\\.\\s*KR[ÁA]LOV[ÉE]', 'Hradec Králové'],
                    ['DV[ŮU]R\\s+KR[ÁA]L\\.', 'Dvůr Králové'],
                    ['HAVL\\.\\s*BROD', 'Havlíčkův Brod'],
                    ['H\\.\\s*BROD', 'Havlíčkův Brod'],
                    ['JIND[ŘR]\\.\\s*HRADEC', 'Jindřichův Hradec'],
                    ['J\\.\\s*HRADEC', 'Jindřichův Hradec'],
                    ['ST\\.\\s*M[ĚE]STO', 'Staré Město'],
                    ['ST\\.\\s*BOLESLAV', 'Stará Boleslav'],
                    ['ST\\.\\s*PAKA', 'Stará Paka'],
                    ['N\\.\\s*M[ĚE]STO', 'Nové Město'],
                    ['N\\.\\s*PAKA', 'Nová Paka'],
                    ['VYS\\.\\s*M[ÝY]TO', 'Vysoké Mýto'],
                    ['VYS\\.\\s*BROD', 'Vyšší Brod'],
                    ['[ŽZ]EL\\.\\s*BROD', 'Železný Brod'],
                    ['[ŽZ]EL\\.\\s*RUDA', 'Železná Ruda'],
                    ['[ČC]\\.\\s*BUD[ĚE]JOVICE', 'České Budějovice'],
                    ['[ČC]\\.\\s*BUD[ĚE]JOVIC', 'Českých Budějovic'],
                    ['[ČC]\\.\\s*T[ŘR]EBOV[ÁA]', 'Česká Třebová'],
                    ['[ČC]\\.\\s*L[ÍI]PA', 'Česká Lípa'],
                    ['[ČC]\\.\\s*BROD', 'Český Brod'],
                    ['[ČC]\\.\\s*KRUMLOV', 'Český Krumlov'],
                    ['[ČC]\\.\\s*T[ĚE][ŠS][ÍI]N', 'Český Těšín'],
                    ['[ČC]\\.\\s*VELENICE', 'České Velenice'],
                    ['DOL\\.\\s*DVO[ŘR]I[ŠS]T[ĚE]', 'Dolní Dvořiště'],
                    ['HOR\\.\\s*DVO[ŘR]I[ŠS]T[ĚE]', 'Horní Dvořiště'],
                    ['DOL\\.', 'dolní'],
                    ['HOR\\.', 'horní'],
                    // Říční a geografické predložky – nejprve explicitní tvary, pak jednopísmenné
                    ['NA\\s+MOR\\.?', 'na Moravě'],
                    ['N\\.\\s*MOR\\.?', 'na Moravě'],
                    ['N\\.\\s*M\\.', 'na Moravě'],
                    ['VE\\s+SL\\.?', 've Slezsku'],
                    ['V\\s+[ČC]\\.', 'v Čechách'],
                    ['N\\.\\s*LAB\\.?', 'nad Labem'],
                    ['N\\.\\s*L\\.?', 'nad Labem'],
                    ['N\\.\\s*LU[ŽZ]\\.?', 'nad Lužnicí'],
                    ['N\\.\\s*VLT\\.?', 'nad Vltavou'],
                    ['N\\.\\s*V\\.', 'nad Vltavou'],
                    ['N\\.\\s*OH[ŘR][ÍI]', 'nad Ohří'],
                    ['N\\.\\s*ORL\\.?', 'nad Orlicí'],
                    ['N\\.\\s*CIDL\\.?', 'nad Cidlinou'],
                    ['N\\.\\s*BE[ČC]\\.?', 'nad Bečvou'],
                    ['N\\.\\s*DES\\.?', 'nad Desnou'],
                    ['N\\.\\s*NISOU', 'nad Nisou'],
                    ['N\\.\\s*N\\.', 'nad Nisou'],
                    ['N\\.\\s*S[ÁA]Z\\.?', 'nad Sázavou'],
                    ['N\\.\\s*S\\.', 'nad Sázavou'],
                    ['N\\.\\s*MET\\.?', 'nad Metují'],
                    ['N\\.\\s*JIZ\\.?', 'nad Jizerou'],
                    ['N\\.\\s*OSL\\.?', 'nad Oslavou'],
                    ['N\\.\\s*OSTR\\.?', 'nad Ostravicí'],
                    ['N\\.\\s*PLOU[ČC]\\.?', 'nad Ploučnicí'],
                    ['N\\.\\s*JEVI[ŠS]\\.?', 'nad Jevišovkou'],
                    ['N\\.\\s*SVIT\\.?', 'nad Svitavou'],
                    ['N\\.\\s*KN\\.?', 'nad Kněžnou'],
                    ['P\\.\\s*RADH\\.?', 'pod Radhoštěm'],
                    ['P\\.\\s*R\\.', 'pod Radhoštěm'],
                    ['P\\.\\s*O\\.', 'pod Orlicí'],
                    ['P\\.\\s*BEZD\\.?', 'pod Bezdězem'],
                    ['P\\.\\s*T[ŘR]EM[ŠS]\\.?', 'pod Třemšínem'],
                    ['P\\.\\s*BRDY', 'pod Brdy'],
                    ['U\\s+PR\\.?', 'u Prahy'],
                    ['U\\s+BR\\.?', 'u Brna'],
                    ['U\\s+MAR\\.\\s*L[ÁA]Z\\.?', 'u Mariánských Lázní'],
                    ['U\\s+JES\\.?', 'u Jesenice'],
                    ['U\\s+RAK\\.?', 'u Rakovníka'],
                    ['U\\s+JABLUNK\\.?', 'u Jablunkova'],
                    // Přídavná jména s povinnou tečkou (nikdy nenaruší "Moravě")
                    ['MOR\\.', 'Moravské'],
                    ['P[ŘR]EDN\\.', 'přednádraží'],
                    ['P[ŘR]EDM\\.', 'předměstí'],
                    ['ZAST\\.', 'zastávka'],
                    ['ST[ŘR]\\.', 'střed'],
                    ['V[ÝY]CH\\.', 'východ'],
                    ['Z[ÁA]P\\.', 'západ'],
                    ['SEV\\.', 'sever'],
                    ['JI[ŽZ]\\.', 'jižní'],
                    ['L[ÁA]Z\\.', 'lázně'],
                    ['N[ÁA]DR\\.', 'nádraží'],
                    ['M\\.', 'město'],
                    ['PAS\\.', 'Pasažyrskyj']
                ];

                for (const [pat, repl] of rules) {
                    cs = replaceCsToken(cs, pat, repl);
                }

                // Dořešit osamocené "n." před celým názvem řeky ("Ostrov n. Ohří" -> "Ostrov nad Ohří", "Světlá n. Sázavou" -> "Světlá nad Sázavou")
                cs = replaceCsToken(cs, 'n\\.(?=\\s+(?:Labem|Vltavou|Ohří|Orlicí|Cidlinou|Bečvou|Desnou|Nisou|Sázavou|Metují|Jizerou|Oslavou|Ostravicí|Lužnicí|Svitavou|Dyjí|Opavou|Olší|Ploučnicí|Jevišovkou|Kněžnou|Mží|Berounkou|Bílinou|Úhlavou|Radbuzou|Otavou|Svratkou|Jihlavou|Moravici))', 'nad');
                cs = replaceCsToken(cs, 'p\\.(?=\\s+(?:Radhoštěm|Orlicí|Bezdězem|Třemšínem|Brdy|Krkonoši|Jeseníky|Troskami|Ještědem|Blaníkem|Boubínem))', 'pod');

                cs = cs.replace(/\s+/g, ' ').trim();
                let out = toNaturalCase(cs);

                // Uvést obecné přívlastky zpět na malá písmena (Unicode-bezpečně!)
                const lowerPhrases = [
                    ['Hlavní Nádraží', 'hlavní nádraží'],
                    ['Masarykovo Nádraží', 'Masarykovo nádraží'],
                    ['Dolní Nádraží', 'dolní nádraží'],
                    ['Horní Nádraží', 'horní nádraží'],
                    ['Místní Nádraží', 'místní nádraží'],
                    ['Přednádraží', 'přednádraží'],
                    ['Předměstí', 'předměstí'],
                    ['Město', 'město'],
                    ['Centrum', 'centrum'],
                    ['Střed', 'střed'],
                    ['Východ', 'východ'],
                    ['Západ', 'západ'],
                    ['Sever', 'sever'],
                    ['Zastávka', 'zastávka'],
                    ['Lázně', 'lázně'],
                    ['Zahradní město', 'Zahradní Město'],
                    ['Nové město', 'Nové Město'],
                    ['Staré město', 'Staré Město']
                ];
                for (const [pat, repl] of lowerPhrases) {
                    out = replaceCsCaseWord(out, pat, repl);
                }
                // Zachovat velké písmeno ve "Jižní Předměstí" a "Mariánské Lázně" / "Františkovy Lázně"
                out = out.replace(/Mariánské lázně/gi, 'Mariánské Lázně')
                         .replace(/Františkovy lázně/gi, 'Františkovy Lázně')
                         .replace(/Jižní předměstí/gi, 'Jižní Předměstí')
                         .replace(/\s*-\s*město$/i, '-město');

                // Vratná oprava na začátku věty u jednoslovných jmen apod.
                return out.replace(/^\s+|\s+$/g, '');
            }

            // Rozbalí jednotlivou stanici i celý úsek ("Praha hl. n. – Ústí n. L. hl. n.")
            function expandCzechStationName(raw) {
                const str = String(raw || '').replace(/\s+/g, ' ').trim();
                if (!str) return '';
                if (/\s*[—–]\s*|\s+-\s+/.test(str)) {
                    return str
                        .split(/\s*[—–]\s*|\s+-\s+/)
                        .map(p => expandSingleCzechStation(p, true))
                        .filter(Boolean)
                        .join(' – ');
                }
                return expandSingleCzechStation(str, true);
            }

            const FOREIGN_TAG_STRIP_RE = /\s*\((?:CZ|D|DB|A|AT|ÖBB|OBB|CH|SBB|PL|PKP|SK|ZSSK|H|HU|MÁV|MAV|DK|DSB|SE|SJ|NL|NS|B|BE|SNCB|HR|HŽ|HZ|SLO|SI|I|IT|FS|F|FR|SNCF|UA|UZ)\)\s*/gi;

            const DE_COMMON_ABBREVS = [
                ['GDR', ''],
                ['HBF\\.?', 'Hauptbahnhof'],
                ['HB\\.?', 'Hauptbahnhof'],
                ['BHF\\.?|BF\\.?', 'Bahnhof'],
                ['ST\\.', 'Sankt'],
                ['a\\.?\\s*M\\.?', 'am Main'],
                ['a\\.?\\s*d\\.?', 'an der'],
                ['i\\.?\\s*V\\.?', 'im Vogtland'],
                ['i\\.?\\s*B\\.?', 'im Breisgau']
            ];

            // Úsporná deklarativní tabulka pro 14 evropských zemí (DE, AT, CH, PL, SK, HU, DK, SE, NL, BE, HR, SI, IT, FR)
            const FOREIGN_PROFILES = [
                {
                    id: 'DK', lang: 'da-DK', fallbackLang: 'de-DE',
                    tag: /\((?:DK|DSB)\)/i,
                    uniqueChars: /[øæ]/i,
                    markers: /\b(?:københavn|kobenhavn|kbh\.?|aarhus|odense|kolding|padborg|fredericia|ringsted|roskilde|aalborg|esbjerg|helsingor|helsingør)(?=$|[^a-z0-9])/i,
                    abbrevs: [
                        ['K[øo]b\\.?\\s*H\\.?', 'København Hovedbanegård'],
                        ['Kbh\\.?\\s*H\\.?', 'København Hovedbanegård'],
                        ['K[øo]benhavn\\s+H\\.?', 'København Hovedbanegård'],
                        ['Aarhus\\s+H\\.?', 'Aarhus Hovedbanegård'],
                        ['H\\.?$', 'Hovedbanegård']
                    ]
                },
                {
                    id: 'SE', lang: 'sv-SE', fallbackLang: 'de-DE',
                    tag: /\((?:SE|SJ)\)/i,
                    markers: /\b(?:stockholm|malmo|malmö|goteborg|göteborg|lund|uppsala|helsingborg|linkoping|norrkoping|trelleborg|hassleholm|vasteras|alvesta)\b/i,
                    abbrevs: [
                        ['C\\.?$', 'Central']
                    ]
                },
                {
                    id: 'HU', lang: 'hu-HU',
                    tag: /\((?:H|HU|M[ÁA]V)\)/i,
                    uniqueChars: /[őű]/i,
                    markers: /\b(?:pu\.|p\.?\s*u\.|palyaudvar|budapest|gyor|szob|vac|nagymaros|kelenfold|keleti|nyugati|deli|hegyeshalom|debrecen|miskolc|szeged)(?=$|[^a-z0-9])/i,
                    abbrevs: [
                        ['NYUGATI\\s*(?:PU\\.?)?', 'Nyugati pályaudvar'],
                        ['N\\.\\s*PU\\.?', 'Nyugati pályaudvar'],
                        ['NY\\.?', 'Nyugati pályaudvar'],
                        ['KELETI\\s*(?:PU\\.?)?', 'Keleti pályaudvar'],
                        ['D[ÉE]LI\\s*(?:PU\\.?)?', 'Déli pályaudvar'],
                        ['(?:P\\.?\\s*U\\.?|PU\\.?)', 'pályaudvar'],
                        ['SZT\\.?', 'Szent']
                    ],
                    post: (s) => s.replace(/Pályaudvar/g, 'pályaudvar')
                },
                {
                    id: 'PL', lang: 'pl-PL',
                    tag: /\((?:PL|PKP)\)/i,
                    uniqueChars: /[ąęłńśźż]/i,
                    markers: /\b(?:warszawa|krakow|wroclaw|katowice|gdynia|gdansk|przemysl|chalupki|zebrzydowice|miedzylesie|szklarska|terespol|poznan|szczecin|lublin|lodz|bydgoszcz|opole|gliwice|czestochowa|zakopane|rybnik|kudowa|wodzis[łl]aw)\b/i,
                    abbrevs: [
                        ['Wodzis[łl]aw\\s+[SŚ]l\\.?', 'Wodzisław Śląski'],
                        ['Gdynia\\s+G[łl]\\.?', 'Gdynia Główna'],
                        ['G[łl]\\.?', 'Główny'],
                        ['Centr\\.?', 'Centralna'],
                        ['Wsch\\.?', 'Wschodnia'],
                        ['Zach\\.?', 'Zachodnia'],
                        ['P[łl]d\\.?', 'Południe'],
                        ['P[łl]n\\.?', 'Północ'],
                        ['Zdr\\.?', 'Zdrój'],
                        ['Osob\\.?', 'Osobowy']
                    ]
                },
                {
                    id: 'SK', lang: 'sk-SK',
                    tag: /\((?:SK|ZSSK)\)/i,
                    uniqueChars: /[ôľĺŕ]/i,
                    markers: /\b(?:hl\.\s*st\.?|bratislava|kosice|zilina|puchov|poprad|trencin|trnava|banska\s+(?:bystrica|stiavnica)|zvolen|humenne|presov|kuty|cadca|sturovo|nove\s+zamky|nove\s+mesto\s+n\.?\s*vahom|vrutky|ruzomberok|liptovsky|spisska|kysak|skalica|nitra|komarno|galanta|piestany|n\.?\s*(?:vahom|hronom|hornadom))(?=$|[^a-z0-9])/i,
                    abbrevs: [
                        ['hl\\.\\s*(?:st|n)\\.?', 'hlavná stanica'],
                        ['n\\.\\s*V[áa]h(?:om)?\\.?', 'nad Váhom'],
                        ['n\\.\\s*Hron(?:om)?\\.?', 'nad Hronom'],
                        ['n\\.\\s*Horn[áa]d(?:om)?\\.?', 'nad Hornádom'],
                        ['predm\\.?', 'predmestie'],
                        ['zast\\.?', 'zastávka']
                    ],
                    post: (s) => s.replace(/Hlavná Stanica/gi, 'hlavná stanica')
                },
                {
                    id: 'HR', lang: 'hr-HR', fallbackLang: 'cs-CZ',
                    tag: /\((?:HR|H[ŽZ])\)/i,
                    uniqueChars: /[đ]/i,
                    markers: /\b(?:zagreb|split|rijeka|ogulin|osijek|karlovac|zadar|pula|vinkovci|slavonski\s+brod|koprivnica|gl\.\s*kol\.?|kolodvor)(?=$|[^a-z0-9])/i,
                    abbrevs: [
                        ['Gl\\.\\s*kol\\.?', 'Glavni kolodvor'],
                        ['Gl\\.\\s*k\\.?', 'Glavni kolodvor']
                    ],
                    post: (s) => s.replace(/Glavni Kolodvor/gi, 'Glavni kolodvor')
                },
                {
                    id: 'SI', lang: 'sl-SI', fallbackLang: 'cs-CZ',
                    tag: /\((?:SLO|SI)\)/i,
                    markers: /\b(?:ljubljana|maribor|koper|celje|zidani\s+most|dobova|postojna|divaca|pragersko|ptuj|kranj)\b/i,
                    abbrevs: []
                },
                {
                    id: 'IT', lang: 'it-IT',
                    tag: /\((?:I|IT|FS)\)/i,
                    markers: /\b(?:trieste|venezia|milano|udine|bolzano|verona|brennero|torino|roma|bologna|firenze|padova|genova|napoli|tarvisio|c\.le|p\.n\.|p\.g\.|s\.\s*lucia)(?=$|[^a-z0-9])/i,
                    abbrevs: [
                        ['C\\.\\s*le\\.?', 'Centrale'],
                        ['Centr\\.?', 'Centrale'],
                        ['S\\.(?=\\s+(?:Lucia|Maria|Margherita|Chiara|Caterina|Giulia))', 'Santa'],
                        ['S\\.', 'San'],
                        ['P\\.\\s*N\\.?', 'Porta Nuova'],
                        ['P\\.\\s*G\\.?', 'Porta Garibaldi']
                    ]
                },
                {
                    id: 'NL', lang: 'nl-NL',
                    tag: /\((?:NL|NS)\)/i,
                    markers: /\b(?:amsterdam|rotterdam|utrecht|deventer|amersfoort|roosendaal|den\s+haag|eindhoven|arnhem|hengelo|zwolle|schiphol|centraal)\b/i,
                    abbrevs: [
                        ['C\\.?\\s*S\\.?', 'Centraal'],
                        ['Centr\\.?', 'Centraal']
                    ]
                },
                {
                    id: 'BE', lang: 'nl-BE', fallbackLang: 'nl-NL',
                    tag: /\((?:B|BE|SNCB)\)/i,
                    markers: /\b(?:brussel|bruxelles|antwerpen|gent|brugge|liege|namur|charleroi|leuven|oostende|mechelen)\b/i,
                    langFor: (ascii) => /\b(?:bruxelles|liege|namur|charleroi|midi|nord)\b/i.test(ascii) ? 'fr-BE' : 'nl-BE',
                    fallbackFor: (ascii) => /\b(?:bruxelles|liege|namur|charleroi|midi|nord)\b/i.test(ascii) ? 'fr-FR' : 'nl-NL',
                    abbrevs: [
                        ['Centr\\.?', 'Centraal'],
                        ['St\\.', 'Sint']
                    ]
                },
                {
                    id: 'FR', lang: 'fr-FR',
                    tag: /\((?:F|FR|SNCF)\)/i,
                    uniqueChars: /[çœ]/i,
                    markers: /\b(?:paris|strasbourg|mulhouse|lyon|marseille|metz|nancy|lille|bordeaux|toulouse|nice|nantes|colmar|gare\s+de)\b/i,
                    abbrevs: [
                        ['St\\.', 'Saint'],
                        ['Ste\\.', 'Sainte']
                    ]
                },
                {
                    id: 'CH', lang: 'de-CH', fallbackLang: 'de-DE',
                    tag: /\((?:CH|SBB)\)/i,
                    markers: /\b(?:zurich|zuerich|basel|bern|genf|geneve|luzern|lausanne|chur|winterthur|interlaken|st\.?\s*gallen|sbb)\b|\bhb\b/i,
                    abbrevs: DE_COMMON_ABBREVS
                },
                {
                    id: 'AT', lang: 'de-AT', fallbackLang: 'de-DE',
                    tag: /\((?:A|AT|ÖBB|OBB)\)/i,
                    markers: /\b(?:wien|wr\.?\s*neu(?:stadt|dorf)|wiener\s+neustadt|graz|linz|salzburg|villach|innsbruck|st\.?\s*polten|bruck\s+(?:a\.?\s*d\.?|an\s+der)\s+mur|klagenfurt|feldkirch|bregenz|amstetten|semmering|modling|wels|steyr|kufstein|leoben|gmund|marchegg|hohenau|retz|summerau|laa\s+an\s+der\s+thaya|waidhofen\s+an\s+der\s+thaya)\b/i,
                    abbrevs: [
                        ['FRANZ\\.?\\s*J\\.?\\s*BF\\.?', 'Franz-Josefs-Bahnhof'],
                        ['WR\\.', 'Wiener'],
                        ...DE_COMMON_ABBREVS
                    ]
                },
                {
                    id: 'DE', lang: 'de-DE',
                    tag: /\((?:D|DB)\)/i,
                    uniqueChars: /ß/i,
                    fallbackChars: /[äöü]/i,
                    markers: /\b(?:hbf\.?|bhf\.?|bf\.|i\.?\s*[vb]\.|a\.?\s*[md]\.|berlin|dresden|munchen|muenchen|hamburg|leipzig|nurnberg|nuernberg|passau|frankfurt|stuttgart|koln|koeln|dusseldorf|hannover|bremen|bad\s+[a-z]+|zittau|gorlitz|goerlitz|schwandorf|regensburg|marktredwitz|hof|kiel|flensburg|grunewald|altona|ostbahnhof|westbahnhof|sudkreuz|chemnitz|erfurt|halle|magdeburg|rostock|warnemunde|furth\s+im\s+wald|johanngeorgenstadt|bayerisch\s+eisenstein)(?=$|[^a-z0-9])|(?:dorf|hausen|heim|bach|bruck|kirchen|munde|buttel|reuth|walde|stetten)\b/i,
                    abbrevs: DE_COMMON_ABBREVS
                }
            ];

            // Rozpozná zahraniční stanici ve 4 krocích: 1. značka v závorce -> 2. unikátní znaky -> 3. markery/přípony -> 4. sdílené přehlásky (äöü)
            const CZECH_EXONYM_RE = /^(?:berlín|budapešť|vídeň|drážďany|kodaň|varšava|paříž|mnichov|norimberk|řezno|lipsko|curych|basilej|benátky|řím|milán|záhřeb|lublaň|štýrský\s+hradec|linec|salcburk|krakov|vratislav|štětín|poznaň|katovice)(?:\s+(?:hl\.|hlavní|zast\.).*)?$/i;

            function resolveForeignStation(part) {
                const raw = String(part || '').trim();
                if (!raw || CZECH_EXONYM_RE.test(raw)) return null;
                const ascii = stripDiacritics(raw);

                const prof = FOREIGN_PROFILES.find(p => p.tag.test(raw))
                    || FOREIGN_PROFILES.find(p => p.uniqueChars && p.uniqueChars.test(raw))
                    || FOREIGN_PROFILES.find(p => p.markers.test(ascii))
                    || FOREIGN_PROFILES.find(p => p.fallbackChars && p.fallbackChars.test(raw))
                    || (/[å]/i.test(raw) ? FOREIGN_PROFILES.find(p => p.id === 'DK') : null);

                if (!prof) return null;

                let text = raw
                    .replace(FOREIGN_TAG_STRIP_RE, ' ')
                    .replace(new RegExp(`\\.([${CS_WORD_CHAR}])`, 'g'), '. $1');

                for (const [pat, repl] of prof.abbrevs) {
                    text = replaceCsToken(text, pat, repl);
                }

                text = toNaturalCase(text.replace(/\((tief|oben|hoch)\)/gi, '$1').replace(/\s+/g, ' ').trim());
                if (prof.post) text = prof.post(text);

                const lang = prof.langFor ? prof.langFor(ascii) : prof.lang;
                const fallbackLang = prof.fallbackFor ? prof.fallbackFor(ascii) : (prof.fallbackLang || null);

                return { id: prof.id, text, lang, fallbackLang };
            }

            function formatStationSegments(rawStation, useForeign = true, finalIntonation = 'rising') {
                const parts = String(rawStation || '').split(/\s*\/\s*/).map(p => p.trim()).filter(Boolean);
                const chunks = [];

                parts.forEach((part, idx) => {
                    const isLast = idx === parts.length - 1;
                    const intonation = isLast ? finalIntonation : 'flat';

                    const segProsody = (isLast && finalIntonation === 'rising') ? 'dest_rising' : 'direction';
                    const foreign = resolveForeignStation(part);
                    if (foreign) {
                        chunks.push({
                            text: foreign.text,
                            lang: useForeign ? foreign.lang : 'cs-CZ',
                            fallbackLang: useForeign ? foreign.fallbackLang : null,
                            prosody: segProsody,
                            intonation,
                            pauseAfterMs: isLast ? 65 : 40
                        });
                        if (!isLast) chunks.push({ text: 'a', lang: 'cs-CZ', prosody: 'direction', intonation: 'flat', pauseAfterMs: 30 });
                        return;
                    }

                    chunks.push({
                        text: expandCzechStationName(part),
                        lang: 'cs-CZ',
                        prosody: segProsody,
                        intonation,
                        pauseAfterMs: isLast ? 65 : 40
                    });
                    if (!isLast) chunks.push({ text: 'a', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 30 });
                });

                return chunks;
            }

            // Detekce náhradní autobusové dopravy (nástupiště BUS/NAD nebo trasa "NÁHRADNÍ DOPRAVA — ALTERNATE TRANSPORT")
            const NAD_VIA_NOISE_RE = /^(?:náhradní\s+(?:autobusová\s+)?doprava|alternate\s+transport|replacement\s+bus|rail\s+replacement\s+bus|bus\s+replacement|nad)$/i;

            function isReplacementBusTrain(train) {
                if (!train) return false;
                const plat = String(train.platform || '').trim().toUpperCase();
                if (/^(?:BUS|NAD|AUT|AUTOBUS)$/.test(plat)) return true;
                const viaText = [
                    train.fullVia || '',
                    train.via || '',
                    ...(Array.isArray(train.viaAll) ? train.viaAll : [])
                ].join(' ');
                return /náhradní\s+(?:autobusová\s+)?doprava|alternate\s+transport|replacement\s+bus/i.test(viaText);
            }

            function formatCategorySegments(train) {
                const up = String(train.type || 'Os').toUpperCase();
                const op = String(train.operator || '').toUpperCase();
                const rawNum = String(train.trainNumber || '');

                if (up === 'OS' || up === 'S') return [{ text: 'osobní vlak', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];
                if (up === 'SP') return [{ text: 'spěšný vlak', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];
                if (up === 'R')  return [{ text: 'rychlík', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];
                if (up === 'EX' || up === 'RX') return [{ text: 'expres', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];
                if (up === 'RE') return [{ text: 'regionální expres', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];
                if (up === 'RB') return [{ text: 'regionální vlak', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];
                if (up === 'TLX') return [{ text: 'Trilex expres', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];
                if (up === 'BUS' || up === 'NAD' || up === 'AUT') return [{ text: 'náhradní autobusový spoj', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];

                // Všechny mezinárodní kategorie v cs-CZ fonetickém přepisu -> nulová latence přepínání hlasů
                const czechPhoneticMap = {
                    IC: 'vlak inter sity',
                    EC: 'vlak Eurosity',
                    SC: 'vlak super sity',
                    EN: 'vlak Euronajt',
                    NJ: 'vlak Najtdžet',
                    LE: 'vlak Leo Expres',
                    TL: 'vlak Trilex'
                };
                if (up === 'RJ' || up === 'RJET') {
                    // Zachovat význam malého "rj" (railjet) a velkého "RJ" (RegioJet).
                    const rawCategory = rawNum.match(/^([A-Za-z]+)(?=\s|\d|$)/)?.[1];
                    const isRailjet = rawCategory
                        ? rawCategory === 'rj'
                        : /\b(?:ČD|CD|ÖBB|OBB|DB)\b/.test(op) && !/REGIO|RJET/.test(op);
                    return [{ text: isRailjet ? 'vlak Rejldžet' : 'vlak regyjo džet', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];
                }
                if (czechPhoneticMap[up]) {
                    return [{ text: czechPhoneticMap[up], lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];
                }
                return [{ text: 'vlak', lang: 'cs-CZ', intonation: 'flat', pauseAfterMs: 0 }];
            }

            /* --- 2. SESTAVENÍ FRÁZÍ SYSTÉMU HIS S KONSOLIDOVANÝM FRÁZOVÁNÍM A PAUZAMI --- */
            // Sjednocená prozodická časová tabulka (přirozený rytmus nádražního rozhlasu bez zadrhávání)
            const HIS_PAUSES = {
                word: 15,         // plynulé napojení v rámci jedné fráze
                langSwitch: 10,   // minimální pauza při přepnutí jazyka u zahraničních stanic
                ident: 55,        // krátká návaznost v identifikaci vlaku (číslo – linka – dopravce)
                identToDir: 75,   // svižný přechod z identifikace vlaku na směr jízdy
                callout: 120,     // pauza po oslovení ("Vážení cestující,")
                alert: 165,       // pauza po výstražném oslovení ("Prosím pozor!")
                sentence: 195     // pauza mezi samostatnými větami (zpoždění, výluka, bezpečnost)
            };

            // Sloučí fragmenty do přirozených prozodických frází a sjednotí mezery i interpunkci
            function coalesceSpeechChunks(rawChunks) {
                const merged = [];
                for (const raw of rawChunks) {
                    if (raw && raw.phraseBreak) {
                        if (merged.length > 0) {
                            merged[merged.length - 1]._forceBreak = true;
                            merged[merged.length - 1].pauseAfterMs = Math.max(
                                merged[merged.length - 1].pauseAfterMs || 0,
                                raw.pauseAfterMs || HIS_PAUSES.identToDir
                            );
                        }
                        continue;
                    }

                    const text = String(raw.text || '').replace(/\s+/g, ' ').trim();
                    if (!text) continue;
                    const lang = raw.lang || 'cs-CZ';
                    const fallbackLang = raw.fallbackLang || null;
                    const last = merged[merged.length - 1];

                    const prevEndsSentence = last && /[.!?]$/.test(last.text);
                    const sameLang = last && last.lang === lang && (last.fallbackLang || null) === fallbackLang;

                    if (sameLang && !prevEndsSentence && !last._forceBreak) {
                        const isPunct = /^[,.;:!?]+$/.test(text);
                        if (isPunct) {
                            if (!/[,.;:!?]$/.test(last.text)) last.text += text;
                        } else {
                            last.text = `${last.text} ${text}`;
                            if (raw.prosody) last.prosody = raw.prosody;
                            last.intonation = raw.intonation || last.intonation;
                        }
                        if (raw.forceBreak) last._forceBreak = true;
                        last.pauseAfterMs = raw.pauseAfterMs ?? last.pauseAfterMs;
                    } else {
                        if (/^[,.;:!?]+$/.test(text) && last) {
                            if (!/[,.;:!?]$/.test(last.text)) last.text += text;
                            continue;
                        }
                        merged.push({
                            text,
                            lang,
                            fallbackLang,
                            prosody: raw.prosody || 'body',
                            intonation: raw.intonation || 'flat',
                            pauseAfterMs: raw.pauseAfterMs ?? HIS_PAUSES.word,
                            _forceBreak: Boolean(raw.forceBreak)
                        });
                    }
                }

                return merged.map((c, idx) => {
                    const isLast = idx === merged.length - 1;
                    const endsSentence = /[.!?]$/.test(c.text);
                    const cleanText = c.text
                        .replace(/\s+([,.;:!?])/g, '$1')
                        .replace(/([,;:])(?=[^\s])/g, '$1 ')
                        .replace(/,{2,}/g, ',')
                        .replace(/\s{2,}/g, ' ')
                        .trim();
                    let pause = c.pauseAfterMs;
                    if (isLast) pause = 0;
                    else if (endsSentence) pause = Math.max(pause, HIS_PAUSES.sentence);
                    else if (c._forceBreak) pause = Math.max(pause, HIS_PAUSES.identToDir);
                    else pause = Math.min(pause, HIS_PAUSES.langSwitch);

                    return {
                        text: cleanText,
                        lang: c.lang,
                        fallbackLang: c.fallbackLang,
                        prosody: c.prosody,
                        intonation: c.intonation,
                        pauseAfterMs: pause
                    };
                });
            }

            function buildHisAnnouncement(train, phase = 'boarding_call', opts = {}) {
                const useForeign = opts.foreignNative !== false;
                const isArr = Boolean(opts.isArrival);
                const isDelayIncrease = Boolean(opts.isDelayIncrease);
                const chunks = [];
                const pushCs = (text, intonation = 'flat', pauseAfterMs = HIS_PAUSES.word, prosody = 'body', forceBreak = false) => {
                    if (!text) return;
                    chunks.push({ text, lang: 'cs-CZ', intonation, pauseAfterMs, prosody, forceBreak });
                };
                const pushBreak = (pauseAfterMs = HIS_PAUSES.sentence) => {
                    chunks.push({ phraseBreak: true, pauseAfterMs });
                };

                const destSource = train.destRaw || train.dest;
                const isNadBus = isReplacementBusTrain(train);
                const effectivePlatform = train.platform || (isNadBus ? 'BUS' : '');
                const typeUp = String(train.type || 'Os').toUpperCase();
                const isBusCategory = typeUp === 'BUS' || typeUp === 'NAD' || typeUp === 'AUT';

                // Číslo vlaku se vždy doplňuje číslem linky; u spojů NAD předřadí "Náhradní spoj za [druh vlaku]"
                const addTrainIdent = ({ includeLine = true, includeCarrier = false, capitalizeStart = false } = {}) => {
                    if (isNadBus && !isBusCategory) {
                        pushCs(capitalizeStart ? 'Náhradní spoj za' : 'náhradní spoj za', 'flat', 0, 'ident', false);
                    }
                    chunks.push(...formatCategorySegments(train));
                    const numOnly = train.trainNumOnly || String(train.trainNumber || '').replace(/^[A-Za-z]+\s*/, '').trim();
                    const lineSpoken = (includeLine && train.line) ? formatLineHis(train.line) : '';
                    const rawCarrierSpoken = includeCarrier ? resolveCarrierSpokenName(train.operator) : '';
                    const catTextLow = chunks.map(c => c.text || '').join(' ').toLowerCase();
                    const carrierSpoken = (rawCarrierSpoken && catTextLow.includes(rawCarrierSpoken.toLowerCase())) ? '' : rawCarrierSpoken;

                    const hasNum = Boolean(numOnly && /^\d+$/.test(numOnly));
                    if (hasNum) {
                        const isLast = !lineSpoken && !carrierSpoken;
                        pushCs(
                            `číslo ${formatTrainNumberHis(numOnly)},`,
                            'flat',
                            isLast ? HIS_PAUSES.identToDir : HIS_PAUSES.ident,
                            'ident',
                            isLast
                        );
                    }
                    if (lineSpoken) {
                        const isLast = !carrierSpoken;
                        pushCs(
                            `${lineSpoken},`,
                            'flat',
                            isLast ? HIS_PAUSES.identToDir : HIS_PAUSES.ident,
                            'ident',
                            isLast
                        );
                    }
                    if (carrierSpoken) {
                        // Zvednutá (neukončená) intonace – věta pokračuje směrem jízdy bez klesavého zakončení
                        pushCs(`dopravce ${carrierSpoken},`, 'rising', HIS_PAUSES.word, 'ident_rising', false);
                    }
                };

                // "ve směru [mezistanice] a [cílová stanice]" (odfiltruje texty typu "NÁHRADNÍ DOPRAVA" / "ALTERNATE TRANSPORT")
                const addDirectionWithVia = () => {
                    let stops = [];
                    if (Array.isArray(train.viaAll) && train.viaAll.length > 0) {
                        stops = train.viaAll.filter(st => !NAD_VIA_NOISE_RE.test(String(st || '').trim())).slice(0, 3);
                    } else if (train.via && !NAD_VIA_NOISE_RE.test(String(train.via).trim())) {
                        stops = [train.via];
                    }
                    pushCs('ve směru', 'flat', HIS_PAUSES.word, 'direction');
                    if (stops.length > 0) {
                        stops.forEach((st, idx) => {
                            chunks.push(...formatStationSegments(st, useForeign, 'flat'));
                            if (idx < stops.length - 1) pushCs(',', 'flat', HIS_PAUSES.word, 'direction');
                        });
                        pushCs('a', 'flat', HIS_PAUSES.word, 'direction');
                    }
                    chunks.push(...formatStationSegments(destSource, useForeign, 'rising'));
                };

                // Extrahuje úsek/stanici z poznámky bez useknutí u zkratek ("Praha hl. n.", "Kralupy n. Vlt.") a bez zdvojení sloves
                const trimAtSentenceBoundary = (str) => {
                    // Usekne až na tečce za celým slovem následované velkým písmenem začátku nové věty (nikoli u "hl. n." / "n. Vlt.")
                    const m = str.match(/^(.*?)\s*\.\s+(?=(?:Vlak|Náhradní|Z\s+důvodu|Cestující|Provoz|Doprava|Od\s+|Do\s+|Upozorňujeme))/);
                    return (m ? m[1] : str).replace(/\s*[;,]+$/, '').trim();
                };
                const extractNoteSection = (noteText) => {
                    const raw = String(noteText || '');
                    const startMatch = raw.match(/v\s+úseku\s+/i);
                    if (!startMatch) return '';
                    let tail = raw.slice(startMatch.index + startMatch[0].length);
                    const stopMatch = tail.match(/\s+(?:je\s+zaveden[aoy]?|zaveden[aoy]?|je\s+odřeknut[aoy]?|odřeknut[aoy]?|nejede|bude\s+nahrazen[aoy]?|nahrazen[aoy]?|platí|do\s+odvolání|z\s+důvodu)(?=[^A-Za-z0-9ÁČĎÉĚÍŇÓŘŠŤÚŮÝŽáčďéěíňóřšťúůýž]|$)|\s*[;•]/i);
                    if (stopMatch) tail = tail.slice(0, stopMatch.index);
                    return trimAtSentenceBoundary(tail);
                };
                const extractDirectCarDest = (noteText) => {
                    const raw = String(noteText || '');
                    const startMatch = raw.match(/přímé\s+vozy\s+do\s+stanice\s+/i);
                    if (!startMatch) return '';
                    let tail = raw.slice(startMatch.index + startMatch[0].length);
                    const stopMatch = tail.match(/\s*[;•]|\s+(?:od\s+\d|v\s+úseku|jen\s+v|nejede)/i);
                    if (stopMatch) tail = tail.slice(0, stopMatch.index);
                    return trimAtSentenceBoundary(tail);
                };

                const addNoteIfRelevant = () => {
                    const note = String(train.notes || '').trim();
                    if (!note) return;
                    if (/náhradní\s+(autobusová\s+)?doprava|\bNAD\b/i.test(note)) {
                        const sec = extractNoteSection(note);
                        if (!sec && isNadBus) return;
                        pushBreak(HIS_PAUSES.sentence);
                        pushCs(
                            sec ? `Upozorňujeme cestující, v úseku ${expandCzechStationName(sec)} je zavedena náhradní autobusová doprava.`
                                : 'Upozorňujeme cestující, na části trasy je zavedena náhradní autobusová doprava.',
                            'falling', HIS_PAUSES.sentence, 'closing', true
                        );
                    } else {
                        const directDest = extractDirectCarDest(note);
                        if (directDest) {
                            pushBreak(HIS_PAUSES.sentence);
                            pushCs('Vlak veze přímé vozy do stanice', 'flat', HIS_PAUSES.word, 'closing');
                            chunks.push(...formatStationSegments(directDest, useForeign, 'falling'));
                            pushCs('.', 'falling', HIS_PAUSES.sentence, 'closing', true);
                        }
                    }
                };

                const schedTime = formatCzechTimeHis(train.hour, train.minute);

                const vehicleWord = isNadBus ? 'Spoj' : 'Vlak';

                // 1) Přistavení soupravy / otevření nástupu
                if (phase === 'boarding_ready') {
                    pushCs('Vážení cestující, prosíme pozor,', 'rising', HIS_PAUSES.callout, 'callout', true);
                    addTrainIdent({ includeLine: true, includeCarrier: true });
                    pushCs('ve směru', 'flat', HIS_PAUSES.word, 'direction');
                    chunks.push(...formatStationSegments(destSource, useForeign, 'rising'));
                    pushCs(',', 'rising', HIS_PAUSES.word, 'dest_rising');
                    if (schedTime) {
                        pushCs(`pravidelný odjezd ${schedTime},`, 'rising', HIS_PAUSES.word, 'time');
                    }
                    if (effectivePlatform) {
                        pushCs(`bude přistaven ${formatPlatformHis(effectivePlatform, 'k')}.`, 'falling', HIS_PAUSES.sentence, 'platform', true);
                    } else {
                        pushCs('bude přistaven k nástupu.', 'falling', HIS_PAUSES.sentence, 'platform', true);
                    }
                    addNoteIfRelevant();
                    return { jingle: 'standard', chunks: coalesceSpeechChunks(chunks) };
                }

                // 2) Hlavní výzva k nástupu
                if (phase === 'boarding_call') {
                    pushCs('Vážení cestující,', 'rising', HIS_PAUSES.callout, 'callout', true);
                    addTrainIdent({ includeLine: true, includeCarrier: true });
                    addDirectionWithVia();
                    pushCs(',', 'rising', HIS_PAUSES.word, 'dest_rising');
                    if (schedTime) {
                        pushCs(`pravidelný odjezd ${schedTime}${effectivePlatform ? ',' : '.'}`, effectivePlatform ? 'rising' : 'falling', effectivePlatform ? HIS_PAUSES.word : HIS_PAUSES.sentence, 'time', !effectivePlatform);
                    }
                    if (effectivePlatform) {
                        pushCs(`odjede ${formatPlatformHis(effectivePlatform, 'od')}.`, 'falling', HIS_PAUSES.sentence, 'platform', true);
                    }
                    if (train.delayMin > 0) {
                        pushCs(`${vehicleWord} bude na svém odjezdu asi o ${formatDelayHis(train.delayMin)} opožděn.`, 'falling', HIS_PAUSES.sentence, 'closing', true);
                    }
                    addNoteIfRelevant();
                    return { jingle: 'standard', chunks: coalesceSpeechChunks(chunks) };
                }

                // 3) Ukončení nástupu před odjezdem (včetně linky, je-li k dispozici)
                if (phase === 'boarding_close') {
                    pushCs('Prosím pozor!', 'rising', HIS_PAUSES.alert, 'alert', true);
                    addTrainIdent({ includeLine: true, includeCarrier: false, capitalizeStart: true });
                    pushCs('ve směru', 'flat', HIS_PAUSES.word, 'direction');
                    chunks.push(...formatStationSegments(destSource, useForeign, 'rising'));
                    pushCs(',', 'rising', HIS_PAUSES.word, 'dest_rising');
                    if (schedTime) {
                        pushCs(`pravidelný odjezd ${schedTime}${effectivePlatform ? ',' : '.'}`, effectivePlatform ? 'rising' : 'falling', effectivePlatform ? HIS_PAUSES.word : HIS_PAUSES.sentence, 'time', !effectivePlatform);
                    }
                    if (effectivePlatform) {
                        pushCs(`odjede ${formatPlatformHis(effectivePlatform, 'od')}.`, 'falling', HIS_PAUSES.sentence, 'platform', true);
                    }
                    pushCs(`Prosím, ukončete nástup, ${isNadBus ? 'spoj' : 'vlak'} je připraven k odjezdu.`, 'falling', HIS_PAUSES.sentence, 'closing', true);
                    return { jingle: 'standard', chunks: coalesceSpeechChunks(chunks) };
                }

                // 4) Příjezd vlaku a bezpečnostní výzva
                if (phase === 'arriving') {
                    pushCs('Prosím pozor!', 'rising', HIS_PAUSES.alert, 'alert', true);
                    if (effectivePlatform) {
                        const platK = formatPlatformHis(effectivePlatform, 'k');
                        pushCs(`${platK.charAt(0).toUpperCase()}${platK.slice(1)}${platK.includes(',') ? ',' : ''} přijíždí`, 'flat', HIS_PAUSES.word, 'platform');
                    } else {
                        pushCs('Do stanice přijíždí', 'flat', HIS_PAUSES.word, 'platform');
                    }
                    addTrainIdent({ includeLine: true, includeCarrier: false });
                    pushCs('ze směru', 'flat', HIS_PAUSES.word, 'direction');
                    chunks.push(...formatStationSegments(destSource, useForeign, 'rising'));
                    pushCs(',', 'rising', HIS_PAUSES.word, 'dest_rising');
                    if (schedTime) {
                        pushCs(`pravidelný příjezd ${schedTime}.`, 'falling', HIS_PAUSES.sentence, 'time', true);
                    }
                    if (train.delayMin > 0) {
                        pushCs(`${vehicleWord} je na svém příjezdu asi o ${formatDelayHis(train.delayMin)} opožděn.`, 'falling', HIS_PAUSES.sentence, 'closing', true);
                    }
                    pushCs('Žádáme cestující, aby dbali své osobní bezpečnosti.', 'falling', HIS_PAUSES.sentence, 'closing', true);
                    return { jingle: 'warning', chunks: coalesceSpeechChunks(chunks) };
                }

                // 5) Zpoždění a jeho nárůst
                if (phase === 'delay_change') {
                    pushCs('Prosím pozor,', 'rising', HIS_PAUSES.alert, 'alert', true);
                    addTrainIdent({ includeLine: true, includeCarrier: false });
                    pushCs(isArr ? 'ze směru' : 've směru', 'flat', HIS_PAUSES.word, 'direction');
                    chunks.push(...formatStationSegments(destSource, useForeign, 'rising'));
                    pushCs(',', 'rising', HIS_PAUSES.word, 'dest_rising');
                    if (schedTime) {
                        pushCs(`pravidelný ${isArr ? 'příjezd' : 'odjezd'} ${schedTime},`, 'rising', HIS_PAUSES.word, 'time');
                    }
                    const delayText = formatDelayHis(Math.max(5, train.delayMin || 10));
                    if (isDelayIncrease) {
                        pushCs(`zvýšil zpoždění asi na ${delayText}.`, 'falling', HIS_PAUSES.sentence, 'platform', true);
                        pushCs('Omluvte prosím zpoždění vlaku.', 'falling', HIS_PAUSES.sentence, 'closing', true);
                    } else {
                        pushCs(`bude na svém ${isArr ? 'příjezdu' : 'odjezdu'} asi o ${delayText} opožděn.`, 'falling', HIS_PAUSES.sentence, 'platform', true);
                        pushCs('Ohlášená doba zpoždění se může změnit.', 'falling', HIS_PAUSES.sentence, 'closing', true);
                    }
                    return { jingle: 'emergency', chunks: coalesceSpeechChunks(chunks) };
                }

                // 6) Změna nástupiště
                if (phase === 'platform_change') {
                    pushCs('Pozor, hlásím změnu nástupiště, opakuji, hlásím změnu nástupiště!', 'rising', HIS_PAUSES.alert, 'alert', true);
                    addTrainIdent({ includeLine: true, includeCarrier: false, capitalizeStart: true });
                    pushCs(isArr ? 'ze směru' : 've směru', 'flat', HIS_PAUSES.word, 'direction');
                    chunks.push(...formatStationSegments(destSource, useForeign, 'rising'));
                    pushCs(',', 'rising', HIS_PAUSES.word, 'dest_rising');
                    if (schedTime) {
                        pushCs(`pravidelný ${isArr ? 'příjezd' : 'odjezd'} ${schedTime},`, 'rising', HIS_PAUSES.word, 'time');
                    }
                    pushCs(
                        isArr
                            ? `přijede mimořádně ${formatPlatformHis(train.platform, 'k')}.`
                            : `odjede mimořádně ${formatPlatformHis(train.platform, 'od')}.`,
                        'falling', HIS_PAUSES.sentence, 'platform', true
                    );
                    return { jingle: 'warning', chunks: coalesceSpeechChunks(chunks) };
                }

                // 7) Odřeknutí vlaku
                if (phase === 'cancelled') {
                    pushCs('Prosím pozor!', 'rising', HIS_PAUSES.alert, 'alert', true);
                    addTrainIdent({ includeLine: true, includeCarrier: false, capitalizeStart: true });
                    pushCs(isArr ? 'ze směru' : 've směru', 'flat', HIS_PAUSES.word, 'direction');
                    chunks.push(...formatStationSegments(destSource, useForeign, 'rising'));
                    pushCs(',', 'rising', HIS_PAUSES.word, 'dest_rising');
                    if (schedTime) {
                        pushCs(`pravidelný ${isArr ? 'příjezd' : 'odjezd'} ${schedTime},`, 'rising', HIS_PAUSES.word, 'time');
                    }
                    const note = String(train.notes || '').trim();
                    const sec = extractNoteSection(note);
                    if (sec) {
                        pushCs(`v úseku ${expandCzechStationName(sec)} nejede.`, 'falling', HIS_PAUSES.sentence, 'platform', true);
                    } else {
                        pushCs('nejede.', 'falling', HIS_PAUSES.sentence, 'platform', true);
                    }
                    addNoteIfRelevant();
                    return { jingle: 'emergency', chunks: coalesceSpeechChunks(chunks) };
                }

                return { jingle: 'standard', chunks: coalesceSpeechChunks(chunks) };
            }

            /* --- 3. AKUSTICKÝ ŘETĚZEC NÁDRAŽNÍHO ROZHLASU (WEB AUDIO API) --- */
            const HisAudioBus = (() => {
                let ctx = null;
                let paInput = null;
                let dryGain = null;
                let wetGain = null;
                let lineNoiseNode = null;
                let lineNoiseGain = null;
                let paEffectEnabled = true;

                function buildHallImpulse(audioCtx, durationSec = 1.05, decay = 2.95) {
                    const len = Math.floor(audioCtx.sampleRate * durationSec);
                    const buf = audioCtx.createBuffer(2, len, audioCtx.sampleRate);
                    const earlyTap1 = Math.floor(audioCtx.sampleRate * 0.018);
                    const earlyTap2 = Math.floor(audioCtx.sampleRate * 0.037);
                    for (let ch = 0; ch < 2; ch++) {
                        const data = buf.getChannelData(ch);
                        let prev = 0;
                        for (let i = 0; i < len; i++) {
                            const env = Math.pow(1 - i / len, decay);
                            const white = Math.random() * 2 - 1;
                            prev = prev * 0.68 + white * 0.32;
                            data[i] = prev * env * 0.48;
                        }
                        if (earlyTap1 < len) data[earlyTap1] += ch === 0 ? 0.24 : 0.19;
                        if (earlyTap2 < len) data[earlyTap2] += ch === 0 ? 0.14 : 0.18;
                    }
                    return buf;
                }

                function ensureBus() {
                    const AudioCtx = window.AudioContext || window.webkitAudioContext;
                    if (!AudioCtx) return null;
                    if (!ctx) {
                        ctx = new AudioCtx();

                        paInput = ctx.createGain();
                        const hp = ctx.createBiquadFilter();
                        hp.type = 'highpass';
                        hp.frequency.value = 300;
                        hp.Q.value = 0.8;

                        const peak = ctx.createBiquadFilter();
                        peak.type = 'peaking';
                        peak.frequency.value = 1850;
                        peak.Q.value = 1.1;
                        peak.gain.value = 4.5;

                        const lp = ctx.createBiquadFilter();
                        lp.type = 'lowpass';
                        lp.frequency.value = 3400;
                        lp.Q.value = 0.8;

                        const comp = ctx.createDynamicsCompressor();
                        comp.threshold.value = -18;
                        comp.ratio.value = 6;
                        comp.attack.value = 0.004;
                        comp.release.value = 0.12;

                        const convolver = ctx.createConvolver();
                        convolver.buffer = buildHallImpulse(ctx);

                        dryGain = ctx.createGain();
                        wetGain = ctx.createGain();
                        applyPaMode();

                        paInput.connect(hp);
                        hp.connect(peak);
                        peak.connect(lp);
                        lp.connect(comp);
                        comp.connect(dryGain);
                        comp.connect(convolver);
                        convolver.connect(wetGain);
                        dryGain.connect(ctx.destination);
                        wetGain.connect(ctx.destination);
                    }
                    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
                    return ctx;
                }

                function applyPaMode() {
                    if (!dryGain || !wetGain) return;
                    dryGain.gain.value = paEffectEnabled ? 0.78 : 0.95;
                    wetGain.gain.value = paEffectEnabled ? 0.36 : 0.0;
                }

                function setPaEffect(enabled) {
                    paEffectEnabled = Boolean(enabled);
                    applyPaMode();
                }

                function triggerRelayClick(isOpen = true) {
                    if (!paEffectEnabled) return;
                    const c = ensureBus();
                    if (!c || c.state !== 'running') return;
                    const now = c.currentTime;
                    const osc = c.createOscillator();
                    const gain = c.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(isOpen ? 190 : 140, now);
                    osc.frequency.exponentialRampToValueAtTime(55, now + 0.018);
                    gain.gain.setValueAtTime(0.14, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
                    osc.connect(gain);
                    gain.connect(paInput);
                    osc.start(now);
                    osc.stop(now + 0.022);
                }

                function startLineBed() {
                    if (!paEffectEnabled) return;
                    const c = ensureBus();
                    if (!c || c.state !== 'running') return;
                    stopLineBed();
                    triggerRelayClick(true);

                    const len = c.sampleRate * 2;
                    const buf = c.createBuffer(1, len, c.sampleRate);
                    const data = buf.getChannelData(0);
                    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

                    lineNoiseNode = c.createBufferSource();
                    lineNoiseNode.buffer = buf;
                    lineNoiseNode.loop = true;

                    lineNoiseGain = c.createGain();
                    lineNoiseGain.gain.setValueAtTime(0.0001, c.currentTime);
                    lineNoiseGain.gain.linearRampToValueAtTime(0.0075, c.currentTime + 0.08);

                    lineNoiseNode.connect(lineNoiseGain);
                    lineNoiseGain.connect(paInput);
                    lineNoiseNode.start();
                }

                function stopLineBed() {
                    if (lineNoiseNode && ctx) {
                        try {
                            lineNoiseGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.06);
                            lineNoiseNode.stop(ctx.currentTime + 0.07);
                        } catch {}
                        lineNoiseNode = null;
                        lineNoiseGain = null;
                        triggerRelayClick(false);
                    }
                }

                let activeJingleOscs = [];
                let activeJingleTimer = null;
                let activeJingleResolve = null;

                function stopJingle() {
                    if (activeJingleTimer) {
                        clearTimeout(activeJingleTimer);
                        activeJingleTimer = null;
                    }
                    activeJingleOscs.forEach(osc => {
                        try { osc.stop(); } catch {}
                    });
                    activeJingleOscs = [];
                    if (activeJingleResolve) {
                        const res = activeJingleResolve;
                        activeJingleResolve = null;
                        res();
                    }
                }

                function playJingle(kind = 'standard') {
                    stopJingle();
                    const c = ensureBus();
                    if (!c) return Promise.resolve();
                    if (c.state === 'suspended') c.resume().catch(() => {});

                    const melodies = {
                        standard:  [{ f: 392.00, t: 0.00, d: 0.42 }, { f: 493.88, t: 0.24, d: 0.42 }, { f: 587.33, t: 0.48, d: 0.44 }, { f: 783.99, t: 0.72, d: 0.85 }],
                        warning:   [{ f: 659.25, t: 0.00, d: 0.26 }, { f: 523.25, t: 0.22, d: 0.26 }, { f: 659.25, t: 0.44, d: 0.55 }],
                        emergency: [{ f: 523.25, t: 0.00, d: 0.30 }, { f: 659.25, t: 0.20, d: 0.30 }, { f: 783.99, t: 0.40, d: 0.34 }, { f: 659.25, t: 0.68, d: 0.30 }, { f: 783.99, t: 0.88, d: 0.65 }]
                    };
                    const notes = melodies[kind] || melodies.standard;
                    const now = c.currentTime + 0.03;

                    let totalDur = 0;
                    const oscs = [];
                    notes.forEach(n => {
                        totalDur = Math.max(totalDur, n.t + n.d);
                        [1, 2.008].forEach((mult, idx) => {
                            const osc = c.createOscillator();
                            const g = c.createGain();
                            osc.type = idx === 0 ? 'sine' : 'triangle';
                            osc.frequency.setValueAtTime(n.f * mult, now + n.t);
                            const amp = idx === 0 ? 0.30 : 0.075;
                            g.gain.setValueAtTime(0.001, now + n.t);
                            g.gain.linearRampToValueAtTime(amp, now + n.t + 0.014);
                            g.gain.exponentialRampToValueAtTime(0.0008, now + n.t + n.d);
                            osc.connect(g);
                            g.connect(paInput);
                            osc.start(now + n.t);
                            osc.stop(now + n.t + n.d + 0.04);
                            oscs.push(osc);
                        });
                    });
                    activeJingleOscs = oscs;

                    return new Promise(resolve => {
                        activeJingleResolve = resolve;
                        activeJingleTimer = setTimeout(() => {
                            activeJingleTimer = null;
                            activeJingleOscs = [];
                            activeJingleResolve = null;
                            resolve();
                        }, Math.round(totalDur * 1000) + 120);
                    });
                }

                                async function unlockBus() {
                    const c = ensureBus();
                    if (!c) return false;
                    if (c.state === 'suspended') {
                        try { await c.resume(); } catch {}
                    }
                    return c.state === 'running';
                }

                function isRunning() {
                    return Boolean(ctx && ctx.state === 'running');
                }

                return { setPaEffect, playJingle, stopJingle, startLineBed, stopLineBed, unlockBus, isRunning };
            })();

            /* --- 4. VÝBĚR MUŽSKÉHO HLASU A STRIKTNĚ SÉRIOVÁ FIFO FRONTA HLÁŠENÍ --- */
            let cachedVoices = [];
            const queue = [];
            let isSpeaking = false;
            let seqToken = 0;
            let activeRunnerId = 0;
            let currentUtterance = null; // Zabraňuje předčasnému GC v Chrome/Edge
            let abortCurrentChunk = null;

            function refreshVoices() {
                if (!('speechSynthesis' in window)) return [];
                const list = window.speechSynthesis.getVoices();
                if (list && list.length > 0) cachedVoices = list;
                return cachedVoices;
            }

            function selectVoice(lang = 'cs-CZ', fallbackLang = null) {
                const voices = refreshVoices();
                if (!voices.length) return { voice: null, isMale: false };

                const findMatching = (code) => {
                    if (!code) return [];
                    const norm = String(code).toLowerCase().replace('_', '-');
                    const prefix = norm.split('-')[0];
                    const exact = voices.filter(v => String(v.lang || '').toLowerCase().replace('_', '-') === norm);
                    if (exact.length) return exact;
                    return voices.filter(v => String(v.lang || '').toLowerCase().replace('_', '-').startsWith(prefix));
                };

                let matching = findMatching(lang);
                if (!matching.length && fallbackLang) matching = findMatching(fallbackLang);
                if (!matching.length) return { voice: null, isMale: false };

                const prefix = String(lang || 'cs').slice(0, 2).toLowerCase();
                if (prefix === 'cs') {
                    // Priorita pro český mužský barytonový projev (styl Václava Knopa)
                    const maleNatural = matching.find(v => /antonin|jakub|pavel|jan\b|vaclav|václav|knopp|vít|vit|ondrej|ondřej|petr|michal|martin|tomas|tomáš|marek|lukas|lukáš|male|muž/i.test(v.name) && /natural|online|neural/i.test(v.name));
                    if (maleNatural) return { voice: maleNatural, isMale: true };
                    const maleAny = matching.find(v => /antonin|jakub|pavel|jan\b|vaclav|václav|knopp|vít|vit|ondrej|ondřej|petr|michal|martin|tomas|tomáš|marek|lukas|lukáš|male|muž/i.test(v.name));
                    if (maleAny) return { voice: maleAny, isMale: true };
                    const natural = matching.find(v => /natural|online|neural|google/i.test(v.name));
                    return { voice: natural || matching[0], isMale: false };
                }

                const foreignMale = matching.find(v => /conrad|killian|florian|jonas|ryan|george|daniel|tamas|marek|lukas|male/i.test(v.name));
                const foreignNatural = matching.find(v => /natural|online|neural|google/i.test(v.name));
                return { voice: foreignMale || foreignNatural || matching[0], isMale: Boolean(foreignMale) };
            }

            // Počká, až syntezátor prohlížeče skutečně dořekne předchozí zvuk
            function waitForSpeechIdle(token, maxWaitMs = 6000) {
                if (!('speechSynthesis' in window)) return Promise.resolve();
                return new Promise((resolve) => {
                    const start = Date.now();
                    const check = () => {
                        if (token !== seqToken) { resolve(); return; }
                        if (!window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
                            resolve();
                            return;
                        }
                        if (Date.now() - start >= maxWaitMs) {
                            try { window.speechSynthesis.cancel(); } catch {}
                            resolve();
                            return;
                        }
                        setTimeout(check, 60);
                    };
                    check();
                });
            }

            function speakSingleChunk(chunk, token) {
                return new Promise((resolve) => {
                    if (token !== seqToken || !('speechSynthesis' in window)) {
                        resolve();
                        return;
                    }

                    let picked = selectVoice(chunk.lang || 'cs-CZ', chunk.fallbackLang);
                    if (!picked.voice && chunk.lang !== 'cs-CZ') {
                        picked = selectVoice('cs-CZ');
                    }

                    const utt = new SpeechSynthesisUtterance(chunk.text);
                    currentUtterance = utt;
                    utt.lang = picked.voice ? picked.voice.lang : 'cs-CZ';
                    if (picked.voice) utt.voice = picked.voice;

                    // Prozodická kalibrace pro srozumitelnost v nádražní hale:
                    // oslovení svižné a zřetelné, čísla a nástupiště o chloupek pečlivější, závěr klidný a jistý
                    const basePitch = picked.isMale ? 0.82 : 0.88;
                    const role = chunk.prosody || 'body';
                    if (role === 'alert') {
                        utt.pitch = Math.min(1.10, basePitch + 0.05);
                        utt.rate = 1.00;
                    } else if (role === 'callout') {
                        utt.pitch = Math.min(1.08, basePitch + 0.03);
                        utt.rate = 1.04;
                    } else if (role === 'ident') {
                        // Zřetelné a klidné čtení čísla vlaku, linky a dopravce
                        utt.pitch = Math.min(1.06, basePitch + 0.01);
                        utt.rate = 0.99;
                    } else if (role === 'ident_rising') {
                        // Mírně zvednutá neukončená intonace za dopravcem (věta pokračuje)
                        utt.pitch = Math.min(1.10, basePitch + 0.04);
                        utt.rate = 1.00;
                    } else if (role === 'dest_rising') {
                        // Mírně zvednutá neukončená intonace (zejm. u samostatně čtené cizojazyčné cílové stanice před čárkou)
                        utt.pitch = Math.min(1.10, basePitch + 0.04);
                        utt.rate = 1.01;
                    } else if (role === 'time' || role === 'platform') {
                        utt.pitch = chunk.intonation === 'falling' ? Math.max(0.82, basePitch - 0.03) : basePitch;
                        utt.rate = 0.99;
                    } else if (role === 'closing') {
                        utt.pitch = Math.max(0.82, basePitch - 0.03);
                        utt.rate = 1.02;
                    } else {
                        utt.pitch = chunk.intonation === 'rising' ? Math.min(1.06, basePitch + 0.02) : basePitch;
                        utt.rate = 1.04;
                    }

                    let settled = false;
                    let pauseTimer = null;
                    let watchdogTimer = null;
                    let pollTimer = null;
                    let hasStarted = false;

                    const cleanup = () => {
                        if (pauseTimer) { clearTimeout(pauseTimer); pauseTimer = null; }
                        if (watchdogTimer) { clearTimeout(watchdogTimer); watchdogTimer = null; }
                        if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
                        if (currentUtterance === utt) currentUtterance = null;
                        if (abortCurrentChunk === forceAbort) abortCurrentChunk = null;
                    };

                    const finish = (aborted = false) => {
                        if (settled) return;
                        settled = true;
                        cleanup();
                        if (aborted || token !== seqToken) {
                            resolve();
                        } else {
                            const waitMs = typeof chunk.pauseAfterMs === 'number' ? chunk.pauseAfterMs : 40;
                            if (waitMs > 0) pauseTimer = setTimeout(resolve, waitMs);
                            else resolve();
                        }
                    };

                    const forceAbort = () => finish(true);
                    abortCurrentChunk = forceAbort;

                    utt.onstart = () => {
                        hasStarted = true;
                    };
                    utt.onend = () => finish(false);
                    utt.onerror = () => finish(false);

                    // Bezpečný watchdog: nikdy neukončí mluvící frázi předčasně, zasáhne jen při zaseknutí prohlížeče
                    const hardLimitMs = Math.max(12000, chunk.text.length * 320);
                    watchdogTimer = setTimeout(() => {
                        if (!settled) {
                            try { window.speechSynthesis.cancel(); } catch {}
                            finish(false);
                        }
                    }, hardLimitMs);

                    // Pojistka pro případy, kdy prohlížeč dořekne text, ale nevystřelí onend
                    let silentTicks = 0;
                    pollTimer = setInterval(() => {
                        if (settled || token !== seqToken) {
                            finish(true);
                            return;
                        }
                        if (hasStarted && !window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
                            silentTicks++;
                            if (silentTicks >= 2) finish(false);
                        } else {
                            silentTicks = 0;
                        }
                    }, 120);

                    try {
                        window.speechSynthesis.speak(utt);
                    } catch {
                        finish(false);
                    }
                });
            }

            async function processQueue() {
                if (isSpeaking || queue.length === 0) return;
                const myRunner = ++activeRunnerId;
                isSpeaking = true;

                try {
                    while (queue.length > 0 && myRunner === activeRunnerId) {
                        const job = queue.shift();
                        const token = seqToken;

                        if (!job.isManual && !state.soundEnabled) {
                            continue;
                        }

                        // Jistota, že předchozí syntéza zcela dozněla před spuštěním dalšího gongu
                        await waitForSpeechIdle(token);
                        if (token !== seqToken || myRunner !== activeRunnerId) break;

                        const built = buildHisAnnouncement(job.train, job.phase, {
                            foreignNative: state.hisForeignNative,
                            isArrival: Boolean(job.isArrival),
                            isDelayIncrease: Boolean(job.extraOpts && job.extraOpts.isDelayIncrease)
                        });

                        const shouldGong = job.isManual || state.gongEnabled;
                        if (shouldGong) {
                            await HisAudioBus.playJingle(built.jingle);
                        }
                        if (token !== seqToken || myRunner !== activeRunnerId) break;

                        const shouldSpeak = (job.isManual || state.voiceEnabled) && built.chunks.length > 0;
                        if (shouldSpeak && ('speechSynthesis' in window)) {
                            HisAudioBus.startLineBed();
                            for (const chunk of built.chunks) {
                                if (token !== seqToken || myRunner !== activeRunnerId) break;
                                await speakSingleChunk(chunk, token);
                            }
                            await waitForSpeechIdle(token);
                            HisAudioBus.stopLineBed();
                        }

                        if (token !== seqToken || myRunner !== activeRunnerId) break;
                        // Jasná odmlka mezi dvěma po sobě jdoucími hlášeními
                        await new Promise(r => setTimeout(r, 550));
                    }
                } finally {
                    if (activeRunnerId === myRunner) {
                        isSpeaking = false;
                        // Pokud mezitím do fronty přibyla další položka, navážeme plynule
                        if (queue.length > 0) {
                            setTimeout(processQueue, 60);
                        }
                    }
                }
            }

            function enqueueAnnouncement(train, phase = 'boarding_call', isArrival = false, isManual = false, extraOpts = {}) {
                if (!train) return;
                if (!isManual && !state.soundEnabled) return;

                if (isManual) {
                    // Ruční kliknutí přeruší aktuální hlášení a po krátké pauze pro speechSynthesis.cancel() spustí nové
                    stopAll();
                    queue.push({ train, phase, isArrival, isManual, extraOpts });
                    setTimeout(processQueue, 80);
                    return;
                }

                // Automatická hlášení se nikdy nepřekřikují ani neduplikují ve frontě
                const id = trainIdentity(train);
                const alreadyQueued = queue.some(j => !j.isManual && trainIdentity(j.train) === id && j.phase === phase);
                if (alreadyQueued) return;

                queue.push({ train, phase, isArrival, isManual, extraOpts });
                processQueue();
            }

            function stopAll() {
                seqToken++;
                activeRunnerId++;
                queue.length = 0;
                HisAudioBus.stopJingle();
                if (abortCurrentChunk) {
                    abortCurrentChunk();
                }
                if ('speechSynthesis' in window) {
                    try { window.speechSynthesis.cancel(); } catch {}
                }
                currentUtterance = null;
                HisAudioBus.stopLineBed();
                isSpeaking = false;
            }

            /* --- 5. STAVOVÝ AUTOMAT FÁZÍ A DETEKCE MIMOŘÁDNOSTÍ --- */
            const announcedKeys = new Set();
            const prevSnapshot = new Map();

            function trainIdentity(t) {
                return `${t.type || ''}_${t.trainNumOnly || t.trainNumber || t.dest}_${t.hour}:${t.minute}`;
            }

            function resetSession() {
                stopAll();
                announcedKeys.clear();
                prevSnapshot.clear();
            }

            function evaluateBoardTriggers(departures, isArrival, isBackground = true) {
                if (!state.hisAutoPhases || (!state.gongEnabled && !state.voiceEnabled)) return;
                const now = Date.now();
                const fullMode = state.hisDensity === 'full';

                // Průběžný úklid paměti odjetých vlaků pro nepřetržitý 24/7 Kiosk provoz
                if (prevSnapshot.size > 40 || announcedKeys.size > 120) {
                    const activeIds = new Set(departures.map(trainIdentity));
                    for (const id of Array.from(prevSnapshot.keys())) {
                        if (!activeIds.has(id)) prevSnapshot.delete(id);
                    }
                    for (const key of Array.from(announcedKeys)) {
                        const sepIdx = key.lastIndexOf('|');
                        const id = sepIdx > 0 ? key.slice(0, sepIdx) : key;
                        if (!activeIds.has(id)) announcedKeys.delete(key);
                    }
                }

                for (const t of departures.slice(0, 6)) {
                    const id = trainIdentity(t);
                    const prev = prevSnapshot.get(id);
                    const minsLeft = (t.depTs - now) / 60000;

                    // 1) Mimořádnosti oproti minulému snímku
                    if (prev && isBackground) {
                        if (!prev.isCancelled && t.isCancelled && !announcedKeys.has(`${id}|cancelled`)) {
                            announcedKeys.add(`${id}|cancelled`);
                            enqueueAnnouncement(t, 'cancelled', isArrival, false);
                        }
                        if (prev.platform && t.platform && prev.platform !== t.platform && !announcedKeys.has(`${id}|plat_${t.platform}`)) {
                            announcedKeys.add(`${id}|plat_${t.platform}`);
                            enqueueAnnouncement(t, 'platform_change', isArrival, false);
                        }
                        const delayJump = (t.delayMin || 0) - (prev.delayMin || 0);
                        if ((t.delayMin >= 5 && prev.delayMin < 5) || delayJump >= 5) {
                            const dk = `${id}|delay_${Math.floor(t.delayMin / 5) * 5}`;
                            if (!announcedKeys.has(dk)) {
                                announcedKeys.add(dk);
                                enqueueAnnouncement(t, 'delay_change', isArrival, false, { isDelayIncrease: prev.delayMin >= 5 });
                            }
                        }
                    }
                    prevSnapshot.set(id, {
                        platform: t.platform,
                        delayMin: t.delayMin || 0,
                        isCancelled: Boolean(t.isCancelled)
                    });

                    if (t.isCancelled) continue;

                    // 2) Časové fáze odjezdu / příjezdu
                    if (isArrival) {
                        if (minsLeft <= 2.0 && minsLeft >= 0.3 && !announcedKeys.has(`${id}|arriving`)) {
                            announcedKeys.add(`${id}|arriving`);
                            enqueueAnnouncement(t, 'arriving', true, false);
                        }
                    } else {
                        if (fullMode && minsLeft <= 12.0 && minsLeft >= 8.0 && t.platform && !announcedKeys.has(`${id}|ready`)) {
                            announcedKeys.add(`${id}|ready`);
                            enqueueAnnouncement(t, 'boarding_ready', false, false);
                        } else if (minsLeft <= 5.0 && minsLeft >= 3.0 && !announcedKeys.has(`${id}|call`)) {
                            announcedKeys.add(`${id}|call`);
                            enqueueAnnouncement(t, 'boarding_call', false, false);
                        } else if (minsLeft <= 1.5 && minsLeft >= 0.3 && !announcedKeys.has(`${id}|close`)) {
                            announcedKeys.add(`${id}|close`);
                            enqueueAnnouncement(t, 'boarding_close', false, false);
                        }
                    }
                }
            }

            function getVoiceLabel() {
                const { voice, isMale } = selectVoice('cs-CZ');
                if (!voice) return 'Hlas: výchozí systémový';
                const shortName = voice.name.replace(/Microsoft\s+/i, '').replace(/\s*-\s*Czech.*$/i, '').trim();
                return `Hlas: ${shortName}${isMale ? ' • mužský baryton' : ' • výchozí hlas'}`;
            }

            function syncPaEffect() {
                HisAudioBus.setPaEffect(state.hisPaEffect);
            }

            if ('speechSynthesis' in window) {
                refreshVoices();
                window.speechSynthesis.addEventListener?.('voiceschanged', () => {
                    refreshVoices();
                    const badge = document.getElementById('hisVoiceBadge');
                    if (badge) badge.textContent = getVoiceLabel();
                });
            }

            return {
                enqueueAnnouncement,
                evaluateBoardTriggers,
                stopAll,
                resetSession,
                getVoiceLabel,
                syncPaEffect,
                applyExternalDictionaries,
                setDictionaryError,
                getDictionaryStats: () => ({ ...workerDictStats }),
                expandStationText: expandCzechStationName,
                resolveCarrier: resolveCarrierSpokenName,
                formatLine: formatLineHis,
                formatPlatform: formatPlatformHis,
                formatTime: formatCzechTimeHis,
                formatStationText: (raw) => formatStationSegments(raw, state.hisForeignNative, 'flat').map(c => c.text).join(' '),
                formatStationMeta: (raw) => {
                    const segs = formatStationSegments(raw, state.hisForeignNative, 'flat');
                    return {
                        text: segs.map(c => c.text).join(' '),
                        langs: Array.from(new Set(segs.map(c => c.lang)))
                    };
                },
                buildAnnouncementText: (train, phase = 'boarding_call') => buildHisAnnouncement(train, phase, { foreignNative: state.hisForeignNative, isArrival: state.boardMode === 'arr' }).chunks.map(c => c.text).join(' | '),
                unlockAudio: HisAudioBus.unlockBus,
                isAudioRunning: HisAudioBus.isRunning,
                playJingle: HisAudioBus.playJingle
            };
        })();

        function announceTrain(item, isManual = false) {
            if (!item) return;
            const isArr = state.boardMode === 'arr';
            HisRailwayAnnouncer.enqueueAnnouncement(item, isArr ? 'arriving' : 'boarding_call', isArr, isManual);
        }

        /* ============================================================================
           7. ULOŽENÍ STAVU A PAMĚŤ STANIC SŽ (localStorage)
           ============================================================================ */
        function loadSettings() {
            try {
                const rawCurrent = localStorage.getItem(STORAGE_KEY);
                let raw = rawCurrent;
                if (!raw) {
                    for (const k of LEGACY_STORAGE_KEYS) {
                        const candidate = localStorage.getItem(k);
                        if (candidate) { raw = candidate; break; }
                    }
                }
                if (raw) {
                    const saved = JSON.parse(raw);
                    if (saved.source === 'demo' || saved.source === 'sz') state.source = saved.source; else state.source = 'sz';
                    if (saved.boardMode === 'arr' || saved.boardMode === 'dep') state.boardMode = saved.boardMode;
                    if (saved.stationQuery) state.stationQuery = saved.stationQuery;
                    if (typeof saved.szKey === 'string') state.szKey = saved.szKey;
                    if (typeof saved.customProxy === 'string' && sanitizeProxyUrl(saved.customProxy)) {
                        state.customProxy = sanitizeProxyUrl(saved.customProxy);
                    } else {
                        state.customProxy = DEFAULT_PROXY_URL;
                    }
                    if (typeof saved.wallTheme === 'boolean') state.wallTheme = saved.wallTheme;
                    if (typeof saved.patina === 'boolean') state.patina = saved.patina;
                    if (typeof saved.nightMode === 'boolean') state.nightMode = saved.nightMode;
                    if (saved.clockStyle === 'analog' || saved.clockStyle === 'flip') state.clockStyle = saved.clockStyle;
                    if (rawCurrent) {
                        if (typeof saved.gongEnabled === 'boolean') state.gongEnabled = saved.gongEnabled;
                        if (typeof saved.voiceEnabled === 'boolean') state.voiceEnabled = saved.voiceEnabled;
                        if (typeof saved.hisPaEffect === 'boolean') state.hisPaEffect = saved.hisPaEffect;
                        if (typeof saved.hisAutoPhases === 'boolean') state.hisAutoPhases = saved.hisAutoPhases;
                        if (typeof saved.hisForeignNative === 'boolean') state.hisForeignNative = saved.hisForeignNative;
                        if (saved.hisDensity === 'compact' || saved.hisDensity === 'full') state.hisDensity = saved.hisDensity;
                        if (typeof saved.soundEnabled === 'boolean') {
                            state.soundEnabled = saved.soundEnabled;
                        }
                    } else {
                        state.gongEnabled = true;
                        state.voiceEnabled = true;
                        state.hisPaEffect = true;
                        state.hisAutoPhases = true;
                        state.hisForeignNative = true;
                        state.hisDensity = 'full';
                        state.soundEnabled = true;
                    }
                } else {
                    state.customProxy = DEFAULT_PROXY_URL;
                }
            } catch {
                state.customProxy = DEFAULT_PROXY_URL;
            }

            try {
                const rawMem = localStorage.getItem(SZ_MEMORY_KEY);
                if (rawMem) {
                    const parsed = JSON.parse(rawMem);
                    if (Array.isArray(parsed)) state.szMemory = parsed;
                }
            } catch {}

            if (!state.szMemory.some(s => s.key === '1622')) {
                state.szMemory.unshift({ name: 'Chomutov', key: '1622', matchKey: stationMatchKey('Chomutov') });
            }
        }

        function saveSettings() {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify({
                    source: state.source,
                    boardMode: state.boardMode,
                    stationQuery: state.stationQuery,
                    szKey: state.szKey,
                    customProxy: state.customProxy,
                    wallTheme: state.wallTheme,
                    patina: state.patina,
                    nightMode: state.nightMode,
                    clockStyle: state.clockStyle,
                    gongEnabled: state.gongEnabled,
                    voiceEnabled: state.voiceEnabled,
                    hisPaEffect: state.hisPaEffect,
                    hisAutoPhases: state.hisAutoPhases,
                    hisForeignNative: state.hisForeignNative,
                    hisDensity: state.hisDensity,
                    soundEnabled: state.soundEnabled
                }));
            } catch {}
        }

        function rememberSzStation(name, key) {
            const clean = cleanHeaderStationName(name);
            if (!clean || !key || /^Stanice SŽ/i.test(clean)) return;
            const rec = { name: clean, key: String(key), matchKey: stationMatchKey(clean) };
            const idx = state.szMemory.findIndex(s => s.key === rec.key);
            if (idx >= 0) state.szMemory[idx] = rec;
            else state.szMemory.push(rec);

            try {
                localStorage.setItem(SZ_MEMORY_KEY, JSON.stringify(state.szMemory));
            } catch {}
            renderQuickChips();
        }

        function findRememberedSzStation(query) {
            if (!query) return null;
            const qKey = stationMatchKey(query);
            const qNorm = stripDiacritics(query).trim();
            // Pouze přesná shoda, aby uložená podstanice (např. Praha-Bubny) neunesla dotaz "Praha"
            return state.szMemory.find(s => s.matchKey === qKey || stripDiacritics(s.name) === qNorm)
                || null;
        }

        /* ============================================================================
           8. DATOVÁ VRSTVA: SPRÁVA ŽELEZNIC A UKÁZKA
           ============================================================================ */
        async function fetchWithSignal(url, timeoutMs, signal, asJson = true, fetchOpts = {}) {
            const localCtrl = new AbortController();
            const onAbort = () => localCtrl.abort();
            if (signal) {
                if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
                signal.addEventListener('abort', onAbort, { once: true });
            }
            let timedOut = false;
            const timer = setTimeout(() => {
                timedOut = true;
                localCtrl.abort();
            }, timeoutMs);
            try {
                const res = await fetch(url, { ...fetchOpts, signal: localCtrl.signal });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return asJson ? await res.json() : await res.text();
            } catch (err) {
                if (timedOut) throw new Error(`Časový limit ${Math.ceil(timeoutMs / 1000)} s vypršel.`);
                throw err;
            } finally {
                clearTimeout(timer);
                if (signal) signal.removeEventListener('abort', onAbort);
            }
        }

        let pendingDictsPromise = null;

        function updateDictBadgeUI() {
            const badge = document.getElementById('hisDictBadge');
            const dbg = document.getElementById('linkWorkerDebug');
            if (dbg) dbg.href = getProxyDebugUrl() || '#';
            if (!badge) return;
            const st = HisRailwayAnnouncer.getDictionaryStats();
            if (st.fromWorker) {
                const ver = st.workerVersion ? ` (${st.workerVersion})` : '';
                badge.textContent = st.pairs > 0
                    ? `Worker OK${ver}: ${st.stations} stanic • ${st.pairs} párů • ${st.carriers} dopravců`
                    : `Worker OK${ver}: ${st.stations} stanic • ${st.carriers} dopravců`;
            } else {
                const errDetail = st.lastError
                    || (st.errors && (st.errors.stations || st.errors.carriers))
                    || '';
                badge.textContent = errDetail
                    ? `Záložní slovník (${st.carriers} dop.): ${errDetail.slice(0, 48)}`
                    : `Záložní slovník: ${st.carriers} dopravců`;
            }
        }

        // Načtení živých číselníků stanic (stanice.csv) a dopravců (dopravci.csv) z Cloudflare Workeru
        // Obchází starou HTTP cache prohlížeče (cache: 'no-store') a při prázdné odpovědi automaticky zkusí &refresh=1
        function loadHisDictionariesFromWorker(signal, forceRefresh = false) {
            if (!forceRefresh && pendingDictsPromise) return pendingDictsPromise;

            const run = (async () => {
                if (!forceRefresh) {
                    try {
                        const cachedRaw = localStorage.getItem(HIS_DICTS_CACHE_KEY);
                        if (cachedRaw) {
                            const cached = JSON.parse(cachedRaw);
                            if (cached && cached.data && Array.isArray(cached.data.stations) && cached.data.stations.length >= 100 && (Date.now() - cached.ts) < 24 * 3600 * 1000) {
                                HisRailwayAnnouncer.applyExternalDictionaries(cached.data);
                                updateDictBadgeUI();
                                return cached.data;
                            }
                        }
                    } catch {}
                }

                const dictUrl = getProxyDictionariesUrl(forceRefresh);
                if (!dictUrl) {
                    HisRailwayAnnouncer.setDictionaryError('chybí adresa CORS proxy');
                    updateDictBadgeUI();
                    return null;
                }

                try {
                    let data = await fetchWithSignal(dictUrl, 15000, signal, true, { cache: 'no-store' });
                    // Pokud Worker (např. starší Edge cache) vrátil 0 stanic, zkusíme jednou vynutit &refresh=1
                    if (!forceRefresh && data && (!Array.isArray(data.stations) || data.stations.length < 100)) {
                        const retryUrl = getProxyDictionariesUrl(true);
                        if (retryUrl && retryUrl !== dictUrl) {
                            try {
                                data = await fetchWithSignal(retryUrl, 15000, signal, true, { cache: 'no-store' });
                            } catch {}
                        }
                    }

                    if (data && (Array.isArray(data.stations) || data.carriers)) {
                        HisRailwayAnnouncer.applyExternalDictionaries(data);
                        if (Array.isArray(data.stations) && data.stations.length >= 100) {
                            try {
                                localStorage.setItem(HIS_DICTS_CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
                            } catch {}
                        } else {
                            const errMsg = (data.errors && (data.errors.stations || data.errors.carriers))
                                || `Worker${data.workerVersion ? ' ' + data.workerVersion : ' (starší verze)'} vrátil ${Array.isArray(data.stations) ? data.stations.length : 0} stanic`;
                            HisRailwayAnnouncer.setDictionaryError(errMsg);
                        }
                        updateDictBadgeUI();
                        return data;
                    }
                    HisRailwayAnnouncer.setDictionaryError('neplatná JSON odpověď Workeru');
                } catch (err) {
                    const reason = err && err.name === 'AbortError'
                        ? 'timeout po 15 s'
                        : String(err && err.message ? err.message : 'síťová chyba');
                    HisRailwayAnnouncer.setDictionaryError(reason);
                }
                updateDictBadgeUI();
                return null;
            })();

            pendingDictsPromise = run;
            run.finally(() => {
                if (pendingDictsPromise === run) pendingDictsPromise = null;
            });
            return run;
        }

        // Volitelná cache seznamu stanic SŽ (StationList.aspx)
        async function loadSzStationList(signal) {
            try {
                const cachedRaw = localStorage.getItem(SZ_LIST_CACHE_KEY);
                if (cachedRaw) {
                    const cached = JSON.parse(cachedRaw);
                    if (cached && Array.isArray(cached.items) && (Date.now() - cached.ts) < 7 * 86400 * 1000) {
                        return cached.items;
                    }
                }
            } catch {}

            const proxyBase = getActiveProxyUrl();
            if (!proxyBase) return [];

            try {
                const targetUrl = 'https://provoz.spravazeleznic.cz/tabule/Pages/StationList.aspx';
                const sep = proxyBase.includes('?') ? '' : '?url=';
                const html = await fetchWithSignal(`${proxyBase}${sep}${encodeURIComponent(targetUrl)}`, 20000, signal, false);
                const doc = new DOMParser().parseFromString(html, 'text/html');
                const links = Array.from(doc.querySelectorAll('a[href*="Key="]'));
                const items = [];
                const seen = new Set();

                for (const a of links) {
                    const href = a.getAttribute('href') || '';
                    const m = href.match(/[?&]Key=(\d+)/i);
                    if (!m) continue;
                    const key = m[1];
                    const name = cleanHeaderStationName(a.textContent || '');
                    if (!name || seen.has(key)) continue;
                    seen.add(key);
                    items.push({ name, key, matchKey: stationMatchKey(name) });
                }

                if (items.length > 0) {
                    try {
                        localStorage.setItem(SZ_LIST_CACHE_KEY, JSON.stringify({ ts: Date.now(), items }));
                    } catch {}
                    items.forEach(it => {
                        if (!state.szMemory.some(s => s.key === it.key)) state.szMemory.push(it);
                    });
                }
                return items;
            } catch {
                return [];
            }
        }

        // --- A) SPRÁVA ŽELEZNIC (přes DEFAULT_PROXY_URL nebo uživatelskou proxy) ---
        async function searchSzStationViaProxy(query, signal) {
            const searchUrl = getProxySearchUrl(query);
            if (!searchUrl) {
                throw new Error('Není nastavena CORS proxy pro vyhledávání na Správě železnic.');
            }
            const data = await fetchWithSignal(searchUrl, 12000, signal, true, { cache: 'no-store' });
            if (data && data.error) {
                throw new Error(data.error);
            }
            const rawResults = (data && Array.isArray(data.results)) ? data.results : [];
            return rawResults
                .filter(r => r && r.key && r.name)
                .map(r => {
                    const clean = cleanHeaderStationName(r.name);
                    return {
                        key: String(r.key).trim(),
                        name: clean,
                        matchKey: stationMatchKey(clean)
                    };
                });
        }

        function pickBestSzMatch(query, results) {
            if (!Array.isArray(results) || results.length === 0) return null;
            const qKey = stationMatchKey(query);
            const qNorm = stripDiacritics(query).trim();
            return results.find(r => r.matchKey === qKey || stripDiacritics(r.name) === qNorm)
                || results.find(r => stripDiacritics(r.name) === `${qNorm} hlavni nadrazi`)
                || results.find(r => stripDiacritics(r.name).startsWith(qNorm))
                || results[0];
        }

        async function fetchFromSZ(szKey, signal) {
            const proxyBase = getActiveProxyUrl();
            if (!proxyBase) {
                throw new Error('Není nastavena CORS proxy pro Správu železnic.');
            }
            const arrParam = state.boardMode === 'arr' ? '&Arr=1' : '';
            const targetUrl = `https://provoz.spravazeleznic.cz/tabule/Pages/StationTable.aspx?Key=${encodeURIComponent(szKey)}${arrParam}`;
            const sep = proxyBase.includes('?') ? '' : '?url=';
            const fetchUrl = `${proxyBase}${sep}${encodeURIComponent(targetUrl)}`;

            const html = await fetchWithSignal(fetchUrl, 15000, signal, false, { cache: 'no-store' });
            return parseSzHtml(html, szKey, state.boardMode);
        }

        function parseSzHtml(html, szKey, mode = 'dep') {
            const doc = new DOMParser().parseFromString(html, 'text/html');
            const titleEl = doc.querySelector('[id$="_LStationName"], #lblStationName, .station-name, title');
            let stationName = cleanHeaderStationName(titleEl ? titleEl.textContent : `Stanice SŽ #${szKey}`);
            stationName = stationName
                .replace(/\s*\((?:odjezdy|příjezdy)\)\s*/gi, '')
                .replace(/\s*[-–|]\s*(TABULE|Správa železnic).*$/i, '')
                .replace(/^(?:Odjezdy|Příjezdy)\s*[-–:]\s*/i, '')
                .trim() || `Stanice SŽ #${szKey}`;

            // Dynamické zjištění indexů sloupců z hlavičky (funguje pro Odjezdy i Příjezdy)
            let headerCells = Array.from(doc.querySelectorAll('table thead th'));
            if (headerCells.length === 0) {
                headerCells = Array.from(doc.querySelectorAll('tr[id*="HeadersRow"] td, tr.dxgvHeader td, table tr:first-child th'));
            }
            const headerTexts = headerCells.map(th => stripDiacritics(th.textContent.replace(/\s+/g, ' ').trim()));

            const findCol = (pred, fallback) => {
                const idx = headerTexts.findIndex(pred);
                return idx >= 0 ? idx : fallback;
            };

            const colTime = findCol(t => t === 'pravidelny' || t === 'cas', 0);
            const colPred = findCol(t => t === 'aktualni', 1);
            const colTrain = findCol(t => t === 'vlak', 3);
            const colLine = findCol(t => t === 'linka', 4);
            const colDest = findCol(t => !t.includes('/') && (t === 'cil' || t.includes('vychozi') || t.includes('odkud') || t.includes('ze smeru') || t === 'z'), 6);
            const hasHeaders = headerTexts.length > 0;
            let colVia = findCol((t, idx) => idx !== colDest && idx !== colLine && idx !== colTrain && !t.includes('/') && (t === 'pres' || t.includes('pres')), -1);
            if (colVia < 0) {
                colVia = findCol((t, idx) => idx !== colDest && idx !== colLine && idx !== colTrain && !t.includes('/') && (t === 'smer' || t.includes('smer jizdy')), hasHeaders ? -1 : 7);
            }
            const colPlat = findCol(t => t.includes('nastupiste') || t.includes('kolej'), -1);

            let allRows = Array.from(doc.querySelectorAll('tr[id*="DXDataRow"]'));
            if (allRows.length === 0) {
                allRows = Array.from(doc.querySelectorAll('table tr'));
            }

            const departures = [];
            const now = new Date();
            const originMatchKey = stationMatchKey(stationName);

            for (const tr of allRows) {
                // Informační řádek (výluka, přímé vozy) patří k předchozímu vlaku
                if (tr.classList.contains('tableTextRow')) {
                    const noteText = tr.querySelector('td')?.textContent.replace(/\s+/g, ' ').trim() || '';
                    if (noteText && departures.length > 0) {
                        const prev = departures[departures.length - 1];
                        prev.notes = prev.notes ? `${prev.notes} • ${noteText}` : noteText;
                    }
                    continue;
                }

                const cells = Array.from(tr.querySelectorAll('td'));
                if (cells.length < 6) continue;

                const timeCell = cells[colTime] || cells[0];
                const timeText = timeCell ? timeCell.textContent.replace(/\s+/g, ' ').trim() : '';
                const timeMatch = timeText.match(/^(\d{1,2}):(\d{2})$/);
                if (!timeMatch) continue;

                const hour = timeMatch[1].padStart(2, '0');
                const minute = timeMatch[2].padStart(2, '0');

                // Aktuální čas nebo zpoždění (odolné vůči "10:15", "cca 10:15", "+12 min", "Odřeknut")
                let delayMin = 0;
                let delayLabel = '';
                let predictText = cells[colPred] ? cells[colPred].textContent.replace(/\s+/g, ' ').trim() : '';
                if (!predictText) {
                    const altPred = tr.querySelector('td[id$="_1"] div, td[id$="_2"] .Red');
                    predictText = altPred ? altPred.textContent.replace(/\s+/g, ' ').trim() : '';
                }
                if (predictText) {
                    if (/od[řr]ek|zru[šs]|cancel/i.test(predictText)) {
                        delayLabel = 'ZRUŠ';
                    } else {
                        const predTime = predictText.match(/(\d{1,2}):(\d{2})/);
                        const predPlus = predictText.match(/\+\s*(\d{1,3})/);
                        const predMin = predictText.match(/(\d{1,3})\s*min/i);
                        if (predTime) {
                            const schedMin = parseInt(hour, 10) * 60 + parseInt(minute, 10);
                            const actMin = parseInt(predTime[1], 10) * 60 + parseInt(predTime[2], 10);
                            let diff = actMin - schedMin;
                            if (diff < -720) diff += 1440;
                            if (diff > 0 && diff < 360) delayMin = diff;
                        } else if (predPlus) {
                            delayMin = parseInt(predPlus[1], 10) || 0;
                        } else if (predMin) {
                            delayMin = parseInt(predMin[1], 10) || 0;
                        }
                    }
                }
                if (!delayLabel && delayMin > 0) delayLabel = `+${delayMin}`;

                // Vlak + dopravce
                const trainCell = cells[colTrain];
                const trainDivs = trainCell ? Array.from(trainCell.querySelectorAll('div')) : [];
                const trainNumber = (trainDivs[0] ? trainDivs[0].textContent : (trainCell ? trainCell.textContent : ''))
                    .replace(/\s+/g, ' ').trim();
                const operator = trainDivs[1] ? trainDivs[1].textContent.replace(/\s+/g, ' ').trim() : '';
                const typeMatch = trainNumber.match(/^(Os|Sp|Rx|RE|RB|RJET|R|Ex|IC|EC|SC|rj|RJ|EN|nj|NJ|LE|TLX|TL|BUS|NAD|Aut|S)(?=\s|$|\d)/i);
                const type = typeMatch ? normalizeTrainType(typeMatch[1]) : 'Os';

                // Linka
                const lineRaw = cells[colLine] ? cells[colLine].textContent.replace(/\s+/g, ' ').trim() : '';
                const line = (lineRaw && !/^[-–—]+$/.test(lineRaw)) ? lineRaw : '';

                // Cíl (u odjezdů) / Výchozí stanice (u příjezdů) – s pojistkou přes tccell_7 / tccell_6
                let destRaw = cells[colDest] ? cells[colDest].textContent.replace(/\s+/g, ' ').trim() : '';
                if (!destRaw) {
                    const fallbackDestCell = tr.querySelector('td[id$="_7"], td[id$="_6"]');
                    destRaw = fallbackDestCell ? fallbackDestCell.textContent.replace(/\s+/g, ' ').trim() : '';
                }
                const dest = normalizeStationName(destRaw);
                if (!dest) continue;

                // Přes (celá trasa + výběr 1 mezistanice na tabuli; u příjezdů bez sloupce Přes zůstane prázdné)
                let viaRaw = (colVia >= 0 && cells[colVia]) ? cells[colVia].textContent.replace(/\s+/g, ' ').trim() : '';
                if (!viaRaw) {
                    const dirEl = tr.querySelector('.DirectionCell');
                    viaRaw = dirEl ? dirEl.textContent.replace(/\s+/g, ' ').trim() : '';
                }
                // Pojistka: nikdy nepropustit kód linky (např. S4, S45, R20) nebo číslo vlaku do sloupce Přes
                if (viaRaw && (viaRaw === line || viaRaw === trainNumber || /^[A-Z]{1,2}\d{1,3}$/i.test(viaRaw))) {
                    viaRaw = '';
                }
                let via = '';
                let viaAll = [];
                if (viaRaw) {
                    const destMatch = stationMatchKey(dest);
                    const stops = viaRaw.split(/\s*[—–]\s*/).map(s => s.trim()).filter(Boolean);
                    viaAll = stops.filter(st => stationMatchKey(st) !== destMatch && stationMatchKey(st) !== originMatchKey);
                    const picked = viaAll[0] || '';
                    via = normalizeStationName(picked);
                }

                // Nástupiště (malé zastávky bez sloupce Nástupiště nesmí číst poslední buňku s trasou)
                const platCell = colPlat >= 0 ? cells[colPlat] : (!hasHeaders ? cells[cells.length - 1] : null);
                const platRaw = platCell ? platCell.textContent.replace(/\s+/g, ' ').trim() : '';
                const platform = normalizePlatform(platRaw);

                const numMatch = (trainNumber || '').match(/(\d{1,6})/);
                const viaAllRaw = viaRaw
                    ? viaRaw.split(/\s*[—–]\s*|\s+-\s+|\s*,\s*/).map(s => s.trim()).filter(st => st && stationMatchKey(st) !== stationMatchKey(dest) && stationMatchKey(st) !== originMatchKey)
                    : [];
                departures.push({
                    dest,
                    destRaw,
                    via,
                    viaAll: viaAllRaw.length > 0 ? viaAllRaw : viaAll,
                    fullVia: viaRaw,
                    type,
                    trainNumber: trainNumber || type,
                    trainNumOnly: numMatch ? numMatch[1] : '',
                    operator,
                    line,
                    notes: '',
                    hour,
                    minute,
                    delay: delayLabel,
                    delayMin,
                    isCancelled: delayLabel === 'ZRUŠ',
                    platform,
                    depTs: computeDepartureTimestamp(hour, minute, delayMin, now)
                });
            }

            if (departures.length === 0) {
                const label = mode === 'arr' ? 'příjezdy' : 'odjezdy';
                throw new Error(`Stanice SŽ #${szKey} nevrátila žádné ${label}.`);
            }

            return {
                provider: 'sz',
                sourceBadge: mode === 'arr' ? 'Příjezdy • SŽ' : 'Odjezdy • SŽ',
                stationName,
                departures: departures.sort((a, b) => a.depTs - b.depTs)
            };
        }

        // --- B) DYNAMICKÁ UKÁZKA CHOMUTOV (podle fotografie) ---
        function buildDemoDepartures() {
            const now = new Date();
            const baseTemplates = [
                { offset: 2,  dest: 'LUŽNÁ U RAKOVNÍKA', via: 'ŽATEC',          type: 'Os', delayMin: 0, platform: '4' },
                { offset: 4,  dest: 'VEJPRTY',           via: '',               type: 'Os', delayMin: 0, platform: '1' },
                { offset: 9,  dest: 'MOST',              via: '',               type: 'R',  delayMin: 0, platform: ''  },
                { offset: 14, dest: 'KADAŇ PŘEDMĚSTÍ',   via: 'KADAŇ',          type: 'Os', delayMin: 0, platform: '3' },
                { offset: 19, dest: 'DĚČÍN HL. N.',      via: 'ÚSTÍ N. L. HL. N.', type: 'Os', delayMin: 5, platform: '2' },
                { offset: 28, dest: 'KADAŇ PŘEDMĚSTÍ',   via: 'KADAŇ',          type: 'Os', delayMin: 0, platform: '3' },
                { offset: 35, dest: 'PLZEŇ HL. N.',      via: 'ŽATEC',          type: 'R',  delayMin: 0, platform: '1' },
                { offset: 44, dest: 'JIRKOV',            via: '',               type: 'Os', delayMin: 0, platform: '4' },
                { offset: 52, dest: 'CHEB',              via: 'KARLOVY VARY',   type: 'R',  delayMin: 0, platform: '2' },
                { offset: 64, dest: 'DĚČÍN HL. N.',      via: 'ÚSTÍ N. L. HL. N.', type: 'Os', delayMin: 0, platform: '2' }
            ];

            return baseTemplates.map(t => {
                const d = new Date(now.getTime() + t.offset * 60000);
                const hour = String(d.getHours()).padStart(2, '0');
                const minute = String(d.getMinutes()).padStart(2, '0');
                const numVal = String(6800 + t.offset * 3);
                return {
                    dest: t.dest,
                    via: t.via,
                    viaAll: t.via ? [t.via] : [],
                    fullVia: t.via ? `${t.via} — ${t.dest}` : '',
                    type: t.type,
                    trainNumber: `${t.type} ${numVal}`,
                    trainNumOnly: numVal,
                    operator: 'ČD',
                    line: t.type === 'R' ? 'R15' : 'U1',
                    notes: t.delayMin > 0 ? 'Zpoždění z důvodu křižování vlaků.' : '',
                    hour,
                    minute,
                    delay: t.delayMin > 0 ? `+${t.delayMin}` : '',
                    delayMin: t.delayMin,
                    isCancelled: false,
                    platform: t.platform,
                    depTs: d.getTime() + t.delayMin * 60000
                };
            });
        }

        /* ============================================================================
           9. HLAVNÍ ŘÍZENÍ NAČÍTÁNÍ + AUTOMATICKÉ MAZÁNÍ ODJETÝCH VLAKŮ
           ============================================================================ */
        // Přizpůsobí šířku a velikost písma cedule počtu znaků i skutečně dostupnému prostoru (bez ořezu "...")
        function syncStationSignSize(rawName) {
            const signEl = document.getElementById('szStationSign');
            const textEl = document.getElementById('szStationSignText');
            const stripEl = document.getElementById('sceneTopStrip');
            if (!signEl || !textEl) return;
            const label = String(rawName || '').trim() || 'Chomutov';
            textEl.textContent = label;
            const len = Array.from(label).length;
            let scale = len > 18 ? Math.max(0.62, 1 - (len - 18) * 0.020) : 1;
            signEl.style.setProperty('--sign-scale', scale.toFixed(3));

            // Dynamická korekce podle reálné šířky okna, aby se dlouhé názvy nikdy neořízly trojtečkou
            if (stripEl) {
                const stripW = stripEl.clientWidth;
                if (stripW > 0) {
                    const isThreeCol = window.innerWidth >= 721;
                    let availW = stripW - 12;
                    if (isThreeCol) {
                        const clockEl = document.getElementById('clockAssembly');
                        const clockW = clockEl ? Math.max(clockEl.offsetWidth, 100) : 150;
                        availW = Math.max(160, stripW - 2 * (clockW + 24));
                    }
                    const neededW = textEl.scrollWidth;
                    if (neededW > availW && neededW > 0) {
                        scale = Math.max(0.46, scale * ((availW - 4) / neededW));
                        signEl.style.setProperty('--sign-scale', scale.toFixed(3));
                    }
                }
            }
        }

        function openStationSignSearch() {
            const signEl = document.getElementById('szStationSign');
            const input = document.getElementById('stationSignInput');
            if (!signEl || !input || signEl.classList.contains('is-editing')) return;
            signEl.classList.add('is-editing');
            input.value = state.stationQuery || '';
            syncStationSignSize(input.value || input.placeholder);
            input.focus();
            input.select();
        }

        function closeStationSignSearch(restore = true) {
            const signEl = document.getElementById('szStationSign');
            const box = document.getElementById('stationSignSuggestions');
            if (box) box.classList.remove('open');
            if (!signEl) return;
            signEl.classList.remove('is-editing');
            if (restore) syncStationSignSize(state.stationQuery);
        }

        function setStatusUI(pillType, pillText, stationTitle, diagMsg, isError = false) {
            const pill = document.getElementById('statusPill');
            pill.className = `status-pill ${pillType}`;
            document.getElementById('statusPillText').textContent = pillText;
            const warning = document.getElementById('dataWarning');
            if (pillType === 'stale' || (pillType === 'loading' && state.liveBoardStale)) {
                warning.textContent = `Živá data nejsou aktuální. Poslední aktualizace: ${new Date(state.liveBoardMeta.updatedAt).toLocaleString('cs-CZ')}.`;
                warning.hidden = false;
            } else if (pillType === 'error') {
                warning.textContent = 'Živá data nejsou dostupná. Pro tuto stanici nejsou uložené spoje.';
                warning.hidden = false;
            } else {
                warning.hidden = true;
            }
            if (stationTitle) {
                const signEl = document.getElementById('szStationSign');
                if (!signEl || !signEl.classList.contains('is-editing')) {
                    syncStationSignSize(stationTitle);
                }
            }
            const diag = document.getElementById('diagLine');
            if (diag && diagMsg) {
                diag.textContent = diagMsg;
                diag.classList.toggle('is-error', isError);
            }
        }

        function isLiveBoardForStation(key, query, mode) {
            const meta = state.liveBoardMeta;
            if (!meta || meta.mode !== mode) return false;
            if (key) return meta.szKey === String(key);
            return stationMatchKey(meta.stationName) === stationMatchKey(query);
        }

        function clearLiveBoard() {
            state.departuresQueue = [];
            state.liveBoardMeta = null;
            state.liveBoardStale = false;
            renderQueueToBoard(getEffectiveQueue());
            document.getElementById('lastUpdatedText').textContent = 'Živá data pro tuto stanici zatím nejsou k dispozici.';
        }

        function restoreCachedLiveBoard(key, mode) {
            try {
                const raw = localStorage.getItem(LIVE_BOARD_CACHE_KEY);
                if (!raw) return false;
                const cached = JSON.parse(raw);
                if (!cached
                    || cached.szKey !== String(key)
                    || cached.mode !== mode
                    || !Number.isFinite(cached.updatedAt)
                    || cached.updatedAt > Date.now()
                    || Date.now() - cached.updatedAt > LIVE_BOARD_CACHE_MAX_AGE_MS
                    || !Array.isArray(cached.departures)) {
                    return false;
                }

                state.departuresQueue = cached.departures.filter(item =>
                    item && Number.isFinite(item.depTs) && item.depTs >= Date.now() - 15000
                );
                state.liveBoardMeta = {
                    szKey: String(key),
                    mode,
                    stationName: String(cached.stationName || state.stationQuery),
                    updatedAt: cached.updatedAt
                };
                state.liveBoardStale = true;
                renderQueueToBoard(getEffectiveQueue());
                markStale(cached.updatedAt);
                setStatusUI('stale', 'Živá data nedostupná • Zastaralá', state.liveBoardMeta.stationName,
                    'Zobrazuji uložená data, ověřuji dostupnost živých dat.', true);
                return true;
            } catch {
                return false;
            }
        }

        function cacheLiveBoard(key, mode, stationName, departures, updatedAt) {
            state.liveBoardMeta = {
                szKey: String(key),
                mode,
                stationName,
                updatedAt
            };
            try {
                localStorage.setItem(LIVE_BOARD_CACHE_KEY, JSON.stringify({
                    ...state.liveBoardMeta,
                    departures
                }));
            } catch {}
        }

        function markStale(updatedAt) {
            state.countdown = REFRESH_INTERVAL_SEC;
            document.getElementById('countdownText').textContent = String(state.countdown);
            document.getElementById('lastUpdatedText').textContent =
                `Poslední živá data: ${new Date(updatedAt).toLocaleString('cs-CZ')} (zastaralá)`;
        }

        // Odpočet se počítá z časové značky (odolné vůči pozastaveným časovačům);
        // po chybách se interval exponenciálně prodlužuje (max. 10 min).
        function scheduleNextRefresh() {
            const sec = Math.min(REFRESH_INTERVAL_SEC * 2 ** Math.min(state.failStreak, 4), 600);
            state.nextRefreshAt = Date.now() + sec * 1000;
            state.countdown = sec;
            const el = document.getElementById('countdownText');
            if (el) el.textContent = String(sec);
        }

        async function loadDepartures(isBackground = false) {
            if (state.activeController) {
                state.activeController.abort();
            }
            const ctrl = new AbortController();
            state.activeController = ctrl;
            const signal = ctrl.signal;

            const query = state.stationQuery.trim() || 'Chomutov';

            if (state.source === 'demo') {
                state.liveBoardMeta = null;
                state.liveBoardStale = false;
                state.departuresQueue = buildDemoDepartures();
                renderQueueToBoard(getEffectiveQueue());
                setStatusUI('demo', 'Ukázka • Chomutov', 'Chomutov', 'Zobrazena dynamická ukázka podle chomutovské fotografie.');
                markUpdated();
                return;
            }

            let key = state.szKey;
            const mode = state.boardMode;
            if (!isLiveBoardForStation(key, query, mode)) {
                clearLiveBoard();
            }

            if (!isBackground) {
                setStatusUI('loading', 'Načítám...', query, `Načítám odjezdy pro stanici "${query}"...`);
            }

            try {
                const activeProxy = getActiveProxyUrl();
                if (!activeProxy) {
                    throw new Error('Nastavte adresu své CORS proxy v Pokročilém nastavení nebo v DEFAULT_PROXY_URL.');
                }

                // Získá Key z paměti nebo přes proxy (?search=...)
                if (!key) {
                    const cached = findRememberedSzStation(query);
                    if (cached) {
                        key = cached.key;
                        state.szKey = key;
                    } else {
                        const found = await searchSzStationViaProxy(query, signal);
                        if (found.length === 0) {
                            throw new Error(`Stanice "${query}" nebyla na Správě železnic nalezena.`);
                        }
                        const best = pickBestSzMatch(query, found);
                        if (best) {
                            rememberSzStation(best.name, best.key);
                            key = best.key;
                            state.szKey = key;
                        }
                    }
                }

                if (!key) {
                    throw new Error(`Pro stanici "${query}" se nepodařilo zjistit kód SŽ (Key).`);
                }

                if (!isLiveBoardForStation(key, query, mode)) {
                    if (!restoreCachedLiveBoard(key, mode)) clearLiveBoard();
                }

                const result = await fetchFromSZ(key, signal);
                if (signal.aborted) return;

                rememberSzStation(result.stationName, state.szKey);
                state.stationQuery = result.stationName;
                syncStationSignSize(result.stationName);
                saveSettings();

                const cutoff = Date.now() - 15000;
                const liveList = result.departures.filter(d => d.depTs >= cutoff);
                HisRailwayAnnouncer.evaluateBoardTriggers(liveList, state.boardMode === 'arr', isBackground);
                state.departuresQueue = liveList;
                state.liveBoardStale = false;
                renderQueueToBoard(getEffectiveQueue());

                const diagText = `${result.sourceBadge} • Načteno ${state.departuresQueue.length} nejbližších vlakových odjezdů.`;
                setStatusUI('live', result.sourceBadge, result.stationName, diagText, false);
                cacheLiveBoard(key, mode, result.stationName, liveList, Date.now());
                markUpdated();
            } catch (err) {
                if (err.name === 'AbortError') return;
                state.failStreak++;
                scheduleNextRefresh();
                if (!isLiveBoardForStation(key, query, mode) && key) {
                    restoreCachedLiveBoard(key, mode);
                }
                if (isLiveBoardForStation(key, query, mode)) {
                    const meta = state.liveBoardMeta;
                    state.liveBoardStale = true;
                    setStatusUI(
                        'stale',
                        'Živá data nedostupná • Zastaralá',
                        meta.stationName,
                        `Zobrazuji poslední známá data z ${new Date(meta.updatedAt).toLocaleString('cs-CZ')}. Chyba zdroje: ${err.message}`,
                        true
                    );
                    markStale(meta.updatedAt);
                } else {
                    clearLiveBoard();
                    setStatusUI(
                        'error',
                        'Živá data nedostupná',
                        query,
                        `Pro stanici „${query}“ nejsou k dispozici uložené živé spoje. Chyba zdroje: ${err.message}`,
                        true
                    );
                }
            }
        }

        function markUpdated() {
            state.failStreak = 0;
            scheduleNextRefresh();
            const now = new Date();
            document.getElementById('lastUpdatedText').textContent =
                `Poslední aktualizace: ${now.toLocaleTimeString('cs-CZ')}`;
        }

        // Každosekundová kontrola skutečně odjetých vlaků (plánovaný čas + zpoždění + 15 s)
        function pruneDepartedTrains() {
            if (state.departuresQueue.length === 0) return;
            const cutoff = Date.now() - 15000;
            const beforeLen = state.departuresQueue.length;
            const filtered = state.departuresQueue.filter(item => item.depTs >= cutoff);
            if (filtered.length !== beforeLen) {
                state.departuresQueue = filtered;
                renderQueueToBoard(getEffectiveQueue());
            }
        }

        /* ============================================================================
           10. CHYTRÉ VYHLEDÁVÁNÍ, NAŠEPTÁVAČ A RYCHLÝ VÝBĚR
           ============================================================================ */
        let suggestSeqToken = 0;
        let suggestController = null;

        async function showSuggestions(query) {
            const box = document.getElementById('stationSignSuggestions');
            const trimmed = query.trim();
            if (suggestController) {
                suggestController.abort();
                suggestController = null;
            }
            const reqToken = ++suggestSeqToken;

            if (trimmed.length < 2 || extractSzKeyFromInput(trimmed)) {
                box.classList.remove('open');
                return;
            }

            const qNorm = stripDiacritics(trimmed);
            const items = [];

            // 1) Nejprve uložené stanice z paměti SŽ
            state.szMemory
                .filter(s => stripDiacritics(s.name).includes(qNorm))
                .slice(0, 5)
                .forEach(s => items.push({ name: s.name, szKey: s.key, badge: `SŽ #${s.key}`, isSz: true }));

            // 2) Živé vyhledání stanic SŽ přes proxy (?search=...) s ochranou proti souběhu
            if (getActiveProxyUrl()) {
                const ctrl = new AbortController();
                suggestController = ctrl;
                try {
                    const szFound = await searchSzStationViaProxy(trimmed, ctrl.signal);
                    if (reqToken !== suggestSeqToken) return;
                    for (const s of szFound.slice(0, 10)) {
                        if (!items.some(it => it.szKey === s.key || stationMatchKey(it.name) === s.matchKey)) {
                            items.push({ name: s.name, szKey: s.key, badge: `SŽ #${s.key}`, isSz: true });
                        }
                    }
                } catch (err) {
                    if (err && err.name === 'AbortError') return;
                } finally {
                    if (suggestController === ctrl) suggestController = null;
                }
            }
            if (reqToken !== suggestSeqToken) return;

            // Upřednostnit přesnou shodu a "hlavní nádraží" na začátku seznamu
            items.sort((a, b) => {
                const na = stripDiacritics(a.name), nb = stripDiacritics(b.name);
                const rank = (n) => {
                    if (n === qNorm) return 0;
                    if (n === `${qNorm} hlavni nadrazi`) return 1;
                    if (n.includes('hlavni nadrazi') && n.startsWith(qNorm)) return 2;
                    if (n.startsWith(qNorm)) return 3;
                    return 4;
                };
                return rank(na) - rank(nb) || a.name.length - b.name.length;
            });

            if (items.length === 0) {
                box.classList.remove('open');
                return;
            }

            box.innerHTML = items.map((it, idx) => `
                <button type="button" class="suggestion-item" data-idx="${idx}">
                    <span>${escapeHtml(it.name)}</span>
                    <span class="suggestion-badge ${it.isSz ? 'is-sz' : ''}">${escapeHtml(it.badge)}</span>
                </button>
            `).join('');

            box.querySelectorAll('.suggestion-item').forEach((btn, idx) => {
                const pick = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const picked = items[idx];
                    closeStationSignSearch(false);
                    selectStation(picked.name, picked.szKey);
                };
                btn.addEventListener('mousedown', pick);
                btn.addEventListener('click', pick);
            });

            box.classList.add('open');
        }

        function selectStation(name, szKey = '') {
            const remembered = !szKey ? findRememberedSzStation(name) : null;
            state.stationQuery = name;
            state.szKey = szKey || (remembered ? remembered.key : '');
            closeStationSignSearch(false);
            syncStationSignSize(name);
            if (state.source === 'demo') {
                state.source = 'sz';
                document.getElementById('sourceSelect').value = 'sz';
            }
            HisRailwayAnnouncer.resetSession();
            highlightActiveChip(name, state.szKey);
            saveSettings();
            loadDepartures(false);
        }

        function handleSmartSearchSubmit() {
            const input = document.getElementById('stationSignInput');
            const raw = (input ? input.value : '').trim();
            closeStationSignSearch(false);
            if (!raw) {
                syncStationSignSize(state.stationQuery);
                return;
            }

            const extractedKey = extractSzKeyFromInput(raw);
            if (extractedKey) {
                state.szKey = extractedKey;
                const existing = state.szMemory.find(s => s.key === extractedKey);
                state.stationQuery = existing ? existing.name : `Stanice SŽ #${extractedKey}`;
                if (state.source === 'demo') {
                    state.source = 'sz';
                    document.getElementById('sourceSelect').value = 'sz';
                }
                highlightActiveChip(state.stationQuery, extractedKey);
                saveSettings();
                loadDepartures(false);
                return;
            }

            selectStation(raw, '');
        }

        function renderQuickChips() {
            const container = document.getElementById('quickStations');
            if (!container) return;

            state.szMemory.forEach(st => {
                const existing = Array.from(container.querySelectorAll('.chip')).find(c =>
                    stationMatchKey(c.getAttribute('data-name')) === st.matchKey || c.getAttribute('data-sz') === st.key
                );
                if (existing) {
                    existing.setAttribute('data-sz', st.key);
                } else {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'chip';
                    btn.setAttribute('data-name', st.name);
                    btn.setAttribute('data-sz', st.key);
                    btn.textContent = st.name;
                    container.appendChild(btn);
                    bindChip(btn);
                }
            });
            highlightActiveChip(state.stationQuery, state.szKey);
        }

        function bindChip(chip) {
            if (chip.dataset.bound === '1') return;
            chip.dataset.bound = '1';
            chip.addEventListener('click', () => {
                selectStation(chip.getAttribute('data-name'), chip.getAttribute('data-sz') || '');
            });
        }

        function highlightActiveChip(name, szKey) {
            const mk = stationMatchKey(name);
            document.querySelectorAll('.chip').forEach(c => {
                const match = (szKey && c.getAttribute('data-sz') === szKey) || stationMatchKey(c.getAttribute('data-name')) === mk;
                c.classList.toggle('active', match);
            });
        }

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

            const gestureEvents = ['pointerdown', 'touchstart', 'mousedown', 'click', 'keydown'];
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

            const testPhase = (phase, isArrOverride = null) => {
                const first = getEffectiveQueue()[0];
                if (!first) return;
                const isArr = isArrOverride !== null ? isArrOverride : (state.boardMode === 'arr');
                HisRailwayAnnouncer.enqueueAnnouncement(first, phase, isArr, true);
            };
            document.getElementById('btnHisTestReady')?.addEventListener('click', () => testPhase('boarding_ready', false));
            document.getElementById('btnHisTestCall')?.addEventListener('click', () => testPhase('boarding_call', false));
            document.getElementById('btnHisTestClose')?.addEventListener('click', () => testPhase('boarding_close', false));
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
    })();
