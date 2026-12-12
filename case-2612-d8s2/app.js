const storageKey = "dots-reflections-v1";
const fields = [
  ["decision", "自分で決めたこと"],
  ["done", "できたこと"],
  ["idea", "工夫や助け"],
];
const $ = (id) => document.getElementById(id);
const getRecords = () => JSON.parse(localStorage.getItem(storageKey) || "[]");
const setRecords = (records) => localStorage.setItem(storageKey, JSON.stringify(records));

function formatDate(value) {
  return new Intl.DateTimeFormat("ja-JP", { dateStyle: "long", weekday: "short" }).format(new Date(value));
}
function updateCount() { $("record-count").textContent = getRecords().length; }
function updateCharacters() {
  fields.forEach(([id]) => $(id + "-count").textContent = $(id).value.length);
}
function clearFields() { fields.forEach(([id]) => { $(id).value = ""; }); updateCharacters(); }
function renderHistory() {
  const list = $("history-list");
  const records = getRecords();
  list.replaceChildren();
  if (!records.length) { list.innerHTML = '<p class="history-empty">まだ記録はありません。<br>最初の小さな点を残してみましょう。</p>'; return; }
  records.forEach((record) => {
    const node = $("history-item-template").content.cloneNode(true);
    node.querySelector("time").textContent = formatDate(record.createdAt);
    node.querySelector("time").dateTime = record.createdAt;
    const dl = node.querySelector("dl");
    fields.forEach(([id, label]) => {
      if (!record[id]) return;
      const dt = document.createElement("dt"); dt.textContent = label;
      const dd = document.createElement("dd"); dd.textContent = record[id];
      dl.append(dt, dd);
    });
    node.querySelector(".delete-button").addEventListener("click", () => {
      setRecords(getRecords().filter((item) => item.id !== record.id)); updateCount(); renderHistory();
    });
    list.append(node);
  });
}
function saveReflection() {
  const record = Object.fromEntries(fields.map(([id]) => [id, $(id).value.trim()]));
  if (!Object.values(record).some(Boolean)) { $("save-message").textContent = "空白のままでも大丈夫。残したいことがある日に、また来てください。"; return; }
  const records = getRecords();
  records.unshift({ id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...record });
  setRecords(records); updateCount(); clearFields();
  $("save-message").textContent = "残しました。今日のあなたが動かした点が、ここにあります。";
}
function exportRecords() {
  const blob = new Blob([JSON.stringify(getRecords(), null, 2)], { type: "application/json" });
  const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "dots-records.json"; link.click(); URL.revokeObjectURL(link.href);
}
function importRecords(event) {
  const file = event.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = () => { try { const incoming = JSON.parse(reader.result); if (!Array.isArray(incoming)) throw new Error(); const combined = [...incoming, ...getRecords()].filter((item, index, all) => item?.id && all.findIndex((x) => x.id === item.id) === index); setRecords(combined.sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt))); updateCount(); renderHistory(); } catch { alert("Dots の記録ファイルを読み込めませんでした。"); } };
  reader.readAsText(file); event.target.value = "";
}
$("today-label").textContent = new Intl.DateTimeFormat("en-US", { month:"long", day:"numeric", year:"numeric" }).format(new Date()).toUpperCase();
fields.forEach(([id]) => $(id).addEventListener("input", updateCharacters));
$("save-record").addEventListener("click", saveReflection);
$("show-history").addEventListener("click", () => { renderHistory(); $("history-dialog").showModal(); });
$("close-history").addEventListener("click", () => $("history-dialog").close());
$("export-records").addEventListener("click", exportRecords);
$("import-records").addEventListener("change", importRecords);
updateCount(); updateCharacters();
