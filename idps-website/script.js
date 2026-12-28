"use strict";
const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));
function el(tag, html, parent) {
  const e = document.createElement(tag);
  e.innerHTML = html;
  if (tag === "button") e.type = "button";
  $(parent).append(e);
  return e;
}
const press = (list, on) => list.forEach(b => b.setAttribute("aria-pressed", b === on));

/* Mobile menu and active navigation link */
$("menu").onclick = () => $("menu").setAttribute("aria-expanded", $("nav").classList.toggle("open"));
const links = [...document.querySelectorAll("#nav a")];
links.forEach(a => a.addEventListener("click", () => { $("nav").classList.remove("open"); $("menu").setAttribute("aria-expanded", false); }));
addEventListener("scroll", () => {
  let current = "";
  document.querySelectorAll("section").forEach(s => { if (s.getBoundingClientRect().top < 160) current = "#" + s.id; });
  links.forEach(a => a.classList.toggle("on", a.getAttribute("href") === current));
}, { passive: true });

/* 1. Layers */
const LAYERS = [
  ["Browser", "Patient enters symptoms.", "The form is sent to the server as a web request."],
  ["Flask App (Python)", "Receives and checks the request.", "A route validates the input before using the model."],
  ["Trained ML Model", "Predicts the disease from symptoms.", "It is held in memory so it need not be reloaded for every request."],
  ["Linux Kernel", "Manages processes, memory, files and networking.", "The focus of this presentation: everything above relies on it."],
  ["Hardware", "CPU, RAM, disk and network card.", "The physical parts the kernel shares between programs."]
];
const layerBtns = LAYERS.map((l, i) => {
  const b = el("button", l[0], "layers");
  if (i === 3) b.className = "kernel";
  b.onclick = () => { press(layerBtns, b); $("layerInfo").innerHTML = `<b>${l[0]}</b><p>${l[1]}</p><span>${l[2]}</span>`; };
  return b;
});
layerBtns[3].click();

/* 3. Request journey */
const STEPS = [
  ["Network card", "A packet arrives and the kernel is notified.", "An interrupt tells the kernel that data is waiting."],
  ["TCP/IP stack", "The kernel queues the request on a socket.", "The port number decides which program's socket gets it."],
  ["Scheduler", "A Gunicorn worker gets CPU time.", "The sleeping worker wakes up and waits for its turn."],
  ["Flask and model", "The Flask route calls the ML model.", "The model is already in RAM."],
  ["CPU and memory", "The model computes the prediction.", "The CPU runs the instructions on data held in memory."],
  ["Response", "The result goes back through the socket.", "The kernel sends it out through the network card."]
];
let step = 0, timer = null;
const stepBtns = STEPS.map((s, i) => {
  const li = el("li", "", "steps"), b = document.createElement("button");
  b.innerHTML = `<i>${i + 1}</i>${s[0]}`;
  b.onclick = () => { stopPlay(); showStep(i); };
  li.append(b);
  return b;
});
function showStep(i) {
  step = i;
  press(stepBtns, stepBtns[i]);
  $("stepInfo").innerHTML = `<b>Step ${i + 1}: ${STEPS[i][0]}</b><p>${STEPS[i][1]}</p><span>${STEPS[i][2]}</span>`;
}
function stopPlay() { clearInterval(timer); timer = null; $("play").textContent = "Play journey"; }
$("play").onclick = () => {
  if (timer) return stopPlay();
  showStep(0);
  $("play").textContent = "Pause";
  timer = setInterval(() => step < 5 ? showStep(step + 1) : stopPlay(), 1700);
};
showStep(0);

/* 4. CPU scheduling */
const PIDS = [2101, 2102, 2103, 2104]; // sample process IDs
const workerEls = PIDS.map((p, i) => el("div", `<b>W${i + 1}</b><small>PID ${p}</small><small>ready</small>`, "workers"));
let slice = 0, cpuTimer = null;
function paintWorkers(active) {
  workerEls.forEach((w, i) => { w.classList.toggle("run", i === active); w.lastChild.textContent = i === active ? "running" : "ready"; });
}
function tick() {
  const w = slice % 4;
  paintWorkers(w);
  const block = el("i", "W" + (w + 1), "timeline");
  block.title = "Time slice " + (slice + 1);
  if ($("timeline").children.length > 12) $("timeline").firstChild.remove();
  $("cpuMsg").textContent = `Time slice ${++slice}: the scheduler gives the core to W${w + 1} (PID ${PIDS[w]}).`;
}
function stopCpu() { clearInterval(cpuTimer); cpuTimer = null; $("run").textContent = "Run scheduler"; }
$("run").onclick = () => {
  if (cpuTimer) return stopCpu();
  tick();
  cpuTimer = setInterval(tick, 800);
  $("run").textContent = "Pause";
};
$("tick").onclick = () => { stopCpu(); tick(); };
$("cpuReset").onclick = () => {
  stopCpu(); slice = 0; paintWorkers(-1); $("timeline").innerHTML = "";
  $("cpuMsg").textContent = "All four workers are ready and waiting.";
};
$("cpuReset").click();

