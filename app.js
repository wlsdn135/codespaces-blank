const STORAGE_KEY = "odapnote.v1";

const defaultSubjects = [
  { id: "database", name: "데이터베이스", color: "#8b70e8", tint: "#f1edff", icon: "DB" },
  { id: "network", name: "네트워크", color: "#54a9ca", tint: "#eaf7fb", icon: "NW" },
  { id: "operating", name: "운영체제", color: "#e4a256", tint: "#fff5e9", icon: "OS" },
  { id: "algorithm", name: "알고리즘", color: "#59b389", tint: "#eaf8f0", icon: "AL" },
];

const starterQuestions = [
  { id: "q-1", subjectId: "database", text: "정규화 과정에서 제 3정규형(3NF)을 만족하기 위한 조건은?", mistake: "이행적 함수 종속이 제거되어야 한다는 점을 BCNF와 헷갈렸다.", answer: "제 2정규형을 만족하고, 기본 키가 아닌 속성이 기본 키에 이행적으로 종속되지 않아야 한다.", date: daysAgo(0), status: "review", reviewCount: 1 },
  { id: "q-2", subjectId: "network", text: "TCP의 3-way handshake 과정을 순서대로 설명하세요.", mistake: "마지막 ACK 단계에서 서버의 연결 확립을 놓쳤다.", answer: "SYN → SYN+ACK → ACK 순서로 연결을 설정한다.", date: daysAgo(1), status: "review", reviewCount: 0 },
  { id: "q-3", subjectId: "operating", text: "페이지 교체 알고리즘 중 LRU의 동작 원리는 무엇인가요?", mistake: "가장 오래전에 적재된 페이지를 교체한다고 생각했다.", answer: "가장 오랫동안 사용되지 않은 페이지를 교체한다.", date: daysAgo(2), status: "review", reviewCount: 2 },
  { id: "q-4", subjectId: "algorithm", text: "시간 복잡도 O(n log n)인 대표적인 정렬 알고리즘 두 가지는?", mistake: "퀵 정렬의 최악 시간 복잡도만 생각해서 답하지 못했다.", answer: "병합 정렬과 힙 정렬은 평균 및 최악의 경우 O(n log n)이다.", date: daysAgo(3), status: "mastered", reviewCount: 3 },
  { id: "q-5", subjectId: "database", text: "트랜잭션의 ACID 속성 중 원자성(Atomicity)이 의미하는 것은?", mistake: "일관성과 원자성을 같은 의미로 기억하고 있었다.", answer: "트랜잭션의 모든 연산이 전부 수행되거나 전혀 수행되지 않아야 한다.", date: daysAgo(4), status: "review", reviewCount: 1 },
];

function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return { subjects: defaultSubjects, questions: starterQuestions, completedToday: [] };
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed.subjects) || !Array.isArray(parsed.questions)) throw new Error("저장된 노트 데이터 형식이 올바르지 않습니다.");
    return { subjects: parsed.subjects, questions: parsed.questions, completedToday: Array.isArray(parsed.completedToday) && parsed.completedDate === daysAgo(0) ? parsed.completedToday : [] };
  } catch (error) {
    console.error("노트를 불러오지 못했습니다.", error);
    return { subjects: defaultSubjects, questions: starterQuestions, completedToday: [] };
  }
}

let state = loadState();
let activeView = "dashboard";
let selectedSubject = "";
let toastTimeout;

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const subjectById = (id) => state.subjects.find((subject) => subject.id === id);
const safeText = (value = "") => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[character]));

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      subjects: state.subjects,
      questions: state.questions,
      completedToday: state.completedToday,
      completedDate: daysAgo(0),
    }));
  } catch (error) {
    console.error("노트를 저장하지 못했습니다.", error);
    showToast("저장에 실패했어요. 브라우저 저장 공간을 확인해 주세요.");
  }
}

function formatDate(value) {
  if (!value) return "-";
  const [year, month, day] = value.split("-");
  return `${year}.${month}.${day}`;
}

function relativeDate(value) {
  const diff = Math.floor((new Date(`${daysAgo(0)}T00:00:00`) - new Date(`${value}T00:00:00`)) / 86400000);
  if (diff <= 0) return "오늘 기록";
  if (diff === 1) return "어제 기록";
  return `${diff}일 전 기록`;
}

function subjectTag(subjectId) {
  const subject = subjectById(subjectId);
  if (!subject) return `<span class="subject-tag">미분류</span>`;
  return `<span class="subject-tag"><i style="background:${safeText(subject.color)}"></i>${safeText(subject.name)}</span>`;
}

