const { useState, useEffect, useMemo } = React;

const CATEGORIES = [
  { id: "food", label: "Food", color: "#C17F59" },
  { id: "transport", label: "Transport", color: "#7C8B94" },
  { id: "shopping", label: "Shopping", color: "#8874A3" },
  { id: "bills", label: "Bills", color: "#B4482F" },
  { id: "fun", label: "Fun", color: "#4A5D4E" },
  { id: "other", label: "Other", color: "#A69B8D" },
];

const catMap = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
const STORAGE_KEY = "ledger_expenses_v1";
const FEEDBACK_EMAIL = "YOUR_EMAIL@example.com"; // <-- replace with your real email before deploying

function todayISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

function fmtMoney(n) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDateHeading(iso) {
  const d = new Date(iso + "T00:00:00");
  const today = todayISO();
  const yest = new Date();
  yest.setDate(yest.getDate() - 1);
  const yestISO = yest.toISOString().slice(0, 10);
  if (iso === today) return "Today";
  if (iso === yestISO) return "Yesterday";
  return d.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
}

function loadExpenses() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveExpenses(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    return true;
  } catch (e) {
    return false;
  }
}

function ExpenseLedger() {
  const [expenses, setExpenses] = useState(() => loadExpenses());
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [category, setCategory] = useState("food");
  const [date, setDate] = useState(todayISO());
  const [saveError, setSaveError] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackMood, setFeedbackMood] = useState(null);
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackSent, setFeedbackSent] = useState(false);

  const sendFeedback = () => {
    const moodLabel = { good: "🙂 Good", ok: "😐 Okay", bad: "🙁 Not great" }[feedbackMood] || "No rating given";
    const subject = encodeURIComponent("Ledger app feedback");
    const body = encodeURIComponent(`Rating: ${moodLabel}\n\n${feedbackText || "(no message)"}`);
    window.location.href = `mailto:${FEEDBACK_EMAIL}?subject=${subject}&body=${body}`;
    setFeedbackSent(true);
  };

  const persist = (list) => {
    const ok = saveExpenses(list);
    setSaveError(!ok);
  };

  const addExpense = (e) => {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return;
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      amount: amt,
      category,
      note: note.trim(),
      date,
    };
    const next = [entry, ...expenses];
    setExpenses(next);
    persist(next);
    setAmount("");
    setNote("");
  };

  const deleteExpense = (id) => {
    const next = expenses.filter((x) => x.id !== id);
    setExpenses(next);
    persist(next);
  };

  const todayTotal = useMemo(
    () => expenses.filter((x) => x.date === todayISO()).reduce((s, x) => s + x.amount, 0),
    [expenses]
  );

  const last7 = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const total = expenses.filter((x) => x.date === iso).reduce((s, x) => s + x.amount, 0);
      days.push({ iso, total, label: d.toLocaleDateString(undefined, { weekday: "narrow" }) });
    }
    return days;
  }, [expenses]);

  const maxDay = Math.max(1, ...last7.map((d) => d.total));

  const grouped = useMemo(() => {
    const map = {};
    for (const x of expenses) {
      if (!map[x.date]) map[x.date] = [];
      map[x.date].push(x);
    }
    return Object.entries(map).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [expenses]);

  return React.createElement(
    "div",
    { style: { fontFamily: "'Inter', -apple-system, sans-serif", background: "#FAFAF7", color: "#1F2421", minHeight: "100vh", maxWidth: 560, margin: "0 auto" } },

    // Today strip
    React.createElement(
      "div",
      { style: { padding: "32px 24px 20px", borderBottom: "1px solid #E4E0D4" } },
      React.createElement("div", { style: { fontSize: 13, color: "#5C6B62", letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 6 } }, "Spent today"),
      React.createElement("div", { className: "num", style: { fontSize: 44, fontWeight: 600, lineHeight: 1, letterSpacing: "-0.02em" } }, `$${fmtMoney(todayTotal)}`),
      React.createElement(
        "div",
        { style: { display: "flex", gap: 6, alignItems: "flex-end", height: 40, marginTop: 20 } },
        last7.map((d) =>
          React.createElement(
            "div",
            { key: d.iso, style: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 } },
            React.createElement(
              "div",
              { style: { width: "100%", height: 28, display: "flex", alignItems: "flex-end", background: "#F1EFE7", borderRadius: 3, overflow: "hidden" } },
              React.createElement("div", {
                className: "bar-fill",
                title: `$${fmtMoney(d.total)}`,
                style: { width: "100%", height: `${Math.max(6, (d.total / maxDay) * 100)}%`, background: d.iso === todayISO() ? "#4A5D4E" : "#C9C2AF" },
              })
            ),
            React.createElement("div", { style: { fontSize: 10, color: "#8A8578" } }, d.label)
          )
        )
      )
    ),

    // Quick add form
    React.createElement(
      "form",
      { onSubmit: addExpense, style: { padding: "20px 24px", borderBottom: "1px solid #E4E0D4" } },
      React.createElement(
        "div",
        { style: { display: "flex", gap: 10, marginBottom: 12 } },
        React.createElement(
          "div",
          { style: { position: "relative", flex: "0 0 120px" } },
          React.createElement("span", { className: "num", style: { position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#8A8578", fontSize: 16 } }, "$"),
          React.createElement("input", {
            className: "row-input num",
            type: "number",
            step: "0.01",
            min: "0",
            inputMode: "decimal",
            placeholder: "0.00",
            value: amount,
            onChange: (e) => setAmount(e.target.value),
            style: { width: "100%", boxSizing: "border-box", padding: "10px 12px 10px 24px", fontSize: 16, border: "1px solid #DCD6C6", borderRadius: 8, background: "#fff", color: "#1F2421" },
          })
        ),
        React.createElement("input", {
          className: "row-input",
          type: "text",
          placeholder: "What was it for?",
          value: note,
          onChange: (e) => setNote(e.target.value),
          style: { flex: 1, boxSizing: "border-box", padding: "10px 12px", fontSize: 15, border: "1px solid #DCD6C6", borderRadius: 8, background: "#fff", color: "#1F2421" },
        })
      ),
      React.createElement(
        "div",
        { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" } },
        React.createElement(
          "div",
          { style: { display: "flex", gap: 6, flexWrap: "wrap" } },
          CATEGORIES.map((c) =>
            React.createElement(
              "button",
              {
                key: c.id,
                type: "button",
                className: "cat-btn",
                "aria-pressed": category === c.id,
                onClick: () => setCategory(c.id),
                style: {
                  display: "flex", alignItems: "center", gap: 5, padding: "6px 10px", borderRadius: 20,
                  border: category === c.id ? `1.5px solid ${c.color}` : "1.5px solid transparent",
                  background: category === c.id ? `${c.color}1A` : "#F1EFE7",
                  fontSize: 12, color: "#1F2421", cursor: "pointer",
                },
              },
              React.createElement("span", { style: { width: 7, height: 7, borderRadius: "50%", background: c.color, display: "inline-block" } }),
              c.label
            )
          )
        ),
        React.createElement(
          "button",
          { type: "submit", style: { padding: "10px 18px", borderRadius: 8, border: "none", background: "#4A5D4E", color: "#FAFAF7", fontSize: 14, fontWeight: 600, cursor: "pointer", flexShrink: 0 } },
          "Add"
        )
      ),
      React.createElement(
        "div",
        { style: { marginTop: 10 } },
        React.createElement("input", {
          type: "date",
          value: date,
          max: todayISO(),
          onChange: (e) => setDate(e.target.value),
          style: { fontSize: 12, color: "#8A8578", border: "none", background: "transparent", cursor: "pointer", fontFamily: "'Inter', sans-serif" },
        })
      )
    ),

    // Ledger list
    React.createElement(
      "div",
      { style: { padding: "8px 24px 40px" } },
      grouped.length === 0
        ? React.createElement("div", { style: { padding: "48px 0", textAlign: "center", color: "#8A8578", fontSize: 14 } }, "Nothing logged yet. Add your first expense above.")
        : grouped.map(([iso, items]) => {
            const dayTotal = items.reduce((s, x) => s + x.amount, 0);
            return React.createElement(
              "div",
              { key: iso, style: { marginTop: 20 } },
              React.createElement(
                "div",
                { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", borderBottom: "1px solid #E4E0D4", paddingBottom: 6, marginBottom: 4 } },
                React.createElement("div", { style: { fontSize: 13, fontWeight: 600, color: "#5C6B62" } }, fmtDateHeading(iso)),
                React.createElement("div", { className: "num", style: { fontSize: 13, color: "#8A8578" } }, `$${fmtMoney(dayTotal)}`)
              ),
              items.map((x) => {
                const c = catMap[x.category] || catMap.other;
                return React.createElement(
                  "div",
                  { key: x.id, className: "exp-row", style: { display: "flex", alignItems: "center", gap: 10, padding: "9px 4px", borderRadius: 6 } },
                  React.createElement("span", { style: { width: 8, height: 8, borderRadius: "50%", background: c.color, flexShrink: 0 } }),
                  React.createElement(
                    "div",
                    { style: { flex: 1, minWidth: 0 } },
                    React.createElement("div", { style: { fontSize: 14, color: "#1F2421", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, x.note || c.label),
                    x.note && React.createElement("div", { style: { fontSize: 11, color: "#8A8578" } }, c.label)
                  ),
                  React.createElement("div", { className: "num", style: { fontSize: 14, fontWeight: 500, color: "#1F2421" } }, `$${fmtMoney(x.amount)}`),
                  React.createElement(
                    "button",
                    {
                      className: "del-btn",
                      "aria-label": `Delete ${x.note || c.label}`,
                      onClick: () => deleteExpense(x.id),
                      style: { border: "none", background: "transparent", color: "#B4482F", fontSize: 16, cursor: "pointer", padding: "2px 6px", lineHeight: 1 },
                    },
                    "\u00d7"
                  )
                );
              })
            );
          }),
      saveError && React.createElement("div", { style: { marginTop: 16, fontSize: 12, color: "#B4482F" } }, "Couldn't save \u2014 your browser storage may be full or disabled.")
    ),

    // Feedback section
    React.createElement(
      "div",
      { style: { padding: "0 24px 40px", borderTop: "1px solid #E4E0D4" } },
      !feedbackOpen
        ? React.createElement(
            "button",
            {
              onClick: () => { setFeedbackOpen(true); setFeedbackSent(false); },
              style: { marginTop: 20, background: "transparent", border: "none", color: "#5C6B62", fontSize: 13, cursor: "pointer", padding: 0, textDecoration: "underline", textUnderlineOffset: 3 },
            },
            "How's the app working for you? Send feedback"
          )
        : React.createElement(
            "div",
            { style: { marginTop: 20, padding: 16, background: "#F1EFE7", borderRadius: 10 } },
            feedbackSent
              ? React.createElement(
                  "div",
                  null,
                  React.createElement("div", { style: { fontSize: 14, marginBottom: 10 } }, "Thanks! Your mail app should have opened with a message ready to send."),
                  React.createElement(
                    "button",
                    { onClick: () => { setFeedbackOpen(false); setFeedbackText(""); setFeedbackMood(null); }, style: { fontSize: 12, color: "#5C6B62", background: "transparent", border: "none", cursor: "pointer", textDecoration: "underline", padding: 0 } },
                    "Close"
                  )
                )
              : React.createElement(
                  React.Fragment,
                  null,
                  React.createElement("div", { style: { fontSize: 13, fontWeight: 600, marginBottom: 10, color: "#1F2421" } }, "How's it going?"),
                  React.createElement(
                    "div",
                    { style: { display: "flex", gap: 8, marginBottom: 12 } },
                    [
                      { id: "good", emoji: "🙂", label: "Good" },
                      { id: "ok", emoji: "😐", label: "Okay" },
                      { id: "bad", emoji: "🙁", label: "Not great" },
                    ].map((m) =>
                      React.createElement(
                        "button",
                        {
                          key: m.id,
                          onClick: () => setFeedbackMood(m.id),
                          "aria-pressed": feedbackMood === m.id,
                          style: {
                            padding: "8px 14px", borderRadius: 20, fontSize: 13, cursor: "pointer",
                            border: feedbackMood === m.id ? "1.5px solid #4A5D4E" : "1.5px solid #DCD6C6",
                            background: feedbackMood === m.id ? "#4A5D4E1A" : "#fff",
                            color: "#1F2421",
                          },
                        },
                        `${m.emoji} ${m.label}`
                      )
                    )
                  ),
                  React.createElement("textarea", {
                    placeholder: "Anything confusing, missing, or that you'd want changed?",
                    value: feedbackText,
                    onChange: (e) => setFeedbackText(e.target.value),
                    rows: 3,
                    style: { width: "100%", boxSizing: "border-box", padding: 10, fontSize: 14, border: "1px solid #DCD6C6", borderRadius: 8, fontFamily: "'Inter', sans-serif", resize: "vertical", marginBottom: 10 },
                  }),
                  React.createElement(
                    "div",
                    { style: { display: "flex", gap: 10 } },
                    React.createElement(
                      "button",
                      { onClick: sendFeedback, style: { padding: "8px 16px", borderRadius: 8, border: "none", background: "#4A5D4E", color: "#FAFAF7", fontSize: 13, fontWeight: 600, cursor: "pointer" } },
                      "Send"
                    ),
                    React.createElement(
                      "button",
                      { onClick: () => setFeedbackOpen(false), style: { padding: "8px 16px", borderRadius: 8, border: "1px solid #DCD6C6", background: "transparent", color: "#5C6B62", fontSize: 13, cursor: "pointer" } },
                      "Cancel"
                    )
                  )
                )
          )
    )
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(ExpenseLedger));

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch(() => {});
  });
}