/* Demo: illustrative rules only, NOT a medical model */
const SYMPTOMS = ["Fever", "Cough", "Sneezing", "Runny nose", "Sore throat", "Body ache", "Tiredness", "Itchy eyes", "Headache", "Sensitivity to light", "Nausea", "Stomach pain"];
const RULES = {
  "Common cold": ["Cough", "Sneezing", "Runny nose", "Sore throat"],
  "Flu-like illness": ["Fever", "Cough", "Body ache", "Tiredness"],
  "Allergy": ["Sneezing", "Runny nose", "Itchy eyes"],
  "Migraine-type headache": ["Headache", "Sensitivity to light", "Nausea"],
  "Stomach upset": ["Nausea", "Stomach pain", "Tiredness"]
};
SYMPTOMS.forEach((s, i) => el("label", `<input type="checkbox" id="s${i}" value="${s}"> ${s}`, "symptoms"));
const traceEls = STEPS.map((s, i) => el("li", `${i + 1}. ${s[0]}`, "trace"));
let run = 0; // lets Clear cancel a running request
function sample(chosen) {
  const scored = Object.entries(RULES).map(([name, list]) => {
    const hit = list.filter(x => chosen.includes(x));
    return { name, hit, score: hit.length / list.length };
  }).sort((a, b) => b.score - a.score || b.hit.length - a.hit.length);
  return scored[0].hit.length >= 2 ? scored[0] : null;
}
function clearDemo() {
  run++;
  traceEls.forEach(t => t.className = "");
  $("progress").style.width = "0";
  $("formMsg").textContent = "";
  $("result").textContent = "Choose symptoms and press Predict.";
  $("predict").disabled = false;
}
$("form").onreset = clearDemo;
$("symptoms").onchange = clearDemo;
$("form").onsubmit = async e => {
  e.preventDefault();
  const chosen = [...document.querySelectorAll("#symptoms input:checked")].map(x => x.value);
  clearDemo();
  if (chosen.length < 2) { $("formMsg").textContent = "Select at least two symptoms."; return; }
  const mine = run;
  $("predict").disabled = true;
  $("result").textContent = "Request is travelling through the system…";
  stopCpu();
  for (let i = 0; i < 6; i++) {
    traceEls[i].className = "now";
    if (i === 2) tick(); // also updates the CPU section
    await wait(650);
    if (mine !== run) return;
    traceEls[i].className = "done";
    $("progress").style.width = ((i + 1) / 6 * 100) + "%";
  }
  const r = sample(chosen), w = (slice - 1) % 4;
  $("result").innerHTML = (r
    ? `<b>Illustrative sample prediction: ${r.name}</b><span>Matched: ${r.hit.join(", ")}.</span>`
    : "<b>No sample pattern matched</b><span>Try a different combination.</span>") +
    `<p><small>Simulated handler: W${w + 1}, PID ${PIDS[w]}. Educational simulation, not a diagnosis.</small></p>`;
  $("predict").disabled = false;
};

/* 5. Memory */
function vm(shared) {
  press([$("pre"), $("nopre")], $(shared ? "pre" : "nopre"));
  $("vm").innerHTML = [1, 2, 3, 4].map(i => `<div><span>W${i} virtual space</span><em></em>${shared ? (i === 1 ? '<span class="model">Shared model in RAM</span>' : '<span class="model">same pages</span>') : `<span class="model">Model copy ${i}</span>`}</div>`).join("");
  $("vmMsg").textContent = shared ? "Workers keep private address spaces that map to the same model pages. A page is copied only if a worker writes to it." : "Each worker loads its own model, so RAM use grows with the number of workers.";
}
$("pre").onclick = () => vm(true);
$("nopre").onclick = () => vm(false);
vm(true);
let cached = false;
$("read").onclick = () => {
  ["disk", "cache", "proc"].forEach(id => $(id).classList.remove("lit"));
  $("cache").classList.add("lit");
  $("proc").classList.add("lit");
  if (!cached) $("disk").classList.add("lit");
  $("readMsg").textContent = cached ? "Cache hit: served from RAM, no disk read needed." : "Cache miss: read from disk, and a copy is kept in the page cache.";
  cached = true;
  $("cacheState").textContent = "holds model.pkl";
};
$("drop").onclick = () => {
  cached = false;
  ["disk", "cache", "proc"].forEach(id => $(id).classList.remove("lit"));
  $("cacheState").textContent = "empty";
  $("readMsg").textContent = "Cache emptied. The next read goes to disk.";
};