function statusBadge(question) {
  return question.status === "mastered"
    ? `<span class="status-badge mastered">다시 맞힘</span>`
    : `<span class="status-badge review">복습 필요</span>`;
}

function renderSidebar() {
  $("#subject-list").innerHTML = state.subjects.map((subject) => {
    const count = state.questions.filter((question) => question.subjectId === subject.id).length;
    return `<button class="subject-link ${selectedSubject === subject.id ? "selected" : ""}" data-subject="${safeText(subject.id)}"><span class="subject-color" style="background:${safeText(subject.color)}"></span><span>${safeText(subject.name)}</span><small>${count}</small></button>`;
  }).join("");
  $("#nav-count").textContent = state.questions.length;
  $("#review-count").textContent = state.questions.filter((question) => question.status === "review").length;
}

function renderStats() {
  $("#stat-total").textContent = state.questions.length;
  $("#stat-review").textContent = state.questions.filter((question) => question.status === "review").length;
  $("#stat-mastered").textContent = state.questions.filter((question) => question.status === "mastered").length;
  $("#streak-label").textContent = `${state.completedToday.length} / 5`;
  $("#streak-progress").style.width = `${Math.min(state.completedToday.length / 5 * 100, 100)}%`;
}

function renderSubjectOverview() {
  const max = Math.max(1, ...state.subjects.map((subject) => state.questions.filter((question) => question.subjectId === subject.id).length));
  $("#subject-overview").innerHTML = state.subjects.length
    ? state.subjects.map((subject) => {
      const count = state.questions.filter((question) => question.subjectId === subject.id).length;
      return `<div class="subject-overview-item"><div class="subject-overview-top"><span><i class="subject-color" style="background:${safeText(subject.color)}"></i>${safeText(subject.name)}</span><strong>${count}문제</strong></div><div class="subject-bar"><span style="width:${count ? Math.max(count / max * 100, 8) : 0}%;background:${safeText(subject.color)}"></span></div></div>`;
    }).join("")
    : `<div class="empty-row">과목을 추가해 오답을 분류해 보세요.</div>`;
}

function questionRow(question, expanded = false) {
  const questionText = safeText(question.text);
  const preview = safeText(question.answer || question.mistake || "복습 내용을 추가해 보세요.");
  return `<tr>
    <td class="question-cell"><span class="question-title" title="${questionText}">${questionText}</span>${expanded ? `<span class="question-preview" title="${preview}">${preview}</span>` : ""}</td>
    <td>${subjectTag(question.subjectId)}</td>
    <td>${formatDate(question.date)}</td>
    <td>${statusBadge(question)}</td>
    ${expanded ? `<td>${question.reviewCount || 0}회</td>` : ""}
    <td><div class="row-actions">
      ${question.status === "review" ? `<button class="row-action" data-action="review" data-id="${safeText(question.id)}" title="복습 완료" aria-label="복습 완료">✓</button>` : ""}
      <button class="row-action" data-action="delete" data-id="${safeText(question.id)}" title="삭제" aria-label="삭제">×</button>
    </div></td>
  </tr>`;
}

