# Trace · Local language model

Trace proposes one of six operational checks from a short French or English description. It can abstain. A person reviews the proposal. The classification step has no access to the data tables and generates no factual claims.

## Method

The training set contains 640 hand-written synthetic examples, including requests outside the supported tasks. There are 639 distinct strings because “anomalies” is identical in French and English. No internal platform records, pasted files or visitor questions are used for training.

The training script lowercases the text, removes accents and common words, then represents each word by character sequences three to five letters long, including word boundaries. A binary TF-IDF vector is normalized to unit length. A multinomial logistic regression learns weights over 6,890 features for six tasks plus a fallback class. All weights, the vocabulary and stop words ship with the application. Browser inference uses ordinary JavaScript with no external service.

The first 4,096 characters are considered. A weak score, a narrow gap between the top two classes, or sparse known features trigger abstention. Scores are uncalibrated. A separate rule extracts an explicit duration in calendar hours when possible. Multiple conflicting durations and mentions of business days are left to the user.

## Check the shipped model

Run from the project root using Node.js 20 or newer.

```sh
node --test tests/nlp.test.mjs
node training/evaluate.mjs
```

To retrain, use Python 3.12 with scikit-learn 1.8.0. This overwrites `dist/model.mjs`.

```sh
OPENBLAS_NUM_THREADS=1 python training/train.py
node training/evaluate.mjs
```

## Held-out synthetic evaluation

The evaluation contains five French and five English requests per label. These examples were written separately after training and checked against the training file for exact repeats. They were evaluated with the exported browser model.

| Requested check | Correct responses | Abstentions on supported requests |
|---|---:|---:|
| Appeals | 10/10 | 0 |
| Refunds | 9/10 | 1 |
| Reopened tickets | 9/10 | 1 |
| Delays | 8/10 | 2 |
| Duplicates | 8/10 | 2 |
| Outliers | 9/10 | 1 |
| Unsupported | 10/10 | — |

The model classified 53 of 60 supported prompts correctly and abstained on the remaining seven. It declined all ten unsupported prompts. Overall 63 of 70 outputs matched the labels. For instance, “Depuis quand nos clients patientent-ils ?” was too indirect to trigger a delay check.

This is a small, author-written evaluation. It does not measure operational error rates, the accuracy of the downstream rules, or the effectiveness of the duration parser. Alternative wording, unsupported domains, negation, several intents in one prompt or seeing domain vocabulary in an unrelated question may produce incorrect suggestions. The model cannot answer arbitrary questions, run queries or infer causes. Test the checks and review suggestions before relying on them.
