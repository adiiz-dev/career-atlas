# Career Atlas

Career Atlas helps job seekers in India find openings, compare a résumé with a job description and practise interviews. It runs locally, with separate accounts and a SQLite database on your machine.

**[IT recommendation experiment](science/IT-Recommender.ipynb)** · **[Anomaly detection experiment](science/Anomaly-Detection.ipynb)** · **[Model results and limitations](science/MODEL_CARD.md)**

## Machine learning in the app

| Question | Approach | Evidence |
| --- | --- | --- |
| Which IT family fits this job title? | Word and character TF-IDF with a linear SVM | 233 of 262 distinct titles classified correctly in five folds grouped by employer board. The keyword baseline got 77.5% correct. |
| Which jobs match my goals? | Skill coverage, TF-IDF similarity, experience and role fit | Compare the top results in a [fictional ranking exercise](model/ranking_results.json) with 22 jobs and 10 profiles. |
| How do my preferences affect results? | Pairwise logistic regression on likes and passes | Compare the same shortlist with feedback enabled and disabled. |
| Which listings deserve a closer look? | Isolation Forest and checks for duplication, fees and unusual salary data | Review the [synthetic evaluation and limitations](MODEL-CARD.md). |

These experiments measure specific tasks. The ranking and ATS scores do not predict hiring outcomes. An anomaly is a reason to check a listing, and cannot establish fraud.

## Run locally