/* 6. Networking */
const NODES = [
  ["Browser", "client, any port", "Opens a socket and sends the request to the server."],
  ["Nginx", "ports 80 and 443", "Reverse proxy: handles HTTPS, then forwards to Gunicorn."],
  ["Gunicorn", "127.0.0.1:8000", "Listens only on the local machine and passes requests to worker processes."],
  ["Flask App", "Python route", "Checks the input, calls the model and builds the response."]
];
const netBtns = NODES.map((n, i) => {
  const b = el("button", `${n[0]}<small>${n[1]}</small>`, "net");
  b.onclick = () => { run2++; showNode(i); };
  return b;
});
let run2 = 0;
function showNode(i) { press(netBtns, netBtns[i]); $("netInfo").innerHTML = `<b>${NODES[i][0]}</b><span>${NODES[i][2]}</span>`; }
$("send").onclick = async () => {
  const mine = ++run2;
  for (let i = 0; i < 4; i++) { if (mine !== run2) return; showNode(i); await wait(900); }
  if (mine === run2) $("netInfo").innerHTML = "<b>Delivered</b><span>The response returns by the same path in reverse.</span>";
};
showNode(0);
function wire(secure) {
  press([$("http"), $("https")], $(secure ? "https" : "http"));
  $("wire").textContent = secure ? "8f 3a c1 09 e7 5b 2d 94 …\n(encrypted: symptoms are not readable)" : "POST /predict\nsymptoms=fever,cough\n(plain text: readable by anyone on the path)";
}
$("http").onclick = () => wire(false);
$("https").onclick = () => wire(true);
wire(true);
const PORTS = { 22: "SSH for the administrator", 80: "HTTP to Nginx", 443: "HTTPS to Nginx", 8000: "Gunicorn is bound to 127.0.0.1", 3306: "not on the allowed list" };
const portBtns = Object.entries(PORTS).map(([p, why]) => {
  const b = el("button", p, "ports");
  b.onclick = () => {
    const open = ["22", "80", "443"].includes(p);
    press(portBtns, b);
    $("portMsg").textContent = `Port ${p} ${open ? "ALLOWED" : "BLOCKED"}: ${why}.`;
    $("portMsg").style.color = open ? "var(--ok)" : "var(--bad)";
  };
  return b;
});

/* 7. Security */
const SEC = [
  ["Least privilege", "Run the app as a non-root user.", "User=appuser limits the damage if the app is attacked."],
  ["File permissions", "Only the app can read patient data.", "chmod 600 patients.csv lets the owner read and write. Root can still access it."],
  ["Firewall", "Block every port that is not needed.", "ufw allow 22,80,443/tcp, with other incoming traffic denied."],
  ["HTTPS", "Encrypts symptoms in transit.", "Nginx holds the certificate and accepts connections on port 443."],
  ["AppArmor", "Confines what the app may open.", "A profile can allow /opt/disease-app and deny other paths."],
  ["Updates and logs", "Patch often and review the logs.", "Install security updates and check journalctl for errors."]
];
SEC.forEach(([title, text, more]) => {
  const b = el("button", "", "secCards");
  b.className = "card";
  b.style.textAlign = "left";
  b.setAttribute("aria-expanded", false);
  const paint = open => b.innerHTML = `<b>${title}</b><span>${open ? more : text}</span><small style="display:block;margin-top:8px">${open ? "Hide example" : "Show example"}</small>`;
  b.onclick = () => { const open = b.getAttribute("aria-expanded") !== "true"; b.setAttribute("aria-expanded", open); paint(open); };
  paint(false);
});
const USERS = [["appuser", true, "owns the file"], ["guest", false, "is neither the owner nor root"], ["www-data", false, "is neither the owner nor root"], ["root", true, "bypasses file permissions, so protect root access"]];
const userBtns = USERS.map(([name, ok, why]) => {
  const b = el("button", name, "users");
  b.onclick = () => {
    press(userBtns, b);
    $("permMsg").textContent = `${ok ? "Access granted" : "Permission denied"}: ${name} ${why}.`;
    $("permMsg").style.color = ok ? "var(--ok)" : "var(--bad)";
  };
  return b;
});

/* 8. Service simulator */
let pid = 2100, busy = false;
function log(msg) {
  $("log").textContent += `${new Date().toLocaleTimeString()} ${msg}\n`;
  $("log").scrollTop = $("log").scrollHeight;
}
function setStatus(ok, text) { $("status").textContent = "● " + text; $("status").style.color = ok ? "var(--ok)" : "var(--bad)"; }
async function restart(first, then) {
  if (busy) return;
  busy = true;
  $("crash").disabled = $("reboot").disabled = true;
  setStatus(false, "disease-app is down");
  log(first);
  await wait(1200);
  log(then);
  setStatus(true, `disease-app active (PID ${++pid})`);
  log(`disease-app: started, main PID ${pid}`);
  busy = false;
  $("crash").disabled = $("reboot").disabled = false;
}
$("crash").onclick = () => restart("disease-app: main process exited with failure", "systemd: Restart=on-failure, scheduling restart");
$("reboot").onclick = () => restart("system: rebooting", "systemd: starting enabled services");
setStatus(true, `disease-app active (PID ${pid})`);
log(`disease-app: started, main PID ${pid} (simulated log)`);
function limits() { $("limits").textContent = `CPUQuota=${$("cpuq").value}%  MemoryMax=${$("memq").value}M`; }
$("cpuq").oninput = $("memq").oninput = limits;
limits();