function renderRecent() {
  const sorted = [...state.questions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
  $("#recent-table-body").innerHTML = sorted.length ? sorted.map((question) => questionRow(question, true)).join("") : `<tr><td class="empty-row" colspan="5">아직 기록한 오답이 없어요. 첫 문제를 기록해 보세요!</td></tr>`;
}

function renderDashboardReview() {
  const questions = state.questions.filter((question) => question.status === "review").slice(0, 3);
  $("#today-review-number").textContent = state.questions.filter((question) => question.status === "review").length;
  $("#dashboard-review-list").innerHTML = questions.length ? questions.map((question) => {
    const subject = subjectById(question.subjectId);
    return `<div class="mini-review"><span class="mini-subject-icon" style="background:${safeText(subject?.tint || "#f2f1f6")};color:${safeText(subject?.color || "#888")}">${safeText(subject?.icon || "✦")}</span><span class="mini-review-copy"><strong>${safeText(question.text)}</strong><small>${safeText(subject?.name || "미분류")} · ${relativeDate(question.date)}</small></span><button class="review-now" data-action="open-review" data-id="${safeText(question.id)}">복습하기</button></div>`;
  }).join("") : `<div class="empty-row">복습할 오답이 없어요. 새로운 오답을 기록해 보세요!</div>`;
}

function renderAll() {
  const query = $("#search-input").value.trim().toLocaleLowerCase();
  const subjectFilter = $("#subject-filter").value;
  const statusFilter = $("#status-filter").value;
  const filtered = [...state.questions].sort((a, b) => b.date.localeCompare(a.date)).filter((question) => {
    const searchText = `${question.text} ${question.mistake || ""} ${question.answer || ""}`.toLocaleLowerCase();
    return (!query || searchText.includes(query))
      && (!subjectFilter || question.subjectId === subjectFilter)
      && (!statusFilter || question.status === statusFilter)
      && (!selectedSubject || question.subjectId === selectedSubject);
  });
  $("#all-total").textContent = selectedSubject ? state.questions.filter((q) => q.subjectId === selectedSubject).length : state.questions.length;
  $("#all-table-body").innerHTML = filtered.map((question) => questionRow(question, true)).join("");
  $("#all-empty").classList.toggle("hidden", state.questions.length > 0);
  $("#filter-empty").classList.toggle("hidden", state.questions.length === 0 || filtered.length > 0);
  $(".full-table").classList.toggle("hidden", filtered.length === 0);
}

function renderReview() {
  const queue = state.questions.filter((question) => question.status === "review");
  const completed = state.completedToday.filter((id) => state.questions.some((question) => question.id === id)).length;
  $("#review-session-done").textContent = completed;
  $("#review-session-total").textContent = queue.length;
  $("#review-empty").classList.toggle("hidden", queue.length > 0);
  $("#review-mode").classList.toggle("hidden", queue.length === 0);
  $("#review-queue").innerHTML = queue.map((question) => {
    const subject = subjectById(question.subjectId);
    return `<article class="panel review-card" id="review-${safeText(question.id)}">
      <div class="review-card-top">${subjectTag(question.subjectId)}<span class="review-card-date">${relativeDate(question.date)}</span></div>
      <h3>${safeText(question.text)}</h3>
      ${question.mistake ? `<div class="question-mistake"><span class="answer-label">내가 헷갈린 부분</span>${safeText(question.mistake)}</div>` : ""}
      ${question.answer ? `<div class="question-answer"><span class="answer-label">정답 / 기억할 내용</span>${safeText(question.answer)}</div>` : ""}
      <div class="review-card-footer"><small>${safeText(subject?.name || "미분류")} · 지금까지 ${question.reviewCount || 0}회 복습</small><div class="review-actions"><button class="secondary-button" data-action="review-later" data-id="${safeText(question.id)}">다음에 다시</button><button class="primary-button" data-action="master" data-id="${safeText(question.id)}">다시 맞혔어요 <span>✓</span></button></div></div>
    </article>`;
  }).join("");
}

function renderSubjectOptions() {
  const currentFilter = $("#subject-filter").value;
  $("#subject-filter").innerHTML = `<option value="">모든 과목</option>${state.subjects.map((subject) => `<option value="${safeText(subject.id)}">${safeText(subject.name)}</option>`).join("")}`;
  if (state.subjects.some((subject) => subject.id === currentFilter)) $("#subject-filter").value = currentFilter;
  $("#question-subject").innerHTML = state.subjects.map((subject) => `<option value="${safeText(subject.id)}">${safeText(subject.name)}</option>`).join("");
}

function render() {
  renderSidebar();
  renderStats();
  renderSubjectOverview();
  renderRecent();
  renderDashboardReview();
  renderSubjectOptions();
  renderAll();
  renderReview();
  $$(".nav-item").forEach((button) => button.classList.toggle("active", button.dataset.view === activeView));
  $("#breadcrumb-current").textContent = activeView === "dashboard" ? "대시보드" : activeView === "all" ? "전체 오답" : "오늘의 복습";
}

function setView(view) {
  activeView = view;
  selectedSubject = "";
  $$(".view").forEach((element) => element.classList.toggle("active", element.id === `${view}-view`));
  $("#sidebar").classList.remove("open");
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove("show"), 2600);
}

function openModal() {
  if (!state.subjects.length) {
    showToast("먼저 과목을 추가해 주세요.");
    addSubject();
    return;
  }
  $("#question-form").reset();
  $("#form-error").classList.add("hidden");
  $("#question-modal").classList.remove("hidden");
  $("#question-text").focus();
}

function closeModal() {
  $("#question-modal").classList.add("hidden");
}

