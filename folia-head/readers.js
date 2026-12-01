globalThis.openReaders = function (sliceImages, volumeAssets) {

      const assets = sliceImages,
        ids = ["ct", "t1", "t2", "pd", "tissue"];
      const filenames = [
        "c_vm1125.fro.png",
        "m_vm1125.t1.png",
        "m_vm1125.t2.png",
        "m_vm1125.pd.png",
        "a_vm1125.png",
      ];
      const copy = {
        tr: [
          "Başın beş görünümü",
          "VM1125 · Aynı donör ve kaynak kesit numarası. İki görüntü seçip karşılaştırın. Büyüttüğünüz görüntüde incelemek istediğiniz yere dokunun.",
          "Büyütme",
          "Merkeze dön",
          "Gözlem çalışması",
          "Gözlem anahtarını aç",
          "Sonraki karşılaştırma",
          "Anatomik kesit fotoğrafını aç",
          "Dondurma sonrası BT",
          "T1 MR",
          "T2 MR",
          "Proton yoğunluğu MR",
          "Kriyokesit",
          "NLM örnek arşivinden 1 Aralık 2026 tarihli eğitim kopyasıdır. Görüntü alanları ve çözünürlükler farklıdır. Piksel hizalaması ve güncel klinik doğruluk doğrulanmamıştır.",
        ],
        en: [
          "Five views of the head",
          "VM1125 · One donor and source section number. Choose two images to compare. When zoomed in, tap the detail you want to inspect.",
          "Magnification",
          "Recenter",
          "Observation practice",
          "Reveal observation guide",
          "Next comparison",
          "Show anatomical section photograph",
          "Post-freezing CT",
          "T1 MRI",
          "T2 MRI",
          "Proton density MRI",
          "Cryosection",
          "Educational copy of the NLM sample archive accessed December 1, 2026. Fields of view and resolutions differ. Pixel registration and current clinical accuracy have not been established.",
        ],
      };
      const tasks = [
        {
          a: "ct",
          b: "tissue",
          tr: [
            "Kemik sınırını iki görünümde gözünüzle takip edin.",
            "BT’de parlak dış konturu bulun. Fotoğrafta aynı bölgedeki doku ve renk sınırını arayın. İki panelde yakınlaştırma merkezi ayrı seçilir.",
          ],
          en: [
            "Trace the skull boundary in both views.",
            "Find the bright outer contour on CT. Look for the corresponding tissue and colour boundary on the photograph. Each panel has its own zoom centre.",
          ],
        },
        {
          a: "t1",
          b: "t2",
          tr: [
            "İki MR sekansında aynı boşluğa bakın. Parlaklık nasıl değişiyor?",
            "Önce dış konturla aynı bölgeyi bulun, sonra o bölgede sinyali karşılaştırın. Kontrasttaki değişimi yapıdaki bir değişimden ayırın.",
          ],
          en: [
            "Look at the same space in the two MR sequences. How does brightness change?",
            "Locate the same region using the outline, then compare its signal. Separate a change of contrast from a change of structure.",
          ],
        },
        {
          a: "pd",
          b: "ct",
          tr: [
            "Konum bulmak için bir sabit referans seçin.",
            "Kemik sınırını veya orta hattı referans alın. Farklı görüntüleme yöntemlerinin kenarları nasıl gösterdiğini karşılaştırın.",
          ],
          en: [
            "Choose a stable reference to locate a feature in both images.",
            "Use the skull boundary or midline. Compare how each imaging method depicts edges.",
          ],
        },
      ];
      const el = (id) => document.getElementById(id);
      let lang = document.documentElement.lang,
        step = 0,
        hint = false;
      const shown = { A: false, B: false };
      function draw(side) {
        const select = el(side.toLowerCase()),
          name = select.value,
          i = ids.indexOf(name),
          image = el("image" + side),
          button = el("show" + side),
          hidden = name === "tissue" && !shown[side];
        image.hidden = hidden;
        image.style.visibility = hidden ? "hidden" : "visible";
        button.hidden = !hidden;
        button.textContent = copy[lang][7];
        image.src = assets[name];
        image.alt = copy[lang][8 + i];
        el("filename" + side).textContent = filenames[i];
        image.style.transform = "scale(" + el("zoom").value + ")";
      }
      function display(taskReset = false) {
        const t = copy[lang];
        document.documentElement.lang = lang;
        el("lang").textContent = lang === "en" ? "Türkçe" : "English";
        for (const [i, id] of [
          "title",
          "intro",
          "zoomText",
          "reset",
          "exercise",
          "hint",
          "next",
        ].entries())
          el(id).textContent = t[i];
        el("limit").textContent = t[13];
        el("task").textContent = tasks[step][lang][0];
        el("feedback").textContent = hint ? tasks[step][lang][1] : "";
        for (const side of ["A", "B"]) {
          const sel = el(side.toLowerCase()),
            key = taskReset ? tasks[step][side.toLowerCase()] : sel.value;
          sel.replaceChildren(...ids.map((k, i) => new Option(t[8 + i], k)));
          sel.value = key;
          draw(side);
        }
      }
      function center() {
        for (const id of ["imageA", "imageB"]) {
          el(id).style.setProperty("--x", "50%");
          el(id).style.setProperty("--y", "50%");
        }
      }
      for (const side of ["A", "B"]) {
        el(side.toLowerCase()).onchange = () => {
          shown[side] = false;
          draw(side);
        };
        el("show" + side).onclick = (e) => {
          e.stopPropagation();
          shown[side] = true;
          draw(side);
        };
        el("scene" + side).onclick = (e) => {
          const node = e.currentTarget,
            box = node.getBoundingClientRect(),
            img = el("image" + side);
          img.style.setProperty(
            "--x",
            ((e.clientX - box.left) / box.width) * 100 + "%",
          );
          img.style.setProperty(
            "--y",
            ((e.clientY - box.top) / box.height) * 100 + "%",
          );
        };
      }
      el("reset").onclick = () => {
        el("zoom").value = 1;
        center();
        display();
      };
      el("zoom").oninput = () => {
        draw("A");
        draw("B");
      };
      el("lang").onclick = () => {
        lang = lang === "en" ? "tr" : "en";
        display();
      };
      el("hint").onclick = () => {
        hint = !hint;
        display();
      };
      el("next").onclick = () => {
        step = (step + 1) % tasks.length;
        hint = false;
        shown.A = shown.B = false;
        el("zoom").value = 1;
        center();
        display(true);
      };
      display(true);
    
(() => {
  const t = {
    tr: {
      volTitle: "Başın üç boyutlu BT kesitleri",
      volIntro:
        "Aynı Visible Male donörünün VM1020–VM1147 aralığından 128 ardışık kesit. Bir düzlemde bir noktaya dokunun veya kaydırıcıları kullanın. Üç kesit ve yüzeydeki işaret aynı konumu izler.",
      surfaceLabel: "Yoğun yapıların 3B yüzeyi",
      yawLabel: "Döndür",
      surfaceNote:
        "Çizgi son seçilen düzlemi, halka seçili noktanın izdüşümünü gösterir. Halka yüzeyin gerisinde de olabilir.",
      axLabel: "Aksiyel",
      corLabel: "Koronal",
      sagLabel: "Sagital",
      zLabel: "Baş → ayak",
      yLabel: "Ön → arka",
      xLabel: "Sağ → sol",
      axNote: "Üst ön, alt arka. Ekranın solu donörün sağıdır.",
      corNote: "Üst baş, alt ayak. Ekranın solu donörün sağıdır.",
      sagNote: "Üst baş, alt ayak. Ekranın solu ön taraftır.",
      vhome: "VM1125’e dön",
      vlimit:
        "Arşiv örneğinden eğitim rekonstrüksiyonu. Kaynak kesit aralığı 1 mm, görüntü içi örnekleme yaklaşık 1,05 mm. Sabit yoğunluk eşiği tarama desteğini de gösterebilir. Bu alan başın bir bölümünü kapsar. MR ve fotoğrafla piksel düzeyinde hizalama yapılmadı.",
      vsrc: "NLM · BT kaynak dizini",
      location: "Seçili nokta",
      loading: "Hacim açılıyor…",
      failed:
        "Hacim açılamadı. İki görüntülü karşılaştırma yukarıda kullanılabilir.",
    },
    en: {
      volTitle: "Head CT in three dimensions",
      volIntro:
        "128 consecutive slices from VM1020–VM1147 of the same Visible Male donor. Tap a point in a plane or move the sliders. The three sections and the surface marker track the same location.",
      surfaceLabel: "High-density surface in 3D",
      yawLabel: "Rotate",
      surfaceNote:
        "The outline marks the last selected plane. The ring projects the selected point, which may lie behind the surface.",
      axLabel: "Axial",
      corLabel: "Coronal",
      sagLabel: "Sagittal",
      zLabel: "Head → feet",
      yLabel: "Front → back",
      xLabel: "Right → left",
      axNote:
        "Anterior at top, posterior at bottom. Screen left is donor right.",
      corNote:
        "Superior at top, inferior at bottom. Screen left is donor right.",
      sagNote: "Superior at top, inferior at bottom. Screen left is anterior.",
      vhome: "Return to VM1125",
      vlimit:
        "Educational reconstruction from archived images. Source slice spacing is 1 mm and in-plane sampling is approximately 1.05 mm. The fixed intensity threshold can include scanner supports. The slab covers part of the head. MRI and photography are not pixel-registered to this volume.",
      vsrc: "NLM · CT source directory",
      location: "Selected point",
      loading: "Opening volume…",
      failed:
        "The volume could not open. The two-image reader above remains available.",
    },
  };
  const $ = (id) => document.getElementById(id);
  const assets = volumeAssets;
  const point = { x: 128, y: 128, z: 105 };
  let active = "ax",
    yaw = 2,
    vox,
    surface,
    failed = false;
  const specs = {
    ax: { a: "x", b: "y", n: "z" },
    cor: { a: "x", b: "z", n: "y" },
    sag: { a: "y", b: "z", n: "x" },
  };
  const local = () => t[document.documentElement.lang];
  const dx = 270 / 256;
  function labels() {
    const copy = local();
    Object.keys(copy).forEach((k) => {
      if ($(k)) $(k).textContent = copy[k];
    });
    status();
  }
  function status() {
    const s = local();
    $("vpoint").textContent = failed
      ? s.failed
      : vox
        ? s.location +
          " · VM" +
          (1020 + point.z) +
          " · X " +
          (point.x + 1) +
          "/256 · Y " +
          (point.y + 1) +
          "/256 · Z " +
          (point.z + 1) +
          "/128"
        : s.loading;
  }
  function image(url) {
    return new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
  }
  function index(x, y, z) {
    return (z * 256 + y) * 256 + x;
  }
  function slice(plane) {
    const c = $("v" + plane),
      ctx = c.getContext("2d"),
      im = ctx.createImageData(c.width, c.height),
      spec = specs[plane];
    for (let b = 0; b < c.height; b++) {
      for (let a = 0; a < 256; a++) {
        const v =
          vox[
            plane === "ax"
              ? index(a, b, point.z)
              : plane === "cor"
                ? index(a, point.y, b)
                : index(point.x, a, b)
          ];
        const i = (b * 256 + a) * 4;
        im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
        im.data[i + 3] = 255;
      }
    }
    ctx.putImageData(im, 0, 0);
    const a = point[spec.a] + 0.5,
      b = point[spec.b] + 0.5;
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#69edda";
    ctx.beginPath();
    ctx.moveTo(0, b);
    ctx.lineTo(a - 3, b);
    ctx.moveTo(a + 3, b);
    ctx.lineTo(256, b);
    ctx.moveTo(a, 0);
    ctx.lineTo(a, b - 3);
    ctx.moveTo(a, b + 3);
    ctx.lineTo(a, c.height);
    ctx.stroke();
    c.dataset.selected = [point.x, point.y, point.z].join(",");
    c.dataset.value = String(vox[index(point.x, point.y, point.z)]);
  }
  function project(v) {
    const x = (v[0] - 127.5) * dx,
      y = (v[1] - 127.5) * dx,
      z = v[2] - 63.5,
      a = (yaw * Math.PI) / 12,
      p = (14 * Math.PI) / 180,
      co = Math.cos(a),
      si = Math.sin(a);
    return [
      160 + 0.88 * (co * x + si * y),
      104 +
        0.88 * (si * Math.sin(p) * x - co * Math.sin(p) * y + Math.cos(p) * z),
    ];
  }
  function renderSurface() {
    const c = $("v3d"),
      ctx = c.getContext("2d");
    ctx.drawImage(
      surface,
      (yaw % 6) * 320,
      Math.floor(yaw / 6) * 208,
      320,
      208,
      0,
      0,
      320,
      208,
    );
    const spec = specs[active],
      max = { x: 255, y: 255, z: 127 },
      corners = [
        [0, 0],
        [max[spec.a], 0],
        [max[spec.a], max[spec.b]],
        [0, max[spec.b]],
      ];
    ctx.beginPath();
    for (const [i, [a, b]] of corners.entries()) {
      const q = { ...point, [spec.a]: a, [spec.b]: b };
      const [u, v] = project([q.x, q.y, q.z]);
      if (!i) ctx.moveTo(u, v);
      else ctx.lineTo(u, v);
    }
    ctx.closePath();
    ctx.strokeStyle = "#9ee1d4";
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    const [u, v] = project([point.x, point.y, point.z]);
    ctx.beginPath();
    ctx.arc(u, v, 4.5, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#152523";
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#ffcd76";
    ctx.stroke();
    c.dataset.projected = [u.toFixed(4), v.toFixed(4)].join(",");
    c.dataset.plane = active;
  }
  function draw() {
    if (!vox || !surface) return;
    for (const name of Object.keys(specs)) slice(name);
    renderSurface();
    for (const dim of ["x", "y", "z"]) {
      $("v" + dim).value = point[dim];
      $(dim + "Out").value =
        dim === "z" ? "VM" + (1020 + point.z) : String(point[dim] + 1);
    }
    $("vyaw").value = yaw;
    $("yawOut").value = 15 * yaw + "°";
    status();
  }
  for (const [name, spec] of Object.entries(specs)) {
    const c = $("v" + name);
    c.addEventListener("click", (e) => {
      const box = c.getBoundingClientRect();
      for (const [key, num, size, limit] of [
        [spec.a, e.clientX - box.left, box.width, c.width],
        [spec.b, e.clientY - box.top, box.height, c.height],
      ])
        point[key] = Math.max(
          0,
          Math.min(limit - 1, Math.floor((num * limit) / size)),
        );
      active = name;
      draw();
    });
    $("v" + spec.n).oninput = (e) => {
      point[spec.n] = Number(e.target.value);
      active = name;
      draw();
    };
  }
  $("vyaw").oninput = (e) => {
    yaw = Number(e.target.value);
    draw();
  };
  $("vhome").onclick = () => {
    Object.assign(point, { x: 128, y: 128, z: 105 });
    active = "ax";
    yaw = 2;
    draw();
  };
  new MutationObserver(labels).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"],
  });
  labels();
  Promise.all([image(assets.volume), image(assets.surface)])
    .then(([im, s]) => {
      const atlas = document.createElement("canvas");
      atlas.width = im.width;
      atlas.height = im.height;
      const ctx = atlas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(im, 0, 0);
      const data = new Uint8Array(256 * 256 * 128);
      for (let z = 0; z < 128; z++) {
        const row = ctx.getImageData(
          (z % 8) * 256,
          Math.floor(z / 8) * 256,
          256,
          256,
        ).data;
        for (let i = 0; i < 65536; i++) data[z * 65536 + i] = row[i * 4];
      }
      vox = data;
      surface = s;
      atlas.width = atlas.height = 1;
      draw();
    })
    .catch(() => {
      failed = true;
      status();
    });
})();

};
