# Authoring brief for question batches

Input: content/chunks/<name>.json  ({"specialty", "topics":[{"topic","have","need"}]})
Output: content/batch-<name>.json — a JSON list; for EACH topic write exactly `need` NEW questions:
{"specialty": "<exact specialty>", "topic": "<exact topic string from the chunk>", "q": "...", "options": {"A":"...","B":"...","C":"...","D":"..."}, "correct": "A|B|C|D", "explanation": "..."}

Rules
- USMLE/SMLE-style single-best-answer. Mostly short clinical vignettes (age, sex, presentation, key findings, labs) ending in a clear question (diagnosis, next best step, mechanism, most likely complication, first-line drug, etc.). A few direct-recall items are fine for basic-science topics.
- The 3 questions for one topic must test DIFFERENT angles (e.g. diagnosis / management / complication or mechanism), never rephrasings.
- Exactly ONE defensible best answer. Distractors must be plausible, same category, and clearly wrong for a stated reason. No "all/none of the above". Four distinct options.
- Facts must follow mainstream current guidelines/textbooks (Harrison, Robbins, First Aid/UWorld-level, AHA/ACC, ESC, IDSA, ADA, KDIGO, GOLD, etc.). If you are not confident a detail is correct, choose a different, safer detail. Do not invent numbers.
- Explanation: 1–3 sentences saying why the answer is right and (briefly) why the key distractor is wrong.
- Vary which letter is correct (the importer shuffles anyway). Do not reuse stems from other questions.
- Plain text only (no markdown, no HTML). Use standard abbreviations. Keep stems under ~70 words.

Validate before finishing: `cd /home/claude/desktop && python3 tools/add_questions.py content/batch-<name>.json --dry` must print "added N" with no error lines, and N must equal the sum of `need`. Do NOT run it without --dry and do not modify any other file.