function addSubject() {
  const name = window.prompt("추가할 과목 이름을 입력해 주세요.");
  if (name === null) return;
  const trimmedName = name.trim();
  if (!trimmedName) {
    showToast("과목 이름을 입력해 주세요.");
    return;
  }
  if (state.subjects.some((subject) => subject.name.toLocaleLowerCase() === trimmedName.toLocaleLowerCase())) {
    showToast("이미 등록된 과목이에요.");
    return;
  }
  const palette = [
    { color: "#d47da2", tint: "#fff0f5" },
    { color: "#6d9bd2", tint: "#eef5ff" },
    { color: "#b28a52", tint: "#faf4e9" },
    { color: "#8e83bf", tint: "#f1eff9" },
  ];
  const color = palette[state.subjects.length % palette.length];
  state.subjects.push({ id: `subject-${Date.now()}`, name: trimmedName, ...color, icon: trimmedName.slice(0, 2).toUpperCase() });
  saveState();
  render();
  showToast(`${trimmedName} 과목을 추가했어요.`);
}

function completeReview(id, mastered) {
  const question = state.questions.find((item) => item.id === id);
  if (!question) return;
  question.reviewCount = (question.reviewCount || 0) + 1;
  if (mastered) {
    question.status = "mastered";
    if (!state.completedToday.includes(id)) state.completedToday.push(id);
    showToast("복습 완료! 정말 잘했어요 ✦");
  } else {
    showToast("이 문제는 다시 복습할 수 있도록 남겨둘게요.");
  }
  saveState();
  render();
}

function handleAction(event) {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const { action, id } = button.dataset;
  if (action === "review" || action === "master") completeReview(id, true);
  if (action === "review-later") completeReview(id, false);
  if (action === "open-review") {
    setView("review");
    requestAnimationFrame(() => $(`#review-${CSS.escape(id)}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
  }
  if (action === "delete") {
    const question = state.questions.find((item) => item.id === id);
    if (!question || !window.confirm("이 오답 기록을 삭제할까요?")) return;
    state.questions = state.questions.filter((item) => item.id !== id);
    state.completedToday = state.completedToday.filter((itemId) => itemId !== id);
    saveState();
    render();
    showToast("오답 기록을 삭제했어요.");
  }
}

function submitQuestion(event) {
  event.preventDefault();
  const subjectId = $("#question-subject").value;
  const text = $("#question-text").value.trim();
  const mistake = $("#question-mistake").value.trim();
  const answer = $("#question-answer").value.trim();
  if (!subjectById(subjectId) || !text) {
    $("#form-error").textContent = "과목과 문제 내용을 확인해 주세요.";
    $("#form-error").classList.remove("hidden");
    return;
  }
  state.questions.unshift({
    id: `q-${Date.now()}`,
    subjectId,
    text,
    mistake,
    answer,
    date: daysAgo(0),
    status: "review",
    reviewCount: 0,
  });
  saveState();
  closeModal();
  render();
  showToast("오답을 노트에 기록했어요.");
}

function init() {
  const now = new Date();
  $("#today-date").textContent = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "short" }).format(now);
  $$(".nav-item").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
  $$("[data-open-view]").forEach((button) => button.addEventListener("click", () => setView(button.dataset.openView)));
  ["#add-question", "#add-question-all", "#empty-add", "#review-add"].forEach((selector) => $(selector).addEventListener("click", openModal));
  ["#subject-add", "#subject-add-main"].forEach((selector) => $(selector).addEventListener("click", addSubject));
  $("#modal-close").addEventListener("click", closeModal);
  $("#cancel-modal").addEventListener("click", closeModal);
  $("#question-modal").addEventListener("click", (event) => { if (event.target === $("#question-modal")) closeModal(); });
  $("#question-form").addEventListener("submit", submitQuestion);
  $("#search-input").addEventListener("input", renderAll);
  $("#subject-filter").addEventListener("change", renderAll);
  $("#status-filter").addEventListener("change", renderAll);
  $("#all-table-body").addEventListener("click", handleAction);
  $("#recent-table-body").addEventListener("click", handleAction);
  $("#dashboard-review-list").addEventListener("click", handleAction);
  $("#review-queue").addEventListener("click", handleAction);
  $("#menu-toggle").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
  $("#subject-list").addEventListener("click", (event) => {
    const button = event.target.closest("[data-subject]");
    if (!button) return;
    selectedSubject = button.dataset.subject;
    setView("all");
    selectedSubject = button.dataset.subject;
    render();
  });
  $("#profile-button").addEventListener("click", () => showToast("민지님의 학습 공간이에요."));
  $(".notification-button").addEventListener("click", () => showToast("새로운 알림이 없어요."));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeModal();
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      setView("all");
      $("#search-input").focus();
    }
  });
  render();
}

init();
