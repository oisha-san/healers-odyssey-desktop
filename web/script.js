

// Wrap entire script in a DOMContentLoaded listener
document.addEventListener('DOMContentLoaded', () => {

    // ========================================
    // ===== Global Variables & State =====
    // ========================================
    let xp = 0;
    let level = 1;
    let achievements = [];
    let studied = {};
    let totalQuestions = 0;
    let ankiCards = 0;   // Anki cards synced via AnkiConnect (kept separate from questions)
    let totalReviewsCompleted = 0;
    let questLog = [];
    let dailyStreak = 0;
    let longestStreak = 0;
    let lastStudyDate = null;
    let lastStudyBurstDate = null;
    let skillPoints = 0;
    let skills = {
        xpBoost: 0,
        reviewMastery: 0,
        acceleratedRecall: 0,
        studyBurst: 0,
        efficientLearner: 0,
        focusMastery: 0,
        quizInsight: 0
    };
    let totalSkillLevelsPurchased = 0;
    let masteredSpecialtyCount = 0;
    let currentTheme = 'dark';
    let notificationTimeout = null;
    let synth = null;
    let achievementSynth = null;
    let errorSynth = null;
    let skillSynth = null;

    // Achievement tracking state
    let totalDailyTasksCompleted = 0;
    let dailyActivityFlags = { questionsAnswered: false, topicsStudied: false, reviewDone: false };
    const dailyActivityDate = { date: null };

    // === Feature: Activity Heatmap ===
    let studyHeatmap = {}; // { "YYYY-MM-DD": { topics, questions, reviews } }
    let heatmapYear = new Date().getFullYear();

    // === Feature: Hot Streak Combo ===
    let comboCount = 0;
    let comboTimerId = null;
    const COMBO_TIMEOUT_MS = 4 * 60 * 1000; // 4 minutes to keep combo alive
    const COMBO_TIERS = [
        { min: 3,  label: '🔥 x1.5 Combo!',  mult: 1.5 },
        { min: 7,  label: '⚡ x2.0 Hot!',    mult: 2.0 },
        { min: 15, label: '💥 x3.0 ON FIRE!', mult: 3.0 },
    ];

    // === Feature: Clinical Case of the Day ===
    let lastCaseBonusDate = null;
    let dailyCaseKey = null; // "SpecialtyName||DiseaseName"

    // === Feature: Focus Timer ===
    let focusTimerActive = false;
    let focusTimerPaused = false;
    let focusTimerInterval = null;
    let focusTimerSecondsLeft = 25 * 60;
    let totalStudyMinutes = 0;
    let focusSessionsCompleted = 0;

    // Study Plan state
    let studyPlan = null; // { totalSessions, sessionsLeft, isBreak, sessionsDone }
    let BREAK_DURATION_SECS = 5 * 60; // 5-minute break

    // === Feature: Cloud Sync ===
    let cloudApiKey = '';
    let cloudBinId = '';
    const CLOUD_SAVE_KEY = 'healersOdysseyCloud'; // Stores JSONBin credentials only (not game data)

    // === Feature: Prestige System ===
    let prestigeLevel = 0;
    let totalPrestigeXPMultiplier = 1.0;
    const PRESTIGE_XP_BONUS = 0.15;
    const MAX_PRESTIGE = 5;
    const PRESTIGE_BADGES = ['', '✦', '✦✦', '✦✦✦', '⚜', '👑'];
    const PRESTIGE_NAMES  = ['', 'Initiate', 'Adept', 'Veteran', 'Elite', 'Legend'];

    // === Feature: Earned Titles ===
    let activeTitle = '';
    const TITLE_DEFINITIONS = [
        // Ordered best-first — first match wins
        // ── Prestige titles ──────────────────────────────────────────
        { check: () => prestigeLevel >= 5,                           title: '👑 Immortal Physician'       },
        { check: () => prestigeLevel >= 3,                           title: '⚜ Veteran of Medicine'       },
        { check: () => prestigeLevel >= 1,                           title: '✦ The Reborn'                },
        // ── Mastery titles ───────────────────────────────────────────
        { check: () => masteredSpecialtyCount >= 38,                 title: '🌌 The Complete Physician'   },
        { check: () => masteredSpecialtyCount >= 25,                 title: '🌟 Polymath of Medicine'     },
        { check: () => masteredSpecialtyCount >= 15,                 title: '⭐ Board-Certified Specialist'},
        { check: () => masteredSpecialtyCount >= 5,                  title: '📚 Clinical Scholar'         },
        // ── Combination achievement titles ───────────────────────────
        { check: () => achievements.includes('Surgical Suite Star'), title: '🔪 The Surgeon'             },
        { check: () => achievements.includes('Foundational Five'),   title: '🏛️ Foundation Builder'      },
        { check: () => achievements.includes('Organ System Savant'), title: '⚙️ Systems Physician'        },
        { check: () => achievements.includes('Infection Fighter'),   title: '🛡️ Infection Specialist'     },
        { check: () => achievements.includes('Mind & Body Master'),  title: '🧘 The Holistic Healer'      },
        // ── Streak titles ────────────────────────────────────────────
        { check: () => dailyStreak >= 365,                           title: '🔥 The Relentless'           },
        { check: () => dailyStreak >= 100,                           title: '🔥 The Consistent'           },
        { check: () => dailyStreak >= 30,                            title: '🔥 The Dedicated'            },
        // ── Volume titles ────────────────────────────────────────────
        { check: () => focusSessionsCompleted >= 100,                title: '⏱ The Deep Worker'          },
        { check: () => totalQuestions >= 10000,                      title: '🎯 The Question Master'      },
        { check: () => totalReviewsCompleted >= 1000,                title: '🔗 The Iron Scholar'         },
        // ── Level titles ─────────────────────────────────────────────
        { check: () => level >= 102,                                 title: '🌠 The Transcendent'         },
        { check: () => level >= 85,                                  title: '🐉 The Mythical'             },
        { check: () => level >= 75,                                  title: '🏆 The Elite'                },
        { check: () => level >= 60,                                  title: '🏅 Senior Physician'         },
        { check: () => level >= 50,                                  title: '⚕️ Attending Physician'      },
        { check: () => level >= 40,                                  title: '🩺 Resident Physician'       },
        { check: () => level >= 30,                                  title: '🧑‍⚕️ Junior Resident'        },
        { check: () => level >= 20,                                  title: '📋 Medical Intern'           },
        { check: () => level >= 10,                                  title: '🎓 Medical Student'          },
        { check: () => true,                                         title: '⚕️ Healer in Training'       },
    ];

    // === Feature: Personal Records ===
    let personalRecords = {
        mostTopicsInOneDay: 0,
        mostQuestionsInOneDay: 0,
        mostXPInOneDay: 0,
        fastestLevelUp: null, // timestamp of fastest level
    };
    let todayRecordTracking = { topics: 0, questions: 0, xp: 0, date: null };

    // === Feature: USMLE Quiz ===
    let quizInProgress = false;

    // === Feature: Quiz Performance History ===
    let questionStats = {}; // { questionId: {seen, correct, streak, open, lastDate} }
    let quizHistory = {}; // { "SpecName||Disease": { attempts, correct, lastQuizDate } }

    // === Feature: Boss Battles ===
    let bossBattleResults = {}; // { "boss_20": { beaten: true/false, score: 3, date: "..." }, ... }

    // === Feature: Custom Topics ===
    let customTopics = {}; // { "SpecName": ["My Topic 1", ...] }

    // === Feature: Study Planner ===
    let studyPlanGenerated = null; // { weekOf, plan: [{day, specialty, topics}] }
    let lastPlanGeneratedDate = null;

    // === Music Playlist ===
    let currentTrackIndex = 0;
    let shuffleMode = false;
    let repeatMode = false; // 'none' | 'one' | 'all' — using bool for repeat-one as the more useful mode
    let repeatOneMode = false;
    let shuffledOrder = [];

    // ═══════════════════════════════════════════════════════════════
    // ===== MUSIC PLAYLIST — RPG / Lo-Fi Study Ambience ==========
    // ═══════════════════════════════════════════════════════════════
    // Scott Buckley — CC BY 4.0 — www.scottbuckley.com.au
    // Kevin MacLeod — CC BY 3.0 — incompetech.com
    //
    // All Kevin MacLeod filenames verified against the incompetech
    // royalty-free catalogue. If any track fails the player auto-skips.
    const PLAYLIST = [

        // ── SCOTT BUCKLEY ── orchestral ambient / cinematic lo-fi ────────────────
        { name: 'Echoes Of Home',       emoji: '🏡', url: 'https://www.scottbuckley.com.au/library/wp-content/uploads/2025/05/EchoesOfHome.mp3',       credit: 'Scott Buckley' },
        { name: 'Undertow',             emoji: '🌊', url: 'https://www.scottbuckley.com.au/library/wp-content/uploads/2019/12/sb_undertow.mp3',         credit: 'Scott Buckley' },
        { name: 'I Walk With Ghosts',   emoji: '👻', url: 'https://www.scottbuckley.com.au/library/wp-content/uploads/2021/04/sb_iwalkwithghosts.mp3',  credit: 'Scott Buckley' },
        { name: 'Horizons',             emoji: '🌅', url: 'https://www.scottbuckley.com.au/library/wp-content/uploads/2020/02/sb_horizons.mp3',         credit: 'Scott Buckley' },
        { name: 'Penumbra',             emoji: '🌑', url: 'https://www.scottbuckley.com.au/library/wp-content/uploads/2025/07/Penumbra.mp3',            credit: 'Scott Buckley' },
        { name: 'Amberlight',           emoji: '🕯️', url: 'https://www.scottbuckley.com.au/library/wp-content/uploads/2025/03/Amberlight.mp3',         credit: 'Scott Buckley' },
        { name: 'Legionnaire',          emoji: '⚔️', url: 'https://www.scottbuckley.com.au/library/wp-content/uploads/2022/04/sb_legionnaire2022.mp3', credit: 'Scott Buckley' },
        { name: 'Incredulity',          emoji: '🌧️', url: 'https://www.scottbuckley.com.au/library/wp-content/uploads/2025/04/Incredulity.mp3',        credit: 'Scott Buckley' },
        { name: 'In Dreams',            emoji: '💤', url: 'https://www.scottbuckley.com.au/library/wp-content/uploads/2019/09/sb_indreams.mp3',         credit: 'Scott Buckley' },
        { name: 'Atlas',                emoji: '🗺️', url: 'https://www.scottbuckley.com.au/library/wp-content/uploads/2021/02/sb_atlas.mp3',            credit: 'Scott Buckley' },
        { name: 'Meridian',             emoji: '🧭', url: 'https://www.scottbuckley.com.au/library/wp-content/uploads/2020/07/sb_meridian.mp3',         credit: 'Scott Buckley' },
        { name: 'Earthbound',           emoji: '🌍', url: 'https://www.scottbuckley.com.au/library/wp-content/uploads/2021/11/sb_earthbound.mp3',       credit: 'Scott Buckley' },

        // ── KEVIN MACLEOD ── CC BY 3.0 ── filenames verified ─────────────────────
        // Study / focus / ambient
        { name: 'Deliberate Thought',   emoji: '💭', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Deliberate%20Thought.mp3',        credit: 'Kevin MacLeod' },
        { name: 'Slow Burn',            emoji: '🕯️', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Slow%20Burn.mp3',                 credit: 'Kevin MacLeod' },
        { name: 'Long Road Ahead',      emoji: '🛤️', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Long%20Road%20Ahead.mp3',         credit: 'Kevin MacLeod' },
        { name: 'Lost Frontier',        emoji: '🌄', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Lost%20Frontier.mp3',              credit: 'Kevin MacLeod' },
        { name: 'Beauty Flow',          emoji: '💫', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Beauty%20Flow.mp3',                credit: 'Kevin MacLeod' },
        { name: 'Gymnopedie No 1',      emoji: '🎹', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Gymnopedie%20No%201.mp3',         credit: 'Kevin MacLeod' },
        { name: 'Porch Swing Days',     emoji: '🌻', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Porch%20Swing%20Days.mp3',        credit: 'Kevin MacLeod' },
        { name: 'Touching Moments',     emoji: '🌙', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Touching%20Moments%203.mp3',      credit: 'Kevin MacLeod' },
        { name: 'Bittersweet',          emoji: '🍂', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Bittersweet.mp3',                  credit: 'Kevin MacLeod' },
        { name: 'Impact Andante',       emoji: '🎻', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Impact%20Andante.mp3',             credit: 'Kevin MacLeod' },
        { name: 'Wholesome',            emoji: '🌻', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Wholesome.mp3',                    credit: 'Kevin MacLeod' },
        { name: 'Lasting Hope',         emoji: '🌟', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Lasting%20Hope.mp3',               credit: 'Kevin MacLeod' },
        { name: 'Rains Will Fall',      emoji: '🌦️', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Rains%20Will%20Fall.mp3',          credit: 'Kevin MacLeod' },
        { name: 'Autumn Day',           emoji: '🍁', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Autumn%20Day.mp3',                 credit: 'Kevin MacLeod' },
        { name: 'In a Heartbeat',       emoji: '❤️', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/In%20a%20Heartbeat.mp3',          credit: 'Kevin MacLeod' },
        // Mystery / cinematic
        { name: 'Investigations',       emoji: '🔍', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Investigations.mp3',               credit: 'Kevin MacLeod' },
        { name: 'Hidden Agenda',        emoji: '🕵️', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Hidden%20Agenda.mp3',              credit: 'Kevin MacLeod' },
        { name: 'Comfortable Mystery',  emoji: '🌙', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Comfortable%20Mystery%205ths.mp3', credit: 'Kevin MacLeod' },
        { name: 'Ghost Story',          emoji: '👁️', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Ghost%20Story.mp3',                credit: 'Kevin MacLeod' },
        { name: 'Cipher',               emoji: '🔐', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Cipher.mp3',                       credit: 'Kevin MacLeod' },
        { name: 'Sneaky Snitch',        emoji: '🎭', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Sneaky%20Snitch.mp3',              credit: 'Kevin MacLeod' },
        { name: 'Thinking Music',       emoji: '🤔', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Thinking%20Music.mp3',             credit: 'Kevin MacLeod' },
        { name: 'Dark Times',           emoji: '⛈️', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Dark%20Times.mp3',                 credit: 'Kevin MacLeod' },
        { name: 'Perspectives',         emoji: '🔭', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Perspectives.mp3',                 credit: 'Kevin MacLeod' },
        // RPG / fantasy / medieval
        { name: 'Mining by Moonlight',  emoji: '⛏️', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Mining%20by%20Moonlight.mp3',     credit: 'Kevin MacLeod' },
        { name: 'Myst on the Moor',     emoji: '🌫️', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Myst%20on%20the%20Moor.mp3',     credit: 'Kevin MacLeod' },
        { name: 'Wizardtorium',         emoji: '🧙', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Wizardtorium.mp3',                 credit: 'Kevin MacLeod' },
        { name: 'Village Consulate',    emoji: '🏘️', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Village%20Consulate.mp3',          credit: 'Kevin MacLeod' },
        { name: 'Sovereign Quarter',    emoji: '🏰', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Sovereign%20Quarter.mp3',          credit: 'Kevin MacLeod' },
        { name: 'Heartland',            emoji: '🌾', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Heartland.mp3',                    credit: 'Kevin MacLeod' },
        { name: 'Floating Cities',      emoji: '☁️', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Floating%20Cities.mp3',            credit: 'Kevin MacLeod' },
        { name: 'Call to Adventure',    emoji: '📯', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Call%20to%20Adventure.mp3',        credit: 'Kevin MacLeod' },
        { name: 'Crossing the Divide',  emoji: '🌉', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Crossing%20the%20Divide.mp3',     credit: 'Kevin MacLeod' },
        { name: 'Frost Waltz',          emoji: '❄️', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Frost%20Waltz.mp3',                credit: 'Kevin MacLeod' },
        { name: 'Rites',                emoji: '🕍', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Rites.mp3',                        credit: 'Kevin MacLeod' },
        { name: 'Peace of Mind',        emoji: '🕊️', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Peace%20of%20Mind.mp3',           credit: 'Kevin MacLeod' },
        { name: 'Virtutes Instrumenti', emoji: '🎺', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Virtutes%20Instrumenti.mp3',       credit: 'Kevin MacLeod' },
        { name: 'Five Armies',          emoji: '⚔️', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Five%20Armies.mp3',               credit: 'Kevin MacLeod' },
        { name: 'Giant Wyrm',           emoji: '🐉', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Giant%20Wyrm.mp3',                 credit: 'Kevin MacLeod' },
        { name: 'Troll March',          emoji: '🧌', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Troll%20March.mp3',                credit: 'Kevin MacLeod' },
        { name: 'District Four',        emoji: '🌃', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/District%20Four.mp3',              credit: 'Kevin MacLeod' },
        { name: 'Wandering',            emoji: '🧳', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Wandering.mp3',                    credit: 'Kevin MacLeod' },
        { name: 'The Path of the Goblin King', emoji: '👺', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/The%20Path%20of%20the%20Goblin%20King.mp3', credit: 'Kevin MacLeod' },
        { name: 'Hidden Past',          emoji: '🗝️', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Hidden%20Past.mp3',               credit: 'Kevin MacLeod' },
        { name: 'Prelude and Action',   emoji: '🎬', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Prelude%20and%20Action.mp3',      credit: 'Kevin MacLeod' },
        // Motivational / epic
        { name: 'Rising',               emoji: '📈', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Rising.mp3',                       credit: 'Kevin MacLeod' },
        { name: 'Undaunted',            emoji: '💪', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Undaunted.mp3',                    credit: 'Kevin MacLeod' },
        { name: 'With Courage',         emoji: '🛡️', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/With%20Courage.mp3',               credit: 'Kevin MacLeod' },
        { name: 'Stormfront',           emoji: '🌩️', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Stormfront.mp3',                  credit: 'Kevin MacLeod' },
        { name: 'Spell',                emoji: '✨', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Spell.mp3',                        credit: 'Kevin MacLeod' },
        { name: 'Mystic Force',         emoji: '🔮', url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Mystic%20Force.mp3',               credit: 'Kevin MacLeod' },
    ];

    // === Feature: Exam Countdown ===
    let examDate = null;
    let examName = '';

    // === Feature: Streak Freeze ===
    let streakFreezes = 0;
    let lastStreakFreezeUsedDate = null;

    // === Feature: Study Notes ===
    let studyNotes = {}; // { "SpecName|||DiseaseName": "note text" }

    // === Feature: Weekly Digest ===
    let weeklyStats = { topics: 0, questions: 0, reviews: 0, xpEarned: 0, lastResetDate: null };

    // --- Audio State Variables ---
    let sfxAudioInitialized = false; // Tracks if Tone.js context is ready for SFX
    let toneJsLoaded = typeof Tone !== 'undefined';
    let sfxSynthsReady = false;    // Tracks if SFX synths are created

    // Daily Tasks state
    let dailyTasks = [];
    let lastTasksGeneratedDate = null;

// Monthly Tasks state
let monthlyTasks = [];
let lastMonthlyTasksGeneratedDate = null; // e.g., "2023-11" (Year-Month)
let monthlyTaskProgress = {
    topicsStudiedThisMonthCount: 0,
    reviewsCompletedThisMonthCount: 0,
    questionsAnsweredThisMonthCount: 0,
    levelsGainedThisMonthCount: 0,
    solidRatingsThisMonthCount: 0,
    focusSessionsThisMonthCount: 0,
    quizSessionsThisMonthCount: 0,
    levelAtMonthStart: 0,
    shakyRatingsThisMonthCount: 0,
    specialtiesStudiedThisMonth: new Set(),
    longestStreakThisMonth: 0,
};

    // ===========================
    // ===== Constants =====
    // ===========================
    const XP_PER_QUESTION = 5;
    const XP_PER_ANKI_CARD = 1;   // Anki questions earn 1 XP (vs 5 for questions logged by hand)
    const XP_PER_DISEASE = 20;
    const XP_PER_REVIEW_BASE = 10;
    const XP_LEVEL_BASE = 2000;  // flattened curve: ~462K total to Lv102
    const XP_LEVEL_QUADRATIC_FACTOR = 50;  // linear slope: each level costs 50 more XP than previous
    const SKILL_POINTS_PER_LEVEL = 1;
    const BONUS_SP_MILESTONES = { 10: 2, 25: 3, 50: 5, 75: 7, 100: 10 };
    const XP_BOOST_PER_SKILL_POINT = 0.08;
    const REVIEW_MASTERY_XP_PER_POINT = 3;
    const ACCELERATED_RECALL_PERCENT_PER_POINT = 0.04;
    const MOMENTUM_XP_PER_STREAK_DAY = 0.005;  // per skill level: 0.5% per streak day
    const DEEP_UNDERSTANDING_XP_MULT = 0.30;    // per skill level: +30% XP for Solid ratings
    // Efficient Learner replaced by Deep Understanding — no constant needed
    const QUIZ_INSIGHT_XP_PER_POINT = 2;   // +2 XP per correct quiz answer, per skill level
    const FOCUS_MASTERY_XP_PER_POINT = 15; // +15 XP per focus session per skill level
    const REVIEW_INTERVALS_DAYS = [1, 3, 7, 14, 30, 60, 120, 180];
    const MS_PER_DAY = 24 * 60 * 60 * 1000;
    const SAVE_KEY = 'healersOdysseySave_v11'; // Main game save — all progress lives here

    // Focus Timer rewards
    const FOCUS_TIMER_BONUS_XP = 50;
    const FOCUS_TIMER_DURATION_SECS = 25 * 60;

    // Medical Quotes of the Day
    const MEDICAL_QUOTES = [
        { quote: "The good physician treats the disease; the great physician treats the patient who has the disease.", author: "William Osler" },
        { quote: "Medicine is a science of uncertainty and an art of probability.", author: "William Osler" },
        { quote: "The art of medicine consists of amusing the patient while nature cures the disease.", author: "Voltaire" },
        { quote: "Wherever the art of medicine is loved, there is also a love of humanity.", author: "Hippocrates" },
        { quote: "To study the phenomenon of disease without books is to sail an uncharted sea, while to study books without patients is not to go to sea at all.", author: "William Osler" },
        { quote: "The patient is the most important textbook in medicine.", author: "Karl von Frisch" },
        { quote: "One of the first duties of the physician is to educate the masses not to take medicine.", author: "William Osler" },
        { quote: "It is much more important to know what sort of patient has a disease than what sort of disease a patient has.", author: "William Osler" },
        { quote: "The greatest mistake in the treatment of diseases is that there are physicians for the body and physicians for the soul, although the two cannot be separated.", author: "Plato" },
        { quote: "Do not go where the path may lead, go instead where there is no path and leave a trail.", author: "Ralph Waldo Emerson" },
        { quote: "In medicine, the patient is the hero. The doctor is just the assistant.", author: "David Agus" },
        { quote: "To know is one thing; to practice is another.", author: "Hippocrates" },
        { quote: "The physician should not treat the disease but the patient who is suffering from it.", author: "Maimonides" },
        { quote: "Medicine is not only a science; it is also an art. It does not consist of compounding pills and plasters; it deals with the very processes of life.", author: "Paracelsus" },
        { quote: "First, do no harm.", author: "Hippocrates" },
        { quote: "Keep an open mind — but not so open that your brain falls out.", author: "Richard Feynman" },
        { quote: "The secret of getting ahead is getting started.", author: "Mark Twain" },
        { quote: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier" },
        { quote: "The more that you read, the more things you will know. The more that you learn, the more places you'll go.", author: "Dr. Seuss" },
        { quote: "An investment in knowledge pays the best interest.", author: "Benjamin Franklin" },
        { quote: "Knowing is not enough; we must apply. Willing is not enough; we must do.", author: "Goethe" },
        { quote: "You are what you repeatedly do. Excellence, therefore, is not an act but a habit.", author: "Aristotle" },
        { quote: "The journey of a thousand miles begins with a single step.", author: "Lao Tzu" },
        { quote: "Hard work beats talent when talent doesn't work hard.", author: "Tim Notke" },
        { quote: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
        { quote: "Courage is not the absence of fear, but the triumph over it.", author: "Nelson Mandela" },
        { quote: "The future belongs to those who believe in the beauty of their dreams.", author: "Eleanor Roosevelt" },
        { quote: "Your limitation — it's only your imagination.", author: "Unknown" },
        { quote: "Push yourself, because no one else is going to do it for you.", author: "Unknown" },
        { quote: "Great things never come from comfort zones.", author: "Unknown" },
        { quote: "Dream it. Wish it. Do it.", author: "Unknown" },
        { quote: "Success doesn't just find you. You have to go out and get it.", author: "Unknown" },
        { quote: "The harder you work for something, the greater you'll feel when you achieve it.", author: "Unknown" },
        { quote: "Don't stop when you're tired. Stop when you're done.", author: "Unknown" },
        { quote: "Wake up with determination. Go to bed with satisfaction.", author: "Unknown" },
    ];

    // Daily Login/Streak Rewards
    const XP_PER_DAILY_LOGIN = 25;
    const DAILY_STREAK_BONUS_XP = { 7: 50, 14: 100, 30: 250, 100: 500, 365: 1000 };
    const DAILY_STREAK_BONUS_SP = { 30: 1, 100: 2, 365: 5 };

    // Daily Task Configuration
    const TASK_TYPES = {
        QUESTIONS:    'questions',
        REVIEWS:      'reviews',
        DISEASES:     'diseases',
        HARD_QUESTIONS: 'hard_questions',
        SOLID_RATING: 'solid_rating',
        QUIZ:         'quiz',
        FOCUS:        'focus',
    };

    // Daily task pool — 4 picked per day, no duplicate types.
    const DAILY_TASK_CONFIG = [
        { type: TASK_TYPES.QUESTIONS,
          name: '📝 Question Blitz', flavor: 'Every question is a battle won.',
          desc: 'Answer {target} questions today',
          diffLabels: ['Easy','Medium','Hard'],
          targets: [10, 20, 35], rewardsXP: [60, 110, 175] },
        { type: TASK_TYPES.DISEASES,
          name: '📚 Field Study', flavor: 'The atlas of medicine fills page by page.',
          desc: 'Study {target} new topics today',
          diffLabels: ['Easy','Medium','Hard'],
          targets: [1, 3, 5], rewardsXP: [55, 100, 160] },
        { type: TASK_TYPES.REVIEWS,
          name: '🔄 Memory Drill', flavor: 'Reviewed is remembered. Forgotten is lost.',
          desc: 'Complete {target} spaced reviews',
          diffLabels: ['Easy','Medium','Hard'],
          targets: [3, 6, 10], rewardsXP: [70, 125, 190] },
        { type: TASK_TYPES.SOLID_RATING,
          name: '🟢 Confident Scholar', flavor: 'True mastery means knowing that you know.',
          desc: 'Rate {target} topics as 🟢 Solid today',
          diffLabels: ['Easy','Medium','Hard'],
          targets: [2, 4, 6], rewardsXP: [75, 130, 190] },
        { type: TASK_TYPES.QUIZ,
          name: '💡 Test Yourself', flavor: 'You cannot improve what you never measure.',
          desc: 'Complete {target} USMLE quiz session(s)',
          diffLabels: ['Standard','Standard','Double'],
          targets: [1, 1, 2], rewardsXP: [120, 120, 220], rewardSP: 1 },
        { type: TASK_TYPES.FOCUS,
          name: '⏱ Deep Work', flavor: '25 uninterrupted minutes. No phone. No distractions.',
          desc: 'Complete {target} Focus Timer session(s)',
          diffLabels: ['Standard','Standard','Double'],
          targets: [1, 1, 2], rewardsXP: [100, 100, 190] },
        { type: TASK_TYPES.HARD_QUESTIONS,
          name: '⚔️ The Gauntlet', flavor: 'Endurance builds the clinician others cannot match.',
          desc: 'Answer {target} questions in one session',
          diffLabels: ['Medium','Hard','Brutal'],
          targets: [20, 30, 45], rewardsXP: [140, 210, 300], rewardSP: 1 },
        { type: TASK_TYPES.REVIEWS,
          name: '🔥 Review Surge', flavor: 'Clear the backlog. Leave nothing overdue.',
          desc: 'Complete {target} reviews without stopping',
          diffLabels: ['Medium','Hard','Elite'],
          targets: [5, 10, 15], rewardsXP: [130, 210, 300], rewardSP: 1 },
    ];
    const NUM_DAILY_TASKS = 4;
    const PERFECT_DAY_BONUS_SP = 2;

    // Profile Picture Progression Map (User updated)
    // Profile picture milestones — spread over the full 1→102 level arc
    const PROFILE_PICTURES = {
         1:   { src: 'https://i.imgur.com/KaLxLtB.png', title: 'Pre-Med Student'         },
         10:  { src: 'https://i.imgur.com/JTzVsSt.png', title: 'Medical Student (Year 1)' },
         20:  { src: 'https://i.imgur.com/UObkqeL.png', title: 'Medical Student (Year 3)' },
         30:  { src: 'https://i.imgur.com/V5tMYFB.png', title: 'Clinical Clerk'           },
         40:  { src: 'https://i.imgur.com/1MlNYow.png', title: 'Medical Intern'           },
         50:  { src: 'https://i.imgur.com/zbbggVS.png', title: 'Junior Resident'          },
         60:  { src: 'https://i.imgur.com/J7XxWsA.png', title: 'Senior Resident'          },
         75:  { src: 'https://i.imgur.com/sdBffnQ.png', title: 'Chief Resident'           },
         85:  { src: 'https://i.imgur.com/9J0UFd2.png', title: 'Attending Physician'      },
         95:  { src: 'https://i.imgur.com/n1Bpdoq.png', title: 'Consultant Specialist'    },
         102: { src: 'https://i.imgur.com/RzGkeGM.png', title: 'Professor of Medicine'    }
     };

// Monthly Challenge Configuration
const MONTHLY_TASK_CONFIG = [
    { id: 'study_topics_monthly',
      name: "📚 The Scholar's March", flavor: 'Build the foundation, one topic at a time.',
      desc: 'Study {target} new topics this month',
      targets: [30, 60, 100], rewardsXP: [600, 1200, 2000], rewardsSP: [2, 3, 5],
      metric: 'topicsStudiedThisMonthCount' },
    { id: 'complete_reviews_monthly',
      name: '🔄 The Iron Reviewer', flavor: 'Memory is a muscle. This month, exercise it.',
      desc: 'Complete {target} spaced reviews this month',
      targets: [30, 60, 100], rewardsXP: [500, 1000, 1800], rewardsSP: [1, 2, 4],
      metric: 'reviewsCompletedThisMonthCount' },
    { id: 'answer_questions_monthly',
      name: '🎯 The Question Marathon', flavor: 'Volume builds the reflexes that save lives.',
      desc: 'Answer {target} questions this month',
      targets: [200, 500, 1000], rewardsXP: [500, 1000, 2000], rewardsSP: [1, 2, 4],
      metric: 'questionsAnsweredThisMonthCount' },
    { id: 'level_ups_monthly',
      name: '⬆️ The Ascent', flavor: 'Growth is not optional. It is the only direction.',
      desc: 'Gain {target} level(s) this month',
      targets: [1, 2, 4], rewardsXP: [800, 1800, 3500], rewardsSP: [2, 4, 6],
      metric: 'levelsGainedThisMonthCount' },
    { id: 'solid_ratings_monthly',
      name: '🟢 The Honest Physician', flavor: 'Honesty is the highest discipline.',
      desc: 'Rate {target} topics as 🟢 Solid this month',
      targets: [15, 30, 50], rewardsXP: [500, 900, 1500], rewardsSP: [1, 2, 3],
      metric: 'solidRatingsThisMonthCount' },
    { id: 'focus_sessions_monthly',
      name: '⏱ The Deep Worker', flavor: 'This month, prove you can disappear into study.',
      desc: 'Complete {target} Focus Timer sessions this month',
      targets: [4, 8, 15], rewardsXP: [400, 800, 1400], rewardsSP: [1, 2, 3],
      metric: 'focusSessionsThisMonthCount' },
    { id: 'quiz_sessions_monthly',
      name: '📝 The Clinical Examiner', flavor: 'Test yourself until the test no longer scares you.',
      desc: 'Complete {target} USMLE quiz sessions this month',
      targets: [3, 6, 12], rewardsXP: [600, 1200, 2200], rewardsSP: [2, 3, 5],
      metric: 'quizSessionsThisMonthCount' },
    { id: 'shaky_ratings_monthly',
      name: '🔴 The Honest Reckoning', flavor: 'The gaps you admit are the ones you can fix.',
      desc: 'Rate {target} topics as 🔴 Shaky this month',
      targets: [10, 20, 40], rewardsXP: [400, 800, 1500], rewardsSP: [1, 2, 3],
      metric: 'shakyRatingsThisMonthCount' },
    { id: 'multi_specialty_monthly',
      name: '🌐 The Generalist', flavor: 'Medicine rewards the doctor who sees the whole patient.',
      desc: 'Study topics across {target} different specialties this month',
      targets: [3, 5, 8], rewardsXP: [500, 1000, 1800], rewardsSP: [1, 2, 4],
      metric: 'specialtiesStudiedThisMonthCount' },
    { id: 'streak_monthly',
      name: '🔥 The Relentless Month', flavor: 'Show up every day. That is the whole secret.',
      desc: 'Maintain a {target}-day study streak this month',
      targets: [5, 7, 14], rewardsXP: [600, 1200, 2500], rewardsSP: [2, 3, 5],
      metric: 'longestStreakThisMonth' },
];
const NUM_MONTHLY_TASKS_TO_OFFER = 3; // How many monthly tasks to show at a time

    // ==================================
    // ===== DOM Element References =====
    // ==================================
    const bodyEl = document.body;
    const xpValueEl = document.getElementById('xp');
    const xpNeededValueEl = document.getElementById('xpNeeded');
    const levelValueEl = document.getElementById('level');
    const achievementsCountEl = document.getElementById('achievements');
    const questionsTotalValueEl = document.getElementById('questions-total');
    const reviewsTotalValueEl = document.getElementById('reviews-total');
    const dailyStreakValueEl = document.getElementById('daily-streak');
    const longestStreakValueEl = document.getElementById('longest-streak');
    const skillPointsValueEl = document.getElementById('skill-points');
    const skillLevelsTotalValueEl = document.getElementById('skill-levels-total');
    const availableSkillPointsEl = document.getElementById('available-skill-points');
    const xpBarEl = document.getElementById('xpBar');
    const introTextEl = document.getElementById('introText');
    const questionsInputEl = document.getElementById('questions');
    const addQuestionsBtnEl = document.getElementById('add-questions-btn');
    const dailyStudyBtnEl = document.getElementById('dailyStudyBtn');
    const specialtiesContainerEl = document.getElementById('specialties');
    const questLogHeaderEl = document.querySelector('.quest-log h2');
    const questListEl = document.getElementById('questList');
    const questToggleIndicatorEl = document.getElementById('questToggleIndicator');
    const achievementListEl = document.getElementById('achievementList');
    const reviewListEl = document.getElementById('reviewList');
    const resetBtnEl = document.getElementById('resetBtn');
    const resetModalEl = document.getElementById('resetModal');
    const closeResetModalBtnEl = document.getElementById('closeResetModal');
    const confirmResetBtnEl = document.getElementById('confirmReset');
    const cancelResetBtnEl = document.getElementById('cancelReset');
    const notificationModalEl = document.getElementById('notificationModal');
    const notificationMessageEl = document.getElementById('notificationMessage');
    const closeNotificationModalBtnEl = document.getElementById('closeNotificationModal');
    const okNotificationModalBtnEl = document.getElementById('okNotificationModalBtn');
    const musicToggleBtnEl = document.getElementById('musicToggle');
    const themeToggleBtnEl = document.getElementById('themeToggle');
    const profilePictureEl = document.getElementById('pfp');
    const profilePictureTitleEl = document.getElementById('pfp-title');
    const showStatsBtnEl = document.getElementById('showStatsBtn');
    const statsModalEl = document.getElementById('statsModal');
    const closeStatsModalBtnEl = document.getElementById('closeStatsModal');
    const statsContentEl = document.getElementById('stats-content');
    const importExportBtnEl = document.getElementById('importExportBtn');
    const importExportModalEl = document.getElementById('importExportModal');
    const closeImportExportModalBtnEl = document.getElementById('closeImportExportModal');
    const importExportDataEl = document.getElementById('importExportData');
    const copyExportDataBtnEl = document.getElementById('copyExportDataBtn');
    const importDataBtnEl = document.getElementById('importDataBtn');
    const xpBoostLevelEl = document.getElementById('xp-boost-level');
    const buyXpBoostBtnEl = document.getElementById('buy-xp-boost-btn');
    const reviewMasteryLevelEl = document.getElementById('review-mastery-level');
    const buyReviewMasteryBtnEl = document.getElementById('buy-review-mastery-btn');
    const acceleratedRecallLevelEl = document.getElementById('accelerated-recall-level');
    const buyAcceleratedRecallBtnEl = document.getElementById('buy-accelerated-recall-btn');
    const studyBurstLevelEl = document.getElementById('study-burst-level');
    const buyStudyBurstBtnEl = document.getElementById('buy-study-burst-btn');
    const efficientLearnerLevelEl = document.getElementById('efficient-learner-level');
    const focusMasteryLevelEl = document.getElementById('focus-mastery-level');
    const buyFocusMasteryBtnEl = document.getElementById('buy-focus-mastery-btn');
    const quizInsightLevelEl = document.getElementById('quiz-insight-level');
    const buyQuizInsightBtnEl = document.getElementById('buy-quiz-insight-btn');
    const buyEfficientLearnerBtnEl = document.getElementById('buy-efficient-learner-btn');
    const dailyTasksDateEl = document.getElementById('dailyTasksDate');
    const dailyTaskListEl = document.getElementById('dailyTaskList');
    const monthlyTasksDateEl = document.getElementById('monthlyTasksDate');
    const monthlyTaskListEl = document.getElementById('monthlyTaskList');
    const specialtySearchInputEl = document.getElementById('specialtySearchInput');
    const reviewsDueCountEl = document.getElementById('reviews-due-count');
    const masteredCountEl = document.getElementById('mastered-count');
    const reviewsNavBadgeEl = document.getElementById('reviews-nav-badge');
    const clearSearchBtnEl = document.getElementById('clearSearchBtn');
    // --- BGM Audio Element Reference ---
    const bgmAudioElement = document.getElementById('bgmAudio'); // Reference to the <audio> tag in HTML

    // ── Volume slider ──────────────────────────────────────────────
    const musicVolSlider = document.getElementById('music-volume');
    const musicVolLabel  = document.getElementById('music-vol-label');
    const musicVolIcon   = document.getElementById('music-vol-icon');

    // Load saved volume (default 70%)
    const _savedVol = parseFloat(localStorage.getItem('bgmVolume') ?? '0.7');
    if (bgmAudioElement) bgmAudioElement.volume = _savedVol;
    if (musicVolSlider)  musicVolSlider.value    = Math.round(_savedVol * 100);
    if (musicVolLabel)   musicVolLabel.textContent = Math.round(_savedVol * 100) + '%';

    function updateVolIcon(vol) {
        if (!musicVolIcon) return;
        musicVolIcon.textContent = vol === 0 ? '🔇' : vol < 0.35 ? '🔈' : vol < 0.7 ? '🔉' : '🔊';
    }
    updateVolIcon(_savedVol);

    // ── Music progress bar ────────────────────────────────────────
    function updateMusicProgress() {
        const bar    = document.getElementById('music-progress-fill');
        const timeEl = document.getElementById('music-time-current');
        const durEl  = document.getElementById('music-time-total');
        if (!bgmAudioElement) return;
        const cur = bgmAudioElement.currentTime || 0;
        const dur = bgmAudioElement.duration   || 0;
        const pct = dur > 0 ? (cur / dur) * 100 : 0;
        if (bar)    bar.style.width    = pct + '%';
        if (timeEl) timeEl.textContent = fmtTime(cur);
        if (durEl && dur > 0 && !isNaN(dur)) durEl.textContent = fmtTime(dur);
    }
    function fmtTime(s) {
        const m = Math.floor(s / 60);
        const sec = Math.floor(s % 60);
        return `${m}:${String(sec).padStart(2,'0')}`;
    }
    bgmAudioElement?.addEventListener('timeupdate', updateMusicProgress);
    bgmAudioElement?.addEventListener('loadedmetadata', updateMusicProgress);
    bgmAudioElement?.addEventListener('ended', () => {
        const bar = document.getElementById('music-progress-fill');
        if (bar) bar.style.width = '0%';
    });

    // Progress bar click-to-seek
    document.getElementById('music-progress-bar')?.addEventListener('click', function(e) {
        if (!bgmAudioElement || !bgmAudioElement.duration) return;
        const rect = this.getBoundingClientRect();
        const pct  = (e.clientX - rect.left) / rect.width;
        bgmAudioElement.currentTime = pct * bgmAudioElement.duration;
    });

    musicVolSlider?.addEventListener('input', () => {
        const vol = musicVolSlider.value / 100;
        if (bgmAudioElement) bgmAudioElement.volume = vol;
        if (musicVolLabel) musicVolLabel.textContent = musicVolSlider.value + '%';
        updateVolIcon(vol);
        localStorage.setItem('bgmVolume', String(vol));
    });


    // =====================================================
    // ===== Data: Specialties / Achievements =====
    // =====================================================
    /*
 * Massively Expanded Medical Specialties Data
 * Designed for extensive progressive unlocking based on player level.
 * Includes foundational sciences, consolidated pediatrics,
 * specific microbiology agents, and merged Internal Medicine/Family Medicine.
 * Required levels adjusted for a smoother curve towards Level 50+.
 * Contains a significantly larger list of diseases/topics per specialty.
 */
const specialties = {

    // ==================== LEVEL 1 ====================
    "Anatomy": {
        diseases: [
            "Anatomical Terminology, Planes & Regions",
            "Cell Structure & Function",
            "Tissue Types: Epithelial, Connective, Muscle, Nervous",
            "Integumentary System: Skin Layers, Appendages",
            "Skeletal System: Bone Classification & Structure",
            "Axial Skeleton: Skull, Vertebral Column, Thoracic Cage",
            "Appendicular Skeleton: Limb Bones & Girdles",
            "Joints: Fibrous, Cartilaginous, Synovial",
            "Muscular System: Skeletal, Smooth, Cardiac Muscle",
            "Major Muscle Groups of the Upper Limb",
            "Major Muscle Groups of the Lower Limb",
            "Muscles of the Back, Thorax & Abdomen",
            "Cardiovascular System: Heart Chambers, Valves & Vessels",
            "Coronary Circulation",
            "Pulmonary & Systemic Circulation",
            "Respiratory System: Upper & Lower Airways, Lung Lobes",
            "Gastrointestinal Tract: Esophagus to Anus",
            "Accessory Digestive Organs: Liver, Gallbladder, Pancreas",
            "Renal System: Kidneys, Ureters, Bladder, Urethra",
            "Male Reproductive Anatomy",
            "Female Reproductive Anatomy",
            "Brain Regions: Cerebrum, Cerebellum, Brainstem",
            "Spinal Cord: Tracts & Spinal Segments",
            "Cranial Nerves (I–XII): Names & Functions",
            "Peripheral Nervous System: Plexuses & Major Nerves",
            "Autonomic Nervous System: Sympathetic & Parasympathetic",
            "Endocrine Glands: Pituitary, Thyroid, Adrenal, Pancreas",
            "Lymphatic System: Nodes, Ducts & Spleen",
            "Eye Anatomy",
            "Ear Anatomy: External, Middle, Inner"
        ],
        "requiredLevel": 1,
        "icon": "📋"
    },

    "Physiology": {
        diseases: [
            "Cell Membrane: Transport Mechanisms & Ion Channels",
            "Resting Membrane Potential & Action Potentials",
            "Homeostasis & Negative/Positive Feedback Loops",
            "Cardiac Cycle: Systole, Diastole & Heart Sounds",
            "Cardiac Output: Heart Rate & Stroke Volume Regulation",
            "Blood Pressure Regulation: Baroreceptors & RAAS",
            "Starling's Law of the Heart",
            "Microcirculation & Capillary Exchange",
            "Respiratory Mechanics: Compliance, Resistance & Lung Volumes",
            "Pulmonary Gas Exchange: V/Q Ratio & Diffusion",
            "Oxygen & Carbon Dioxide Transport in Blood",
            "Acid-Base Balance: Buffer Systems & Compensation",
            "Renal Filtration: GFR, Tubular Reabsorption & Secretion",
            "Renal Concentration & Dilution of Urine",
            "Fluid & Electrolyte Balance: Sodium, Potassium, Calcium",
            "Gastrointestinal Motility: Peristalsis & Segmentation",
            "GI Secretion: Saliva, Gastric Acid, Bile, Pancreatic Enzymes",
            "Digestion & Absorption: Carbohydrates, Proteins, Fats",
            "Synaptic Transmission & Neurotransmitters",
            "Somatosensory System: Mechanoreception, Pain, Temperature",
            "Motor System: Upper & Lower Motor Neurons, Reflexes",
            "Skeletal Muscle Contraction: Cross-Bridge Cycle",
            "Smooth Muscle Contraction & Regulation",
            "Endocrine System: Hormone Classes & Signaling Mechanisms",
            "Hypothalamic-Pituitary Axis",
            "Thyroid Hormone Synthesis & Action",
            "Adrenal Cortex & Medulla Hormones",
            "Glucose Regulation: Insulin & Glucagon",
            "Innate Immunity: Phagocytes, Complement, Natural Killer Cells",
            "Adaptive Immunity: B Cells, T Cells & Antibodies"
        ],
        "requiredLevel": 3,
        "icon": "🏃"
    },

    "Internal Medicine": {
        diseases: [
            "Hypertension: Classification, Diagnosis & Management",
            "Type 2 Diabetes Mellitus: Diagnosis & Initial Management",
            "Hyperlipidemia & Dyslipidemia Management",
            "Coronary Artery Disease: Risk Factors & Pathophysiology",
            "Stable Angina: Diagnosis & Medical Management",
            "Heart Failure: Basic CHF Diagnosis & Classification",
            "COPD: Diagnosis, Staging & Exacerbation Management",
            "Asthma: Diagnosis, Severity Classification & Management",
            "Community-Acquired Pneumonia: Diagnosis & Treatment",
            "Urinary Tract Infection: Uncomplicated & Complicated",
            "Pyelonephritis: Diagnosis & Treatment",
            "Iron Deficiency Anemia: Diagnosis & Treatment",
            "Vitamin B12 & Folate Deficiency Anemia",
            "Hypothyroidism: Diagnosis & Levothyroxine Therapy",
            "Hyperthyroidism: Graves' Disease & Toxic Nodular Goiter",
            "GERD: Diagnosis, Lifestyle Modifications & PPIs",
            "Peptic Ulcer Disease: H. pylori & NSAID-Induced",
            "Acute Gastroenteritis: Viral & Bacterial",
            "Irritable Bowel Syndrome: Diagnosis & Management",
            "Acute Bronchitis",
            "Acute Sinusitis: Viral vs Bacterial",
            "Acute Pharyngitis: Strep vs Viral",
            "Influenza: Diagnosis, Treatment & Prevention",
            "Common Cold: Rhinovirus & Supportive Care",
            "Mononucleosis: EBV, Monospot & Management",
            "Cellulitis: Diagnosis & Antibiotic Treatment",
            "Erysipelas",
            "Skin Abscess: Incision & Drainage",
            "Migraine: Diagnosis, Acute & Preventive Treatment",
            "Tension-Type Headache",
            "Benign Paroxysmal Positional Vertigo (BPPV)",
            "Low Back Pain: Mechanical vs Radicular",
            "Osteoarthritis: Diagnosis & Conservative Management",
            "Osteoporosis: Screening, Prevention & Treatment",
            "Gout: Acute Attacks & Urate-Lowering Therapy",
            "Obesity: BMI Classification & Management Approach",
            "Metabolic Syndrome",
            "Depression: PHQ-9 Screening & Antidepressant Therapy",
            "Generalized Anxiety Disorder: GAD-7 & Management",
            "Insomnia: Evaluation & Cognitive Behavioral Therapy",
            "Atopic Dermatitis: Diagnosis & Topical Management",
            "Seasonal Allergic Rhinitis: Antihistamines & Steroids",
            "Conjunctivitis: Bacterial, Viral & Allergic",
            "Benign Prostatic Hyperplasia: Diagnosis & Management",
            "Erectile Dysfunction",
            "Chronic Kidney Disease: Staging & Risk Factors",
            "Smoking Cessation: NRT, Varenicline & Counseling",
            "Adult Immunization Schedule",
            "Preventive Care & Cancer Screening Guidelines",
            "Alcohol Use Disorder: AUDIT Screening & Brief Intervention"
        ],
        "requiredLevel": 20,
        "icon": "⚕️"
    },

    "Pediatrics": {
        diseases: [
            "Newborn Assessment & APGAR Scoring",
            "Neonatal Resuscitation",
            "Well-Child Visits: Schedule, Growth Charts & Developmental Milestones",
            "Pediatric Vaccination Schedule (EPI)",
            "Neonatal Jaundice: Physiologic vs Pathologic, Phototherapy",
            "Neonatal Sepsis: Early-Onset vs Late-Onset",
            "Neonatal Respiratory Distress Syndrome (NRDS) & Surfactant Therapy",
            "Transient Tachypnea of the Newborn (TTN)",
            "Meconium Aspiration Syndrome",
            "Necrotizing Enterocolitis (NEC)",
            "Patent Ductus Arteriosus (PDA)",
            "Retinopathy of Prematurity (ROP)",
            "Intraventricular Hemorrhage in Premature Infants",
            "Hypoxic-Ischemic Encephalopathy (HIE)",
            "Congenital Heart Disease: ASD, VSD, TOF, TGA, PDA",
            "Coarctation of the Aorta",
            "Hypoplastic Left Heart Syndrome",
            "Bronchiolitis: RSV & Management",
            "Croup (Laryngotracheobronchitis): Stridor & Dexamethasone",
            "Epiglottitis: H. influenzae & Airway Emergency",
            "Pediatric Asthma: Severity Classification & Step Therapy",
            "Cystic Fibrosis: Genetics, Diagnosis & Pulmonary Management",
            "Otitis Media: Acute & Chronic, Antibiotic Criteria",
            "Otitis Externa",
            "Streptococcal Pharyngitis & Tonsillitis",
            "Peritonsillar Abscess",
            "Pediatric Pneumonia: Bacterial & Viral",
            "Gastroenteritis & Dehydration: Oral Rehydration Therapy",
            "Pyloric Stenosis: Projectile Vomiting & Surgical Correction",
            "Intussusception: Currant Jelly Stool & Air-Contrast Enema",
            "Appendicitis in Children",
            "Hirschsprung Disease",
            "Celiac Disease: Diagnosis & Gluten-Free Diet",
            "Pediatric GERD",
            "Functional Abdominal Pain & Constipation",
            "Febrile Seizures: Simple vs Complex",
            "Epilepsy: Childhood Absence, Juvenile Myoclonic, Infantile Spasms",
            "Bacterial Meningitis in Children: Neisseria, Strep pneumoniae",
            "Viral Meningitis & Encephalitis",
            "Cerebral Palsy: Classification & Rehabilitation",
            "Hydrocephalus: Communicating vs Non-communicating",
            "Spina Bifida: Myelomeningocele & Associated Conditions",
            "Kawasaki Disease: Diagnostic Criteria & IVIG",
            "Henoch-Schönlein Purpura (IgA Vasculitis)",
            "Juvenile Idiopathic Arthritis (JIA): Subtypes & Management",
            "Systemic Lupus Erythematosus in Children",
            "Pediatric Urinary Tract Infection & Vesicoureteral Reflux",
            "Nephrotic Syndrome in Children: Minimal Change Disease",
            "Hemolytic Uremic Syndrome (HUS): E. coli O157:H7",
            "Iron Deficiency Anemia in Children",
            "Sickle Cell Disease: Vaso-Occlusive Crises & Complications",
            "Beta-Thalassemia Major & Intermedia",
            "Immune Thrombocytopenic Purpura (ITP) in Children",
            "Hemophilia A & B: Diagnosis & Factor Replacement",
            "von Willebrand Disease",
            "Acute Lymphoblastic Leukemia (ALL): Most Common Childhood Cancer",
            "Wilms Tumor (Nephroblastoma)",
            "Neuroblastoma",
            "Retinoblastoma",
            "Osteosarcoma in Adolescents",
            "Ewing Sarcoma",
            "Type 1 Diabetes Mellitus in Children: Diagnosis & Insulin Therapy",
            "Congenital Hypothyroidism: Newborn Screening",
            "Growth Hormone Deficiency",
            "Precocious Puberty & Delayed Puberty",
            "Rickets: Vitamin D Deficiency",
            "Developmental Dysplasia of the Hip (DDH)",
            "Legg-Calvé-Perthes Disease",
            "Slipped Capital Femoral Epiphysis (SCFE)",
            "Osteomyelitis in Children",
            "Septic Arthritis in Children",
            "Scoliosis: Adolescent Idiopathic",
            "Attention Deficit Hyperactivity Disorder (ADHD): Diagnosis & Treatment",
            "Autism Spectrum Disorder: Screening & Early Intervention",
            "Intellectual Disability: Etiology & Support",
            "Down Syndrome (Trisomy 21): Associated Conditions",
            "Turner Syndrome: 45,X & Complications",
            "Klinefelter Syndrome: 47,XXY",
            "Fragile X Syndrome",
            "Phenylketonuria (PKU): Newborn Screening & Diet",
            "Congenital Hypothyroidism Screening",
            "Galactosemia",
            "Maple Syrup Urine Disease",
            "Measles (Rubeola): Koplik Spots & Complications",
            "Mumps: Parotitis & Orchitis",
            "Rubella & Congenital Rubella Syndrome",
            "Varicella (Chickenpox) & Complications",
            "Pertussis (Whooping Cough): Paroxysmal Cough",
            "Scarlet Fever",
            "Roseola Infantum (HHV-6)",
            "Fifth Disease (Erythema Infectiosum, Parvovirus B19)",
            "Hand, Foot & Mouth Disease (Coxsackievirus A16)",
            "Pediatric HIV: Vertical Transmission & Prophylaxis",
            "Child Abuse & Neglect: Recognition & Mandatory Reporting",
            "Sudden Infant Death Syndrome (SIDS): Risk Reduction",
            "Failure to Thrive: Organic vs Non-organic",
            "Pediatric Obesity & Metabolic Complications",
            "Enuresis (Bedwetting) & Encopresis"
        ],
        "requiredLevel": 24,
        "icon": "👶"
    },

    // ==================== LEVEL 2 ====================
    "Biochemistry": {
        diseases: [
            "Carbohydrate Metabolism: Glycolysis & Pyruvate Dehydrogenase",
            "Gluconeogenesis & Glycogenolysis",
            "Glycogen Synthesis (Glycogenesis) & Storage Disorders",
            "Krebs Cycle (Citric Acid Cycle): Reactions & Regulation",
            "Oxidative Phosphorylation & Electron Transport Chain",
            "ATP Synthesis: Chemiosmotic Theory",
            "Fatty Acid Oxidation (Beta-Oxidation)",
            "Fatty Acid Synthesis & Lipogenesis",
            "Ketogenesis & Ketone Body Utilization",
            "Cholesterol Synthesis (Mevalonate Pathway) & Regulation",
            "Lipoprotein Metabolism: VLDL, LDL, HDL",
            "Amino Acid Metabolism: Transamination & Oxidative Deamination",
            "Urea Cycle: Steps & Clinical Disorders",
            "Purine Synthesis & Degradation",
            "Pyrimidine Synthesis & Salvage",
            "Hemoglobin Structure, Oxygen-Binding Curve & Cooperativity",
            "Hemoglobin Variants: HbS, HbC, HbF",
            "Porphyrin Synthesis & Heme Degradation",
            "Bilirubin Metabolism & Jaundice Types",
            "Collagen Synthesis & Disorders (Scurvy, OI, EDS)",
            "Enzyme Kinetics: Michaelis-Menten & Inhibition Types",
            "Vitamins: Fat-Soluble (A, D, E, K) — Roles & Deficiencies",
            "Vitamins: Water-Soluble B-Complex — Roles & Deficiencies",
            "Vitamin C (Ascorbic Acid): Collagen Synthesis & Scurvy",
            "DNA Structure, Replication & Repair Mechanisms",
            "RNA Transcription & Processing",
            "Translation: Ribosomes, tRNA & Post-translational Modification",
            "Gene Regulation: Promoters, Enhancers & Transcription Factors",
            "Recombinant DNA Technology: PCR, Cloning & CRISPR",
            "Inborn Errors of Metabolism: PKU, Homocystinuria, Maple Syrup Urine Disease",
            "Lysosomal Storage Diseases: Gaucher, Niemann-Pick, Tay-Sachs, Fabry",
            "Glycogen Storage Diseases: Pompe, Von Gierke, McArdle",
            "Peroxisomal Disorders: Zellweger Syndrome",
            "Free Radical Biology & Antioxidant Systems",
            "Signal Transduction: cAMP, IP3/DAG, MAPK, JAK-STAT Pathways"
        ],
        "requiredLevel": 6,
        "icon": "🔬"
    },

    "Microbiology": {
        diseases: [
            "Bacterial Structure & Gram Staining Classification",
            "Bacterial Growth, Metabolism & Culture Media",
            "Bacterial Genetics: Transformation, Transduction & Conjugation",
            "Bacterial Virulence Factors: Toxins, Adhesins & Capsules",
            "Antibiotic Mechanisms of Action",
            "Antibiotic Resistance Mechanisms (MRSA, ESBL, VRE, CRE)",
            "Sterilization, Disinfection & Antisepsis",
            "Staphylococcus aureus & MRSA: Toxin-Mediated Diseases",
            "Coagulase-Negative Staphylococci: S. epidermidis, S. saprophyticus",
            "Streptococcus pyogenes (Group A Strep): Pharyngitis, Impetigo, Rheumatic Fever",
            "Streptococcus pneumoniae: Pneumonia, Meningitis, Otitis Media",
            "Streptococcus agalactiae (Group B Strep): Neonatal Sepsis & Meningitis",
            "Enterococcus faecalis & faecium: VRE",
            "Clostridium perfringens: Gas Gangrene & Food Poisoning",
            "Clostridium tetani: Tetanus & Toxoid Immunization",
            "Clostridium botulinum: Botulism Toxin Mechanism",
            "Clostridioides difficile: Pseudomembranous Colitis",
            "Bacillus anthracis: Cutaneous, Inhalation & GI Anthrax",
            "Corynebacterium diphtheriae: Diphtheritic Membrane & Toxin",
            "Listeria monocytogenes: Neonatal Meningitis & Immunocompromised Host",
            "Mycobacterium tuberculosis: Primary & Reactivation TB",
            "Mycobacterium leprae: Tuberculoid vs Lepromatous Leprosy",
            "Nontuberculous Mycobacteria (NTM): MAC, M. marinum, M. kansasii",
            "Neisseria meningitidis: Bacterial Meningitis & Waterhouse-Friderichsen",
            "Neisseria gonorrhoeae: Urethritis, Cervicitis & Disseminated Infection",
            "Escherichia coli: ETEC, EPEC, EHEC (O157:H7), EIEC Pathotypes",
            "Shigella species: Dysentery & Invasive Colitis",
            "Salmonella typhi: Typhoid Fever & Rose Spots",
            "Salmonella non-typhi: Gastroenteritis & Bacteremia",
            "Vibrio cholerae: Rice-Water Stools & Cholera Toxin",
            "Campylobacter jejuni: Diarrhea & Guillain-Barré Association",
            "Helicobacter pylori: Peptic Ulcer Disease & MALT Lymphoma",
            "Pseudomonas aeruginosa: Hospital-Acquired Infections & Cystic Fibrosis",
            "Klebsiella pneumoniae: Currant Jelly Sputum & ESBL/CRE Strains",
            "Enterobacter, Serratia & Proteus: Nosocomial Pathogens",
            "Bacteroides fragilis: Polymicrobial Abscesses",
            "Legionella pneumophila: Legionnaires' Disease via Contaminated Water",
            "Bordetella pertussis: Whooping Cough Stages & Toxins",
            "Haemophilus influenzae: Type B (Meningitis, Epiglottitis) & NTHi",
            "Francisella tularensis: Tularemia Transmission Routes",
            "Yersinia pestis: Bubonic, Septicemic & Pneumonic Plague",
            "Brucella species: Brucellosis & Undulant Fever",
            "Rickettsia rickettsii: Rocky Mountain Spotted Fever",
            "Rickettsia typhi: Murine Typhus",
            "Coxiella burnetii: Q Fever",
            "Chlamydia trachomatis: STI, Neonatal Conjunctivitis & Trachoma",
            "Chlamydophila pneumoniae: Atypical Pneumonia",
            "Mycoplasma pneumoniae: Walking Pneumonia & Cold Agglutinins",
            "Treponema pallidum: Syphilis Stages & Treatment",
            "Borrelia burgdorferi: Lyme Disease Stages & Treatment",
            "Leptospira interrogans: Weil Disease",
            "Herpes Simplex Virus (HSV-1 & HSV-2): Oral, Genital & Encephalitis",
            "Varicella-Zoster Virus (VZV): Chickenpox & Shingles",
            "Cytomegalovirus (CMV): Congenital CMV & Immunocompromised Host",
            "Epstein-Barr Virus (EBV): Mononucleosis & Associated Malignancies",
            "HHV-6 & HHV-7: Roseola Infantum",
            "HHV-8: Kaposi's Sarcoma",
            "Influenza A & B: Antigenic Drift, Shift & Treatment",
            "Respiratory Syncytial Virus (RSV): Bronchiolitis in Infants",
            "Parainfluenza Virus: Croup",
            "Adenovirus: Pharyngoconjunctival Fever & Pneumonia",
            "Rhinovirus: Most Common Cause of Common Cold",
            "SARS-CoV-2 (COVID-19): Variants, Pathogenesis & Vaccines",
            "Measles Virus: Koplik Spots, Rash & SSPE Complication",
            "Mumps Virus: Parotitis & Orchitis",
            "Rubella Virus: Congenital Rubella Syndrome",
            "Poliovirus: Paralytic Polio & Eradication Efforts",
            "Coxsackievirus A: Hand-Foot-Mouth Disease & Herpangina",
            "Hepatitis A Virus (HAV): Fecal-Oral, Self-Limited",
            "Hepatitis B Virus (HBV): Serologic Markers & Chronic Disease",
            "Hepatitis C Virus (HCV): Genotypes & DAA Therapy",
            "Hepatitis D (HDV) & Hepatitis E (HEV)",
            "Norovirus: Cruise Ship Outbreaks & Vomiting",
            "Rotavirus: Leading Cause of Pediatric Diarrhea",
            "Human Immunodeficiency Virus (HIV): Life Cycle & Antiretroviral Classes",
            "Human Papillomavirus (HPV): Warts, Cervical Cancer & Vaccines",
            "Rabies Virus: Transmission, Negri Bodies & Post-Exposure Prophylaxis",
            "Arboviruses: Dengue, Zika, West Nile, Chikungunya, Yellow Fever",
            "Ebola Virus Disease: Filovirus, Hemorrhagic Fever",
            "Candida species: Thrush, Vaginitis & Invasive Candidiasis",
            "Aspergillus species: Allergic, Invasive & Aspergilloma Forms",
            "Cryptococcus neoformans: Meningitis in HIV Patients",
            "Histoplasma capsulatum: Ohio/Mississippi Valley Endemic",
            "Blastomyces dermatitidis: Broad-Based Budding Yeast",
            "Coccidioides immitis: Spherules in Soil, San Joaquin Valley Fever",
            "Pneumocystis jirovecii: PCP in HIV (CD4 <200)",
            "Dermatophytes: Tinea Infections (Corporis, Pedis, Capitis, Unguium)",
            "Plasmodium species: Malaria Life Cycle, Species Differences & Treatment",
            "Toxoplasma gondii: Brain Abscess in HIV & Congenital Infection",
            "Giardia lamblia: Foul-Smelling Diarrhea & Cyst Form",
            "Cryptosporidium parvum: Acid-Fast Oocysts & Watery Diarrhea",
            "Entamoeba histolytica: Amebic Dysentery & Liver Abscess",
            "Trichomonas vaginalis: Frothy Discharge & Strawberry Cervix",
            "Trypanosoma brucei: African Sleeping Sickness",
            "Trypanosoma cruzi: Chagas Disease & Megaesophagus/Megacolon",
            "Leishmania species: Cutaneous, Visceral & Mucocutaneous Forms",
            "Schistosoma species: Liver Fibrosis & Bladder Cancer",
            "Taenia solium & saginata: Tapeworms & Neurocysticercosis",
            "Echinococcus granulosus: Hydatid Cysts",
            "Ascaris lumbricoides: Most Common Helminth Worldwide",
            "Hookworms (Necator & Ancylostoma): Iron-Deficiency Anemia",
            "Enterobius vermicularis (Pinworm): Perianal Pruritus & Scotch Tape Test",
            "Strongyloides stercoralis: Hyperinfection in Immunocompromised",
            "Wuchereria bancrofti: Lymphatic Filariasis & Elephantiasis",
            "Prions: CJD, Variant CJD, Kuru & Gerstmann-Sträussler-Scheinker"
        ],
        "requiredLevel": 9,
        "icon": "🦠"
    },

    // ==================== LEVEL 3 ====================
    "Emergency Medicine": {
        diseases: [
            "Primary Survey (ABCDE) & Trauma Resuscitation (ATLS)",
            "Secondary Survey & AMPLE History",
            "Airway Management: BVM, LMA, RSI & Cricothyrotomy",
            "Mechanical Ventilation: Initiation & Ventilator Settings in ER",
            "Cardiac Arrest: BLS & ACLS Algorithms",
            "Post-Cardiac Arrest Care & Targeted Temperature Management",
            "Acute Coronary Syndrome in the ER: STEMI & NSTEMI",
            "Acute Heart Failure & Pulmonary Edema",
            "Hypertensive Emergency vs Urgency",
            "Aortic Dissection: Stanford Classification & Emergency Management",
            "Acute Ischemic Stroke: tPA Criteria & Thrombectomy Window",
            "Hemorrhagic Stroke: SAH (Thunderclap Headache) & ICH",
            "Transient Ischemic Attack (TIA): ABCD2 Score & Work-Up",
            "Status Epilepticus: Benzodiazepine & Escalation Protocol",
            "Sepsis & Septic Shock: Bundles & Vasopressors",
            "Anaphylaxis: Epinephrine & Biphasic Reaction",
            "Acute Asthma Exacerbation: Severity & Magnesium Sulfate",
            "COPD Exacerbation: NIV & Steroid Therapy",
            "Tension Pneumothorax: Needle Decompression",
            "Hemothorax: Chest Tube Insertion",
            "Pulmonary Embolism: WELLS Score, CTA & Thrombolysis",
            "Acute Abdomen: Differential Diagnosis & Surgical Triage",
            "Appendicitis: Alvarado Score & Imaging",
            "Diabetic Ketoacidosis (DKA): Fluid, Insulin & Electrolytes",
            "Hyperosmolar Hyperglycemic State (HHS)",
            "Hypoglycemia: Recognition & Dextrose/Glucagon",
            "Acute Adrenal Crisis: Hydrocortisone Emergency Dosing",
            "Altered Mental Status: AEIOU-TIPS Approach",
            "Head Injury: GCS, Concussion to Severe TBI",
            "Increased Intracranial Pressure: Herniation Signs & Management",
            "Spinal Cord Injury: NEXUS Criteria & Immobilization",
            "Fractures & Dislocations: Reduction & Splinting Techniques",
            "Wound Care & Laceration Repair",
            "Burns: Rule of Nines, Fluid Resuscitation (Parkland Formula)",
            "Crush Injury & Rhabdomyolysis",
            "Overdose & Toxicology: Common Agents & Antidotes",
            "Acetaminophen Overdose: NAC Protocol & Rumack-Matthew Nomogram",
            "Opioid Overdose: Naloxone Dosing",
            "Tricyclic Antidepressant Overdose: Sodium Bicarbonate",
            "Organophosphate Poisoning: SLUDGE & Atropine",
            "Carbon Monoxide Poisoning: Cherry-Red Skin & Hyperbaric O2",
            "Electrolyte Emergencies: Severe Hyperkalemia, Hyponatremia",
            "Acute Kidney Injury: ER Evaluation & Indications for Dialysis",
            "Heatstroke: Exertional vs Classic & Rapid Cooling",
            "Hypothermia & Frostbite Management",
            "Drowning & Near-Drowning",
            "Electric Injury & Lightning Strike",
            "Testicular Torsion: Doppler US & Surgical Emergency",
            "Acute Urinary Retention",
            "Ectopic Pregnancy: B-hCG & Transvaginal Ultrasound",
            "Pediatric Emergencies: Fever Without Source, Dehydration, Stridor",
            "Epistaxis Management",
            "Foreign Body Aspiration & Ingestion",
            "Procedural Sedation & Analgesia in the ER",
            "FAST Exam & Point-of-Care Ultrasound",
            "Mass Casualty Triage: START & JumpSTART"
        ],
        "requiredLevel": 28,
        "icon": "🚑"
    },

    "General Surgery": {
        diseases: [
            "Preoperative Assessment & Risk Stratification",
            "Surgical Asepsis & Sterile Technique",
            "Suturing Techniques & Wound Closure",
            "Wound Healing: Primary, Secondary & Tertiary Intention",
            "Surgical Site Infections: Prevention, Classification & Management",
            "Postoperative Complications: Fever, DVT, Ileus, Anastomotic Leak",
            "Postoperative Pain Management",
            "Fluid & Electrolyte Management in Surgical Patients",
            "Nutritional Support: Enteral vs Parenteral Nutrition",
            "Blood Transfusion: Indications, Types & Reactions",
            "Acute Appendicitis: Diagnosis, Alvarado Score & Laparoscopic Appendectomy",
            "Cholecystitis & Cholelithiasis: Diagnosis & Laparoscopic Cholecystectomy",
            "Choledocholithiasis & Cholangitis: ERCP Indications",
            "Acute Pancreatitis: Ranson & Revised Atlanta Classification",
            "Chronic Pancreatitis: Alcohol, Pain Management & Exocrine Insufficiency",
            "Pancreatic Cancer: Whipple Procedure (Pancreaticoduodenectomy)",
            "Peptic Ulcer Disease: Perforation & Surgical Repair",
            "Small Bowel Obstruction: Adhesions, Hernia & Conservative vs Surgical",
            "Large Bowel Obstruction: Volvulus & Colorectal Cancer",
            "Volvulus: Sigmoid vs Cecal & Endoscopic/Surgical Detorsion",
            "Intussusception: Adults vs Pediatric Management",
            "Diverticulitis: Hinchey Classification & Management",
            "Colorectal Cancer: Staging, Resection & Adjuvant Therapy",
            "Colon Polyps: Adenomatous vs Hyperplastic & Colonoscopy",
            "Inflammatory Bowel Disease Surgical Management: Crohn's & UC",
            "Hemorrhoids: Classification & Treatment Options",
            "Anal Fissure: Conservative & Surgical Treatment",
            "Anorectal Abscess & Fistula-in-Ano",
            "Pilonidal Disease",
            "Inguinal Hernia: Direct vs Indirect, Open vs Laparoscopic Repair",
            "Femoral Hernia",
            "Umbilical & Ventral Hernia Repair",
            "Incisional Hernia",
            "Hiatal Hernia & Anti-reflux Surgery (Nissen Fundoplication)",
            "Breast Cancer: Lumpectomy, Mastectomy & Sentinel Node Biopsy",
            "Benign Breast Disease: Fibroadenoma, Cyst & Abscess",
            "Gynecomastia: Evaluation & Surgical Management",
            "Thyroidectomy: Total vs Hemithyroidectomy & Complications",
            "Parathyroidectomy: Primary Hyperparathyroidism",
            "Adrenalectomy: Indications (Pheochromocytoma, Conn's, Cushing's)",
            "Splenectomy: Trauma, Hematologic & Vaccination Requirements",
            "Liver Resection: Hepatocellular Carcinoma & Metastases",
            "Liver Transplantation: Indications & MELD Score",
            "Esophagectomy: Esophageal Cancer & Technique",
            "Gastrectomy: Gastric Cancer, Billroth I & II",
            "Bariatric Surgery: RYGB, Sleeve Gastrectomy & Band",
            "Abdominal Trauma: FAST Exam, Damage Control Surgery",
            "Thoracic Trauma: Rib Fractures, Pneumothorax & Hemothorax",
            "Vascular Surgery: AAA Repair, Carotid Endarterectomy",
            "Peripheral Vascular Disease: Bypass Surgery & Amputation",
            "Skin & Soft Tissue: Cysts, Lipomas, Melanoma Excision",
            "Necrotizing Fasciitis: Surgical Debridement Emergency",
            "Drain & Ostomy Management",
            "Laparoscopic Principles & Complications",
            "Robotic Surgery: Da Vinci System & Applications"
        ],
        "requiredLevel": 32,
        "icon": "⚔️"
    },

    // ==================== LEVEL 4 ====================
    "Pharmacology": {
        diseases: [
            "Pharmacokinetics: Absorption, Distribution, Metabolism & Excretion (ADME)",
            "Bioavailability & First-Pass Effect",
            "Drug Half-Life, Volume of Distribution & Clearance",
            "Loading Dose & Maintenance Dose Calculations",
            "Therapeutic Index & Therapeutic Drug Monitoring",
            "CYP450 Drug Interactions: Inducers & Inhibitors",
            "Adverse Drug Reactions: Types A–F",
            "Pharmacogenomics: Slow vs Fast Metabolizers",
            "Cholinergic Agonists: Direct (ACh, Pilocarpine) & Indirect (Neostigmine)",
            "Anticholinergics: Atropine, Scopolamine, Ipratropium & Toxicity",
            "Adrenergic Agonists: Alpha & Beta Receptor Pharmacology",
            "Alpha Blockers: Prazosin & Tamsulosin",
            "Beta Blockers: Cardioselective vs Non-selective, Indications & Contraindications",
            "ACE Inhibitors & ARBs: Mechanism, Indications & Side Effects",
            "Calcium Channel Blockers: Dihydropyridines vs Non-dihydropyridines",
            "Diuretics: Loop, Thiazide, Potassium-Sparing & Carbonic Anhydrase Inhibitors",
            "Antiarrhythmics: Vaughan-Williams Classification (Class I–IV)",
            "Digoxin: Mechanism, Toxicity & Monitoring",
            "Nitrates: Mechanism of Action & Tolerance",
            "Statins: HMG-CoA Reductase Inhibition & Side Effects",
            "Antiplatelets: Aspirin, Clopidogrel, Ticagrelor & Mechanism",
            "Anticoagulants: Heparin, LMWH, Warfarin & DOACs",
            "Thrombolytics: tPA, Streptokinase & Indications",
            "Bronchodilators: SABA, LABA, SAMA, LAMA Mechanism",
            "Inhaled Corticosteroids: Mechanism & Use in Asthma/COPD",
            "Leukotriene Modifiers: Montelukast & Zafirlukast",
            "Proton Pump Inhibitors & H2 Blockers: Mechanism & Comparison",
            "Antiemetics: Ondansetron, Metoclopramide, Promethazine",
            "Laxatives & Antidiarrheals",
            "Aminosalicylates, Corticosteroids & Biologics for IBD",
            "Insulin Types: Rapid, Short, Intermediate & Long-Acting",
            "Oral Antidiabetics: Metformin, Sulfonylureas, GLP-1 Agonists, SGLT2 Inhibitors, DPP-4 Inhibitors",
            "Thyroid Drugs: Levothyroxine, Methimazole & PTU",
            "Corticosteroids: Systemic Pharmacology, Steroid Equivalents & Side Effects",
            "Oral Contraceptives: Estrogen-Progestin & Progestin-Only",
            "Bisphosphonates: Alendronate, Mechanism & Complications",
            "Benzodiazepines: Mechanism, Uses, Tolerance & Dependence",
            "Non-Benzodiazepine Hypnotics (Z-drugs): Zolpidem & Eszopiclone",
            "Antiepileptics: Valproate, Carbamazepine, Phenytoin, Levetiracetam",
            "Newer Antiepileptics: Lamotrigine, Lacosamide, Topiramate",
            "Parkinson's Drugs: Levodopa/Carbidopa, DA Agonists, MAO-B Inhibitors",
            "Antipsychotics: Typical (Haloperidol) vs Atypical (Clozapine, Olanzapine)",
            "Antipsychotic Side Effects: EPS, Tardive Dyskinesia, NMS, Metabolic Syndrome",
            "SSRIs & SNRIs: Mechanism, Indications & Sexual Side Effects",
            "TCAs & MAOIs: Uses, Overdose & Drug Interactions",
            "Mood Stabilizers: Lithium Toxicity & Monitoring",
            "Opioid Analgesics: Morphine, Fentanyl, Methadone & Naloxone",
            "NSAIDs: COX Inhibition, GI Side Effects & Renal Toxicity",
            "Local Anesthetics: Esters vs Amides & Toxicity",
            "General Anesthetics: Inhalational (MAC) & Intravenous Agents",
            "Neuromuscular Blocking Agents: Depolarizing vs Non-depolarizing",
            "Beta-Lactam Antibiotics: Penicillins, Cephalosporins & Carbapenems",
            "Vancomycin: MRSA Coverage, Infusion Reactions & Monitoring",
            "Macrolides, Tetracyclines & Aminoglycosides",
            "Fluoroquinolones, Metronidazole & Clindamycin",
            "Trimethoprim-Sulfamethoxazole (TMP-SMX)",
            "Antitubercular Drugs: RIPE Regimen & Side Effects",
            "Antifungals: Azoles, Polyenes & Echinocandins",
            "Antivirals: Acyclovir, Oseltamivir, Antiretrovirals (HAART Classes)",
            "Antiparasitics: Chloroquine, Metronidazole, Albendazole & Ivermectin",
            "Cancer Chemotherapy: Alkylating Agents, Antimetabolites & Toxicities",
            "Targeted Cancer Therapy: Imatinib, Trastuzumab, Bevacizumab",
            "Immunosuppressants: Cyclosporine, Tacrolimus, Azathioprine, mTOR Inhibitors",
            "Biologics: TNF-alpha Inhibitors, IL Inhibitors & Mechanism",
            "Immunoglobulins: IVIG Uses & Rh Immune Globulin",
            "Drug Toxicology: Acetaminophen, Salicylate, Digoxin & TCA Overdose"
        ],
        "requiredLevel": 12,
        "icon": "💊"
    },

    "Obstetrics & Gynecology": {
        diseases: [
            "Normal Pregnancy: Physiologic Changes by Trimester",
            "Prenatal Care: Schedule, Labs & Ultrasound Timing",
            "First Trimester Screening: NIPT, Nuchal Translucency",
            "Second Trimester Anomaly Scan & Quad Screen",
            "Nausea & Vomiting of Pregnancy vs Hyperemesis Gravidarum",
            "Gestational Diabetes: Screening (GCT), OGTT & Management",
            "Preeclampsia: Diagnostic Criteria & Antihypertensive Therapy",
            "Severe Preeclampsia & Eclampsia: Magnesium Sulfate Protocol",
            "HELLP Syndrome: Lab Criteria & Delivery Indications",
            "Chronic Hypertension in Pregnancy",
            "Preterm Labor: Definition, Risk Factors & Tocolytics",
            "Premature Rupture of Membranes (PROM) & Preterm PROM",
            "Intrauterine Growth Restriction (IUGR) & Doppler Assessment",
            "Post-Term Pregnancy: Complications & Induction",
            "Placenta Previa: Types & Antepartum Bleeding",
            "Placental Abruption: Concealed vs Revealed Hemorrhage",
            "Placenta Accreta Spectrum: Accreta, Increta & Percreta",
            "Ectopic Pregnancy: Diagnosis, Medical (Methotrexate) vs Surgical",
            "Spontaneous Abortion: Threatened, Inevitable, Incomplete, Complete & Missed",
            "Recurrent Pregnancy Loss: Evaluation & Causes",
            "Gestational Trophoblastic Disease: Hydatidiform Mole & Choriocarcinoma",
            "Multiple Gestations: Twin Types, Complications & Management",
            "Oligohydramnios & Polyhydramnios",
            "Fetal Monitoring: Non-Stress Test & Biophysical Profile",
            "Intrapartum Fetal Heart Rate Interpretation: Categories I–III",
            "Normal Labor: Stages & Active Management",
            "Dystocia: Causes & Oxytocin Augmentation",
            "Shoulder Dystocia: McRoberts & HELPERR Maneuvers",
            "Umbilical Cord Prolapse",
            "Cesarean Delivery: Indications, Types & Complications",
            "VBAC (Vaginal Birth After Cesarean): Eligibility & Risks",
            "Assisted Vaginal Delivery: Forceps & Vacuum",
            "Postpartum Hemorrhage: TONE Causes & Uterotonic Agents",
            "Uterine Atony: Risk Factors & Bimanual Massage",
            "Postpartum Infections: Endometritis, Wound Infection, Mastitis",
            "Postpartum Depression & Psychosis",
            "Breastfeeding: Benefits, Technique & Common Problems",
            "Menstrual Cycle: Follicular, Ovulation & Luteal Phases",
            "Dysmenorrhea: Primary vs Secondary (Endometriosis)",
            "Abnormal Uterine Bleeding: PALM-COEIN Classification",
            "Menorrhagia: Evaluation & Treatment",
            "Polycystic Ovary Syndrome (PCOS): Rotterdam Criteria & Management",
            "Endometriosis: Diagnosis by Laparoscopy & Treatment",
            "Uterine Fibroids: Symptoms, Imaging & Management Options",
            "Ovarian Cysts: Functional vs Pathologic, ADNEX Model",
            "Ovarian Torsion: Diagnosis & Surgical Management",
            "Pelvic Inflammatory Disease (PID): Criteria & Antibiotic Regimens",
            "Vaginitis: Bacterial Vaginosis, Candidiasis & Trichomoniasis",
            "Sexually Transmitted Infections: Chlamydia, Gonorrhea, Syphilis, Herpes, HPV",
            "Cervical Cancer Screening: Pap Smear, HPV Testing & Colposcopy",
            "Cervical Dysplasia (CIN): Bethesda Classification & LEEP",
            "Cervical Cancer: FIGO Staging & Treatment",
            "Endometrial Cancer: Type I & II, Diagnosis & Management",
            "Ovarian Cancer: BRCA Mutations, CA-125 & Debulking Surgery",
            "Vulvar Cancer & Lichen Sclerosus",
            "Vaginal Cancer",
            "Infertility: Female & Male Factors, IVF Indications",
            "Menopause: Symptoms, HRT Risks & Benefits",
            "Pelvic Organ Prolapse: Cystocele, Rectocele & Uterovaginal",
            "Urinary Incontinence: Stress vs Urge & Management",
            "Contraception: Combined OCP, Progestin-Only, IUD, Implant & Sterilization",
            "Emergency Contraception: Levonorgestrel & Cu-IUD",
            "Female Sexual Dysfunction"
        ],
        "requiredLevel": 54,
        "icon": "🤰"
    },

    "Psychiatry": {
        diseases: [
            "Mental Status Examination (MSE): Components & Documentation",
            "Psychiatric Interview Techniques & Therapeutic Alliance",
            "Major Depressive Disorder: DSM-5 Criteria & Treatment Algorithm",
            "Persistent Depressive Disorder (Dysthymia)",
            "Bipolar I Disorder: Manic Episode Criteria & Mood Stabilizers",
            "Bipolar II Disorder: Hypomania vs Mania",
            "Cyclothymic Disorder",
            "Schizophrenia: Positive, Negative & Cognitive Symptoms",
            "Schizoaffective Disorder",
            "Delusional Disorder: Types (Persecutory, Erotomanic, Grandiose)",
            "Brief Psychotic Disorder & Schizophreniform Disorder",
            "Obsessive-Compulsive Disorder (OCD): ERP & SSRI Treatment",
            "Body Dysmorphic Disorder",
            "Hoarding Disorder",
            "Panic Disorder: Diagnosis & SSRI/Benzodiazepine Use",
            "Agoraphobia",
            "Social Anxiety Disorder",
            "Specific Phobias",
            "Generalized Anxiety Disorder: GAD-7 & CBT",
            "PTSD: DSM-5 Criteria, EMDR & Prazosin for Nightmares",
            "Acute Stress Disorder",
            "Adjustment Disorder",
            "Somatic Symptom Disorder",
            "Illness Anxiety Disorder (Hypochondriasis)",
            "Functional Neurological Symptom Disorder (Conversion Disorder)",
            "Factitious Disorder & Malingering",
            "Dissociative Identity Disorder",
            "Dissociative Amnesia & Fugue",
            "Depersonalization-Derealization Disorder",
            "Anorexia Nervosa: Restricting vs Binge-Purge Subtypes",
            "Bulimia Nervosa: DSM-5 Criteria & CBT",
            "Binge Eating Disorder",
            "Avoidant/Restrictive Food Intake Disorder (ARFID)",
            "Insomnia Disorder: CBT-I & Sleep Hygiene",
            "Obstructive Sleep Apnea: Psychiatric Implications",
            "Narcolepsy: Cataplexy & Orexin Deficiency",
            "Restless Legs Syndrome",
            "Alcohol Use Disorder: CAGE, AUDIT & Withdrawal (CIWA)",
            "Opioid Use Disorder: COWS Scale, Methadone & Buprenorphine",
            "Stimulant Use Disorder: Cocaine, Amphetamines",
            "Cannabis Use Disorder",
            "Sedative-Hypnotic Use Disorder: Benzodiazepine Withdrawal",
            "Nicotine Dependence & Cessation Pharmacotherapy",
            "Personality Disorders: Cluster A (Paranoid, Schizoid, Schizotypal)",
            "Personality Disorders: Cluster B (Antisocial, Borderline, Histrionic, Narcissistic)",
            "Personality Disorders: Cluster C (Avoidant, Dependent, OC PD)",
            "Borderline Personality Disorder: DBT Framework",
            "Delirium: Hyperactive vs Hypoactive, ICU & Elderly",
            "Dementia: Alzheimer's, Vascular, Lewy Body, Frontotemporal",
            "Mild Cognitive Impairment",
            "Intellectual Disability",
            "Autism Spectrum Disorder: Adult Presentation & Support",
            "ADHD in Adults: Stimulant & Non-stimulant Treatment",
            "Tourette's Disorder & Tic Disorders",
            "Neuroleptic Malignant Syndrome (NMS): Fever, Rigidity & CK",
            "Serotonin Syndrome: Hunter Criteria & Cyproheptadine",
            "Antidepressant Discontinuation Syndrome",
            "Lithium Toxicity: Monitoring & Management",
            "Tardive Dyskinesia: Valbenazine & VMAT2 Inhibitors",
            "Suicidal Ideation & Risk Assessment: Columbia Protocol",
            "Homicidal Ideation & Violence Risk: Tarasoff Duty to Warn",
            "Electroconvulsive Therapy (ECT): Indications & Procedure",
            "Transcranial Magnetic Stimulation (TMS)",
            "Ketamine & Esketamine for Treatment-Resistant Depression",
            "Psychotherapy Modalities: CBT, DBT, Psychodynamic, ACT",
            "Psychiatric Emergencies: Agitation Management",
            "Involuntary Holds & Competency Assessment",
            "Forensic Psychiatry: Insanity Defense & Criminal Responsibility",
            "Consultation-Liaison Psychiatry",
            "Geriatric Psychiatry: Depression, Delirium & Dementia in Elderly",
            "Child & Adolescent Psychiatry Overview"
        ],
        "requiredLevel": 57,
        "icon": "🧠"
    },

    // ==================== LEVEL 5 ====================
    "Dermatology": {
        diseases: [
            "Skin Anatomy: Epidermis, Dermis & Hypodermis",
            "Dermatologic Terminology: Macule, Papule, Vesicle, Bulla, Plaque, Wheal",
            "Acne Vulgaris: Comedonal, Inflammatory & Nodulocystic",
            "Rosacea: Subtypes & Topical/Oral Management",
            "Perioral Dermatitis",
            "Hidradenitis Suppurativa: Hurley Staging & Biologic Therapy",
            "Psoriasis: Plaque, Guttate, Pustular & Erythrodermic Types",
            "Psoriatic Arthritis Association",
            "Atopic Dermatitis (Eczema): Pathogenesis, Triggers & Step Therapy",
            "Contact Dermatitis: Allergic (Type IV) vs Irritant",
            "Seborrheic Dermatitis: Dandruff & Cradle Cap",
            "Nummular Dermatitis & Dyshidrotic Eczema",
            "Stasis Dermatitis & Venous Leg Ulcers",
            "Urticaria: Acute vs Chronic, IgE-Mediated & Physical Triggers",
            "Hereditary Angioedema: C1-Inhibitor Deficiency",
            "Drug Eruptions: Maculopapular, Urticarial & Fixed Drug Eruption",
            "Stevens-Johnson Syndrome (SJS) & Toxic Epidermal Necrolysis (TEN)",
            "DRESS Syndrome (Drug Reaction with Eosinophilia & Systemic Symptoms)",
            "Erythema Multiforme: HSV-Triggered",
            "Lichen Planus: Purple Pruritic Polygonal Papules (6 P's)",
            "Lichen Sclerosus: Vulvar & Penile",
            "Pityriasis Rosea: Herald Patch & Christmas Tree Pattern",
            "Vitiligo: Autoimmune Depigmentation & Repigmentation Therapies",
            "Melasma: Pregnancy Mask & Hydroquinone Treatment",
            "Alopecia Areata: Exclamation Mark Hairs & JAK Inhibitors",
            "Androgenetic Alopecia: Male & Female Pattern",
            "Telogen Effluvium: Triggers & Recovery",
            "Tinea Infections: Corporis, Pedis, Cruris, Capitis & Unguium",
            "Tinea Versicolor: Malassezia & Selenium Sulfide",
            "Cutaneous Candidiasis: Intertrigo & Neonatal Thrush",
            "Viral Warts: Verruca Vulgaris, Plantar & Condyloma Acuminata",
            "Molluscum Contagiosum",
            "Herpes Simplex (Cutaneous): Orolabial & Genital Recurrences",
            "Herpes Zoster (Shingles): Dermatomal Distribution & PHN",
            "Impetigo: Bullous (S. aureus) vs Non-bullous (Strep)",
            "Folliculitis, Furuncle & Carbuncle",
            "Cellulitis & Erysipelas: Differential & Antibiotic Selection",
            "Necrotizing Fasciitis: Surgical Emergency & Type I vs II",
            "Scabies: Burrows, Norwegian Scabies & Permethrin Treatment",
            "Pediculosis Capitis, Corporis & Pubis",
            "Actinic Keratosis: Premalignant Lesion & Field Therapy",
            "Basal Cell Carcinoma: Nodular, Superficial & Morpheaform Types",
            "Squamous Cell Carcinoma: Bowen's Disease & Invasive SCC",
            "Keratoacanthoma",
            "Melanoma: ABCDE Criteria, Breslow Thickness & Staging",
            "Dysplastic Nevi & Melanoma Risk",
            "Seborrheic Keratosis: Stuck-On Appearance",
            "Dermatofibroma: Dimple Sign",
            "Epidermal Inclusion Cysts & Pilar Cysts",
            "Lipoma",
            "Vascular Birthmarks: Hemangiomas, Port-Wine Stains, Pyogenic Granuloma",
            "Bullous Pemphigoid: Linear IgG at BMZ",
            "Pemphigus Vulgaris: Intraepidermal Blisters & Nikolsky Sign",
            "Dermatitis Herpetiformis: Celiac Association & Dapsone",
            "Pyoderma Gangrenosum: Pathergy Phenomenon",
            "Cutaneous Lupus: Discoid & Subacute Types",
            "Systemic Sclerosis Skin Findings: CREST Syndrome",
            "Dermatomyositis: Gottron's Papules & Heliotrope Rash",
            "Diabetic Skin Conditions: Acanthosis Nigricans, NLD, Bullosis Diabeticorum",
            "Pressure Ulcers: NPUAP Staging & Prevention",
            "Wound Care & Topical Therapy Principles",
            "Skin Biopsy Techniques: Shave, Punch & Excisional",
            "Topical Corticosteroids: Potency Classification & Side Effects",
            "Phototherapy: NBUVB & PUVA Indications",
            "Biologics in Dermatology: IL-17, IL-23 & TNF Inhibitors"
        ],
        "requiredLevel": 60,
        "icon": "💅"
    },

    "Radiology": {
        diseases: [
            "Radiographic Physics: X-ray Production & Image Formation",
            "Radiation Safety, Dose Units & ALARA Principle",
            "Contrast Agents: Types, Indications & Adverse Reactions",
            "Chest X-Ray Interpretation: Normal Anatomy & Systematic Approach",
            "Chest X-Ray: Pneumonia Patterns — Lobar, Interstitial & Airspace",
            "Chest X-Ray: Pleural Effusion, Pneumothorax & Mediastinal Shifts",
            "Chest X-Ray: Cardiomegaly, Pulmonary Vascular Congestion",
            "Chest X-Ray: Pulmonary Nodules, Masses & Cavities",
            "Abdominal X-Ray: Bowel Gas Patterns, Obstruction & Free Air",
            "Skeletal Radiography: Fracture Classification & Arthritis Patterns",
            "Bone Tumors on Radiograph: Benign vs Malignant Patterns",
            "CT Physics: Hounsfield Units & Window/Level Settings",
            "CT Head: Stroke — Ischemic (Hypodensity) vs Hemorrhagic (Hyperdensity)",
            "CT Head: Epidural & Subdural Hematoma, SAH",
            "CT Head: Brain Tumors, Abscess & Herniation Patterns",
            "CT Head: Hydrocephalus & Midline Shift",
            "CT Chest: Pulmonary Embolism Protocol & Clot Burden",
            "CT Chest: Lung Nodule Assessment — Fleischner Society Guidelines",
            "CT Chest: Interstitial Lung Disease Patterns (UIP, NSIP, HP)",
            "CT Chest: Aortic Dissection & Aneurysm",
            "CT Abdomen/Pelvis: Appendicitis & Perforation",
            "CT Abdomen/Pelvis: Diverticulitis & Hinchey Classification",
            "CT Abdomen/Pelvis: Renal & Ureteral Calculi (Non-contrast)",
            "CT Abdomen/Pelvis: Liver Masses — HCC, Metastases, Hemangioma",
            "CT Abdomen/Pelvis: Pancreatic Pathology",
            "CT Angiography: Coronary, Pulmonary & Peripheral Vasculature",
            "MRI Physics: T1, T2, FLAIR, DWI & ADC Maps",
            "MRI Brain: Stroke DWI/ADC, T2 Hyperintensities & Enhancement",
            "MRI Brain: Tumor Characterization — Primary vs Metastatic",
            "MRI Brain: Multiple Sclerosis — McDonald Criteria & Lesion Location",
            "MRI Brain: Dementia Patterns — Atrophy Distribution",
            "MRI Brain: Posterior Fossa & Brainstem Lesions",
            "MRI Spine: Disc Herniation & Nerve Root Compression Levels",
            "MRI Spine: Spinal Stenosis, Cord Compression & Myelopathy",
            "MRI Spine: Vertebral Fractures, Spondylolisthesis & Tumors",
            "MRI Spine: Spinal Cord Lesions — MS, Transverse Myelitis",
            "MRI Musculoskeletal: Ligament & Tendon Tears (ACL, Rotator Cuff)",
            "MRI Musculoskeletal: Cartilage Injury & Bone Marrow Edema",
            "MRI Pelvis: Prostate, Endometrial & Cervical Cancer Staging",
            "Ultrasound Physics: B-mode, Doppler & Artifacts",
            "Abdominal Ultrasound: Gallstones, Cholecystitis & CBD Dilation",
            "Abdominal Ultrasound: Liver, Spleen & Kidney Pathology",
            "Renal Ultrasound: Hydronephrosis & Renal Cysts",
            "Pelvic Ultrasound: Uterine, Ovarian & First Trimester OB",
            "FAST Exam (Point-of-Care): Free Fluid in Trauma",
            "Thyroid & Neck Ultrasound: TIRADS Classification",
            "Breast Ultrasound: ACR BI-RADS Classification",
            "Vascular Doppler: DVT, Carotid Stenosis & Renal Artery Stenosis",
            "Testicular Ultrasound: Torsion vs Epididymoorchitis",
            "Mammography: Screening vs Diagnostic, BIRADS 0–6",
            "Mammography: Calcification Types — Benign vs Suspicious",
            "Nuclear Medicine: Technetium-99m & PET Tracers",
            "PET/CT in Oncology: Staging, Response & Recurrence",
            "Bone Scan: Metastases, Stress Fractures & Osteomyelitis",
            "V/Q Scan for Pulmonary Embolism: PIOPED Criteria",
            "DEXA Scan: Osteoporosis T-score & Z-score Interpretation",
            "Fluoroscopy: Upper GI Series, Barium Enema & VCUG",
            "Interventional Radiology: CT/US-Guided Biopsy & Drainage",
            "Interventional Radiology: TIPS, Embolization & Ablation",
            "Interventional Radiology: Vascular Stenting & IVC Filter",
            "Pediatric Radiology: Developmental Considerations & Dose Reduction",
            "Neuroradiology: Aneurysm Coiling vs Clipping, AVM",
            "Cross-Sectional Anatomy: CT & MRI Correlation",
            "AI & Machine Learning Applications in Radiology"
        ],
        "requiredLevel": 63,
        "icon": "🩻"
    },

    "Pathology": {
        diseases: [
            "Cell Injury: Causes, Reversible vs Irreversible, Apoptosis vs Necrosis",
            "Necrosis Types: Coagulative, Liquefactive, Caseous, Fat, Fibrinoid, Gangrenous",
            "Inflammation: Acute (Vascular, Cellular) & Cardinal Signs",
            "Chronic Inflammation: Granuloma Formation (TB, Sarcoid, Foreign Body)",
            "Wound Healing: Primary vs Secondary Intention, Keloid vs Hypertrophic Scar",
            "Cellular Adaptations: Hypertrophy, Hyperplasia, Atrophy, Metaplasia, Dysplasia",
            "Neoplasia: Benign vs Malignant, Grading & Staging (TNM)",
            "Carcinogenesis: Oncogenes (RAS, MYC), Tumor Suppressor Genes (p53, RB, BRCA)",
            "Tumor Invasion & Metastasis Mechanisms",
            "Immunopathology: Hypersensitivity Types I–IV",
            "Autoimmune Disease Mechanisms: Molecular Mimicry & Epitope Spreading",
            "Transplant Rejection: Hyperacute, Acute & Chronic",
            "Amyloidosis: AL, AA & Organ Involvement",
            "Hemodynamic Disorders: Edema, Thrombosis, Embolism, Infarction",
            "Shock: Classification, Pathophysiology & Morphologic Changes",
            "Cardiovascular Pathology: Atherosclerosis Pathogenesis & Plaque Rupture",
            "Myocardial Infarction: Gross & Microscopic Timeline of Changes",
            "Cardiomyopathy Pathology: Dilated, Hypertrophic & Restrictive",
            "Endocarditis Pathology: Vegetations on Valves",
            "Pulmonary Pathology: Emphysema, Chronic Bronchitis & Histologic Differences",
            "Pneumonia Pathology: Lobar (Stages), Bronchopneumonia & Interstitial",
            "Lung Cancer Pathology: Adenocarcinoma, SCC, SCLC & Large Cell",
            "Pleural & Mediastinal Pathology",
            "Gastrointestinal Pathology: Peptic Ulcer, IBD vs IBS Histology",
            "Colorectal Adenoma-Carcinoma Sequence: FAP & HNPCC",
            "Hepatic Pathology: Liver Fibrosis Stages, Cirrhosis & Portal Hypertension",
            "Viral Hepatitis Histology: Ballooning, Ground-Glass Hepatocytes",
            "NAFLD/NASH Pathology: Steatosis vs Steatohepatitis",
            "Hepatocellular Carcinoma Pathology",
            "Pancreatic Pathology: Adenocarcinoma, Cystic Tumors & Insulinoma",
            "Renal Pathology: Glomerular Diseases by Light, IF & EM Patterns",
            "Nephrotic vs Nephritic Pattern Diseases",
            "Renal Cell Carcinoma: Clear Cell, Papillary & Chromophobe Types",
            "Urothelial (Transitional Cell) Carcinoma: Bladder & Upper Tract",
            "Endocrine Pathology: Thyroid Nodule Classification & Bethesda System",
            "Thyroid Cancer: Papillary (Psamomma Bodies), Follicular, Medullary, Anaplastic",
            "Adrenal Pathology: Pheochromocytoma, Neuroblastoma, Adrenocortical Carcinoma",
            "Pituitary Adenoma Types & Hormonal Syndromes",
            "Hematopathology: Acute Leukemia (ALL vs AML) — Morphology & Flow Cytometry",
            "Chronic Leukemia: CML (Philadelphia Chromosome) & CLL",
            "Lymphoma Pathology: Hodgkin (Reed-Sternberg) vs Non-Hodgkin",
            "Multiple Myeloma: Plasma Cells, Rouleaux & Monoclonal Spike",
            "Coagulation Disorder Pathology: DIC, TTP & HUS",
            "Bone & Soft Tissue Tumors: Osteosarcoma, Ewing Sarcoma, Chondrosarcoma",
            "CNS Pathology: Astrocytoma, Glioblastoma (Pseudopalisading), Meningioma",
            "Prion Diseases: Spongiform Encephalopathy & Florid Plaques",
            "Neuropathology: Alzheimer (Plaques & Tangles), Parkinson (Lewy Bodies)",
            "Skin Pathology: Melanoma Breslow Thickness, BCC vs SCC Histology",
            "Gynecologic Pathology: CIN Grading, Endometrial Hyperplasia & Cancer",
            "Breast Cancer Pathology: DCIS, IDC & Molecular Subtypes (ER, PR, HER2)",
            "Prostate Cancer: Gleason Score & Grading Groups",
            "Testicular Tumors: Seminoma vs Non-seminoma",
            "Immunohistochemistry Panels: Common Tumor Markers (PSA, CEA, AFP, CA-125)",
            "Cytopathology: Pap Test Bethesda System & FNA Adequacy",
            "Molecular Pathology: Mutation Analysis, FISH & NGS in Cancer",
            "Forensic Pathology: Time of Death, Injury Patterns & Cause vs Manner of Death",
            "Autopsy Technique & Gross Organ Examination",
            "Laboratory Quality Control & Pre-analytical Variables"
        ],
        "requiredLevel": 16,
        "icon": "🔬"
    },

    // ==================== LEVEL 6–15 ====================
    "Cardiology": {
        diseases: [
            "ECG: Rate, Rhythm, Axis, Intervals & Morphology",
            "ECG: STEMI Patterns & Localization",
            "ECG: Arrhythmia Recognition — AF, SVT, VT, VF, Heart Blocks",
            "Acute Coronary Syndrome: STEMI vs NSTEMI vs Unstable Angina",
            "Myocardial Infarction: Complications (MR, VSD, Free Wall Rupture, Aneurysm)",
            "TIMI & GRACE Risk Scores",
            "Heart Failure with Reduced EF (HFrEF): GDMT",
            "Heart Failure with Preserved EF (HFpEF): Diagnosis & Treatment",
            "Acute Decompensated Heart Failure: Diuresis & Vasodilators",
            "Cardiogenic Shock: Inotropes & Mechanical Support",
            "Dilated Cardiomyopathy: Causes & Prognosis",
            "Hypertrophic Cardiomyopathy: LVOT Obstruction & SCD Prevention",
            "Restrictive Cardiomyopathy: Amyloid & Sarcoid Causes",
            "Arrhythmogenic Right Ventricular Dysplasia (ARVD)",
            "Atrial Fibrillation: CHA2DS2-VASc Score & Anticoagulation",
            "Atrial Flutter: Sawtooth Pattern & Catheter Ablation",
            "Supraventricular Tachycardia (SVT): AVNRT, AVRT & Adenosine",
            "Wolff-Parkinson-White Syndrome: Delta Wave & Accessory Pathway",
            "Ventricular Tachycardia: Monomorphic vs Polymorphic",
            "Torsades de Pointes: Long QT Causes & Magnesium Treatment",
            "Ventricular Fibrillation & Sudden Cardiac Death",
            "Complete Heart Block: Indications for Pacemaker",
            "Sick Sinus Syndrome",
            "Aortic Stenosis: Valve Area, Mean Gradient & TAVR vs SAVR",
            "Aortic Regurgitation: Acute vs Chronic & Surgical Timing",
            "Mitral Stenosis: Rheumatic Etiology & Commissurotomy",
            "Mitral Regurgitation: Primary (Myxomatous) vs Secondary",
            "Tricuspid & Pulmonic Valve Disease",
            "Infective Endocarditis: Duke Criteria, Organisms & Antibiotic Regimens",
            "Non-Infective Endocarditis: Libman-Sacks & Marantic",
            "Acute Pericarditis: Causes, ECG Changes & NSAIDs/Colchicine",
            "Pericardial Effusion & Cardiac Tamponade: Beck's Triad & Pericardiocentesis",
            "Constrictive Pericarditis vs Restrictive Cardiomyopathy",
            "Myocarditis: Viral Causes, Dallas Criteria & MRI",
            "Aortic Dissection: Stanford A vs B & Management",
            "Thoracic Aortic Aneurysm",
            "Abdominal Aortic Aneurysm: Screening & Endovascular Repair",
            "Pulmonary Hypertension: WHO Classification I–V & Targeted Therapy",
            "Peripheral Artery Disease: ABI, Rutherford Classification & Revascularization",
            "Deep Vein Thrombosis: Wells Score & Anticoagulation Duration",
            "Pulmonary Embolism: Simplified PESI & Systemic Thrombolysis Criteria",
            "Familial Hypercholesterolemia: LDL-C Thresholds & PCSK9 Inhibitors",
            "Metabolic Syndrome & Cardiovascular Risk",
            "Hypertensive Crisis: Labetalol, Nicardipine & Nitroprusside",
            "Adult Congenital Heart Disease: Eisenmenger Syndrome",
            "Channelopathies: Long QT, Brugada & CPVT Syndrome",
            "Cardiac Sarcoidosis & Cardiac Amyloidosis (ATTR & AL)",
            "Cardiovascular Risk Assessment: Pooled Cohort Equations",
            "Echocardiography: TTE vs TEE, Valvular & Function Assessment",
            "Cardiac MRI: Viability, Cardiomyopathy & Pericardium",
            "Coronary Angiography & PCI: Drug-Eluting Stents & Restenosis",
            "TAVR & Transcatheter Structural Interventions",
            "Cardiac Resynchronization Therapy & ICD",
            "Heart Transplantation & Mechanical Circulatory Support (LVAD)",
            "Cardiac Rehabilitation & Secondary Prevention"
        ],
        "requiredLevel": 36,
        "icon": "❤️"
    },

    "Pulmonology": {
        diseases: [
            "Pulmonary Function Tests: Spirometry, DLCO & Interpretation",
            "ABG Interpretation: Acid-Base Disorders & Oxygenation",
            "COPD: GOLD Staging, Phenotypes & Escalating Therapy",
            "COPD Exacerbation: Antibiotic Criteria & NIV",
            "Asthma: Step Therapy, Severe Asthma & Biologic Agents",
            "Exercise-Induced Bronchoconstriction",
            "Bronchiectasis: CF vs Non-CF, Imaging & Airway Clearance",
            "Cystic Fibrosis: CFTR Modulators (Ivacaftor, Elexacaftor-Tezacaftor)",
            "Pulmonary Embolism: Risk Stratification, Catheter-Directed Therapy",
            "Chronic Thromboembolic Pulmonary Hypertension (CTEPH)",
            "Pulmonary Arterial Hypertension: ERA, PDE5 Inhibitors & Prostacyclins",
            "ARDS: Berlin Definition, Ventilator Strategy & Prone Positioning",
            "Community-Acquired Pneumonia: PSI/PORT Score & CURB-65",
            "Hospital-Acquired & Ventilator-Associated Pneumonia",
            "Aspiration Pneumonia & Pneumonitis",
            "Pneumocystis Pneumonia (PCP): BAL Diagnosis & TMP-SMX",
            "Tuberculosis: Primary, Reactivation, Miliary & LTBI",
            "Multidrug-Resistant TB (MDR-TB) & Extensively Drug-Resistant TB",
            "Nontuberculous Mycobacteria: MAC, M. abscessus",
            "Histoplasmosis, Coccidioidomycosis & Blastomycosis",
            "Invasive Aspergillosis: Halo Sign & Voriconazole",
            "Idiopathic Pulmonary Fibrosis (IPF): UIP Pattern & Antifibrotics",
            "Nonspecific Interstitial Pneumonia (NSIP): CTD-ILD",
            "Hypersensitivity Pneumonitis: Acute, Subacute & Chronic",
            "Cryptogenic Organizing Pneumonia (COP)",
            "Sarcoidosis: Pulmonary Staging & Steroid Indications",
            "Pulmonary Langerhans Cell Histiocytosis",
            "Lymphangioleiomyomatosis (LAM): TSC Association & Sirolimus",
            "Pulmonary Alveolar Proteinosis: Whole Lung Lavage",
            "Eosinophilic Lung Diseases: Loeffler, CEP, AEP",
            "Occupational Lung Diseases: Asbestosis, Silicosis, Berylliosis",
            "Pleural Effusion: Light's Criteria — Exudate vs Transudate",
            "Pleural Empyema: Drainage Indications & Fibrinolysis",
            "Malignant Pleural Effusion & Mesothelioma",
            "Spontaneous Pneumothorax: Primary vs Secondary, PSP Guidelines",
            "Obstructive Sleep Apnea: AHI, CPAP Titration & Cardiovascular Risk",
            "Obesity Hypoventilation Syndrome: CPAP vs BiPAP",
            "Central Sleep Apnea & Cheyne-Stokes Respiration",
            "Lung Cancer: Small Cell vs Non-Small Cell, Staging & Treatment",
            "Lung Nodule Work-Up: Fleischner Guidelines & PET/CT",
            "Bronchoscopy: Diagnostic & Therapeutic Indications",
            "EBUS & Navigational Bronchoscopy for Staging",
            "Thoracentesis: Technique, LDH/Protein Criteria",
            "Chest Tube: Indications, Types & Management",
            "Mechanical Ventilation: Volume vs Pressure Control, Weaning",
            "Non-Invasive Ventilation: CPAP, BiPAP & HFNC",
            "Pulmonary Rehabilitation: Exercise Prescription & Outcomes"
        ],
        "requiredLevel": 39,
        "icon": "🫁"
    },

    "Gastroenterology": {
        diseases: [
            "Esophageal Motility: Achalasia, Diffuse Spasm & Ineffective Motility",
            "GERD: Los Angeles Classification & Refractory Management",
            "Barrett's Esophagus: Surveillance Protocol & Ablation",
            "Esophageal Cancer: SCC vs Adenocarcinoma, Staging & Endoscopic Resection",
            "Eosinophilic Esophagitis: Rings, Furrows & Steroid Treatment",
            "Mallory-Weiss Tear & Boerhaave Syndrome",
            "Esophageal Varices: Prophylactic Beta-Blockers & Band Ligation",
            "Peptic Ulcer Disease: H. pylori Testing & Eradication Regimens",
            "Zollinger-Ellison Syndrome: Gastrinoma & Multiple PUD",
            "Gastritis: H. pylori, Autoimmune (Pernicious Anemia) & NSAID",
            "Gastroparesis: Diabetic Cause, Scintigraphy & Metoclopramide",
            "Celiac Disease: Anti-TTG IgA, Duodenal Biopsy & Gluten-Free Diet",
            "Crohn's Disease: Transmural, Skip Lesions, Cobblestone & Fistulas",
            "Ulcerative Colitis: Mucosal, Continuous from Rectum & Toxic Megacolon",
            "IBD Extraintestinal Manifestations: Eye, Skin, Joint & Liver",
            "Microscopic Colitis: Collagenous & Lymphocytic",
            "Irritable Bowel Syndrome: ROME IV Criteria & Management",
            "Functional Dyspepsia",
            "Small Bowel Malabsorption: Celiac, Tropical Sprue, Whipple Disease",
            "Small Intestinal Bacterial Overgrowth (SIBO): Breath Test & Rifaximin",
            "Lactose Intolerance & Fructose Malabsorption",
            "Short Bowel Syndrome",
            "Upper GI Bleeding: Rockford & Glasgow-Blatchford Scores",
            "Variceal Hemorrhage: Terlipressin, Octreotide & TIPS",
            "Lower GI Bleeding: Diverticular, Angiodysplasia & AVM",
            "Obscure GI Bleeding: Capsule Endoscopy & DBE",
            "Colorectal Cancer: Lynch Syndrome, FAP, Staging & Surgical Resection",
            "Colorectal Polyps: Adenoma-Carcinoma Sequence & Serrated Pathway",
            "Colon Cancer Screening: Colonoscopy, FIT & Cologuard",
            "Diverticulosis & Diverticulitis: Complicated vs Uncomplicated",
            "Acute Mesenteric Ischemia: Embolus, Thrombosis & NOMI",
            "Ischemic Colitis",
            "Gastrointestinal Infections: C. diff, Salmonella, Shigella, Campylobacter",
            "Clostridium difficile: CDI Severity Classification & Fidaxomicin/FMT",
            "Acute Pancreatitis: Etiology, Severity (Revised Atlanta) & Nutrition",
            "Chronic Pancreatitis: TIGAR-O Classification, Pain & Pancreatic Enzyme Replacement",
            "Pancreatic Cystic Lesions: IPMN, MCN & Serous Cystadenoma",
            "Acute Liver Failure: Etiology, King's College Criteria & Transplant",
            "Chronic Hepatitis B: Phases, HBeAg & Antiviral Therapy Criteria",
            "Chronic Hepatitis C: Genotypes, Fibrosis Staging & DAA Therapy",
            "Alcoholic Liver Disease: Steatosis, Hepatitis (Maddrey Score) & Cirrhosis",
            "NAFLD/NASH: Scoring Systems (FIB-4, NFS) & Emerging Therapies",
            "Autoimmune Hepatitis: Type I vs II, ANA/ASMA & Steroid Response",
            "Primary Biliary Cholangitis (PBC): AMA, Itching & Ursodeoxycholic Acid",
            "Primary Sclerosing Cholangitis (PSC): MRCP, Dominant Stricture & Cholangiocarcinoma",
            "Wilson's Disease: Kayser-Fleischer Rings & D-Penicillamine",
            "Hereditary Hemochromatosis: HFE Mutation, Ferritin & Phlebotomy",
            "Alpha-1 Antitrypsin Deficiency: PiZZ & Liver/Lung Manifestations",
            "Cirrhosis Complications: Ascites, SBP, HRS, HE & Portal Hypertension",
            "Hepatocellular Carcinoma: Surveillance, BCLC Staging & Locoregional Therapy",
            "Cholangiocarcinoma: Intrahepatic, Perihilar (Klatskin) & Distal",
            "ERCP: Indications, Technique & Complications",
            "EUS: Pancreatobiliary Staging & FNA",
            "Colonoscopy: Quality Indicators, Polypectomy & Complications",
            "Paracentesis: Diagnostic & Therapeutic, Cell Count Interpretation"
        ],
        "requiredLevel": 42,
        "icon": "🍎"
    },

    "Nephrology": {
        diseases: [
            "GFR Calculation: CKD-EPI & MDRD Formulas",
            "Urinalysis Interpretation: Casts, Protein, Hematuria & Microscopy",
            "AKI: KDIGO Classification & Pre-renal, Intrinsic, Post-renal",
            "AKI: ATN Pathophysiology, Muddy Brown Casts & Recovery",
            "AKI: Contrast-Induced Nephropathy Prevention",
            "CKD: KDIGO Staging (GFR & Albuminuria), Complications & Management",
            "CKD-MBD: Calcium, Phosphorus, PTH Dysregulation & Renal Osteodystrophy",
            "Hypertension in CKD: RAAS Blockade & Blood Pressure Targets",
            "Diabetic Nephropathy: Microalbuminuria, GFR Decline & SGLT2 Inhibitors",
            "Nephrotic Syndrome: Edema, Hypoalbuminemia, Proteinuria & Hyperlipidemia",
            "Minimal Change Disease: Steroid Response & Relapse",
            "Focal Segmental Glomerulosclerosis (FSGS): Primary vs Secondary",
            "Membranous Nephropathy: PLA2R Antibody & Rituximab",
            "Membranoproliferative GN: Type I, II & III",
            "IgA Nephropathy: Macroscopic Hematuria after URI & Oxford Classification",
            "Henoch-Schönlein Purpura Nephritis",
            "Post-Streptococcal GN: Hump-Shaped Deposits & Full-House IF in Lupus Nephritis",
            "Lupus Nephritis: ISN/RPS Class I–VI & Hydroxychloroquine",
            "ANCA-Associated Vasculitis: GPA, MPA & EGPA — Pauci-Immune GN",
            "Anti-GBM Disease (Goodpasture): Linear IgG & Pulmonary Hemorrhage",
            "Rapidly Progressive GN (RPGN): Crescentic GN Pattern",
            "Tubulointerstitial Nephritis: Drug-Induced & Sarcoid",
            "Polycystic Kidney Disease: ADPKD (PKD1/PKD2) & Tolvaptan",
            "Renovascular Hypertension: Renal Artery Stenosis & Fibromuscular Dysplasia",
            "Thrombotic Microangiopathy: TTP, HUS & aHUS",
            "Rhabdomyolysis: Pigmented Casts & Aggressive Hydration",
            "Hyponatremia: Hypovolemic, Euvolemic (SIADH) & Hypervolemic Causes",
            "Hypernatremia: Free Water Deficit & Correction Rate",
            "Hypokalemia: ECG Changes & Causes (GI, Renal, Redistribution)",
            "Hyperkalemia: ECG Changes, Kayexalate, Patiromer & Emergency Management",
            "Hypocalcemia: Hypoparathyroidism, Vitamin D Deficiency & Trousseau Sign",
            "Hypercalcemia: Malignancy vs Hyperparathyroidism & Bisphosphonates",
            "Acid-Base: Anion Gap & Non-Anion Gap Metabolic Acidosis",
            "Metabolic Alkalosis: Saline-Responsive vs Saline-Resistant",
            "Respiratory Acidosis & Alkalosis: Primary & Compensatory Changes",
            "Renal Calculi: Types (Calcium Oxalate, Uric Acid, Struvite, Cystine), Imaging & Prevention",
            "Renal Cell Carcinoma: Clear Cell, VHL Mutation & Targeted Therapy",
            "Bladder Cancer: Transitional Cell, Grading & TURBT",
            "Hemodialysis: Adequacy (Kt/V), Vascular Access & Complications",
            "Peritoneal Dialysis: CAPD vs APD, Peritonitis Management",
            "Continuous Renal Replacement Therapy (CRRT): CVVHD vs CVVHDF",
            "Kidney Transplantation: UNOS Criteria, HLA Matching & Rejection Types",
            "Immunosuppression Post-Transplant: Calcineurin Inhibitors & Complications",
            "Drug Dosing Adjustments in Renal Impairment"
        ],
        "requiredLevel": 45,
        "icon": "🧪"
    },

    "Endocrinology": {
        diseases: [
            "Hypothalamic-Pituitary Axis: Hormone Loops & Feedback",
            "Pituitary MRI: Microadenoma vs Macroadenoma",
            "Prolactinoma: Dopamine Agonists (Cabergoline) & Fertility",
            "Acromegaly: IGF-1, GH Suppression Test & Somatostatin Analogues",
            "Cushing's Disease: ACTH-Dependent vs Independent Hypercortisolism",
            "Panhypopituitarism: Causes & Hormone Replacement Priority",
            "Diabetes Insipidus: Central vs Nephrogenic, Water Deprivation Test",
            "SIADH: Euvolemic Hyponatremia, Causes & Tolvaptan vs Fluid Restriction",
            "Type 1 Diabetes Mellitus: Autoimmune, GAD Antibodies & Insulin Types",
            "Type 2 Diabetes Mellitus: Advanced Pathophysiology & Complications",
            "Diabetic Ketoacidosis: Anion Gap Acidosis, Potassium Management & Insulin Drip",
            "Hyperosmolar Hyperglycemic State: No Ketones, Profound Dehydration",
            "Hypoglycemia: Insulinoma, Factitious & Reactive",
            "Diabetic Microvascular Complications: Retinopathy, Nephropathy & Neuropathy",
            "Diabetic Macrovascular Complications: CAD, PAD & Stroke Risk",
            "Diabetic Foot: Neuropathic vs Ischemic Ulcer, Charcot Foot",
            "Hypothyroidism: Primary (TSH↑), Secondary & Myxedema Coma",
            "Hyperthyroidism: Graves' Disease, Toxic Adenoma & Jod-Basedow Phenomenon",
            "Thyroid Storm: Burch-Wartofsky Score & PTU/Beta-Blocker/Steroids",
            "Thyroid Nodule Evaluation: ACE TI-RADS, FNA Indications",
            "Thyroid Cancer: Papillary (Most Common), Follicular, Medullary & Anaplastic",
            "Radioactive Iodine (RAI) Therapy: Indications & Precautions",
            "Primary Adrenal Insufficiency (Addison's Disease): Low Cortisol & ACTH Stimulation Test",
            "Secondary & Tertiary Adrenal Insufficiency",
            "Adrenal Crisis: Stress Dosing & IV Hydrocortisone",
            "Cushing's Syndrome: Biochemical Testing Algorithm",
            "Primary Hyperaldosteronism (Conn's): Aldosterone-Renin Ratio & Adrenal Vein Sampling",
            "Pheochromocytoma: 24-hr Urine Catecholamines, Alpha-Block Before Beta-Block",
            "Adrenal Incidentaloma: Evaluation Algorithm & Surgical Criteria",
            "MEN1 Syndrome: Parathyroid, Pituitary & Pancreas (3 P's)",
            "MEN2A & MEN2B: RET Mutation, MTC & Pheochromocytoma",
            "Primary Hyperparathyroidism: Calcium↑, PTH↑ & Parathyroidectomy Criteria",
            "Hypoparathyroidism: Post-surgical & Pseudohypoparathyroidism",
            "Vitamin D Deficiency & Insufficiency: Supplementation Guidelines",
            "Osteoporosis: FRAX Score, DXA & Bisphosphonate, Denosumab, Teriparatide",
            "Paget's Disease of Bone: ALP↑, Mosaic Pattern & Bisphosphonates",
            "Male Hypogonadism: Primary vs Secondary, Testosterone Therapy",
            "Polycystic Ovary Syndrome: Insulin Resistance & Metformin",
            "Carcinoid Tumor: 5-HIAA, Flushing & Octreotide",
            "Neuroendocrine Tumors (NETs): Grading & Somatostatin Receptor Scintigraphy",
            "Obesity: Pathophysiology, BMI Classification & Bariatric Surgery Criteria",
            "Lipodystrophy: Congenital vs Acquired"
        ],
        "requiredLevel": 48,
        "icon": "⚗️"
    },

    // ==================== LEVEL 13–25 ====================
    "Neurology": {
        diseases: [
            "Neurological Examination: Mental Status, Cranial Nerves, Motor, Sensory, Reflexes",
            "Localization of Lesions: Cortex, Capsule, Brainstem, Cerebellum, SC, PNS",
            "Acute Ischemic Stroke: Vascular Territories & NIHSS",
            "Stroke Management: tPA Criteria, Thrombectomy Window & Secondary Prevention",
            "Hemorrhagic Stroke: ICH Score & Hypertension Management",
            "Subarachnoid Hemorrhage: Hunt & Hess Grade, CT Head & Angiography",
            "Transient Ischemic Attack: ABCD2 Score & Dual Antiplatelet",
            "Cerebral Venous Sinus Thrombosis: D-dimer, MRV & Anticoagulation",
            "Carotid Artery Disease: Endarterectomy vs Stenting Criteria",
            "Epilepsy: Classification — Focal, Generalized & Unknown Onset",
            "Seizure Semiology: Tonic-Clonic, Absence, Myoclonic & Focal with Impaired Awareness",
            "Status Epilepticus: Benzodiazepine → Fosphenytoin → Propofol",
            "Epilepsy Surgery: Pre-surgical Evaluation & Outcomes",
            "Migraine: Pathophysiology, Triptan Use & CGRP Antagonists",
            "Cluster Headache: Suicidal Headache, O2 & Verapamil Prophylaxis",
            "Idiopathic Intracranial Hypertension (Pseudotumor Cerebri): Papilledema & Acetazolamide",
            "Giant Cell Arteritis: Temporal Artery Biopsy, ESR & Immediate Steroids",
            "Alzheimer's Disease: Amyloid Cascade, Biomarkers & Cholinesterase Inhibitors",
            "Vascular Dementia: Stepwise Progression & CV Risk Control",
            "Lewy Body Dementia: Visual Hallucinations & DaTscan",
            "Frontotemporal Dementia: Behavioral vs Language Variants",
            "Parkinson's Disease: Bradykinesia, Rigidity, Tremor, Postural Instability & Levodopa",
            "Parkinson's Plus Syndromes: PSP, MSA & CBS",
            "Huntington's Disease: CAG Repeat, Chorea & Psychiatric Features",
            "Essential Tremor: Intention vs Rest & Propranolol",
            "Dystonia: Focal (Torticollis), Segmental & Generalized",
            "Multiple Sclerosis: McDonald Criteria, Relapsing-Remitting & DMTs",
            "Neuromyelitis Optica (Devic's): AQP4-IgG & MOGAD",
            "Guillain-Barré Syndrome: Ascending Paralysis, CSF Albumin-Cell Dissociation & IVIG",
            "CIDP: Steroid vs IVIG vs Plasmapheresis",
            "Myasthenia Gravis: AChR Antibodies, Edrophonium Test & Thymectomy",
            "Lambert-Eaton Syndrome: VGCC Antibodies & Paraneoplastic",
            "Amyotrophic Lateral Sclerosis (ALS): UMN + LMN Signs & Riluzole",
            "Spinal Muscular Atrophy: SMN1 Deletion & Nusinersen",
            "Peripheral Neuropathy: Axonal vs Demyelinating, Length-Dependent",
            "Diabetic Peripheral Neuropathy: Painful & Loss of Protective Sensation",
            "Carpal Tunnel Syndrome: Median Nerve Entrapment",
            "Bell's Palsy: LMN Facial Palsy & Steroids",
            "Trigeminal Neuralgia: Lancinating Pain & Carbamazepine",
            "Brachial Plexus Injuries: Erb's & Klumpke's Palsy",
            "Cervical & Lumbar Radiculopathy: Nerve Root Levels & MRI",
            "CNS Infections: Bacterial Meningitis, Viral Encephalitis, Brain Abscess",
            "Herpes Encephalitis: Temporal Lobe, PCR & Acyclovir",
            "Cryptococcal Meningitis: India Ink, Cryptococcal Antigen & Amphotericin",
            "Neuro-syphilis & Neuro-HIV Complications",
            "CNS Tumors: Glioblastoma (Temozolomide), Meningioma, Metastases",
            "Spinal Cord Tumors: Intramedullary vs Extramedullary",
            "Syringomyelia: Cape-Like Sensory Loss & Chiari Association",
            "Normal Pressure Hydrocephalus: Wet, Wobbly & Wacky Triad",
            "Neurocutaneous Syndromes: NF1, NF2, Tuberous Sclerosis, VHL",
            "Narcolepsy: Cataplexy, Sleep Paralysis & Orexin Deficiency",
            "EEG Interpretation: Normal, Epileptiform & Encephalopathy Patterns",
            "EMG/NCS: Radiculopathy vs Neuropathy vs Myopathy Pattern",
            "Lumbar Puncture: Indications, Technique & CSF Analysis"
        ],
        "requiredLevel": 51,
        "icon": "🧠"
    },

    "Infectious Diseases": {
        diseases: [
            "Principles of Antibiotic Stewardship & De-escalation",
            "Blood Culture Interpretation & Bacteremia Management",
            "Fever of Unknown Origin: Diagnostic Approach",
            "Sepsis: SOFA Score, Source Control & Antibiotic Selection",
            "HIV/AIDS: CD4 Count, Viral Load, WHO Staging & ART Initiation",
            "HIV Opportunistic Infections: CD4 Thresholds & Prophylaxis",
            "PCP, Toxoplasma, CMV Retinitis, Cryptococcus & MAC in HIV",
            "Antiretroviral Therapy: Drug Classes, Combinations & Side Effects",
            "HIV Drug Resistance & Tropism Testing",
            "PrEP & PEP: Indications & Regimens",
            "Tuberculosis: RIPE Therapy, Monitoring & DOT",
            "Latent TB Infection (LTBI): Indications for Treatment (INH, 3HP)",
            "Multidrug-Resistant TB: DST-Guided Regimen",
            "Healthcare-Associated Infections: CLABSI, CAUTI, VAP, SSI",
            "MRSA: Vancomycin, Daptomycin & Linezolid",
            "VRE: Linezolid & Daptomycin",
            "Gram-Negative MDR: ESBL, CRE & Carbapenem-Sparing Strategies",
            "Clostridioides difficile: Severity Classification, Fidaxomicin & Fecal Microbiota Transplant",
            "Staphylococcal Bacteremia: Echocardiography Indications & Duration",
            "Infective Endocarditis: Modified Duke Criteria & Surgical Indications",
            "Septic Arthritis: Joint Aspiration & Arthrocentesis",
            "Osteomyelitis: Hematogenous vs Contiguous, Imaging & Bone Biopsy",
            "Community-Acquired Pneumonia: CURB-65, Pathogen Selection & Outpatient vs Inpatient",
            "Influenza: Oseltamivir Criteria, Resistance & Vaccination",
            "COVID-19: Remdesivir, Paxlovid, Dexamethasone & Anticoagulation Criteria",
            "Meningitis: LP Interpretation, Empiric Coverage & Dexamethasone",
            "Encephalitis: HSV (Temporal Lobe) PCR & Acyclovir",
            "Sexually Transmitted Infections: Chlamydia, Gonorrhea, Syphilis, LGV & PID",
            "Herpes Genitalis: Primary vs Recurrent & Suppressive Therapy",
            "HPV: Genital Warts, Cervical Cancer Prevention & Vaccination",
            "Urinary Tract Infections: Uncomplicated, Complicated & Catheter-Associated",
            "Intra-Abdominal Infections: Peritonitis, Liver Abscess & Empiric Coverage",
            "Skin & Soft Tissue Infections: Cellulitis, Abscess, Necrotizing Fasciitis",
            "Tick-Borne Diseases: Lyme, RMSF, Ehrlichiosis & Anaplasmosis",
            "Malaria: Species Differentiation, Chloroquine vs ACT & Severe Malaria",
            "Dengue Fever: Warning Signs & Fluid Management",
            "Typhoid Fever: Blood/Bone Marrow Culture, Rose Spots & Fluoroquinolones",
            "Leishmaniasis: Visceral (Kala-Azar) vs Cutaneous",
            "Trypanosomiasis: African (CNS Stage) vs American (Cardiac/GI)",
            "Fungal Infections: Candida, Aspergillus, Cryptococcus, Endemic Fungi",
            "Viral Hepatitis: Acute vs Chronic Management & Screening",
            "CMV Disease: Retinitis, GI & Pneumonitis in Transplant/Immunocompromised",
            "EBV: Mononucleosis, PTLD & Splenic Rupture Risk",
            "Zoonotic Infections: Brucellosis, Q Fever, Tularemia, Psittacosis",
            "Bite Wounds: Dog, Cat, Human — Pasteurella, Capnocytophaga & Rabies Risk",
            "Travel Medicine: Pre-travel Vaccines, Malaria Prophylaxis & Post-travel Fever",
            "Tropical Infections: Schistosomiasis, Filariasis, Onchocerciasis",
            "Bioterrorism Agents: Anthrax, Plague, Smallpox & Botulinum Toxin",
            "Infection in Immunocompromised: Solid Organ Transplant, Hematologic Malignancy",
            "Antimicrobial Stewardship: PK/PD Targets, TDM & Combination Therapy"
        ],
        "requiredLevel": 66,
        "icon": "🦟"
    },

    "Rheumatology": {
        diseases: [
            "Rheumatologic History & Physical Exam: Synovitis, Enthesitis & Tenosynovitis",
            "Joint Aspiration & Synovial Fluid Analysis: Inflammatory vs Non-inflammatory",
            "Rheumatoid Arthritis: ACR/EULAR Criteria, RF, Anti-CCP & DMARD Therapy",
            "RA Complications: Felty Syndrome, Caplan Syndrome & Extra-articular",
            "Systemic Lupus Erythematosus: ACR/EULAR 2019 Criteria & ANA Subtypes",
            "SLE Complications: Lupus Nephritis, Libman-Sacks, Antiphospholipid",
            "Antiphospholipid Syndrome: Clot Risk, Livedo Reticularis & Hydroxychloroquine",
            "Sjögren's Syndrome: Sicca Symptoms, Anti-Ro/La & Lymphoma Risk",
            "Systemic Sclerosis (Scleroderma): CREST Syndrome & Anti-centromere",
            "Diffuse Systemic Sclerosis: Anti-Scl-70 & Lung/Renal/Cardiac Complications",
            "Polymyositis & Dermatomyositis: CK, Anti-Jo-1 & ILD Risk",
            "Inclusion Body Myositis: Distal Weakness & IBM Resistance to Steroids",
            "Mixed Connective Tissue Disease (MCTD): Anti-U1-RNP",
            "Undifferentiated CTD",
            "Gout: Urate Crystal Deposition, Tophi & Urate-Lowering Therapy",
            "Pseudogout (CPPD): Calcium Pyrophosphate Crystals & Chondrocalcinosis",
            "Reactive Arthritis (Formerly Reiter's): Triggered by STI or GI Infection",
            "Psoriatic Arthritis: CASPAR Criteria, Dactylitis & Enthesitis",
            "Ankylosing Spondylitis: HLA-B27, Bamboo Spine & Anti-TNF",
            "IBD-Associated Arthropathy: Peripheral vs Axial",
            "Osteoarthritis: Cartilage Degradation, Osteophytes & Intra-articular Injections",
            "Crystalline Arthropathies: Acute vs Intercritical vs Chronic Tophaceous Gout",
            "Polymyalgia Rheumatica: Shoulder/Hip Girdle Stiffness & Rapid Steroid Response",
            "Giant Cell Arteritis: Ischemic Vision Loss Emergency",
            "Takayasu Arteritis: Pulseless Disease & Subclavian Steal",
            "Polyarteritis Nodosa: Medium Vessel, Hepatitis B Association",
            "ANCA-Associated Vasculitis: GPA, MPA & EGPA — Organ Involvement",
            "IgA Vasculitis (HSP): Purpura, Nephritis, Joint & GI",
            "Cryoglobulinemia: Type I, II & III — Hepatitis C Association",
            "Behçet's Disease: Oral & Genital Ulcers, Uveitis & Pathergy",
            "Still's Disease: Adult-Onset, Salmon Rash & Quotidian Fever",
            "Fibromyalgia: Widespread Pain, Tender Points & Non-restorative Sleep",
            "Raynaud's Phenomenon: Primary vs Secondary (CTD)",
            "Osteoporosis & Fragility Fractures in Rheumatic Disease",
            "Corticosteroid-Induced Osteoporosis & Prevention",
            "DMARDs: MTX, HCQ, SSZ, LEF — Mechanism & Monitoring",
            "Biologic DMARDs: TNF-α, IL-6, IL-17, IL-23, JAK Inhibitors",
            "Biologic Screening: TB, HBV & PCP Prophylaxis Before Starting",
            "Antinuclear Antibody Panel Interpretation: ANA, Anti-dsDNA, Anti-Sm, Anti-Ro",
            "Complement (C3, C4, CH50): Consumption in SLE & MPGN"
        ],
        "requiredLevel": 82,
        "icon": "🦵"
    },

    "Hematology & Oncology": {
        diseases: [
            "Complete Blood Count Interpretation: Anemia, Leukocytosis & Thrombocytopenia",
            "Iron Deficiency Anemia: Ferritin, TIBC & IV Iron Infusion",
            "Anemia of Chronic Disease: Hepcidin & EPO Levels",
            "Megaloblastic Anemia: B12 vs Folate, Schilling Test",
            "Hemolytic Anemia: Direct Coombs, LDH & Haptoglobin",
            "Hereditary Spherocytosis: MCHC Elevated & Splenectomy",
            "Glucose-6-Phosphate Dehydrogenase (G6PD) Deficiency: Heinz Bodies",
            "Sickle Cell Disease: HbSS Complications & Hydroxyurea",
            "Thalassemia: Alpha vs Beta, MCV & Hemoglobin Electrophoresis",
            "Aplastic Anemia: Hypocellular Marrow, Stem Cell Transplant & ATG",
            "Polycythemia Vera: JAK2 V617F, Phlebotomy & Hydroxyurea",
            "Essential Thrombocythemia: JAK2, Calreticulin & Thrombotic Risk",
            "Primary Myelofibrosis: Teardrop Cells & Ruxolitinib",
            "Myelodysplastic Syndrome (MDS): Dysplasia, Ringed Sideroblasts & IPSS-R",
            "Acute Myeloid Leukemia (AML): FAB Classification, Auer Rods & Induction Chemo",
            "AML with Favorable Genetics: APL (PML-RARA) & ATRA/Arsenic",
            "Acute Lymphoblastic Leukemia (ALL): Philadelphia Chromosome & Rituximab",
            "Chronic Myeloid Leukemia (CML): BCR-ABL, TKIs & Treatment-Free Remission",
            "Chronic Lymphocytic Leukemia (CLL): Rai Staging, BTK Inhibitors (Ibrutinib)",
            "Hairy Cell Leukemia: BRAF V600E & Cladribine",
            "Hodgkin Lymphoma: Reed-Sternberg Cells, ABVD & PET-Guided Therapy",
            "Non-Hodgkin Lymphoma: B-Cell vs T-Cell, Aggressive vs Indolent",
            "Diffuse Large B-Cell Lymphoma (DLBCL): R-CHOP & CNS Prophylaxis",
            "Follicular Lymphoma: Grade I–III, Watchful Waiting & Rituximab",
            "Mantle Cell Lymphoma: CD5+, Cyclin D1 & BTK Inhibitors",
            "Burkitt Lymphoma: MYC, Starry Sky Pattern & Intensive Chemo",
            "T-Cell Lymphomas: Anaplastic Large Cell, Angioimmunoblastic",
            "Primary CNS Lymphoma: HIV Association, MRI & Methotrexate",
            "Multiple Myeloma: CRAB Criteria, MGUS vs SMM vs MM, Proteasome Inhibitors",
            "Waldenström Macroglobulinemia: IgM Spike, Hyperviscosity & Ibrutinib",
            "Immune Thrombocytopenic Purpura (ITP): Antiplatelet Antibodies & Eltrombopag",
            "Thrombotic Thrombocytopenic Purpura (TTP): ADAMTS13 Deficiency & Plasmapheresis",
            "Hemolytic Uremic Syndrome (HUS): STEC & Eculizumab for aHUS",
            "Heparin-Induced Thrombocytopenia (HIT): 4T Score & Argatroban",
            "Disseminated Intravascular Coagulation (DIC): Consumptive Coagulopathy",
            "Hemophilia A (FVIII) & B (FIX): Factor Replacement & Emicizumab",
            "von Willebrand Disease: Types I–III & DDAVP",
            "Hypercoagulable States: Factor V Leiden, Protein C/S Deficiency, Antithrombin III",
            "Anticoagulation Management: Bridging, Reversal & Peri-procedural Holding",
            "Blood Transfusion: Compatibility, Reactions & Maximum Surgical Blood Order",
            "Hematopoietic Stem Cell Transplantation: Autologous vs Allogeneic, Conditioning",
            "Graft-vs-Host Disease (GVHD): Acute vs Chronic, Prophylaxis & Treatment",
            "Oncologic Emergencies: Febrile Neutropenia, SVC Syndrome, Hypercalcemia, SVCS",
            "Tumor Lysis Syndrome: Rasburicase & Allopurinol",
            "Spinal Cord Compression: Dexamethasone & Radiation",
            "Cancer Screening: Breast, Cervical, Colorectal, Prostate & Lung",
            "Tumor Markers: CEA, CA-19-9, CA-125, AFP, PSA, Beta-hCG",
            "Chemotherapy Toxicities: Bone Marrow Suppression, Cardiotoxicity, Neurotoxicity",
            "Immunotherapy: Checkpoint Inhibitors (PD-1, PD-L1, CTLA-4) & irAEs",
            "Targeted Therapy: Kinase Inhibitors, Monoclonal Antibodies & Resistance",
            "CAR-T Cell Therapy: CRS & Neurotoxicity Management",
            "Palliative Care in Oncology: Symptom Management & Goals of Care"
        ],
        "requiredLevel": 69,
        "icon": "🩸"
    },

    "Orthopedics": {
        diseases: [
            "Fracture Classification: AO/OTA System & Open Fracture Gustilo Grade",
            "Fracture Healing: Stages, Complications (Non-union, Malunion, AVN)",
            "Compartment Syndrome: Pressure Thresholds & Emergency Fasciotomy",
            "Femoral Neck Fracture: Garden Classification & Hip Arthroplasty",
            "Intertrochanteric & Subtrochanteric Fractures: IM Nail vs Plate",
            "Distal Radius Fracture: Colles', Smith's & Barton's",
            "Scaphoid Fracture: AVN Risk & Immobilization vs Surgery",
            "Clavicle & Proximal Humerus Fractures",
            "Tibial Plateau Fracture: Schatzker Classification",
            "Pilon & Ankle Fractures: Weber Classification",
            "Vertebral Compression Fractures: Osteoporotic vs Malignant",
            "Traumatic Spinal Injury: ASIA Impairment Scale & Stabilization",
            "Hip Dislocation: Posterior (Dashboard Injury) & Reduction Technique",
            "Knee Dislocation: Vascular & Nerve Injury Screening",
            "Shoulder Dislocation: Anterior (Most Common), Reduction & Bankart Lesion",
            "Acromioclavicular Joint Injury: Rockwood Classification",
            "Rotator Cuff Tears: Supraspinatus, MRI & Surgical Repair Indications",
            "Frozen Shoulder (Adhesive Capsulitis): Stages & Physical Therapy",
            "SLAP Tear & Biceps Tendon Pathology",
            "ACL Tear: Lachman Test, Pivot Shift & Reconstruction",
            "PCL, MCL & LCL Injuries",
            "Meniscal Tears: McMurray Test, Types & Partial Meniscectomy vs Repair",
            "Patellar Dislocation & Patellofemoral Pain Syndrome",
            "Osteoarthritis: THA & TKA Indications & Complications",
            "Avascular Necrosis (Osteonecrosis): Risk Factors, Ficat Staging",
            "Osteomyelitis: Cierny-Mader Classification & Debridement",
            "Septic Arthritis: Kocher Criteria & Emergent Washout",
            "Rheumatoid Arthritis: Surgical Complications & Joint Reconstruction",
            "Pediatric Fractures: Salter-Harris Classification & Physeal Injuries",
            "Scoliosis: Cobb Angle, Bracing vs Surgical Fusion",
            "Spondylolysis & Spondylolisthesis: Meyerding Grade",
            "Cervical Spondylosis & Myelopathy: Surgical Indications",
            "Lumbar Stenosis & Disc Herniation: Cauda Equina Syndrome Emergency",
            "Tennis Elbow (Lateral Epicondylitis) & Golfer's Elbow",
            "de Quervain Tenosynovitis: Finkelstein Test & Steroid Injection",
            "Dupuytren's Contracture: Collagenase Injection vs Fasciectomy",
            "Bone Tumors: Osteosarcoma, Giant Cell Tumor, Enchondroma, Metastases",
            "Soft Tissue Sarcomas: MRI Staging & Wide Excision",
            "Paget's Disease of Bone: Mosaic Pattern & Bisphosphonates",
            "Stress Fractures: Navicular, Tibial Shaft & Femoral Neck",
            "Periprosthetic Joint Infection: Synovial WBC Criteria & Two-Stage Revision",
            "Amputation Levels & Prosthetic Rehabilitation"
        ],
        "requiredLevel": 72,
        "icon": "🦿"
    },

    // ==================== LEVEL 18–30 ====================
    "Urology": {
        diseases: [
            "Urological History & Physical Exam: LUTS, Hematuria & Renal Colic",
            "Renal Calculi: NCCT Diagnosis, Stone Types & Medical Expulsive Therapy",
            "Urolithiasis: ESWL, Ureteroscopy & PCNL Indications",
            "Urinary Tract Infection: Uncomplicated, Complicated & Catheter-Associated",
            "Pyelonephritis: Severe & Emphysematous Pyelonephritis",
            "Prostate Cancer: PSA Kinetics, Gleason Score & Active Surveillance",
            "Radical Prostatectomy vs Radiotherapy: Oncologic Equivalence & Side Effects",
            "Hormone-Sensitive vs Castration-Resistant Prostate Cancer (CRPC)",
            "Benign Prostatic Hyperplasia: AUA Symptom Score, Alpha-Blockers & TURP",
            "Acute Urinary Retention: Catheterization & Surgical Management",
            "Bladder Cancer: Non-Muscle Invasive (TURBT + BCG) vs Muscle-Invasive (Radical Cystectomy)",
            "Bladder Cancer Staging & Surveillance Protocols",
            "Renal Cell Carcinoma: Histologic Types, VHL Mutation, Partial vs Radical Nephrectomy",
            "Transitional Cell Carcinoma of Upper Tract",
            "Testicular Cancer: Seminoma vs Non-seminoma, AFP/beta-hCG/LDH & RPLND",
            "Testicular Torsion: Bell-Clapper Deformity & Orchiopexy",
            "Epididymo-orchitis: Chlamydia vs E. coli Depending on Age",
            "Undescended Testis (Cryptorchidism): Orchiopexy Timing",
            "Hydrocele & Varicocele: Surgical Indications",
            "Penile Cancer: Squamous Cell, HPV Association & Sentinel Node",
            "Erectile Dysfunction: PDE5 Inhibitors, Vacuum Device & Penile Implant",
            "Peyronie's Disease: Collagenase Injection & Surgical Correction",
            "Stress Urinary Incontinence: Pelvic Floor Exercises & Midurethral Sling",
            "Urge Urinary Incontinence: Overactive Bladder & Anticholinergics/Beta-3 Agonists",
            "Overflow Incontinence: Atonic Bladder & Neurogenic Bladder",
            "Vesicoureteral Reflux: VCUG Grade & Prophylaxis vs Surgery",
            "Hypospadias: Chordee, Repair Timing & Complications",
            "Posterior Urethral Valves: Most Common Cause of Severe Obstructive Uropathy in Boys",
            "Urethral Stricture: Causes, Urethrography & Repair",
            "Neurogenic Bladder: Spinal Cord Injury, Demyelinating Disease & CIC",
            "Adrenal Lesions: Pheochromocytoma, Conn's Adenoma & Laparoscopic Adrenalectomy",
            "Laparoscopic & Robotic Urologic Surgery",
            "Extracorporeal Shock Wave Lithotripsy (ESWL): Contraindications",
            "Cystoscopy: Rigid vs Flexible, Indications & Complications"
        ],
        "requiredLevel": 74,
        "icon": "💧"
    },

    "Ophthalmology": {
        diseases: [
            "Visual Acuity Testing & Refraction: Myopia, Hyperopia, Astigmatism, Presbyopia",
            "Visual Field Testing: Perimetry & Common Defect Patterns",
            "Slit-Lamp Examination: Anterior Segment Technique",
            "Fundoscopy: Optic Disc, Macula & Vessels",
            "Red Eye: Conjunctivitis, Keratitis, Uveitis, Glaucoma & Subconjunctival Hemorrhage",
            "Conjunctivitis: Bacterial, Viral (Adenovirus) & Allergic — Differential",
            "Corneal Abrasion & Ulcer: Fluorescein Staining & Treatment",
            "Herpes Simplex Keratitis: Dendritic Ulcer & Acyclovir",
            "Herpes Zoster Ophthalmicus: Hutchinson Sign & Topical/Systemic Treatment",
            "Anterior Uveitis (Iritis): HLA-B27 Association & Slit-Lamp Findings",
            "Posterior Uveitis: Toxoplasma, CMV, Sarcoid & Treatment",
            "Cataract: Age-Related, Diabetes, Steroid-Induced & Phacoemulsification",
            "Primary Open-Angle Glaucoma: IOP, Cup-to-Disc Ratio & Prostaglandin Analogues",
            "Acute Angle-Closure Glaucoma: Halos, Mid-dilated Pupil & Emergency Treatment",
            "Normal-Tension Glaucoma",
            "Age-Related Macular Degeneration: Dry (Drusen) vs Wet (Neovascularization) & Anti-VEGF",
            "Diabetic Retinopathy: Non-proliferative vs Proliferative, Macular Edema & Laser",
            "Hypertensive Retinopathy: AV Nicking, Cotton Wool Spots & Flame Hemorrhages",
            "Central Retinal Artery Occlusion: Pale Retina with Cherry Red Spot",
            "Central Retinal Vein Occlusion: Dot & Blot Hemorrhages & Disc Swelling",
            "Retinal Detachment: Rhegmatogenous, Tractional & Exudative",
            "Vitreous Hemorrhage: Floaters, Blurred Vision & Ultrasound",
            "Papilledema: ICP Elevation, Bilateral Disc Swelling & Pulsatile Tinnitus",
            "Optic Neuritis: MS Association, Color Vision Loss & VEP",
            "Anterior Ischemic Optic Neuropathy: GCA vs Non-arteritic",
            "Third Nerve Palsy: Pupil-Involved (PCA Aneurysm) vs Pupil-Spared (Diabetic)",
            "Sixth Nerve Palsy: Lateral Rectus Palsy & ICP Causes",
            "Horner Syndrome: Ptosis, Miosis, Anhidrosis & Localization",
            "Strabismus: Esotropia, Exotropia & Amblyopia Treatment",
            "Amblyopia: Deprivation, Refractive & Strabismic — Patching Therapy",
            "Retinoblastoma: Leukocoria, RB1 Gene & Enucleation",
            "Retinitis Pigmentosa: Night Blindness & Bone Spicule Pigmentation",
            "Chemical Eye Injuries: Alkali vs Acid Burns & Irrigation",
            "Penetrating Eye Injury: Globe Rupture & Seidel Test",
            "Orbital Cellulitis: Pre-septal vs Post-septal & IV Antibiotics",
            "Thyroid Eye Disease: Exophthalmos, Lid Lag & Orbital Decompression",
            "Ocular Hypertension vs Glaucoma Suspect",
            "Intraocular Tumors: Choroidal Melanoma & Metastases"
        ],
        "requiredLevel": 76,
        "icon": "👁️"
    },

    "Otolaryngology (ENT)": {
        diseases: [
            "Hearing Loss: Conductive vs Sensorineural — Weber & Rinne Tests",
            "Presbycusis: Age-Related SNHL & Hearing Aids",
            "Noise-Induced Hearing Loss: 4 kHz Notch & Prevention",
            "Sudden Sensorineural Hearing Loss: Steroid Treatment Window",
            "Otosclerosis: Conductive SNHL, Schwartz Sign & Stapedectomy",
            "Chronic Suppurative Otitis Media & Cholesteatoma: Mastoidectomy",
            "Otitis Media with Effusion: Grommets (Tympanostomy Tubes)",
            "Mastoiditis: Post-Auricular Swelling & Complications",
            "Benign Paroxysmal Positional Vertigo (BPPV): Epley Maneuver",
            "Menière's Disease: Hydrops Triad (Hearing Loss, Tinnitus, Vertigo)",
            "Vestibular Neuritis & Labyrinthitis",
            "Acoustic Neuroma (Vestibular Schwannoma): Unilateral SNHL & MRI",
            "Tinnitus: Pulsatile vs Non-pulsatile Evaluation",
            "Epistaxis: Kiesselbach's Plexus, Anterior vs Posterior & Management",
            "Acute Rhinosinusitis: Viral vs Bacterial — ABRS Criteria & Treatment",
            "Chronic Rhinosinusitis: CRS with & without Polyps",
            "Nasal Polyps: Samter's Triad (Aspirin, Polyps, Asthma) & Biologics",
            "Septal Deviation: Obstruction & Septoplasty",
            "Allergic Rhinitis: Immunotherapy & Intranasal Steroid Technique",
            "Choanal Atresia: Neonatal Nasal Obstruction Emergency",
            "Acute Tonsillitis & Peritonsillar Abscess: Needle Aspiration vs I&D",
            "Obstructive Sleep Apnea: Tonsil Grading, Uvulopalatopharyngoplasty",
            "Ludwig's Angina: Submandibular Space Infection & Airway Emergency",
            "Deep Neck Space Infections: Retropharyngeal & Parapharyngeal",
            "Epiglottitis: Adult Presentation & Airway Security",
            "Croup vs Epiglottitis: Steeple Sign vs Thumbprint Sign",
            "Pharyngitis: CENTOR Score, Rapid Antigen Test & Penicillin",
            "Laryngitis & Dysphonia: Benign Causes vs Malignancy Red Flags",
            "Vocal Cord Nodules, Polyps & Granulomas",
            "Laryngomalacia: Inspiratory Stridor in Infants",
            "Subglottic Stenosis: Congenital & Acquired",
            "Laryngeal Cancer: Glottic, Supraglottic & Subglottic — SCC & TNM",
            "Oral Cancer: Risk Factors, Leukoplakia vs Erythroplakia & SCC",
            "Salivary Gland Tumors: Pleomorphic Adenoma, Warthin & Mucoepidermoid",
            "Sialadenitis & Sialolithiasis: Parotid & Submandibular",
            "Thyroid Nodule: Ultrasound & FNA",
            "Head & Neck Cancer: HPV-Positive Oropharyngeal Cancer & Immunotherapy",
            "Neck Dissection: Levels & Classification",
            "Temporal Bone Fractures: Longitudinal vs Transverse & CN7 Injury",
            "Foreign Bodies: Nasal, Ear & Airway",
            "Tracheoesophageal Fistula: TEF Presentation in Neonates"
        ],
        "requiredLevel": 78,
        "icon": "👂"
    },

    "Critical Care Medicine": {
        diseases: [
            "ICU Admission Criteria & Triage",
            "Sepsis & Septic Shock: Surviving Sepsis Bundle & Vasopressor Selection",
            "Vasopressors: Norepinephrine, Vasopressin, Phenylephrine & Epinephrine",
            "Inotropes: Dobutamine, Milrinone & Levosimendan",
            "Mechanical Ventilation: ARDSnet Protocol, Driving Pressure & PEEP Optimization",
            "Ventilator-Induced Lung Injury (VILI): Volutrauma, Barotrauma & Atelectrauma",
            "Prone Positioning: ARDS Mortality Benefit",
            "Weaning & Extubation: SBT, RSBI & Spontaneous Breathing Trials",
            "Post-Extubation Failure: HFNC vs NIV",
            "Refractory Hypoxemia: VV-ECMO Indications",
            "Cardiogenic Shock: Swan-Ganz, IABP & Impella",
            "Hemorrhagic Shock: Damage Control Resuscitation, MTP & TEG",
            "Neurogenic Shock vs Spinal Shock",
            "Obstructive Shock: Tension Pneumothorax & Cardiac Tamponade",
            "Acute Kidney Injury in ICU: CRRT Initiation Criteria",
            "ICU Fluid Strategy: Crystalloid vs Colloid, Hyperchloremia Risk",
            "Electrolyte Management: Hypo/Hyperkalemia, Hypo/Hypernatremia, Hypomagnesemia",
            "DIC Management: Fresh Frozen Plasma, Platelets & Fibrinogen",
            "Severe TBI Management: ICP Monitoring, CPP Goals & Osmotherapy",
            "Status Epilepticus: Refractory & Super-refractory Management",
            "Subarachnoid Hemorrhage: Vasospasm (DCI), Nimodipine & Triple-H",
            "Intracerebral Hemorrhage: BP Control & Surgical Decompression",
            "Post-Cardiac Arrest: TTM, Neurologic Prognostication",
            "Delirium in ICU: ICDSC, CAM-ICU & ABCDEF Bundle",
            "ICU Sedation & Analgesia: RASS, CPOT & Dexmedetomidine vs Propofol",
            "Neuromuscular Blockade in ICU: Cisatracurium for ARDS",
            "ICU-Acquired Weakness: Polyneuromyopathy Prevention",
            "Nutrition in ICU: Early Enteral Feeding & Permissive Underfeeding",
            "Stress Ulcer Prophylaxis: PPI vs H2 Blocker Evidence",
            "DVT Prophylaxis: Pharmacologic vs Mechanical in ICU",
            "Hepatic Failure in ICU: Coagulopathy, Lactulose & NAC",
            "Acute Pancreatitis (Severe): Necrosis, Infected Necrosis & Step-Up Approach",
            "Diabetic Ketoacidosis (Severe): Insulin Drip, K+ Replacement",
            "Toxic Ingestion: Multi-Organ Failure & Supportive Care",
            "Septic Shock in Pregnancy: Physiologic Differences",
            "End-of-Life Care in ICU: Withdrawal of Care, Comfort Measures, Futility",
            "Organ Donation: Brain Death Criteria & DCD Protocol",
            "Family Communication in ICU: Structured Goals-of-Care Meetings",
            "Tracheostomy: Timing, Techniques & Decannulation",
            "Central Venous Access: IJV, SC, Femoral — Technique & Complications",
            "Arterial Line Placement: Radial & Femoral Technique",
            "Point-of-Care Ultrasound (POCUS): FAST, Echo & Lung US in ICU"
        ],
        "requiredLevel": 84,
        "icon": "🏥"
    },

    "Anesthesiology": {
        diseases: [
            "Pre-anesthetic Assessment: ASA Classification & Risk Stratification",
            "Airway Assessment: Mallampati Score, Thyromental Distance & LEMON",
            "Difficult Airway Management Algorithm: Awake Intubation & LMA",
            "Fasting Guidelines (NPO): Clear Liquids, Solids & ASA Rules",
            "Pharmacology of Inhaled Anesthetics: MAC, Blood-Gas Coefficient & Emergence",
            "Sevoflurane, Desflurane & Isoflurane Comparison",
            "Total Intravenous Anesthesia (TIVA): Propofol & Remifentanil",
            "Induction Agents: Propofol, Etomidate, Ketamine & Thiopental",
            "Neuromuscular Blocking Agents: Succinylcholine (Fasciculations) vs Rocuronium",
            "Reversal Agents: Neostigmine + Glycopyrrolate & Sugammadex",
            "Opioids in Anesthesia: Fentanyl, Sufentanil & Remifentanil",
            "Regional Anesthesia: Spinal (Intrathecal) vs Epidural Technique",
            "Spinal Anesthesia: Baricity, Spread & Complications (PDPH, High Spinal)",
            "Epidural Anesthesia: Catheter Placement, Test Dose & Infusion",
            "Combined Spinal-Epidural (CSE) for Labor Analgesia",
            "Peripheral Nerve Blocks: Brachial Plexus, Femoral, Sciatic & TAP Block",
            "Local Anesthetic Systemic Toxicity (LAST): Lipid Emulsion Rescue",
            "General vs Regional Anesthesia Decision Making",
            "Intraoperative Monitoring: ECG, SpO2, ETCO2, Temperature & NMT",
            "Anesthesia Machine: Circuit, Ventilator, Vaporizer & Gas Supply",
            "Malignant Hyperthermia: Triggering Agents, Dantrolene & MH Protocol",
            "Anaphylaxis Under Anesthesia: Muscle Relaxants & Latex",
            "Aspiration Pneumonitis: Mendelson Syndrome & Rapid Sequence Induction",
            "Postoperative Nausea & Vomiting (PONV): Apfel Score & Multimodal Prophylaxis",
            "Pain Management: Multimodal Analgesia, Opioid-Sparing Strategies & NSAIDs",
            "Patient-Controlled Analgesia (PCA): Dosing & Monitoring",
            "Acute Postoperative Pain Pathways & Chronic Post-surgical Pain",
            "Pediatric Anesthesia: Anatomic Differences, ETT Selection & Inhalation Induction",
            "Obstetric Anesthesia: Physiologic Changes, Labor Epidural & Emergency C-section",
            "Cardiac Anesthesia: CPB, Heparinization & Off-pump CABG",
            "Neuroanesthesia: Cerebral Blood Flow, ICP Management & Wake-up Test",
            "Thoracic Anesthesia: One-Lung Ventilation & Double-Lumen ETT",
            "Recovery Room (PACU): Aldrete Score & Discharge Criteria",
            "Postoperative Respiratory Complications: Atelectasis, Hypoxia & Reintubation",
            "Awareness Under Anesthesia: BIS Monitoring & Medicolegal Issues"
        ],
        "requiredLevel": 80,
        "icon": "😴"
    },

    // ==================== LEVEL 25–40 ====================
    "Physical Medicine & Rehabilitation": {
        diseases: [
            "Rehabilitation Assessment: FIM, Barthel Index & Goal Setting",
            "Stroke Rehabilitation: Upper & Lower Limb Motor Recovery Principles",
            "Traumatic Brain Injury Rehabilitation: Rancho Scale & Cognitive Retraining",
            "Spinal Cord Injury Rehabilitation: ASIA Grade & Functional Levels",
            "Autonomic Dysreflexia: BP Crisis in SCI & Emergency Management",
            "Neurogenic Bladder & Bowel Management in SCI",
            "Pressure Ulcer Prevention & Management in SCI",
            "Amputee Rehabilitation: Prosthetic Prescription & Gait Training",
            "Lower Limb Prosthetics: Trans-tibial vs Trans-femoral & K-Levels",
            "Upper Limb Prosthetics: Body-Powered vs Myoelectric",
            "Orthotic Devices: AFO, KAFO, TLSO & Wrist Splints",
            "Parkinson's Disease Rehabilitation: LSVT LOUD & BIG",
            "Multiple Sclerosis Rehabilitation: Fatigue Management & Spasticity",
            "Cerebral Palsy: Gross Motor Function Classification System (GMFCS)",
            "Spasticity Management: Baclofen, Botulinum Toxin & Intrathecal Pump",
            "Chronic Pain Rehabilitation: Biopsychosocial Model & Interdisciplinary Program",
            "Chronic Low Back Pain: McKenzie Method, Pilates & Core Stabilization",
            "Neck Pain & Whiplash: Cervical Collar & Graded Exposure",
            "Shoulder Rehabilitation: Rotator Cuff Exercises & Proprioception",
            "Knee Rehabilitation: ACL Reconstruction Return-to-Sport Protocol",
            "Lymphedema Management: Complete Decongestive Therapy",
            "Cardiac Rehabilitation: Phase I–IV & Exercise Prescription",
            "Pulmonary Rehabilitation: 6-Minute Walk Test & Dyspnea Management",
            "Cancer Rehabilitation: Fatigue, Neuropathy & Deconditioning",
            "Geriatric Rehabilitation: Frailty Phenotype & Fall Prevention",
            "Electrodiagnosis: EMG/NCS in Radiculopathy, Neuropathy & Myopathy",
            "Musculoskeletal Ultrasound: Guided Injections & Dynamic Assessment",
            "Trigger Point Injections & Dry Needling",
            "Occupational Therapy: ADL Assessment & Adaptive Equipment",
            "Speech & Language Therapy: Aphasia, Dysphagia & AAC Devices"
        ],
        "requiredLevel": 86,
        "icon": "♿"
    },

    "Allergy & Immunology": {
        diseases: [
            "Immune System Overview: Innate vs Adaptive, Humoral vs Cell-Mediated",
            "Hypersensitivity Reactions: Type I (IgE), II (Cytotoxic), III (Immune Complex), IV (Delayed)",
            "Anaphylaxis: Mechanisms, Epinephrine Dosing & Biphasic Reactions",
            "Allergic Rhinitis: Sensitization, Allergen Testing & Immunotherapy",
            "Asthma: Atopic Mechanisms, Allergen Avoidance & Biologic Therapy",
            "Food Allergy: IgE-Mediated vs Non-IgE-Mediated, OFC Protocol",
            "Peanut Allergy: Oral Immunotherapy (Palforzia) & Epicutaneous Patch",
            "Nut, Shellfish & Fish Allergy Management",
            "Drug Allergy: Penicillin Allergy Testing & De-labeling",
            "Drug Hypersensitivity Syndrome (DRESS) & Serum Sickness",
            "Latex Allergy: Fruit-Latex Syndrome",
            "Insect Sting Allergy: Venom Immunotherapy",
            "Urticaria & Angioedema: Acute vs Chronic Spontaneous",
            "Hereditary Angioedema (C1-INH Deficiency): Types I, II & III",
            "Chronic Urticaria: H1 Antihistamine & Omalizumab",
            "Atopic Dermatitis: Epicutaneous Sensitization & Dupilumab",
            "Allergic Bronchopulmonary Aspergillosis (ABPA): IgE, Bronchiectasis & Steroids",
            "Eosinophilic Esophagitis: Trigger Foods & Swallowed Fluticasone",
            "Eosinophilia: Causes, Work-Up & Hypereosinophilic Syndrome",
            "Primary Immunodeficiency Diseases Overview",
            "X-Linked Agammaglobulinemia (Bruton's): No B Cells, IVIG",
            "Common Variable Immunodeficiency (CVID): IVIG & Autoimmune Complications",
            "IgA Deficiency: Most Common Primary ID & Anaphylaxis Risk with Blood Products",
            "Severe Combined Immunodeficiency (SCID): T & B Cell Defects, BMT",
            "DiGeorge Syndrome: 22q11.2 Deletion, T Cell Deficiency & Hypocalcemia",
            "Wiskott-Aldrich Syndrome: Thrombocytopenia, Eczema, Immune Deficiency",
            "Complement Deficiencies: C5–C9 Deficiency & Neisseria Susceptibility",
            "Phagocyte Disorders: Chronic Granulomatous Disease (DHR Test)",
            "Hereditary Periodic Fever Syndromes: FMF, TRAPS, CAPS",
            "Secondary Immunodeficiencies: HIV, Chemotherapy, Steroids",
            "Immunotherapy: Allergen-Specific SCIT & SLIT",
            "Biological Agents in Allergy: Anti-IgE, Anti-IL-4/13, Anti-IL-5"
        ],
        "requiredLevel": 88,
        "icon": "🤧"
    },

    "Geriatrics": {
        diseases: [
            "Geriatric Assessment: Functional Status, Cognition, Mood & Social Support",
            "Frailty: Fried Phenotype (5 Criteria) & Clinical Frailty Scale",
            "Falls: Timed Up-and-Go, Multifactorial Risk Assessment & Prevention",
            "Polypharmacy: Beers Criteria, STOPP/START & Deprescribing",
            "Delirium: Hyper vs Hypoactive, CAM & Non-Pharmacologic Management",
            "Alzheimer's Disease: MMSE, MoCA, Cholinesterase Inhibitors & Memantine",
            "Vascular Dementia: Prevention & BP Control",
            "Lewy Body Dementia: Visual Hallucinations, DLB Criteria & Neuroleptic Sensitivity",
            "Frontotemporal Dementia: Behavioral Variant & Language Variants",
            "Mild Cognitive Impairment (MCI): Conversion Risk & Aducanumab",
            "Osteoporosis in Elderly: Fracture Risk & DEXA Frequency",
            "Hip Fracture: Surgical Fixation within 48 Hours & Rehabilitation",
            "Sarcopenia: SARC-F Questionnaire & Resistance Training",
            "Urinary Incontinence: Types, Evaluation & Bladder Training",
            "Benign Prostatic Hyperplasia in Older Men",
            "Hypertension in Elderly: Target BP & Orthostatic Hypotension",
            "Heart Failure in Elderly: Atypical Presentation & Polypharmacy",
            "Atrial Fibrillation: CHA2DS2-VASc in Elderly & Anticoagulation Risk",
            "Diabetes in Elderly: Individualized HbA1c Targets & Hypoglycemia Risk",
            "Depression in Elderly: GDS Screening & Antidepressant Selection",
            "Dysphagia in Elderly: FOIS Scale, Thickened Fluids & Gastrostomy Decision",
            "Pressure Ulcers: NPUAP Classification, Prevention & Wound Care",
            "Elder Abuse & Neglect: Recognition & Reporting",
            "End-of-Life Care: Advance Directives, POLST & Comfort Measures",
            "Palliative Care vs Hospice: Eligibility, Goals & Family Communication",
            "Nutrition in Elderly: Malnutrition (MNA) & Supplementation",
            "Immunizations in Elderly: Influenza, Pneumococcal (PCV15/PCV20) & Shingrix",
            "Pain Management in Elderly: WHO Ladder & Non-opioid Preference",
            "Driving Safety Assessment in Older Adults",
            "Hospital-at-Home & Transitional Care Programs"
        ],
        "requiredLevel": 90,
        "icon": "👴"
    },

    "Preventive Medicine": {
        diseases: [
            "Levels of Prevention: Primordial, Primary, Secondary & Tertiary",
            "Epidemiology Basics: Incidence, Prevalence, Sensitivity & Specificity",
            "Screening Test Evaluation: PPV, NPV, ROC Curves & Likelihood Ratios",
            "Cancer Screening: Breast (Mammography), Cervical (Pap/HPV), Colorectal (Colonoscopy/FIT)",
            "Lung Cancer Screening: LDCT Eligibility (USPSTF Criteria)",
            "Prostate Cancer Screening: PSA Shared Decision Making",
            "Cardiovascular Risk Reduction: Statin Therapy, Aspirin & Blood Pressure Control",
            "Diabetes Prevention: Lifestyle Modification & Metformin (DPP Trial)",
            "Tobacco Control: Cessation Strategies, NRT & Policy",
            "Alcohol Screening: AUDIT-C & Brief Intervention (5 A's)",
            "Obesity Prevention: Diet, Physical Activity & Bariatric Surgical Criteria",
            "Childhood Vaccination Programs: EPI Schedule & Cold Chain",
            "Adult Immunization Schedule: Influenza, Pneumococcal, Tdap, Zoster, HPV",
            "Travel Medicine: Pre-travel Consultation, Vaccines & Malaria Prophylaxis",
            "Occupational Health: Workplace Hazards, OSHA Standards & Workers' Comp",
            "Environmental Health: Lead, Mercury, Arsenic & Pesticide Toxicity",
            "Reproductive Health: Contraceptive Counseling & Preconception Care",
            "Sexual Health Screening: HIV, STI Testing Frequency & PrEP",
            "Mental Health Prevention: Depression Screening (PHQ-9) & Suicide Prevention",
            "Injury Prevention: Seat Belts, Helmets, Fall Prevention in Elderly",
            "Infectious Disease Surveillance: Reportable Diseases & Outbreak Investigation",
            "Global Burden of Disease: DALYs & Leading Causes of Mortality",
            "Social Determinants of Health: Income, Education, Environment & Health Outcomes",
            "Health Disparities: Race, Ethnicity, Gender & Socioeconomic Status",
            "Biostatistics: Study Designs — RCT, Cohort, Case-Control & Cross-Sectional",
            "Bias & Confounding: Types & Controlling in Study Design",
            "Evidence-Based Medicine: Systematic Review, Meta-analysis & NNT",
            "Health Literacy & Communicating Risk to Patients",
            "Climate Change & Health: Heat-Related Illness, Respiratory & Mental Health Impacts",
            "One Health Approach: Human, Animal & Environmental Health Interface"
        ],
        "requiredLevel": 92,
        "icon": "🛡️"
    },

    "Palliative Care": {
        diseases: [
            "Palliative Care Principles: Symptom Management vs Curative Intent",
            "Advance Care Planning: Advance Directives, Living Will & POLST",
            "Goals of Care Conversations: REMAP & SPIKES Frameworks",
            "Prognostication: Tools for 6-Month & 12-Month Mortality Prediction",
            "Cancer Pain Management: WHO Three-Step Analgesic Ladder",
            "Opioid Titration: Equianalgesic Conversions & Rotation",
            "Neuropathic Pain: Gabapentinoids, TCAs & SNRIs",
            "Bone Pain: NSAIDs, Radiotherapy & Bisphosphonates/Denosumab",
            "Incident Pain & Procedural Pain Management",
            "Refractory Pain: Ketamine Infusion & Interventional Approaches",
            "Dyspnea in Advanced Illness: Opioids, Anxiolytics & Fan Therapy",
            "Nausea & Vomiting: Haloperidol, Ondansetron & Dexamethasone",
            "Bowel Obstruction in Advanced Cancer: Medical vs Surgical Management",
            "Malignant Ascites: Palliative Paracentesis & Peritoneal Port",
            "Fatigue in Cancer: Non-pharmacologic & Methylphenidate Evidence",
            "Cachexia & Anorexia-Cachexia Syndrome",
            "Depression & Anxiety in Serious Illness: Short-Course Pharmacotherapy",
            "Delirium in Dying Patients: Non-pharmacologic & Haloperidol",
            "Existential & Spiritual Distress: Chaplaincy & Meaning-Centered Therapy",
            "Communication of Serious News: Breaking Bad News & Emotional Response",
            "Hospice Eligibility: CMS 6-Month Prognosis Criteria & Levels of Care",
            "Hospice vs Hospital: Symptom Burden & Family Bereavement",
            "Pediatric Palliative Care: Concurrent Care & Sibling Support",
            "Palliative Sedation: Proportionate vs Continuous Deep Sedation",
            "Physician-Assisted Death: Legal Status, Ethical Framework & Criteria",
            "Withdrawal of Life-Sustaining Treatment: Ethical Principles & Process",
            "Last Hours of Life: Mottling, Cheyne-Stokes Breathing & Death Rattle",
            "Bereavement Support: Complicated Grief & Grief Therapy",
            "Palliative Care in Non-Cancer Illness: HF, COPD, Dementia & ESRD",
            "Palliative Care Integration: Outpatient, Inpatient & Home-Based Models"
        ],
        "requiredLevel": 94,
        "icon": "🕊️"
    },

    // ==================== LEVEL 35–50+ ====================
    "Medical Ethics": {
        diseases: [
            "Four Principles of Bioethics: Autonomy, Beneficence, Non-maleficence, Justice",
            "Informed Consent: Components, Capacity & Documentation",
            "Decision-Making Capacity vs Competency: Assessment Tools",
            "Surrogate Decision Making: Hierarchy & Best Interest Standard",
            "Advance Directives: Living Will, Healthcare Proxy & POLST",
            "Truth-Telling: Disclosure of Diagnosis & Prognostic Uncertainty",
            "Confidentiality: HIPAA, Exceptions & Duty to Warn (Tarasoff)",
            "Breaking Confidentiality: Public Health Reporting & Child Abuse",
            "Refusal of Treatment: Competent Patients & Jehovah's Witnesses",
            "Consent for Minors: Mature Minor Doctrine & Emancipated Minors",
            "End-of-Life Ethics: Withdrawing vs Withholding Treatment",
            "Do Not Resuscitate Orders: Physician Orders & Patient Wishes",
            "Medical Futility: Definition, Process & Institutional Policy",
            "Physician-Assisted Death: MAID Laws & Eligibility Criteria",
            "Organ Transplant Ethics: Allocation Principles & UNOS Policy",
            "Research Ethics: Belmont Report, IRB Oversight & Informed Consent",
            "Randomized Controlled Trials: Equipoise, Placebo Use & Stopping Rules",
            "Vulnerable Populations in Research: Prisoners, Children & Pregnant Women",
            "Conflicts of Interest: Pharmaceutical Industry & Disclosure Requirements",
            "Resource Allocation: QALY, Triage & Rationing During Crises",
            "Crisis Standards of Care: Pandemic Triage Frameworks",
            "Social Justice in Medicine: Health Disparities & Structural Racism",
            "Cultural Competency: Interpreter Services & Culturally Sensitive Care",
            "Ethical Issues in Psychiatry: Involuntary Commitment & Restraint Use",
            "Pediatric Ethics: Parental Rights vs Child Welfare",
            "Adolescent Confidentiality: STI, Substance Abuse & Reproductive Health",
            "Reproductive Ethics: Abortion, Contraception & Assisted Reproduction",
            "Genetic Testing Ethics: Privacy, Discrimination & Incidental Findings",
            "AI & Technology Ethics in Medicine: Bias, Privacy & Decision Support",
            "Global Health Ethics: Research in Low-Income Countries & Standard of Care"
        ],
        "requiredLevel": 96,
        "icon": "⚖️"
    },

    "Genetics & Genomics": {
        diseases: [
            "Mendelian Inheritance Patterns: Autosomal Dominant, Recessive, X-linked",
            "Mitochondrial Inheritance: Maternal Transmission & Heteroplasmy",
            "Chromosomal Disorders: Trisomy 21, 18, 13, Turner & Klinefelter Syndromes",
            "Chromosomal Microarray & Copy Number Variants",
            "Pedigree Analysis: Risk Calculation & Recurrence Risk",
            "Hardy-Weinberg Equilibrium: Carrier Frequency Calculation",
            "Population Genetics: Founder Effects, Genetic Drift & Consanguinity",
            "Cancer Genetics: Somatic vs Germline Mutations, Two-Hit Hypothesis",
            "Hereditary Breast & Ovarian Cancer: BRCA1/2, Risk-Reducing Surgery",
            "Lynch Syndrome: MMR Genes, MSI Testing & Surveillance",
            "Familial Adenomatous Polyposis (FAP): APC Gene & Prophylactic Colectomy",
            "Hereditary Diffuse Gastric Cancer: CDH1 & Prophylactic Gastrectomy",
            "Hereditary Cardiomyopathies: MYBPC3, MYH7 & Genetic Cascade Screening",
            "Heritable Aortic Disease: FBN1 (Marfan), SMAD3 (Loeys-Dietz), ELN",
            "Channelopathies: Long QT (SCN5A, KCNQ1), Brugada & CPVT",
            "Neurodegenerative Genetics: APOE4 (Alzheimer's), LRRK2 (Parkinson's), HTT (HD)",
            "Cystic Fibrosis: CFTR Mutations, Classes & Modulator Therapy",
            "Hemoglobinopathies: HbS, HbE, Alpha & Beta Thalassemia",
            "Pharmacogenomics: CYP2D6, CYP2C19 & TPMT — Clinical Applications",
            "Next-Generation Sequencing (NGS): WES, WGS & Targeted Panels",
            "Variant Classification: Pathogenic, Likely Pathogenic, VUS, Benign",
            "Incidental Findings & Secondary Findings (ACMG SF List)",
            "Genetic Counseling: Pre & Post-test Counseling Principles",
            "Prenatal Genetic Testing: NIPT, Amniocentesis, CVS",
            "Newborn Screening Programs: Tandem Mass Spectrometry & Expanded Panels",
            "Lysosomal Storage Diseases: Gaucher, Fabry, Pompe & Enzyme Replacement",
            "Inborn Errors of Metabolism: Newborn Screening & Dietary Management",
            "Connective Tissue Disorders: Marfan, EDS, OI & Pseudoxanthoma Elasticum",
            "Neurocutaneous Syndromes: NF1, NF2, Tuberous Sclerosis & VHL",
            "Gene Therapy: AAV Vectors, CAR-T & CRISPR Clinical Applications"
        ],
        "requiredLevel": 98,
        "icon": "🧬"
    },

    "Global Health": {
        diseases: [
            "Global Burden of Disease: DALYs, YLLs & Leading Causes by Region",
            "Millennium Development Goals vs Sustainable Development Goals (SDGs)",
            "Universal Health Coverage (UHC): Equity, Quality & Financial Protection",
            "Maternal Mortality: Global MMR, Causes & Reduction Strategies",
            "Child Mortality: Under-5 Mortality Rate & IMCI Framework",
            "Vaccine-Preventable Diseases: EPI Coverage & Eradication Progress (Polio, Measles)",
            "HIV/AIDS: UNAIDS 95-95-95 Targets & Treatment Access",
            "Malaria: Artemisinin-Based Combination Therapy, Bed Nets & RTS,S Vaccine",
            "Tuberculosis: WHO End TB Strategy & Drug-Resistant TB Burden",
            "Neglected Tropical Diseases: Mass Drug Administration & WASH",
            "Non-Communicable Disease Burden: Cardiovascular, Diabetes, Cancer in LMICs",
            "Mental Health Gap: Global Shortage of Psychiatrists & Task-Shifting",
            "Nutrition Security: Stunting, Wasting, Micronutrient Deficiencies & CMAM",
            "Water, Sanitation & Hygiene (WASH): Cholera, Typhoid & Diarrheal Diseases",
            "Disaster Response Medicine: Sphere Standards & Humanitarian Coordination",
            "Refugee & Displaced Population Health: Specific Vulnerabilities",
            "One Health: Zoonotic Diseases, Antimicrobial Resistance & Environmental Health",
            "Antimicrobial Resistance: Global Action Plan & Surveillance (GLASS)",
            "Climate Change & Health: Heat-Related Illness, Vector Expansion & Malnutrition",
            "Health Systems Strengthening: Community Health Workers & Primary Care",
            "Health Financing: OOP Expenditure, Health Insurance Models",
            "Telemedicine & mHealth in Resource-Limited Settings",
            "Essential Medicines List: WHO Selection Criteria & Access",
            "Research Ethics in Global Health: Standard of Care Debates & CIOMS Guidelines",
            "Equity in Clinical Trials: Representation & Benefit Sharing"
        ],
        "requiredLevel": 100,
        "icon": "🌍"
    },

    "Medical Education": {
        diseases: [
            "Medical Curriculum Design: Outcome-Based Education & Competency Frameworks",
            "USMLE Step 1, 2 & 3: Exam Structure, Content Blueprint & Study Strategies",
            "Problem-Based Learning (PBL): Process, Tutor Role & Assessment",
            "Team-Based Learning (TBL): Readiness Assurance & Application Exercise",
            "Case-Based Learning & Clinical Reasoning Development",
            "Simulation in Medical Education: High-Fidelity Manikins & OSCE",
            "Standardized Patients (SP): Development, Training & Scoring",
            "Objective Structured Clinical Examination (OSCE): Station Design & Marking",
            "Clinical Reasoning: Hypothetico-Deductive vs Pattern Recognition",
            "Diagnostic Errors: Cognitive Bias (Anchoring, Premature Closure, Availability)",
            "Feedback in Medical Education: Formative vs Summative, Feedback Conversations",
            "Workplace-Based Assessment: Mini-CEX, DOPS & Multi-Source Feedback",
            "Entrustable Professional Activities (EPAs): Milestones & Progression",
            "ACGME Competencies: Medical Knowledge, Patient Care, ICS, SBP, PBLI, Professionalism",
            "Medical Student Well-being: Burnout Recognition & Prevention",
            "Physician Burnout: Maslach Inventory, Moral Injury & Systemic Solutions",
            "Impostor Syndrome in Medical Training",
            "Teaching at the Bedside: Role Modeling, Questioning & One-Minute Preceptor",
            "Flipped Classroom & E-learning in Medicine",
            "Portfolio-Based Assessment in Medical Education",
            "Journal Club: Critical Appraisal Skills & Evidence Evaluation",
            "Interprofessional Education (IPE): Team Dynamics & Communication",
            "Professionalism & Medical Ethics in Training",
            "Humanism in Medicine: Empathy, Compassion & Narrative Medicine",
            "Health Literacy & Plain Language Communication",
            "Teaching Procedural Skills: Cognitive Task Analysis & Deliberate Practice",
            "Remediation in Medical Education: Identification & Structured Support",
            "Assessment of Clinical Competence: Boards, Licensing & Re-certification",
            "Continuing Medical Education (CME): Maintenance of Certification (MOC)",
            "Future of Medical Education: AI, Virtual Reality & Adaptive Learning"
        ],
        "requiredLevel": 102,
        "icon": "📚"
    }
};


  
    /*
 * Supercharged Game Achievements Data
 * Includes icons and descriptions for a wide range of achievements
 * based on player level, questions answered, diseases/topics studied,
 * reviews completed, streaks, skill progression, specialty mastery,
 * daily tasks, and other milestones.
 * Features deeper tiers, combination mastery, and more challenging goals.
 */

/*
/*
* =====================================================
* ===== REVISED Game Achievements Data (May 9 v3) =====
* =====================================================
* Disease study achievement tiers adjusted for reasonable targets
* based on estimated current content (~1500 topics).
* Added missing descriptions.
* Other achievements remain the same from previous version.
*/

// Object mapping achievement names to their display icons
const achievementIcons = {
    "Mistake Mender": "🩹",
    "Mistake Master": "📓",
    "Weak Spot Hunter": "🎯",
    "Timed Block Survivor": "⏱️",
    "Perfect Ten": "🔟",
    "Specialty Sweep": "🧹",
    "Insight Seeker": "🔍",
    "Clinical Insight": "🧠",
    "Planner Keeper": "🗓️",
    "Plan Follower": "🧭",
    "Comeback Kid": "🔥",
    "Anki Bridge": "📇",
    "Safety Net": "🛟",
    "Cloud Keeper": "☁️",
    // Topic Study
    "First Blood": "💉",
    "Novice Diagnostician": "🔰",
    "Persistent Scholar": "📚",
    "Domain Discoverer": "🔑",
    "Dedicated Healer": "💪",
    "Topic Collector": "🎒",
    "Syllabus Surveyor": "🗺️",
    "Compendium Compiler": "📖",
    "Knowledge Architect": "🏛️",
    "Scholarly Sage": "🧙",
    "Lore Master": "📜",
    "All Topics Studied": "💯",

    // Level Milestones
    "Clinical Apprentice": "⚕️",
    "Science Foundation": "📖",
    "Medical Intern": "👨‍⚕️",
    "Junior Resident": "🧑‍⚕️",
    "Resident Physician": "🩺",
    "Senior Physician": "🏅",
    "The Elite": "🏆",
    "The Mythical": "🐉",
    "The Transcendent": "🌠",
    "Biochemical Scholar": "⚗️",
    "Pharmacology Practitioner": "💊",
    "Pathology Pioneer": "🔬",
    "Attending Physician": "👩‍⚕️",

    // Question Milestones
    "Quiz Knight": "🛡️",
    "Exam Overcomer": "📖",
    "Skillful Scholar": "📜",
    "Marathon of Medicine": "🏃‍♂️",
    "Century of Cures": "🗞️",
    "Question Conqueror": "🎯",
    "Knowledge Seeker": "🔍",

    // Review Milestones
    "Review Rookie": "🔍",
    "Review Enthusiast": "🤓",
    "Review Veteran": "📋",
    "Review Virtuoso": "🧑‍🏫",
    "Review Legend": "👑",
    "Memory Master": "💡",
    "Recall Champion": "⏱️",
    "Retention Rockstar": "🎸",
    "Spaced Repetition Sage": "📅",

    // Streak Milestones
    "Streak Starter": "🔥",
    "Streak Master": "🏹",
    "Dedicated Disciple": "🗓️",
    "Daily Devotee": "🔥",
    "Centennial Streak": "💯",
    "Annual Achiever": "📅",

    // Skill Milestones
    "First SP Spent": "✨",
    "Skill Master": "🌟",
    "Peak Performance": "🚀",
    "Total Skill Enthusiast": "➕",
    "Skill Collector": "💎",
    "Master of Many Skills": "🏆",
    "Ultimate Skill Mastery": "💯",
    "Review Adept": "🔍",
    "Recall Expert": "⏱️",
    "Burst Believer": "💥",
    "Efficient Expert": "⚡",
    "XP Boost Master": "⬆️",
    "Review Mastery Master": "💡",
    "Accelerated Recall Master": "⏱️",
    "Streak Lord": "🔥",
    "The Honest Scholar": "💡",
    "Flow Initiator": "⏱",
    "Flow State Master": "🌊",
    "All Skills Maxed": "🏅",

    // Specialty — Individual Mastery
    "Anatomy Expert": "🦴",
    "Physiology Pro": "🏃",
    "Biochem Buff": "🔬",
    "Micro Mastermind": "🔬",
    "Pharm Fanatic": "💊",
    "Pathology Pioneer": "🔬",
    "ER Enthusiast": "🚑",
    "Surgical Samurai": "⚔️",
    "OB/GYN Oracle": "🤰",
    "Psychiatry Prodigy": "💡",
    "Dermatology Dynamo": "💅",
    "Radiology Rockstar": "📷",
    "Cardiology Conqueror": "❤️",
    "Pulmonology Pro": "🌬️",
    "GI Guru": "🍎",
    "Nephron Master": "⚗️",
    "Endocrine Expert": "⚗️",
    "Neurology Ninja": "💡",
    "Infectious Intellect": "🦟",
    "Rheum Ruler": "💪",
    "Heme/Onc Hero": "🎗️",
    "Ortho Overlord": "📋",
    "Urology Virtuoso": "💧",
    "Ophthalmology Oracle": "👁️",
    "ENT Expert": "👂",
    "Critical Care Commander": "🚨",
    "Anesthesia Ace": "😴",
    "PM&R Pro": "♿",
    "Allergy Alleviator": "🤧",
    "Geriatric Guru": "👴",
    "Prev Med Pro": "🛡️",
    "Palliative Pro": "🕊️",
    "Ethics Expert": "⚖️",
    "Genetics Genius": "🔬",
    "Global Health Guru": "🌍",
    "Medical Educator": "🎓",

    // Specialty — Tiered
    "Specialty Explorer": "🗺️",
    "Specialty Collector": "🎒",
    "Specialty Master": "⭐",
    "Specialty Grandmaster": "🌟",
    "Specialty Omniscient": "✨",
    "Specialty Polymath": "💡",
    "Specialty Sovereign": "👑",
    "Medical Maestro": "🎼",

    // Combination Mastery
    "Foundational Five": "🏛️",
    "Core Clinical Quartet": "⚕️",
    "Organ System Savant": "⚙️",
    "Infection Fighter": "🛡️",
    "Mind & Body Master": "🏃",
    "Sensory Specialists": "👀",
    "Surgical Suite Star": "🔪",

    // Daily Tasks
    "Task Taker": "✅",
    "Task Master": "🎯",
    "Task Completer": "☑️",
    "Task Champion": "🏅",
    "Daily Duty": "💯",
    "Task Veteran": "🎖️",

    // Special / Fun
    "First Victory": "🏆",
    "Fallen Hero": "💀",
    "Boss Slayer": "⚔️",
    "Music Lover": "🎵",
    "Theme Thinker": "🎨",
    "Data Exporter": "📤",
    "Data Importer": "📥",
    "Skill Point Hoarder": "💰",
    "Night Owl": "🦉",
    "Early Bird": "🐦",
    "Speed Learner": "⚡",
    "Daily Triple": "🎳",
        // Focus Timer
    "First Focus":          "⏱️",
    "Focus Adept":          "🎯",
    "Focus Warrior":        "🏃",
    "Deep Work Master":     "💪",
    "Focus Centurion":      "🏅",
    "Relentless Focuser":   "🔥",
    "The Pomodoro Sage":    "⏳",
    "Focus Legend":         "👑",
    "Night Cram":           "🌙",
    "Dawn Session":         "🌅",
    "Weekend Scholar":      "📖",
    // Quiz Performance
    "Quiz Ace": "🎯",
    "Quiz Veteran": "📋",
    // Custom Topics
    "Curator": "✏️",
    // Prestige
    "First Prestige": "⚜",
    "Triple Prestige": "⚜⚜⚜",
    "Max Prestige": "👑",
};

// Object mapping achievement names to their descriptions
const achievementDescriptions = {
    "Mistake Mender": "Clear 10 questions from your Mistake Notebook.",
    "Mistake Master": "Clear 100 questions from your Mistake Notebook.",
    "Weak Spot Hunter": "Complete 5 Weak Spots quizzes.",
    "Timed Block Survivor": "Answer every question in a Timed Block before the clock runs out.",
    "Perfect Ten": "Answer 10 questions correctly in a row.",
    "Specialty Sweep": "Answer every question in one specialty's bank at least once.",
    "Insight Seeker": "Invest your first Skill Point into Quiz Insight.",
    "Clinical Insight": "Max out Quiz Insight — every correct answer earns serious bonus XP.",
    "Planner Keeper": "Hit your planned daily topic pace on 7 different days.",
    "Plan Follower": "Use the Next up card 7 days in a row.",
    "Comeback Kid": "Return to studying after a break of 7 or more days.",
    "Anki Bridge": "Connect the app to Anki through AnkiConnect.",
    "Safety Net": "Create a manual backup from Settings → Backup (desktop app).",
    "Cloud Keeper": "Save your progress to the cloud.",
    // Topic Study
    "First Blood": "Study your very first disease or topic.",
    "Novice Diagnostician": "Study 5 different topics.",
    "Persistent Scholar": "Study 25 different topics.",
    "Domain Discoverer": "Study 50 different topics.",
    "Dedicated Healer": "Study 100 different topics.",
    "Topic Collector": "Study 250 different topics.",
    "Syllabus Surveyor": "Study 500 different topics.",
    "Compendium Compiler": "Study 750 different topics.",
    "Knowledge Architect": "Study 1,000 different topics.",
    "Scholarly Sage": "Study 1,250 different topics.",
    "Lore Master": "Study 1,500 different topics.",
    "All Topics Studied": "Study every single topic in the game — the ultimate completionist.",

    // Level Milestones
    "Clinical Apprentice": "Reach Level 1 — Welcome. Every great physician started here.",
    "Junior Resident": "Reach Level 30 — Clinical Clerk. Your first real taste of independent medicine.",
    "Medical Intern": "Reach Level 20 — Medical Intern. The foundations are complete. Clinical medicine begins.",
    "Resident Physician": "Reach Level 40 — You have earned the rank of Resident Physician.",
    "Senior Physician": "Reach Level 60 — Senior Resident level. Deep clinical expertise earned.",
    "The Elite": "Reach Level 75 — Chief Resident. You are in the top tier of learners.",
    "The Mythical": "Reach Level 85 — Approaching the summit of medical mastery. Almost no one reaches this.",
    "The Transcendent": "Reach Level 102 — every specialty unlocked. You are The Transcendent.",
    "Science Foundation": "Reach Level 3 — Physiology unlocks. The body's language begins to make sense.",
    "Biochemical Scholar": "Reach Level 6 — Biochemistry unlocks. Reading disease at the molecular level.",
    "Pharmacology Practitioner": "Reach Level 9 — Pharmacology unlocks. You now understand how to treat, not just diagnose.",
    "Pathology Pioneer": "Reach Level 12 — Pathology unlocks. Disease now makes sense at the cellular level.",
    "Attending Physician": "Reach Level 50 — You have earned the title of Attending Physician.",

    // Question Milestones
    "Quiz Knight": "Answer 50 questions.",
    "Exam Overcomer": "Answer 200 questions.",
    "Skillful Scholar": "Answer 500 questions.",
    "Marathon of Medicine": "Answer 1,000 questions.",
    "Century of Cures": "Answer 2,500 questions.",
    "Question Conqueror": "Answer 5,000 questions.",
    "Knowledge Seeker": "Answer 10,000 questions.",

    // Review Milestones
    "Review Rookie": "Complete your first spaced-repetition review.",
    "Review Enthusiast": "Complete 10 reviews.",
    "Review Veteran": "Complete 50 reviews.",
    "Review Virtuoso": "Complete 100 reviews.",
    "Review Legend": "Complete 250 reviews.",
    "Memory Master": "Complete 500 reviews.",
    "Recall Champion": "Complete 1,000 reviews.",
    "Retention Rockstar": "Complete 2,500 reviews.",
    "Spaced Repetition Sage": "Complete 5,000 reviews — your memory is iron-clad.",

    // Streak Milestones
    "Streak Starter": "Log your first daily study check-in.",
    "Streak Master": "Achieve a 7-day study streak.",
    "Dedicated Disciple": "Achieve a 14-day study streak.",
    "Daily Devotee": "Achieve a 30-day study streak.",
    "Centennial Streak": "Achieve a 100-day study streak.",
    "Annual Achiever": "Achieve a 365-day study streak — a full year of dedication.",

    // Skill Milestones
    "First SP Spent": "Spend your first Skill Point on any skill.",
    "Skill Master": "Reach Level 5 in any single skill.",
    "Peak Performance": "Reach the maximum level in any skill.",
    "Total Skill Enthusiast": "Accumulate 10 total skill levels across all skills.",
    "Skill Collector": "Accumulate 20 total skill levels.",
    "Master of Many Skills": "Accumulate 48 total skill levels — nearly every skill fully upgraded.",
    "Ultimate Skill Mastery": "Accumulate 30 total skill levels — a serious commitment to your toolkit.",
    "Review Adept": "Upgrade the 'Review Mastery' skill at least once.",
    "Recall Expert": "Upgrade the 'Accelerated Recall' skill at least once.",
    "Burst Believer": "Invest your first Skill Point into Momentum — your streak starts earning you more XP.",
    "Efficient Expert": "Invest in Deep Understanding — your first step toward mastering honest self-reflection.",
    "XP Boost Master": "Reach the maximum level in the XP Boost skill.",
    "Review Mastery Master": "Reach the maximum level in the Review Mastery skill.",
    "Accelerated Recall Master": "Reach the maximum level in the Accelerated Recall skill.",
    "Streak Lord": "Max out Momentum — your streak now adds up to +50% XP on everything you do.",
    "The Honest Scholar": "Max out Deep Understanding — your Solid ratings now reward true mastery.",
    "Flow Initiator": "Invest your first Skill Point into Flow State — deep work now pays dividends.",
    "Flow State Master": "Max out Flow State — each Focus Session now earns serious XP.",
    "All Skills Maxed": "Reach the maximum level in every single skill.",

    // Specialty — Individual Mastery
    "Anatomy Expert": "You have mapped the human body from scalp to sole. The structures that took Vesalius a lifetime to catalog — you know them all.",
    "Physiology Pro": "You understand how the living machine functions — every reflex, gradient, and feedback loop. The body has no more secrets at this level.",
    "Biochem Buff": "DNA, enzymes, metabolic pathways — the molecular language of life is now yours. You see disease as chemistry gone wrong.",
    "Micro Mastermind": "You know your enemies by name, shape, and weakness. Bacteria, viruses, fungi, parasites — nothing smaller than a cell can surprise you now.",
    "Pharm Fanatic": "You understand every drug — its mechanism, its target, its side effects, its interactions. You know not just what to prescribe, but why.",
    "Pathology Pioneer": "You see disease at the cellular level — every biopsy, every slide, every necrotic pattern tells you a story. Virchow would be proud.",
    "ER Enthusiast": "Airway, breathing, circulation — you can stabilise any patient, triage any disaster. When time is measured in seconds, you are ready.",
    "Surgical Samurai": "From laparotomy to anastomosis, you understand the knife and what it finds. Every incision has a reason and every reason has an answer.",
    "OB/GYN Oracle": "You have mastered the specialty that begins every human life. From conception to delivery to menopause — you see the full arc.",
    "Psychiatry Prodigy": "You understand the mind as an organ — its disorders, its pharmacology, its vulnerability. The brain's distress is no longer mysterious to you.",
    "Dermatology Dynamo": "The skin is the largest organ and tells the story of everything beneath it. You can read that story — rash, lesion, and ulcer alike.",
    "Radiology Rockstar": "You see through the body. X-ray, CT, MRI, ultrasound — every modality reveals its secrets to you. The invisible is now visible.",
    "Cardiology Conqueror": "Every murmur, every EKG deflection, every coronary occlusion — you have mastered the organ that never stops working until it does.",
    "Pulmonology Pro": "You breathe medicine. From spirometry to ARDS, from asthma to interstitial fibrosis — every wheeze and crackle tells you exactly what is wrong.",
    "GI Guru": "From oesophagus to rectum, from hepatocyte to microbiome — the entire alimentary system is an open book to you.",
    "Nephron Master": "You understand the kidneys — their filtration, their acid-base juggling, their inevitable failure and the dialysis that follows. The nephron has no secrets.",
    "Endocrine Expert": "You speak the hormonal language of the body — thyroid, adrenal, pituitary, pancreas. Feedback loops and receptor cascades are your native tongue.",
    "Neurology Ninja": "You can localise a lesion from a symptom. Brainstem to cortex, peripheral nerve to neuromuscular junction — you have mastered the most complex organ.",
    "Infectious Intellect": "HIV, TB, sepsis, tropical disease — you have studied every major pathogen in its clinical context. Microbe and host, you understand both sides.",
    "Rheum Ruler": "Joints, muscles, autoimmunity — the conditions that took decades for medicine to name, you have mastered. Lupus and RA hold no mystery for you.",
    "Heme/Onc Hero": "From leukaemia to lymphoma, from anaemia to hypercoagulability — you understand blood and its malignancies at every level of depth.",
    "Ortho Overlord": "Fractures, ligaments, tendons, joints — you understand the skeleton and its injuries, surgical repairs, and rehabilitations.",
    "Urology Virtuoso": "Kidneys to urethra, prostate to bladder cancer — you have mastered the urinary system and its surgical and medical complexities.",
    "Ophthalmology Oracle": "Cornea to retina, glaucoma to macular degeneration — you see the eye clearly. No fundal change escapes your knowledge.",
    "ENT Expert": "Ear, nose, throat — the sensory gateways of the body. Hearing loss, sinusitis, laryngeal cancer — you have studied every corner of this specialty.",
    "Critical Care Commander": "The ICU holds no terror for you. Ventilators, vasopressors, multi-organ failure — you can manage the sickest patient in the hospital.",
    "Anesthesia Ace": "You put patients to sleep and bring them back. Pharmacology, airway management, intraoperative monitoring — the silent specialty that makes surgery possible.",
    "PM&R Pro": "You restore function after injury and illness. Stroke rehab, spinal cord injury, musculoskeletal pain — you understand recovery as a medical discipline.",
    "Allergy Alleviator": "IgE, mast cells, anaphylaxis, immunodeficiency — the immune system's overreactions and failures are fully mapped in your mind.",
    "Geriatric Guru": "You have studied medicine's hardest population — the elderly, with their polypharmacy, frailty, and dignity. Ageing is no longer just decline to you.",
    "Prev Med Pro": "You think upstream. Vaccines, screening, epidemiology, lifestyle counselling — you prevent disease before it needs treating.",
    "Palliative Pro": "When cure is no longer possible, care never stops. You have mastered symptom control, communication, and the art of dying with dignity.",
    "Ethics Expert": "Autonomy, beneficence, non-maleficence, justice — you have wrestled with medicine's hardest questions. ",
    "Genetics Genius": "From Mendelian inheritance to CRISPR, from BRCA to polygenic risk — you have mastered the code that underlies all of medicine.",
    "Global Health Guru": "Malaria, neglected tropical diseases, health equity, WHO frameworks — you see medicine not as a hospital but as a global responsibility.",
    "Medical Educator": "You have mastered Medical Education — you have learned enough to teach. The final achievement of Healer's Odyssey belongs to those who share knowledge with the next generation.",

    // Specialty — Tiered
    "Specialty Explorer": "Master 3 different specialties — the foundations are yours.",
    "Specialty Collector": "Master 5 different specialties — you're entering clinical territory.",
    "Specialty Master": "Master 15 different specialties — your clinical breadth is formidable.",
    "Specialty Grandmaster": "Master 20 different specialties — most physicians stop here.",
    "Specialty Omniscient": "Master 25 different specialties — you have seen almost everything.",
    "Specialty Polymath": "Master 30 different specialties — few in history have reached this.",
    "Specialty Sovereign": "Master all 38 specialties — the pinnacle. A complete physician.",
    "Medical Maestro": "Master your very first specialty — every legend starts with one.",

    // Combination Mastery
    "Foundational Five": "Master all five foundational sciences — Anatomy, Physiology, Biochemistry, Microbiology, and Pharmacology. The bedrock is complete.",
    "Core Clinical Quartet": "Master Internal Medicine, Pediatrics, Emergency Medicine, and General Surgery — the four pillars of clinical practice.",
    "Organ System Savant": "Master all six major organ system specialties — Cardiology, Pulmonology, Gastroenterology, Nephrology, Endocrinology, and Neurology.",
    "Infection Fighter": "Master both Microbiology and Infectious Diseases.",
    "Mind & Body Master": "Master both Psychiatry and Physical Medicine & Rehabilitation.",
    "Sensory Specialists": "Master both Ophthalmology and Otolaryngology (ENT).",
    "Surgical Suite Star": "Master General Surgery, Orthopedics, and Urology.",

    // Daily Tasks
    "Task Taker": "Complete your very first Daily Task.",
    "Task Master": "Complete all Daily Tasks in a single day.",
    "Task Completer": "Complete 10 Daily Tasks total.",
    "Task Champion": "Complete 50 Daily Tasks total.",
    "Daily Duty": "Complete 100 Daily Tasks total.",
    "Task Veteran": "Complete 200 Daily Tasks total.",

    // Special / Fun
    "First Victory": "Defeat your first Boss Battle — the first of many milestones earned in blood.",
    "Fallen Hero": "Fall in a Boss Battle. The defeat is permanent — a scar on your record, and a lesson never forgotten.",
    "Boss Slayer": "Defeat ALL 5 Boss Battles. Perfect. Undefeated. A physician without weakness.",
    "Music Lover": "Turn on the background music.",
    "Theme Thinker": "Switch between light and dark themes.",
    "Data Exporter": "Export your save data — backing up like a pro.",
    "Data Importer": "Import save data to restore your progress.",
    "Skill Point Hoarder": "Accumulate 20 unspent Skill Points at once.",
    "Night Owl": "Study a topic after midnight — burning the midnight oil.",
    "Early Bird": "Study a topic before 6 AM — rise and grind.",
    "Speed Learner": "Study 10 topics in a single day — a productive day of learning.",
    "Daily Triple": "Answer questions, study a topic, AND complete a review all in one day.",
    // Focus Timer
    "First Focus":          "Complete your very first 25-minute Focus Session — deep work begins here.",
    "Focus Adept":          "Complete 5 Focus Sessions — the habit of deep work is forming.",
    "Focus Warrior":        "Complete 25 Focus Sessions — over 10 hours of undivided study time.",
    "Deep Work Master":     "Complete 50 Focus Sessions — 20+ hours of pure, uninterrupted study.",
    "Focus Centurion":      "Complete 100 Focus Sessions — you have given medicine 40+ hours of your deepest attention.",
    "Relentless Focuser":   "Complete 250 Focus Sessions — over 100 hours of flow state. This is who you are.",
    "The Pomodoro Sage":    "Complete 500 Focus Sessions — 200+ hours of deep work. A rare discipline.",
    "Focus Legend":         "Complete 1,000 Focus Sessions — 400+ hours of focused study across your lifetime. Legendary.",
    "Night Cram":           "Complete a Focus Session after 10 PM — burning the midnight oil properly.",
    "Dawn Session":         "Complete a Focus Session before 6 AM — the world is quiet, and you are already working.",
    "Weekend Scholar":      "Complete a Focus Session on both Saturday and Sunday in the same weekend.",
    // Quiz Performance
    "Quiz Ace": "Score 100% on a quiz session (3+ questions) — perfect clinical reasoning.",
    "Quiz Veteran": "Complete 20 quiz sessions — you test yourself, not just study.",
    // Custom Topics
    "Curator": "Add your first Custom Topic to a specialty — personalise your curriculum.",
    // Prestige
    "First Prestige": "Reach Level 102 and Prestige for the first time.",
    "Triple Prestige": "Prestige 3 times — a true master.",
    "Max Prestige": "Achieve the maximum Prestige level 5 — Legendary.",
};






    // ============================================================== //
    // ===== CORRECTED Audio Handling (HTML Audio + SFX) ===== //
    // ============================================================== //

    // --- SFX Setup (Requires User Interaction Still) ---

    function initializeSfxAudio() { // RENAMED from initializeAudio
        if (sfxAudioInitialized || !toneJsLoaded) return;
        let initializing = false;

        const startSfx = () => {
            if (initializing || sfxAudioInitialized) return;
            initializing = true;
            Tone.start().then(() => {
                sfxAudioInitialized = true; // Mark Tone.js context as ready FOR SFX
                // Create SFX synths
                try {
                    // Use your actual synth configurations here if different
                    // Warm sine for general interactions
                    synth = new Tone.Synth({
                        oscillator: { type: "triangle" },
                        envelope: { attack: 0.005, decay: 0.15, sustain: 0.05, release: 0.3 },
                        volume: -8
                    }).toDestination();

                    // Rich achievement fanfare — polyphonic
                    achievementSynth = new Tone.PolySynth(Tone.Synth, {
                        oscillator: { type: "triangle8" },
                        envelope: { attack: 0.02, decay: 0.3, sustain: 0.4, release: 0.8 },
                        volume: -6
                    }).toDestination();

                    // Short buzz for errors
                    errorSynth = new Tone.Synth({
                        oscillator: { type: "square" },
                        envelope: { attack: 0.005, decay: 0.08, sustain: 0.0, release: 0.1 },
                        volume: -14
                    }).toDestination();

                    // Bright pluck for skill upgrades
                    skillSynth = new Tone.Synth({
                        oscillator: { type: "sine" },
                        envelope: { attack: 0.005, decay: 0.2, sustain: 0.0, release: 0.4 },
                        volume: -10
                    }).toDestination();
                    sfxSynthsReady = true; // Mark SFX synths as ready
                } catch (e) { console.error("AUDIO_DEBUG: Error creating SFX synths:", e); sfxSynthsReady = false; }
                // Remove listeners
                document.body.removeEventListener('click', startSfxWrapper, { capture: true });
                document.body.removeEventListener('keypress', startSfxWrapper, { capture: true });
                document.body.removeEventListener('touchstart', startSfxWrapper, { capture: true });
            }).catch(e => {
                console.error("AUDIO_DEBUG: Tone.start() failed for SFX:", e);
                 showNotification("Could not initialize SFX audio context.", 5000); // Added showNotification
                initializing = false;
            });
        };
        const startSfxWrapper = () => { startSfx(); };
        // Add interaction listeners (removed on success)
        document.body.addEventListener('click', startSfxWrapper, { capture: true, once: true });
        document.body.addEventListener('keypress', startSfxWrapper, { capture: true, once: true });
        document.body.addEventListener('touchstart', startSfxWrapper, { capture: true, once: true });
    }

    // --- Keep SFX Play Function ---
     function playSound(soundType) {
         // Use the renamed state variables
         if (!sfxAudioInitialized || !sfxSynthsReady || !synth) {
             return;
         }
         // Ensure Tone is ready
         if (typeof Tone === 'undefined' || !Tone?.now) {
             console.warn("SOUND_DEBUG: Tone object not fully ready.");
             return;
         }
         const now = Tone.now();
         try {
             let targetSynth = synth;
             if (soundType === 'achievement' && achievementSynth) targetSynth = achievementSynth;
             else if (soundType === 'skillUp' && skillSynth) targetSynth = skillSynth;
             else if (soundType === 'error' && errorSynth) targetSynth = errorSynth;
             // Check if the target synth actually exists before using it
             else if (!targetSynth) { console.warn("SOUND_DEBUG: Target SFX synth not available for " + soundType); return; }

             // Trigger the sound
             switch (soundType) {
                case 'levelUp':
                    targetSynth.triggerAttackRelease("C4","8n",now);
                    targetSynth.triggerAttackRelease("E4","8n",now+0.12);
                    targetSynth.triggerAttackRelease("G4","8n",now+0.24);
                    targetSynth.triggerAttackRelease("C5","8n",now+0.36);
                    targetSynth.triggerAttackRelease("E5","4n",now+0.50);
                    break;
                case 'diseaseCheck':
                    targetSynth.triggerAttackRelease("E5","16n",now);
                    targetSynth.triggerAttackRelease("G5","16n",now+0.07);
                    break;
                case 'achievement':
                    if (achievementSynth?.triggerAttackRelease) {
                        achievementSynth.triggerAttackRelease(["C4","E4","G4"],"4n",now);
                        achievementSynth.triggerAttackRelease(["E4","G4","C5"],"4n",now+0.28);
                        achievementSynth.triggerAttackRelease(["G4","C5","E5"],"2n",now+0.56);
                    } else {
                        targetSynth.triggerAttackRelease("C5","2n",now);
                    }
                    break;
                case 'skillUp':
                    targetSynth.triggerAttackRelease("G5","16n",now);
                    targetSynth.triggerAttackRelease("C6","8n",now+0.10);
                    break;
                case 'error':
                    targetSynth.triggerAttackRelease("E3","16n",now);
                    targetSynth.triggerAttackRelease("C3","8n",now+0.12);
                    break;
                case 'taskComplete':
                    targetSynth.triggerAttackRelease("C5","16n",now);
                    targetSynth.triggerAttackRelease("E5","16n",now+0.09);
                    targetSynth.triggerAttackRelease("G5","8n",now+0.19);
                    break;
                default:
                    targetSynth.triggerAttackRelease("A4","16n",now);
            }
         } catch (e) { console.error(`Error playing SFX "${soundType}":`, e); }
     }


    // --- Function to Play/Pause the HTML <audio> element --- ADDED
    function toggleBackgroundMusicHtmlAudio() {
        if (!bgmAudioElement) {
            showToast("BGM player element missing.", 'error'); return;
        }
        try {
            if (bgmAudioElement.paused) {
                const playPromise = bgmAudioElement.play();
                if (playPromise !== undefined) {
                    playPromise.then(() => {
                        updateMusicButton(true);
                    }).catch(error => {
                        if (error.name === 'NotAllowedError') showToast("Click the page first, then try music again.", 'warning', 4000);
                        else showToast("Could not load track. Try the next one.", 'warning', 3000);
                        updateMusicButton(false);
                    });
                } else { updateMusicButton(true); }
            } else {
                bgmAudioElement.pause();
                updateMusicButton(false);
            }
        } catch (e) {
            showToast("Error controlling music.", 'error');
            updateMusicButton(false);
        }
    }

    function updateMusicButton(playing) {
        if (!musicToggleBtnEl) return;
        const track = PLAYLIST[currentTrackIndex];
        musicToggleBtnEl.textContent = playing ? `⏸ ${track.emoji}` : `🎵 Play`;
        musicToggleBtnEl.title = playing ? `Now: ${track.name} — Click to pause` : 'Play music';
        const nameEl = document.getElementById('current-track-name');
        if (nameEl) nameEl.textContent = playing ? `${track.emoji} ${track.name}` : '';
        updateMusicModeButtons();
    }

    function updateMusicModeButtons() {
        const shuffleBtn = document.getElementById('shuffleBtn');
        const repeatBtn  = document.getElementById('repeatBtn');
        if (shuffleBtn) {
            shuffleBtn.style.color  = shuffleMode ? 'var(--gold)' : '';
            shuffleBtn.style.borderColor = shuffleMode ? 'var(--gold)' : '';
            shuffleBtn.title = shuffleMode ? 'Shuffle: ON — click to turn off' : 'Shuffle: OFF';
        }
        if (repeatBtn) {
            const label = repeatOneMode ? '🔂' : repeatMode ? '🔁' : '↩';
            repeatBtn.textContent = label;
            repeatBtn.style.color       = (repeatMode || repeatOneMode) ? 'var(--gold)' : '';
            repeatBtn.style.borderColor = (repeatMode || repeatOneMode) ? 'var(--gold)' : '';
            repeatBtn.title = repeatOneMode ? 'Repeat: ONE — click for repeat all' : repeatMode ? 'Repeat: ALL — click to turn off' : 'Repeat: OFF';
        }
    }

    function buildShuffleOrder() {
        shuffledOrder = [...Array(PLAYLIST.length).keys()];
        for (let i = shuffledOrder.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffledOrder[i], shuffledOrder[j]] = [shuffledOrder[j], shuffledOrder[i]];
        }
    }

    function loadTrack(index, forcePlay = false) {
        if (!bgmAudioElement) return;
        const wasPlaying = !bgmAudioElement.paused || bgmAudioElement.ended;
        currentTrackIndex = ((index % PLAYLIST.length) + PLAYLIST.length) % PLAYLIST.length;
        const track = PLAYLIST[currentTrackIndex];
        bgmAudioElement.src = track.url;
        bgmAudioElement.load();
        if (wasPlaying || forcePlay) {
            bgmAudioElement.play().then(() => updateMusicButton(true)).catch(() => updateMusicButton(false));
        } else {
            updateMusicButton(false);
        }
        showToast(`${track.emoji} ${track.name}`, 'info', 2000);
        const sel = document.getElementById('trackSelector');
        if (sel) sel.value = currentTrackIndex;
    }

    function nextTrack() {
        if (repeatOneMode) {
            bgmAudioElement.currentTime = 0;
            bgmAudioElement.play();
            return;
        }
        if (shuffleMode) {
            if (shuffledOrder.length === 0) buildShuffleOrder();
            const nextIdx = shuffledOrder.splice(0, 1)[0];
            loadTrack(nextIdx);
        } else {
            loadTrack(currentTrackIndex + 1);
        }
    }

    function prevTrack() {
        // If > 3 seconds in, restart track; else go previous
        if (bgmAudioElement && bgmAudioElement.currentTime > 3) {
            bgmAudioElement.currentTime = 0;
            return;
        }
        loadTrack(currentTrackIndex - 1);
    }

    function toggleShuffle() {
        shuffleMode = !shuffleMode;
        if (shuffleMode) buildShuffleOrder();
        updateMusicModeButtons();
        showToast(shuffleMode ? '🔀 Shuffle ON' : '🔀 Shuffle OFF', 'info', 1500);
    }

    function cycleRepeat() {
        if (!repeatMode && !repeatOneMode) {
            repeatMode = true; repeatOneMode = false;
            showToast('🔁 Repeat ALL', 'info', 1500);
        } else if (repeatMode && !repeatOneMode) {
            repeatMode = false; repeatOneMode = true;
            showToast('🔂 Repeat ONE', 'info', 1500);
        } else {
            repeatMode = false; repeatOneMode = false;
            showToast('↩ Repeat OFF', 'info', 1500);
        }
        // Update actual audio element loop for repeat-one
        if (bgmAudioElement) bgmAudioElement.loop = repeatOneMode;
        updateMusicModeButtons();
    }



    // ── Mobile sidebar toggle ─────────────────────────────
    const sidebarToggleBtn = document.getElementById('sidebar-toggle');
    const sidebarOverlay   = document.getElementById('sidebar-overlay');
    const sidebarEl        = document.getElementById('sidebar');
    function openSidebar()  { sidebarEl?.classList.add('open'); sidebarOverlay?.classList.add('active'); document.body.style.overflow='hidden'; }
    function closeSidebar() { sidebarEl?.classList.remove('open'); sidebarOverlay?.classList.remove('active'); document.body.style.overflow=''; }
    sidebarToggleBtn?.addEventListener('click', () => sidebarEl?.classList.contains('open') ? closeSidebar() : openSidebar());
    sidebarOverlay?.addEventListener('click', closeSidebar);
    // Close sidebar when a nav link is clicked on mobile
    document.querySelectorAll('.sidebar-nav a').forEach(a => a.addEventListener('click', () => { if (window.innerWidth <= 768) closeSidebar(); }));

    // Auto-advance when track ends
    bgmAudioElement?.addEventListener('ended', () => {
        if (repeatOneMode) return; // loop attribute handles it
        if (PLAYLIST.length > 1 || repeatMode) {
            if (shuffleMode) {
                if (shuffledOrder.length === 0) buildShuffleOrder();
                const nextIdx = shuffledOrder.splice(0, 1)[0];
                loadTrack(nextIdx, true);
            } else {
                loadTrack(currentTrackIndex + 1, true);
            }
        }
    });

    // Auto-skip on load error (404, network issue, wrong filename)
    bgmAudioElement?.addEventListener('error', () => {
        const failedTrack = PLAYLIST[currentTrackIndex]?.name || '?';
        console.warn(`[Music] Track failed to load: ${failedTrack} — skipping.`);
        // Skip to next after a short delay so we don't hammer the server
        setTimeout(() => {
            if (shuffleMode) {
                if (shuffledOrder.length === 0) buildShuffleOrder();
                const nextIdx = shuffledOrder.splice(0, 1)[0];
                loadTrack(nextIdx, true);
            } else {
                loadTrack(currentTrackIndex + 1, true);
            }
        }, 800);
    });

    // --- Main Music Toggle ---
    function toggleMusic() {
        if (!sfxAudioInitialized && toneJsLoaded) initializeSfxAudio();
        toggleBackgroundMusicHtmlAudio();
        if (bgmAudioElement && !bgmAudioElement.paused) checkAchievement("Music Lover");
    }

    // ===== END CORRECTED Audio Handling =====


    // ========================================
    // ===== Utility Functions ================
    // ========================================
    function getTodayDateString() {
         const today = new Date();
         const year = today.getFullYear();
         const month = String(today.getMonth() + 1).padStart(2, '0');
         const day = String(today.getDate()).padStart(2, '0');
         return `${year}-${month}-${day}`;
     }
    function formatStudyTime(minutes) {
        if (minutes < 60) return `${minutes} min`;
        const hours = Math.floor(minutes / 60);
        const mins  = minutes % 60;
        if (hours < 24) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
        const days  = Math.floor(hours / 24);
        const hrs   = hours % 24;
        if (days < 7) return hrs > 0 ? `${days}d ${hrs}h` : `${days}d`;
        const weeks = Math.floor(days / 7);
        const rem   = days % 7;
        return rem > 0 ? `${weeks}w ${rem}d` : `${weeks}w`;
    }
function getYearMonthString() {
     const today = new Date();
     const year = today.getFullYear();
     const month = String(today.getMonth() + 1).padStart(2, '0'); // Month is 0-indexed
     return `${year}-${month}`; // <-- CORRECTED LINE
 }
    function calculateXpNeededForLevel(level) {
         if (level <= 0) return XP_LEVEL_BASE;
         // Linear: each level costs BASE + SLOPE*(level-1) XP
         // Total to Lv102 ≈ 462K — reachable in 2-3 years at ~500 XP/day
         return XP_LEVEL_BASE + XP_LEVEL_QUADRATIC_FACTOR * (level - 1);
     }
    function getCurrentXpBoostMultiplier() {
         return (1 + (skills.xpBoost * XP_BOOST_PER_SKILL_POINT)) * totalPrestigeXPMultiplier;
     }
    function getCurrentReviewXpBonus() {
         return skills.reviewMastery * REVIEW_MASTERY_XP_PER_POINT;
     }
    function getCurrentReviewIntervalMultiplier() {
        // Use optional chaining for safety in case elements don't exist yet
        const maxLevel = parseInt(buyAcceleratedRecallBtnEl?.dataset?.maxLevel ?? '0');
        const maxReduction = maxLevel * ACCELERATED_RECALL_PERCENT_PER_POINT;
        const currentReduction = Math.min(skills.acceleratedRecall * ACCELERATED_RECALL_PERCENT_PER_POINT, maxReduction);
        return 1 - currentReduction;
     }
    function getMomentumBonus() {
        if (skills.studyBurst <= 0) return 0;
        const raw = dailyStreak * (skills.studyBurst * MOMENTUM_XP_PER_STREAK_DAY);
        return Math.min(raw, 0.5);
    }
    function getDeepUnderstandingMultiplier() {
        return skills.efficientLearner * DEEP_UNDERSTANDING_XP_MULT;
    }
    function getFocusMasteryBonus() {
        return skills.focusMastery * FOCUS_MASTERY_XP_PER_POINT;
    }
    function gainXP(baseAmount) {
         if (baseAmount <= 0) return 0;
         const momentumMult = 1 + getMomentumBonus();
         const boostedAmount = Math.ceil(baseAmount * getCurrentXpBoostMultiplier() * momentumMult);
         xp += boostedAmount;
         updateTodayRecordTracking();
         todayRecordTracking.xp = (todayRecordTracking.xp || 0) + boostedAmount;
         if (todayRecordTracking.xp > (personalRecords.mostXPInOneDay || 0)) personalRecords.mostXPInOneDay = todayRecordTracking.xp;
         if (weeklyStats) weeklyStats.xpEarned = (weeklyStats.xpEarned || 0) + boostedAmount;
         checkLevelUp();
         return boostedAmount;
     }
     function gainSP(amount) {
         if (amount <= 0) return;
         skillPoints += amount;
     }
     function spendSP(amount) {
         if (amount <= 0) return;
         skillPoints = Math.max(0, skillPoints - amount);
     }
     function updateStatsUI() {
         // Ensure elements exist before updating
         if (xpValueEl) xpValueEl.textContent = xp;
         const xpNeeded = calculateXpNeededForLevel(level);
         if (xpNeededValueEl) xpNeededValueEl.textContent = xpNeeded;
         if (levelValueEl) levelValueEl.textContent = level;
         if (achievementsCountEl) achievementsCountEl.textContent = achievements.filter(n => achievementDescriptions[n]).length;
         if (questionsTotalValueEl) questionsTotalValueEl.textContent = totalQuestions;
         if (reviewsTotalValueEl) reviewsTotalValueEl.textContent = totalReviewsCompleted;
         if (dailyStreakValueEl) dailyStreakValueEl.textContent = dailyStreak;
         if (longestStreakValueEl) longestStreakValueEl.textContent = longestStreak;
         if (skillPointsValueEl) skillPointsValueEl.textContent = skillPoints;
         if (skillLevelsTotalValueEl) skillLevelsTotalValueEl.textContent = totalSkillLevelsPurchased;
         if (availableSkillPointsEl) availableSkillPointsEl.textContent = skillPoints;
         if (masteredCountEl) masteredCountEl.textContent = masteredSpecialtyCount;
         updateEarnedTitle();
         updatePrestigeBadge();
         // Skill Point Hoarder — check passively on every stats update
         if (skillPoints >= 20) checkAchievement("Skill Point Hoarder");
         updateStreakFreezeDisplay();
         renderExamCountdown();

         // Update total study time display
         const studyMinsEl = document.getElementById('total-study-mins');
         if (studyMinsEl) studyMinsEl.textContent = formatStudyTime(totalStudyMinutes);

         // Reviews due count
         const now = Date.now();
         let dueCount = 0;
         for (const spec in studied) {
             for (const dis in studied[spec]) {
                 if (studied[spec][dis]?.nextReview && now >= studied[spec][dis].nextReview) dueCount++;
             }
         }
         if (reviewsDueCountEl) {
             reviewsDueCountEl.textContent = dueCount;
             reviewsDueCountEl.style.color = dueCount > 0 ? 'var(--warning-color)' : '';
             reviewsDueCountEl.style.fontWeight = dueCount > 0 ? 'bold' : '';
         }
         if (reviewsNavBadgeEl) {
             if (dueCount > 0) {
                 reviewsNavBadgeEl.textContent = dueCount;
                 reviewsNavBadgeEl.style.display = 'inline-block';
             } else {
                 reviewsNavBadgeEl.style.display = 'none';
             }
         }

         if (xpBarEl) {
             const percent = xpNeeded > 0 ? Math.min((xp / xpNeeded) * 100, 100) : (xp > 0 ? 100 : 0); // Handle level 0 case or 0 XP needed
             xpBarEl.style.width = percent + "%";
             xpBarEl.textContent = `${Math.floor(percent)}%`;
             xpBarEl.classList.toggle('full', percent >= 100);
         }

         // Update skills - pass button element for dataset access
         // Added checks for elements existing before calling updateSkillUI
         if (xpBoostLevelEl && buyXpBoostBtnEl) updateSkillUI('xpBoost', xpBoostLevelEl, buyXpBoostBtnEl, (skills.xpBoost * XP_BOOST_PER_SKILL_POINT * 100).toFixed(0));
         if (reviewMasteryLevelEl && buyReviewMasteryBtnEl) updateSkillUI('reviewMastery', reviewMasteryLevelEl, buyReviewMasteryBtnEl, (skills.reviewMastery * REVIEW_MASTERY_XP_PER_POINT));
         if (acceleratedRecallLevelEl && buyAcceleratedRecallBtnEl) updateSkillUI('acceleratedRecall', acceleratedRecallLevelEl, buyAcceleratedRecallBtnEl, (skills.acceleratedRecall * ACCELERATED_RECALL_PERCENT_PER_POINT * 100).toFixed(0));
         if (studyBurstLevelEl && buyStudyBurstBtnEl) updateSkillUI('studyBurst', studyBurstLevelEl, buyStudyBurstBtnEl, (getMomentumBonus()*100).toFixed(0));
         if (efficientLearnerLevelEl && buyEfficientLearnerBtnEl) updateSkillUI('efficientLearner', efficientLearnerLevelEl, buyEfficientLearnerBtnEl, (getDeepUnderstandingMultiplier()*100).toFixed(0));
         if (focusMasteryLevelEl && buyFocusMasteryBtnEl) updateSkillUI('focusMastery', focusMasteryLevelEl, buyFocusMasteryBtnEl, skills.focusMastery * FOCUS_MASTERY_XP_PER_POINT);
         if (quizInsightLevelEl && buyQuizInsightBtnEl) updateSkillUI('quizInsight', quizInsightLevelEl, buyQuizInsightBtnEl, skills.quizInsight * QUIZ_INSIGHT_XP_PER_POINT);
         const qiEffect = document.getElementById('quiz-insight-effect');
         if (qiEffect) qiEffect.textContent = `+${skills.quizInsight * QUIZ_INSIGHT_XP_PER_POINT} XP per correct quiz answer`;
         // Update focus mastery effect text
         const fmEffect = document.getElementById('focus-mastery-effect');
         if (fmEffect) fmEffect.textContent = `+${skills.focusMastery * FOCUS_MASTERY_XP_PER_POINT} XP per Focus Session completed`;

         // Live skill effect text
         const eff = document.getElementById('xp-boost-effect');
         if (eff) eff.textContent = skills.xpBoost > 0 ? `+${(skills.xpBoost * XP_BOOST_PER_SKILL_POINT * 100).toFixed(0)}% XP from all sources` : '+0% XP from all sources';
         const eff2 = document.getElementById('review-mastery-effect');
         if (eff2) eff2.textContent = skills.reviewMastery > 0 ? `+${skills.reviewMastery * REVIEW_MASTERY_XP_PER_POINT} XP per completed review` : '+0 XP per completed review';
         const eff3 = document.getElementById('accelerated-recall-effect');
         if (eff3) eff3.textContent = skills.acceleratedRecall > 0 ? `${(skills.acceleratedRecall * ACCELERATED_RECALL_PERCENT_PER_POINT * 100).toFixed(0)}% shorter review intervals` : '0% shorter review intervals';
         const eff4 = document.getElementById('study-burst-effect');
         if (eff4) {
             const mb = getMomentumBonus();
             eff4.textContent = skills.studyBurst > 0
                 ? `+${(mb*100).toFixed(0)}% XP (${dailyStreak}-day streak × ${skills.studyBurst * 0.5}%/day, cap 50%)`
                 : 'Streak XP bonus: 0% (invest SP to activate)';
         }
         const eff5 = document.getElementById('efficient-learner-effect');
         if (eff5) eff5.textContent = skills.efficientLearner > 0
             ? `+${(getDeepUnderstandingMultiplier()*100).toFixed(0)}% XP bonus when you rate a topic 🟢 Solid`
             : '+0% bonus for Solid ratings (invest SP to activate)';
         const spAvail = document.getElementById('skills-sp-available');
         if (spAvail) spAvail.textContent = skillPoints;

         // useStudyBurstBtnEl removed
         if (false) {
            const today = getTodayDateString();
         }

         // Update daily check-in button state
         if (dailyStudyBtnEl) {
             const today = getTodayDateString();
             const alreadyDone = lastStudyDate === today;
             dailyStudyBtnEl.disabled = alreadyDone;
             dailyStudyBtnEl.textContent = alreadyDone ? '✓ Checked In Today' : 'Daily Check-in';
             dailyStudyBtnEl.title = alreadyDone ? 'Already checked in today. Come back tomorrow!' : 'Mark your daily study session complete. Resets daily.';
         }

         // Next specialty unlock preview
         const nextSpecEl = document.getElementById('next-specialty-unlock');
         if (nextSpecEl) {
             const sortedSpecs = Object.entries(specialties)
                 .filter(([, s]) => level < s.requiredLevel)
                 .sort((a, b) => a[1].requiredLevel - b[1].requiredLevel);
             if (sortedSpecs.length > 0) {
                 const [nextName, nextData] = sortedSpecs[0];
                 const levelsAway = nextData.requiredLevel - level;
                 nextSpecEl.innerHTML = `<strong>Next unlock:</strong> ${nextData.icon} ${nextName}<br><small>Level ${nextData.requiredLevel} &mdash; ${levelsAway} level${levelsAway !== 1 ? 's' : ''} away</small>`;
             } else {
                 nextSpecEl.innerHTML = `<strong>✅ All specialties unlocked!</strong>`;
             }
         }
     }
     function updateSkillUI(skillName, levelEl, buttonEl, effectValue) {
         // Check elements and data attributes exist
         if (!levelEl || !buttonEl || !buttonEl.dataset || buttonEl.dataset.maxLevel === undefined || buttonEl.dataset.baseCost === undefined) {
             console.warn(`Missing elements or data attributes for skill UI: ${skillName}`);
             return;
         }
         const currentLevel = skills[skillName];
         const maxLevel = parseInt(buttonEl.dataset.maxLevel);
         const baseCost = parseInt(buttonEl.dataset.baseCost);
         // Ensure baseCost and currentLevel are valid numbers before calculating next cost
         if (isNaN(baseCost) || isNaN(currentLevel)) {
             console.error(`Invalid baseCost or currentLevel for skill ${skillName}`);
             return;
         }
         const nextLevelCost = baseCost + currentLevel;

         // Always show actual level number in the badge
         levelEl.textContent = currentLevel;

         // Update Button State
         const costSpan = buttonEl.querySelector('.skill-cost'); // Get cost span element

         if (currentLevel >= maxLevel) {
             buttonEl.disabled = true;
             buttonEl.textContent = "Max Level"; // Set text directly
             if (costSpan) costSpan.remove(); // Remove cost span if it exists
             buttonEl.classList.add('max-level');
         } else {
             buttonEl.disabled = skillPoints < nextLevelCost;
             buttonEl.classList.remove('max-level');
             // Set base text content first, then manage the span
             buttonEl.textContent = "Upgrade ";
             let currentCostSpan = buttonEl.querySelector('.skill-cost'); // Re-check after setting textContent
             if (!currentCostSpan) {
                 currentCostSpan = document.createElement('span');
                 currentCostSpan.className = 'skill-cost';
                 buttonEl.appendChild(currentCostSpan);
             }
             currentCostSpan.textContent = `(Cost: ${nextLevelCost} SP)`;
             currentCostSpan.style.display = 'inline'; // Ensure visible
         }
     }


    // ===========================
    // ===== Save/Load =====
    // ===========================
     function saveProgress() {
         const data = { xp, level, achievements, studied, totalQuestions, ankiCards, totalReviewsCompleted, questLog, dailyStreak, longestStreak, lastStudyDate, lastStudyBurstDate, skillPoints, skills, totalSkillLevelsPurchased, masteredSpecialtyCount, currentTheme, dailyTasks, lastTasksGeneratedDate, monthlyTasks, lastMonthlyTasksGeneratedDate, monthlyTaskProgress: { ...monthlyTaskProgress, specialtiesStudiedThisMonth: Array.from(monthlyTaskProgress.specialtiesStudiedThisMonth || []) }, totalDailyTasksCompleted, studyHeatmap, lastCaseBonusDate, totalStudyMinutes, focusSessionsCompleted, examDate, examName, streakFreezes, studyNotes, weeklyStats, prestigeLevel, totalPrestigeXPMultiplier, personalRecords, todayRecordTracking, quizHistory, questionStats, customTopics, bossBattleResults };
         try {
             localStorage.setItem(SAVE_KEY, JSON.stringify(data));
         }
         catch (e) {
             console.error("SAVE_DEBUG: Failed to save progress to localStorage:", e);
             showNotification("Error: Could not save progress. Storage might be full or disabled.", 0);
         }
     }
     function loadProgress() {
         try {
             const savedDataString = localStorage.getItem(SAVE_KEY);
             if (savedDataString) {
                 const data = JSON.parse(savedDataString);

                 xp = data.xp || 0;
                 level = data.level || 1;
                 achievements = data.achievements || [];
                 studied = data.studied || {};
                 totalQuestions = data.totalQuestions || 0;
                 ankiCards = data.ankiCards || 0;
                 totalReviewsCompleted = data.totalReviewsCompleted || 0;
                 questLog = (data.questLog || []).slice(0, 200); // trim old saves on load
                 dailyStreak = data.dailyStreak || 0;
                 longestStreak = data.longestStreak || 0;
                 lastStudyDate = data.lastStudyDate || null;
                 lastStudyBurstDate = data.lastStudyBurstDate || null;
                 skillPoints = data.skillPoints || 0;
                 skills = {
                     xpBoost: data.skills?.xpBoost || 0,
                     reviewMastery: data.skills?.reviewMastery || 0,
                     acceleratedRecall: data.skills?.acceleratedRecall || 0,
                     studyBurst: data.skills?.studyBurst || 0,
                     efficientLearner: data.skills?.efficientLearner || 0,
                     focusMastery: data.skills?.focusMastery || 0,
                     quizInsight: data.skills?.quizInsight || 0
                 };
                 totalSkillLevelsPurchased = data.totalSkillLevelsPurchased || 0;
                 masteredSpecialtyCount = data.masteredSpecialtyCount || 0;
                 currentTheme = data.currentTheme || 'dark';
                 dailyTasks = data.dailyTasks || [];
                 lastTasksGeneratedDate = data.lastTasksGeneratedDate || null;
                 totalDailyTasksCompleted = data.totalDailyTasksCompleted || 0;
                 studyHeatmap = data.studyHeatmap || {};
                 lastCaseBonusDate = data.lastCaseBonusDate || null;
                 totalStudyMinutes = data.totalStudyMinutes || 0;
                 focusSessionsCompleted = data.focusSessionsCompleted || 0;
                 examDate = data.examDate || null;
                 examName = data.examName || '';
                 streakFreezes = data.streakFreezes || 0;
                 studyNotes = data.studyNotes || {};
                 weeklyStats = data.weeklyStats || { topics: 0, questions: 0, reviews: 0, xpEarned: 0, lastResetDate: null };
                 prestigeLevel = data.prestigeLevel || 0;
                 totalPrestigeXPMultiplier = data.totalPrestigeXPMultiplier || 1.0;
                 personalRecords = data.personalRecords || { mostTopicsInOneDay: 0, mostQuestionsInOneDay: 0, mostXPInOneDay: 0 };
                 if (data.todayRecordTracking && typeof data.todayRecordTracking === 'object') todayRecordTracking = data.todayRecordTracking;
                 quizHistory = data.quizHistory || {};
                 questionStats = data.questionStats || {};
                 customTopics = data.customTopics || {};
                 bossBattleResults = data.bossBattleResults || {};
monthlyTasks = data.monthlyTasks || [];
// Patch any saved tasks that still reference "AI" from old versions
monthlyTasks.forEach(t => {
    if (t.description) t.description = t.description.replace(/AI quiz/gi, 'USMLE quiz').replace(/AI USMLE/gi, 'USMLE');
    if (t.name)        t.name        = t.name.replace(/💡 The Clinical Examiner/, '📝 The Clinical Examiner');
});
lastMonthlyTasksGeneratedDate = data.lastMonthlyTasksGeneratedDate || null;
monthlyTaskProgress = { topicsStudiedThisMonthCount:0, reviewsCompletedThisMonthCount:0, questionsAnsweredThisMonthCount:0, levelsGainedThisMonthCount:0, solidRatingsThisMonthCount:0, focusSessionsThisMonthCount:0, quizSessionsThisMonthCount:0, levelAtMonthStart: data.level||1, ...(data.monthlyTaskProgress||{}) };
// Restore Set type immediately — JSON.parse converts Set→Array and we need it back as Set
if (!monthlyTaskProgress.specialtiesStudiedThisMonth || typeof monthlyTaskProgress.specialtiesStudiedThisMonth.add !== 'function') {
    monthlyTaskProgress.specialtiesStudiedThisMonth = new Set(
        Array.isArray(monthlyTaskProgress.specialtiesStudiedThisMonth)
            ? monthlyTaskProgress.specialtiesStudiedThisMonth : []
    );
}
monthlyTaskProgress.specialtiesStudiedThisMonthCount = monthlyTaskProgress.specialtiesStudiedThisMonth.size;
// Ensure levelAtMonthStart is reasonable if loading old save
if (!monthlyTaskProgress.levelAtMonthStart && data.level) {
    monthlyTaskProgress.levelAtMonthStart = data.level;
} else if (!monthlyTaskProgress.levelAtMonthStart) {
    monthlyTaskProgress.levelAtMonthStart = 1;
}

             } else {
                 // Reset to defaults if no save data
                 xp = 0; level = 1; achievements = []; studied = {}; totalQuestions = 0; ankiCards = 0;
                 totalReviewsCompleted = 0; questLog = []; dailyStreak = 0; longestStreak = 0;
                 lastStudyDate = null; lastStudyBurstDate = null; skillPoints = 0;
                 skills = { xpBoost: 0, reviewMastery: 0, acceleratedRecall: 0, studyBurst: 0, efficientLearner: 0, focusMastery: 0, quizInsight: 0 };
                 studyNotes = {}; customTopics = {}; quizHistory = {}; questionStats = {};
                 totalSkillLevelsPurchased = 0; masteredSpecialtyCount = 0; currentTheme = 'dark';
                 dailyTasks = []; lastTasksGeneratedDate = null;
monthlyTasks = []; lastMonthlyTasksGeneratedDate = null; monthlyTaskProgress = { topicsStudiedThisMonthCount:0, reviewsCompletedThisMonthCount:0, questionsAnsweredThisMonthCount:0, levelsGainedThisMonthCount:0, solidRatingsThisMonthCount:0, focusSessionsThisMonthCount:0, quizSessionsThisMonthCount:0, levelAtMonthStart:1 };
             }
         } catch (e) {
             console.error("LOAD_DEBUG: Failed to load or parse progress:", e);
             showNotification("Error loading save data. Starting fresh or save corrupted.", 5000);
             // Reset to defaults on error
             xp = 0; level = 1; achievements = []; studied = {}; totalQuestions = 0; ankiCards = 0;
             totalReviewsCompleted = 0; questLog = []; dailyStreak = 0; longestStreak = 0;
             lastStudyDate = null; lastStudyBurstDate = null; skillPoints = 0;
             skills = { xpBoost: 0, reviewMastery: 0, acceleratedRecall: 0, studyBurst: 0, efficientLearner: 0, focusMastery: 0, quizInsight: 0 };
             totalSkillLevelsPurchased = 0; masteredSpecialtyCount = 0; currentTheme = 'dark';
             dailyTasks = []; lastTasksGeneratedDate = null;
monthlyTasks = []; lastMonthlyTasksGeneratedDate = null; monthlyTaskProgress = { topicsStudiedThisMonthCount:0, reviewsCompletedThisMonthCount:0, questionsAnsweredThisMonthCount:0, levelsGainedThisMonthCount:0, solidRatingsThisMonthCount:0, focusSessionsThisMonthCount:0, quizSessionsThisMonthCount:0, levelAtMonthStart:1 };
         }

         applyTheme(currentTheme);
         // Backfill focus field on old heatmap entries that predate the focus tracker
         for (const dateKey in studyHeatmap) {
             if (studyHeatmap[dateKey].focus === undefined) studyHeatmap[dateKey].focus = 0;
         }

         for (const spec in studied) {
             if (studied.hasOwnProperty(spec) && typeof studied[spec] !== 'object') {
                 delete studied[spec]; // Remove corrupted entries
             }
         }
         if (totalSkillLevelsPurchased === 0 && Object.values(skills).some(lvl => lvl > 0)) {
             totalSkillLevelsPurchased = Object.values(skills).reduce((sum, lvl) => sum + lvl, 0);
         }
         if (masteredSpecialtyCount === 0 && Object.keys(studied).length > 0) {
             let count = 0;
             for (const specName in specialties) {
                 const specData = specialties[specName];
                 if (level >= specData.requiredLevel && studied[specName] &&
                     specData.diseases.every(d => studied[specName][d])) { count++; }
             }
             masteredSpecialtyCount = count;
         }
     }


    function handleAddQuestions() {
        if (!questionsInputEl) return;
        const count = parseInt(questionsInputEl.value);
        if (!isNaN(count) && count > 0) {
            // Reset daily activity flags if it's a new day
            const today = getTodayDateString();
            if (dailyActivityDate.date !== today) {
                dailyActivityDate.date = today;
                dailyActivityFlags = { questionsAnswered: false, topicsStudied: false, reviewDone: false };
            }
            const baseXP = count * XP_PER_QUESTION;
            const gainedXpActual = gainXP(baseXP);
            showXpToast(gainedXpActual, 'Questions');
            totalQuestions += count;
            addQuest(`Answered ${count} questions (+${gainedXpActual} XP)`);
            questionsInputEl.value = "";
            dailyActivityFlags.questionsAnswered = true;
            checkDailyTriple();
            recordHeatmapActivity('questions', count);
            if (weeklyStats) weeklyStats.questions = (weeklyStats.questions || 0) + count;
            // Personal records
            updateTodayRecordTracking();
            todayRecordTracking.questions = (todayRecordTracking.questions || 0) + count;
            checkPersonalRecords();
            updateTaskProgress(TASK_TYPES.QUESTIONS, count);
            updateTaskProgress(TASK_TYPES.HARD_QUESTIONS, count);
            checkQuestionAchievements();
            if (getYearMonthString() === lastMonthlyTasksGeneratedDate) {
                monthlyTaskProgress.questionsAnsweredThisMonthCount += count;
                updateActiveMonthlyTasksProgress();
            }
            updateAndSave();
        } else {
            playSound('error');
            showToast("Please enter a valid number of questions (> 0).", 'error');
            questionsInputEl.value = "";
        }
    }

    // ── Boss Battle Definitions (constant, not recreated each level-up) ──
    const BOSS_DEFINITIONS = {
        20:  { name: 'The Hospital Entrance Exam',  emoji: '🏥', subtitle: 'Internal Medicine & Core Clinical', topic: 'Internal Medicine, Emergency Medicine, and core clinical reasoning', reward: { xp: 500,  sp: 3  } },
        36:  { name: 'The Cardiovascular Gauntlet', emoji: '❤️', subtitle: 'Cardiology & Pulmonology',           topic: 'Cardiology, Pulmonology, and cardiopulmonary physiology',            reward: { xp: 750,  sp: 4  } },
        51:  { name: 'The Neuroscience Trial',      emoji: '💡', subtitle: 'Neurology & Psychiatry',             topic: 'Neurology, Psychiatry, and neurophysiology',                         reward: { xp: 1000, sp: 5  } },
        80:  { name: 'The Surgical Theatre Test',   emoji: '⚔️', subtitle: 'Surgical Specialties',              topic: 'Orthopedics, Anesthesiology, Urology, and perioperative care',       reward: { xp: 1500, sp: 6  } },
        102: { name: 'THE GRAND FINAL EXAM',        emoji: '👑', subtitle: 'All of Medicine',                   topic: 'broad clinical medicine across all major specialties',                reward: { xp: 3000, sp: 10 } },
    };
    function checkLevelUp() {
        let leveledUp = false;
        let xpNeeded = calculateXpNeededForLevel(level);

        while (xp >= xpNeeded && xpNeeded > 0) {
            xp -= xpNeeded;
            level++;
            leveledUp = true;

            let pointsGainedBase = SKILL_POINTS_PER_LEVEL;
            let bonusSP = BONUS_SP_MILESTONES[level] || 0;
            let totalPointsGained = pointsGainedBase + bonusSP;

            gainSP(totalPointsGained);

            playSound('levelUp');
            addQuest(`Leveled Up! Reached Level ${level} (+${totalPointsGained} Skill Point${totalPointsGained > 1 ? 's' : ''})`);

            // Celebration overlay for every level-up
            triggerCelebration(`🎉 Level Up! 🎉<br><span style="font-size:0.6em">Reached Level ${level}!</span><br><span style="font-size:0.45em">+${totalPointsGained} Skill Point${totalPointsGained > 1 ? 's' : ''}</span>`);

            if (bonusSP > 0) {
                addQuest(`Level Milestone Reached! +${bonusSP} Bonus Skill Points!`);
                showNotification(`🎉 Level ${level} Milestone! +${bonusSP} Bonus SP! 🎉`, 5000);
            }

            checkLevelAchievements();

            // ── REAL BOSS BATTLES ──
            if (BOSS_DEFINITIONS[level]) {
                const bossKey = `boss_${level}`;
                if (!bossBattleResults[bossKey]) {
                    // First time at this level — trigger the battle after a short delay
                    setTimeout(() => triggerBossBattle(level, BOSS_DEFINITIONS[level]), 1800);
                }
            }

            updateProfilePicture();

            // Contextual level-up narratives — every specialty unlock has a message
            const narrativeMessages = {
                // ── PHASE 1: THE FOUNDATIONAL FIVE ──
                3:   "🔬 Physiology unlocked. You now know the body's blueprints — start learning how it breathes, pumps, and thinks.",
                6:   "🔬 Biochemistry unlocked. Every disease is chemistry gone wrong. Master the reactions before the reactions master you.",
                9:   "🔬 Microbiology unlocked. Your enemy has a name, a shape, and a weakness. Learn all three.",
                12:  "💊 Pharmacology unlocked. The Foundational Five are complete. You now hold the keys to understanding disease at every level.",
                // ── PHASE 2: THE BRIDGE ──
                16:  "🔬 Pathology unlocked. This is where basic science becomes clinical understanding. Every diagnosis begins here.",
                // ── PHASE 3: CORE CLINICAL ──
                20:  "⚕️ Internal Medicine unlocked. The trunk of the entire clinical tree. Everything else branches from this.",
                24:  "👶 Pediatrics unlocked. Children are not small adults. Their physiology, doses, and presentations are entirely their own.",
                28:  "🚑 Emergency Medicine unlocked. You now have 5 minutes to save a life. Pattern recognition and calm under pressure start here.",
                32:  "⚔️ General Surgery unlocked. The blade in your hands is hard-earned. Know when to cut — and when to close.",
                36:  "❤️ Cardiology unlocked. Every heartbeat is a vote for survival. Learn to read them all.",
                39:  "🌬️ Pulmonology unlocked. You have taken 20,000 breaths today. Now learn every way they can go wrong.",
                42:  "🍎 Gastroenterology unlocked. The gut talks to the brain, the immune system, and every organ it touches.",
                45:  "⚗️ Nephrology unlocked. The kidneys filter 180 litres a day and ask for nothing in return. Until they do.",
                48:  "⚗️ Endocrinology unlocked. Hormones run everything in the background. When they fail, everything fails.",
                51:  "🧠 Neurology unlocked. 86 billion neurons. 100 trillion synapses. The most complex system in the known universe.",
                54:  "🤰 Obstetrics & Gynecology unlocked. Two lives in the room. Every decision carries double the weight.",
                57:  "🧠 Psychiatry unlocked. The mind is the hardest organ to examine and the easiest to dismiss. Don't.",
                60:  "💅 Dermatology unlocked. The skin never lies. It tells the story of every system beneath it.",
                63:  "📷 Radiology unlocked. Learn to see inside without touching. The image holds more than the patient tells you.",
                66:  "🦟 Infectious Diseases unlocked. The great detectives of medicine. Every unusual presentation is a mystery to solve.",
                69:  "🎗️ Hematology & Oncology unlocked. Blood disorders and cancer — intellectually demanding and deeply human fields.",
                72:  "📋 Orthopedics unlocked. The scaffold of the body is now yours to understand.",
                74:  "💧 Urology unlocked. Underestimated until it fails. Every system that depends on flow depends on this one.",
                76:  "👁️ Ophthalmology unlocked. The eye is not just a sense organ — it is a direct window into the brain.",
                78:  "👂 ENT unlocked. The gateways of the face. What enters and exits the body passes through here first.",
                80:  "😴 Anesthesiology unlocked. You are the silent guardian of the operating room. The patient trusts you with their unconscious life.",
                82:  "💪 Rheumatology unlocked. The immune system attacking its own host. Precision and patience required.",
                84:  "🚨 Critical Care Medicine unlocked. The last line between life and death. Every protocol here was written in someone's tragedy.",
                86:  "♿ Physical Medicine & Rehabilitation unlocked. When the acute phase ends, the real work begins — rebuilding a life.",
                88:  "🤧 Allergy & Immunology unlocked. When the immune system overreacts, the consequences are systemic.",
                90:  "👴 Geriatrics unlocked. Medicine at its most human. The elderly are complex. Learn to listen differently.",
                92:  "🛡️ Preventive Medicine unlocked. The greatest achievement in medicine is the disease that never happened.",
                94:  "🕊️ Palliative Care unlocked. When cure is no longer the goal, care becomes the entire purpose.",
                96:  "⚖️ Medical Ethics unlocked. You have the knowledge. Now ask: what SHOULD be done? Every clinical decision has a moral dimension.",
                98:  "🔬 Genetics & Genomics unlocked. You are reading the code that underlies all disease. The future of medicine is written here.",
                100: "🌍 Global Health unlocked. Level 100. Seven billion patients. One world. Local decisions have global consequences.",
                102: "🎓 Medical Education unlocked. Level 102. To teach is the highest form of mastery. You have not just learned medicine — you have earned the right to pass it on.",
            };
            const narrative = narrativeMessages[level] ||
                (level < 9  ? `Level ${level}. The Foundational Five await. Build the base before the tower.` :
                 level < 18 ? `Level ${level}. Pathology bridges science and clinic. Your clinical career approaches.` :
                 level < 40 ? `Level ${level}. Core clinical medicine is deepening. Keep going.` :
                 level < 75 ? `Level ${level}. Each organ system reveals a new world of disease.` :
                 level < 120 ? `Level ${level}. You are entering the realm of specialists.` :
                 level < 160 ? `Level ${level}. The disciplines that span all of medicine.` :
                 level < 210 ? `Level ${level}. The wisdom tier. Few physicians reach this far.` :
                 `Level ${level}. You are in rarefied territory. Medicine has no ceiling.`);
            updateNarrative(narrative);

            // Check if all specialties are now unlocked

// Monthly Task Update for gaining levels
if (getYearMonthString() === lastMonthlyTasksGeneratedDate) {
    if (level > monthlyTaskProgress.levelAtMonthStart) { // Make sure levelAtMonthStart is set
        monthlyTaskProgress.levelsGainedThisMonthCount = level - monthlyTaskProgress.levelAtMonthStart;
    } else { // This case should ideally not happen if levelAtMonthStart is correctly initialized
        monthlyTaskProgress.levelsGainedThisMonthCount = 0;
    }
    updateActiveMonthlyTasksProgress();
}

            xpNeeded = calculateXpNeededForLevel(level); // Recalculate for next level
        }

        if (leveledUp) {
            // Re-render to show newly unlocked specialties, preserve scroll position
            const scrollY = window.scrollY;
            renderSpecialties(specialtySearchInputEl ? specialtySearchInputEl.value : '');
            setTimeout(() => window.scrollTo(0, scrollY), 0);
        }
        // No need to call updateStatsUI here, it's handled by gainXP or other callers
        return leveledUp;
    }

    function updateProfilePicture() {
        if (!profilePictureEl || !profilePictureTitleEl) return;
        let currentMilestoneLevel = 1;
        const sortedMilestoneLevels = Object.keys(PROFILE_PICTURES).map(Number).sort((a, b) => a - b);

        for (const milestoneLevel of sortedMilestoneLevels) {
            if (level >= milestoneLevel) {
                currentMilestoneLevel = milestoneLevel;
            } else {
                break;
            }
        }

        const pfpData = PROFILE_PICTURES[currentMilestoneLevel];
        const defaultPfp = 'https://placehold.co/110x110/2a2a2a/f4c430?text=Healer'; // Fallback

        if (pfpData) {
             if (profilePictureEl.src !== pfpData.src) {
                 profilePictureEl.src = pfpData.src;
             }
             profilePictureTitleEl.textContent = pfpData.title || `Level ${level}`;
         } else {
             if (profilePictureEl.src !== defaultPfp) {
                 profilePictureEl.src = defaultPfp;
             }
             profilePictureTitleEl.textContent = `Level ${level}`;
         }
         profilePictureEl.onerror = () => { // Handle image loading errors
            console.error("Error loading profile picture:", profilePictureEl.src);
            profilePictureEl.src = defaultPfp;
            profilePictureEl.onerror = null;
         };
    }

    function handleRecordDailyStudy() {
        const today = getTodayDateString();
        if (lastStudyDate !== today) {
            // New day — break any leftover combo from yesterday
            if (comboCount > 0) breakCombo();
            const now = new Date();
            const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
            const yesterdayString = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

            // Check if streak freeze should auto-apply
            const freezeApplied = checkAndApplyStreakFreeze();

            const loginXPGained = gainXP(XP_PER_DAILY_LOGIN);
            trackWeeklyXP(loginXPGained);
            addQuest(`Daily Login Bonus: +${loginXPGained} XP.`);
            showToast(`☀️ Daily Login Bonus: +${loginXPGained} XP!`, 'success', 3000);
            checkAchievement("Streak Starter");

            if (lastStudyDate && Math.round((new Date(today + 'T00:00:00') - new Date(lastStudyDate + 'T00:00:00')) / MS_PER_DAY) >= 7) checkAchievement("Comeback Kid");
            const continueStreak = (lastStudyDate === yesterdayString) || freezeApplied;
            dailyStreak = continueStreak ? dailyStreak + 1 : 1;
            lastStudyDate = today;
            if (dailyStreak > longestStreak) longestStreak = dailyStreak;

            // Daily check-in doesn't add heatmap activity — only real study does
            addQuest(`Daily Study Recorded. Streak: ${dailyStreak} day(s). Longest: ${longestStreak} day(s).`);
            checkAndResetWeeklyStats();

            let milestoneNotification = '';
            if (DAILY_STREAK_BONUS_XP[dailyStreak]) {
                const bonusXp = DAILY_STREAK_BONUS_XP[dailyStreak];
                const actualBonusXp = gainXP(bonusXp);
                addQuest(`Streak Milestone (${dailyStreak} days)! Bonus: +${actualBonusXp} XP.`);
                milestoneNotification += `🔥 Streak Milestone (${dailyStreak} days)! +${actualBonusXp} XP!`;
            }
            if (DAILY_STREAK_BONUS_SP[dailyStreak]) {
                const bonusSp = DAILY_STREAK_BONUS_SP[dailyStreak];
                gainSP(bonusSp);
                addQuest(`Streak Milestone (${dailyStreak} days)! Bonus: +${bonusSp} SP.`);
                milestoneNotification += `${milestoneNotification ? ' &' : '💎 Streak Milestone ('+dailyStreak+' days)!'} +${bonusSp} SP!`;
            }
            if (milestoneNotification) {
                showNotification(milestoneNotification, 5000);
            }

            // Update longest streak this month for monthly challenge
            if (getYearMonthString() === lastMonthlyTasksGeneratedDate) {
                monthlyTaskProgress.longestStreakThisMonth = Math.max(monthlyTaskProgress.longestStreakThisMonth||0, dailyStreak);
            }
            checkStreakAchievements();
            updateAndSave();
        } else {
            showToast("Daily study already recorded for today! ☀️", 'warning');
            playSound('error');
        }
    }

    async function toggleDisease(specialty, disease, checkbox) {
        if (checkbox.disabled || (studied[specialty] && studied[specialty][disease])) {
            return;
        }

        // Confidence starts at "ok" (2); quiz results adjust it automatically afterwards
        const confidence = 2;
        // 1=shaky → review in 1 day, 2=ok → normal schedule, 3=solid → 2× interval
        const intervalMultiplier = confidence === 1 ? 0.5 :
                                   confidence === 3 ? 2.0 : 1.0;
        const deepBonus = confidence === 3 ? getDeepUnderstandingMultiplier() : 0;
        const xpMultiplier = confidence === 1 ? 0.75 :
                             confidence === 3 ? (1.25 + deepBonus) : 1.0;

        const now = Date.now();
        studied[specialty] = studied[specialty] || {};
        let xpGainedBase = Math.ceil(XP_PER_DISEASE * xpMultiplier);
        let intervalIndex = 0;
        // Deep Understanding bonus is applied via xpMultiplier (confidence-based)
        // No random proc — replaced with deterministic Solid rating bonus

        const intervalDurationMs = REVIEW_INTERVALS_DAYS[intervalIndex] * MS_PER_DAY
            * getCurrentReviewIntervalMultiplier() * intervalMultiplier;
        const nextReviewTime = now + intervalDurationMs;

        studied[specialty][disease] = {
            completedTime: now,
            nextReview: nextReviewTime,
            reviewIntervalIndex: intervalIndex,
            confidence: confidence
        };

        checkbox.checked = true;
        checkbox.disabled = true;

        const actualXPGained = gainXP(xpGainedBase);
        const comboBonus = getComboXP(xpGainedBase) - xpGainedBase;
        if (comboBonus > 0) gainXP(comboBonus);
        const displayXP = actualXPGained + comboBonus;

        incrementCombo();
        recordHeatmapActivity('topics');
        const confLabel = confidence === 1 ? ' 🔴' : confidence === 3 ? ' 🟢' : ' 🟡';
        showXpToast(displayXP, `Studied${confLabel}${comboCount >= COMBO_TIERS[0].min ? ` ${getCurrentComboMultiplier()}×` : ''}`);
        playSound('diseaseCheck');
        const daysToReview = Math.max(1, Math.round(intervalDurationMs / MS_PER_DAY));
        addQuest(`Studied: ${disease} (${specialty})${confLabel} (+${actualXPGained} XP). Review in ${daysToReview} day(s).`);

        updateTaskProgress(TASK_TYPES.DISEASES, 1);
        if (confidence === 3) updateTaskProgress(TASK_TYPES.SOLID_RATING, 1);
        checkDiseaseAchievements();
        checkSpecialtyMastery(specialty, true);
        if (getYearMonthString() === lastMonthlyTasksGeneratedDate) {
            monthlyTaskProgress.topicsStudiedThisMonthCount++;
            if (!monthlyTaskProgress.specialtiesStudiedThisMonth || typeof monthlyTaskProgress.specialtiesStudiedThisMonth.add !== 'function') monthlyTaskProgress.specialtiesStudiedThisMonth = new Set(Array.isArray(monthlyTaskProgress.specialtiesStudiedThisMonth) ? monthlyTaskProgress.specialtiesStudiedThisMonth : []);
            monthlyTaskProgress.specialtiesStudiedThisMonth.add(specialty);
            if (confidence === 3) monthlyTaskProgress.solidRatingsThisMonthCount = (monthlyTaskProgress.solidRatingsThisMonthCount||0) + 1;
            updateActiveMonthlyTasksProgress();
        }
        updateAndSave();
        renderPlanner(); renderNextUp();
        renderSpecialties(specialtySearchInputEl ? specialtySearchInputEl.value : '');   // refresh counts + show the quiz/note buttons right away
    }

    function recalculateMasteredSpecialtyCount() {
         let count = 0;
         for (const specName in specialties) {
             const specData = specialties[specName];
             if (level >= specData.requiredLevel && studied[specName] && specData.diseases.every(diseaseName => studied[specName][diseaseName])) {
                 count++;
             }
         }
         masteredSpecialtyCount = count;
         updateStatsUI();
     }

    function checkSpecialtyMastery(specialty, justMasteredCheck = false) {
        if (!specialties[specialty]) return;
        const specData = specialties[specialty];
        if (level < specData.requiredLevel) return;

        const allStudied = specData.diseases.every(diseaseName => studied[specialty]?.[diseaseName]);

        if (allStudied) {
            const specialtyAchievementsMap = {
                "Anatomy": "Anatomy Expert",
                "Physiology": "Physiology Pro",
                "Internal Medicine": "Clinical Apprentice", // covered by level check, but mastery is separate
                "Biochemistry": "Biochem Buff",
                "Microbiology": "Micro Mastermind",
                "Emergency Medicine": "ER Enthusiast",
                "General Surgery": "Surgical Samurai",
                "Pharmacology": "Pharm Fanatic",
                "Obstetrics & Gynecology": "OB/GYN Oracle",
                "Psychiatry": "Psychiatry Prodigy",
                "Dermatology": "Dermatology Dynamo",
                "Radiology": "Radiology Rockstar",
                "Pathology": "Pathology Pioneer",
                "Cardiology": "Cardiology Conqueror",
                "Pulmonology": "Pulmonology Pro",
                "Gastroenterology": "GI Guru",
                "Nephrology": "Nephron Master",
                "Endocrinology": "Endocrine Expert",
                "Neurology": "Neurology Ninja",
                "Infectious Diseases": "Infectious Intellect",
                "Rheumatology": "Rheum Ruler",
                "Hematology & Oncology": "Heme/Onc Hero",
                "Orthopedics": "Ortho Overlord",
                "Urology": "Urology Virtuoso",
                "Ophthalmology": "Ophthalmology Oracle",
                "Otolaryngology (ENT)": "ENT Expert",
                "Critical Care Medicine": "Critical Care Commander",
                "Anesthesiology": "Anesthesia Ace",
                "Physical Medicine & Rehabilitation": "PM&R Pro",
                "Allergy & Immunology": "Allergy Alleviator",
                "Geriatrics": "Geriatric Guru",
                "Preventive Medicine": "Prev Med Pro",
                "Palliative Care": "Palliative Pro",
                "Medical Ethics": "Ethics Expert",
                "Genetics & Genomics": "Genetics Genius",
                "Global Health": "Global Health Guru",
                "Medical Education": "Medical Educator"
            };
            const achievementName = specialtyAchievementsMap[specialty];

            if (achievementName && checkAchievement(achievementName)) {
                updateNarrative(`You have mastered the art of ${specialty}!`);
            }
            checkAchievement("Medical Maestro");
            checkComboAchievements();

            if (justMasteredCheck) {
                 recalculateMasteredSpecialtyCount();
                 if (masteredSpecialtyCount >= 38) checkAchievement("Specialty Sovereign");
                 if (masteredSpecialtyCount >= 30) checkAchievement("Specialty Polymath");
                 if (masteredSpecialtyCount >= 25) checkAchievement("Specialty Omniscient");
                 if (masteredSpecialtyCount >= 20) checkAchievement("Specialty Grandmaster");
                 if (masteredSpecialtyCount >= 15) checkAchievement("Specialty Master");
                 if (masteredSpecialtyCount >= 5)  checkAchievement("Specialty Collector");
                 if (masteredSpecialtyCount >= 3)  checkAchievement("Specialty Explorer");
                 checkAllSpecialtiesMastered();
                 // Update just the header of this specialty without full re-render
                 const specEl = specialtiesContainerEl?.querySelector(`[data-spec-name="${specialty}"]`);
                 if (specEl) {
                     specEl.classList.add('mastered');
                     const h3 = specEl.querySelector('h3');
                     if (h3) {
                         const txt = h3.textContent.replace(' ⭐','');
                         const addBtn = h3.querySelector('button');
                         h3.textContent = txt + ' ⭐';
                         if (addBtn) h3.appendChild(addBtn);
                     }
                 }
             }
        }
    }

     function checkAllSpecialtiesMastered() {
         let totalUnlockedSpecialties = 0;
         let masteredUnlockedSpecialties = 0;
         for (const specName in specialties) {
             if (level >= specialties[specName].requiredLevel) {
                 totalUnlockedSpecialties++;
                 if (studied[specName] && specialties[specName].diseases.every(d => studied[specName][d])) {
                     masteredUnlockedSpecialties++;
                 }
             }
         }
      }

    const ACHIEVEMENT_REWARDS = {
        "Mistake Mender": {xp:150,sp:1},
        "Mistake Master": {xp:800,sp:3},
        "Weak Spot Hunter": {xp:200,sp:1},
        "Timed Block Survivor": {xp:250,sp:1},
        "Perfect Ten": {xp:200,sp:1},
        "Specialty Sweep": {xp:600,sp:2},
        "Insight Seeker": {xp:75,sp:0},
        "Clinical Insight": {xp:1000,sp:3},
        "Planner Keeper": {xp:300,sp:1},
        "Plan Follower": {xp:300,sp:1},
        "Comeback Kid": {xp:100,sp:0},
        "Anki Bridge": {xp:100,sp:0},
        "Safety Net": {xp:75,sp:0},
        "Cloud Keeper": {xp:75,sp:0},
        "Clinical Apprentice": {xp:50,sp:0},
        "Science Foundation": {xp:100,sp:1},
        "Medical Intern": {xp:200,sp:1},
        "Junior Resident": {xp:400,sp:2},
        "Resident Physician": {xp:600,sp:2},
        "Senior Physician": {xp:900,sp:3},
        "The Elite": {xp:1500,sp:5},
        "The Mythical": {xp:2500,sp:7},
        "The Transcendent": {xp:3000,sp:10},
        "Biochemical Scholar": {xp:150,sp:1},
        "Pharmacology Practitioner": {xp:200,sp:1},
        "Pathology Pioneer": {xp:250,sp:1},
        "Attending Physician": {xp:300,sp:2},
        "First Blood": {xp:25,sp:0},
        "Novice Diagnostician": {xp:75,sp:0},
        "Persistent Scholar": {xp:100,sp:0},
        "Domain Discoverer": {xp:150,sp:1},
        "Dedicated Healer": {xp:200,sp:1},
        "Topic Collector": {xp:300,sp:1},
        "Syllabus Surveyor": {xp:500,sp:2},
        "Compendium Compiler": {xp:750,sp:2},
        "Knowledge Architect": {xp:1000,sp:3},
        "Scholarly Sage": {xp:1500,sp:4},
        "Lore Master": {xp:2000,sp:5},
        "All Topics Studied": {xp:5000,sp:10},
        "Streak Starter": {xp:50,sp:0},
        "Streak Master": {xp:150,sp:1},
        "Dedicated Disciple": {xp:300,sp:1},
        "Daily Devotee": {xp:600,sp:2},
        "Centennial Streak": {xp:1000,sp:3},
        "Annual Achiever": {xp:3000,sp:5},
        "Review Rookie": {xp:50,sp:0},
        "Review Enthusiast": {xp:100,sp:0},
        "Review Veteran": {xp:200,sp:1},
        "Review Virtuoso": {xp:400,sp:1},
        "Review Legend": {xp:600,sp:2},
        "Memory Master": {xp:800,sp:2},
        "Recall Champion": {xp:1000,sp:3},
        "Retention Rockstar": {xp:1500,sp:3},
        "Spaced Repetition Sage": {xp:2000,sp:5},
        "Quiz Knight": {xp:100,sp:0},
        "Exam Overcomer": {xp:200,sp:1},
        "Skillful Scholar": {xp:400,sp:1},
        "Marathon of Medicine": {xp:750,sp:2},
        "Century of Cures": {xp:1000,sp:2},
        "Question Conqueror": {xp:1500,sp:3},
        "Knowledge Seeker": {xp:2000,sp:5},
        "Medical Maestro": {xp:500,sp:2},
        "Specialty Explorer": {xp:200,sp:1},
        "Specialty Collector": {xp:400,sp:1},
        "Specialty Master": {xp:1000,sp:3},
        "Specialty Grandmaster": {xp:1500,sp:4},
        "Specialty Omniscient": {xp:2000,sp:5},
        "Specialty Polymath": {xp:2500,sp:6},
        "Specialty Sovereign": {xp:5000,sp:10},
        "First Victory": {xp:500,sp:2},
        "Boss Slayer": {xp:2000,sp:5},
        "First Focus": {xp:50,sp:0},
        "Focus Warrior": {xp:300,sp:1},
        "Focus Adept":          {xp:100,  sp:0},
        "Focus Centurion":      {xp:500,  sp:2},
        "Relentless Focuser":   {xp:1000, sp:3},
        "The Pomodoro Sage":    {xp:2000, sp:5},
        "Focus Legend":         {xp:5000, sp:8},
        "Dawn Session":         {xp:150,  sp:0},
        "Weekend Scholar":      {xp:200,  sp:1},
        "Deep Work Master": {xp:1000,sp:3},
        "Task Taker": {xp:50,sp:0},
        "Task Master": {xp:100,sp:0},
        "Task Completer": {xp:200,sp:1},
        "Task Champion": {xp:400,sp:1},
        "Daily Duty": {xp:600,sp:2},
        "Task Veteran": {xp:1000,sp:3},
        "First Prestige": {xp:1000,sp:5},
        "Triple Prestige": {xp:2000,sp:7},
        "Max Prestige": {xp:5000,sp:10},
        "Quiz Ace": {xp:300,sp:1},
        "Quiz Veteran": {xp:500,sp:2},
        "First SP Spent": {xp:50,sp:0},
        "Burst Believer": {xp:75,sp:0},
        "Efficient Expert": {xp:75,sp:0},
        "Review Adept": {xp:75,sp:0},
        "Recall Expert": {xp:75,sp:0},
        "Skill Master": {xp:200,sp:1},
        "Peak Performance": {xp:500,sp:2},
        "Total Skill Enthusiast": {xp:150,sp:1},
        "Skill Collector": {xp:300,sp:1},
        "Ultimate Skill Mastery": {xp:600,sp:2},
        "Master of Many Skills": {xp:2500,sp:8},
        "XP Boost Master": {xp:750,sp:2},
        "Review Mastery Master": {xp:750,sp:2},
        "Accelerated Recall Master": {xp:750,sp:2},
        "Streak Lord": {xp:1000,sp:3},
        "The Honest Scholar": {xp:1000,sp:3},
        "Flow Initiator": {xp:75,sp:0},
        "Flow State Master": {xp:1000,sp:3},
        "All Skills Maxed": {xp:3000,sp:8},
        "Anatomy Expert": {xp:300,sp:1},
        "Physiology Pro": {xp:300,sp:1},
        "Biochem Buff": {xp:300,sp:1},
        "Micro Mastermind": {xp:300,sp:1},
        "Pharm Fanatic": {xp:350,sp:1},
        "Pathology Pioneer": {xp:350,sp:1},
        "ER Enthusiast": {xp:400,sp:1},
        "Surgical Samurai": {xp:400,sp:1},
        "OB/GYN Oracle": {xp:400,sp:1},
        "Psychiatry Prodigy": {xp:400,sp:1},
        "Dermatology Dynamo": {xp:450,sp:1},
        "Radiology Rockstar": {xp:450,sp:1},
        "Cardiology Conqueror": {xp:500,sp:2},
        "Pulmonology Pro": {xp:500,sp:2},
        "GI Guru": {xp:500,sp:2},
        "Nephron Master": {xp:500,sp:2},
        "Endocrine Expert": {xp:500,sp:2},
        "Neurology Ninja": {xp:550,sp:2},
        "Infectious Intellect": {xp:500,sp:2},
        "Rheum Ruler": {xp:550,sp:2},
        "Heme/Onc Hero": {xp:600,sp:2},
        "Ortho Overlord": {xp:500,sp:2},
        "Urology Virtuoso": {xp:500,sp:2},
        "Ophthalmology Oracle": {xp:500,sp:2},
        "ENT Expert": {xp:500,sp:2},
        "Critical Care Commander": {xp:700,sp:3},
        "Anesthesia Ace": {xp:700,sp:3},
        "PM&R Pro": {xp:600,sp:2},
        "Allergy Alleviator": {xp:600,sp:2},
        "Geriatric Guru": {xp:600,sp:2},
        "Prev Med Pro": {xp:600,sp:2},
        "Palliative Pro": {xp:700,sp:3},
        "Ethics Expert": {xp:700,sp:3},
        "Genetics Genius": {xp:750,sp:3},
        "Global Health Guru": {xp:700,sp:3},
        "Medical Educator": {xp:1000,sp:5},
        "Foundational Five": {xp:1000,sp:3},
        "Core Clinical Quartet": {xp:1000,sp:3},
        "Organ System Savant": {xp:1500,sp:4},
        "Infection Fighter": {xp:500,sp:2},
        "Mind & Body Master": {xp:500,sp:2},
        "Sensory Specialists": {xp:500,sp:2},
        "Surgical Suite Star": {xp:750,sp:2},
        "Curator": {xp:100,sp:0},
        "Daily Triple": {xp:150,sp:1},
        "Night Owl": {xp:75,sp:0},
        "Early Bird": {xp:75,sp:0},
        "Speed Learner": {xp:200,sp:1},
        "Night Cram": {xp:100,sp:0},
        "Skill Point Hoarder": {xp:100,sp:0},
        "Music Lover": {xp:50,sp:0},
        "Theme Thinker": {xp:50,sp:0},
        "Data Exporter": {xp:50,sp:0},
        "Data Importer": {xp:50,sp:0},
        "Fallen Hero": {xp:100,sp:0},
    };
    function checkAchievement(name) {
        if (!achievementDescriptions[name]) {
            console.warn(`Attempted achievement "${name}" with no description.`);
            return false;
        }
        if (!achievements.includes(name)) {
            achievements.push(name);
            achievements.sort();
            playSound('achievement');
            // Grant reward if defined
            const reward = ACHIEVEMENT_REWARDS[name];
            let rewardText = '';
            if (reward) {
                if (reward.xp > 0) { gainXP(reward.xp); rewardText += `+${reward.xp} XP`; }
                if (reward.sp > 0) { gainSP(reward.sp);  rewardText += (rewardText ? ' · ' : '') + `+${reward.sp} SP`; }
            }
            const notifMsg = rewardText
                ? `🏆 ${name} — ${rewardText}`
                : `🏆 Achievement: ${name}`;
            showToast(notifMsg, 'gold', 4500);
            addQuest(`🏆 Achievement: ${name}${rewardText ? ' ('+rewardText+')' : ''}`);
            updateAchievementsListUI();
            updateStatsUI();
            return true;
        }
        return false;
    }

    // Functions to check specific achievement conditions
    function checkQuestionAchievements() {
        if (totalQuestions >= 10000) checkAchievement("Knowledge Seeker");
        if (totalQuestions >= 5000) checkAchievement("Question Conqueror");
        if (totalQuestions >= 2500) checkAchievement("Century of Cures");
        if (totalQuestions >= 1000) checkAchievement("Marathon of Medicine");
        if (totalQuestions >= 500) checkAchievement("Skillful Scholar");
        if (totalQuestions >= 200) checkAchievement("Exam Overcomer");
        if (totalQuestions >= 50) checkAchievement("Quiz Knight");
    }
    function checkLevelAchievements() {
        const levelMilestones = {
            102: "The Transcendent",
            85:  "The Mythical",
            75:  "The Elite",
            60:  "Senior Physician",
            50:  "Attending Physician",
            40:  "Resident Physician",
            30:  "Junior Resident",
            20:  "Medical Intern",
            12:  "Pathology Pioneer",
            9:   "Pharmacology Practitioner",
            6:   "Biochemical Scholar",
            3:   "Science Foundation",
            1:   "Clinical Apprentice"
        };
        for (const milestoneLevel in levelMilestones) {
            if (level >= parseInt(milestoneLevel)) checkAchievement(levelMilestones[milestoneLevel]);
        }
    }
    function checkDiseaseAchievements() {
        let count = 0;
        for (const spec in studied) {
            if (studied.hasOwnProperty(spec) && typeof studied[spec] === 'object') {
                count += Object.keys(studied[spec]).length;
            }
        }
        if (count >= 1500) checkAchievement("Lore Master");
        if (count >= 1250) checkAchievement("Scholarly Sage");
        if (count >= 1000) checkAchievement("Knowledge Architect");
        if (count >= 750)  checkAchievement("Compendium Compiler");
        if (count >= 500)  checkAchievement("Syllabus Surveyor");
        if (count >= 250)  checkAchievement("Topic Collector");
        if (count >= 100)  checkAchievement("Dedicated Healer");
        if (count >= 50)   checkAchievement("Domain Discoverer");
        if (count >= 25)   checkAchievement("Persistent Scholar");
        if (count >= 5)    checkAchievement("Novice Diagnostician");
        if (count >= 1)    checkAchievement("First Blood");
        // Speed Learner: 10 topics studied today
        if (todayRecordTracking.topics >= 10) checkAchievement("Speed Learner");

        // Check all topics studied
        let totalPossible = 0;
        for (const spec in specialties) totalPossible += specialties[spec].diseases.length;
        if (count >= totalPossible && totalPossible > 0) checkAchievement("All Topics Studied");

        // Night Owl / Early Bird checks on disease study
        const hour = new Date().getHours();
        if (hour >= 0 && hour < 4)  checkAchievement("Night Owl");
        if (hour >= 4 && hour < 6)  checkAchievement("Early Bird");

        // Speed Learner: track topics studied this session
        // Weekly stats
        if (weeklyStats) weeklyStats.topics = (weeklyStats.topics || 0) + 1;
        // Personal records
        updateTodayRecordTracking();
        todayRecordTracking.topics = (todayRecordTracking.topics || 0) + 1;
        checkPersonalRecords();

        // Daily Triple: mark diseases studied today
        dailyActivityFlags.topicsStudied = true;
        checkDailyTriple();
    }
    function checkStreakAchievements() {
        if (dailyStreak >= 365) checkAchievement("Annual Achiever");
        if (dailyStreak >= 100) checkAchievement("Centennial Streak");
        if (dailyStreak >= 30)  checkAchievement("Daily Devotee");
        if (dailyStreak >= 14)  checkAchievement("Dedicated Disciple");
        if (dailyStreak >= 7)   checkAchievement("Streak Master");
        if (dailyStreak >= 1)   checkAchievement("Streak Starter");
    }
    function checkReviewAchievements() {
        if (totalReviewsCompleted >= 5000) checkAchievement("Spaced Repetition Sage");
        if (totalReviewsCompleted >= 2500) checkAchievement("Retention Rockstar");
        if (totalReviewsCompleted >= 1000) checkAchievement("Recall Champion");
        if (totalReviewsCompleted >= 500)  checkAchievement("Memory Master");
        if (totalReviewsCompleted >= 250)  checkAchievement("Review Legend");
        if (totalReviewsCompleted >= 100)  checkAchievement("Review Virtuoso");
        if (totalReviewsCompleted >= 50)   checkAchievement("Review Veteran");
        if (totalReviewsCompleted >= 10)   checkAchievement("Review Enthusiast");
        if (totalReviewsCompleted >= 1)    checkAchievement("Review Rookie");
        // Daily Triple
        dailyActivityFlags.reviewDone = true;
        checkDailyTriple();
    }
    function checkTaskAchievements() {
        if (totalDailyTasksCompleted >= 200) checkAchievement("Task Veteran");
        if (totalDailyTasksCompleted >= 100) checkAchievement("Daily Duty");
        if (totalDailyTasksCompleted >= 50)  checkAchievement("Task Champion");
        if (totalDailyTasksCompleted >= 10)  checkAchievement("Task Completer");
        if (totalDailyTasksCompleted >= 1)   checkAchievement("Task Taker");
    }
    function checkComboAchievements() {
        const mastered = (spec) => studied[spec] && specialties[spec] &&
            specialties[spec].diseases.every(d => studied[spec][d]);
        if (mastered("Anatomy") && mastered("Physiology") && mastered("Biochemistry") &&
            mastered("Microbiology") && mastered("Pharmacology"))
            checkAchievement("Foundational Five");
        if (mastered("Internal Medicine") && mastered("Pediatrics") &&
            mastered("Emergency Medicine") && mastered("General Surgery"))
            checkAchievement("Core Clinical Quartet");
        if (mastered("Cardiology") && mastered("Pulmonology") && mastered("Gastroenterology") &&
            mastered("Nephrology") && mastered("Endocrinology") && mastered("Neurology"))
            checkAchievement("Organ System Savant");
        if (mastered("Microbiology") && mastered("Infectious Diseases"))
            checkAchievement("Infection Fighter");
        if (mastered("Psychiatry") && mastered("Physical Medicine & Rehabilitation"))
            checkAchievement("Mind & Body Master");
        if (mastered("Ophthalmology") && mastered("Otolaryngology (ENT)"))
            checkAchievement("Sensory Specialists");
        if (mastered("General Surgery") && mastered("Orthopedics") && mastered("Urology"))
            checkAchievement("Surgical Suite Star");
    }
    function checkDailyTriple() {
        if (dailyActivityFlags.questionsAnswered && dailyActivityFlags.topicsStudied && dailyActivityFlags.reviewDone) {
            checkAchievement("Daily Triple");
        }
    }
     function checkSkillAchievements() {
         if (totalSkillLevelsPurchased >= 1)  checkAchievement("First SP Spent");
        if (totalSkillLevelsPurchased >= 30) checkAchievement("Ultimate Skill Mastery");
    if (totalSkillLevelsPurchased >= 48) checkAchievement("Master of Many Skills");
    if (totalSkillLevelsPurchased >= 20) checkAchievement("Skill Collector");
    if (totalSkillLevelsPurchased >= 10) checkAchievement("Total Skill Enthusiast");

         // Check for upgrading specific skills at least once
    if (skills.xpBoost >= 1) { /* No specific achievement for "just upgrading once" for XP Boost in your list */ }
    if (skills.reviewMastery >= 1) checkAchievement("Review Adept");
    if (skills.acceleratedRecall >= 1) checkAchievement("Recall Expert");
    if (skills.studyBurst >= 1) checkAchievement("Burst Believer"); // Already called when skill used
    if (skills.efficientLearner >= 1) checkAchievement("Efficient Expert");
    if (skills.focusMastery >= 1) checkAchievement("Flow Initiator");
    if (skills.quizInsight >= 1) checkAchievement("Insight Seeker");
    if (skills.quizInsight >= parseInt(buyQuizInsightBtnEl?.dataset?.maxLevel || '99')) checkAchievement("Clinical Insight");
    if (skills.focusMastery >= parseInt(buyFocusMasteryBtnEl?.dataset?.maxLevel || '99')) checkAchievement("Flow State Master");

    // Check for reaching Level 5 in any single skill
    if (Object.values(skills).some(level => level >= 5)) checkAchievement("Skill Master");

    // Check for reaching Max Level (10) in any single skill
    // This was "Peak Performance", which is correct.
    let isAnySkillMaxedToTen = false;
    const skillButtons = [...document.querySelectorAll('button[data-skill]')];
    for (const skillName in skills) {
        const buttonEl = skillButtons.find(btn => btn && btn.dataset.skill === skillName);
        if (buttonEl && skills[skillName] >= parseInt(buttonEl.dataset.maxLevel)) { // Assuming maxLevel is 10 for this achievement
            if (parseInt(buttonEl.dataset.maxLevel) === 10) { // Or check specific condition for "Peak Performance"
                 isAnySkillMaxedToTen = true; //This was "Peak Performance"
                 checkAchievement("Peak Performance");
                 break;
            }
        }
    }
     // Check if any skill is maxed (using its own maxLevel from dataset)
    if (skills.xpBoost >= parseInt(buyXpBoostBtnEl?.dataset?.maxLevel || '99')) checkAchievement("XP Boost Master");
    if (skills.reviewMastery >= parseInt(buyReviewMasteryBtnEl?.dataset?.maxLevel || '99')) checkAchievement("Review Mastery Master");
    if (skills.acceleratedRecall >= parseInt(buyAcceleratedRecallBtnEl?.dataset?.maxLevel || '99')) checkAchievement("Accelerated Recall Master");
    if (skills.studyBurst >= parseInt(buyStudyBurstBtnEl?.dataset?.maxLevel || '99')) checkAchievement("Streak Lord");
    if (skills.efficientLearner >= parseInt(buyEfficientLearnerBtnEl?.dataset?.maxLevel || '99')) checkAchievement("The Honest Scholar");


    // Check for maxing out ALL skills
    let allSkillsAreMaxed = true;
    for (const skillName in skills) {
        const buttonEl = skillButtons.find(btn => btn && btn.dataset.skill === skillName);
        if (!buttonEl || skills[skillName] < parseInt(buttonEl.dataset.maxLevel)) {
            allSkillsAreMaxed = false;
            break;
        }
    }
    if (allSkillsAreMaxed && Object.keys(skills).length > 0) checkAchievement("All Skills Maxed");

    // Remove checks for "Skill Sovereign", "True Potential", "Skill Dabbler"
}

    window.HO_achieve = checkAchievement;
     function updateAchievementsListUI() {
        if (!achievementListEl) return;
        achievementListEl.innerHTML = '';

        const categories = [
            {
                label: '🏥 Level Milestones',
                names: ['Clinical Apprentice','Science Foundation','Biochemical Scholar','Pharmacology Practitioner',
                        'Pathology Pioneer','Medical Intern','Junior Resident','Resident Physician',
                        'Attending Physician','Senior Physician','The Elite','The Mythical','The Transcendent']
            },
            {
                label: '📚 Topics Studied',
                names: ['First Blood','Novice Diagnostician','Persistent Scholar','Domain Discoverer',
                        'Dedicated Healer','Topic Collector','Syllabus Surveyor','Compendium Compiler',
                        'Knowledge Architect','Scholarly Sage','Lore Master','All Topics Studied']
            },
            {
                label: '❓ Questions Answered',
                names: ['Quiz Knight','Exam Overcomer','Skillful Scholar','Marathon of Medicine',
                        'Century of Cures','Question Conqueror','Knowledge Seeker']
            },
            {
                label: '🔄 Spaced Repetition Reviews',
                names: ['Review Rookie','Review Enthusiast','Review Veteran','Review Virtuoso',
                        'Review Legend','Memory Master','Recall Champion','Retention Rockstar',
                        'Spaced Repetition Sage']
            },
            {
                label: '🔥 Daily Streak',
                names: ['Streak Starter','Streak Master','Dedicated Disciple','Daily Devotee',
                        'Centennial Streak','Annual Achiever']
            },
            {
                label: '✨ Skills',
                names: ['First SP Spent','Review Adept','Recall Expert','Burst Believer','Efficient Expert',
                        'Skill Master','Peak Performance','Total Skill Enthusiast','Skill Collector',
                        'Master of Many Skills','Ultimate Skill Mastery','Insight Seeker','Clinical Insight',
                        'XP Boost Master','Review Mastery Master','Accelerated Recall Master',
                        'Streak Lord','The Honest Scholar','Flow Initiator','Flow State Master','All Skills Maxed']
            },
            {
                label: '✅ Daily Tasks',
                names: ['Task Taker','Task Master','Task Completer','Task Champion','Daily Duty','Task Veteran']
            },
            {
                label: '⭐ Specialty Mastery — Individual',
                names: ['Anatomy Expert','Physiology Pro','Biochem Buff','Micro Mastermind',
                        'Pharm Fanatic','Pathology Pioneer','ER Enthusiast','Surgical Samurai',
                        'OB/GYN Oracle','Psychiatry Prodigy','Dermatology Dynamo','Radiology Rockstar',
                        'Cardiology Conqueror','Pulmonology Pro','GI Guru','Nephron Master',
                        'Endocrine Expert','Neurology Ninja','Infectious Intellect','Rheum Ruler',
                        'Heme/Onc Hero','Ortho Overlord','Urology Virtuoso','Ophthalmology Oracle',
                        'ENT Expert','Critical Care Commander','Anesthesia Ace','PM&R Pro',
                        'Allergy Alleviator','Geriatric Guru','Prev Med Pro','Palliative Pro',
                        'Ethics Expert','Genetics Genius','Global Health Guru','Medical Educator']
            },
            {
                label: '🌟 Specialty Mastery — Milestones',
                names: ['Medical Maestro','Specialty Explorer','Specialty Collector','Specialty Master','Specialty Grandmaster',
                        'Specialty Omniscient','Specialty Polymath','Specialty Sovereign',
                        ]
            },
            {
                label: '🔗 Combination Mastery',
                names: ['Foundational Five','Core Clinical Quartet','Organ System Savant',
                        'Infection Fighter','Mind & Body Master','Sensory Specialists','Surgical Suite Star']
            },
            {
                label: '⚔️ Boss Battles',
                names: ['First Victory', 'Fallen Hero', 'Boss Slayer']
            },
            {
                label: '⏱ Focus Sessions',
                names: ['First Focus','Focus Adept','Focus Warrior','Deep Work Master','Focus Centurion','Relentless Focuser','The Pomodoro Sage','Focus Legend','Night Cram','Dawn Session','Weekend Scholar']
            },
            {
                label: '📝 USMLE Quiz',
                names: ['Quiz Ace','Quiz Veteran','Mistake Mender','Mistake Master','Weak Spot Hunter','Timed Block Survivor','Perfect Ten','Specialty Sweep']
            },
            {
                label: '🧭 Study Flow',
                names: ['Planner Keeper','Plan Follower','Comeback Kid']
            },
            {
                label: '✏️ Tools',
                names: ['Curator','Anki Bridge','Safety Net','Cloud Keeper']
            },
            {
                label: '⚜ Prestige',
                names: ['First Prestige','Triple Prestige','Max Prestige']
            },
            {
                label: '🎉 Special & Secrets',
                names: ['Music Lover','Theme Thinker','Data Exporter','Data Importer',
                        'Skill Point Hoarder','Speed Learner','Night Owl','Early Bird','Daily Triple']
            }
        ];

        // Collect all known achievement names for orphan check
        const allCategorised = new Set(categories.flatMap(c => c.names));

        // Add any achievements defined but not yet categorised so nothing is lost
        const orphans = Object.keys(achievementDescriptions).filter(n => !allCategorised.has(n));
        if (orphans.length > 0) {
            categories.push({ label: '🏆 Other', names: orphans });
        }

        const earnedCount = achievements.filter(n => achievementDescriptions[n]).length;
        const totalCount  = Object.keys(achievementDescriptions).length;
        const pct = totalCount > 0 ? Math.round((earnedCount/totalCount)*100) : 0;

        // Overall progress header with bar
        const headerDiv = document.createElement('div');
        headerDiv.className = 'ach-overall-header';
        headerDiv.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <span style="font-family:var(--font-header);font-size:0.95em">🏆 Achievements</span>
            <span style="font-size:0.85em">${earnedCount} / ${totalCount}</span>
          </div>
          <div style="background:var(--bg-3);border-radius:6px;height:7px;overflow:hidden;border:1px solid var(--border)">
            <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,var(--gold-deep),var(--gold));border-radius:6px;transition:width 0.5s ease"></div>
          </div>`;
        achievementListEl.appendChild(headerDiv);

        categories.forEach((cat, catIdx) => {
            const validNames = cat.names.filter(n => achievementDescriptions[n]);
            if (validNames.length === 0) return;

            const catEarned = validNames.filter(n => achievements.includes(n)).length;
            const catKey = `ach-cat-${catIdx}`;
            // Collapsed state persists per session via dataset
            // Start collapsed unless user has explicitly opened this category
            const isCollapsed = achievementListEl.dataset[catKey] !== 'open';

            // Category header — clickable
            const catHeader = document.createElement('li');
            catHeader.className = 'ach-category-header';
            catHeader.style.cursor = 'pointer';
            catHeader.innerHTML = `
              <span class="ach-cat-toggle">${isCollapsed ? '►' : '▼'}</span>
              <span class="ach-cat-label">${cat.label}</span>
              <span class="ach-cat-count">${catEarned}/${validNames.length}</span>`;
            achievementListEl.appendChild(catHeader);

            // Items container
            const itemsContainer = document.createElement('div');
            itemsContainer.className = 'ach-items-container';
            if (isCollapsed) itemsContainer.style.display = 'none';

            validNames.forEach(achName => {
                const isEarned = achievements.includes(achName);
                const li = document.createElement('li');
                li.classList.add('achievement-item', isEarned ? 'achievement-unlocked' : 'achievement-locked');

                const icon = achievementIcons[achName] || '🏆';
                const description = achievementDescriptions[achName] || '';
                const reward = ACHIEVEMENT_REWARDS[achName];
                const rewardBadge = reward
                    ? `<span class="ach-reward-badge">${reward.xp > 0 ? '+'+reward.xp+' XP' : ''}${reward.xp > 0 && reward.sp > 0 ? ' · ' : ''}${reward.sp > 0 ? '+'+reward.sp+' SP' : ''}</span>`
                    : '';

                li.innerHTML = `
                    <div class="achievement-name-row">
                        <span class="achievement-name">${icon} ${achName}</span>
                        ${rewardBadge}
                    </div>
                    <span class="achievement-desc">${description}</span>`;
                itemsContainer.appendChild(li);
            });

            achievementListEl.appendChild(itemsContainer);

            // Toggle click
            catHeader.addEventListener('click', () => {
                const nowCollapsed = itemsContainer.style.display !== 'none';
                itemsContainer.style.display = nowCollapsed ? 'none' : 'block';
                achievementListEl.dataset[catKey] = nowCollapsed ? 'collapsed' : 'open';  // persist
                catHeader.querySelector('.ach-cat-toggle').textContent = nowCollapsed ? '►' : '▼';
            });
        });
    }


    // ========================================
    // ===== Render Specialties Function =====
    // ========================================
    // ========================================
    // ===== Render Specialties Function =====
    // ========================================
    function renderSpecialties(searchTerm = '') {
         if (!specialtiesContainerEl) {
             console.error("Specialties container element (#specialties) not found!");
             return;
         }
         // Store expanded state before clearing (simple example, might need better state management)
         const expandedStates = {};
         specialtiesContainerEl.querySelectorAll('.specialty.is-expanded').forEach(div => {
            const specNameKey = div.dataset.specName;
            if (specNameKey) expandedStates[specNameKey] = true;
         });

         specialtiesContainerEl.innerHTML = ''; // Clear content

         const sortedSpecialtyNames = Object.keys(specialties).sort((a, b) => {
             const levelA = specialties[a].requiredLevel;
             const levelB = specialties[b].requiredLevel;
             if (levelA !== levelB) { return levelA - levelB; }
             return a.localeCompare(b);
         });

         for (const specName of sortedSpecialtyNames) {
             const specData = specialties[specName];
             const isLocked = level < specData.requiredLevel;
             const specDiv = document.createElement('div');
             specDiv.className = "specialty";
             specDiv.dataset.specName = specName;
             if (isLocked) { specDiv.classList.add("locked"); }
             // Merge custom topics
             const allDiseases = [...specData.diseases, ...(customTopics[specName] || [])];
             const isMastered = !isLocked && allDiseases.every(diseaseName => studied[specName]?.[diseaseName]);
             if (isMastered) { specDiv.classList.add("mastered"); }

             const header = document.createElement('h3');
             const masteryStar = isMastered ? ' ⭐' : '';
             const studiedCount = Object.keys(studied[specName] || {}).length;
             const totalCount = allDiseases.length;
             const progressText = !isLocked ? ` (${studiedCount}/${totalCount})` : '';
             header.textContent = `${specData.icon || '❓'} ${specName}${masteryStar}${progressText}`;

             // + Add topic button on header
             if (!isLocked) {
                 const addBtn = document.createElement('button');
                 addBtn.textContent = '＋';
                 addBtn.title = 'Add custom topic';
                 addBtn.style.cssText = 'background:none;border:1px solid var(--border-gold);color:var(--gold);padding:2px 8px;border-radius:6px;font-size:0.75em;margin-left:8px;flex-shrink:0;cursor:pointer;margin:0 0 0 8px';
                 addBtn.onclick = e => { e.stopPropagation(); openAddCustomTopicModal(specName); };
                 header.appendChild(addBtn);
             }

             // Mini progress bar under header
             if (!isLocked && totalCount > 0) {
                 const miniBar = document.createElement('div');
                 miniBar.className = 'specialty-mini-progress';
                 const miniBarFill = document.createElement('div');
                 miniBarFill.className = 'specialty-mini-progress-fill';
                 miniBarFill.style.width = `${Math.round((studiedCount / totalCount) * 100)}%`;
                 miniBar.appendChild(miniBarFill);
                 specDiv.appendChild(header);
                 specDiv.appendChild(miniBar);
             } else {
                 specDiv.appendChild(header);
             }

             if (isLocked) {
                const lockInfo = document.createElement('span');
                lockInfo.className = 'specialty-lock-info';
                lockInfo.textContent = ` (Unlocks at Level ${specData.requiredLevel} 🔒)`;
                header.appendChild(lockInfo);
                header.style.cursor = 'not-allowed';
                const lockedMessages = [
                    `${specName} unlocks at Level ${specData.requiredLevel}. Master the foundations first — every great physician earns their way here.`,
                    `${specName} requires Level ${specData.requiredLevel}. The knowledge you're building now will make this specialty make sense.`,
                    `${specName} opens at Level ${specData.requiredLevel}. Keep studying — this field rewards the patient.`,
                    `${specName} awaits you at Level ${specData.requiredLevel}. The best doctors don't skip steps.`
                ];
                header.onclick = () => {
                    const msg = lockedMessages[Math.floor(Math.random() * lockedMessages.length)];
                    showToast(msg, 'warning', 4000);
                    playSound('error');
                };
             } else {
                const indicator = document.createElement('span');
                indicator.className = 'specialty-toggle-indicator';
                // Restore expanded state
                const shouldBeExpanded = expandedStates[specName];
                indicator.textContent = shouldBeExpanded ? '▼' : '►'; // Set indicator based on state
                if (shouldBeExpanded) specDiv.classList.add('is-expanded'); // Add class if it should be expanded

                header.appendChild(indicator);
                header.style.cursor = 'pointer';
                header.onclick = function() {
                    const parentSpecDiv = this.closest('.specialty');
                    if (!parentSpecDiv) return;
                    parentSpecDiv.classList.toggle('is-expanded');
                    const isExpandedNow = parentSpecDiv.classList.contains('is-expanded');
                    const currentIndicator = this.querySelector('.specialty-toggle-indicator');
                    if (currentIndicator) currentIndicator.textContent = isExpandedNow ? '▼' : '►';
                    // Update stored state if implementing persistence
                    // expandedStates[specName] = isExpandedNow;
                };
             }
             if (!isLocked) {
                 const diseaseList = document.createElement('div');
                 diseaseList.className = "diseaseList";

        // ADD THIS LINE BELOW:
        const lowerSearchTerm = searchTerm.trim().toLowerCase(); 

        allDiseases.forEach(diseaseName => {
                     // ADD THE TWO LINES BELOW:
                const lowerDiseaseName = diseaseName.toLowerCase();
                if (!lowerSearchTerm || lowerDiseaseName.includes(lowerSearchTerm)) {

                    const wrapper = document.createElement('div');
                     wrapper.className = "disease";
                     wrapper.addEventListener('click', (event) => { event.stopPropagation(); }); // Keep stopPropagation

                     const label = document.createElement('label');
                     const input = document.createElement('input');
                     input.type = 'checkbox';
                     const safeSpecName = specName.replace(/[^a-zA-Z0-9]/g, '-');
                     const safeDiseaseName = diseaseName.replace(/[^a-zA-Z0-9]/g, '-');
                     input.id = `chk-${safeSpecName}-${safeDiseaseName}`;
                     input.value = diseaseName;
                     label.htmlFor = input.id;
                     label.style.cursor = 'pointer';

                     const diseaseText = document.createTextNode(` ${diseaseName}`);
                     label.appendChild(input);
                     label.appendChild(diseaseText);
                     wrapper.appendChild(label);

                     const isStudied = studied[specName]?.[diseaseName];
                     if (isStudied) {
                         input.checked = true;
                         input.disabled = true;
                         label.style.cursor = 'default';
                         const rec = studied[specName][diseaseName];

                         // Knowledge decay coloring
                         const decayLvl = getDecayLevel(rec);
                         if (decayLvl === 3) { label.style.color = 'var(--error-color)'; label.title = 'Critical — severely overdue!'; }
                         else if (decayLvl === 2) { label.style.color = 'var(--warning-color)'; label.title = 'Very overdue for review'; }
                         else if (decayLvl === 1) { label.style.color = '#e8a020'; label.title = 'Slightly overdue'; }

                         // Confidence dot
                         const conf = rec.confidence;
                         if (conf) {
                             const confDot = document.createElement('span');
                             confDot.className = 'confidence-dot';
                             confDot.textContent = conf === 1 ? '🔴' : conf === 3 ? '🟢' : '🟡';
                             confDot.title = conf === 1 ? 'Shaky — review soon' : conf === 3 ? 'Solid' : 'OK';
                             wrapper.appendChild(confDot);
                         }

                         const now = Date.now();
                         if (rec.nextReview && now >= rec.nextReview) {
                             const reviewIndicator = document.createElement('span');
                             reviewIndicator.className = 'review-due-indicator';
                             reviewIndicator.textContent = ' (Review Due!)';
                             reviewIndicator.style.color = 'orange';
                             wrapper.appendChild(reviewIndicator);
                         } else if (rec.nextReview) {
                             const nextReviewDate = new Date(rec.nextReview).toLocaleDateString();
                             const daysUntilReview = Math.max(0, Math.ceil((rec.nextReview - now) / MS_PER_DAY));
                             const reviewInfo = document.createElement('span');
                             reviewInfo.className = 'review-info';
                             reviewInfo.textContent = ` (Next: ${nextReviewDate}, ${daysUntilReview}d)`;
                             wrapper.appendChild(reviewInfo);
                         }

                         // Note button
                         const noteKey = `${specName}|||${diseaseName}`;
                         const hasNote = !!studyNotes[noteKey];
                         const noteBtn = document.createElement('button');
                         noteBtn.className = 'note-btn' + (hasNote ? ' has-note' : '');
                         noteBtn.textContent = hasNote ? '📝' : '✏️';
                         noteBtn.title = hasNote ? 'Edit note' : 'Add note';
                         noteBtn.onclick = (e) => { e.stopPropagation(); openNoteForDisease(specName, diseaseName); };
                         wrapper.appendChild(noteBtn);

                         // USMLE Quiz button
                         const quizBtnSpec = document.createElement('button');
                         quizBtnSpec.className = 'note-btn quiz-btn-spec';
                         quizBtnSpec.textContent = '💡';
                         quizBtnSpec.title = 'USMLE Quiz — test yourself on this topic';
                         quizBtnSpec.onclick = (e) => { e.stopPropagation(); launchQuiz(specName, diseaseName); };
                         wrapper.appendChild(quizBtnSpec);
                     } else {
                         input.onchange = () => toggleDisease(specName, diseaseName, input);
                     }
                     diseaseList.appendChild(wrapper);
            }
                 });
                 // Auto-expand specialty when a search term is active and there are matches
                 if (lowerSearchTerm && diseaseList.querySelectorAll('.disease').length > 0) {
                     specDiv.classList.add('is-expanded');
                     const ind = specDiv.querySelector('.specialty-toggle-indicator');
                     if (ind) ind.textContent = '▼';
                 }
                 specDiv.appendChild(diseaseList);
                 // Hide the entire specialty card if search term matches nothing inside it
                 if (lowerSearchTerm && diseaseList.querySelectorAll('.disease').length === 0) {
                     specDiv.style.display = 'none';
                 }
             }
             specialtiesContainerEl.appendChild(specDiv);
         }
     }


    // ========================================
    // ===== UI Functions (Non-Audio) =====
    // ========================================
    function addQuest(message) {
         const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
         questLog.unshift({ message, timestamp });
         if (questLog.length > 200) questLog.pop();
         updateQuestLogUI();
     }
    function updateQuestLogUI() {
         if (!questListEl) return;
         questListEl.innerHTML = "";
         questLog.forEach(q => {
             const li = document.createElement('li');
             li.textContent = `[${q.timestamp}] ${q.message}`;
             questListEl.appendChild(li);
         });
     }
    function handleToggleQuestLog() {
         if (!questListEl || !questToggleIndicatorEl) return;
         const parentSection = questListEl.closest('.quest-log');
         const isExpanded = parentSection.classList.contains('expanded');

         if (isExpanded) {
             parentSection.classList.remove('expanded');
             questListEl.style.maxHeight = '0';
             questToggleIndicatorEl.textContent = "►";
         } else {
             parentSection.classList.add('expanded');
             // Set max-height to scroll height for animation
             questListEl.style.maxHeight = questListEl.scrollHeight + "px";
             questToggleIndicatorEl.textContent = "▼";
         }
     }
    function updateNarrative(message) {
         if (!introTextEl) return;
         // Simple fade out/in
         introTextEl.style.opacity = 0;
         setTimeout(() => {
             introTextEl.textContent = message;
             introTextEl.style.opacity = 1;
         }, 300); // Match transition duration if set in CSS
     }
function showXpToast(xpAmount, sourceText = '') {
    const container = document.getElementById('toast-container');
    if (!container || xpAmount <= 0) {
        return; // Don't show if container missing or no XP gained
    }

    const toast = document.createElement('div');
    toast.className = 'toast toast-xp toast-gold';

    let message = `+${xpAmount} XP`;
    if (sourceText) {
        message += ` (${sourceText})`;
    }
    toast.textContent = message;

    container.appendChild(toast);

    // Force reflow to enable transition
    void toast.offsetWidth; 

    // Add 'show' class to trigger fade-in/slide-in (defined in your CSS)
    toast.classList.add('show');

    // Set timeout to remove the toast
    const displayDuration = 2500; // How long the toast stays visible (in milliseconds)
    const fadeDuration = 500;     // Should match CSS transition duration for opacity/transform

    setTimeout(() => {
        toast.classList.remove('show'); // Trigger fade-out/slide-out
        setTimeout(() => {
            if (toast.parentNode === container) { // Check if it wasn't already removed
               container.removeChild(toast);
            }
        }, fadeDuration); // Remove from DOM after fade out
    }, displayDuration); 
}

    // Generic toast for non-XP messages
    function showToast(message, type = 'info', duration = 3000) {
        const container = document.getElementById('toast-container');
        if (!container) { console.warn('Toast container missing:', message); return; }
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        container.appendChild(toast);
        void toast.offsetWidth;
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 500);
        }, duration);
    }
    function updateReviewChecklist() {
         if (!reviewListEl) return;
         reviewListEl.innerHTML = "";
         const itemsDue = getSortedReviewItems();
         const reviewSection = reviewListEl.closest('.review-checklist');

         if (itemsDue.length > 0) {
              itemsDue.forEach(item => {
                  const li = document.createElement('li');
                  const confEmoji = item.confidence === 1 ? '🔴' : item.confidence === 3 ? '🟢' : '🟡';
                  const overdueDays = Math.ceil((Date.now() - item.nextReview) / MS_PER_DAY);
                  li.innerHTML = `<span style="flex:1"><strong>${item.spec}</strong> <span style="color:var(--text-muted-color);font-size:0.88em">— ${item.dis}</span> ${confEmoji}</span><span style="font-size:0.8em;color:var(--warning-color);flex-shrink:0">${overdueDays}d overdue</span>`;

                  const btn = document.createElement('button');
                  btn.textContent = "✓ Review";
                  btn.style.cssText = 'font-size:0.8em;padding:5px 12px;margin:0;flex-shrink:0';
                  btn.onclick = () => markReviewComplete(item.spec, item.dis);
                  li.appendChild(btn);

                  const quizBtn = document.createElement('button');
                  quizBtn.textContent = '💡 Quiz';
                  quizBtn.title = 'Test yourself with USMLE clinical questions';
                  quizBtn.style.cssText = 'font-size:0.8em;padding:5px 12px;margin:0 0 0 4px;flex-shrink:0;background:linear-gradient(135deg,#7c3aed,#a855f7);color:#fff;border-radius:8px;border:none;cursor:pointer';
                  quizBtn.onclick = () => launchQuiz(item.spec, item.dis);
                  li.appendChild(quizBtn);

                  reviewListEl.appendChild(li);
              });
              if (reviewSection) reviewSection.style.display = 'block';
          } else {
              reviewListEl.innerHTML = "<li style='color:var(--success-color);padding:12px 0'>✅ All caught up! No reviews due.</li>";
              if (reviewSection) reviewSection.style.display = 'none';
          }

         renderSpecialties(specialtySearchInputEl ? specialtySearchInputEl.value : '');
         updateStatsUI();
     }
     function markReviewComplete(specialty, disease) {
         const now = Date.now();
         if (studied[specialty]?.[disease]) {
             const record = studied[specialty][disease];
             let nextIntervalIndex = Math.min(record.reviewIntervalIndex + 1, REVIEW_INTERVALS_DAYS.length - 1);
             let baseIntervalDays = REVIEW_INTERVALS_DAYS[nextIntervalIndex];
             let actualIntervalMs = baseIntervalDays * MS_PER_DAY * getCurrentReviewIntervalMultiplier();
             let actualIntervalDays = Math.max(1, Math.round(actualIntervalMs / MS_PER_DAY));

             record.nextReview = now + actualIntervalMs;
             record.reviewIntervalIndex = nextIntervalIndex;

             const reviewXPBase = XP_PER_REVIEW_BASE + getCurrentReviewXpBonus();
             const actualXPGained = gainXP(reviewXPBase);
             totalReviewsCompleted++;
             recordHeatmapActivity('reviews');
             if (weeklyStats) weeklyStats.reviews = (weeklyStats.reviews || 0) + 1;

playSound('taskComplete'); // Or 'diseaseCheck' if you prefer that sound
        showXpToast(actualXPGained, "Review Complete"); 

             addQuest(`${disease} (${specialty}) reviewed (+${actualXPGained} XP). Next review in ${actualIntervalDays} day(s).`);
             updateTaskProgress(TASK_TYPES.REVIEWS, 1);
             checkReviewAchievements();
// Monthly Task Update for completing reviews
if (getYearMonthString() === lastMonthlyTasksGeneratedDate) {
    monthlyTaskProgress.reviewsCompletedThisMonthCount++;
    updateActiveMonthlyTasksProgress();
}
             updateAndSave();       // Save progress
             updateReviewChecklist(); // Update the review list UI immediately
         } else {
             console.warn(`Attempted to review non-existent record: ${specialty} - ${disease}`);
             playSound('error');
             showNotification("Error: Could not find item to mark as reviewed.");
             updateReviewChecklist(); // Refresh list just in case
         }
     }
     function handleBuySkill(buttonEl) {
         if (!buttonEl || !buttonEl.dataset.skill) return; // Safety check
         const skillName = buttonEl.dataset.skill;
         if (!skills.hasOwnProperty(skillName)) { console.error(`Invalid skill name: ${skillName}`); return; }

         const baseCost = parseInt(buttonEl.dataset.baseCost);
         const maxLevel = parseInt(buttonEl.dataset.maxLevel);
          // Check if values are valid numbers
         if (isNaN(baseCost) || isNaN(maxLevel)) {
             console.error(`Invalid data attributes for button ${skillName}`);
             return;
         }
         const currentLevel = skills[skillName];

         if (currentLevel >= maxLevel) { showToast("Skill is already at maximum level!", 'warning'); playSound('error'); return; }

         const cost = baseCost + currentLevel;

         if (skillPoints >= cost) {
             spendSP(cost);
             skills[skillName]++;
             totalSkillLevelsPurchased++;
             checkAchievement("First SP Spent");

             playSound('skillUp');
             const formattedName = skillName.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
             addQuest(`Upgraded skill: ${formattedName} to Level ${skills[skillName]}. Cost: ${cost} SP.`);
             // Flash the skill item for visual feedback
             const skillItem = buttonEl.closest('.skill-item');
             if (skillItem) {
                 skillItem.classList.add('just-upgraded');
                 setTimeout(() => skillItem.classList.remove('just-upgraded'), 700);
             }
             checkSkillAchievements();
             updateAndSave(); // This will call updateStatsUI which updates the skill display
         } else {
             playSound('error');
             showToast(`Not enough Skill Points! Need ${cost} SP, have ${skillPoints}.`, 'error');
         }
     }



    function showNotification(message, autoCloseDelay = 4000) {
        // Ensure elements exist
        if (!notificationModalEl || !notificationMessageEl || !okNotificationModalBtnEl) {
            console.error("Notification modal elements not found!");
            alert(message); // Fallback to simple alert
            return;
        }

        if (notificationTimeout) { clearTimeout(notificationTimeout); notificationTimeout = null; }
        notificationMessageEl.textContent = message;
        notificationModalEl.style.display = "block";
        void notificationModalEl.offsetWidth; // Force reflow for animation
        notificationModalEl.classList.add('is-open');

        const manualClose = autoCloseDelay <= 0;
        okNotificationModalBtnEl.style.display = manualClose ? 'inline-block' : 'none';

        if (!manualClose && autoCloseDelay > 0) {
            notificationTimeout = setTimeout(closeNotificationModal, autoCloseDelay);
        }
    }
    function closeNotificationModal() {
        if (!notificationModalEl) return;
        if (notificationTimeout) { clearTimeout(notificationTimeout); notificationTimeout = null; }
        notificationModalEl.classList.remove('is-open');
        setTimeout(() => {
             if (!notificationModalEl.classList.contains('is-open')) {
                 notificationModalEl.style.display = "none";
             }
         }, 300); // Match CSS transition duration
    }
    async function triggerBossBattle(bossLevel, boss) {
        const bossKey = `boss_${bossLevel}`;
        if (bossBattleResults[bossKey]) return; // Already fought — no retry ever

        // ── DRAMATIC INTRO SCREEN ──
        const overlay = document.createElement('div');
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.97);z-index:5000;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(8px)';
        overlay.innerHTML = `
          <div id="boss-card" style="max-width:680px;width:95%;text-align:center;padding:40px 32px;border:2px solid rgba(244,196,48,0.4);border-radius:20px;background:linear-gradient(135deg,#17191c,#1d2026);box-shadow:0 0 60px rgba(244,196,48,0.15)">
            <div style="font-size:5em;margin-bottom:16px;animation:bossPulse 1.5s ease-in-out infinite alternate">${boss.emoji}</div>
            <div style="font-size:0.75em;color:#f59e0b;letter-spacing:0.18em;text-transform:uppercase;font-weight:700;margin-bottom:8px">⚔️ BOSS BATTLE ⚔️</div>
            <h2 style="font-family:var(--font-header);color:#f4c430;font-size:1.8em;margin:0 0 6px;text-shadow:0 0 30px rgba(244,196,48,0.5)">${boss.name}</h2>
            <p style="color:#7a7d85;font-size:0.9em;margin-bottom:24px">${boss.subtitle}</p>
            <div style="background:rgba(244,196,48,0.06);border:1px solid rgba(244,196,48,0.2);border-radius:12px;padding:16px 20px;margin-bottom:24px;text-align:left">
              <p style="color:#e8e8ea;font-size:0.9em;line-height:1.7;margin:0">
                <strong style="color:#f4c430">⚠️ Warning:</strong> This is a <strong>one-time-only</strong> challenge.<br>
                Answer <strong style="color:#f4c430">5 USMLE-level clinical vignettes</strong>.<br>
                Pass with <strong style="color:#34c462">3 or more correct</strong> to earn <strong style="color:#f4c430">+${boss.reward.xp} XP</strong> and <strong style="color:#38bdf8">+${boss.reward.sp} SP</strong>.<br>
                <strong style="color:#f04444">Fail and the defeat is permanent. No second chances.</strong>
              </p>
            </div>
            <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
              <button id="boss-start-btn" style="background:linear-gradient(135deg,#b8760a,#f4c430);color:#111;font-weight:700;font-size:1em;padding:14px 32px;border-radius:12px;border:none;cursor:pointer">⚔️ Accept the Challenge</button>
              <button id="boss-flee-btn" style="background:rgba(255,255,255,0.06);color:#7a7d85;font-size:0.9em;padding:14px 24px;border-radius:12px;border:1px solid #2a2d35;cursor:pointer">Not ready yet (flee)</button>
            </div>
            <p style="color:#4a4d55;font-size:0.75em;margin-top:16px">Fleeing defers the battle — it will trigger again next time you load this level</p>
          </div>`;

        // Add pulse animation via style tag
        const style = document.createElement('style');
        style.textContent = `@keyframes bossPulse { from { filter: drop-shadow(0 0 10px rgba(244,196,48,0.3)); } to { filter: drop-shadow(0 0 30px rgba(244,196,48,0.8)); } }`;
        document.head.appendChild(style);
        document.body.appendChild(overlay);

        await new Promise((resolve) => {
            document.getElementById('boss-flee-btn').onclick = () => {
                document.body.removeChild(overlay);
                addQuest(`⚠️ You fled from the ${boss.name}. It will return...`);
                showToast(`You fled the Boss Battle. Level up again to face it.`, 'warning', 4000);
                resolve('fled');
            };
            document.getElementById('boss-start-btn').onclick = async () => {
                document.getElementById('boss-start-btn').disabled = true;
                document.getElementById('boss-start-btn').textContent = '⏳ Assembling exam...';
                await runBossQuiz(overlay, bossLevel, boss);
                resolve('done');
            };
        });
    }

    async function runBossQuiz(overlay, bossLevel, boss) {
        const bossKey = `boss_${bossLevel}`;
        const card = document.getElementById('boss-card');

        // Map boss to specialty topics for the question bank
        const bossSpecMap = {
            20:  ['Internal Medicine', 'Emergency Medicine', 'Pathology'],
            36:  ['Cardiology', 'Pulmonology', 'Internal Medicine'],
            51:  ['Neurology', 'Psychiatry', 'Internal Medicine'],
            80:  ['Orthopedics', 'Anesthesiology', 'General Surgery'],
            102: ['Internal Medicine', 'Cardiology', 'Neurology', 'Infectious Diseases', 'Nephrology'],
        };

        card.innerHTML = `
          <div style="font-size:3em;margin-bottom:16px;animation:bossPulse 1s ease-in-out infinite alternate">${boss.emoji}</div>
          <p style="font-family:var(--font-header);color:#f4c430;font-size:1.2em;margin-bottom:8px">${boss.name}</p>
          <p style="color:#7a7d85;font-size:0.85em;margin-bottom:28px">Assembling your examination...</p>`;

        // Pull 5 questions from relevant specialties
        const specs = bossSpecMap[bossLevel] || ['Internal Medicine'];
        let questions = [];
        for (const spec of specs) {
            const qs = getQuizQuestions(spec, 2);
            questions.push(...qs);
        }
        // Shuffle and take exactly 5
        for (let i = questions.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [questions[i], questions[j]] = [questions[j], questions[i]];
        }
        questions = questions.slice(0, 5).map(shuffledView);

        await conductBossQuiz(overlay, card, bossLevel, boss, questions);
    }

    async function conductBossQuiz(overlay, card, bossLevel, boss, questions) {
        const bossKey = `boss_${bossLevel}`;
        let currentQ = 0;
        let score = 0;
        const totalQ = questions.length;

        function renderHealthBar() {
            const pct = ((totalQ - currentQ) / totalQ) * 100;
            const color = pct > 60 ? '#f04444' : pct > 30 ? '#f59e0b' : '#34c462';
            return `
              <div style="margin-bottom:20px">
                <div style="display:flex;justify-content:space-between;font-size:0.8em;color:#7a7d85;margin-bottom:5px">
                  <span>${boss.emoji} ${boss.name}</span><span>Q${currentQ+1}/${totalQ}</span>
                </div>
                <div style="background:#1a1c20;border-radius:8px;height:12px;overflow:hidden;border:1px solid #2a2d35">
                  <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,${color},${color}cc);transition:width 0.5s ease;border-radius:8px"></div>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:0.78em;color:#7a7d85;margin-top:4px">
                  <span style="color:#34c462">You: ${score}/${currentQ} correct</span>
                  <span>Need 3/5 to win</span>
                </div>
              </div>`;
        }

        function showQuestion() {
            const q = questions[currentQ];
            card.innerHTML = `
              ${renderHealthBar()}
              <div style="background:rgba(244,196,48,0.04);border:1px solid rgba(244,196,48,0.15);border-left:4px solid #f4c430;border-radius:10px;padding:14px 16px;margin-bottom:18px;font-size:0.88em;color:#e8e8ea;line-height:1.75;text-align:left">${q.q}</div>
              <div id="boss-options" style="display:flex;flex-direction:column;gap:9px">
                ${Object.entries(q.options).map(([key,val]) => `
                  <button data-key="${key}" onclick="window._bossAnswer('${key}')"
                    style="text-align:left;padding:12px 16px;background:rgba(255,255,255,0.04);color:#e8e8ea;border:1px solid #2a2d35;border-radius:10px;font-size:0.87em;line-height:1.5;cursor:pointer;display:flex;gap:10px;align-items:flex-start;margin:0;transition:border-color 0.15s,background 0.15s">
                    <strong style="color:#f4c430;flex-shrink:0">${key}</strong><span>${val}</span>
                  </button>`).join('')}
              </div>`;

            window._bossAnswer = (chosen) => {
                const correct = q.correct.toUpperCase();
                const isRight = chosen === correct;
                recordAnswer(q, isRight, null);
                if (isRight) score++;

                document.querySelectorAll('#boss-options button').forEach(btn => {
                    const k = btn.dataset.key;
                    if (k === correct) { btn.style.background = 'rgba(52,196,98,0.15)'; btn.style.borderColor = '#34c462'; btn.style.color = '#34c462'; }
                    else if (k === chosen && !isRight) { btn.style.background = 'rgba(240,68,68,0.15)'; btn.style.borderColor = '#f04444'; btn.style.color = '#f04444'; }
                    btn.disabled = true;
                });

                const exp = document.createElement('div');
                exp.style.cssText = 'margin-top:14px;padding:12px 14px;background:rgba(0,0,0,0.3);border-radius:8px;font-size:0.83em;color:#9ca3af;line-height:1.6;text-align:left';
                exp.innerHTML = `<strong style="color:${isRight?'#34c462':'#f04444'}">${isRight?'✅ Correct':'❌ Wrong'} — ${correct} is correct.</strong><br>${q.explanation}`;
                card.querySelector('#boss-options').after(exp);

                const nextBtn = document.createElement('button');
                const isLast = currentQ >= totalQ - 1;
                nextBtn.textContent = isLast ? 'See Verdict →' : 'Next →';
                nextBtn.style.cssText = 'margin-top:16px;background:linear-gradient(135deg,#b8760a,#f4c430);color:#111;font-weight:700;padding:10px 24px;border-radius:10px;border:none;cursor:pointer;font-size:0.9em';
                nextBtn.onclick = () => {
                    currentQ++;
                    if (isLast) showVerdict();
                    else showQuestion();
                };
                exp.after(nextBtn);
            };
        }

        function showVerdict() {
            const beaten = score >= 3;
            bossBattleResults[bossKey] = { beaten, score, total: totalQ, date: getTodayDateString() };
            saveProgress();

            let rewardMsg = '';
            if (beaten) {
                const actualXP = gainXP(boss.reward.xp);
                gainSP(boss.reward.sp);
                rewardMsg = `<p style="color:#f4c430;font-weight:700;font-size:1.05em;margin:12px 0">⚔️ Rewards: +${actualXP} XP · +${boss.reward.sp} SP</p>`;
                addQuest(`⚔️ BOSS DEFEATED: ${boss.name} — Score: ${score}/${totalQ}. Earned +${boss.reward.xp} XP, +${boss.reward.sp} SP`);
                // Check if all 5 bosses beaten
                const allBeaten = [20,36,51,80,102].every(lvl => bossBattleResults[`boss_${lvl}`]?.beaten);
                if (allBeaten) checkAchievement('Boss Slayer');
                checkAchievement('First Victory');
                updateAndSave();
            } else {
                addQuest(`💀 BOSS DEFEATED YOU: ${boss.name} — Score: ${score}/${totalQ}. Permanently recorded as a loss.`);
                checkAchievement('Fallen Hero');
                saveProgress();
            }

            card.innerHTML = `
              <div style="font-size:4em;margin-bottom:16px">${beaten ? '🏆' : '💀'}</div>
              <h2 style="font-family:var(--font-header);color:${beaten?'#f4c430':'#f04444'};font-size:1.6em;margin:0 0 8px">${beaten ? 'VICTORY!' : 'DEFEATED'}</h2>
              <p style="color:#9ca3af;font-size:0.9em;margin-bottom:6px">${boss.name}</p>
              <p style="font-size:1.15em;font-weight:700;color:${beaten?'#34c462':'#f04444'};margin-bottom:8px">${score} / ${totalQ} correct</p>
              ${beaten
                ? `<p style="color:#9ca3af;font-size:0.85em;margin-bottom:4px">You passed the boss threshold (3+/5). Victory is yours.</p>`
                : `<p style="color:#f04444;font-size:0.88em;margin-bottom:4px;font-weight:600">You scored ${score}/5. The pass threshold was 3.<br>This result is permanent — no retry.</p>`}
              ${rewardMsg}
              <button onclick="document.body.removeChild(this.closest('[style*=fixed]'))" style="margin-top:20px;background:${beaten?'linear-gradient(135deg,#b8760a,#f4c430)':'rgba(255,255,255,0.08)'};color:${beaten?'#111':'#e8e8ea'};font-weight:700;padding:12px 32px;border-radius:20px;border:${beaten?'none':'1px solid #2a2d35'};cursor:pointer;font-size:1em">${beaten?'Claim Victory ✓':'Accept Defeat'}</button>`;
        }

        showQuestion();
    }

    function triggerCelebration(message, durationMs = 3000) {
        const celebrationEl = document.querySelector('.celebration');
        const celebrationContentEl = document.getElementById('celebration-content');
        if (!celebrationEl || !celebrationContentEl) return;
        celebrationContentEl.innerHTML = message;
        celebrationEl.classList.add('show');
        setTimeout(() => celebrationEl.classList.remove('show'), durationMs);
        celebrationEl.onclick = () => celebrationEl.classList.remove('show');
    }
    function showStatsModal() {
        if (!statsModalEl || !statsContentEl) return;
        let totalDiseaseCount = 0;
        let studiedDiseaseCount = 0;
        let masteryDetails = '<ul>';
        const sortedSpecNames = Object.keys(specialties).sort((a, b) => specialties[a].requiredLevel - specialties[b].requiredLevel || a.localeCompare(b));

        for (const specName of sortedSpecNames) {
            const specData = specialties[specName];
            const specDiseases = specData.diseases || [];
            const specTotal = specDiseases.length;
            let specStudied = 0;
            let isUnlocked = level >= specData.requiredLevel;

            if (isUnlocked && studied[specName]) {
                specStudied = Object.keys(studied[specName]).length;
            }
            if (isUnlocked) {
                 totalDiseaseCount += specTotal;
                 studiedDiseaseCount += specStudied;
             }

            const masteryPercent = (isUnlocked && specTotal > 0) ? ((specStudied / specTotal) * 100).toFixed(0) : 0;
            const isMastered = isUnlocked && specStudied === specTotal && specTotal > 0;
            const lockStatus = isUnlocked ? '' : ` (🔒 Lvl ${specData.requiredLevel})`;
            const displayCount = isUnlocked ? `${specStudied} / ${specTotal}` : '- / -';
            const barHtml = isUnlocked ? `<div style="background:var(--border-color);border-radius:3px;height:5px;margin-top:3px;overflow:hidden"><div style="background:${isMastered ? 'var(--success-color)' : 'var(--accent-color)'};width:${masteryPercent}%;height:100%;border-radius:3px"></div></div>` : '';
            masteryDetails += `<li style="${!isUnlocked ? 'opacity: 0.55;' : ''}">` +
                              `${specData.icon || ''} ${specName}${lockStatus}: ` +
                              `${displayCount} ${isMastered ? '⭐' : ''}${barHtml}` +
                              `</li>`;
        }
        masteryDetails += '</ul>';

        const overallPercent = totalDiseaseCount > 0 ? ((studiedDiseaseCount / totalDiseaseCount) * 100).toFixed(1) : 0;
        const bossDefs = { 20:'Hospital Entrance Exam', 36:'Cardiovascular Gauntlet', 51:'Neuroscience Trial', 80:'Surgical Theatre Test', 102:'Grand Final Exam' };
        const bossRecord = Object.entries(bossDefs).map(([lvl, name]) => {
            const r = bossBattleResults[`boss_${lvl}`];
            if (!r) return `<li style="color:var(--text-faint)">⬜ Lvl ${lvl}: ${name} — not yet faced</li>`;
            return r.beaten
                ? `<li>🏆 Lvl ${lvl}: <span style="color:var(--success)">${name} — VICTORY (${r.score}/${r.total})</span></li>`
                : `<li>💀 Lvl ${lvl}: <span style="color:var(--error)">${name} — DEFEATED (${r.score}/${r.total})</span></li>`;
        }).join('');
        statsContentEl.innerHTML =
            `<div style="margin-bottom:16px">
                <strong>Overall Progress:</strong> ${studiedDiseaseCount} / ${totalDiseaseCount} topics (${overallPercent}%)
                <div style="background:var(--border);border-radius:6px;height:10px;margin-top:6px;overflow:hidden">
                    <div style="background:var(--gold);width:${overallPercent}%;height:100%;border-radius:6px;transition:width 0.5s ease"></div>
                </div>
            </div>
            <p><strong>Mastered Specialties:</strong> ${masteredSpecialtyCount}</p>
            <p><strong>Prestige Level:</strong> ${prestigeLevel > 0 ? PRESTIGE_BADGES[prestigeLevel]+' '+PRESTIGE_NAMES[prestigeLevel] : 'None (requires Level 102)'}</p>
            <p><strong>XP Multiplier:</strong> ${Math.round(totalPrestigeXPMultiplier*100)}%</p>
            <p><strong>Longest Daily Streak:</strong> ${longestStreak} days</p>
            <p><strong>Total Questions Answered:</strong> ${totalQuestions}</p>
            <p><strong>Total Reviews Completed:</strong> ${totalReviewsCompleted}</p>
            <p><strong>Total Skill Levels Purchased:</strong> ${totalSkillLevelsPurchased}</p>
            <p><strong>Total Focus Time:</strong> ${formatStudyTime(totalStudyMinutes)} (${focusSessionsCompleted} sessions)</p>
            <p><strong>Personal Records:</strong> ${personalRecords.mostTopicsInOneDay} topics in a day · ${personalRecords.mostQuestionsInOneDay} questions in a day</p>
            <hr style="border-color:var(--border);margin:14px 0">
            <p><strong>⚔️ Boss Battle Record:</strong></p>
            <ul style="list-style:none;padding:0;margin:8px 0 16px">${bossRecord}</ul>
            <hr style="border-color:var(--border);margin:14px 0">
            <p><strong>Mastery Radar:</strong></p>
            <div id="radar-chart-container" style="margin:12px 0 18px"></div>
            <p><strong>Specialty Detail:</strong></p>` + masteryDetails;

        // Render radar after injecting HTML
        setTimeout(() => renderRadarChart(document.getElementById('radar-chart-container')), 50);

        statsModalEl.style.display = 'block';
        void statsModalEl.offsetWidth;
        statsModalEl.classList.add('is-open');
    }
    function closeStatsModal() {
        if (!statsModalEl) return;
        statsModalEl.classList.remove('is-open');
        setTimeout(() => { if (!statsModalEl.classList.contains('is-open')) statsModalEl.style.display = 'none'; }, 300);
    }
    function showImportExportModal() {
        if (!importExportModalEl || !importExportDataEl) return;
         const dataString = localStorage.getItem(SAVE_KEY);
         importExportDataEl.value = dataString || '';
         importExportModalEl.style.display = 'block';
         void importExportModalEl.offsetWidth;
         importExportModalEl.classList.add('is-open');
     }
    function closeImportExportModal() {
        if (!importExportModalEl) return;
        importExportModalEl.classList.remove('is-open');
        setTimeout(() => { if (!importExportModalEl.classList.contains('is-open')) importExportModalEl.style.display = 'none'; }, 300);
    }
    function copyExportData() {
         if (!importExportDataEl || !importExportDataEl.value) {
             showToast("No save data to copy.", 'warning');
             return;
         }
        importExportDataEl.select();
        importExportDataEl.setSelectionRange(0, 99999); // For mobile devices

        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(importExportDataEl.value).then(() => {
                    showToast("Copied save data to clipboard!", 'success');
                    checkAchievement("Data Exporter");
                }).catch(err => {
                    console.error('Async Clipboard Error: ', err);
                    if (!document.execCommand('copy')) { throw new Error('execCommand failed'); }
                     showNotification("Copied save data! (Fallback)", 2000);
                });
            } else if (document.execCommand('copy')) {
                showNotification("Copied save data! (Legacy)", 2000);
            } else {
                 throw new Error('No copy method supported');
             }
        } catch (err) {
            console.error('Copy Error: ', err);
            showNotification("Failed to auto-copy. Please copy manually.", 4000);
        }
    }
    function importData() {
        if (!importExportDataEl) return;
        const dataString = importExportDataEl.value;
        if (!dataString) { showToast("Paste your saved data into the text box first.", 'warning'); playSound('error'); return; }
        try {
            const data = JSON.parse(dataString);
            if (typeof data !== 'object' || data === null || data.xp === undefined || data.level === undefined || data.skills === undefined) {
                throw new Error("Invalid data format.");
            }
            if (window.desktop && window.desktop.validateSave) {      // desktop app: full structural check
                const vr = window.desktop.validateSave(dataString);
                if (!vr.ok) throw new Error(vr.error);
            }
            localStorage.setItem(SAVE_KEY, dataString);
            checkAchievement("Data Importer");
            addQuest("Progress imported successfully. Reloading...");
            showNotification("Import successful! Reloading page...", 2500);
            setTimeout(() => location.reload(), 2500);
        } catch (e) {
            console.error("Failed to import data:", e);
            playSound('error');
            showNotification(`Import Failed: ${e.message || 'Invalid data.'}`, 5000);
        }
    }


    // ========================================
    // ===== Theme Handling =====
    // ========================================
    function applyTheme(theme) {
        if (!bodyEl || !themeToggleBtnEl) return; // Safety check
        if (theme === 'light') {
            bodyEl.classList.add('light-mode');
            themeToggleBtnEl.textContent = '🌙';
            themeToggleBtnEl.title = 'Switch to Dark Theme';
        } else { // Default to dark
            bodyEl.classList.remove('light-mode');
            themeToggleBtnEl.textContent = '☀️';
            themeToggleBtnEl.title = 'Switch to Light Theme';
        }
        currentTheme = theme; // Ensure global state matches
    }
    function handleThemeToggle() {
if (!sfxAudioInitialized && toneJsLoaded) {
        initializeSfxAudio(); 
    }
        const newTheme = bodyEl.classList.contains('light-mode') ? 'dark' : 'light';
        applyTheme(newTheme);
        checkAchievement("Theme Thinker");
        saveProgress(); // Save the theme preference
    }


    function openResetModal() {
        if (!resetModalEl) return;
        resetModalEl.style.display = "block";
        void resetModalEl.offsetWidth;
        resetModalEl.classList.add('is-open');
    }
    function closeResetModal() {
        if (!resetModalEl) return;
        resetModalEl.classList.remove('is-open');
        setTimeout(() => { if (!resetModalEl.classList.contains('is-open')) resetModalEl.style.display = "none"; }, 300);
    }
    function handleConfirmReset() {
        try {
            localStorage.removeItem(SAVE_KEY);
            // Also clear any keys that live outside the main save
            localStorage.removeItem('ankiLastSyncDate');
            localStorage.removeItem('ankiLastSyncCount');
            showNotification("Game Reset! Reloading...", 2000);
            setTimeout(() => location.reload(), 2000);
        } catch (e) {
            console.error("Failed to clear local storage:", e);
            showNotification("Error resetting game. Could not clear save.", 5000);
            closeResetModal();
        }
    }

    function updateTodayWidget() {
        const today = getTodayDateString();
        const hm = studyHeatmap[today] || { topics: 0, questions: 0, reviews: 0, focus: 0 };
        const tr = todayRecordTracking;
        const todayXP = (tr.date === today) ? (tr.xp || 0) : 0;
        const el = id => document.getElementById(id);
        if (el('tf-topics'))    el('tf-topics').textContent    = hm.topics    || 0;
        if (el('tf-questions')) el('tf-questions').textContent = hm.questions  || 0;
        if (el('tf-reviews'))   el('tf-reviews').textContent   = hm.reviews   || 0;
        if (el('tf-focus'))     el('tf-focus').textContent     = hm.focus     || 0;
        if (el('tf-xp'))        el('tf-xp').textContent        = todayXP.toLocaleString();
    }

    function renderBossSection() {
        const el = document.getElementById('boss-battles-list');
        if (!el) return;
        const bossDefs = [
            { key:'boss_20',  level:20,  name:'The Hospital Entrance Exam',  emoji:'🏥', subtitle:'Internal Medicine & Core Clinical',  reward:'500 XP · 3 SP' },
            { key:'boss_36',  level:36,  name:'The Cardiovascular Gauntlet', emoji:'❤️', subtitle:'Cardiology & Pulmonology',           reward:'750 XP · 4 SP' },
            { key:'boss_51',  level:51,  name:'The Neuroscience Trial',      emoji:'💡', subtitle:'Neurology & Psychiatry',             reward:'1,000 XP · 5 SP' },
            { key:'boss_80',  level:80,  name:'The Surgical Theatre Test',   emoji:'⚔️', subtitle:'Surgical Specialties',              reward:'1,500 XP · 6 SP' },
            { key:'boss_102', level:102, name:'THE GRAND FINAL EXAM',        emoji:'👑', subtitle:'All of Medicine',                   reward:'3,000 XP · 10 SP' },
        ];
        el.innerHTML = bossDefs.map(b => {
            const result  = bossBattleResults[b.key];
            const unlocked = level >= b.level;
            const beaten   = result?.beaten;
            const lost     = result && !result.beaten;
            const score    = result?.score !== undefined ? `${result.score}/5` : '';
            const date     = result?.date ? ` · ${result.date}` : '';
            let statusBadge, statusClass;
            if (!unlocked)    { statusBadge = `🔒 Unlocks at Level ${b.level}`; statusClass = 'boss-locked'; }
            else if (beaten)  { statusBadge = `✅ Defeated${score?' · '+score+date:''}`; statusClass = 'boss-beaten'; }
            else if (lost)    { statusBadge = `💀 Fallen${score?' · '+score+date:''}`; statusClass = 'boss-lost'; }
            else              { statusBadge = `⚔️ Not yet faced`; statusClass = 'boss-pending'; }
            return `
              <div class="boss-card-row ${statusClass}">
                <div class="boss-card-emoji">${b.emoji}</div>
                <div class="boss-card-info">
                  <div class="boss-card-name">${b.name}</div>
                  <div class="boss-card-sub">${b.subtitle} · Reward: ${b.reward}</div>
                  <div class="boss-card-status">${statusBadge}</div>
                </div>
                ${unlocked && !result ? `<button class="boss-challenge-btn" onclick="window.triggerBossBattleFromUI(${b.level})">⚔️ Challenge</button>` : ''}
              </div>`;
        }).join('');
    }

    window.triggerBossBattleFromUI = function(bossLevel) {
        const defs = {
            20:  {name:'The Hospital Entrance Exam',  emoji:'🏥',subtitle:'Internal Medicine & Core Clinical',topic:'Internal Medicine, Emergency Medicine, and core clinical reasoning',reward:{xp:500,sp:3}},
            36:  {name:'The Cardiovascular Gauntlet', emoji:'❤️',subtitle:'Cardiology & Pulmonology',         topic:'Cardiology, Pulmonology, and cardiopulmonary physiology',           reward:{xp:750,sp:4}},
            51:  {name:'The Neuroscience Trial',      emoji:'💡',subtitle:'Neurology & Psychiatry',           topic:'Neurology, Psychiatry, and neurophysiology',                        reward:{xp:1000,sp:5}},
            80:  {name:'The Surgical Theatre Test',   emoji:'⚔️',subtitle:'Surgical Specialties',            topic:'Orthopedics, Anesthesiology, Urology, and perioperative care',      reward:{xp:1500,sp:6}},
            102: {name:'THE GRAND FINAL EXAM',        emoji:'👑',subtitle:'All of Medicine',                 topic:'broad clinical medicine across all major specialties',               reward:{xp:3000,sp:10}},
        };
        const def = defs[bossLevel];
        if (!def) return;
        if (bossBattleResults[`boss_${bossLevel}`]) {
            showToast('This boss has already been faced. The record stands.', 'warning', 3000); return;
        }
        triggerBossBattle(bossLevel, def);
    };

    function updateAndSave() {
        updateTodayWidget();
        updateWeakSpotsCount();
        updateStatsUI();
        updateAchievementsListUI();
        updateQuestLogUI();
        renderDailyTasksUI();
        renderMonthlyTasksUI();
        renderHeatmap();
        renderDailyCase();
        renderBossSection();
        saveProgress();
    }

// ===========================================
// ===== Monthly Task System Functions =====
// ===========================================

function checkAndGenerateMonthlyTasks() {
    const currentYearMonth = getYearMonthString();
    if (lastMonthlyTasksGeneratedDate !== currentYearMonth) {
        generateNewMonthlyTasks(); // This will also reset counters via resetMonthlyTaskCounters
        addQuest("🌟 New Monthly Challenges available!");
        // Save progress will be called by the first action or init
    } else {
    }
}

function resetMonthlyTaskCountersAndSetDate() {
    // Reset ALL counters for every monthly quest — nothing from the previous month carries over
    monthlyTaskProgress.topicsStudiedThisMonthCount      = 0;
    monthlyTaskProgress.reviewsCompletedThisMonthCount   = 0;
    monthlyTaskProgress.questionsAnsweredThisMonthCount  = 0;
    monthlyTaskProgress.levelsGainedThisMonthCount       = 0;
    monthlyTaskProgress.solidRatingsThisMonthCount       = 0;
    monthlyTaskProgress.focusSessionsThisMonthCount      = 0;
    monthlyTaskProgress.quizSessionsThisMonthCount       = 0;
    monthlyTaskProgress.shakyRatingsThisMonthCount       = 0;
    monthlyTaskProgress.specialtiesStudiedThisMonth      = new Set();  // fresh Set for the new month
    monthlyTaskProgress.specialtiesStudiedThisMonthCount = 0;
    monthlyTaskProgress.longestStreakThisMonth           = 0;          // streak quest starts from 0 in the new month
    monthlyTaskProgress.levelAtMonthStart = level; // capture current level so level-gain quest counts from now
    lastMonthlyTasksGeneratedDate = getYearMonthString();
}

function generateNewMonthlyTasks() {
    monthlyTasks = []; // Clear old tasks
    resetMonthlyTaskCountersAndSetDate(); // Reset progress for the new month

    const availableTaskConfigs = [...MONTHLY_TASK_CONFIG];
    const numTasksToGenerate = Math.min(NUM_MONTHLY_TASKS_TO_OFFER, availableTaskConfigs.length);

    for (let i = 0; i < numTasksToGenerate; i++) {
        if (availableTaskConfigs.length === 0) break;

        const configIndex = Math.floor(Math.random() * availableTaskConfigs.length);
        const config = availableTaskConfigs.splice(configIndex, 1)[0]; // Pick and remove

        const targetIndex = Math.floor(Math.random() * config.targets.length);
        const target = config.targets[targetIndex];
        const rewardXP = config.rewardsXP[targetIndex];
        const rewardSP = config.rewardsSP[targetIndex];
        const description = config.desc.replace('{target}', target);

        const newTask = {
            id: `${config.id}-${target}`,
            type: config.type,
            name: config.name || '',
            flavor: config.flavor || '',
            description,
            target, progress: 0, rewardXP, rewardSP, completed: false,
            metric: config.metric,
        };
        monthlyTasks.push(newTask);
    }
    updateActiveMonthlyTasksProgress(); // Initialize progress from counters
}

function updateActiveMonthlyTasksProgress() {
    // Ensure Set is properly initialised (JSON parse loses Set type)
    if (!monthlyTaskProgress.specialtiesStudiedThisMonth || typeof monthlyTaskProgress.specialtiesStudiedThisMonth.size === 'undefined') {
        monthlyTaskProgress.specialtiesStudiedThisMonth = new Set(Array.isArray(monthlyTaskProgress.specialtiesStudiedThisMonth) ? monthlyTaskProgress.specialtiesStudiedThisMonth : []);
    }
    monthlyTaskProgress.specialtiesStudiedThisMonthCount = monthlyTaskProgress.specialtiesStudiedThisMonth.size;
    let changed = false;
    monthlyTasks.forEach(task => {
        if (task.completed) return;

        if (task.metric && monthlyTaskProgress[task.metric] !== undefined) {
    actualMonthlyProgressValue = monthlyTaskProgress[task.metric];
}

if (task.progress !== actualMonthlyProgressValue) {
    task.progress = actualMonthlyProgressValue;
    changed = true; // Mark changed so UI refreshes
}

if (task.progress >= task.target && !task.completed) {
    task.completed = true;
    claimMonthlyTaskReward(task);
    changed = true;
}
    });

    if (changed) { // Only update UI and save if a task was actually completed
        renderMonthlyTasksUI();
        saveProgress();
    }
}

function claimMonthlyTaskReward(task) {
    if (!task) return;
    let xpGained = 0;
    if (task.rewardXP > 0) xpGained = gainXP(task.rewardXP);
    if (task.rewardSP > 0) gainSP(task.rewardSP);
    addQuest(`🏆 Monthly Challenge: ${task.name||task.description} — +${xpGained} XP, +${task.rewardSP} SP`);
    triggerCelebration(`🏆 Monthly Complete!<br><span style="font-size:0.5em">${task.name||task.description}<br>+${xpGained} XP · +${task.rewardSP} SP</span>`);
    showToast(`🏆 ${task.name||'Monthly Challenge'} complete!`, 'gold', 4000);
    playSound('achievement'); // Or a new sound for monthly task completion
    updateStatsUI(); // Update SP/XP display
}

function renderMonthlyTasksUI() {
    if (!monthlyTaskListEl || !monthlyTasksDateEl) return;
    const monthName = lastMonthlyTasksGeneratedDate
        ? (() => { const [y,m] = lastMonthlyTasksGeneratedDate.split('-'); return new Date(+y,+m-1,1).toLocaleString('default',{month:'long',year:'numeric'}); })()
        : new Date().toLocaleString('default',{month:'long',year:'numeric'});
    const completedCount = (monthlyTasks||[]).filter(t=>t.completed).length;
    monthlyTasksDateEl.textContent = `— ${monthName} · ${completedCount}/${(monthlyTasks||[]).length} done`;
    monthlyTaskListEl.innerHTML = '';
    if (!monthlyTasks || monthlyTasks.length === 0) {
        monthlyTaskListEl.innerHTML = '<li class="placeholder">Monthly challenges reset on the 1st of each month.</li>';
        return;
    }
    monthlyTasks.forEach(task => {
        if (!task || typeof task.target !== 'number') return;
        const li   = document.createElement('li');
        li.classList.add(task.completed ? 'task-complete' : 'task-incomplete');
        const prog = Math.min(Number(task.progress)||0, task.target);
        const pct  = Math.min(100, Math.round((prog/task.target)*100));
        li.innerHTML = `
          <div class="task-header-row">
            <span class="task-name">${task.name||task.description}</span>
            <span class="task-reward">${task.rewardXP} XP + ${task.rewardSP} SP</span>
          </div>
          ${task.flavor?`<span class="task-flavor">${task.flavor}</span>`:''}
          <span class="task-desc">${task.description}</span>
          <div class="task-progress-row">
            <div class="task-progress-bar-wrap">
              <div class="task-progress-bar" style="width:${pct}%;background:linear-gradient(90deg,var(--gold-deep),var(--gold))"></div>
            </div>
            <span class="task-progress">${prog}/${task.target}</span>
          </div>
          ${task.completed?'<div style="margin-top:6px"><span class="task-done-badge">✅ Completed!</span></div>':''}`;
        monthlyTaskListEl.appendChild(li);
    });
}


// ===========================================
// ===== END Monthly Task System Functions =====
// ===========================================

    // ========================================
    // ===== Daily Task System Functions =====
    // ========================================
     function checkAndGenerateDailyTasks() {
         const today = getTodayDateString();
         if (lastTasksGeneratedDate !== today) {
             generateNewDailyTasks();
             lastTasksGeneratedDate = today;
             addQuest("✨ New Daily Tasks available!");
             // Don't save here, save happens on first action or init
         } else {
         }
     }
     function generateNewDailyTasks() {
         dailyTasks = [];
         const availableTaskConfigs = [...DAILY_TASK_CONFIG];
         const numTasksToGenerate = Math.min(NUM_DAILY_TASKS, availableTaskConfigs.length);

         for (let i = 0; i < numTasksToGenerate; i++) {
              if (availableTaskConfigs.length === 0) break;
              const configIndex = Math.floor(Math.random() * availableTaskConfigs.length);
              const config = availableTaskConfigs[configIndex];
              const targetIndex = Math.floor(Math.random() * config.targets.length);
              const target = config.targets[targetIndex];
              const rewardXP = config.rewardsXP[targetIndex] || config.rewardsXP[0];
              const rewardSP = config.rewardSP || 0;
              const description = config.desc.replace('{target}', target);

              const newTask = { id: `${Date.now()}-${i}`, type: config.type, name: config.name||'', flavor: config.flavor||'', difficulty: config.diffLabels?.[targetIndex]||'', description: description, target: target, progress: 0, rewardXP: rewardXP, rewardSP: rewardSP, completed: false };
              dailyTasks.push(newTask);
              availableTaskConfigs.splice(configIndex, 1); // Prevent duplicate task types per day
         }
         // Don't save here, wait for init/action
     }
     function renderDailyTasksUI() {
         if (!dailyTaskListEl || !dailyTasksDateEl) return;
         const completed = (dailyTasks||[]).filter(t => t.completed).length;
         const allDone   = dailyTasks.length > 0 && completed === dailyTasks.length;
         dailyTasksDateEl.textContent = allDone ? '— ✅ Perfect Day!' : `— ${completed}/${dailyTasks.length} done`;
         dailyTaskListEl.innerHTML = '';
         if (!dailyTasks || dailyTasks.length === 0) {
             dailyTaskListEl.innerHTML = '<li class="placeholder">No tasks today — check back tomorrow!</li>';
             return;
         }
         dailyTasks.forEach(task => {
             const li  = document.createElement('li');
             li.classList.add(task.completed ? 'task-complete' : 'task-incomplete');
             const prog = Math.min(Number(task.progress)||0, Number(task.target)||0);
             const tgt  = Number(task.target)||1;
             const pct  = Math.min(100, Math.round((prog/tgt)*100));
             const diff = task.difficulty||'';
             const dc   = diff==='Hard'||diff==='Brutal'||diff==='Elite' ? 'diff-hard'
                        : diff==='Medium' ? 'diff-medium' : 'diff-easy';
             li.innerHTML = `
               <div class="task-header-row">
                 <span class="task-name">${task.name||task.description}</span>
                 ${diff?`<span class="task-diff-badge ${dc}">${diff}</span>`:''}
               </div>
               ${task.flavor?`<span class="task-flavor">${task.flavor}</span>`:''}
               <span class="task-desc">${task.description}</span>
               <div class="task-progress-row">
                 <div class="task-progress-bar-wrap"><div class="task-progress-bar" style="width:${pct}%"></div></div>
                 <span class="task-progress">${prog}/${tgt}</span>
               </div>
               <div class="task-footer-row">
                 <span class="task-reward">${task.rewardXP} XP${task.rewardSP>0?` + ${task.rewardSP} SP`:''}</span>
                 ${task.completed?'<span class="task-done-badge">✅ Done</span>':''}
               </div>`;
             dailyTaskListEl.appendChild(li);
         });
         if (!allDone && dailyTasks.length > 0) {
             const hint = document.createElement('li');
             hint.className = 'task-perfect-day-hint';
             hint.innerHTML = `🏅 Complete all ${dailyTasks.length} → <strong>Perfect Day</strong> (+${PERFECT_DAY_BONUS_SP} SP)`;
             dailyTaskListEl.appendChild(hint);
         }
     }
     function updateTaskProgress(taskType, amountToAdd) {
         if (amountToAdd <= 0 || !dailyTasks || dailyTasks.length === 0) return;
         let taskUpdated = false;

         dailyTasks.forEach(task => {
             if (task.completed || task.type !== taskType) return;
             const oldProgress = task.progress;
             task.progress = Math.min(task.progress + amountToAdd, task.target);
             if (task.progress > oldProgress) taskUpdated = true;
             if (task.progress >= task.target && !task.completed) {
                 task.completed = true;
                 claimTaskReward(task);
             }
         });

         if (taskUpdated) {
             renderDailyTasksUI();
             saveProgress();
         }
     }
     function claimTaskReward(task) {
         if (!task) return;
         let rewardMessage = `Task Complete: ${task.description}. Reward: `;
         let xpGained = 0;
         if (task.rewardXP > 0) { xpGained = gainXP(task.rewardXP); rewardMessage += `+${xpGained} XP`; }
         if (task.rewardSP > 0) { gainSP(task.rewardSP); rewardMessage += `${xpGained > 0 ? ' &' : ''} +${task.rewardSP} SP`; }
         addQuest(rewardMessage);
         showToast(`✔️ ${task.name||task.description} complete! +${task.rewardXP} XP${task.rewardSP>0?' +'+task.rewardSP+' SP':''}`, 'success', 3000);
         totalDailyTasksCompleted++;
         checkTaskAchievements();
         const allDone = dailyTasks.length > 0 && dailyTasks.every(t => t.completed);
         if (allDone) {
             checkAchievement("Task Master");
             gainSP(PERFECT_DAY_BONUS_SP);
             const bonusXP = gainXP(50);
             triggerCelebration(`✅ Perfect Day!<br><span style="font-size:0.5em">All ${dailyTasks.length} tasks complete!<br>+${bonusXP} XP · +${PERFECT_DAY_BONUS_SP} SP bonus</span>`);
             showToast(`🏅 Perfect Day! +${PERFECT_DAY_BONUS_SP} SP bonus!`, 'gold', 4000);
             addQuest(`🏅 Perfect Day! All ${dailyTasks.length} tasks done. (+${PERFECT_DAY_BONUS_SP} SP)`);
         }
         updateStatsUI();
     }




    // ============================================================
    // ===== FEATURE: Medical Quote of the Day ===================
    // ============================================================
    function getDailyQuote() {
        const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / MS_PER_DAY);
        return MEDICAL_QUOTES[dayOfYear % MEDICAL_QUOTES.length];
    }
    function renderDailyQuote() {
        const introEl = document.getElementById('introText');
        if (!introEl) return;
        const q = getDailyQuote();
        introEl.innerHTML = `<em>"${q.quote}"</em><br><small style="color:var(--text-muted-color);font-size:0.85em;">— ${q.author}</small>`;
    }

    // ============================================================
    // ===== FEATURE: Activity Heatmap ===========================
    // ============================================================
    function recordHeatmapActivity(type, count = 1) {
        const today = getTodayDateString();
        if (!studyHeatmap[today]) studyHeatmap[today] = { topics: 0, questions: 0, reviews: 0, focus: 0 };
        // Ensure focus field exists on any old entries
        else if (studyHeatmap[today].focus === undefined) studyHeatmap[today].focus = 0;
        studyHeatmap[today][type] = (studyHeatmap[today][type] || 0) + count;
    }
    function renderHeatmap() {
        const section = document.getElementById('heatmap-section');
        if (!section) return;

        // Build or update the full heatmap UI
        let wrapper = document.getElementById('heatmap-wrapper');
        if (!wrapper) {
            // First render — build the full structure
            const heatmapSection = section;
            heatmapSection.querySelector('.heatmap-legend')?.remove();
            heatmapSection.querySelector('.heatmap-grid')?.remove();
            heatmapSection.querySelector('.heatmap-streak-label')?.remove();

            wrapper = document.createElement('div');
            wrapper.id = 'heatmap-wrapper';
            wrapper.className = 'heatmap-wrapper';
            heatmapSection.appendChild(wrapper);
        }

        const today = new Date();
        const currentYear = today.getFullYear();

        // Clamp year to sensible bounds
        const firstActivityYear = (() => {
            const keys = Object.keys(studyHeatmap);
            if (keys.length === 0) return currentYear;
            return Math.min(...keys.map(k => parseInt(k.slice(0,4))));
        })();
        heatmapYear = Math.max(firstActivityYear, Math.min(heatmapYear, currentYear));

        const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        const DAYS   = ['','M','','W','','F',''];

        // Build day-of-week cells
        const jan1 = new Date(heatmapYear, 0, 1);
        const dec31 = new Date(heatmapYear, 11, 31);

        // Start from the Monday on or before Jan 1
        const startDay = new Date(jan1);
        const dow = jan1.getDay(); // 0=Sun
        const toMon = dow === 0 ? 6 : dow - 1;
        startDay.setDate(startDay.getDate() - toMon);

        // End on the Sunday on or after Dec 31
        const endDay = new Date(dec31);
        const edow = dec31.getDay();
        const toSun = edow === 0 ? 0 : 7 - edow;
        endDay.setDate(endDay.getDate() + toSun);

        // Count total weeks
        const totalDays = Math.round((endDay - startDay) / 86400000) + 1;
        const totalWeeks = Math.ceil(totalDays / 7);

        // Build annual stats
        let yearTopics = 0, yearQuestions = 0, yearReviews = 0, yearActiveDays = 0;
        for (let m = 0; m < 12; m++) {
            for (let d = 1; d <= 31; d++) {
                const key = `${heatmapYear}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
                const entry = studyHeatmap[key];
                if (entry) {
                    yearTopics    += entry.topics    || 0;
                    yearQuestions += entry.questions || 0;
                    yearReviews   += entry.reviews   || 0;
                    if ((entry.topics||0) + (entry.questions||0) + (entry.reviews||0) + (entry.focus||0) + (entry.anki||0) > 0) yearActiveDays++;
                }
            }
        }

        // Build current streak
        let streak = 0;
        const sd = new Date(today);
        while (true) {
            const k = `${sd.getFullYear()}-${String(sd.getMonth()+1).padStart(2,'0')}-${String(sd.getDate()).padStart(2,'0')}`;
            const e = studyHeatmap[k];
            if (!e || ((e.topics||0)+(e.questions||0)+(e.reviews||0)+(e.focus||0)+(e.anki||0)) === 0) break;
            streak++;
            sd.setDate(sd.getDate() - 1);
        }

        // ── Render HTML ──────────────────────────────────────────
        wrapper.innerHTML = `
          <div class="hm-controls">
            <button id="hm-prev-year" class="hm-year-btn" ${heatmapYear <= firstActivityYear ? 'disabled' : ''}>‹</button>
            <span class="hm-year-label">${heatmapYear}</span>
            <button id="hm-next-year" class="hm-year-btn" ${heatmapYear >= currentYear ? 'disabled' : ''}>›</button>
            <span class="hm-year-stats">
              ${yearActiveDays} active days · ${yearTopics} topics · ${yearQuestions} Qs · ${yearReviews} reviews
            </span>
          </div>
          <div class="hm-calendar">
            <div class="hm-day-labels">
              ${DAYS.map(d => `<div class="hm-day-label">${d}</div>`).join('')}
            </div>
            <div class="hm-grid-wrap">
              <div class="hm-month-labels" id="hm-months"></div>
              <div class="hm-grid" id="hm-grid"></div>
            </div>
          </div>
          <div class="hm-footer">
            <div class="hm-legend">
              <span class="hm-legend-label">Less</span>
              ${[0,1,2,3,4].map(i => `<div class="heatmap-cell heat-${i}" style="width:12px;height:12px"></div>`).join('')}
              <span class="hm-legend-label">More</span>
            </div>
            <span class="hm-streak">${streak > 0 ? `🔥 ${streak}-day active streak` : heatmapYear === currentYear ? 'Study today to start a streak!' : ''}</span>
          </div>`;

        // ── Fill grid ────────────────────────────────────────────
        const grid = wrapper.querySelector('#hm-grid');
        const monthLabels = wrapper.querySelector('#hm-months');

        // Grid is CSS grid: 7 rows × totalWeeks cols
        grid.style.gridTemplateRows    = 'repeat(7, 1fr)';
        grid.style.gridTemplateColumns = `repeat(${totalWeeks}, 1fr)`;
        grid.style.display             = 'grid';
        grid.style.gap                 = '3px';

        // Month label container matches same column width
        monthLabels.style.gridTemplateColumns = `repeat(${totalWeeks}, 1fr)`;

        const monthColStart = new Array(12).fill(-1);
        const cur = new Date(startDay);

        // We fill column by column (week by week), row by row (day by day)
        // CSS grid fills row-first by default; we want column-first
        // Use explicit grid-row and grid-column per cell
        for (let week = 0; week < totalWeeks; week++) {
            // Track month label
            const firstDayOfWeek = new Date(cur);
            if (firstDayOfWeek.getDate() <= 7 && monthColStart[firstDayOfWeek.getMonth()] === -1) {
                monthColStart[firstDayOfWeek.getMonth()] = week + 1;
            }
            for (let day = 0; day < 7; day++) {
                const cell = document.createElement('div');
                const key = `${cur.getFullYear()}-${String(cur.getMonth()+1).padStart(2,'0')}-${String(cur.getDate()).padStart(2,'0')}`;
                const inYear = cur.getFullYear() === heatmapYear;
                const isFuture = cur > today;
                const isToday = key === `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;

                let intensity = 0;
                let title = cur.toLocaleDateString('en-US', { weekday:'short', year:'numeric', month:'short', day:'numeric' });
                if (inYear && !isFuture) {
                    const data = studyHeatmap[key] || {};
                    const total = (data.topics||0) + Math.floor((data.questions||0)/5) + (data.reviews||0) + (data.focus||0)*3;
                    if (total >= 1)  intensity = 1;
                    if (total >= 5)  intensity = 2;
                    if (total >= 15) intensity = 3;
                    if (total >= 30) intensity = 4;
                    if (data.topics||data.questions||data.reviews||data.focus||data.anki) {
                        let parts = [];
                        if (data.topics)    parts.push(`📚 ${data.topics} topics`);
                        if (data.questions) parts.push(`❓ ${data.questions} Qs`);
                        if (data.anki)      parts.push(`📇 ${data.anki} from Anki`);
                        if (data.reviews)   parts.push(`🔄 ${data.reviews} reviews`);
                        if (data.focus)     parts.push(`⏱ ${data.focus} focus session${data.focus>1?'s':''}`);
                        title += '\n' + parts.join(' · ');
                    }
                }

                cell.className = `heatmap-cell heat-${intensity}`;
                if (!inYear) cell.classList.add('hm-out-of-year');
                if (isFuture) cell.classList.add('hm-future');
                if (isToday)  cell.classList.add('hm-today');
                cell.style.gridColumn = String(week + 1);
                cell.style.gridRow    = String(day + 1);
                cell.title = title;

                // Day drill-down on click
                if (inYear && !isFuture) {
                    const clickKey = key;
                    cell.style.cursor = 'pointer';
                    cell.addEventListener('click', () => showHeatmapDayDetail(clickKey));
                }

                grid.appendChild(cell);
                cur.setDate(cur.getDate() + 1);
            }
        }

        // Month labels
        MONTHS.forEach((name, idx) => {
            const col = monthColStart[idx];
            if (col === -1) return;
            const lbl = document.createElement('div');
            lbl.className = 'hm-month-label';
            lbl.textContent = name;
            lbl.style.gridColumn = String(col);
            monthLabels.appendChild(lbl);
        });

        // Year navigation listeners
        wrapper.querySelector('#hm-prev-year')?.addEventListener('click', () => {
            heatmapYear--; renderHeatmap();
        });
        wrapper.querySelector('#hm-next-year')?.addEventListener('click', () => {
            heatmapYear++; renderHeatmap();
        });
    }

    // ============================================================
    // ===== FEATURE: Hot Streak Combo ===========================
    // ============================================================
    function showHeatmapDayDetail(dateKey) {
        const data = studyHeatmap[dateKey];
        const date = new Date(dateKey + 'T12:00:00');
        const label = date.toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' });

        const hasActivity = data && (data.topics || data.questions || data.reviews || data.focus || data.anki);
        let body = '';
        if (!hasActivity) {
            body = `<p style="color:var(--text-3);font-style:italic;text-align:center;padding:16px">No study activity recorded on this day.</p>`;
        } else {
            const items = [
                data.topics    ? `<div class="hm-detail-row"><span class="hm-detail-icon">📚</span><span class="hm-detail-label">Topics studied</span><strong>${data.topics}</strong></div>` : '',
                data.questions ? `<div class="hm-detail-row"><span class="hm-detail-icon">❓</span><span class="hm-detail-label">Questions answered</span><strong>${data.questions}</strong></div>` : '',
                data.anki      ? `<div class="hm-detail-row"><span class="hm-detail-icon">📇</span><span class="hm-detail-label">…of which from Anki</span><strong>${data.anki}</strong></div>` : '',
                data.reviews   ? `<div class="hm-detail-row"><span class="hm-detail-icon">🔄</span><span class="hm-detail-label">Reviews completed</span><strong>${data.reviews}</strong></div>` : '',
                data.focus     ? `<div class="hm-detail-row"><span class="hm-detail-icon">⏱</span><span class="hm-detail-label">Focus sessions</span><strong>${data.focus}</strong></div>` : '',
            ].filter(Boolean).join('');
            body = `<div class="hm-detail-grid">${items}</div>`;
        }

        const modal = document.createElement('div');
        modal.className = 'hm-day-modal-overlay';
        modal.innerHTML = `
          <div class="hm-day-modal">
            <div class="hm-day-modal-header">
              <span class="hm-day-modal-date">${label}</span>
              <button class="hm-day-modal-close" onclick="this.closest('.hm-day-modal-overlay').remove()">✕</button>
            </div>
            ${body}
          </div>`;
        modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
        document.body.appendChild(modal);
    }

    function incrementCombo() {
        comboCount++;
        // Reset the idle timer
        if (comboTimerId) clearTimeout(comboTimerId);
        comboTimerId = setTimeout(breakCombo, COMBO_TIMEOUT_MS);
        updateComboDisplay();
    }
    function breakCombo() {
        if (comboCount > 0) {
            if (comboCount >= 15) showToast(`Combo broken at ${comboCount}! 🔥`, 'warning', 2500);
        }
        comboCount = 0;
        comboTimerId = null;
        updateComboDisplay();
    }
    function getCurrentComboMultiplier() {
        let mult = 1.0;
        for (const tier of COMBO_TIERS) {
            if (comboCount >= tier.min) mult = tier.mult;
        }
        return mult;
    }
    function updateComboDisplay() {
        const el = document.getElementById('combo-display');
        if (!el) return;
        if (comboCount < COMBO_TIERS[0].min) {
            el.style.display = 'none';
            return;
        }
        el.style.display = 'flex';
        let tier = COMBO_TIERS[0];
        for (const t of COMBO_TIERS) { if (comboCount >= t.min) tier = t; }
        el.innerHTML = `${tier.label} <span style="font-size:0.75em;opacity:0.8">${comboCount} topics in a row</span>`;
        el.title = `Hot Streak Combo! Study ${COMBO_TIERS[0].min}+ topics in a row to get x${COMBO_TIERS[0].mult} XP. Keep going!`;

        // First-time combo tutorial toast
        if (!achievements.includes('_comboTutorialShown')) {
            achievements.push('_comboTutorialShown'); // hidden marker, not a real achievement
            showToast(`🔥 Combo started! Study topics back-to-back for bonus XP multipliers: x1.5 → x2.0 → x3.0!`, 'info', 6000);
        }
    }
    function getComboXP(baseXP) {
        return Math.ceil(baseXP * getCurrentComboMultiplier());
    }

    // ============================================================
    // ===== FEATURE: Clinical Case of the Day ==================
    // ============================================================
    function getDailyCaseKey() {
        // Seeded by date so it's the same all day
        const today = getTodayDateString();
        const unlockedDiseases = [];
        for (const specName in specialties) {
            if (level >= specialties[specName].requiredLevel) {
                for (const dis of specialties[specName].diseases) {
                    // Prefer unstudied diseases
                    if (!studied[specName]?.[dis]) {
                        unlockedDiseases.push(`${specName}|||${dis}`);
                    }
                }
            }
        }
        if (unlockedDiseases.length === 0) return null;
        // Simple deterministic index from date
        let seed = 0;
        for (const c of today) seed = (seed * 31 + c.charCodeAt(0)) & 0xFFFFFF;
        return unlockedDiseases[Math.abs(seed) % unlockedDiseases.length];
    }
    function renderDailyCase() {
        const section = document.getElementById('daily-case-section');
        const titleEl = document.getElementById('daily-case-title');
        const specEl = document.getElementById('daily-case-specialty');
        const btnEl = document.getElementById('daily-case-btn');
        const bonusEl = document.getElementById('daily-case-bonus');
        if (!section || !titleEl) return;
        const key = getDailyCaseKey();
        if (!key) { section.style.display = 'none'; return; }
        dailyCaseKey = key;
        const [spec, dis] = key.split('|||');
        const alreadyDone = lastCaseBonusDate === getTodayDateString();
        const alreadyStudied = !!studied[spec]?.[dis];

        // Show the topic name and specialty
        if (titleEl) titleEl.textContent = dis;
        if (specEl)  specEl.textContent  = `${specialties[spec]?.icon || '🏥'} ${spec}`;

        if (btnEl) {
            btnEl.disabled = alreadyDone || alreadyStudied;
            btnEl.textContent = alreadyStudied ? '✅ Already Studied' : (alreadyDone ? '✔ Bonus Claimed' : '📖 Study Now · +3× XP');
        }
        if (bonusEl) bonusEl.textContent = alreadyDone || alreadyStudied ? '' : '🎯 3× XP bonus today!';

        // Inject vignette into section
        section.style.display = 'block';
    }
    function handleDailyCase() {
        if (!dailyCaseKey) return;
        const today = getTodayDateString();
        if (lastCaseBonusDate === today) return;
        const [spec, dis] = dailyCaseKey.split('|||');
        if (!specialties[spec] || studied[spec]?.[dis]) { renderDailyCase(); return; }
        // Study the disease with 3x XP
        const now = Date.now();
        studied[spec] = studied[spec] || {};
        const intervalMs = REVIEW_INTERVALS_DAYS[0] * MS_PER_DAY * getCurrentReviewIntervalMultiplier();
        studied[spec][dis] = { completedTime: now, nextReview: now + intervalMs, reviewIntervalIndex: 0 };
        const baseXP = XP_PER_DISEASE * 3;
        const actualXP = gainXP(baseXP);
        lastCaseBonusDate = today;
        incrementCombo();
        recordHeatmapActivity('topics');
        playSound('achievement');
        showXpToast(actualXP, 'Case of the Day! 🎯');
        addQuest(`📋 Case of the Day studied: ${dis} (${spec}) (+${actualXP} XP)`);
        updateTaskProgress(TASK_TYPES.DISEASES, 1);
        checkDiseaseAchievements();
        checkSpecialtyMastery(spec, true);
        if (getYearMonthString() === lastMonthlyTasksGeneratedDate) {
            monthlyTaskProgress.topicsStudiedThisMonthCount++;
            if (!monthlyTaskProgress.specialtiesStudiedThisMonth) monthlyTaskProgress.specialtiesStudiedThisMonth = new Set();
            monthlyTaskProgress.specialtiesStudiedThisMonth.add(spec);
            updateActiveMonthlyTasksProgress();
        }
        renderDailyCase();
        renderHeatmap();
        updateAndSave();
    }

    // ============================================================
    // ===== FEATURE: Focus Timer (Pomodoro) =====================
    // ============================================================
    // ── Study Plan ────────────────────────────────────────────────────
    function initStudyPlan() {
        const hoursEl = document.getElementById('focus-plan-hours');
        const minsEl  = document.getElementById('focus-plan-mins');
        const preview = document.getElementById('focus-plan-preview');
        if (!hoursEl || !minsEl) return;

        const totalMins  = parseInt(hoursEl.value) * 60 + parseInt(minsEl.value);
        const studySessions = Math.floor(totalMins / 25);
        if (studySessions < 1) {
            showToast('Set at least 25 minutes to start a plan.', 'warning', 2500);
            return;
        }

        // 25 min study + 5 min break per session (no break after last)
        const totalPlanMins = studySessions * 25 + Math.max(0, studySessions - 1) * 5;
        const h = Math.floor(totalPlanMins / 60);
        const m = totalPlanMins % 60;

        studyPlan = { totalSessions: studySessions, sessionsLeft: studySessions, isBreak: false, sessionsDone: 0 };

        if (preview) {
            preview.style.display = 'block';
            preview.innerHTML = `
              <div class="focus-plan-summary">
                <span>📋 Plan: <strong>${studySessions}</strong> sessions × 25 min + ${studySessions-1} breaks × 5 min</span>
                <span>⏱ Total: <strong>${h > 0 ? h+'h ' : ''}${m > 0 ? m+'m' : ''}</strong></span>
              </div>`;
        }
        updatePlanProgressLabel();
        startFocusTimer();
    }

    function updatePlanProgressLabel() {
        const labelEl   = document.getElementById('focus-session-label');
        const progressEl = document.getElementById('focus-plan-progress');
        if (!studyPlan) {
            if (labelEl) labelEl.textContent = '25 minutes of deep, uninterrupted study.';
            if (progressEl) progressEl.style.display = 'none';
            return;
        }
        const done = studyPlan.sessionsDone;
        const total = studyPlan.totalSessions;
        const pct = Math.round((done / total) * 100);
        if (studyPlan.isBreak) {
            if (labelEl)   labelEl.textContent = `☕ Break time — ${done}/${total} sessions done.`;
            if (progressEl) { progressEl.style.display = 'block'; progressEl.innerHTML = `Break ${done} of ${total-1} · ${pct}% through plan`; }
        } else {
            if (labelEl)   labelEl.textContent = `Session ${done+1} of ${total} · ${25*(total-done)} min of study left.`;
            if (progressEl) { progressEl.style.display = 'block'; progressEl.innerHTML = `${'▓'.repeat(done)}${'░'.repeat(total-done)} ${pct}%`; }
        }
    }

    function clearStudyPlan() {
        studyPlan = null;
        const preview  = document.getElementById('focus-plan-preview');
        const labelEl  = document.getElementById('focus-session-label');
        const progressEl = document.getElementById('focus-plan-progress');
        if (preview)  preview.style.display = 'none';
        if (labelEl)  labelEl.textContent = '25 minutes of deep, uninterrupted study.';
        if (progressEl) progressEl.style.display = 'none';
    }

    // Timer runs on the wall clock, so it stays correct while the window is minimized/throttled.
    let focusTimerLastTick = 0;
    function focusTimerTick() {
        if (!focusTimerActive || focusTimerPaused) return;
        const now = Date.now(), elapsed = Math.floor((now - focusTimerLastTick) / 1000);
        if (elapsed < 1) return;
        focusTimerLastTick += elapsed * 1000;
        focusTimerSecondsLeft -= elapsed;
        updateFocusTimerDisplay();
        if (focusTimerSecondsLeft <= 0) { focusTimerSecondsLeft = 0; stopFocusTimer(true); }
    }
    function startFocusTick() {
        clearInterval(focusTimerInterval);
        focusTimerLastTick = Date.now();
        focusTimerInterval = setInterval(focusTimerTick, 500);
    }
    document.addEventListener('visibilitychange', focusTimerTick);
    window.addEventListener('focus', focusTimerTick);

    function startFocusTimer() {
        const btn = document.getElementById('focus-timer-btn');
        const resetBtn = document.getElementById('focus-reset-btn');

        if (focusTimerActive && !focusTimerPaused) {
            pauseFocusTimer(); return;
        }
        if (focusTimerPaused) {
            focusTimerPaused = false; focusTimerActive = true;
            focusTimerInterval = startFocusTick();
            updateFocusTimerDisplay();
            if (btn) { btn.textContent = '⏸ Pause'; btn.classList.add('timer-active'); }
            showToast('▶ Resumed!', 'info', 1500); return;
        }
        // Fresh start — determine duration (study or break)
        const isBreak = studyPlan?.isBreak;
        focusTimerActive = true; focusTimerPaused = false;
        focusTimerSecondsLeft = isBreak ? BREAK_DURATION_SECS : FOCUS_TIMER_DURATION_SECS;
        updateFocusTimerDisplay();
        focusTimerInterval = startFocusTick();
        if (btn) { btn.textContent = isBreak ? '⏸ Break...' : '⏸ Pause'; btn.classList.add('timer-active'); }
        if (resetBtn) resetBtn.style.display = 'inline-flex';
        if (!isBreak) {
            playSound('skillUp');
            const msg = studyPlan
                ? `🎯 Session ${studyPlan.sessionsDone+1}/${studyPlan.totalSessions} started!`
                : '🎯 Focus session started! 25 minutes of deep study.';
            showToast(msg, 'info', 3000);
        }
        updatePlanProgressLabel();
    }
    function pauseFocusTimer() {
        if (!focusTimerActive || focusTimerPaused) return;
        focusTimerPaused = true; focusTimerActive = false;
        clearInterval(focusTimerInterval); focusTimerInterval = null;
        updateFocusTimerDisplay();
        const btn = document.getElementById('focus-timer-btn');
        if (btn) { btn.textContent = '▶ Resume'; btn.classList.remove('timer-active'); }
        showToast('⏸ Paused — click Resume to continue.', 'warning', 2500);
    }
    function resetFocusTimer() {
        focusTimerActive = false; focusTimerPaused = false;
        clearInterval(focusTimerInterval); focusTimerInterval = null;
        focusTimerSecondsLeft = FOCUS_TIMER_DURATION_SECS;
        clearStudyPlan();
        updateFocusTimerDisplay();
        const btn = document.getElementById('focus-timer-btn');
        if (btn) { btn.textContent = '▶ Start'; btn.classList.remove('timer-active'); }
        const resetBtn = document.getElementById('focus-reset-btn');
        if (resetBtn) resetBtn.style.display = 'none';
    }
    function stopFocusTimer(completed) {
        focusTimerActive = false; focusTimerPaused = false;
        if (completed && document.hidden) { try { new Notification("Healer's Odyssey", { body: studyPlan?.isBreak ? 'Break over - back to studying.' : 'Focus session complete!' }); } catch (e) { } }
        clearInterval(focusTimerInterval); focusTimerInterval = null;

        // ── Was this a BREAK ending? ─────────────────────────────
        if (completed && studyPlan?.isBreak) {
            studyPlan.isBreak = false;
            playSound('diseaseCheck');
            showToast('☕ Break over — next session starting!', 'info', 2000);
            focusTimerSecondsLeft = FOCUS_TIMER_DURATION_SECS;
            updateFocusTimerDisplay();
            updatePlanProgressLabel();
            setTimeout(() => startFocusTimer(), 2200);
            return;
        }

        if (completed) {
            const bonusXP = gainXP(FOCUS_TIMER_BONUS_XP + getFocusMasteryBonus());
            totalStudyMinutes += 25; focusSessionsCompleted++;
            playSound('levelUp');

            // Update plan state
            if (studyPlan) {
                studyPlan.sessionsDone++;
                studyPlan.sessionsLeft--;
                if (studyPlan.sessionsLeft > 0) {
                    // More sessions left — start a break
                    studyPlan.isBreak = true;
                    triggerCelebration(`✅ Session ${studyPlan.sessionsDone}/${studyPlan.totalSessions} done!<br><span style="font-size:0.55em">+${bonusXP} XP · ☕ 5-min break starting…</span>`);
                    addQuest(`⏱ Study session ${studyPlan.sessionsDone}/${studyPlan.totalSessions} done (+${bonusXP} XP)`);
                    focusTimerSecondsLeft = BREAK_DURATION_SECS;
                    updateFocusTimerDisplay();
                    updatePlanProgressLabel();
                    setTimeout(() => startFocusTimer(), 2000);
                } else {
                    // Plan complete!
                    const totalXP = studyPlan.totalSessions * (FOCUS_TIMER_BONUS_XP + getFocusMasteryBonus());
                    triggerCelebration(`🏆 Study Plan Complete!<br><span style="font-size:0.5em">${studyPlan.totalSessions} sessions · ${formatStudyTime(studyPlan.totalSessions*25)} of deep work<br>+${bonusXP} XP</span>`);
                    addQuest(`🏆 Study Plan done! ${studyPlan.totalSessions} sessions · ${formatStudyTime(totalStudyMinutes)} total`);
                    clearStudyPlan();
                    focusTimerSecondsLeft = FOCUS_TIMER_DURATION_SECS;
                    updateFocusTimerDisplay();
                    const btn = document.getElementById('focus-timer-btn');
                    if (btn) { btn.textContent = '▶ Start'; btn.classList.remove('timer-active'); }
                    const resetBtn = document.getElementById('focus-reset-btn');
                    if (resetBtn) resetBtn.style.display = 'none';
                }
            } else {
                triggerCelebration(`🎉 Focus Session Complete!<br><span style="font-size:0.55em">+${bonusXP} XP · ${formatStudyTime(totalStudyMinutes)} total</span>`);
                addQuest(`⏱ Focus session #${focusSessionsCompleted} complete! (+${bonusXP} XP) · ${formatStudyTime(totalStudyMinutes)} total`);
                focusTimerSecondsLeft = FOCUS_TIMER_DURATION_SECS;
                updateFocusTimerDisplay();
                const btn = document.getElementById('focus-timer-btn');
                if (btn) { btn.textContent = '▶ Start'; btn.classList.remove('timer-active'); }
                const resetBtn = document.getElementById('focus-reset-btn');
                if (resetBtn) resetBtn.style.display = 'none';
            }

            recordHeatmapActivity('focus', 1);
            updateTaskProgress(TASK_TYPES.FOCUS, 1);
            if (getYearMonthString() === lastMonthlyTasksGeneratedDate)
                monthlyTaskProgress.focusSessionsThisMonthCount = (monthlyTaskProgress.focusSessionsThisMonthCount||0) + 1;
            checkAchievement('First Focus');
            if (focusSessionsCompleted >= 5)    checkAchievement('Focus Adept');
            if (focusSessionsCompleted >= 25)   checkAchievement('Focus Warrior');
            if (focusSessionsCompleted >= 50)   checkAchievement('Deep Work Master');
            if (focusSessionsCompleted >= 100)  checkAchievement('Focus Centurion');
            if (focusSessionsCompleted >= 250)  checkAchievement('Relentless Focuser');
            if (focusSessionsCompleted >= 500)  checkAchievement('The Pomodoro Sage');
            if (focusSessionsCompleted >= 1000) checkAchievement('Focus Legend');
            const nowHour = new Date().getHours();
            if (nowHour >= 22)                  checkAchievement('Night Cram');
            if (nowHour >= 4 && nowHour < 6)    checkAchievement('Dawn Session');
            const today2 = new Date(); const dow = today2.getDay();
            if (dow === 0 || dow === 6) {
                const weekStart = new Date(today2); weekStart.setDate(today2.getDate() - dow);
                const sat = new Date(weekStart); sat.setDate(weekStart.getDate() + 6);
                const sun = new Date(weekStart); sun.setDate(weekStart.getDate() + 7);
                const satStr = `${sat.getFullYear()}-${String(sat.getMonth()+1).padStart(2,'0')}-${String(sat.getDate()).padStart(2,'0')}`;
                const sunStr = `${sun.getFullYear()}-${String(sun.getMonth()+1).padStart(2,'0')}-${String(sun.getDate()).padStart(2,'0')}`;
                if (studyHeatmap[satStr]?.focus && studyHeatmap[sunStr]?.focus) checkAchievement('Weekend Scholar');
            }
            updateActiveMonthlyTasksProgress();
            renderHeatmap(); updateAndSave();
        } else {
            // Timer was reset, not completed
            if (!studyPlan?.isBreak) {
                focusTimerSecondsLeft = FOCUS_TIMER_DURATION_SECS;
            }
            clearStudyPlan();
            updateFocusTimerDisplay();
            const btn = document.getElementById('focus-timer-btn');
            if (btn) { btn.textContent = '▶ Start'; btn.classList.remove('timer-active'); }
            const resetBtn = document.getElementById('focus-reset-btn');
            if (resetBtn) resetBtn.style.display = 'none';
        }
    }
    function updateFocusTimerDisplay() {
        const el = document.getElementById('focus-timer-display');
        if (!el) return;
        const m = Math.floor(focusTimerSecondsLeft / 60);
        const s = focusTimerSecondsLeft % 60;
        el.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
        const isBreak = studyPlan?.isBreak;
        if (focusTimerPaused)  el.className = 'focus-timer-countdown paused';
        else if (isBreak && focusTimerActive) el.className = 'focus-timer-countdown active break';
        else if (focusTimerActive && focusTimerSecondsLeft <= 300) el.className = 'focus-timer-countdown active urgent';
        else if (focusTimerActive) el.className = 'focus-timer-countdown active';
        else el.className = 'focus-timer-countdown';
        const sessEl = document.getElementById('focus-sessions-count');
        if (sessEl) sessEl.textContent = focusSessionsCompleted;
    }


    // ============================================================
    // ===== FEATURE: Exam Countdown =============================
    // ============================================================
    function renderExamCountdown() {
        const el = document.getElementById('exam-countdown-display');
        if (!el) return;
        if (!examDate) { el.style.display = 'none'; return; }
        const now = new Date();
        const target = new Date(examDate);
        const diffMs = target - now;
        if (diffMs <= 0) {
            el.innerHTML = `🎓 <strong>${examName || 'Exam'} — Today is the day!</strong> You've got this.`;
            el.className = 'exam-countdown exam-today';
        } else {
            const days = Math.ceil(diffMs / MS_PER_DAY);
            const urgency = days <= 14 ? 'exam-urgent' : days <= 60 ? 'exam-near' : 'exam-far';
            el.innerHTML = `📅 <strong>${examName || 'Exam'}</strong> in <span class="exam-days">${days}</span> day${days !== 1 ? 's' : ''}`;
            el.className = `exam-countdown ${urgency}`;
        }
        el.style.display = 'block';
    }
    function handleSetExam() {
        const nameInput = document.getElementById('examNameInput');
        const dateInput = document.getElementById('examDateInput');
        const name = nameInput?.value.trim() || 'My Exam';
        const date = dateInput?.value;
        if (!date) { showToast('Please pick a date first.', 'warning'); return; }
        examName = name;
        examDate = date;
        renderExamCountdown();
        saveProgress();
        showToast(`✅ Exam countdown set: ${name} on ${new Date(date).toLocaleDateString()}`, 'success', 3000);
    }
    function handleClearExam() {
        examDate = null; examName = '';
        renderExamCountdown();
        saveProgress();
        showToast('Exam countdown cleared.', 'info');
    }

    // ============================================================
    // ===== FEATURE: Streak Freeze ==============================
    // ============================================================
    function buyStreakFreeze() {
        const cost = 10;
        if (skillPoints < cost) { showToast(`Need ${cost} SP to buy a Streak Freeze.`, 'error'); return; }
        if (streakFreezes >= 3) { showToast('You already have 3 Streak Freezes (max).', 'warning'); return; }
        spendSP(cost);
        streakFreezes++;
        saveProgress();
        updateStatsUI();
        showToast(`❄️ Streak Freeze purchased! You have ${streakFreezes} freeze${streakFreezes !== 1 ? 's' : ''}.`, 'success', 3000);
        addQuest(`Bought a Streak Freeze (-${cost} SP). Freezes: ${streakFreezes}`);
    }
    function checkAndApplyStreakFreeze() {
        // Called in handleRecordDailyStudy — if missed yesterday but have a freeze, use it
        const today = getTodayDateString();
        const now = new Date();
        const yesterday = new Date(now); yesterday.setDate(yesterday.getDate() - 1);
        const yStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth()+1).padStart(2,'0')}-${String(yesterday.getDate()).padStart(2,'0')}`;
        // If last study was 2 days ago (missed yesterday) and we have freezes
        if (lastStudyDate && lastStudyDate !== yStr && lastStudyDate !== today && streakFreezes > 0) {
            streakFreezes--;
            lastStreakFreezeUsedDate = today;
            showToast(`❄️ Streak Freeze auto-applied! Streak protected. ${streakFreezes} freeze${streakFreezes !== 1 ? 's' : ''} remaining.`, 'info', 5000);
            addQuest(`❄️ Streak Freeze used! Streak preserved. Freezes left: ${streakFreezes}`);
            return true; // streak continues
        }
        return false;
    }
    function updateStreakFreezeDisplay() {
        const el = document.getElementById('streak-freeze-display');
        if (el) el.textContent = streakFreezes > 0 ? `❄️ × ${streakFreezes}` : '—';
        const buyBtn = document.getElementById('buyStreakFreezeBtn');
        if (buyBtn) {
            buyBtn.disabled = streakFreezes >= 3 || skillPoints < 10;
            buyBtn.title = streakFreezes >= 3 ? 'Max 3 freezes' : 'Cost: 10 SP';
        }
    }

    // ============================================================
    // ===== FEATURE: Study Notes ================================
    // ============================================================
    function openNoteForDisease(spec, disease) {
        const key = `${spec}|||${disease}`;
        const existing = studyNotes[key] || '';
        const modal = document.createElement('div');
        modal.style.cssText = `position:fixed;inset:0;background:rgba(0,0,0,0.7);z-index:3000;display:flex;align-items:center;justify-content:center`;
        modal.innerHTML = `
          <div style="background:var(--modal-content-bg);border-radius:12px;padding:28px;max-width:480px;width:95%;box-shadow:0 8px 32px rgba(0,0,0,0.4)">
            <h3 style="font-family:var(--font-header);color:var(--primary-color);margin-bottom:4px">📝 Study Note</h3>
            <p style="color:var(--text-muted-color);font-size:0.85em;margin-bottom:14px">${disease}</p>
            <textarea id="note-textarea" rows="6" placeholder="Your mnemonics, key points, clinical pearls..." style="width:100%;background:var(--bg-color);color:var(--text-color);border:1px solid var(--border-color);border-radius:6px;padding:10px;font-family:var(--font-main);font-size:0.95em;resize:vertical;box-sizing:border-box">${existing}</textarea>
            <div style="display:flex;gap:10px;margin-top:14px;justify-content:flex-end">
              <button id="note-cancel-btn" style="background:var(--section-bg);color:var(--text-color);border:1px solid var(--border-color)">Cancel</button>
              <button id="note-clear-btn" style="background:var(--error-color);color:#fff" ${!existing ? 'disabled' : ''}>🗑 Clear</button>
              <button id="note-save-btn" style="background:var(--success-color);color:#fff">💾 Save Note</button>
            </div>
          </div>`;
        document.body.appendChild(modal);
        const ta = modal.querySelector('#note-textarea');
        setTimeout(() => ta?.focus(), 50);
        modal.querySelector('#note-cancel-btn').onclick = () => document.body.removeChild(modal);
        modal.querySelector('#note-clear-btn').onclick = () => {
            delete studyNotes[key];
            saveProgress();
            document.body.removeChild(modal);
            showToast('Note cleared.', 'info');
        };
        modal.querySelector('#note-save-btn').onclick = () => {
            const text = ta.value.trim();
            if (text) { studyNotes[key] = text; } else { delete studyNotes[key]; }
            saveProgress();
            document.body.removeChild(modal);
            showToast(text ? '📝 Note saved!' : 'Note cleared.', 'success');
            renderNotesSection();
            renderSpecialties(specialtySearchInputEl?.value || '');
        };
    }

    // ============================================================
    // ===== FEATURE: Weekly Digest ==============================
    // ============================================================
    function renderNotesSection(filter = '') {
        const listEl = document.getElementById('notes-list');
        const countEl = document.getElementById('notes-count');
        if (!listEl) return;

        const entries = Object.entries(studyNotes)
            .filter(([k, v]) => v && v.trim())
            .map(([k, v]) => {
                const parts = k.split('|||');
                return { spec: parts[0] || '', dis: parts[1] || k, text: v, key: k };
            })
            .filter(e => !filter || e.spec.toLowerCase().includes(filter) || e.dis.toLowerCase().includes(filter) || e.text.toLowerCase().includes(filter))
            .sort((a, b) => a.spec.localeCompare(b.spec) || a.dis.localeCompare(b.dis));

        if (countEl) countEl.textContent = entries.length === 1 ? '1 note' : `${entries.length} notes`;

        if (entries.length === 0) {
            listEl.innerHTML = `<div class="notes-empty">${filter ? '🔍 No notes match your search.' : '✏️ No notes yet. Click the 📝 icon next to any studied topic to add one.'}</div>`;
            return;
        }

        // Group by specialty
        const bySpec = {};
        entries.forEach(e => { (bySpec[e.spec] = bySpec[e.spec] || []).push(e); });

        listEl.innerHTML = Object.entries(bySpec).map(([spec, notes]) => `
          <div class="notes-group">
            <div class="notes-group-header">
              <span>${specialties[spec]?.icon || '📚'} ${spec}</span>
              <span class="notes-group-count">${notes.length}</span>
            </div>
            ${notes.map(n => `
              <div class="note-item" onclick="openNoteForDisease('${n.spec.replace(/'/g,"\\'")}','${n.dis.replace(/'/g,"\\'")}')">
                <div class="note-item-title">${n.dis}</div>
                <div class="note-item-text">${n.text.replace(/</g,'&lt;').replace(/\n/g,' ↵ ')}</div>
                <div class="note-item-edit">✏️ Edit</div>
              </div>`).join('')}
          </div>`).join('');
    }

    // (notes-search listener wired in event listeners section below)
    function checkAndResetWeeklyStats() {
        // Use local date string (not UTC) to avoid timezone-shift bugs
        const today = new Date();
        const dayOfWeek = today.getDay(); // 0=Sun, 1=Mon…6=Sat
        const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        const thisMonday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - daysFromMonday);
        const mondayStr = `${thisMonday.getFullYear()}-${String(thisMonday.getMonth()+1).padStart(2,'0')}-${String(thisMonday.getDate()).padStart(2,'0')}`;
        if (weeklyStats.lastResetDate !== mondayStr) {
            // New week — show digest for last week if there was any activity
            if (weeklyStats.lastResetDate && (weeklyStats.topics > 0 || weeklyStats.questions > 0 || weeklyStats.reviews > 0)) {
                showWeeklyDigest();
            }
            weeklyStats = { topics: 0, questions: 0, reviews: 0, xpEarned: 0, lastResetDate: mondayStr };
            saveProgress();
        }
    }
    function showWeeklyDigest() {
        const msg = `📊 Last Week's Report:\n` +
            `📚 Topics studied: ${weeklyStats.topics}\n` +
            `❓ Questions answered: ${weeklyStats.questions}\n` +
            `🔄 Reviews completed: ${weeklyStats.reviews}\n` +
            `✨ XP earned: ${weeklyStats.xpEarned.toLocaleString()}`;
        const el = document.getElementById('weekly-digest-banner');
        if (el) {
            el.innerHTML = `<strong>📊 Last Week:</strong> ${weeklyStats.topics} topics · ${weeklyStats.questions} Qs · ${weeklyStats.reviews} reviews · ${weeklyStats.xpEarned.toLocaleString()} XP <button onclick="this.parentElement.style.display='none'" style="margin-left:12px;padding:2px 8px;font-size:0.8em;background:rgba(0,0,0,0.2);color:inherit;border:none;border-radius:4px;cursor:pointer">✕</button>`;
            el.style.display = 'block';
        }
    }
    function trackWeeklyXP(amount) {
        weeklyStats.xpEarned = (weeklyStats.xpEarned || 0) + amount;
    }

    // ============================================================
    // ===== FEATURE: Earned Titles ==============================
    // ============================================================
    function getEarnedTitle() {
        for (const def of TITLE_DEFINITIONS) {
            if (def.check()) return def.title;
        }
        return '⚕️ Healer in Training';
    }
    function updateEarnedTitle() {
        activeTitle = getEarnedTitle();
        const el = document.getElementById('earned-title');
        if (el) el.textContent = activeTitle;
        const pfpTitleEl = document.getElementById('pfp-title');
        if (pfpTitleEl) {
            const pfpData = getPfpData();
            pfpTitleEl.textContent = pfpData ? pfpData.title : `Level ${level}`;
        }
    }
    function getPfpData() {
        const sortedLevels = Object.keys(PROFILE_PICTURES).map(Number).sort((a,b) => a-b);
        let current = PROFILE_PICTURES[1];
        for (const ml of sortedLevels) { if (level >= ml) current = PROFILE_PICTURES[ml]; else break; }
        return current;
    }

    // ============================================================
    // ===== FEATURE: Prestige System ============================
    // ============================================================
    function canPrestige() { return level >= 102 && prestigeLevel < MAX_PRESTIGE; }
    function handlePrestige() {
        if (!canPrestige()) {
            showToast(level < 102 ? `Reach Level 102 to Prestige. You are Level ${level}.` : 'Maximum Prestige reached.', 'warning');
            return;
        }
        const badge = PRESTIGE_BADGES[prestigeLevel + 1];
        const name  = PRESTIGE_NAMES[prestigeLevel + 1];
        const confirm = window.confirm(
            `⚜ PRESTIGE ${prestigeLevel + 1}?\n\n` +
            `You will become: ${badge} ${name}\n\n` +
            `✅ You KEEP: All studied topics, notes, achievements, streak, heatmap\n` +
            `🔄 You RESET: Level → 1, XP → 0, Skill Points → 0, Skills → 0\n` +
            `🎁 You GAIN: +15% permanent XP multiplier (now ${Math.round((totalPrestigeXPMultiplier + PRESTIGE_XP_BONUS)*100)}%)\n\n` +
            `This cannot be undone. Are you ready?`
        );
        if (!confirm) return;

        prestigeLevel++;
        totalPrestigeXPMultiplier = 1.0 + (prestigeLevel * PRESTIGE_XP_BONUS);

        // Reset progression — keep topics/achievements/streak/notes/heatmap
        level = 1;
        xp = 0;
        skillPoints = 0;
        skills = { xpBoost: 0, reviewMastery: 0, acceleratedRecall: 0, studyBurst: 0, efficientLearner: 0, focusMastery: 0, quizInsight: 0 };
        totalSkillLevelsPurchased = 0;

        // Unlock all level 1 specialties (anatomy always visible)
        updateEarnedTitle();
        updateProfilePicture();
        renderSpecialties(specialtySearchInputEl?.value || '');
        updatePrestigeBadge();

        playSound('levelUp');
        triggerCelebration(
            `⚜ PRESTIGE ${prestigeLevel}!<br>` +
            `<span style="font-size:0.6em">${badge} ${name}</span><br>` +
            `<span style="font-size:0.45em">+15% XP forever · ${Math.round(totalPrestigeXPMultiplier*100)}% total multiplier</span>`
        );
        addQuest(`⚜ Prestige ${prestigeLevel} achieved! Now ${badge} ${name}. XP multiplier: ${Math.round(totalPrestigeXPMultiplier*100)}%`);

        // Grant prestige achievement
        checkAchievement('First Prestige');
        if (prestigeLevel >= 3) checkAchievement('Triple Prestige');
        if (prestigeLevel >= 5) checkAchievement('Max Prestige');

        updateAndSave();
    }
    function updatePrestigeBadge() {
        const el = document.getElementById('prestige-badge');
        if (el) {
            if (prestigeLevel === 0) {
                el.style.display = 'none';
            } else {
                el.textContent = `${PRESTIGE_BADGES[prestigeLevel]} ${PRESTIGE_NAMES[prestigeLevel]} · ${Math.round(totalPrestigeXPMultiplier*100)}% XP`;
                el.style.display = 'inline-block';
                el.title = `Prestige ${prestigeLevel} — +${prestigeLevel*15}% permanent XP bonus`;
            }
        }
        // Update settings status
        const statusEl = document.getElementById('prestige-status');
        const prestigeBtn = document.getElementById('prestigeBtn');
        if (statusEl) {
            if (prestigeLevel === 0) statusEl.textContent = `No prestige yet — reach Level 102 to unlock`;
            else if (prestigeLevel >= MAX_PRESTIGE) statusEl.textContent = `${PRESTIGE_BADGES[prestigeLevel]} Max Prestige reached! ${Math.round(totalPrestigeXPMultiplier*100)}% XP multiplier`;
            else statusEl.textContent = `${PRESTIGE_BADGES[prestigeLevel]} Prestige ${prestigeLevel} · ${Math.round(totalPrestigeXPMultiplier*100)}% XP · Next at Level 102`;
        }
        if (prestigeBtn) {
            const eligible = canPrestige();
            prestigeBtn.disabled = !eligible;
            prestigeBtn.title = eligible ? 'You are ready to Prestige!' : (level < 102 ? `Reach Level 102 first (currently ${level})` : 'Max prestige reached');
        }
    }

    // ============================================================
    // ===== FEATURE: Knowledge Decay ============================
    // ============================================================
    function getDecayLevel(record) {
        if (!record?.nextReview) return 0;
        const now = Date.now();
        const overdueFactor = (now - record.nextReview) / (record.nextReview - record.completedTime);
        if (overdueFactor <= 0) return 0;   // not due yet
        if (overdueFactor < 0.5) return 1;  // slightly overdue (orange tint)
        if (overdueFactor < 1.5) return 2;  // very overdue (orange)
        return 3;                            // critical (red)
    }

    // ============================================================
    // ===== FEATURE: Smart Review Sort ==========================
    // ============================================================
    function getSortedReviewItems() {
        const now = Date.now();
        let items = [];
        for (const spec in studied) {
            for (const dis in studied[spec]) {
                const rec = studied[spec][dis];
                if (rec?.nextReview && now >= rec.nextReview) {
                    const overdue = now - rec.nextReview;
                    const conf = rec.confidence || 2;
                    // Priority score: shaky confidence + more overdue = higher priority
                    const priority = overdue * (conf === 1 ? 3 : conf === 2 ? 1.5 : 1);
                    items.push({ spec, dis, nextReview: rec.nextReview, priority, confidence: conf });
                }
            }
        }
        items.sort((a, b) => b.priority - a.priority);
        return items;
    }

    // ============================================================
    // ===== FEATURE: Personal Records ===========================
    // ============================================================
    function updateTodayRecordTracking() {
        const today = getTodayDateString();
        if (todayRecordTracking.date !== today) {
            todayRecordTracking = { topics: 0, questions: 0, xp: 0, date: today };
        }
    }
    function checkPersonalRecords() {
        const pr = personalRecords;
        const tr = todayRecordTracking;
        let newRecord = false;
        if (tr.topics    > (pr.mostTopicsInOneDay    || 0)) { pr.mostTopicsInOneDay    = tr.topics;    newRecord = true; }
        if (tr.questions > (pr.mostQuestionsInOneDay || 0)) { pr.mostQuestionsInOneDay = tr.questions; newRecord = true; }
        if (tr.xp        > (pr.mostXPInOneDay        || 0)) { pr.mostXPInOneDay        = tr.xp;        newRecord = true; }
        if (newRecord) { showToast('🏅 New Personal Record!', 'gold', 3000); playSound('achievement'); }
    }

    // ============================================================
    // ===== FEATURE: Mastery Radar Chart ========================
    // ============================================================
    function renderRadarChart(container) {
        if (!container) return;
        const categories = [
            { label: 'Foundations', specs: ['Anatomy','Physiology','Biochemistry','Microbiology','Pharmacology'] },
            { label: 'Clinical Core', specs: ['Pathology','Internal Medicine','Pediatrics','Emergency Medicine','General Surgery'] },
            { label: 'Cardio-Pulm', specs: ['Cardiology','Pulmonology','Critical Care Medicine'] },
            { label: 'GI & Metabolic', specs: ['Gastroenterology','Nephrology','Endocrinology'] },
            { label: 'Neuro & Psych', specs: ['Neurology','Psychiatry'] },
            { label: 'Surgical Spec.', specs: ['Orthopedics','Urology','Ophthalmology','Otolaryngology (ENT)','Anesthesiology'] },
            { label: 'Infectious', specs: ['Infectious Diseases','Rheumatology','Allergy & Immunology'] },
            { label: 'OB/Derm/Rad', specs: ['Obstetrics & Gynecology','Dermatology','Radiology'] },
            { label: 'Geriatrics+', specs: ['Geriatrics','Preventive Medicine','Palliative Care','Physical Medicine & Rehabilitation'] },
            { label: 'Pinnacle', specs: ['Medical Ethics','Genetics & Genomics','Global Health','Medical Education','Hematology & Oncology'] },
        ];

        const scores = categories.map(cat => {
            let total = 0, studied_count = 0;
            for (const spec of cat.specs) {
                if (!specialties[spec]) continue;
                const dis = specialties[spec].diseases;
                total += dis.length;
                if (studied[spec]) studied_count += Object.keys(studied[spec]).length;
            }
            return total > 0 ? studied_count / total : 0;
        });

        const N = categories.length;
        const cx = 200, cy = 200, r = 150;
        const angleStep = (2 * Math.PI) / N;

        let svg = `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-width:400px;display:block;margin:0 auto">`;

        // Grid rings
        const isDark = !document.body.classList.contains('light-mode');
        const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
        const labelColor = isDark ? '#7a7d85' : '#666a75';
        const fillColor  = isDark ? 'rgba(244,196,48,0.2)' : 'rgba(184,118,10,0.15)';
        const strokeColor = isDark ? '#f4c430' : '#b8760a';

        for (let ring = 1; ring <= 4; ring++) {
            const rr = (r * ring) / 4;
            let pts = '';
            for (let i = 0; i < N; i++) {
                const a = -Math.PI/2 + i * angleStep;
                pts += `${cx + rr * Math.cos(a)},${cy + rr * Math.sin(a)} `;
            }
            svg += `<polygon points="${pts.trim()}" fill="none" stroke="${gridColor}" stroke-width="1"/>`;
        }

        // Axes
        for (let i = 0; i < N; i++) {
            const a = -Math.PI/2 + i * angleStep;
            svg += `<line x1="${cx}" y1="${cy}" x2="${cx + r * Math.cos(a)}" y2="${cy + r * Math.sin(a)}" stroke="${gridColor}" stroke-width="1"/>`;
        }

        // Data polygon
        let pts = '';
        for (let i = 0; i < N; i++) {
            const a = -Math.PI/2 + i * angleStep;
            const val = scores[i];
            pts += `${cx + r * val * Math.cos(a)},${cy + r * val * Math.sin(a)} `;
        }
        svg += `<polygon points="${pts.trim()}" fill="${fillColor}" stroke="${strokeColor}" stroke-width="2" stroke-linejoin="round"/>`;

        // Data dots
        for (let i = 0; i < N; i++) {
            const a = -Math.PI/2 + i * angleStep;
            const val = scores[i];
            const dx = cx + r * val * Math.cos(a);
            const dy = cy + r * val * Math.sin(a);
            svg += `<circle cx="${dx}" cy="${dy}" r="4" fill="${strokeColor}"/>`;
        }

        // Labels
        for (let i = 0; i < N; i++) {
            const a = -Math.PI/2 + i * angleStep;
            const lx = cx + (r + 24) * Math.cos(a);
            const ly = cy + (r + 24) * Math.sin(a);
            const pct = Math.round(scores[i] * 100);
            const anchor = Math.abs(Math.cos(a)) < 0.1 ? 'middle' : (Math.cos(a) > 0 ? 'start' : 'end');
            svg += `<text x="${lx}" y="${ly}" text-anchor="${anchor}" dominant-baseline="middle" font-size="10" fill="${labelColor}" font-family="Inter,sans-serif">${categories[i].label}</text>`;
            svg += `<text x="${lx}" y="${ly + 13}" text-anchor="${anchor}" dominant-baseline="middle" font-size="9" fill="${strokeColor}" font-family="Inter,sans-serif" font-weight="bold">${pct}%</text>`;
        }

        svg += `</svg>`;
        container.innerHTML = svg;
    }

    // ============================================================
    // ===== FEATURE: USMLE-style quiz (built-in question bank) ====
    // ============================================================
    // ============================================================
    // ===== FEATURE: Static USMLE Quiz (Offline) ================
    // ============================================================
// ============================================================
// ===== STATIC USMLE QUESTION BANK ==========================
// ============================================================
// ~300 high-yield USMLE Step 1/2 questions organised by specialty.
// Offline, instant, no API required.
/*__QUESTION_BANK__*/

// ============================================================
// ===== Quiz engine (phase 4) ================================
// ============================================================
// Bank: QUIZ_BANK[specialty] = [{id, topics:[...], q, options, correct, explanation}]
// questionStats[id] = {seen, correct, streak, open, lastDate}  open = unresolved mistake (2 right in a row resolves it)
const SPEC_OF = {};  for (const [s, qs] of Object.entries(QUIZ_BANK)) for (const q of qs) SPEC_OF[q.id] = s;
const Q_BY_ID = {};  for (const qs of Object.values(QUIZ_BANK)) for (const q of qs) Q_BY_ID[q.id] = q;

function resolveSpecKey(name) {
    if (QUIZ_BANK[name]) return name;
    const n = (name || '').toLowerCase();
    return Object.keys(QUIZ_BANK).find(k => k.toLowerCase().includes(n) || n.includes(k.toLowerCase())) || null;
}
function questionWeight(q) {
    const s = questionStats[q.id];
    if (!s) return 3;                       // never seen
    if (s.open) return 6;                   // unresolved mistake
    const acc = s.seen ? s.correct / s.seen : 0;
    return acc < 0.6 ? 3 : acc < 0.85 ? 2 : 1;
}
function rankQuestions(pool) {              // weighted shuffle, dedupe by id/text
    const seen = new Set();
    return pool.filter(q => { const k = q.id || q.q.slice(0, 60); if (seen.has(k)) return false; seen.add(k); return true; })
        .map(q => ({ q, k: questionWeight(q) * (0.4 + Math.random()) })).sort((a, b) => b.k - a.k).map(x => x.q);
}
// opts: { topic } prefer questions tagged with this topic; { ids } restrict to these question ids
function getQuizQuestions(specName, n = 4, opts = {}) {
    if (opts.ids) return rankQuestions(opts.ids.map(id => Q_BY_ID[id]).filter(Boolean)).slice(0, n);
    const key = resolveSpecKey(specName);
    const pool = (key && QUIZ_BANK[key]) || QUIZ_BANK['Internal Medicine'] || [];
    if (opts.topic) {
        const tagged = rankQuestions(pool.filter(q => (q.topics || []).includes(opts.topic)));
        if (tagged.length >= n) return tagged.slice(0, n);
        const rest = rankQuestions(pool.filter(q => !tagged.includes(q)));
        return tagged.concat(rest).slice(0, n);
    }
    return rankQuestions(pool).slice(0, n);
}
function topicQuestionCount(spec, topic) { return (QUIZ_BANK[spec] || []).filter(q => (q.topics || []).includes(topic)).length; }

function pullReviewEarlier(spec, dis) {     // a wrong answer brings that topic's review forward (due within a day)
    const rec = studied[spec] && studied[spec][dis];
    if (!rec) return false;
    const soon = Date.now() + MS_PER_DAY;
    if (!rec.nextReview || rec.nextReview > soon) { rec.nextReview = soon; return true; }
    return false;
}
let correctRun = 0;
function recordAnswer(q, isCorrect, disease) {
    if (!q || !q.id) return;
    correctRun = isCorrect ? correctRun + 1 : 0;
    if (correctRun >= 10) checkAchievement('Perfect Ten');
    const s = questionStats[q.id] || (questionStats[q.id] = { seen: 0, correct: 0, streak: 0, open: false, lastDate: null });
    s.seen++; s.lastDate = getTodayDateString();
    if (isCorrect) { s.correct++; s.streak++; if (s.open && s.streak >= 2) {
            s.open = false;
            personalRecords.mistakesCleared = (personalRecords.mistakesCleared || 0) + 1;
            if (personalRecords.mistakesCleared >= 10) checkAchievement('Mistake Mender');
            if (personalRecords.mistakesCleared >= 100) checkAchievement('Mistake Master');
        } }
    else {
        s.streak = 0; s.open = true;
        const spec = SPEC_OF[q.id];
        const hit = new Set((q.topics || []).map(t => spec + '|||' + t));
        if (disease && disease.spec) hit.add(disease.spec + '|||' + disease.dis);
        hit.forEach(k => { const [a, b] = k.split('|||'); pullReviewEarlier(a, b); });
    }
}
function getMistakes() {
    return Object.entries(questionStats).filter(([id, s]) => s.open && Q_BY_ID[id]).map(([id, s]) => ({ q: Q_BY_ID[id], spec: SPEC_OF[id], missed: s.seen - s.correct, stat: s }));
}

// Shuffle the A-D order for display (the bank is heavily B-biased). Questions that refer to letters stay as written.
function shuffledView(q) {
    const txt = Object.values(q.options).join(' ').toLowerCase();
    if (/all of the above|none of the above|both [a-d]\b|\ba and b\b/.test(txt) || /\b(option|answer|choice)s? [A-D]\b|\b[A-D] (is|and) /.test(q.explanation)) return q;
    const letters = ['A', 'B', 'C', 'D'], order = letters.slice();
    for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const options = {}; letters.forEach((l, i) => { options[l] = q.options[order[i]]; });
    return Object.assign({}, q, { options, correct: letters[order.indexOf(q.correct)] });
}

// Generic quiz runner. cfg: { title, subtitle, accent:'gold'|'red'|'blue', questions:[q], disease:{spec,dis}|null, timeLimit:seconds|0 }
function runQuiz(cfg) {
    if (quizInProgress) return;
    const questions = cfg.questions || [];
    if (!questions.length) { showToast('No questions available for that yet.', 'warning', 3500); return; }
    quizInProgress = true;
    const accent = { gold: ['#f4c430', '#111', 'rgba(244,196,48,0.3)'], red: ['#f04444', '#fff', 'rgba(240,68,68,0.4)'], blue: ['#5aa9ff', '#111', 'rgba(90,169,255,0.4)'] }[cfg.accent || 'gold'];
    const modal = document.createElement('div');
    modal.className = 'quiz-modal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:4000;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(6px)';
    modal.innerHTML = `
      <div id="quiz-card" style="background:var(--bg-2,#1a1d22);border:1px solid ${accent[2]};border-radius:16px;padding:28px;max-width:620px;width:94%;box-shadow:0 8px 40px rgba(0,0,0,0.6);max-height:92vh;overflow-y:auto">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:4px;flex-wrap:wrap">
          <span style="font-family:var(--font-header,serif);color:${accent[0]};font-size:1.1em">${cfg.title}</span>
          <span id="quiz-timer" style="margin-left:auto;font-weight:700;font-variant-numeric:tabular-nums;color:${accent[0]}"></span>
        </div>
        <p style="color:var(--text-muted-color,#888);font-size:0.82em;margin-bottom:20px">${cfg.subtitle || ''}</p>
        <div id="quiz-body"></div>
      </div>`;
    document.body.appendChild(modal);

    let cur = 0, score = 0, answered = false, finished = false, answeredCount = 0, left = cfg.timeLimit || 0, timer = null;
    const btnCss = `background:linear-gradient(135deg,${accent[0]}cc,${accent[0]});color:${accent[1]};border:none;padding:10px 24px;border-radius:20px;font-weight:700;cursor:pointer;font-size:0.9em`;
    const cleanup = () => { clearInterval(timer); window._quizAnswer = null; window._quizNext = null; window._quizDone = null; };
    const close = () => { cleanup(); if (modal.parentNode) modal.parentNode.removeChild(modal); quizInProgress = false; };
    const tick = () => {
        if (!document.body.contains(modal)) { clearInterval(timer); return; }
        left--; const el = document.getElementById('quiz-timer');
        if (el) el.textContent = `⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
        if (left <= 0 && !finished) done(true);
    };
    if (left) { document.getElementById('quiz-timer').textContent = `⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; timer = setInterval(tick, 1000); }

    function showQ() {
        const src = questions[cur], q = shuffledView(src); answered = false;
        document.getElementById('quiz-body').innerHTML = `
          <div style="font-size:0.72em;color:var(--text-muted-color,#888);margin-bottom:12px;font-weight:700">Question ${cur + 1} of ${questions.length}<span style="float:right">Score: ${score}/${answeredCount}</span></div>
          <div style="background:var(--bg-1,#141618);border-radius:10px;padding:16px;margin-bottom:16px;font-size:0.9em;line-height:1.6;color:var(--text-color,#eee)">${q.q}</div>
          <div id="options-wrap" style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px">
            ${['A', 'B', 'C', 'D'].map(l => `<button data-letter="${l}" onclick="window._quizAnswer('${l}')" style="text-align:left;background:var(--bg-3,#20242b);border:1px solid var(--border-color,#252930);color:var(--text-color,#eee);padding:11px 16px;border-radius:9px;cursor:pointer;font-size:0.86em;width:100%;margin:0;white-space:normal;overflow-wrap:anywhere;line-height:1.5"><strong>${l}.</strong> ${q.options[l]}</button>`).join('')}
          </div>
          <div id="quiz-explanation" style="display:none"></div>`;
        window._quizAnswer = function (chosen) {
            if (answered || finished) return;
            answered = true; answeredCount++;
            const ok = chosen === q.correct; if (ok) score++;
            recordAnswer(src, ok, cfg.disease);
            document.querySelectorAll('#options-wrap button').forEach(b => {
                if (b.dataset.letter === q.correct) b.style.background = 'rgba(52,196,98,0.2)';
                else if (b.dataset.letter === chosen && !ok) b.style.background = 'rgba(240,68,68,0.2)';
                b.style.cursor = 'default'; b.onclick = null;
            });
            const last = cur + 1 >= questions.length, ex = document.getElementById('quiz-explanation');
            ex.style.display = 'block';
            ex.innerHTML = `<div style="background:${ok ? 'rgba(52,196,98,0.1)' : 'rgba(240,68,68,0.1)'};border-radius:8px;padding:14px;font-size:0.84em;line-height:1.6;color:var(--text-color,#eee);margin-bottom:14px"><strong style="color:${ok ? '#34c462' : '#f04444'}">${ok ? '✓ Correct!' : '✗ Incorrect — answer is ' + q.correct}</strong>${ok ? '' : '<span style="color:var(--text-muted-color,#888);font-size:.9em"> · saved to your Mistake Notebook</span>'}<br><br>${q.explanation}</div><button id="quiz-next-btn" onclick="${last ? 'window._quizDone()' : 'window._quizNext()'}" style="${btnCss}">${last ? 'See Results' : 'Next Question →'}</button>`;
        };
        window._quizNext = () => { cur++; showQ(); };
    }
    function done(timeUp) {
        if (finished) return; finished = true; clearInterval(timer);
        const total = answeredCount || 1, pct = Math.round(score / total * 100);
        const stars = pct === 100 ? '★★★' : pct >= 75 ? '★★' : pct >= 50 ? '★' : '';
        const xp = score * (10 + skills.quizInsight * QUIZ_INSIGHT_XP_PER_POINT);
        document.getElementById('quiz-body').innerHTML = `<div style="text-align:center;padding:10px 0">
          <div style="font-size:2.5em;margin-bottom:8px">${stars || '+'}</div>
          <p style="font-family:var(--font-header,serif);color:${accent[0]};font-size:1.4em;margin-bottom:4px">${score}/${answeredCount} Correct</p>
          <p style="color:var(--text-muted-color,#888);font-size:0.9em;margin-bottom:16px">${pct}% · ${timeUp ? "Time's up — " : ''}${pct >= 75 ? 'Solid understanding' : 'Keep reviewing'}${answeredCount < questions.length ? ` · ${questions.length - answeredCount} unanswered` : ''}</p>
          ${xp > 0 ? `<p style="color:${accent[0]};font-weight:700;font-size:1.05em;margin-bottom:16px">+${xp} XP earned</p>` : ''}
          <button id="quiz-close-btn" style="${btnCss};padding:12px 28px;font-size:1em">Done ✓</button></div>`;
        document.getElementById('quiz-close-btn').onclick = () => { close(); renderQuizCenter(); renderPlanner(); renderNextUp(); updateWeakSpotsCount(); };
        if (!answeredCount) { quizInProgress = false; return; }
        if (xp > 0) gainXP(xp);
        // Questions answered in a quiz are real questions: they count toward the question total,
        // Question Blitz / hard-question tasks, monthly question goals, records and achievements.
        // (XP was already given above, so no extra XP here.)
        {
            const n = answeredCount, todayStr = getTodayDateString();
            if (dailyActivityDate.date !== todayStr) {
                dailyActivityDate.date = todayStr;
                dailyActivityFlags = { questionsAnswered: false, topicsStudied: false, reviewDone: false };
            }
            totalQuestions += n;
            recordHeatmapActivity('questions', n);
            if (weeklyStats) weeklyStats.questions = (weeklyStats.questions || 0) + n;
            updateTodayRecordTracking();
            todayRecordTracking.questions = (todayRecordTracking.questions || 0) + n;
            checkPersonalRecords();
            dailyActivityFlags.questionsAnswered = true;
            checkDailyTriple();
            updateTaskProgress(TASK_TYPES.QUESTIONS, n);
            updateTaskProgress(TASK_TYPES.HARD_QUESTIONS, n);
            if (getYearMonthString() === lastMonthlyTasksGeneratedDate) {
                monthlyTaskProgress.questionsAnsweredThisMonthCount = (monthlyTaskProgress.questionsAnsweredThisMonthCount || 0) + n;
                updateActiveMonthlyTasksProgress();
            }
            checkQuestionAchievements();
        }
        if (cfg.kind === 'weak' && answeredCount >= Math.min(3, questions.length)) {
            personalRecords.weakQuizzes = (personalRecords.weakQuizzes || 0) + 1;
            if (personalRecords.weakQuizzes >= 5) checkAchievement('Weak Spot Hunter');
        }
        if (cfg.kind === 'timed' && !timeUp && answeredCount === questions.length) checkAchievement('Timed Block Survivor');
        new Set(questions.map(x => SPEC_OF[x.id]).filter(Boolean)).forEach(sp => {
            const bank = QUIZ_BANK[sp];
            if (bank && bank.length && bank.every(x => questionStats[x.id] && questionStats[x.id].seen > 0)) checkAchievement('Specialty Sweep');
        });
        if (cfg.disease) {
            const { spec, dis } = cfg.disease, key = `${spec}|||${dis}`;
            const h = quizHistory[key] || (quizHistory[key] = { attempts: 0, correct: 0, lastDate: null });
            h.attempts += answeredCount; h.correct += score; h.lastDate = getTodayDateString();
            if (studied[spec] && studied[spec][dis]) studied[spec][dis].confidence = pct >= 75 ? 3 : pct >= 50 ? 2 : 1;
        }
        if (getYearMonthString() === lastMonthlyTasksGeneratedDate) {
            monthlyTaskProgress.quizSessionsThisMonthCount = (monthlyTaskProgress.quizSessionsThisMonthCount || 0) + 1;
            updateActiveMonthlyTasksProgress();
        }
        updateTaskProgress(TASK_TYPES.QUIZ, 1);
        const totalQuizzes = Object.values(quizHistory).reduce((a, v) => a + Math.ceil(v.attempts / 4), 0);
        if (pct === 100 && answeredCount >= 3) checkAchievement('Quiz Ace');
        if (totalQuizzes >= 20) checkAchievement('Quiz Veteran');
        saveProgress(); updateAndSave();
        quizInProgress = false;
    }
    window._quizDone = () => done(false);
    showQ();
}

// ---- entry points ----
function launchQuiz(spec, disease) {
    runQuiz({ title: 'USMLE-Style Quiz', subtitle: `${spec} — <strong style="color:var(--text-color,#eee)">${disease}</strong>`, accent: 'gold',
        questions: getQuizQuestions(spec, 4, { topic: disease }), disease: { spec, dis: disease } });
}

function getWeakSpotTopics() {
    const weak = [];
    for (const [spec, topics] of Object.entries(studied)) {
        for (const [dis, data] of Object.entries(topics)) {
            const hist = quizHistory[`${spec}|||${dis}`];
            if (hist && hist.attempts > 0) {
                const acc = hist.correct / hist.attempts;
                if (acc < 0.6) weak.push({ spec, dis, reason: `${Math.round(acc * 100)}% accuracy` });
            } else if (data.confidence === 1) weak.push({ spec, dis, reason: 'rated 🔴 Shaky' });
        }
    }
    return weak;
}
function updateWeakSpotsCount() {
    const el = document.getElementById('weak-spots-count');
    if (!el) return;
    const n = getWeakSpotTopics().length;
    el.textContent = n > 0 ? `${n} weak topic${n === 1 ? '' : 's'} found` : 'No weak spots yet — keep studying!';
    el.className = 'weak-spots-count ' + (n > 0 ? 'weak-spots-count-warn' : 'weak-spots-count-ok');
}
function launchWeakSpotsQuiz() {
    const weak = getWeakSpotTopics();
    if (!weak.length) { showToast('No weak spots found! Either keep quizzing or study more topics.', 'info', 3500); return; }
    const pick = weak.sort(() => Math.random() - 0.5).slice(0, 8);
    const seen = new Set(); let qs = [];
    for (const w of pick) for (const q of getQuizQuestions(w.spec, 2, { topic: w.dis })) if (!seen.has(q.id)) { seen.add(q.id); qs.push(q); break; }
    runQuiz({ kind: 'weak', title: '🔴 Weak Spots Quiz', subtitle: `Targeting your gaps: <strong style="color:var(--text-color,#eee)">${[...new Set(pick.map(w => w.spec))].join(', ')}</strong>`, accent: 'red', questions: qs.slice(0, 6) });
}
function launchMistakesQuiz() {
    const ids = getMistakes().map(m => m.q.id);
    if (!ids.length) { showToast('Your Mistake Notebook is empty — nice.', 'success', 3000); return; }
    runQuiz({ title: '📓 Mistakes Only', subtitle: 'Answer a missed question correctly twice in a row to clear it from the notebook.', accent: 'blue', questions: getQuizQuestions(null, 10, { ids }) });
}
function launchTimedBlock(spec, n, minutes) {
    let qs;
    if (spec) qs = getQuizQuestions(spec, n);
    else {   // mixed: studied specialties first, otherwise everything
        const specs = Object.keys(studied).filter(s => QUIZ_BANK[s] && Object.keys(studied[s] || {}).length);
        const pool = (specs.length ? specs : Object.keys(QUIZ_BANK)).flatMap(s => QUIZ_BANK[s]);
        qs = rankQuestions(pool).slice(0, n);
    }
    runQuiz({ kind: 'timed', title: '⏱ Timed Block', subtitle: `${qs.length} questions · ${minutes} min${spec ? ' · ' + spec : ' · mixed'}`, accent: 'gold', questions: qs, timeLimit: minutes * 60 });
}

function renderQuizCenter() {
    const root = document.getElementById('quiz-center');
    if (!root) return;
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const mistakes = getMistakes().sort((a, b) => (b.stat.lastDate || '').localeCompare(a.stat.lastDate || ''));
    const st = Object.values(questionStats), seen = st.reduce((a, s) => a + s.seen, 0), right = st.reduce((a, s) => a + s.correct, 0);
    let topics = 0, covered = 0;
    for (const [spec, d] of Object.entries(specialties)) for (const t of d.diseases) { topics++; if (topicQuestionCount(spec, t) >= 1) covered++; }
    const total = Object.values(QUIZ_BANK).reduce((a, v) => a + v.length, 0);
    const keep = document.getElementById('qc-spec') ? document.getElementById('qc-spec').value : '';
    root.innerHTML = `
      <div class="qc-stats"><span><b>${total}</b> questions</span><span><b>${seen}</b> answered${seen ? ' · ' + Math.round(right / seen * 100) + '% correct' : ''}</span><span><b>${covered}</b>/${topics} topics have a tagged question</span></div>
      <div class="qc-actions">
        <select id="qc-spec" aria-label="Specialty"><option value="">Mixed (studied topics)</option>${Object.keys(QUIZ_BANK).sort().map(s => `<option${s === keep ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
        <button id="qc-quick" class="qc-btn">Quick 10</button>
        <button id="qc-timed" class="qc-btn">⏱ Timed block · 20 Q / 30 min</button>
        <button id="qc-mist" class="qc-btn qc-btn-warn"${mistakes.length ? '' : ' disabled'}>📓 Mistakes only (${mistakes.length})</button>
      </div>
      <h3 class="qc-h">Mistake Notebook</h3>
      ${mistakes.length ? `<ul class="qc-list">${mistakes.slice(0, 20).map(m => `<li><details><summary><span class="qc-spec">${esc(m.spec)}</span> ${esc(m.q.q.length > 130 ? m.q.q.slice(0, 130) + '…' : m.q.q)} <em>missed ${m.missed}×</em></summary><p>${esc(m.q.q)}</p><p><b>Answer ${m.q.correct}:</b> ${esc(m.q.options[m.q.correct])}</p><p>${esc(m.q.explanation)}</p></details></li>`).join('')}</ul>${mistakes.length > 20 ? `<p class="section-desc">…and ${mistakes.length - 20} more.</p>` : ''}` : '<p class="section-desc">Nothing here yet. Questions you miss land here until you answer them right twice in a row.</p>'}`;
    const spec = () => document.getElementById('qc-spec').value;
    document.getElementById('qc-quick').onclick = () => { const s = spec(); runQuiz({ title: 'Quick Quiz', subtitle: s || 'Mixed', accent: 'gold', questions: s ? getQuizQuestions(s, 10) : rankQuestions(Object.values(QUIZ_BANK).flat()).slice(0, 10) }); };
    document.getElementById('qc-timed').onclick = () => launchTimedBlock(spec(), 20, 30);
    document.getElementById('qc-mist').onclick = launchMistakesQuiz;
}
window.HO_renderQuizCenter = renderQuizCenter;

// ============================================================
// ===== Analytics + 7-day planner (phase 6) ==================
// ============================================================
const escHtml = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const startOfDay = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };

function specTopics(spec) { return [...(specialties[spec]?.diseases || []), ...(customTopics[spec] || [])]; }
function unlockedSpecs() { return Object.keys(specialties).filter(s => level >= specialties[s].requiredLevel); }
function specQuizAcc(spec) {
    let a = 0, c = 0;
    for (const [k, v] of Object.entries(quizHistory)) if (k.startsWith(spec + '|||')) { a += v.attempts || 0; c += v.correct || 0; }
    return a ? { attempts: a, acc: c / a } : null;
}
function reviewForecast(days = 7) {          // index 0 = today (includes everything overdue)
    const out = new Array(days).fill(0), t0 = startOfDay(new Date()).getTime();
    for (const topics of Object.values(studied)) for (const r of Object.values(topics)) {
        if (!r.nextReview) continue;
        const i = Math.max(0, Math.floor((r.nextReview - t0) / MS_PER_DAY));
        if (i < days) out[i]++;
    }
    return out;
}

function renderAnalytics() {
    const root = document.getElementById('analytics-body'); if (!root) return;
    const specs = unlockedSpecs();
    let total = 0, done = 0;
    const rows = specs.map(s => {
        const all = specTopics(s), n = all.length, d = all.filter(t => studied[s] && studied[s][t]).length;
        total += n; done += d; const q = specQuizAcc(s);
        return { s, n, d, q };
    });
    let att = 0, cor = 0; Object.values(quizHistory).forEach(v => { att += v.attempts || 0; cor += v.correct || 0; });
    const today = startOfDay(new Date()), days = [];
    for (let i = 13; i >= 0; i--) { const d = new Date(today); d.setDate(d.getDate() - i); const e = studyHeatmap[dayKey(d)] || {}; days.push({ d, topics: e.topics || 0, reviews: e.reviews || 0, questions: e.questions || 0, focus: e.focus || 0, anki: e.anki || 0 }); }
    const act = days.map(x => x.topics + x.reviews), maxAct = Math.max(1, ...act), activeDays = days.filter(x => x.topics + x.reviews + x.questions + x.focus + x.anki > 0).length;
    const fc = reviewForecast(7), maxFc = Math.max(1, ...fc);
    const dueNow = fc[0];
    const weakest = rows.filter(r => r.q && r.q.attempts >= 4).sort((a, b) => a.q.acc - b.q.acc)[0];
    const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
    root.innerHTML = `
      <div class="an-cards">
        <div class="an-card"><b>${done}</b><span>of ${total} topics studied (${pct(done, total)}%)</span></div>
        <div class="an-card"><b>${att ? pct(cor, att) + '%' : '–'}</b><span>quiz accuracy${att ? ' · ' + att + ' answers' : ''}</span></div>
        <div class="an-card"><b>${activeDays}/14</b><span>active days in the last 14 · streak ${dailyStreak || 0}</span></div>
        <div class="an-card"><b>${dueNow}</b><span>reviews due today</span></div>
      </div>
      ${weakest ? `<p class="an-note">Weakest specialty by quiz accuracy: <b>${escHtml(weakest.s)}</b> (${Math.round(weakest.q.acc * 100)}%). Practise it from the Quiz Center.</p>` : ''}
      <div class="an-grid">
        <div><h3 class="qc-h">Recent activity</h3>
          <div class="an-bars" role="img" aria-label="Topics and reviews per day, last 14 days">${days.map((x, i) => `<div class="an-bar-col" title="${x.d.toLocaleDateString()}: ${x.topics} topics, ${x.reviews} reviews, ${x.questions} questions added"><div class="an-bar" style="height:${Math.round(act[i] / maxAct * 80)}%"></div><small>${x.d.getDate()}</small></div>`).join('')}</div>
          <p class="section-desc">Topics studied + reviews done per day, last two weeks.</p></div>
        <div><h3 class="qc-h">Reviews due this week</h3>
          <div class="an-bars" role="img" aria-label="Reviews due per day">${fc.map((v, i) => { const d = new Date(today); d.setDate(d.getDate() + i); return `<div class="an-bar-col" title="${v} due"><span class="an-val">${v}</span><div class="an-bar an-bar-fc" style="height:${Math.round(v / maxFc * 80)}%"></div><small>${i ? d.toLocaleDateString(undefined, { weekday: 'short' }) : 'Today'}</small></div>`; }).join('')}</div>
          <p class="section-desc">Today includes anything overdue.</p></div>
      </div>
      <h3 class="qc-h">By specialty</h3>
      <div class="an-table">${rows.map(r => `<div class="an-row"><span class="an-name">${escHtml(r.s)}</span><span class="an-meter" title="${r.d} of ${r.n} topics"><i style="width:${pct(r.d, r.n)}%"></i></span><span class="an-num">${r.d}/${r.n}</span><span class="an-acc ${r.q ? (r.q.acc >= 0.75 ? 'ok' : r.q.acc >= 0.5 ? 'mid' : 'low') : ''}">${r.q ? Math.round(r.q.acc * 100) + '%' : '–'}</span></div>`).join('')}</div>`;
}

// ---- 7-day planner ----
function buildPlan() {
    const now = new Date(), today = startOfDay(now);
    const specs = unlockedSpecs();
    const unstudied = s => specTopics(s).filter(t => !(studied[s] && studied[s][t]));
    const remaining = specs.reduce((a, s) => a + unstudied(s).length, 0);
    let daysLeft = null;
    if (examDate) { daysLeft = Math.ceil((startOfDay(new Date(examDate)) - today) / MS_PER_DAY); }
    const recent = []; for (let i = 1; i <= 14; i++) { const d = new Date(today); d.setDate(d.getDate() - i); recent.push((studyHeatmap[dayKey(d)] || {}).topics || 0); }
    const avg = recent.reduce((a, b) => a + b, 0) / 14;
    let pace = Math.max(2, Math.round(avg));                           // default: a bit above recent habit
    let needed = null;
    if (daysLeft && daysLeft > 0) { needed = Math.ceil(remaining / daysLeft); pace = Math.min(12, Math.max(needed, 1)); }
    // topic queue: finish specialties you've started first (most complete first), then the rest in unlock order
    const progress = s => { const n = specTopics(s).length; return n ? (n - unstudied(s).length) / n : 0; };
    const started = specs.filter(s => progress(s) > 0 && progress(s) < 1).sort((a, b) => progress(b) - progress(a));
    const queue = [...started, ...specs.filter(s => progress(s) === 0)].flatMap(s => unstudied(s).map(t => ({ s, t })));
    // quiz focus: weakest accuracy first, then studied-but-never-quizzed
    const quizSpecs = specs.filter(s => QUIZ_BANK[s] && studied[s] && Object.keys(studied[s]).length)
        .sort((a, b) => ((specQuizAcc(a) ? specQuizAcc(a).acc : 0.55) - (specQuizAcc(b) ? specQuizAcc(b).acc : 0.55)) || ((specQuizAcc(a) ? specQuizAcc(a).attempts : 0) - (specQuizAcc(b) ? specQuizAcc(b).attempts : 0)));
    const fc = reviewForecast(7), mistakes = getMistakes().length, plan = [];
    let qi = 0;
    for (let i = 0; i < 7; i++) {
        const date = new Date(today); date.setDate(date.getDate() + i);
        if (daysLeft !== null && daysLeft - i < 0) break;
        const topics = queue.slice(qi, qi + pace); qi += pace;
        plan.push({ date, i, reviews: fc[i], topics, quiz: quizSpecs.length ? quizSpecs[i % quizSpecs.length] : null, mistakes: i % 2 === 0 && mistakes > 0 });
    }
    return { plan, pace, needed, daysLeft, remaining, avg, examName };
}

function trackPlanDay(P) {
    const k = dayKey(new Date()), t = (studyHeatmap[k] || {}).topics || 0;
    if (!(P.pace > 0 && t >= P.pace)) return;
    const a = personalRecords.planDays || (personalRecords.planDays = []);
    if (a.includes(k)) return;
    a.push(k); if (a.length > 400) a.shift();
    if (a.length >= 7) checkAchievement('Planner Keeper');
    saveProgress();
}
function trackNextUp() {
    const k = dayKey(new Date()), a = personalRecords.nextUpDays || (personalRecords.nextUpDays = []);
    if (!a.includes(k)) { a.push(k); if (a.length > 60) a.shift(); saveProgress(); }
    let n = 0; const d = new Date(); while (a.includes(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
    if (n >= 7) checkAchievement('Plan Follower');
}
function renderPlanner() {
    const root = document.getElementById('planner-body'); if (!root) return;
    const P = buildPlan(); trackPlanDay(P);
    const t = (todayHm => todayHm)(studyHeatmap[dayKey(new Date())] || {});
    let head;
    if (!examDate) head = `Pace: <b>${P.pace}</b> new topics/day (based on your last 2 weeks). Set an exam date in Settings → Study to plan to a deadline.`;
    else if (P.daysLeft <= 0) head = `🎓 Exam day. Review only — good luck.`;
    else head = `<b>${escHtml(examName || 'Exam')}</b> in <b>${P.daysLeft}</b> days · <b>${P.remaining}</b> topics left in your unlocked specialties → <b>${P.needed}</b>/day needed${P.needed > 12 ? ' <span class="an-warn">(more than 12/day — consider prioritising)</span>' : ''}.`;
    root.innerHTML = `<p class="an-note">${head}</p>
      <div class="plan-days">${P.plan.map(d => `<div class="plan-day${d.i === 0 ? ' plan-today' : ''}">
        <div class="plan-date"><b>${d.i === 0 ? 'Today' : d.date.toLocaleDateString(undefined, { weekday: 'short' })}</b><small>${d.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</small></div>
        <div class="plan-line"><span>🔄 Reviews</span><b>${d.reviews}</b></div>
        <div class="plan-line plan-topics"><span>📚 New</span><div>${d.topics.length ? d.topics.slice(0, 6).map(x => `<em title="${escHtml(x.s)}">${escHtml(x.t.split(':')[0])}</em>`).join('') + (d.topics.length > 6 ? `<i>+ ${d.topics.length - 6} more</i>` : '') : '<i>nothing left</i>'}</div></div>
        <div class="plan-line"><span>🧪 Quiz</span><div>${d.quiz ? escHtml(d.quiz) : '<i>study a topic first</i>'}${d.mistakes ? '<br><small>+ mistakes</small>' : ''}</div></div>
        ${d.i === 0 ? `<div class="plan-actions">${d.quiz ? '<button class="qc-btn" id="plan-quiz">Start quiz</button>' : ''}${d.mistakes ? '<button class="qc-btn qc-btn-warn" id="plan-mist">Mistakes</button>' : ''}</div>` : ''}
      </div>`).join('')}</div>
      <p class="section-desc">Today so far: ${(t.topics || 0)} new topics, ${(t.reviews || 0)} reviews. The plan updates itself as you study.</p>`;
    const q = document.getElementById('plan-quiz'); if (q) q.onclick = () => { const s = P.plan[0].quiz; runQuiz({ title: 'Planned Quiz', subtitle: s, accent: 'gold', questions: getQuizQuestions(s, 10) }); };
    const m = document.getElementById('plan-mist'); if (m) m.onclick = launchMistakesQuiz;
}
window.HO_renderAnalytics = renderAnalytics;
window.HO_renderPlanner = renderPlanner;

// ============================================================
// ===== Study flow (phase 7): Next up, first-run guide, shortcuts
// ============================================================
function nextAction() {
    const showView = v => window.HO_showView && window.HO_showView(v);
    const due = getSortedReviewItems().length;
    if (due) return { icon: '🔄', title: `${due} review${due === 1 ? '' : 's'} due`, text: 'Clear these first — this is what keeps old topics from fading.', label: 'Start reviewing', run() { showView('study'); const r = document.getElementById('reviews-section'); r && r.scrollIntoView({ behavior: 'smooth' }); } };
    const P = buildPlan(), today = P.plan[0], done = (studyHeatmap[dayKey(new Date())] || {}).topics || 0;
    const t = today && today.topics[0];
    if (t && done < P.pace) {
        const name = t.t.split(':')[0];
        return { icon: '📚', title: `Study ${name}`, text: `${t.s} · ${done} of ${P.pace} new topics today`, label: 'Open topic', run() {
            showView('study');
            const box = document.getElementById('specialtySearchInput');
            if (box) { box.value = name; renderSpecialties(name); }
            const s = document.getElementById('specialties-section'); s && s.scrollIntoView({ behavior: 'smooth' });
        } };
    }
    const miss = getMistakes().length;
    if (miss) return { icon: '📓', title: `${miss} question${miss === 1 ? '' : 's'} in your Mistake Notebook`, text: 'Answer each correctly twice in a row to clear it.', label: 'Practise mistakes', run: launchMistakesQuiz };
    if (today && today.quiz) return { icon: '🧪', title: `Quiz: ${today.quiz}`, text: 'Your weakest specialty by quiz accuracy.', label: 'Start 10 questions', run() { runQuiz({ title: 'Planned Quiz', subtitle: today.quiz, accent: 'gold', questions: getQuizQuestions(today.quiz, 10) }); } };
    return { icon: '✅', title: "You're caught up", text: 'Nothing due and today’s plan is done. Add custom topics, or rest.', label: null, run: null };
}
let currentNext = null;
function renderNextUp() {
    const root = document.getElementById('nextup-body'); if (!root) return;
    currentNext = nextAction();
    const n = currentNext;
    root.innerHTML = `<div class="nu-card"><span class="nu-icon">${n.icon}</span><div class="nu-text"><b>${escHtml(n.title)}</b><small>${escHtml(n.text)}</small></div>${n.label ? `<button id="nu-go" class="qc-btn nu-go">${escHtml(n.label)} →</button>` : ''}</div>`;
    const b = document.getElementById('nu-go'); if (b) b.onclick = () => { trackNextUp(); n.run(); };
}
window.HO_renderNextUp = renderNextUp;
// tell the desktop shell how many reviews are due (tray tooltip + native reminders)
function reportDesktopStatus() { try { if (window.desktop && window.desktop.reportStatus) window.desktop.reportStatus({ due: getSortedReviewItems().length, mistakes: getMistakes().length }); } catch (e) { } }
if (window.desktop && window.desktop.reportStatus) { setInterval(reportDesktopStatus, 30000); setTimeout(reportDesktopStatus, 3000); }

function hoOverlay(id, html) {
    document.getElementById(id)?.remove();
    const o = document.createElement('div'); o.id = id; o.className = 'ho-overlay'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true');
    o.innerHTML = `<div class="ho-panel">${html}</div>`;
    o.addEventListener('click', e => { if (e.target === o) o.remove(); });
    document.body.appendChild(o); return o;
}
const GUIDE = [
    ['Welcome to Healer’s Odyssey', 'Study medicine, earn XP, level up and unlock new specialties. This quick tour takes under a minute.'],
    ['1 · Study topics', 'Open <b>Study</b>, expand a specialty and tick a topic when you have studied it. You earn XP and its first review is scheduled automatically. Add a note with ✏️ if you like.'],
    ['2 · Quiz yourself', 'Studied topics get a quiz button. <b>Quiz Center</b> has quick quizzes, timed blocks and your <b>Mistake Notebook</b> — missed questions come back until you get them right twice. A wrong answer also brings that topic’s review forward.'],
    ['3 · Follow the plan', 'The <b>Weekly Plan</b> paces your topics to your exam date (set it in Settings → Study). On <b>Today</b>, the <b>Next up</b> card always tells you the one thing to do now.'],
    ['4 · Your data is safe', 'Progress saves to <b>Documents\\HealersOdyssey</b> with automatic backups (Settings → Backup). Cloud sync and Anki are in Settings → Sync. Press <b>?</b> any time for keyboard shortcuts.']
];
function showGuide(step = 0) {
    const g = GUIDE[step], last = step === GUIDE.length - 1;
    const o = hoOverlay('ho-guide', `<h3>${g[0]}</h3><p>${g[1]}</p><div class="ho-dots">${GUIDE.map((_, i) => `<i class="${i === step ? 'on' : ''}"></i>`).join('')}</div>
      <div class="ho-actions"><button class="qc-btn" id="g-skip">${last ? '' : 'Skip'}</button><span style="flex:1"></span>${step ? '<button class="qc-btn" id="g-back">← Back</button>' : ''}<button class="qc-btn nu-go" id="g-next">${last ? 'Start studying' : 'Next →'}</button></div>`);
    const end = () => { try { localStorage.setItem('ho_guide_done', '1'); } catch (e) { } o.remove(); };
    o.querySelector('#g-skip').onclick = end; if (!last) o.querySelector('#g-skip').style.visibility = 'visible'; else o.querySelector('#g-skip').style.display = 'none';
    o.querySelector('#g-next').onclick = () => last ? end() : showGuide(step + 1);
    const bk = o.querySelector('#g-back'); if (bk) bk.onclick = () => showGuide(step - 1);
    o.addEventListener('click', e => { if (e.target === o) end(); });
}
function showHelp() {
    const rows = [['1 – 6', 'Today / Study / Progress / Challenges / Goals / Settings'], ['N', 'Do the “Next up” action'], ['?', 'This help'], ['Esc', 'Close a dialog or quiz'], ['A B C D', 'Answer a quiz question'], ['Enter', 'Next question / finish quiz']];
    const o = hoOverlay('ho-help', `<h3>Keyboard shortcuts</h3><table class="ho-keys">${rows.map(r => `<tr><td><kbd>${r[0]}</kbd></td><td>${r[1]}</td></tr>`).join('')}</table>
      <div class="ho-actions"><button class="qc-btn" id="h-guide">Show the welcome guide</button><span style="flex:1"></span><button class="qc-btn nu-go" id="h-close">Close</button></div>`);
    o.querySelector('#h-close').onclick = () => o.remove();
    o.querySelector('#h-guide').onclick = () => { o.remove(); showGuide(0); };
}
window.HO_showHelp = showHelp;
document.getElementById('helpBtn')?.addEventListener('click', showHelp);
document.addEventListener('keydown', (e) => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.ctrlKey || e.metaKey || e.altKey) return;
    const ov = document.querySelector('.ho-overlay');
    if (e.key === 'Escape' && ov) { e.preventDefault(); ov.id === 'ho-guide' ? (() => { try { localStorage.setItem('ho_guide_done', '1'); } catch (x) { } ov.remove(); })() : ov.remove(); return; }
    if (quizInProgress) {                                  // Enter = next question / finish
        if (e.key === 'Enter') { const b = document.getElementById('quiz-next-btn') || document.getElementById('quiz-close-btn'); if (b) { e.preventDefault(); b.click(); } }
        return;
    }
    if (ov || document.querySelector('.quiz-modal') || document.querySelector('.modal.is-open')) return;
    const views = { 1: 'today', 2: 'study', 3: 'progress', 4: 'challenges', 5: 'goals', 6: 'settings' };
    if (views[e.key] && window.HO_showView) { window.HO_showView(views[e.key]); return; }
    if (e.key === '?') { e.preventDefault(); showHelp(); }
    else if ((e.key === 'n' || e.key === 'N') && currentNext && currentNext.run) { e.preventDefault(); currentNext.run(); }
});
setTimeout(() => {
    let done = false; try { done = localStorage.getItem('ho_guide_done') === '1'; } catch (e) { }
    const fresh = xp === 0 && totalQuestions === 0 && !Object.keys(studied).length;
    if (!done && fresh) showGuide(0); else if (!done) { try { localStorage.setItem('ho_guide_done', '1'); } catch (e) { } }   // existing players skip it
    renderNextUp();
}, 900);

    // ============================================================
    // ===== FEATURE: Browser Notifications =====================
    // ============================================================
    async function requestNotificationPermission() {
        if (!('Notification' in window)) {
            showToast('Browser notifications not supported.', 'warning'); return false;
        }
        if (Notification.permission === 'granted') return true;
        const perm = await Notification.requestPermission();
        return perm === 'granted';
    }
    function sendReviewReminder() {
        const count = getSortedReviewItems().length;
        if (count === 0 || Notification.permission !== 'granted') return;
        new Notification(`Healer's Odyssey — ${count} review${count !== 1 ? 's' : ''} due`, {
            body: `You have ${count} topic${count !== 1 ? 's' : ''} waiting for review. Keep your streak alive! 🔥`,
            icon: 'https://i.imgur.com/KaLxLtB.png',
            badge: 'https://i.imgur.com/KaLxLtB.png',
        });
    }
    function scheduleNotificationCheck() {
        // Check every hour if there are reviews due
        setInterval(() => {
            if (document.hidden && Notification.permission === 'granted') sendReviewReminder();
        }, 60 * 60 * 1000);
        // Also check on visibility change (when user returns to browser)
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden && Notification.permission === 'granted') {
                const count = getSortedReviewItems().length;
                if (count > 0) showToast(`📋 ${count} review${count !== 1 ? 's' : ''} due — check the Reviews section!`, 'warning', 5000);
            }
        });
    }
    function updateNotificationSettingsUI() {
        const btn = document.getElementById('enableNotificationsBtn');
        const status = document.getElementById('notification-status');
        if (!btn || !status) return;
        if (!('Notification' in window)) {
            btn.disabled = true; status.textContent = 'Not supported in this browser.'; return;
        }
        if (Notification.permission === 'granted') {
            btn.textContent = '🔔 Notifications On'; btn.disabled = true;
            status.textContent = '✅ You\'ll be notified when reviews are due.'; status.style.color = 'var(--success)';
        } else if (Notification.permission === 'denied') {
            btn.textContent = '🔕 Blocked'; btn.disabled = true;
            status.textContent = '❌ Blocked — enable in browser settings.'; status.style.color = 'var(--error)';
        } else {
            btn.textContent = '🔔 Enable Reminders'; btn.disabled = false;
            status.textContent = 'Get notified when reviews are due.'; status.style.color = '';
        }
    }

    // ============================================================
    // ===== FEATURE: Custom Topics ==============================
    // ============================================================
    function openAddCustomTopicModal(specName) {
        if (!specialties[specName] || level < specialties[specName].requiredLevel) {
            showToast('Unlock this specialty first.', 'warning'); return;
        }
        const modal = document.createElement('div');
        modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.8);z-index:4000;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(4px)';
        modal.innerHTML = `
          <div style="background:var(--bg-card);border:1px solid var(--border-gold);border-radius:14px;padding:28px;max-width:460px;width:94%;box-shadow:0 8px 32px rgba(0,0,0,0.5)">
            <h3 style="font-family:var(--font-header);color:var(--gold);margin-bottom:4px">➕ Add Custom Topic</h3>
            <p style="color:var(--text-muted);font-size:0.85em;margin-bottom:16px">${specialties[specName].icon} ${specName}</p>
            <input type="text" id="custom-topic-input" placeholder="e.g. My Mnemonic for Cushing's..." maxlength="120"
              style="width:100%;padding:10px 14px;background:var(--bg-raised);color:var(--text);border:1px solid var(--border);border-radius:8px;font-size:0.95em;margin-bottom:14px;box-sizing:border-box">
            <div id="custom-topic-list" style="max-height:160px;overflow-y:auto;margin-bottom:14px"></div>
            <div style="display:flex;gap:8px;justify-content:flex-end">
              <button onclick="this.closest('[style*=fixed]').remove()" style="background:var(--bg-raised);color:var(--text-muted);border:1px solid var(--border)">Close</button>
              <button id="add-custom-topic-btn" style="background:linear-gradient(135deg,var(--gold-deep),var(--gold));color:#111;font-weight:700">Add Topic</button>
            </div>
          </div>`;
        document.body.appendChild(modal);

        const renderList = () => {
            const listEl = modal.querySelector('#custom-topic-list');
            const topics = customTopics[specName] || [];
            if (topics.length === 0) { listEl.innerHTML = '<p style="color:var(--text-faint);font-size:0.84em;text-align:center;padding:8px">No custom topics yet</p>'; return; }
            listEl.innerHTML = topics.map((t,i) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:7px 10px;background:var(--bg-raised);border-radius:7px;margin-bottom:6px;font-size:0.86em">
                <span style="color:var(--text)">📌 ${t}</span>
                <button data-i="${i}" class="del-custom" style="background:none;border:none;color:var(--error);cursor:pointer;padding:2px 6px;font-size:0.9em;margin:0">✕</button>
              </div>`).join('');
            listEl.querySelectorAll('.del-custom').forEach(btn => {
                btn.onclick = () => {
                    customTopics[specName].splice(parseInt(btn.dataset.i), 1);
                    if (customTopics[specName].length === 0) delete customTopics[specName];
                    saveProgress();
                    renderSpecialties(specialtySearchInputEl?.value || '');
                    renderList();
                };
            });
        };
        renderList();

        const addBtn = modal.querySelector('#add-custom-topic-btn');
        const input  = modal.querySelector('#custom-topic-input');
        input.focus();
        const doAdd = () => {
            const val = input.value.trim();
            if (!val) { showToast('Enter a topic name.', 'warning'); return; }
            if (!customTopics[specName]) customTopics[specName] = [];
            if (customTopics[specName].includes(val)) { showToast('Topic already exists.', 'warning'); return; }
            customTopics[specName].push(val);
            input.value = '';
            saveProgress();
            checkAchievement('Curator');
            renderSpecialties(specialtySearchInputEl?.value || '');
            renderList();
            showToast(`📌 "${val}" added to ${specName}!`, 'success', 2000);
        };
        addBtn.onclick = doAdd;
        input.onkeydown = e => { if (e.key === 'Enter') doAdd(); };
    }

    // ============================================================
    // ===== FEATURE: AnkiConnect Integration ====================
    // ============================================================
    let ankiSyncIntervalId = null;
    let lastAnkiSyncDate = null;
    const ANKI_URL = 'http://localhost:8765';

    async function ankiRequest(action, params = {}) {
        const resp = await fetch(ANKI_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action, version: 6, params })
        });
        if (!resp.ok) throw new Error(`AnkiConnect HTTP ${resp.status}`);
        const data = await resp.json();
        if (data.error) throw new Error(data.error);
        return data.result;
    }

    async function testAnkiConnection() {
        const btn = document.getElementById('ankiTestBtn');
        const status = document.getElementById('anki-status');
        const syncBtn = document.getElementById('ankiSyncBtn');
        if (btn) { btn.disabled = true; btn.textContent = '⏳ Testing...'; }
        try {
            const version = await ankiRequest('version');
            if (status) { status.textContent = `✅ Connected! AnkiConnect v${version}`; status.style.color = 'var(--success)'; }
            if (syncBtn) syncBtn.disabled = false;
            if (btn) { btn.textContent = '✅ Connected'; btn.disabled = false; }
            scheduleAnkiSync();
            showToast('📇 Anki connected! Reviews will sync automatically.', 'success', 4000);
            checkAchievement('Anki Bridge');
        } catch (e) {
            const isCors = e.message.includes('fetch') || e.message.includes('NetworkError') || e.message.includes('Failed');
            const corsHint = isCors
                ? `<br><br><strong>Most likely cause: CORS not configured.</strong><br>
                   In Anki → Tools → Add-ons → AnkiConnect → Config, add this site's origin to <code>webCorsOriginList</code>:<br>
                   <code style="font-size:0.85em;word-break:break-all">"${location.origin}"</code><br>
                   Then restart Anki and try again.`
                : '';
            if (status) {
                status.innerHTML = `❌ Cannot connect — ${isCors ? 'CORS blocked' : e.message}${corsHint}`;
                status.style.color = 'var(--error)';
            }
            if (btn) { btn.textContent = '🔌 Test Connection'; btn.disabled = false; }
            if (syncBtn) syncBtn.disabled = true;
        }
    }

    async function syncAnkiReviews() {
        const status = document.getElementById('anki-status');
        const today = getTodayDateString();
        try {
            const reviewCount = await ankiRequest('getNumCardsReviewedToday');
            if (typeof reviewCount !== 'number') throw new Error('Unexpected response');

            // Anki's "today" rolls over at its own hour (default 4 AM), not at midnight, so the
            // baseline is reset only when Anki's own counter drops (a new Anki day started).
            let lastCount = parseInt(localStorage.getItem('ankiLastSyncCount') || '0');
            if (reviewCount < lastCount) lastCount = 0;
            localStorage.setItem('ankiLastSyncDate', today);
            const newCards   = Math.max(0, reviewCount - lastCount);

            if (newCards > 0) {
                // Anki cards are real questions (they count toward totals, tasks and achievements,
                // added on top of whatever you logged by hand), but earn far less XP than UWorld-style
                // questions. ankiCards is a separate tally so you can still see how many came from Anki.
                const todayStr = getTodayDateString();
                if (dailyActivityDate.date !== todayStr) {
                    dailyActivityDate.date = todayStr;
                    dailyActivityFlags = { questionsAnswered: false, topicsStudied: false, reviewDone: false };
                }
                const totalXP = gainXP(newCards * XP_PER_ANKI_CARD);
                totalQuestions += newCards;
                ankiCards += newCards;
                recordHeatmapActivity('questions', newCards);
                recordHeatmapActivity('anki', newCards);
                if (weeklyStats) weeklyStats.questions = (weeklyStats.questions || 0) + newCards;
                updateTodayRecordTracking();
                todayRecordTracking.questions = (todayRecordTracking.questions || 0) + newCards;
                checkPersonalRecords();
                dailyActivityFlags.questionsAnswered = true;
                checkDailyTriple();
                const beforeTasks = dailyTasks.map(t => ({ prog: t.progress, done: t.completed }));
                updateTaskProgress(TASK_TYPES.QUESTIONS, newCards);
                updateTaskProgress(TASK_TYPES.HARD_QUESTIONS, newCards);
                const updatedTasks = dailyTasks.filter((t, i) => t.progress > beforeTasks[i].prog || (t.completed && !beforeTasks[i].done));
                const taskSummary = updatedTasks.length ? ` · updated: ${updatedTasks.map(t => t.name || t.type).join(', ')}` : '';
                if (getYearMonthString() === lastMonthlyTasksGeneratedDate) {
                    monthlyTaskProgress.questionsAnsweredThisMonthCount = (monthlyTaskProgress.questionsAnsweredThisMonthCount || 0) + newCards;
                    updateActiveMonthlyTasksProgress();
                }
                checkQuestionAchievements();
                localStorage.setItem('ankiLastSyncCount', reviewCount.toString());
                addQuest(`📇 Anki: +${newCards} questions (+${totalXP} XP)${taskSummary}`);
                updateAndSave();

                if (status) {
                    status.textContent = `✅ Synced ${new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})} — +${newCards} questions, +${totalXP} XP${taskSummary} · ${ankiCards.toLocaleString()} from Anki in total`;
                    status.style.color = 'var(--success)';
                }
                showToast(`📇 +${newCards} Anki questions → +${totalXP} XP${updatedTasks.length ? ' · tasks updated!' : ''}`, 'success', 3500);
            } else {
                if (status) {
                    status.textContent = `✅ Up to date — ${reviewCount} cards done today`;
                    status.style.color = 'var(--text-muted)';
                }
            }
            lastAnkiSyncDate = today;
        } catch (e) {
            if (status) {
                status.textContent = `⚠️ Sync failed — is Anki still open? (${e.message})`;
                status.style.color = 'var(--warning)';
            }
        }
    }

    function scheduleAnkiSync() {
        if (ankiSyncIntervalId) clearInterval(ankiSyncIntervalId);
        const sel = document.getElementById('ankiSyncInterval');
        const minutes = parseInt(sel?.value || '0');
        if (minutes > 0) {
            ankiSyncIntervalId = setInterval(syncAnkiReviews, minutes * 60 * 1000);
        }
    }


    // ============================================================
    // ===== FEATURE: Cloud Sync (JSONBin.io) ====================
    // ============================================================
    function loadCloudCredentials() {
        try {
            const stored = localStorage.getItem(CLOUD_SAVE_KEY);
            if (stored) {
                const c = JSON.parse(stored);
                cloudApiKey = c.apiKey || '';
                cloudBinId  = c.binId  || '';
            }
        } catch(e) {}
    }
    function saveCloudCredentials() {
        localStorage.setItem(CLOUD_SAVE_KEY, JSON.stringify({ apiKey: cloudApiKey, binId: cloudBinId }));
    }
    function updateCloudUI() {
        const apiInput   = document.getElementById('cloudApiKeyInput');
        const saveBtnEl  = document.getElementById('cloudSaveBtn');
        const loadBtnEl  = document.getElementById('cloudLoadBtn');
        const setupBtnEl = document.getElementById('cloudSetupBtn');
        const binRow     = document.getElementById('cloud-bin-row');
        const binDisplay = document.getElementById('cloudBinIdDisplay');
        if (apiInput && cloudApiKey) apiInput.value = cloudApiKey;
        const connected = !!(cloudApiKey && cloudBinId);
        if (saveBtnEl) saveBtnEl.disabled = !connected;
        if (loadBtnEl) loadBtnEl.disabled = !connected;
        if (binRow)    binRow.style.display = cloudBinId ? 'flex' : 'none';
        if (binDisplay) binDisplay.textContent = cloudBinId || '—';
        if (setupBtnEl) setupBtnEl.textContent = connected ? '🔄 Reconnect' : '🔑 Connect';
    }
    function setCloudStatus(msg, isError = false) {
        const el = document.getElementById('cloud-sync-status');
        if (!el) return;
        el.textContent = msg;
        el.className = 'cloud-sync-status ' + (isError ? 'cloud-error' : 'cloud-ok');
        if (msg) setTimeout(() => { if (el.textContent === msg) el.textContent = ''; }, 6000);
    }
    async function handleCloudSetup() {
        const apiInput = document.getElementById('cloudApiKeyInput');
        const key = (apiInput?.value || '').trim();
        if (!key) { setCloudStatus('⚠️ Please paste your JSONBin Master Key first.', true); return; }
        cloudApiKey = key;
        setCloudStatus('⏳ Connecting...');
        const setupBtn = document.getElementById('cloudSetupBtn');
        if (setupBtn) setupBtn.disabled = true;
        // If we already have a bin ID, verify it; otherwise prompt for or create one
        if (cloudBinId) {
            const ok = await verifyBin();
            if (setupBtn) setupBtn.disabled = false;
            if (ok) { saveCloudCredentials(); updateCloudUI(); setCloudStatus('✅ Connected to existing save!'); }
            else { cloudBinId = ''; await createOrLinkBin(setupBtn); }
        } else {
            await createOrLinkBin(setupBtn);
        }
    }

    // In-app text prompt (window.prompt() is not available inside the desktop app)
    function askText(message, opts = {}) {
        return new Promise((resolve) => {
            const overlay = document.createElement('div');
            overlay.style.cssText = 'position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.62);padding:16px';
            const box = document.createElement('div');
            box.style.cssText = 'background:var(--bg-2,#1a1d22);color:var(--text,#e8e8ea);border:1px solid var(--border-gold,rgba(244,196,48,.3));border-radius:14px;max-width:480px;width:100%;padding:22px;box-shadow:0 12px 44px rgba(0,0,0,.55);font-family:inherit';
            const h = document.createElement('div');
            h.textContent = opts.title || 'Healer\'s Odyssey';
            h.style.cssText = 'font-family:Cinzel,serif;color:var(--gold,#f4c430);font-size:1.15em;margin-bottom:10px';
            const p = document.createElement('div');
            p.textContent = message;
            p.style.cssText = 'white-space:pre-line;line-height:1.5;font-size:.93em;margin-bottom:14px;color:var(--text-2,#b8bcc6)';
            const input = document.createElement('input');
            input.type = 'text'; input.value = opts.value || ''; input.placeholder = opts.placeholder || '';
            input.style.cssText = 'width:100%;box-sizing:border-box;padding:10px 12px;border-radius:8px;border:1px solid var(--border,#333);background:var(--bg,#0e1014);color:inherit;font-size:1em;margin-bottom:16px';
            const row = document.createElement('div');
            row.style.cssText = 'display:flex;gap:8px;justify-content:flex-end';
            const cancel = document.createElement('button'); cancel.textContent = opts.cancelLabel || 'Cancel';
            const ok = document.createElement('button'); ok.textContent = opts.okLabel || 'OK';
            ok.style.cssText = 'background:var(--gold,#f4c430);color:#111;font-weight:700';
            row.append(cancel, ok); box.append(h, p, input, row); overlay.append(box); document.body.append(overlay);
            const done = (v) => { overlay.remove(); document.removeEventListener('keydown', onKey, true); resolve(v); };
            const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); done(null); } else if (e.key === 'Enter') { e.preventDefault(); done(input.value); } };
            document.addEventListener('keydown', onKey, true);
            ok.addEventListener('click', () => done(input.value));
            cancel.addEventListener('click', () => done(null));
            setTimeout(() => input.focus(), 30);
        });
    }

    async function createOrLinkBin(setupBtn) {
        // Ask user if they have an existing Bin ID or want a new one
        const existingId = await askText(
            'Do you have an existing Bin ID from another device?\n\n' +
            'If YES → paste it here and click OK.\n' +
            'If NO  → leave it blank and click OK to create a new save slot.',
            { title: '☁️ Cloud Sync', placeholder: 'Paste Bin ID (or leave blank)' }
        );
        if (existingId === null) { if (setupBtn) setupBtn.disabled = false; setCloudStatus(''); return; }
        if (existingId.trim()) {
            cloudBinId = existingId.trim();
            const ok = await verifyBin();
            if (setupBtn) setupBtn.disabled = false;
            if (ok) { saveCloudCredentials(); updateCloudUI(); setCloudStatus('✅ Linked to existing save! Click "Load from Cloud" to sync.'); }
            else { cloudBinId = ''; setCloudStatus('❌ Bin ID not found or wrong API key. Check and try again.', true); updateCloudUI(); }
        } else {
            // Create a new bin
            try {
                const saveData = localStorage.getItem(SAVE_KEY) || '{}';
                const resp = await fetch('https://api.jsonbin.io/v3/b', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'X-Master-Key': cloudApiKey, 'X-Bin-Name': 'HealersOdyssey', 'X-Private': 'false' },
                    body: saveData
                });
                if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
                const data = await resp.json();
                cloudBinId = data.metadata?.id || '';
                if (!cloudBinId) throw new Error('No bin ID in response');
                saveCloudCredentials();
                updateCloudUI();
                if (setupBtn) setupBtn.disabled = false;
                setCloudStatus('✅ New save created! Your Bin ID has been saved. Copy it to use on other devices.');
                // Auto-copy bin ID
                navigator.clipboard?.writeText(cloudBinId).catch(()=>{});
            } catch(e) {
                if (setupBtn) setupBtn.disabled = false;
                setCloudStatus(`❌ Failed to create save: ${e.message}. Check your API key.`, true);
            }
        }
    }
    async function verifyBin() {
        try {
            const resp = await fetch(`https://api.jsonbin.io/v3/b/${cloudBinId}/latest`, {
                headers: { 'X-Master-Key': cloudApiKey }
            });
            return resp.ok;
        } catch(e) { return false; }
    }
    async function saveToCloud() {
        if (!cloudApiKey || !cloudBinId) { setCloudStatus('⚠️ Not connected. Set up cloud sync first.', true); return; }
        const saveBtn = document.getElementById('cloudSaveBtn');
        if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = '⏳ Saving...'; }
        try {
            const saveData = localStorage.getItem(SAVE_KEY);
            if (!saveData) throw new Error('No save data found');
            const resp = await fetch(`https://api.jsonbin.io/v3/b/${cloudBinId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'X-Master-Key': cloudApiKey },
                body: saveData
            });
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            setCloudStatus(`✅ Saved to cloud at ${now}`);
            checkAchievement('Cloud Keeper');
        } catch(e) {
            setCloudStatus(`❌ Save failed: ${e.message}`, true);
        } finally {
            if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = '☁️ Save to Cloud'; }
        }
    }
    async function loadFromCloud() {
        if (!cloudApiKey || !cloudBinId) { setCloudStatus('⚠️ Not connected. Set up cloud sync first.', true); return; }
        if (!confirm('⚠️ Load from cloud? This will OVERWRITE your current local progress. Are you sure?')) return;
        const loadBtn = document.getElementById('cloudLoadBtn');
        if (loadBtn) { loadBtn.disabled = true; loadBtn.textContent = '⏳ Loading...'; }
        try {
            const resp = await fetch(`https://api.jsonbin.io/v3/b/${cloudBinId}/latest`, {
                headers: { 'X-Master-Key': cloudApiKey }
            });
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const data = await resp.json();
            const record = data.record;
            if (!record || typeof record !== 'object' || record.level === undefined) throw new Error('Invalid save data in cloud');
            localStorage.setItem(SAVE_KEY, JSON.stringify(record));
            setCloudStatus('✅ Loaded from cloud! Reloading...');
            setTimeout(() => location.reload(), 1500);
        } catch(e) {
            setCloudStatus(`❌ Load failed: ${e.message}`, true);
        } finally {
            if (loadBtn) { loadBtn.disabled = false; loadBtn.textContent = '📥 Load from Cloud'; }
        }
    }

    function init() {

        // Initialize SFX audio setup listener if Tone.js is loaded
        if (toneJsLoaded) {
             initializeSfxAudio(); // Ensure this calls the correct function
         } else {
             console.error("Tone.js library not loaded! Sound effects disabled.");
             showNotification("Warning: Sound effect library failed to load.", 5000);
             if(musicToggleBtnEl) { musicToggleBtnEl.disabled = true; musicToggleBtnEl.title="SFX Lib Error"; }
         }

        // Ensure BGM element reference exists & set initial button state
        if (!bgmAudioElement) {
             console.error("INIT ERROR: Background music HTML element #bgmAudio not found!");
             if(musicToggleBtnEl) { musicToggleBtnEl.textContent = "🎵 No Audio"; musicToggleBtnEl.disabled = true; }
        } else if (musicToggleBtnEl) { updateMusicButton(false); }

         // Load progress first
         loadProgress();
         // Clear stale combo if the session wasn't today
         if (lastStudyDate !== getTodayDateString()) {
             comboCount = 0;
             if (comboTimerId) { clearTimeout(comboTimerId); comboTimerId = null; }
         }
         // Generate tasks if needed
         checkAndGenerateDailyTasks();
         checkAndGenerateMonthlyTasks(); // Check and generate monthly tasks
         // Initial UI setup
         renderSpecialties(specialtySearchInputEl ? specialtySearchInputEl.value : '');
         updateProfilePicture();
         updateReviewChecklist();
         updateStatsUI();
         updateAchievementsListUI();
         updateQuestLogUI();
         renderDailyTasksUI();
         renderMonthlyTasksUI(); // Render monthly tasks
         // Save initial state
         saveProgress();

         // Collapse quest log initially
         const questParent = questListEl?.closest('.quest-log');
         if (questParent) questParent.classList.remove('expanded');
         if (questListEl) questListEl.style.maxHeight = '0';
         if (questToggleIndicatorEl) questToggleIndicatorEl.textContent = "►";

updateActiveMonthlyTasksProgress(); // Ensure initial progress syncs from loaded counters
        renderDailyQuote();
        renderHeatmap();
        renderDailyCase();
        updateFocusTimerDisplay();
        renderNotesSection();
        renderBossSection();
        updateComboDisplay();
        loadCloudCredentials();
        updateCloudUI();
        renderExamCountdown();
        updateStreakFreezeDisplay();
        checkAndResetWeeklyStats();
        updateEarnedTitle();
        updatePrestigeBadge();
        updateNotificationSettingsUI();
        scheduleNotificationCheck();

        // Populate track selector
        const sel = document.getElementById('trackSelector');
        if (sel) {
            PLAYLIST.forEach((track, i) => {
                const opt = document.createElement('option');
                opt.value = i;
                opt.textContent = `${track.emoji} ${track.name} — ${track.credit}`;
                sel.appendChild(opt);
            });
        }
        // Set initial audio source
        if (bgmAudioElement && PLAYLIST.length > 0) {
            bgmAudioElement.src = PLAYLIST[currentTrackIndex].url;
            bgmAudioElement.loop = repeatOneMode; // Respect repeat mode
        }

     }


    addQuestionsBtnEl?.addEventListener('click', handleAddQuestions);
    questionsInputEl?.addEventListener('keypress', (event) => { if (event.key === 'Enter') handleAddQuestions(); });
    dailyStudyBtnEl?.addEventListener('click', handleRecordDailyStudy);
    document.getElementById('focus-timer-btn')?.addEventListener('click', startFocusTimer);
    document.getElementById('focus-reset-btn')?.addEventListener('click', resetFocusTimer);
    document.getElementById('focus-plan-btn')?.addEventListener('click', initStudyPlan);
    document.getElementById('focus-single-btn')?.addEventListener('click', () => {
        clearStudyPlan();
        startFocusTimer();
    });
    // Update preview when dropdowns change
    ['focus-plan-hours','focus-plan-mins'].forEach(id => {
        document.getElementById(id)?.addEventListener('change', () => {
            const h = parseInt(document.getElementById('focus-plan-hours')?.value || '0');
            const m = parseInt(document.getElementById('focus-plan-mins')?.value  || '0');
            const totalMins = h * 60 + m;
            const sessions  = Math.floor(totalMins / 25);
            const preview   = document.getElementById('focus-plan-preview');
            if (!preview) return;
            if (sessions < 1) { preview.style.display = 'none'; return; }
            const planMins = sessions * 25 + Math.max(0, sessions - 1) * 5;
            const ph = Math.floor(planMins / 60), pm = planMins % 60;
            preview.style.display = 'block';
            preview.innerHTML = `
              <div class="focus-plan-summary">
                <span>📋 <strong>${sessions}</strong> sessions × 25 min + ${sessions > 1 ? sessions-1+' breaks × 5 min' : 'no break'}</span>
                <span>⏱ Total: <strong>${ph > 0 ? ph+'h ' : ''}${pm > 0 ? pm+'m' : (ph > 0 ? '' : '25m')}</strong></span>
              </div>`;
        });
    });
    document.getElementById('daily-case-btn')?.addEventListener('click', handleDailyCase);
    document.getElementById('cloudSetupBtn')?.addEventListener('click', handleCloudSetup);
    document.getElementById('cloudSaveBtn')?.addEventListener('click', saveToCloud);
    document.getElementById('cloudLoadBtn')?.addEventListener('click', loadFromCloud);
    document.getElementById('copyBinIdBtn')?.addEventListener('click', () => {
        if (!cloudBinId) return;
        navigator.clipboard?.writeText(cloudBinId).then(() => setCloudStatus('📋 Bin ID copied to clipboard!'))
            .catch(() => askText('Copy your Bin ID (Ctrl+C):', { title: '📋 Bin ID', value: cloudBinId, okLabel: 'Done', cancelLabel: 'Close' }));
    });
    document.getElementById('setExamBtn')?.addEventListener('click', handleSetExam);
    document.getElementById('clearExamBtn')?.addEventListener('click', handleClearExam);
    document.getElementById('buyStreakFreezeBtn')?.addEventListener('click', buyStreakFreeze);
    document.getElementById('prestigeBtn')?.addEventListener('click', handlePrestige);
    document.getElementById('enableNotificationsBtn')?.addEventListener('click', async () => {
        const granted = await requestNotificationPermission();
        updateNotificationSettingsUI();
        if (granted) { showToast('🔔 Notifications enabled! You\'ll be reminded when reviews are due.', 'success', 4000); sendReviewReminder(); }
    });
    // ── Keyboard shortcuts ───────────────────────────────────────
    document.addEventListener('keydown', (e) => {
        // Ignore when typing in inputs / textareas
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

        // Escape — close any open modal or overlay
        if (e.key === 'Escape') {
            // Close heatmap day modal
            document.querySelector('.hm-day-modal-overlay')?.remove();
            // Close quiz modals
            const fixedModal = document.querySelector('.quiz-modal') || document.querySelector('[style*="position:fixed"][style*="z-index:4000"]');
            if (fixedModal) {
                quizInProgress = false;
                document.body.removeChild(fixedModal);
                return;
            }
            // Close standard modals
            document.querySelectorAll('.modal.is-open').forEach(m => {
                m.classList.remove('is-open');
                setTimeout(() => { if (!m.classList.contains('is-open')) m.style.display = 'none'; }, 300);
            });
            document.querySelector('.celebration.show')?.classList.remove('show');
            return;
        }

        // Quiz answer shortcuts (when a quiz is open)
        if (quizInProgress) {
            if (e.key === 'a' || e.key === 'A') { window._quizAnswer?.('A'); window._wsAnswer?.('A'); }
            if (e.key === 'b' || e.key === 'B') { window._quizAnswer?.('B'); window._wsAnswer?.('B'); }
            if (e.key === 'c' || e.key === 'C') { window._quizAnswer?.('C'); window._wsAnswer?.('C'); }
            if (e.key === 'd' || e.key === 'D') { window._quizAnswer?.('D'); window._wsAnswer?.('D'); }
            return;
        }
    });
    questLogHeaderEl?.addEventListener('click', handleToggleQuestLog);
    musicToggleBtnEl?.addEventListener('click', toggleMusic);
    themeToggleBtnEl?.addEventListener('click', handleThemeToggle);
    document.getElementById('prevTrackBtn')?.addEventListener('click', () => { if (!sfxAudioInitialized && toneJsLoaded) initializeSfxAudio(); prevTrack(); });
    document.getElementById('nextTrackBtn')?.addEventListener('click', () => { if (!sfxAudioInitialized && toneJsLoaded) initializeSfxAudio(); nextTrack(); });
    document.getElementById('shuffleBtn')?.addEventListener('click', toggleShuffle);
    document.getElementById('repeatBtn')?.addEventListener('click', cycleRepeat);
    document.getElementById('trackSelector')?.addEventListener('change', (e) => {
        if (!sfxAudioInitialized && toneJsLoaded) initializeSfxAudio();
        const idx = parseInt(e.target.value);
        loadTrack(idx);
        if (bgmAudioElement?.paused) { bgmAudioElement.play().then(() => { updateMusicButton(true); checkAchievement('Music Lover'); }).catch(()=>{}); }
    });
    document.getElementById('ankiTestBtn')?.addEventListener('click', testAnkiConnection);
    document.getElementById('ankiSyncBtn')?.addEventListener('click', syncAnkiReviews);
    document.getElementById('ankiSyncInterval')?.addEventListener('change', scheduleAnkiSync);
    showStatsBtnEl?.addEventListener('click', showStatsModal);
    importExportBtnEl?.addEventListener('click', showImportExportModal);
    resetBtnEl?.addEventListener('click', openResetModal);
    confirmResetBtnEl?.addEventListener('click', handleConfirmReset);
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (event) => {
            if (event.target === modal) {
                modal.classList.remove('is-open');
                setTimeout(() => { if (!modal.classList.contains('is-open')) modal.style.display = 'none'; }, 300);
            }
        });
    });
    okNotificationModalBtnEl?.addEventListener('click', closeNotificationModal);
    copyExportDataBtnEl?.addEventListener('click', copyExportData);
    importDataBtnEl?.addEventListener('click', importData);
    buyXpBoostBtnEl?.addEventListener('click', () => handleBuySkill(buyXpBoostBtnEl));
    buyReviewMasteryBtnEl?.addEventListener('click', () => handleBuySkill(buyReviewMasteryBtnEl));
    buyAcceleratedRecallBtnEl?.addEventListener('click', () => handleBuySkill(buyAcceleratedRecallBtnEl));
    buyStudyBurstBtnEl?.addEventListener('click', () => handleBuySkill(buyStudyBurstBtnEl));
    buyEfficientLearnerBtnEl?.addEventListener('click', () => handleBuySkill(buyEfficientLearnerBtnEl));
    buyFocusMasteryBtnEl?.addEventListener('click', () => handleBuySkill(buyFocusMasteryBtnEl));
    buyQuizInsightBtnEl?.addEventListener('click', () => handleBuySkill(buyQuizInsightBtnEl));

// --- Modal Close Button Listeners ---
closeResetModalBtnEl?.addEventListener('click', closeResetModal);
cancelResetBtnEl?.addEventListener('click', closeResetModal); // Also close on Cancel

closeNotificationModalBtnEl?.addEventListener('click', closeNotificationModal);
// The OK button already has a listener if needed: okNotificationModalBtnEl?.addEventListener('click', closeNotificationModal);

closeStatsModalBtnEl?.addEventListener('click', closeStatsModal);

closeImportExportModalBtnEl?.addEventListener('click', closeImportExportModal);
// --- End Modal Close Button Listeners ---

// --- Specialty Search Listener ---
specialtySearchInputEl?.addEventListener('input', (event) => {
     renderSpecialties(event.target.value);
     if (clearSearchBtnEl) clearSearchBtnEl.style.display = event.target.value ? 'inline-flex' : 'none';
});
clearSearchBtnEl?.addEventListener('click', () => {
    if (specialtySearchInputEl) { specialtySearchInputEl.value = ''; specialtySearchInputEl.focus(); }
    if (clearSearchBtnEl) clearSearchBtnEl.style.display = 'none';
    renderSpecialties('');
});

// --- Notes Search Listener ---
document.getElementById('notes-search')?.addEventListener('input', e => {
    renderNotesSection(e.target.value.toLowerCase());
});

// Weak Spots Quiz
document.getElementById('weak-spots-btn')?.addEventListener('click', launchWeakSpotsQuiz);


    init();





}); // End DOMContentLoaded listener

;(function(){
  var VIEWS={
    today:{t:'Today',s:'Your daily mission',ids:['nextup-section','daily-case-section','focus-timer-section','actions-section']},
    challenges:{t:'Challenges',s:'Daily tasks & monthly challenges',ids:['daily-tasks-section','monthly-tasks-section']},
    study:{t:'Study',s:'Plan, specialties, reviews & quizzes',ids:['planner-section','specialties-section','reviews-section','quiz-center-section','notes-section']},
    progress:{t:'Progress',s:'Analytics, growth & skills',ids:['analytics-section','heatmap-section','skills-section']},
    goals:{t:'Goals',s:'Achievements, bosses & your story',ids:['achievements-section','boss-section','quests-section']},
    settings:{t:'Settings',s:'Study options, sync & backups',ids:['settings-section']}
  };
  var LEGACY={quests:'goals'};
  var owner={};Object.keys(VIEWS).forEach(function(k){VIEWS[k].ids.forEach(function(i){owner[i]=k;});});
  var $=function(id){return document.getElementById(id);};
  function show(v,scrollTop){
    v=LEGACY[v]||v; if(!VIEWS[v])v='today';
    Object.keys(owner).forEach(function(id){var el=$(id);if(el)el.classList.toggle('view-hidden',owner[id]!==v);});
    document.body.setAttribute('data-view',v);
    if(v==='study'&&window.HO_renderQuizCenter){window.HO_renderQuizCenter();if(window.HO_renderPlanner)window.HO_renderPlanner();}
    if(v==='today'&&window.HO_renderNextUp)window.HO_renderNextUp();
    if(v==='progress'&&window.HO_renderAnalytics)window.HO_renderAnalytics();
    document.querySelectorAll('.view-link').forEach(function(b){b.classList.toggle('active',b.dataset.view===v);});
    var vt=$('view-title');if(vt)vt.innerHTML='<h2>'+VIEWS[v].t+'</h2><span>'+VIEWS[v].s+'</span>';
    try{localStorage.setItem('ho_view',v);}catch(e){}
    var sb=$('sidebar'),ov=$('sidebar-overlay');
    if(sb)sb.classList.remove('open');if(ov)ov.classList.remove('active');
    if(scrollTop!==false)window.scrollTo(0,0);
    var mc=document.querySelector('.main-content');if(mc){mc.style.animation='none';void mc.offsetWidth;mc.style.animation='';}
    if(v==='goals')updateGoals();
    if(v==='settings')applySettingsGroups();
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest('.view-link');if(b&&b.dataset.view){show(b.dataset.view);return;}
    var a=e.target.closest('a[href^="#"]');if(a){var id=a.getAttribute('href').slice(1);if(owner[id]){e.preventDefault();show(owner[id],false);var t=$(id);if(t)t.scrollIntoView({behavior:'smooth'});}}
  });
  // scrollIntoView on a hidden section switches view first
  var orig=Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView=function(o){var s=this.closest&&this.closest('.content-section');if(s&&s.classList.contains('view-hidden')&&owner[s.id])show(owner[s.id],false);return orig.call(this,o);};
  // mirror the reviews badge is no longer needed (tab bar removed)

  // ---- Goals summary strip (reads what the sections already render) ----
  var goalsPending=false;
  function tile(icon,label,done,total){
    var pct=total?Math.round(done/total*100):0;
    return '<div class="goal-tile"><span class="gt-icon">'+icon+'</span><div style="flex:1"><div class="gt-num">'+done+' / '+total+'</div><div class="gt-label">'+label+'</div><div class="gt-bar"><i style="width:'+pct+'%"></i></div></div></div>';
  }
  function updateGoals(){
    goalsPending=false;
    var box=$('goals-summary');if(!box)return;
    var q=function(sel){return document.querySelectorAll(sel).length;};
    var mTotal=q('#monthlyTaskList > li.task-complete, #monthlyTaskList > li.task-incomplete'),mDone=q('#monthlyTaskList > li.task-complete');
    var aTotal=q('#achievementList .achievement-item'),aDone=aTotal-q('#achievementList .achievement-item.achievement-locked');
    var bTotal=q('#boss-battles-list .boss-card-row'),bDone=q('#boss-battles-list .boss-card-row.boss-beaten');
    box.innerHTML=tile('🏆','Achievements',aDone,aTotal)+tile('⚔️','Bosses defeated',bDone,bTotal);
  }
  function scheduleGoals(){if(goalsPending)return;goalsPending=true;requestAnimationFrame(updateGoals);}
  ['monthlyTaskList','achievementList','boss-battles-list'].forEach(function(id){
    var el=$(id);if(el)new MutationObserver(scheduleGoals).observe(el,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  });

  // ---- Settings groups ----
  var GROUPS=[['study','📚 Study',['Exam Countdown','Streak Freezes','Review Reminders','Prestige']],
              ['sync','☁️ Sync',['Cloud Sync','Anki Integration']],
              ['backup','💾 Backup',['Backups & Restore']],
              ['desktop','🖥 Desktop',['Desktop App']],
              ['data','🗂 Data',['Data & Reset']]];
  var settingsTab='study';try{settingsTab=localStorage.getItem('ho_settings_tab')||'study';}catch(e){}
  function applySettingsGroups(){
    var sec=$('settings-section');if(!sec)return;
    var cards=sec.querySelectorAll('.setting-card'),present={};
    cards.forEach(function(c){
      var t=((c.querySelector('.setting-card-title')||{}).textContent||'').trim();
      GROUPS.forEach(function(g){if(g[2].indexOf(t)>-1){c.dataset.group=g[0];present[g[0]]=true;}});
    });
    var tabs=sec.querySelector('.settings-tabs');
    if(!tabs){
      tabs=document.createElement('div');tabs.className='settings-tabs';
      var first=sec.querySelector('#backup-card')||sec.querySelector('.settings-grid');
      sec.insertBefore(tabs,first&&first.parentNode===sec?first:sec.firstChild);
      tabs.addEventListener('click',function(e){var b=e.target.closest('button[data-g]');if(!b)return;settingsTab=b.dataset.g;try{localStorage.setItem('ho_settings_tab',settingsTab);}catch(x){}applySettingsGroups();});
    }
    var visible=GROUPS.filter(function(g){return present[g[0]];});
    if(!present[settingsTab]&&visible.length)settingsTab=visible[0][0];
    var html=visible.map(function(g){return '<button data-g="'+g[0]+'" class="'+(g[0]===settingsTab?'active':'')+'">'+g[1]+'</button>';}).join('');
    if(tabs.innerHTML!==html)tabs.innerHTML=html;
    cards.forEach(function(c){c.classList.toggle('group-hidden',!!c.dataset.group&&c.dataset.group!==settingsTab);});
  }
  window.HO_applySettingsGroups=applySettingsGroups;
  window.HO_openSettingsTab=function(t){settingsTab=t;try{localStorage.setItem('ho_settings_tab',t);}catch(e){}show('settings');};

  window.HO_showView=show;
  var start='today';try{start=localStorage.getItem('ho_view')||'today';}catch(e){}
  show(start,false);
  applySettingsGroups();
  updateGoals();
})();

