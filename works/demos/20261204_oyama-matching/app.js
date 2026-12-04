"use strict";
const MENUS = [
  {id:"shop",  name:"買い物代行",           desc:"日用品・食材の買い出し",       price:2200, minutes:60},
  {id:"garden",name:"草むしり・庭の手入れ", desc:"庭まわりの軽作業",             price:3300, minutes:60},
  {id:"move",  name:"家具の移動・模様替え", desc:"室内の大きな家具の移動",       price:4400, minutes:90},
  {id:"clean", name:"掃除・片付け",         desc:"部屋・水まわりの掃除",         price:3300, minutes:60},
  {id:"care",  name:"病院の付き添い・送迎補助", desc:"通院時の付き添いと送迎の補助", price:3850, minutes:90},
  {id:"pet",   name:"ペットの散歩・餌やり", desc:"留守中のペットのお世話",       price:1650, minutes:30}
];
const STAFF_ME = "スタッフB（伊藤）";
const STATUS = {
  open:    {label:"募集中",       chip:"chip-open",    step:0},
  matched: {label:"スタッフ決定", chip:"chip-matched", step:1},
  working: {label:"作業中",       chip:"chip-working", step:2},
  done:    {label:"完了",         chip:"chip-done",    step:3},
  cancel:  {label:"取消・返金済み", chip:"chip-cancel", step:-1}
};
const STEP_DEFS = [
  {name:"募集中",       desc:"スタッフの受諾を待っています"},
  {name:"スタッフ決定", desc:"担当が決まりました。当日はPINで照合します"},
  {name:"作業中",       desc:"PIN照合が済み、作業が始まっています"},
  {name:"完了",         desc:"作業が終わり、完了報告が届きました"}
];
function nowTime(){
  const d = new Date();
  return String(d.getHours()).padStart(2,"0") + ":" + String(d.getMinutes()).padStart(2,"0");
}
function yen(n){ return "¥" + n.toLocaleString("ja-JP"); }

const state = {
  seq: 1004,
  myId: null,
  selectedMenu: null,
  staffTarget: null,
  requests: [
    {id:"REQ-1001", menuId:"shop", client:"佐藤", date:"本日", time:"10:00", area:"小山市中心部", people:1,
     memo:"卵と牛乳をお願いします", pin:"4821", status:"done", staff:"スタッフA（田中）",
     events:[["募集中","事前決済が完了し、依頼が確定しました","09:12"],["スタッフ決定","スタッフA（田中）が受諾しました","09:20"],["作業中","PIN照合が完了し、作業を開始しました","10:02"],["完了","完了報告が届きました","10:48"]],
     report:"買い物が完了し、玄関先にお渡ししました。"},
    {id:"REQ-1002", menuId:"garden", client:"鈴木", date:"本日", time:"13:30", area:"小山市北部", people:2,
     memo:"裏庭の草むしりをお願いします", pin:"7350", status:"working", staff:"スタッフA（田中）",
     events:[["募集中","事前決済が完了し、依頼が確定しました","12:40"],["スタッフ決定","スタッフA（田中）が受諾しました","12:55"],["作業中","PIN照合が完了し、作業を開始しました","13:31"]],
     report:""},
    {id:"REQ-1003", menuId:"clean", client:"高橋", date:"本日", time:"16:00", area:"小山市南部", people:1,
     memo:"キッチンまわりの掃除を中心に", pin:"2094", status:"open", staff:"",
     events:[["募集中","事前決済が完了し、依頼が確定しました","15:05"]],
     report:""}
  ],
  notifs: []
};
function menuOf(r){ return MENUS.find(m => m.id === r.menuId); }
function reqById(id){ return state.requests.find(r => r.id === id); }
function pushNotif(req, channel, text){
  state.notifs.unshift({reqId:req.id, channel:channel, text:text, time:nowTime()});
}
function addEvent(req, name, desc){
  req.events.push([name, desc, nowTime()]);
}

