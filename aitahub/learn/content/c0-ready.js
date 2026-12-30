/* Session 0: readiness self-check */
COURSE.add({
  id: "0", week: 0, type: "ready", title: "Readiness check", minutes: 8,
  objectives: [
    "Find out whether your Python and number sense are ready for Week 1",
    "Know exactly what to brush up on first, if anything"
  ],
  blocks: [
    { t: "p", html: "This course is <strong>Python-first</strong>. We don't teach you what a variable is, because the time is better spent on data. These seven questions take about five minutes and tell you honestly whether Week 1 will feel comfortable. <strong>Nothing here is graded</strong>, and you can move on whatever your result." },
    { t: "callout", kind: "tip", title: "No cheating yourself", html: "Answer without running anything. If you'd need to look it up, that's useful information." },
    { t: "h", text: "Python" },
    { t: "quiz", id: "q1", q: "What does this print?<pre class='codeblock' style='margin:8px 0 0'>x = [1, 2, 3]\nx.append(4)\nprint(len(x))</pre>",
      options: ["3", "4", "[1, 2, 3, 4]", "It raises an error"], answer: 1,
      why: "<code>append</code> adds one item to the end, so the list now has 4 items and <code>len</code> returns 4." , hint: "append changes the list in place before len is called."},
    { t: "quiz", id: "q2", q: "What does this print?<pre class='codeblock' style='margin:8px 0 0'>total = 0\nfor n in range(1, 4):\n    total += n\nprint(total)</pre>",
      options: ["3", "4", "6", "10"], answer: 2,
      why: "<code>range(1, 4)</code> gives 1, 2, 3 (the end is excluded), and 1 + 2 + 3 = 6.", hint: "range stops before its second number." },
    { t: "quiz", id: "q3", q: "What does this print?<pre class='codeblock' style='margin:8px 0 0'>def f(a, b=2):\n    return a * b\n\nprint(f(5))</pre>",
      options: ["5", "7", "10", "An error, because b is missing"], answer: 2,
      why: "<code>b</code> has a default of 2, so <code>f(5)</code> is 5 * 2 = 10.", hint: "Look at what a default argument does." },
    { t: "quiz", id: "q4", q: "What does this print?<pre class='codeblock' style='margin:8px 0 0'>d = {'a': 1}\nd['b'] = 2\nprint(list(d.keys()))</pre>",
      options: ["['a']", "['b']", "['a', 'b']", "[1, 2]"], answer: 2,
      why: "Assigning to a new key adds it to the dictionary. <code>keys()</code> lists the keys, not the values.", hint: "Keys are the labels, values are what they point to." },
    { t: "h", text: "Numbers and tools" },
    { t: "quiz", id: "q5", q: "A shop's order values are 2, 3, 3, 4 and 100 (rupees, in thousands). Which number best describes a <em>typical</em> order?",
      options: ["The mean (22.4)", "The median (3)", "The maximum (100)", "The sum (112)"], answer: 1,
      why: "One extreme value drags the mean far from where most orders sit. The median is robust to it. You'll use this idea all week.", hint: "Which summary is least affected by one huge value?" },
    { t: "quiz", id: "q6", q: "Which best describes an <strong>outlier</strong>?",
      options: ["Any value that is wrong", "A value that sits unusually far from the rest of the data, and may or may not be an error", "The largest value in a column", "A value that appears more than once"], answer: 1,
      why: "Outliers are unusual, not automatically wrong. A genuine ₹3 lakh order is an outlier and also true. Deciding which is which is a big part of the job.", hint: "Unusual isn't the same as incorrect." },
    { t: "quiz", id: "q7", q: "In a spreadsheet, a <strong>pivot table</strong> is mostly used to…",
      options: ["Fix spelling mistakes", "Summarise rows by category (totals, averages, counts)", "Draw a chart automatically", "Lock cells from editing"], answer: 1,
      why: "A pivot table groups rows and aggregates them. In pandas this becomes <code>groupby</code>, which you'll meet in Session 1.2.", hint: "Think group-and-total." },
    { t: "score", id: "score" },
    { t: "callout", kind: "note", title: "What happens next", html: "On the left is the whole course. Every session has theory you read, code you run, and checks that tell you exactly what's right or wrong. Your first session is <a href='#/s/1.1'>1.1 How data scientists actually work</a>." }
  ]
});
