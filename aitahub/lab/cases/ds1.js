/* Case ds-1 · The Messy Customer Table (Level 1, one CSV, Python). */
(function () {
  "use strict";
  const AH = window.AH;
  const R = String.raw;
  const FILES = ["customers_raw.csv"];
  const LOAD = R`import pandas as pd
raw = pd.read_csv("customers_raw.csv")
`;
  /* Shared reference cleaning used by the checkers. */
  const REF = R`import pandas as pd, numpy as np
_raw = pd.read_csv('customers_raw.csv')
_map = {"Bangalore": "Bengaluru", "Bombay": "Mumbai", "New Delhi": "Delhi", "Madras": "Chennai"}
_clean = _raw.drop_duplicates().copy()
_clean['city'] = _clean['city'].str.strip().str.title().replace(_map)
_clean['segment'] = _clean['segment'].str.strip().str.title().fillna('Unknown')
_clean['age'] = _clean['age'].where(_clean['age'].between(16, 100))
`;

  AH.registerCase({
    id: "ds-1", files: FILES,
    setup() { return {}; },
    brief() {
      return {
        from: "Nisha Verma", title: "Head of CRM, Northwind Retail",
        subject: "Can you make sense of this customer export before Thursday's review?",
        body: "<p>Hi,</p><p>I pulled the customer list out of our CRM for the quarterly review and it is a mess. I know there are duplicates, some ages look wrong, and cities are spelled every way imaginable.</p><p>Before anyone builds a chart on it I need a clean table and an honest answer to one question: <b>which city has the most customers?</b> Someone already told the team it was a tie between Mumbai and Bengaluru, and I do not trust it.</p><p>The file is <code>customers_raw.csv</code> in your Files tab. Tell me what you changed and why, so I can defend it.</p><p>Thanks,<br>Nisha</p>"
      };
    },
    tools() {
      return [
        { id: "files", label: "Files", icon: "▤", render(p) { AH.LabTools.files(p, FILES); } },
        { id: "ticket", label: "Ticket", icon: "✉", render(p) { AH.LabTools.html(p, "<h3>Ticket NW-214</h3>" + AH.LabTools.msg("Nisha Verma", "Tue 09:12", "<p>Raw CRM export attached. Please do not edit the original: work on a copy and keep <code>raw</code> untouched so I can audit your changes.</p>") + AH.LabTools.msg("Karan (Analytics)", "Tue 09:40", "<p>FYI the CRM merged two systems last year, which is where the duplicate rows and the old city names come from. Bangalore / Bengaluru, Bombay / Mumbai, New Delhi / Delhi, Madras / Chennai are the same places.</p>") + "<h3>Rules of thumb agreed with CRM</h3><ul><li>Exact duplicate rows are safe to remove.</li><li>Ages under 16 or over 100 are data-entry errors: treat as missing, do not delete the customer.</li><li>A blank segment means <b>Unknown</b>, not Basic.</li></ul>"); } }
      ];
    },
    tasks: [
      {
        id: "t1", type: "gap", skills: ["data-profiling"], files: FILES,
        prompt: "<b>Warm-up: look before you touch.</b> Load the file and inspect it.",
        template: LOAD + "raw.___()",
        blanks: [{ q: "Which method prints every column's type and how many non-missing values it has?", options: ["head", "describe", "info", "shape"], answer: 2, why: { 0: "head() shows the first rows. It does not list types or missing counts.", 1: "describe() only summarises numeric columns, so it hides text columns and their gaps.", 3: "shape is an attribute holding (rows, columns). It is not something you call." } }],
        explain: "info() is the fastest first look: note that age and segment have fewer non-null values than the other columns."
      },
      {
        id: "t2", type: "gap", skills: ["data-profiling"], files: FILES,
        prompt: "<b>Warm-up: how many rows are exact repeats?</b>",
        template: LOAD + "n_dupes = int(raw.___().sum())\nprint(\"Exact duplicate rows:\", n_dupes)",
        blanks: [{ q: "Which method marks a row True when it is an exact copy of an earlier row?", options: ["drop_duplicates", "duplicated", "isna", "nunique"], answer: 1, why: { 0: "drop_duplicates() returns a new table with the repeats removed. Summing that would add up the values.", 2: "isna() marks missing values, not repeats.", 3: "nunique() counts distinct values per column." } }],
        explain: "25 of the 525 rows are exact copies. You'll remove them in a moment."
      },
      {
        id: "t3", type: "code", skills: ["data-profiling"], files: FILES,
        prompt: "<b>Profile the file.</b> Fill in the three numbers: rows in the file, distinct <code>customer_id</code> values, and customers with no age recorded.",
        starter: LOAD + R`
n_rows = ...                  # number of rows in the file
n_unique_customers = ...      # distinct customer_id values
n_missing_age = ...           # customers with no age recorded
print(n_rows, n_unique_customers, n_missing_age)
`,
        check: R`import pandas as pd, numpy as np
_raw = pd.read_csv('customers_raw.csv')
need('n_rows', 'n_unique_customers', 'n_missing_age')
isnum = lambda v: isinstance(v, (int, float, np.integer, np.floating)) and not isinstance(v, bool)
for name in ('n_rows', 'n_unique_customers', 'n_missing_age'):
    if not isnum(_ns[name]):
        check(False, '', "[[" + name + "]] still isn't a number. Replace the ... with code that computes it.")
        stop()
check(int(n_rows) == len(_raw), "n_rows is correct.", "[[n_rows]] should be the number of rows in the file. Try len(raw).")
check(int(n_unique_customers) == _raw['customer_id'].nunique(), "n_unique_customers is correct.", "[[n_unique_customers]] should count distinct ids. Try raw['customer_id'].nunique().")
check(int(n_missing_age) == int(_raw['age'].isna().sum()), "n_missing_age is correct.", "[[n_missing_age]] should count blanks in the age column. Try raw['age'].isna().sum().")
info("So 525 rows describe only 500 real customers: the rest are repeats.")`,
        hints: ["len(raw) gives the number of rows. Distinct ids: raw['customer_id'].nunique().", "Missing values: raw['age'].isna() marks them; .sum() counts the True values.", R`<code>n_rows = len(raw)</code><br><code>n_unique_customers = raw["customer_id"].nunique()</code><br><code>n_missing_age = int(raw["age"].isna().sum())</code>`],
        explain: "525 rows, 500 distinct customers, 45 blank ages. The difference between rows and distinct ids is your duplicate count."
      },
      {
        id: "t4", type: "code", skills: ["data-cleaning"], files: FILES, timeout: 60000,
        prompt: "<b>Clean it.</b> Build <code>clean</code> without touching <code>raw</code>: drop exact duplicates; standardise <code>city</code> (strip spaces, Title Case, then merge the old names using the ticket); tidy <code>segment</code> (same case and spacing rules, blanks become <code>Unknown</code>); and set impossible ages (under 16 or over 100) to missing.",
        starter: LOAD + R`
clean = raw.drop_duplicates().copy()

city_map = {"Bangalore": "Bengaluru", "Bombay": "Mumbai", "New Delhi": "Delhi", "Madras": "Chennai"}

# 1. city: strip spaces, Title Case, then merge old names with city_map
clean["city"] = ...

# 2. segment: strip spaces, Title Case, blanks become "Unknown"
clean["segment"] = ...

# 3. age: keep values between 16 and 100, everything else becomes missing
clean["age"] = ...

print(len(clean), clean["city"].nunique())
`,
        check: REF + R`need('clean', 'raw')
check(len(raw) == len(_raw), "raw is untouched.", "You changed [[raw]]. Work on the copy, [[clean]], so the original stays auditable.")
if not check(isinstance(clean, pd.DataFrame), "clean is a table.", "[[clean]] should be a DataFrame."):
    stop()
check(len(clean) == len(_clean), f"{len(_clean)} distinct customer rows.", f"Expected {len(_clean)} rows after dropping exact duplicates; you have {len(clean)}.")
check(clean['customer_id'].is_unique, "Each customer appears once.", "Some customer_id values still repeat.")
cities = set(map(str, clean['city'].unique()))
check(cities == set(_clean['city'].unique()), "Cities are standardised to: " + ", ".join(sorted(cities)), "Cities should end up as exactly " + str(sorted(_clean['city'].unique())) + ". You have " + str(sorted(cities)) + ". Did you strip, Title Case and then apply city_map?")
segs = set(map(str, clean['segment'].unique()))
check(segs == {'Basic', 'Standard', 'Premium', 'Unknown'}, "Segments: Basic, Standard, Premium, Unknown.", "Segments should be Basic, Standard, Premium, Unknown. You have " + str(sorted(segs)) + ".")
ages = clean['age']
check(bool(ages.dropna().between(16, 100).all()), "No impossible ages remain.", "Some ages are still under 16 or over 100. Use .where(clean['age'].between(16, 100)).")
check(int(ages.isna().sum()) == int(_clean['age'].isna().sum()), "Missing ages: only the real blanks plus the impossible values.", "Expected " + str(int(_clean['age'].isna().sum())) + " missing ages (original blanks plus impossible values), you have " + str(int(ages.isna().sum())) + ". Impossible ages should become missing, not be dropped or filled.")`,
        hints: ["Chain string methods: clean['city'].str.strip().str.title() and then .replace(city_map).", "For segment add .fillna('Unknown') after the string methods. For age: clean['age'].where(condition) keeps values where the condition is True and turns the rest into NaN.", R`<code>clean["city"] = clean["city"].str.strip().str.title().replace(city_map)</code><br><code>clean["segment"] = clean["segment"].str.strip().str.title().fillna("Unknown")</code><br><code>clean["age"] = clean["age"].where(clean["age"].between(16, 100))</code>`],
        explain: "500 customers, 6 cities, 4 segment labels. Notice what you did not do: you didn't delete customers with bad ages or fill blanks with guesses. You flagged them as missing."
      },
      {
        id: "t5", type: "code", skills: ["groupby-analysis"], files: FILES,
        prompt: "<b>Answer Nisha's question.</b> Using <code>clean</code>, count customers per city (biggest first) in <code>city_counts</code>, and store the winner's name in <code>top_city</code>.",
        starter: R`# uses the clean table from the previous checkpoint
city_counts = ...   # customers per city, biggest first
top_city = ...      # the city with the most customers
print(city_counts)
`,
        check: REF + R`need('city_counts', 'top_city')
exp = _clean['city'].value_counts()
if not check(isinstance(city_counts, pd.Series), "city_counts is a Series.", "[[city_counts]] should be a Series indexed by city. Try clean['city'].value_counts()."):
    stop()
check(set(city_counts.index) == set(exp.index), "All six cities are present.", "Expected cities " + str(sorted(exp.index)) + ". Are you counting on [[clean]] rather than [[raw]]?")
check(all(int(city_counts.get(k, -1)) == int(v) for k, v in exp.items()), "Counts are correct.", "The counts don't match the cleaned data. Make sure you used [[clean]] after all cleaning steps.")
check(list(city_counts.index)[:1] == list(exp.index)[:1], "Sorted biggest first.", "Sort from biggest to smallest (value_counts does this by default).")
check(str(top_city) == str(exp.index[0]), f"top_city = {exp.index[0]}.", "[[top_city]] should be the name of the city with the most customers.")`,
        hints: ["value_counts() on a column counts each distinct value and sorts biggest first.", "The first index entry of that result is the winner: city_counts.index[0].", R`<code>city_counts = clean["city"].value_counts()</code><br><code>top_city = city_counts.index[0]</code>`],
        explain: "Bengaluru leads with 143 customers, ahead of Mumbai on 121. The “tie” only existed because nobody merged Bangalore into Bengaluru or removed the duplicates."
      },
      {
        id: "t6", type: "choice", skills: ["data-storytelling"],
        prompt: "A teammate counted the raw file after only fixing upper and lower case, and reported that <b>Mumbai and Bengaluru tie at 99 customers</b>. Which correction belongs in your note to Nisha?",
        options: [
          { id: "a", text: "Bengaluru leads Mumbai, 143 to 121. Merging “Bangalore” into Bengaluru and “Bombay” into Mumbai and removing duplicate rows breaks the tie." },
          { id: "b", text: "They really do tie. The spelling variants are just noise." },
          { id: "c", text: "Mumbai leads, because Bombay customers are extra customers." },
          { id: "d", text: "Delhi is biggest once New Delhi is merged in." }
        ],
        correct: () => "a",
        why: (v) => ({ b: "Look at your own city_counts: the variants are real customers recorded under older names, so they change the answer.", c: "Bombay is the old name of Mumbai, and Bangalore is the old name of Bengaluru. Both gain customers when merged, and Bengaluru gains more.", d: "Delhi has 86 customers once merged, well behind Bengaluru and Mumbai." }[v]),
        hints: ["Compare the numbers in your own city_counts with the tie the teammate reported.", "Which city gained more customers from its old spelling, and what does that do to the ranking?", "Statement <b>a</b>."],
        explain: () => "Correct. Cleaning changed the answer, which is exactly why it is worth reporting what you changed."
      },
      {
        id: "t7", type: "memo", skills: ["data-storytelling"], minWords: 50, rows: 8,
        prompt: "<b>Deliverable: the note to Nisha.</b> In 4–6 sentences, say what you found in the raw file, what you changed and why, and the answer to her question.",
        rubric: () => [
          { id: "dup", label: "Mentions the duplicate rows", test: (t) => /duplicate|repeat/i.test(t) },
          { id: "n", label: "States the number of real customers (500)", test: (t) => /\b500\b/.test(t) },
          { id: "city", label: "Explains the city clean-up (old names or spellings merged)", test: (t) => /spell|standardi[sz]|variant|merge|bangalore|bombay|old name/i.test(t) },
          { id: "age", label: "Explains how impossible or missing ages were handled", test: (t) => /age/i.test(t) && /missing|impossible|invalid|error|blank|null/i.test(t) },
          { id: "top", label: "Names the city with the most customers", test: (t) => /bengaluru/i.test(t) }
        ],
        model: () => "<p><i>Hi Nisha, the raw export had 525 rows but only 500 real customers, because 25 rows were exact duplicates, which I removed. City names came in 22 spellings; after trimming and fixing case, I merged the old names (Bangalore, Bombay, New Delhi, Madras) into their current ones, which leaves six cities. Ages under 16 or over 100 were data-entry errors, so I set them to missing rather than deleting the customers, and blank segments are labelled Unknown. With that done, Bengaluru has the most customers (143), ahead of Mumbai (121): the earlier “tie” came from counting the old spellings separately. The original file is untouched, and my cleaned table is a copy.</i></p>"
      }
    ],
    debrief() {
      return "<p><b>What a senior analyst would also do:</b></p><ul><li>Ask the CRM owner <i>why</i> duplicates and old city names exist, and fix it at the source.</li><li>Keep a written log of every cleaning rule, so the table can be rebuilt next quarter.</li><li>Check whether the 47 missing ages are random or clustered in one segment or city before using age in any analysis.</li></ul>";
    }
  });
})();
