'use strict';

// === SEM DOPLŇTE ADRESU SVÉ CORS PROXY ===
const DEFAULT_PROXY_URL = "https://sz-proxy.tomjavorik.workers.dev/?url=";
// Záložní veřejné proxy pro stahování HTML ze SŽ (použijí se, když hlavní proxy selže).
const FALLBACK_PROXY_URLS = ["https://api.allorigins.win/raw?url="];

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