Install [Node.js 24](https://nodejs.org/) or later. From a terminal, run the following commands.

```sh
git clone https://github.com/adiiz-dev/career-atlas.git
cd career-atlas
npm ci
npm run build
npm start
```

Open [http://127.0.0.1:4321](http://127.0.0.1:4321) and create a local account. Keep the terminal open. Stop with Ctrl+C. Once built, you can also launch the app with `Run-Windows.bat` on Windows.

For an offline demonstration, run `npm run offline` in place of `npm start`. The included practice data, models and CSV import work without a cloud account or API key. Python is optional for retraining. Use `npm test` after building to run the automated checks.

The repository contains the standalone application. It excludes the private hosted collection, accounts, résumés, credentials and scheduled updates.

## Try an IT search in two minutes

1. Open **IT matches** and choose **Practice**. Type `Java, Spring Boot, Redis, SQL, Git, REST APIs` as the skills, `Backend Engineer` as the goal and `2` years. This is a fictional example. Check the first result and expand **Why this score?**
2. Like the backend opening and pass on the QA role. Compare the rankings with **Use feedback for ranking** on and off. Votes in Practice and My CSV are temporary. Votes in My search stay with that account until undone.
3. Under **What to learn next**, try **Android**. Check the coverage change for the Android role and open its two-week plan. End the preview to return to your results. Open any job’s interview case, answer it aloud and compare your reasoning with the guide.
4. Choose **Model results** to classify a title yourself, review the two benchmarks, and download the evaluation JSON. Practice contains 22 fictional IT jobs. Those jobs have no application links.
5. For a real search, clear the example entries. Set your filters in **Discover** and open **Rank IT matches**. Enter skills or choose **Read résumé** and check the detected terms. These edits affect only this tab. To keep skills for later, create or edit your profile. Your goals and years here change ranking. The **Meets listed minimum** checkbox excludes unknown requirements. Use Discover for strict search criteria.
6. Choose a role family or keep all jobs, including uncertain ones. Inspect skill evidence and use **View job** or **ATS coach**. Verify the opening at the original source. Export your shortlist to CSV if helpful.

## Take a five-minute tour

- **Create profile** starts blank. Set the role, years of experience, introduction and skills. The example profile is used only in the sample dataset. Try Teacher with classroom management, lesson planning and tutoring, or Sales Executive with Salesforce, CRM and negotiation. The profile reader extracts skills from a PDF, DOCX or TXT. Check the extracted terms before saving.
- **Insights** explores the selected dataset. Choose **Sample data** to see 144 generated examples, **Job feed** for available listings, or **Import CSV** for your own collection. Select a skill bar or alert category. Choose a ranked row to see the score contributions and any warnings. Export the filtered rows as CSV.
- **Discover** searches and filters Indian openings. **Sources** shows current feed status and search links for additional portals. Some sites only support a link. Paste their descriptions into Add job. A snapshot is a dated example from a real site. Confirm all live details and availability on the employer’s own page.
- **ATS coach** accepts résumé text, text PDFs, DOCX or TXT up to 5 MB. Image-only PDFs require text. Check the parsed layout. Review evidence for each skill and try the interview question for a gap. The coach can reorder existing bullets, help draft a truthful achievement, propose a portfolio task and prepare referral messages. Export Word, TXT or use Print / PDF. This estimate uses local rules and cannot predict hiring decisions.
- **Applications** stores stages, recruiter notes, dates and practice answers. Export to CSV or download a calendar event. Insights highlights applications marked Applied at least 14 days ago and overdue planned follow-ups. It has no access to your inbox. Update stages manually.
- **Auto-apply** is optional. It works only with explicit email application instructions. Create a profile first, review the recipient, message and PDF, then approve the batch. Sending requires your own Brevo API key and verified sender. Only actual sends use Brevo. Most job portals require separate submission. Sample cards have no submission action. No API key is included.

### Import format

The first row must contain unique headings. Save as UTF-8 with commas. Quote fields containing commas, quotes or line breaks. Limits are 500 rows and 2.5 MB. Imported data stays in the current tab until you save a job or move an imported row into the coach.

| Column | Meaning |
| --- | --- |
| title, company, description | Three required text columns |
| location, mode | Optional city and working arrangement. Location defaults to India |
| url | Optional HTTPS job link |
| salary_lpa | Positive annual pay in lakhs of rupees, e.g. 8.5. Leave unknown pay blank |
| posted | Optional valid date in YYYY-MM-DD format, no future dates |

A blank template is in `model/template.csv`. The labelled practice set is in `model/examples.csv`. Use the built-in sample view when demonstrating the workflow. Salaries and employers in this dataset are fictional.

### Apply your own search

1. Open **Discover** and enter keywords, one or more cities separated by commas and a work mode. Leave fields empty for any role in India.
2. In **Filters**, enter alternative job titles or companies separated by commas. List required skills the same way. Each listed skill must appear. Select the experience range, source and date if needed. A minimum match is optional when you have created a profile.
3. Choose **Apply filters** or **Search jobs**. Selecting a date shortcut also applies the search. Each local account saves the last applied search and sort order. Your job feed in **Insights** uses that search. Saved jobs and the application tracker keep their own views.
4. Use **Clear filters** to see all available roles. **Newest first** puts dated postings first. Date filters count calendar days in India, including today. Unknown dates and experience are excluded when you filter on the corresponding field. Experience ranges use overlap.

For example, enter Teacher, Tutor as titles, Hyderabad, Pune as locations and Lesson planning as a skill. This finds either title in either city when the listing mentions lesson planning. Search terms can be shared with job feeds, so keep them free of personal details.

### Live data and local storage

The server supports 40 employer boards on Greenhouse, Lever and Ashby, plus searches on Himalayas, Youth4work and JobsForce India. The three search feeds request the first page for up to six alternative titles. When no titles are supplied, a keyword, skill or company may be used as the query. Discover applies the remaining filters locally. Sources also lists 35 external destinations including Naukri, LinkedIn and Indeed India. Some open a home page or support only a subset of search parameters. Open a result there and paste its description into Add job to analyse it. It requests listings at startup and hourly while the app is open. Live data requires internet access. The list is partial. Feed providers may limit or block access. The Sources panel reports availability. Check the label on each job because snapshots can be stale. Keep private information out of search terms. The hosted app's separately scheduled daily curation is excluded from this local edition.

Each local account has its own SQLite records. The file lives in `~/.career-atlas/workspace.sqlite` or `%USERPROFILE%\.career-atlas\workspace.sqlite` on Windows. Close the server before backing it up. Résumé text and job-specific drafts stay in browser storage under each local account's identifier. **Clear local drafts** in the coach before using a shared browser. A user with direct access to your computer files or browser storage could read these files. Use separate operating-system accounts on a shared machine.

Keep the server bound to the supplied loopback address. This project is intended for local use. It has no public hosting, email recovery, shared cloud database or production administration. Share the source without runtime data. Users install their own copies. Multiple accounts within one installation share the job cache and have separate workspaces. Browser sessions expire after 24 hours or a server restart.

## Data science project

Start with [the IT recommender notebook](science/IT-Recommender.ipynb) and [its model card](science/MODEL_CARD.md). They cover the data audit, grouped validation, errors, confidence thresholds and ranking comparisons. The public title dataset has 349 source references and 262 distinct titles after cleaning. It is a modelling sample, separate from the live job list. Performance on real job searches remains unmeasured.

The second experiment covers anomalies and retrieval across professions. Read [the executed notebook](science/Anomaly-Detection.ipynb) and [model notes](MODEL-CARD.md). The notebook includes two figures, retrieval benchmarks, error analysis and a plan for independent validation. It can also read a ranked export saved as `my_jobs.csv` in the top directory.

| Area | Where to start |
| --- | --- |
| Public title dataset and training | science/title_labels.csv, science/train_roles.py |
| Out-of-fold predictions and model diagnostics | model/role_predictions.csv, model/role_metrics.json |
| SVM inference and feedback ranking | lib/it.ts, app/it-matches.tsx |
| Practice cases and ranking benchmark | lib/practice.ts, science/evaluate_ranker.mjs, model/ranking_results.json |
| Data acquisition and parsing | app/api/jobs/route.ts, lib/jobs.ts, lib/lab.ts |
| Ranking, preference learning, salary and listing checks | lib/match.ts, lib/lab.ts |
| ATS scoring and coaching | lib/ats.ts, lib/agent.ts, lib/resume-io.ts |
| Browser UI and dashboard | app/page.tsx, app/insights.tsx, app/coach.tsx |
| Local accounts, SQLite, request routing | local/server.mjs, local/db.mjs, db/schema.ts |
| Data generator and trained model | science/train.py, model/forest.json |
| Ranking experiments | science/bench.mjs, model/ranking.json |
| Automated tests | tests/ and local/verify.mjs |

### Run experiments after building

From the project directory, run the following commands. The first one uses an in-memory database. The CSV command requires a new output filename.

```sh
node --test local/verify.mjs
node dist/evaluate_ranker.mjs
node dist/bench.mjs
node dist/bench.mjs model/examples.csv "SQL, Excel, Tableau" my_results.csv
```

The CSV command uses the same scoring functions as the dashboard with a two-year profile, blank desired title and no feedback. It writes the ranked listings and reasons to a new file.

### Rebuild from source or retrain the model

Use Node.js 24 and optionally Python 3.12. Installing development dependencies requires internet access. The frozen Python dependency versions match the analysis environment.

```sh
npm ci
npm run build
npm test
```

For the Python experiment, create and activate a virtual environment. On Windows PowerShell, use `.venv\Scripts\Activate.ps1` for activation. On macOS or Linux use `source .venv/bin/activate`.

```sh
python -m venv .venv
# Activate the environment, then run the following
python -m pip install -r science/requirements.txt
python science/train.py
python science/train_roles.py
node --import tsx science/evaluate_ranker.mjs --write
npm run build
node dist/bench.mjs
npm test
```

To refresh the benchmark JSON after a change, use `node -e "require('node:fs').writeFileSync('model/ranking.json',require('node:child_process').execFileSync(process.execPath,['dist/bench.mjs']))"`. Open the notebook with a Python kernel in VS Code or install JupyterLab using `python -m pip install jupyterlab` and run `jupyter lab`. Rerun the notebook after retraining. If you change the dataset, update the test expectations and displayed example counts accordingly.

## Troubleshooting

- **Node is not recognised** — install Node.js 24 or later and reopen the terminal. The built-in SQLite module may print an experimental warning. Leave the server running if it displays the local address.
- **Port already used** — stop the other instance. Alternatively, use `$env:CAREER_ATLAS_PORT=4322` in PowerShell or `export CAREER_ATLAS_PORT=4322` on macOS/Linux before starting, then open the printed address.
- **No openings** — check Sources, switch to Sample data, import a CSV or paste a listing. The examples require no network.
- **Changes do not appear** — rebuild with `npm run build` after modifying source, restart Node and refresh. Do not double-click index.html.
- **Word extraction misses text** — use plain text for complex tables and scanned documents. Keep contacts out of document headers.

Third-party library notices are included in THIRD-PARTY-NOTICES.txt. The font licence is in public/font-license.txt.

## Resume skills and the extra ATS checklist

1. Open **ATS coach** and choose a job or paste a description.
2. Upload a text PDF, DOCX or TXT, or paste your résumé. Expand the skill count to review the detected terms. Use **Skill gaps** to see the matching lines, including résumé skills outside this job. Check the extraction for mistakes. For example, a specific database such as PostgreSQL can demonstrate SQL but knowing SQL alone does not establish PostgreSQL experience.
3. Tick skills you can demonstrate. Core groups include must-haves, tools and manually added terms. Alternatives count once. Preferred and soft skills appear separately. Checks stay in the browser for this job. They change readiness and learning priorities without increasing either résumé score. When a skill you know is missing, add only genuine evidence.
4. Select **Build learning plan** for ordered exercises, estimated part-time weeks, mini projects, links and a downloadable text plan. Some skills use a general template. Links open external sites only when clicked. Search links include the skill name.
5. Open **ATS checklist** below the main score. This secondary estimate uses the supplied 50/15/10/15/10 rubric for keywords, headings, contact and links, accomplishments and readability. The keyword split is 80% core and 20% preferred when both exist. Readability looks for damaged text and length without penalising non-English scripts. The total is capped at 20 below 100 words. The main ATS score retains its 45/25/15/15 breakdown and rewards actual work examples. Both are editing aids. Employers have different criteria.

### Optional Ollama support

The app works without Ollama. To try local model assistance, install Ollama on the same computer, start it and run `ollama pull qwen2.5:3b` once. The model download requires internet access and disk space. Keep Ollama running on its default local port.

In **Skill gaps**, expand **Check for more skills with Ollama**. On request the local server sends the job description to the fixed loopback address 127.0.0.1 on port 11434. The model may return suggestions that are wrong. Only terms found verbatim in the description survive filtering. Review and accept only genuine core requirements. **Draft with Ollama** in a learning plan sends just that skill name. It does not receive your résumé, account or profile. Review generated text before use. Generated steps are temporary, so use **Save plan** before leaving. Built-in plans stay available if the local model fails or takes more than two minutes. The model and its software are not bundled in this ZIP.

Implementation files include lib/skill-lexicon.ts, lib/gaps.ts, lib/learning.ts, app/gaps.tsx and local/ollama.mjs.
