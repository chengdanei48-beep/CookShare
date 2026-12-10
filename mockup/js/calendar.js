/*
 * カレンダー描画の共通ロジック(マイページ S-004 / 他ユーザーのレシピカレンダー S-006 で共用)。
 * 当月を表示し、◀▶で前月/翌月に切り替える。マークのある日をクリックするとコールバックを呼ぶ。
 */
function createCalendar(containerEl, options) {
  const state = {
    year: options.year,
    month: options.month // 0-11
  };
  const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function dateStr(y, m, d) {
    return `${y}-${pad(m + 1)}-${pad(d)}`;
  }

  function render() {
    containerEl.innerHTML = "";

    const header = document.createElement("div");
    header.className = "calendar-header";
    const prevBtn = document.createElement("button");
    prevBtn.className = "btn secondary small";
    prevBtn.textContent = "◀ 前月";
    prevBtn.addEventListener("click", () => {
      state.month -= 1;
      if (state.month < 0) {
        state.month = 11;
        state.year -= 1;
      }
      render();
    });

    const nextBtn = document.createElement("button");
    nextBtn.className = "btn secondary small";
    nextBtn.textContent = "翌月 ▶";
    nextBtn.addEventListener("click", () => {
      state.month += 1;
      if (state.month > 11) {
        state.month = 0;
        state.year += 1;
      }
      render();
    });

    const label = document.createElement("span");
    label.className = "month-label";
    label.textContent = `${state.year}年${state.month + 1}月`;

    header.appendChild(prevBtn);
    header.appendChild(label);
    header.appendChild(nextBtn);
    containerEl.appendChild(header);

    const grid = document.createElement("div");
    grid.className = "calendar-grid";
    WEEKDAYS.forEach((w) => {
      const el = document.createElement("div");
      el.className = "weekday";
      el.textContent = w;
      grid.appendChild(el);
    });

    const firstDay = new Date(state.year, state.month, 1);
    const daysInMonth = new Date(state.year, state.month + 1, 0).getDate();
    const startWeekday = firstDay.getDay();

    for (let i = 0; i < startWeekday; i++) {
      const el = document.createElement("div");
      el.className = "calendar-day empty";
      grid.appendChild(el);
    }

    const today = new Date();
    const todayStr = dateStr(today.getFullYear(), today.getMonth(), today.getDate());

    for (let d = 1; d <= daysInMonth; d++) {
      const ds = dateStr(state.year, state.month, d);
      const recipesOnDay = options.getRecipesForDate(ds);
      const el = document.createElement("div");
      el.className = "calendar-day";
      if (ds === todayStr) el.classList.add("today");

      const num = document.createElement("div");
      num.textContent = String(d);
      el.appendChild(num);

      if (recipesOnDay.length > 0) {
        el.classList.add("has-recipe");
        const allViewed = recipesOnDay.every((r) => options.isViewed(r.id));
        if (allViewed) el.classList.add("viewed");
        const mark = document.createElement("span");
        mark.className = "mark";
        el.appendChild(mark);
        el.addEventListener("click", () => options.onDayClick(ds, recipesOnDay));
      }

      grid.appendChild(el);
    }

    containerEl.appendChild(grid);
  }

  render();
  return { render, state };
}