/* ---------- タブ切替 ---------- */
document.querySelectorAll(".tab").forEach(t => {
  t.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(x => x.classList.toggle("active", x === t));
    document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === "view-" + t.dataset.view));
    renderAll();
  });
});
function gotoScreen(id){
  const parent = document.getElementById(id).closest(".view");
  parent.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id));
}
document.querySelectorAll("[data-goto]").forEach(b => {
  b.addEventListener("click", () => gotoScreen(b.dataset.goto));
});

/* ---------- 依頼者フロー ---------- */
const menuList = document.getElementById("menu-list");
MENUS.forEach(m => {
  const b = document.createElement("button");
  b.className = "menu-card"; b.dataset.id = m.id;
  b.innerHTML = '<span><span class="mt">' + m.name + '</span><br><span class="md">' + m.desc + '／<span class="nowrap">目安 ' + m.minutes + '分</span></span></span>' +
              '<span class="mp num">' + yen(m.price) + '<small>税込・目安</small></span>';
  b.addEventListener("click", () => {
    state.selectedMenu = m.id;
    menuList.querySelectorAll(".menu-card").forEach(c => c.classList.toggle("sel", c.dataset.id === m.id));
    document.getElementById("c-to-form").disabled = false;
  });
  menuList.appendChild(b);
});
document.getElementById("c-to-form").addEventListener("click", () => {
  const m = MENUS.find(x => x.id === state.selectedMenu);
  document.getElementById("f-menu-name").textContent = m.name;
  document.getElementById("f-menu-price").textContent = yen(m.price) + "（目安 " + m.minutes + "分）";
  gotoScreen("c-form");
});
document.getElementById("c-to-pay").addEventListener("click", () => {
  const m = MENUS.find(x => x.id === state.selectedMenu);
  document.getElementById("p-menu").textContent = m.name;
  document.getElementById("p-price").textContent = yen(m.price);
  document.getElementById("p-when").textContent =
    document.getElementById("f-date").value + " " + document.getElementById("f-time").value + "〜";
  document.getElementById("p-area").textContent = document.getElementById("f-area").value;
  document.getElementById("p-total").textContent = yen(m.price);
  gotoScreen("c-pay");
});
document.getElementById("c-do-pay").addEventListener("click", () => {
  const m = MENUS.find(x => x.id === state.selectedMenu);
  const pin = String(Math.floor(1000 + Math.random() * 9000));
  const req = {
    id: "REQ-" + (state.seq++),
    menuId: m.id,
    client: document.getElementById("f-name").value || "依頼者A",
    date: document.getElementById("f-date").value,
    time: document.getElementById("f-time").value,
    area: document.getElementById("f-area").value,
    people: Number(document.getElementById("f-people").value),
    memo: document.getElementById("f-memo").value,
    pin: pin, status: "open", staff: "",
    events: [["募集中", "事前決済が完了し、依頼が確定しました", nowTime()]],
    report: ""
  };
  state.requests.unshift(req);
  state.myId = req.id;
  pushNotif(req, "メール", "依頼が確定しました。PINは " + pin + " です");
  pushNotif(req, "LINE", "依頼を受け付けました。スタッフの決定をお待ちください");
  gotoScreen("c-progress");
  renderAll();
});
document.getElementById("c-new").addEventListener("click", () => {
  state.myId = null; state.selectedMenu = null;
  menuList.querySelectorAll(".menu-card").forEach(c => c.classList.remove("sel"));
  document.getElementById("c-to-form").disabled = true;
  gotoScreen("c-menu");
});

