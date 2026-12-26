(() => {
  if (document.getElementById("efi-video-tab")) return;
  const nav = document.querySelector("nav");
  const main = document.querySelector("main");
  if (!nav || !main) return;

  const style = document.createElement("style");
  style.textContent = `
    #efi-video-page .card{background:#142238;border:1px solid #2a405d;border-radius:14px;padding:14px;margin:10px 0}
    #efi-video-page .hint{color:#a4b4ca;font-size:12px;line-height:1.5}
    #efi-video-page label{display:block;margin:8px 0;font-size:12px}
    #efi-video-page input{display:block;width:100%;padding:10px;margin-top:4px;background:#0b1728;color:white;border:1px solid #2a405d;border-radius:9px}
    #efi-video-page button{padding:10px 12px;margin:4px 3px 4px 0;border:1px solid #2a405d;border-radius:10px;background:#142238;color:white;font-weight:650}
    #efi-video-page button.primary{background:#75e1c2;color:#06150f}
    #efi-video-page .vitem{padding:12px 0;border-bottom:1px solid #2a405d}
    #efi-video-page .small{font-size:11px;color:#a4b4ca}
    #efi-video-page .fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
    #efi-video-page video{width:100%;max-height:360px;background:#000;border-radius:10px}
  `;
  document.head.appendChild(style);

  const tab = document.createElement("button");
  tab.id = "efi-video-tab";
  tab.textContent = "Video Lab";
  tab.dataset.efiVideoTab = "1";
  nav.appendChild(tab);

  const page = document.createElement("section");
  page.id = "efi-video-page";
  page.className = "page";
  page.style.display = "none";
  page.innerHTML = `
    <div class="card">
      <h2>Match Video Lab</h2>
      <p class="hint">Import full eFootball screen recordings or short clips. Video files are stored in this browser's IndexedDB, separately from your EFI player and career database.</p>
      <label>Select recordings<input id="efi-v-files" type="file" accept="video/*" multiple></label>
      <button class="primary" id="efi-v-import">Import recordings</button>
      <p class="hint" id="efi-v-status">Ready.</p>
    </div>
    <div class="card"><h2>Recording library</h2><div id="efi-v-list">Loading…</div></div>
    <div class="card" id="efi-v-work" hidden>
      <h2 id="efi-v-title">Recording review</h2>
      <video id="efi-v-player" controls playsinline></video>
      <p class="hint">Create a separate segment for each match in this recording. Include the match from kick-off to the final whistle. Halftime remains part of the same match. EFI does not guess boundaries or treat halftime as a new game.</p>
      <div class="fields">
        <label>Start time (seconds)<input id="efi-v-start" type="number" min="0" value="0"></label>
        <label>End time (seconds)<input id="efi-v-end" type="number" min="1"></label>
        <label>Your team<input id="efi-v-team" placeholder="Your team"></label>
        <label>Opponent<input id="efi-v-opponent" placeholder="Opponent"></label>
        <label>Your score<input id="efi-v-for" type="number" min="0" value="0"></label>
        <label>Opponent score<input id="efi-v-against" type="number" min="0" value="0"></label>
      </div>
      <button class="primary" id="efi-v-add-segment">Save match segment</button>
      <div id="efi-v-segments"></div>
    </div>
    <div class="card">
      <h2>Analysis and verification</h2>
      <p class="hint"><b>Current capability:</b> video import, playback and manual multi-match segmentation. Automatic card recognition, scoreboard OCR, goal/assist detection, substitution recognition, shot/save extraction and computer-vision player ratings are not yet active. EFI will not invent statistics or silently alter career totals. Detected events must be reviewed before they count.</p>
      <p class="hint">For accurate match analysis, a dedicated video-analysis engine still needs to be integrated and validated against real eFootball recordings. Standard video alone cannot reliably provide every advanced metric.</p>
    </div>
  `;
  main.insertBefore(page, main.querySelector("footer") || null);

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const DB_NAME = "efi-video-library-v05";
  let activeId = null, activeUrl = null;

  function dbOpen() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore("recordings", {keyPath:"id"});
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function store(id, blob) {
    const db = await dbOpen();
    return new Promise((resolve,reject) => {
      const tx = db.transaction("recordings","readwrite");
      tx.objectStore("recordings").put({id,blob});
      tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
    });
  }
  async function read(id) {
    const db = await dbOpen();
    return new Promise((resolve,reject) => {
      const req = db.transaction("recordings").objectStore("recordings").get(id);
      req.onsuccess = () => resolve(req.result?.blob || null);
      req.onerror = () => reject(req.error);
    });
  }
  async function erase(id) {
    const db = await dbOpen();
    return new Promise((resolve,reject) => {
      const tx = db.transaction("recordings","readwrite");
      tx.objectStore("recordings").delete(id);
      tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
    });
  }
  const metaKey = "efi-v05-video-metadata";
  const getMeta = () => { try { return JSON.parse(localStorage.getItem(metaKey) || "[]"); } catch { return []; } };
  const setMeta = a => localStorage.setItem(metaKey, JSON.stringify(a));
  const status = t => { document.getElementById("efi-v-status").textContent = t; };

  function renderList() {
    const list = getMeta();
    document.getElementById("efi-v-list").innerHTML = list.length ? list.slice().reverse().map(v =>
      `<div class="vitem"><b>${esc(v.name)}</b><div class="small">${new Date(v.date).toLocaleString()} · ${(v.size/1048576).toFixed(1)} MB · ${(v.segments||[]).length} match segment(s)</div><button data-open="${esc(v.id)}">Open</button><button data-delete="${esc(v.id)}">Delete</button></div>`
    ).join("") : "No recordings imported yet.";
  }
  function renderSegments() {
    const v = getMeta().find(x => x.id === activeId);
    if (!v) return;
    document.getElementById("efi-v-segments").innerHTML = (v.segments||[]).map((s,i) =>
      `<div class="vitem"><b>Match ${i+1}: ${esc(s.team||"Your team")} ${s.for}–${s.against} ${esc(s.opponent)}</b><div class="small">${s.start}s–${s.end}s</div></div>`
    ).join("") || "No match segments saved yet.";
  }

  nav.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b === tab) {
      e.preventDefault();
      document.querySelectorAll("nav button").forEach(x => x.classList.toggle("active", x === tab));
      document.querySelectorAll("main .page").forEach(x => { x.classList.remove("active"); x.style.display = "none"; });
      page.classList.add("active"); page.style.display = "block";
      renderList();
      return;
    }
    // Keep ordinary v0.4 tabs working after the Video Lab has been opened.
    setTimeout(() => {
      document.querySelectorAll("main .page").forEach(x => {
        const active = x.classList.contains("active");
        x.style.display = active ? "block" : "none";
      });
    }, 0);
  });

  document.getElementById("efi-v-import").onclick = async () => {
    const files = [...document.getElementById("efi-v-files").files];
    if (!files.length) return alert("Choose at least one video first.");
    status("Importing recordings…");
    const meta = getMeta();
    for (const file of files) {
      if (!file.type.startsWith("video/")) continue;
      const id = "v05-" + Date.now() + "-" + Math.random().toString(36).slice(2,8);
      try {
        await store(id,file);
        meta.push({id,name:file.name,size:file.size,date:Date.now(),segments:[]});
      } catch (err) {
        setMeta(meta); renderList();
        status("Storage limit reached while importing " + file.name + ". Try a shorter recording or free device storage.");
        return;
      }
    }
    setMeta(meta);
    document.getElementById("efi-v-files").value = "";
    status("Import complete. Open a recording below to review it.");
    renderList();
  };

  document.getElementById("efi-v-list").addEventListener("click", async e => {
    const open = e.target.closest("[data-open]");
    const del = e.target.closest("[data-delete]");
    if (open) {
      const id = open.dataset.open, v = getMeta().find(x=>x.id===id), blob = await read(id);
      if (!blob) return alert("This video is missing from this browser. Please import it again.");
      if (activeUrl) URL.revokeObjectURL(activeUrl);
      activeId = id; activeUrl = URL.createObjectURL(blob);
      document.getElementById("efi-v-work").hidden = false;
      document.getElementById("efi-v-title").textContent = v.name;
      const player = document.getElementById("efi-v-player");
      player.src = activeUrl;
      player.onloadedmetadata = () => { document.getElementById("efi-v-end").value = Math.floor(player.duration || 1); };
      renderSegments();
      document.getElementById("efi-v-work").scrollIntoView({behavior:"smooth"});
    }
    if (del && confirm("Delete this recording and its segments?")) {
      await erase(del.dataset.delete);
      setMeta(getMeta().filter(x=>x.id!==del.dataset.delete));
      if (activeId===del.dataset.delete) {
        if(activeUrl) URL.revokeObjectURL(activeUrl);
        activeId=null; activeUrl=null;
        document.getElementById("efi-v-work").hidden=true;
      }
      renderList();
    }
  });

  document.getElementById("efi-v-add-segment").onclick = () => {
    const meta = getMeta(), v = meta.find(x=>x.id===activeId);
    if (!v) return;
    const start = Math.max(0,Number(document.getElementById("efi-v-start").value)||0);
    const end = Math.max(0,Number(document.getElementById("efi-v-end").value)||0);
    const duration = document.getElementById("efi-v-player").duration || Infinity;
    if (end<=start || end>duration) return alert("Enter valid start and end times within the recording.");
    v.segments.push({
      start,end,
      team:document.getElementById("efi-v-team").value.trim(),
      opponent:document.getElementById("efi-v-opponent").value.trim(),
      for:Math.max(0,Number(document.getElementById("efi-v-for").value)||0),
      against:Math.max(0,Number(document.getElementById("efi-v-against").value)||0),
      savedAt:Date.now()
    });
    setMeta(meta); renderSegments(); renderList();
    document.getElementById("efi-v-start").value=end;
    document.getElementById("efi-v-team").value="";
    document.getElementById("efi-v-opponent").value="";
    document.getElementById("efi-v-for").value="0";
    document.getElementById("efi-v-against").value="0";
  };
  renderList();
})();
