# Career Atlas IT matching

## Intended use

Help a job seeker explore a filtered list of openings, understand a skills gap and decide which employer descriptions to read. All categories remain available, including uncertain ones. Avoid using this model to screen people, assess qualifications or estimate the probability of a job offer.

## What is measured

The classifier predicts a category from a title. It uses 349 public title records gathered on 21 December 2026 from search results for employer listings on Greenhouse (205), Ashby (76) and Lever (68). The CSV contains title, an AI-assigned family, board slug, source URL and collection date. The sample deliberately covers ten IT families and a catch-all class. It includes titles from outside India. These metadata are for modelling only and have no guarantee of current availability. The live feed uses separate location and date checks.

Labels are weak supervision. Searches targeted English job families and omit many ambiguous titles. There was no independent expert review. Definitions are in the table below. Title information alone can miss what an employer actually needs.

| Code | Scope |
| --- | --- |
| analytics | Analytics, reporting and BI |
| pipelines | Data and analytics engineering |
| ai | Machine learning, data science and AI |
| software | Backend and full stack |
| interfaces | Frontend and mobile |
| cloud | Platform, DevOps and reliability |
| testing | QA and test automation |
| security | Cybersecurity and security operations |
| support | Technical support and service desk |
| enterprise | Enterprise applications, ERP and CRM |
| other | Remaining titles, including non-IT roles |

Lowercasing, stripping punctuation except + and #, and collapsing whitespace leave 262 distinct titles on 185 boards. An exact duplicate keeps the first record. Conflicting labels fail validation. The five cross-validation folds keep board slugs together after deduplication. Grouping reduces leakage but cannot remove templates shared across companies or different slugs for one company. All learned text features are fit again within each training fold. The IDF and word vocabulary never use held-out titles.

| Method | Out-of-fold accuracy | Macro F1 |
| --- | ---: | ---: |
| Training majority | 11.07% | 0.0293 |
| Fixed title keywords | 77.48% | 0.8089 |
| Complement Naive Bayes | 82.44% | 0.8121 |
| Balanced linear SVM | 88.93% | 0.8908 |

The SVM got 233 of 262 correct. Fold accuracy ranged from 81.13% to 94.34%. We used these same folds to compare methods. Performance on a fresh population is unknown. See the confusion matrix, family precision/recall and raw predictions in the model directory. For example, mixed testing and software titles can be misclassified even with a large margin.

The fitted features combine words and within-word character 3-grams and 4-grams with boundary markers. Terms in fewer than two training documents are removed. The text vector uses sublinear term frequency and smoothed inverse document frequency with L2 normalisation. We refit the balanced linear SVM on the full set for use in the browser. The exported weights use seven decimal places. The TypeScript test compares Python decision scores on all distinct titles. This verifies inference, separate from generalisation.

The app shows **Needs review** if no known feature fires or the first two decision scores differ by less than 0.20. A gap is uncalibrated. Applying only the margin cutoff to the out-of-fold results retains 232 titles (88.55%) with 94.4% accuracy on that subset. No abstentions were removed from the main results above.

## Ranking and preference learning

1. Use the current Discover results, the user's CSV or the separate practice set. Remove expired jobs, exact duplicate keys and fee warnings. A listing can pass these checks and still be unsafe or stale.
2. Extract skill mentions with aliases and rules. Compare coverage (60 points) and corpus TF-IDF cosine similarity (15). The text index weights the title twice. Target phrases get up to 15 points, with 70% credit for a related IT family. Meeting the minimum years earns 10, unknown requirements earn 5 and falling short earns zero. Remove unprovided sections from the denominator. An index based on just one input such as years is weak evidence.
3. With at least one like and one pass, train a pairwise logistic model in the browser. Use the most recent 32 votes per side and normalised binary features for category, mode and up to 32 skills. Average the gradient of the log sigmoid of the liked score minus the passed score over all pairs. Apply 36 full-batch updates with step 0.8 and L2 shrinkage of 0.94 per step. Bound the adjustment to ±10 using the hyperbolic tangent. Clamp the final score to 0–100. With no inputs show no score and order by feedback, then date and title.
4. The skill preview counts how many more jobs reach 70% mention coverage with one additional skill. It leaves the profile untouched. Neither this threshold nor a fit score establishes eligibility. The extractor can miss alternatives, proficiency, negations, synonyms and required versus preferred wording.

The fictional ranking exercise includes ten authored scenarios and 22 invented jobs, with grades 0, 1 and 2. It uses the real scorer and empty vote histories. The skill overlap baseline scored 0.8667 precision@3, 0.8167 recall@5 and 0.9239 nDCG@5. Career Atlas scored 0.9333, 0.8467 and 0.9398 respectively. The scenarios and judgments were authored for this project. The small improvement is descriptive only. Feedback effects are covered by behavioural tests. No measured effect on real users, applications, interviews or offers is available.

## Privacy and evaluation

The classifier uses public title metadata only. The IT matching screen reads uploaded documents on device and uses a temporary list of skills. Saved job feedback is specific to the current workspace. Users may undo a vote or disable the ranking adjustment. Practice and CSV votes are temporary. Opening external searches or using a job feed may send search terms to that provider. Keep personal details out of search terms. Do not commit user profiles, vote histories, job notes, raw résumés or account data.

For an independent study, freeze this model and evaluate fresh labels across languages, regions and seniority. Have two reviewers rate relevance blind to model order. With consent, hold out future judgments per user to compare with and without feedback. Report confidence intervals, coverage and worst-group results. Check stale and duplicate jobs separately. Revalidate abstention thresholds after changing the dataset.

## Reproduction

In the local release, install Python 3.12 and Node.js 24 for development. From the project root in a virtual environment, run the commands below. The app uses the included trained models and runs without Python. Use a separate output directory for exploratory models.

```sh
python -m pip install -r science/requirements.txt
python science/train_roles.py --out trial-model
npm ci
node --import tsx science/evaluate_ranker.mjs
npm run build
npm test
```

Run the training script without the output flag to update the bundled model. Append `--write` to the evaluation command to update the ranking report. Then rebuild and retest. The executed notebook in this directory also trains an isolated model in a temporary directory and verifies the saved metrics.
