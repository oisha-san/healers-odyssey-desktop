# Changelog

## 3.5.0
- New specialties: Biostatistics & Epidemiology (unlocks Level 14) and Family Medicine (Level 22), 15 topics and 30 questions each, plus Statistics Sage and Primary Care Pillar achievements. 39 specialties in total; Specialty Sovereign now needs all 39.
- "Why did you miss it?" tags after a wrong quiz answer (didn't know / misread / careless / guessed / rushed). The Mistake Notebook shows your tag and a breakdown of why you miss.
- Polish: specialty counts, Streak Freezes empty state, plan pace contrast.

## 3.4.1
- Removed the Journey Log (low-value diary).
- Sidebar stats trimmed to Level, SP, Streak, Mastered (Questions/Reviews live on the Today strip).
- Removed the Medical Education specialty and its achievement; 37 specialties now. Old progress for it is dropped on load.
- Audited Combination Mastery achievements: all 7 kept.

## 3.4.0 - clean-up and UI pass
- **Fix: two achievements were both called "Pathology Pioneer"** (reach Level 12, and master Pathology). One could never be earned and the Goals page counted 165 in one place and 166 in another. The Level 12 one is now **Cellular Thinker**; the Pathology mastery keeps its name. 166 achievements in total.
- **Study:** only the first 3 locked specialties are shown; the other locked ones are folded behind one "show" button (the page was 37 empty rows long). The weekly plan fits all 7 days on one row on wide screens.
- **Challenges:** daily tasks and monthly challenges are laid out in two columns, so the page is much shorter.
- **Goals:** removed the duplicate "Achievements" progress row (the summary tile above already shows it).
- **Today:** slimmer title banner so Next up and Add Questions sit higher on the screen.

## 3.3.3
- Removed the **Clinical Case of the Day** card and its 3x XP bonus (it was just a random unstudied topic and overlapped with Next up). Next up and the Focus Timer now follow Add Questions on Today.

## 3.3.2
- Today: **Add Questions** now sits beside **Next up** on wide screens (stacked below it on narrow windows).

## 3.3.1
- **Fix: questions answered in the in-app quiz now count as questions.** They add to the question total, the Question Blitz / hard-question daily tasks, monthly question goals, Daily Triple, personal records, the heatmap, weekly stats and question achievements. Before this, only questions typed in by hand and Anki cards counted. No extra XP is given (quizzes already pay 10 XP per correct answer).

## 3.3.0
- **New Challenges tab** (key 4) with the daily tasks and the monthly challenges together. Today is now just your daily mission; Goals keeps achievements, bosses and the journey log. Shortcuts are now 1 Today, 2 Study, 3 Progress, 4 Challenges, 5 Goals, 6 Settings.
- **Fix: "The Generalist"** monthly challenge. (1) Studying topics normally never counted the specialty, only the Case of the Day did. (2) The list of specialties was not saved properly, so progress reset to 0 whenever you closed the app. (3) The Case of the Day used a wrong variable name. All three are fixed.

## 3.2.4
- Anki cards count as **questions** again: they add to your question total, daily and monthly question tasks, Daily Triple, personal records and question achievements, on top of questions you log by hand (the two never cancel each other out). They still earn only 1 XP each, versus 5 XP for questions you add. A separate "from Anki" tally shows in the heatmap and sync status.

## 3.2.3
- Fix: long quiz answer options now wrap onto several lines instead of running off to the right and needing a sideways scroll.

## 3.2.2
- **Analytics "active days"** now counts any day with topics, reviews, questions, quizzes, focus sessions or Anki cards (it used to count only topics and reviews, so a 4-day streak could show 1/14). The label now says "in the last 14". It is a rolling 14-day window, so it simply tops out at 14/14 and keeps sliding; nothing special happens at 14.
- **Anki cards are tracked separately** from questions: their own total, shown in the heatmap, and they no longer count toward question tasks or question achievements. They earn **1 XP per card** (questions you add: 5 XP; correct quiz answers: 10 XP + Quiz Insight).
- Anki sync now follows Anki's own day rollover (4 AM by default) instead of midnight, which could double-count cards done after midnight.
- Heatmap streaks and yearly active-day counts include focus sessions.

## 3.2.1
- Fix: **XP Today** now counts all XP you earn (quizzes, topics, reviews, focus sessions, tasks), not only questions typed into the counter, and it is saved so it survives closing the app. "Most XP in one day" personal record uses the same number.

## 3.2.0 - achievements and skills audit
- **New skill: Quiz Insight** (5 levels, 2 SP base): +2 XP per correct quiz answer per level (up to +10, doubling quiz XP). The tree is now 7 skills / 58 levels.
- **Fix:** "All Skills Maxed" could never unlock (Flow State was missing from its check).
- **Removed 7 duplicate achievements:** All Specialties Unlocked (same as The Transcendent), Ultimate Healer (same as Specialty Sovereign), Skill Sage (same as All Skills Maxed), Skill Grandmaster, Skill Omniscient, Specialty Aficionado, Specialty Connoisseur. Rewards you already received are kept; the counter only counts current achievements.
- **14 new achievements** for the current app: Mistake Mender, Mistake Master, Weak Spot Hunter, Timed Block Survivor, Perfect Ten, Specialty Sweep, Insight Seeker, Clinical Insight, Planner Keeper, Plan Follower, Comeback Kid, Anki Bridge, Safety Net (desktop backup), Cloud Keeper. 165 achievements in total.
- Wording fixes (Quiz Ace, Ethics Expert, Medical Educator, The Transcendent).

## 3.1.1
- Fix: the focus timer stopped counting while the window was minimized (the browser engine pauses timers in hidden windows). It now runs on the real clock, so it catches up instantly when you return, the desktop app no longer throttles background timers, and a "session complete" notification appears if it finishes while the window is hidden.

## 3.1.0 - question bank
- Question bank grew from 825 to 4,456 questions. **Every one of the 1,784 topics now has at least one question tagged to it**, so topic quizzes are on topic (many topics have 3 or more: Cardiology, Internal Medicine, Pulmonology, GI, Nephrology, Endocrinology, Neurology, Infectious Diseases, Haem/Onc, Pediatrics, Psychiatry, OB/GYN, Surgery, Microbiology, Pharmacology, Pathology).
- Quiz Center now reports "topics with a tagged question".
- New questions are board-style vignettes with explanations; answer letters are balanced and shuffled at display.
- `content/` holds the source batches, `tools/add_questions.py` merges new ones.

## 3.0.0 - phase 8: release
- **Installer**: proper NSIS installer (`HealersOdyssey-Setup-<version>.exe`) with the app icon on the installer, uninstaller and shortcuts; uninstalling never touches your save in Documents\HealersOdyssey.
- **Auto-update** from GitHub Releases (electron-updater): checks on launch and from File / tray / Settings -> Desktop App; asks before downloading, backs up your save before installing. The portable build opens the releases page instead. See `RELEASING.md`.
- **Tray icon** with a "reviews due" tooltip, and an optional "keep running in the tray when I close the window".
- **Native reminders**: a Windows notification when reviews are due and you are away from the app (at most one every 6 hours; click it to open Study). Toggle and test button in Settings -> Desktop App.
- Release workflow: pushing a `v*` tag builds, tests and publishes the Release.
- Tests: 29 unit tests, 67 browser checks, 20 desktop checks; packaging verified (win-unpacked builds with the updater, icon and all modules inside).

## 2.6.0 - phase 7: study flow
- **Next up** card at the top of Today: the single best thing to do now - due reviews first, then today's new topics from your plan, then your Mistake Notebook, then a quiz on your weakest specialty. The button jumps straight there.
- **First-run guide**: a five-step welcome (study, quiz, plan, data safety) shown once on a brand-new profile; existing players never see it. Reopen it from Help & Shortcuts.
- **Keyboard shortcuts**: 1-5 switch views, N does the Next up action, ? shows help, Enter goes to the next quiz question / finishes a quiz. Help & Shortcuts button added to the sidebar.
- Tests: 67 browser checks (the edit-and-reload steps now use a fresh seeded browser context, which removed a test-only race).

## 2.5.0 - phase 6: analytics & weekly plan
- **Analytics** (Progress view): topics studied, quiz accuracy, active days/streak, reviews due today; activity chart for the last two weeks; review forecast for the coming week; per-specialty coverage and quiz accuracy.
- **Weekly Plan** (top of Study view): seven days of due reviews, suggested new topics (finishes specialties you have started first), and a quiz focus on your weakest specialty (plus your mistakes). With an exam date set in Settings it paces the remaining topics to the deadline and warns if that needs more than 12 a day; without one it uses your last two weeks as the pace. It recalculates as you study; nothing extra is saved.
- **Removed Flashcard Mode** (you use Anki; the AnkiConnect integration stays) and its three achievements (Flashcard Rookie, Memory Builder, Strategist). Previously earned ones stay in your save and are ignored.

## 2.4.0 - phase 4: quiz engine
- **Question bank moved out of the script** into `web/questions/<specialty>.json` (stable ids, topic tags, `web/topics.json` list of all 1,784 topics). The build injects it. Fixed two misnamed specialty keys ("Surgery" -> General Surgery, "Genetics" -> Genetics & Genomics).
- **Answer order is shuffled every time.** The old bank had the correct answer as B in 89% of questions. New questions are also randomised on import.
- One quiz engine (`runQuiz`) now powers topic quizzes, Weak Spots, Quick 10, Timed block and Mistakes only. Topic quizzes prefer questions tagged with that topic.
- **Mistake Notebook** + **Quiz Center** (Study view): missed questions are kept with their explanation until answered right twice in a row.
- **Timed block**: 20 questions / 30 min with a countdown.
- **Wrong answers feed reviews**: missing a question pulls that topic's next review to within one day (topic quiz or tagged question). Boss battle answers are recorded too.
- Removed the "How well do you know this?" prompt: ticking a topic marks it studied at once (confidence starts at "ok" and quiz results adjust it).
- Per-question stats (`questionStats`) are saved, backed up and validated.
- Fix: Escape did not close quizzes in the browser/desktop app.
- Tools: `tools/coverage.py` (per-topic coverage report), `tools/add_questions.py` (merge an authored batch, validate, randomise letters). First authored batch: 45 Cardiology questions (`content/batch-01-cardiology.json`). Coverage today: see `python3 tools/coverage.py`.
- Tests: 23 unit tests, 51 browser checks.

## 2.3.0 - phase 3: cleanup & Goals
- New **Goals** view: monthly challenges, achievements, boss battles and the journey log (renamed from "Quest Log"), with a summary strip (monthly / achievements / bosses). Old saved view name "quests" still opens it.
- **Settings** split into tabs: Study, Sync, Backup (desktop), Data.
- Removed the bottom tab bar (phone/tablet layout) - the sidebar is the only navigation.
- Fix: studying a topic now refreshes the specialty list immediately (count and the quiz / note buttons used to appear only after a later refresh).
- Removed dead code: unused achievement-toast queue, an empty "AI Study Planner" stub, placeholder comments, 47 unused CSS selectors (-5 KB). `launchAIQuiz` renamed `launchQuiz` (the quiz always ran on the built-in question bank; no AI/API is used anywhere).
- Tests: browser smoke test (42 checks) and Electron end-to-end test (15 checks) added.

## 2.2.0 - phase 2: backups
Automatic backups, checksum + recovery, safety copies, Backups & Restore card, in-app cloud-sync Bin-ID dialog.

## 2.1.0 - phase 1: desktop shell
Electron app, bundled fonts and sound engine, save file in Documents\HealersOdyssey, offline asset cache.
