# Career Atlas Insights model card and demonstration guide

For the separate IT classifier and ranking model, see [IT matching](science/MODEL_CARD.md).

## Objective

Help a job seeker spend time on relevant listings and see reasons for a closer review. Ranking and anomaly review answer different questions. An alert never subtracts points from a candidate. The app makes no employer decisions.

## Data and assumptions

The training script uses a fixed seed to generate 1,200 ordinary descriptions. It creates 400 more to calibrate a threshold. The test data consists of 144 independently generated listings across 12 occupations, with four deliberately repeated rows. The splits share vocabulary and templates. This is a controlled software experiment. No real employer outcomes or confirmed fraud labels were used.

The web app independently accepts public listings, pasted descriptions and user-supplied CSV files. No private user data is fed back into Python training.

## Three scores a user sees

| Score | Inputs | Intended use |
| --- | --- | --- |
| Profile match | 60 points for detected skill coverage, 20 for experience, 20 for a target title | Discover jobs that overlap a profile. Missing experience data contributes 11 points |
| Insights priority | 70% of the match score plus 30 times cosine similarity and a bounded preference term | Order the current collection. Filters narrow the view without refitting the vectoriser |
| ATS coach | 45 points for weighted job terms, 25 for contextual evidence, 15 for impact and 15 for structure | Improve the selected résumé against one listing |

TF-IDF uses term frequency of one plus log count and an inverse document frequency of one plus log of (1 + corpus size) divided by (1 + document frequency), with the ratio inside the logarithm. Document vectors contain the job title twice and the description once. The query uses the target roles, skills and profile introduction. Terms unseen in the corpus contribute zero. Exact words and a dictionary can miss equivalent skills.

A preference heuristic sums smoothed log ratios of observed features in saved or tracked jobs against hidden jobs. It uses only present features, applies tanh and caps the contribution at six points either way. It is a feedback signal. Saving a job does not mean an interview took place.

## Review logic and safeguards

- An Isolation Forest uses 64 trees with 128 samples per tree. Each description is represented by uppercase letter share, repeated three-word phrase share, exclamations per token, digit share and links per token. The app evaluates exported trees without a Python API.
- The cutoff is the 97.5th percentile of the calibration scores, about 0.597. A second check requires at least one ratio to exceed its limit of 0.45, 0.26, 0.08, 0.16 or 0.04 respectively. Fewer than 20 Latin or numeric tokens skips this check. This is a limitation for short and multilingual descriptions.
- Salary checks group normalised titles with at least six distinct listings. They use the annual pay in lakhs, a median and a robust z-score with an absolute threshold of 3.5. With zero median absolute deviation, both a 50% and a ₹2 lakh difference must be exceeded. Location and experience differences can explain a flag.
- Duplicate rules identify equal title and URL or repeated employer, location, title and text. Separate rules check fee language, junior titles that mention five or more years and posting ages over 60 days. Review each source directly.
- An application marked Applied for 14 days triggers a follow-up suggestion. Overdue action dates exclude completed stages. A user must record replies and changes.

## Results and errors

| Test on synthetic jobs | Result |
| --- | --- |
| Writing-style alerts | 9 true positives, 3 missed cases, 132 true negatives, 0 false positives |
| Positive-class precision, recall and F1 | 1.00, 0.75 and 0.857 |
| Descriptions flagged for other reasons | 8 rows in duplicate pairs, 6 pay outliers and 4 payment requests |
| Ranking precision at five | 59 of 60 results were in the queried family for each of profile matching, text similarity and their combination |
| Python to browser model parity | All 144 scores agree within 1e-10 |

The three missed style examples were demo-0-11, demo-1-11 and demo-4-11. Some visibly unusual formats can still receive ordinary forest scores. The benchmark reuses the generator's skill vocabulary. Its near-perfect ranking metrics do not predict real search relevance. The comparison showed no advantage for the combined ranking on this dataset.

## Present this project in an interview

1. State the two decisions a job seeker faces. Which listing deserves time, and which details need verification?
2. Show the sample dataset and change the profile from analytics to teaching. Explain which terms move jobs up the ranking.
3. Click Pay outlier, open the sample HR Executive listing, and compare ₹30 LPA with the synthetic cohort median of ₹4.9 LPA. Explain why different seniority could be a valid reason.
4. Open the notebook. Explain what was trained, what was calibrated, which signals are explicit rules and why three cases were missed.
5. Describe the next study. Collect independent relevance judgements with permission, reserve unseen employers and later dates, then report ranking quality and review errors by language and occupation. Compare against a simple baseline before claiming any improvement.

A useful portfolio claim after reproducing the experiment is “I evaluated a job-ranking pipeline and an Isolation Forest on synthetic listings, inspected false negatives and verified that browser inference matched Python.” Avoid claims about placement rates, fraud prevention or recruiter scores.
