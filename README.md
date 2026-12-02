# Receipts: American Political Corruption Tracker

A free, open, sourced record of reported corruption, conflicts of interest and abuses of power involving Donald Trump, his administration and Republican officials since **January 20, 2025**.

Built for [poidh bounty #1577](https://poidh.xyz/base/bounty/1577).

- **119 entries**, each with a link to the original reporting or public record
- Five labels kept apart: Documented fact, Official finding, Court ruling, Ongoing investigation, Allegation
- Timeline, search and filters, "follow the money" chart, relationship map, people and organization profiles, and a Sources page that credits every outlet
- Dataset: [`data/data.json`](data/data.json) and [`data/data.csv`](data/data.csv) (CC0)
- Code: MIT. No build step, no tracking, no accounts. Open `index.html` through any static server.

## Method
1. Leads come from public timelines, other open trackers, court and government pages, and outlet reporting.
2. `tools/check_links.py` opens every source. An entry stays only if the page loads and its own title and description support the headline. A dollar figure stays only if the same figure appears in the page text.
3. Labels follow what the source says. Claims remain allegations until a court, inspector general or similar body says otherwise. Indictments are events, not guilt.
4. Excerpts are each publisher's own short page description. Nothing is rewritten as if it were their reporting.

## Keep it current
```
python tools/add_entry.py URL --status Allegation --category "Donors & access" --date 2026-12-01 --who "Name;Org" --headline "Short factual headline"
python tools/build.py        # validate, sort, regenerate CSV
python tools/check_links.py  # weekly via GitHub Actions
```
Corrections and additions: open an issue or PR.

## Limits
Starting index, not the whole record. Paywalled and bot-blocked coverage is under-represented. It covers Trump, his administration and Republican officials by design, as the bounty asks. Listing is not a legal finding, and no publisher endorses this project.