/* ---------- スタッフフロー ---------- */
function renderOffers(){
  const wrap = document.getElementById("offer-list");
  wrap.innerHTML = "";
  const offers = state.requests.filter(r => r.status === "open" || (r.staff === STAFF_ME && r.status !== "done" && r.status !== "cancel"));
  if(!offers.length){
    wrap.innerHTML = '<p style="font-size:13px; color:var(--sub);">現在、対応できるオファーはありません。依頼者タブで新しい依頼を作成するとここに表示されます。</p>';
    return;
  }
  offers.forEach(r => {
    const m = menuOf(r);
    const b = document.createElement("button");
    b.className = "offer-card";
    b.innerHTML = '<span class="offer-top"><span class="ot">' + m.name + '</span><span class="op num">' + yen(m.price) + '</span></span>' +
      '<span class="od">' + r.date + " " + r.time + "〜／" + r.area + "／" + r.people + '名対応</span><br>' +
      '<span class="chip ' + STATUS[r.status].chip + '">' + STATUS[r.status].label + '</span>';
    b.addEventListener("click", () => openStaffDetail(r.id));
    wrap.appendChild(b);
  });
}
function setPhase(name){
  ["accept","pin","work","finish","report","done"].forEach(p => {
    document.getElementById("s-phase-" + p).style.display = (p === name) ? "block" : "none";
  });
}
function openStaffDetail(id){
  state.staffTarget = id;
  const r = reqById(id), m = menuOf(r);
  document.getElementById("s-menu").textContent = m.name;
  document.getElementById("s-client").textContent = r.client + " 様";
  document.getElementById("s-when").textContent = r.date + " " + r.time + "〜（目安 " + m.minutes + "分）";
  document.getElementById("s-area").textContent = r.area;
  document.getElementById("s-price").textContent = yen(m.price);
  document.getElementById("s-status").textContent = STATUS[r.status].label;
  document.getElementById("s-memo").textContent = r.memo ? "依頼者メモ：" + r.memo : "";
  if(r.status === "open") setPhase("accept");
  else if(r.status === "matched") setPhase("pin");
  else if(r.status === "working") setPhase("finish");
  else if(r.status === "done") setPhase("done");
  gotoScreen("s-detail");
}
document.getElementById("s-accept").addEventListener("click", () => {
  const r = reqById(state.staffTarget);
  r.status = "matched"; r.staff = STAFF_ME;
  addEvent(r, "スタッフ決定", STAFF_ME + " が受諾しました");
  pushNotif(r, "LINE", "スタッフが決定しました：" + '<span class="nowrap">' + STAFF_ME + "</span>");
  openStaffDetail(r.id); renderAll();
});
document.querySelectorAll(".pin-d").forEach((inp, i, arr) => {
  inp.addEventListener("input", () => {
    inp.value = inp.value.replace(/[^0-9]/g, "");
    if(inp.value && i < arr.length - 1) arr[i + 1].focus();
  });
});
document.getElementById("s-check-pin").addEventListener("click", () => {
  const r = reqById(state.staffTarget);
  const entered = Array.from(document.querySelectorAll(".pin-d")).map(x => x.value).join("");
  const err = document.getElementById("pin-err");
  if(entered.length < 4){ err.textContent = "4桁のPINを入力してください。"; return; }
  if(entered !== r.pin){ err.textContent = "PINが一致しません。依頼者の画面でご確認ください。"; return; }
  err.textContent = "";
  setPhase("work");
});
document.getElementById("s-start").addEventListener("click", () => {
  const r = reqById(state.staffTarget);
  r.status = "working";
  addEvent(r, "作業中", "PIN照合が完了し、作業を開始しました");
  pushNotif(r, "LINE", "作業が開始されました");
  openStaffDetail(r.id); renderAll();
});
document.getElementById("s-finish").addEventListener("click", () => setPhase("report"));
document.getElementById("s-report").addEventListener("click", () => {
  const r = reqById(state.staffTarget);
  r.status = "done";
  r.report = document.getElementById("s-report-text").value || "作業が完了しました。";
  addEvent(r, "完了", "完了報告が届きました");
  pushNotif(r, "LINE", "作業が完了しました。完了報告をご確認ください");
  setPhase("done"); renderAll();
});

