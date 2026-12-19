(function () {
  "use strict";

  const STORAGE_KEY = "shopping-memo-items-v1";

  const SHOPS = {
    amazon: { label: "Amazon", cls: "shop-amazon" },
    rakuten: { label: "楽天市場", cls: "shop-rakuten" },
    yahoo: { label: "Yahoo!ショッピング", cls: "shop-yahoo" },
    mercari: { label: "メルカリ", cls: "shop-mercari" },
    other: { label: "その他", cls: "shop-other" }
  };

  const GENRES = {
    food: "食品・飲料",
    daily: "日用品",
    fashion: "ファッション",
    electronics: "家電・PC",
    books: "本・文具",
    hobby: "趣味・ゲーム",
    beauty: "美容・健康",
    other: "その他"
  };

  // DOM
  const form = document.getElementById("item-form");
  const editIdInput = document.getElementById("edit-id");
  const nameInput = document.getElementById("name");
  const urlInput = document.getElementById("url");
  const priceInput = document.getElementById("price");
  const shopInput = document.getElementById("shop");
  const genreInput = document.getElementById("genre");
  const memoInput = document.getElementById("memo");
  const formTitle = document.getElementById("form-title");
  const submitBtn = document.getElementById("submit-btn");
  const cancelBtn = document.getElementById("cancel-btn");

  const filterShop = document.getElementById("filter-shop");
  const filterGenre = document.getElementById("filter-genre");
  const sortSelect = document.getElementById("sort");
  const listEl = document.getElementById("list");
  const emptyEl = document.getElementById("empty");
  const summaryEl = document.getElementById("summary");

  const exportBtn = document.getElementById("export-btn");
  const importFile = document.getElementById("import-file");
  const clearBtn = document.getElementById("clear-btn");

  // 状態
  let items = load();

  // ---------- 保存・読み込み ----------
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const data = raw ? JSON.parse(raw) : [];
      return Array.isArray(data) ? data : [];
    } catch (e) {
      console.error(e);
      return [];
    }
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }

  // ---------- ユーティリティ ----------
  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // http / https のURLだけを許可（javascript: などを防ぐ）
  function safeUrl(url) {
    try {
      const u = new URL(url);
      return (u.protocol === "http:" || u.protocol === "https:") ? u.href : null;
    } catch (e) {
      return null;
    }
  }

  function formatPrice(n) {
    return "¥" + Number(n).toLocaleString("ja-JP");
  }

  function formatDate(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return "";
    return d.toLocaleDateString("ja-JP");
  }

  // ---------- フォーム ----------
  function resetForm() {
    form.reset();
    editIdInput.value = "";
    shopInput.value = "amazon";
    genreInput.value = "daily";
    formTitle.textContent = "商品を追加";
    submitBtn.textContent = "追加する";
    cancelBtn.hidden = true;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    const name = nameInput.value.trim();
    if (!name) return;

    const rawUrl = urlInput.value.trim();
    let url = "";
    if (rawUrl) {
      const safe = safeUrl(rawUrl);
      if (!safe) {
        alert("URLは http:// または https:// で始まる形式で入力してください。");
        return;
      }
      url = safe;
    }

    const priceVal = priceInput.value.trim();
    const price = priceVal === "" ? null : Math.max(0, Math.floor(Number(priceVal)));

    const data = {
      name: name,
      url: url,
      price: price,
      shop: shopInput.value,
      genre: genreInput.value,
      memo: memoInput.value.trim()
    };

    const editId = editIdInput.value;
    if (editId) {
      items = items.map(function (it) {
        return it.id === editId ? Object.assign({}, it, data, { updatedAt: new Date().toISOString() }) : it;
      });
    } else {
      items.push(Object.assign({
        id: uid(),
        createdAt: new Date().toISOString(),
        done: false
      }, data));
    }

    save();
    resetForm();
    render();
  });

  cancelBtn.addEventListener("click", resetForm);

  // ---------- 編集・削除・購入済み ----------
  function startEdit(id) {
    const it = items.find(function (x) { return x.id === id; });
    if (!it) return;
    editIdInput.value = it.id;
    nameInput.value = it.name;
    urlInput.value = it.url || "";
    priceInput.value = it.price === null || it.price === undefined ? "" : it.price;
    shopInput.value = it.shop;
    genreInput.value = it.genre;
    memoInput.value = it.memo || "";
    formTitle.textContent = "商品を編集";
    submitBtn.textContent = "保存する";
    cancelBtn.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
    nameInput.focus();
  }

  function removeItem(id) {
    const it = items.find(function (x) { return x.id === id; });
    if (!it) return;
    if (!confirm("「" + it.name + "」を削除しますか？")) return;
    items = items.filter(function (x) { return x.id !== id; });
    save();
    render();
  }

  function toggleDone(id) {
    items = items.map(function (it) {
      return it.id === id ? Object.assign({}, it, { done: !it.done }) : it;
    });
    save();
    render();
  }

  listEl.addEventListener("click", function (e) {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const id = btn.dataset.id;
    const action = btn.dataset.action;
    if (action === "edit") startEdit(id);
    if (action === "delete") removeItem(id);
    if (action === "done") toggleDone(id);
  });

  // ---------- 絞り込み・並び替え ----------
  function getVisibleItems() {
    const shop = filterShop.value;
    const genre = filterGenre.value;
    let list = items.filter(function (it) {
      return (shop === "all" || it.shop === shop) &&
             (genre === "all" || it.genre === genre);
    });

    const sort = sortSelect.value;
    list = list.slice();
    list.sort(function (a, b) {
      switch (sort) {
        case "oldest":
          return a.createdAt.localeCompare(b.createdAt);
        case "price-asc":
          return (a.price === null ? Infinity : a.price) - (b.price === null ? Infinity : b.price);
        case "price-desc":
          return (b.price === null ? -Infinity : b.price) - (a.price === null ? -Infinity : a.price);
        case "name":
          return a.name.localeCompare(b.name, "ja");
        case "newest":
        default:
          return b.createdAt.localeCompare(a.createdAt);
      }
    });
    return list;
  }

  // ---------- 描画 ----------
  function render() {
    const visible = getVisibleItems();

    listEl.innerHTML = visible.map(function (it) {
      const shop = SHOPS[it.shop] || SHOPS.other;
      const genre = GENRES[it.genre] || GENRES.other;
      const safe = it.url ? safeUrl(it.url) : null;

      const priceHtml = it.price === null || it.price === undefined
        ? '<p class="item-price none">価格未設定</p>'
        : '<p class="item-price">' + formatPrice(it.price) + '</p>';

      const urlHtml = safe
        ? '<p class="item-url"><a href="' + escapeHtml(safe) + '" target="_blank" rel="noopener noreferrer">商品ページを開く</a></p>'
        : "";

      const memoHtml = it.memo
        ? '<p class="item-memo">' + escapeHtml(it.memo) + "</p>"
        : "";

      return (
        '<article class="item' + (it.done ? " done" : "") + '">' +
          '<p class="item-title">' + (it.done ? "✅ " : "") + escapeHtml(it.name) + "</p>" +
          priceHtml +
          '<div class="tags">' +
            '<span class="tag ' + shop.cls + '">' + escapeHtml(shop.label) + "</span>" +
            '<span class="tag">' + escapeHtml(genre) + "</span>" +
          "</div>" +
          urlHtml +
          memoHtml +
          '<p class="item-date">追加日：' + formatDate(it.createdAt) + "</p>" +
          '<div class="item-actions">' +
            '<button class="btn" data-action="done" data-id="' + it.id + '">' + (it.done ? "未購入に戻す" : "購入済みにする") + "</button>" +
            '<button class="btn" data-action="edit" data-id="' + it.id + '">編集</button>' +
            '<button class="btn danger" data-action="delete" data-id="' + it.id + '">削除</button>' +
          "</div>" +
        "</article>"
      );
    }).join("");

    emptyEl.hidden = items.length !== 0;

    // 合計（未購入・価格ありのみ）
    const notDone = visible.filter(function (it) { return !it.done && it.price !== null; });
    const total = notDone.reduce(function (sum, it) { return sum + it.price; }, 0);
    summaryEl.textContent =
      "表示中：" + visible.length + "件 ／ 全" + items.length + "件" +
      "　｜　未購入の合計（価格設定済み）：" + formatPrice(total);
  }

  filterShop.addEventListener("change", render);
  filterGenre.addEventListener("change", render);
  sortSelect.addEventListener("change", render);

  // ---------- エクスポート・インポート・全削除 ----------
  exportBtn.addEventListener("click", function () {
    const blob = new Blob([JSON.stringify(items, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "shopping-memo-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });

  importFile.addEventListener("change", function () {
    const file = importFile.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const data = JSON.parse(reader.result);
        if (!Array.isArray(data)) throw new Error("形式が違います");
        const cleaned = data
          .filter(function (x) { return x && typeof x.name === "string"; })
          .map(function (x) {
            return {
              id: x.id || uid(),
              name: String(x.name),
              url: x.url ? (safeUrl(x.url) || "") : "",
              price: typeof x.price === "number" ? x.price : null,
              shop: SHOPS[x.shop] ? x.shop : "other",
              genre: GENRES[x.genre] ? x.genre : "other",
              memo: x.memo ? String(x.memo) : "",
              done: !!x.done,
              createdAt: x.createdAt || new Date().toISOString()
            };
          });
        if (!confirm(cleaned.length + "件を読み込みます。現在のデータは置き換えられます。よろしいですか？")) return;
        items = cleaned;
        save();
        render();
      } catch (err) {
        alert("読み込みに失敗しました：" + err.message);
      } finally {
        importFile.value = "";
      }
    };
    reader.readAsText(file);
  });

  clearBtn.addEventListener("click", function () {
    if (!items.length) return;
    if (!confirm("すべての商品を削除します。よろしいですか？")) return;
    items = [];
    save();
    render();
  });

  // 初期表示
  resetForm();
  render();
})();
