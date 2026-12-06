# Privacy scan before the repository move

On December 4, 2026, the history scan found **zero confirmed matches for the personal details Eli specified and zero detected credentials**. The original repository was private at review time. The real-life sync feature, private artifact links, and personal references listed below still need Eli's release review.

## Changes and coverage

| Item | Result |
| --- | --- |
| Git history | Preserved all 254 commits and their parent relationships. All 49 original branches and both tags point to their corresponding rewritten commits. Scanned all 45 pull-request refs, including two merge previews unique to those refs. The branches and tags reach 252 commits. |
| Roster | Four invented players take the original slots. Tavren, Mirali, Corven, and Velori have distinct IDs. Updated 1,645 whole-name or ID occurrences across distinct Git file versions and another 27 in the archived game. |
| Body defaults | Height 175 cm, vertical jump 45 cm, default weight 75 kg. Replaced the three former values in all 60 versions of the main game file and in the archived game. Removed the identifying comment and updated the on-screen description. |
| Work | Two rec-career events now concern meetings and paperwork. Updated the speaker, replies, setting, seasonal labels, inbox matching, and help text. The busy and quiet weeks use the same schedule and effects. |
| Commit identity | Replaced 99 author fields and 77 committer fields with the verified GitHub noreply identity. Checked all 254 messages. None needed text changes. |
| Images and video | Reviewed 83 distinct standalone image versions and 26 embedded images outside the art folder. No still image needed removal. Three desktop recordings in the historical art review briefly showed the original roster. Removed all three from Git and their three copies from the ZIP. |
| Archived files | Rebuilt the historical mannequin review ZIP. Scrubbed its game HTML, checked the 14 text members, and verified the rebuilt archive's CRCs. The ZIP retains 100 of its original 103 members. |
| Snapshot comparison | Compared every historical tree against the original mirror, allowing only the intended replacements and recording removals. The main game matched the expected transformed bytes. Git's full object integrity check passed. |

## Scan results

Counts cover each distinct file version once, including files later deleted, and each commit's message and identity fields. The scan covered 1,028 reachable Git blobs, including 567 text blobs, plus the ZIP contents. It also checked file and ref names.

| Search | Confirmed findings |
| --- | ---: |
| Former author name, surname, personal email provider, or former email address | 0 |
| Four original player names or IDs, case-insensitive with whole-word boundaries | 0 |
| Former body measurements in metric and imperial forms | 0 |
| Former salutation or employment details tied to Eli | 0 |
| Named hometown or state identified as Eli's home | 0 |
| Personal phone number, street address, or postal box | 0 |
| Exposed token, password, or private key | 0 |

The education keyword returned 2,006 occurrences across repeated versions, including Lily's education, UI, and simulation fields. The state name occurred 61 times in a list of tournament cities. All 145 phone-shaped strings were two integer constants used by random-number and rendering code. A broad street-suffix search also matched arithmetic and descriptions of the volleyball court.

The offline credential scan used detect-secrets 1.5.0 and explicit token and private-key patterns. All 372 entropy flags were checksums. Package-integrity hashes accounted for 366 and art-asset hashes for six.

## Items for Eli to review

- The real-life sync integration can read personal training and measurements when connected. Private Claude artifact links remain in project text.
- The family characters and their dialogue now use invented names (Bare, Prez and Lily, renamed December 5, 2026). The Simulator also shows example and generated player names. Eli should review which of these are appropriate for release.
- The personal career retains gameplay skill ratings, a starting age, appearance settings, and family story events. Their real-world significance is uncertain.

## Game checks

The local npm test suite passed on the verified main tree, including save and reload, coaching, block timing, stage looks, and highlights. The pinned browser was unavailable. The tests used preinstalled Playwright and Chromium with the same game HTML loaded through a loopback URL. A fresh Simulator match started with the invented roster at desktop and phone widths. A career playthrough reached age 16.

## Open pull requests to restore

| Original PR | Branch | Title | Needs from Eli |
| --- | --- | --- | --- |
| #42 | `claude/eli-notes-dec4` | Log Eli's December 4 playtest notes | nothing |
| #43 | `claude/decisions-clock-length` | Record the clock, match-length and court-art decisions | nothing |

## Independent verification

The tested main commit is `9b306f62c11d321545c15c9446bf0574794eeac6`. Its game blob is `6f3cc6310f5c4a69592f0b3545bce9b930fc3a73`. The eleven tips below reach the full 252-commit branch and tag snapshot even after the report branch or main advances.

~~~text
9e75f6a6bcbd20b5fb57688a06769a5ba823f17c
95896354f8a80b025f4f87dd42974777957efb84
5a907f0b7e1690bedfd878a614346ad7e2137a6b
4556db1fab0cbc5c0dc4cb79ef604591c18ba136
1ca6fb9379e585a0345ffecae42e3b9663896936
0057ad7980f0fec27ae9aa35abc68c5df7eda4fb
23ddb8095b08622783aabef1e1596f95fdf9a0de
94ec6c736d04c49b212f38b72733091fb78cc7d1
d71d9e27737e56f03e023dfddf3aadee8f9b17dd
2c8222324f7bfe711090dbd3bdd79b0974a8ad78
076d459693daf792ddba7627fb7e08c3b930216e
~~~

Save those eleven hashes in a temporary file named `tips.txt`. From a full clone, use the following commands to reproduce the commit count, list every reachable object, and export the raw author, committer, and message fields.

~~~sh
git rev-list --stdin --count < tips.txt
git rev-list --objects --stdin < tips.txt > objects.txt
git log --stdin --format='%H%n%an <%ae>%n%cn <%ce>%n%B' < tips.txt > metadata.txt
~~~

Read each listed blob with `git cat-file blob <object-id>`. Use the private search terms from Eli's original request to scan text and metadata. Unpack the historical ZIP before scanning its members. A scan of a current checkout alone misses deleted material.