/* ---------- 依頼者の進行表示 ---------- */
function renderMyProgress(){
  const r = state.myId ? reqById(state.myId) : null;
  if(!r) return;
  const m = menuOf(r);
  document.getElementById("my-pin").textContent = r.pin;
  const cur = STATUS[r.status].step;
  const stepper = document.getElementById("my-stepper");
  stepper.innerHTML = "";
  STEP_DEFS.forEach((s, i) => {
    const li = document.createElement("li");
    const ev = r.events.find(e => e[0] === s.name);
    if(r.status === "cancel"){ li.className = ""; }
    else if(ev && (i < cur || r.status === "done")) li.className = "done";
    else if(i === cur) li.className = "now";
    li.innerHTML = '<span class="dot">' + (i + 1) + '</span><span><span class="st">' + s.name + '</span><br><span class="sd">' +
      (ev ? ev[1] : s.desc) + '</span></span>' + (ev ? '<span class="stm num">' + ev[2] + '</span>' : '');
    stepper.appendChild(li);
  });
  const card = document.getElementById("my-staff-card");
  if(r.staff){
    card.style.display = "block";
    document.getElementById("my-staff-name").textContent = r.staff;
    document.getElementById("my-task-name").textContent = m.name;
    document.getElementById("my-when").textContent = r.date + " " + r.time + "〜";
  } else {
    card.style.display = "none";
  }
  const ul = document.getElementById("my-notifs");
  ul.innerHTML = "";
  state.notifs.filter(n => n.reqId === r.id).forEach(n => {
    const li = document.createElement("li");
    li.innerHTML = '<span class="tag">' + n.channel + '通知</span><span>' + n.text + '</span><span class="nt num">' + n.time + '</span>';
    ul.appendChild(li);
  });
  const rep = document.getElementById("my-report");
  if(r.status === "done" && r.report){
    rep.style.display = "block";
    rep.textContent = "完了報告：" + r.report;
  } else {
    rep.style.display = "none";
  }
}

/* ---------- 管理画面 ---------- */
function renderAdmin(){
  const rs = state.requests;
  document.getElementById("k-total").innerHTML = rs.length + "<small> 件</small>";
  const active = rs.filter(r => r.status === "matched" || r.status === "working").length;
  document.getElementById("k-active").innerHTML = active + "<small> 件</small>";
  const done = rs.filter(r => r.status === "done");
  document.getElementById("k-done").innerHTML = done.length + "<small> 件</small>";
  document.getElementById("k-sales").textContent = yen(done.reduce((s, r) => s + menuOf(r).price, 0));
  const tb = document.getElementById("a-rows");
  tb.innerHTML = "";
  rs.forEach(r => {
    const m = menuOf(r);
    const tr = document.createElement("tr");
    const canCancel = r.status !== "done" && r.status !== "cancel";
    tr.innerHTML = "<td class='num'>" + r.id + "</td><td>" + m.name + "</td><td>" + r.client + " 様</td>" +
      "<td>" + r.date + " " + r.time + "</td><td class='num'>" + yen(m.price) + "</td>" +
      "<td><span class='chip " + STATUS[r.status].chip + "'>" + STATUS[r.status].label + "</span></td>" +
      "<td>" + (r.staff || "未定") + "</td>" +
      "<td class='ops'><button class='mini-btn' data-cancel='" + r.id + "'" + (canCancel ? "" : " disabled") + ">取消・返金済みにする</button></td>";
    tb.appendChild(tr);
  });
  tb.querySelectorAll("[data-cancel]").forEach(b => {
    b.addEventListener("click", () => {
      const r = reqById(b.dataset.cancel);
      r.status = "cancel";
      addEvent(r, "取消・返金済み", "運営が取り消し、返金処理済みにしました");
      pushNotif(r, "メール", "依頼が取り消され、返金処理が行われました");
      renderAll();
    });
  });
}
document.getElementById("a-csv").addEventListener("click", () => {
  const head = "依頼ID,タスク,依頼者,希望日,開始時刻,エリア,金額,状態,担当スタッフ";
  const lines = state.requests.map(r => {
    const m = menuOf(r);
    return [r.id, m.name, r.client + " 様", r.date, r.time, r.area, m.price, STATUS[r.status].label, r.staff || "未定"].join(",");
  });
  const csv = "﻿" + head + "\n" + lines.join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], {type:"text/csv"}));
  a.download = "oyama-task-summary.csv";
  a.click();
  URL.revokeObjectURL(a.href);
});

function renderAll(){
  renderOffers();
  renderMyProgress();
  renderAdmin();
}
renderAll();
