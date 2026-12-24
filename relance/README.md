# Relance · When should you follow up?

**[Open Relance](https://relance-rayanbraccio.nurturingravioli64.chatgpt.site/)** · [Read the case study](https://relance-rayanbraccio.nurturingravioli64.chatgpt.site/#study) · [Inspect the decision rules](dist/core.js) · [Reproduce the comparison](study/benchmark.js)

**[Ouvrir Relance](https://relance-rayanbraccio.nurturingravioli64.chatgpt.site/)** · [Lire l’étude de cas en français](README.fr.md)

A recruiter promises a reply **by Friday**. You also set a reminder to call the repair shop **on Friday**. Which one goes on your list on Friday morning?

Relance puts the repair shop on the list. The recruiter still has the rest of the day to reply. If they give you a new deadline, the list updates and the original date stays in the history.

## Why I built it

At TikTok for Business I tracked pending cases, flagged delays and helped teams decide which requests needed attention first. I wanted to see how that approach could help with job applications, refunds and support requests. This is an independent project. All examples are fictional and use no internal platform data.

## Try it in a minute

1. Open the demo and select **Maison Atlas**. Two promised dates are visible in its history.
2. Select **Change date**, enter a future deadline and confirm. The refund moves to **Waiting**.
3. Switch to **Due** and select **Studio Forma**. Edit a draft in English or French, then copy it. Nothing is sent automatically.
4. Use **New follow-up** to start a personal list. A pasted excerpt can suggest a date, category, amount and reference. Check those fields before saving.

The demo resets on reload. Confirmed personal fields and history stay in local storage on the same browser profile. Pasted excerpts and draft edits are temporary. Anyone using the profile can see saved cases. Clearing site data removes them. There is no account, automated email, push notification, background sync or tracking in the application code. A calendar export creates a single event and does not update after import.

## What changes when dates mean different things?

On the simulated date of 18 March 2027, six of the twelve cases need a follow-up, four are waiting and two are closed. Three alternative rules isolate the effect of date interpretation and revisions. All methods exclude closed cases.

| Decision rule | Correct decisions | Missed | Too early | After closure |
| --- | ---: | ---: | ---: | ---: |
| Treat every date as a reminder | 10/12 | 0 | 2 | 0 |
| Treat every date as a promise | 10/12 | 2 | 0 | 0 |
| Keep the original date and ignore revisions | 10/12 | 0 | 2 | 0 |
| **Relance** | **12/12** | **0** | **0** | **0** |

For instance, case A5 starts with a 15 March invoice deadline. The supplier moves it to 20 March. A list that keeps only the first date would prompt a premature message on 18 March.

This is a deterministic check against a hand-written answer key. The cases deliberately exercise the rules. They provide no estimate of real-world accuracy, extraction quality or time saved. The [proposed usability test](study/protocol.md) includes data entry and compares two sets of six messages with each participant's existing method. No participant results have been collected.

## Run locally

The interface uses plain HTML, CSS and JavaScript. No build or package installation is required. Serve the static files locally with Python 3, then open [localhost](http://127.0.0.1:8000).

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Run the checks from this project directory with Node.js 20 or newer.

```sh
node --test tests/*.test.js
node study/benchmark.js
```

| Evidence | Files |
| --- | --- |
| Synthetic inboxes | [Set A](study/A.csv) · [Set B](study/B.csv) |
| Expected decisions | [Confirmed input fields](study/scenarios.csv) · [Answer key](study/answers.csv) |
| Methods | [Calendar logic and drafts](dist/core.js) · [Text suggestions](dist/parse.js) · [Test protocol](study/protocol.md) |
| Checks | [Calendar, messages and history](tests/core.test.js) · [Extraction](tests/parse.test.js) |

**Boundaries.** Calendar days include weekends. Numeric dates use day/month ordering or ISO format. A single date in a message can be an order date. Verify the proposed deadline. Business days and conflicting dates need manual review. Draft templates are bilingual. User-entered text is preserved in its original language.

Inter and Fraunces are distributed under their respective SIL Open Font Licenses in [fonts](dist/fonts).

[Rayan Braccio](https://rayanbraccio.com/en) · [Case 01 · Customer churn](https://github.com/rayanbraccio/customer-retention-revenue-assurance-audit) · [Case 02 · Platform enforcement](https://github.com/rayanbraccio/platform-enforcement-reliability-audit)
