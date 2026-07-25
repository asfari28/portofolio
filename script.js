(() => {
  "use strict";

  /* --------------------------------------------------------------------
     Footer year
  -------------------------------------------------------------------- */
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* --------------------------------------------------------------------
     Mobile nav toggle
  -------------------------------------------------------------------- */
  const menuToggle = document.getElementById("menuToggle");
  const navLinks = document.querySelector(".nav__links");

  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("open");
      menuToggle.classList.toggle("open", isOpen);
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navLinks.classList.remove("open");
        menuToggle.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* --------------------------------------------------------------------
     Active nav link on scroll
  -------------------------------------------------------------------- */
  const sections = document.querySelectorAll("main section[id]");
  const navAnchors = document.querySelectorAll("[data-nav]");

  const setActiveLink = (id) => {
    navAnchors.forEach((a) => {
      a.classList.toggle("active", a.getAttribute("href") === `#${id}`);
    });
  };

  if ("IntersectionObserver" in window && sections.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveLink(entry.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );
    sections.forEach((s) => navObserver.observe(s));
  }

  /* --------------------------------------------------------------------
     Scroll reveal animations
  -------------------------------------------------------------------- */
  const revealEls = document.querySelectorAll(".reveal");

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -60px 0px" }
    );
    revealEls.forEach((el, i) => {
      el.style.transitionDelay = `${Math.min(i % 4, 3) * 60}ms`;
      revealObserver.observe(el);
    });
  } else {
    revealEls.forEach((el) => el.classList.add("in-view"));
  }

  /* --------------------------------------------------------------------
     Hero growth-chart draw-in (once, on load)
  -------------------------------------------------------------------- */
  const chartLine = document.getElementById("chartLine");
  const chartPoints = document.querySelector(".chart-points");
  const chartFill = document.querySelector(".chart-fill");

  window.requestAnimationFrame(() => {
    setTimeout(() => {
      if (chartLine) chartLine.classList.add("draw");
      if (chartFill) chartFill.classList.add("show");
    }, 250);
    setTimeout(() => {
      if (chartPoints) chartPoints.classList.add("show");
    }, 1600);
  });

  /* --------------------------------------------------------------------
     Back to top button
  -------------------------------------------------------------------- */
  const backToTop = document.getElementById("backToTop");
  if (backToTop) {
    window.addEventListener(
      "scroll",
      () => {
        backToTop.classList.toggle("show", window.scrollY > 700);
      },
      { passive: true }
    );
    backToTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* --------------------------------------------------------------------
     Photo gallery: upload, preview, persist (localStorage), lightbox
  -------------------------------------------------------------------- */
  const STORAGE_KEY = "nap-portfolio-gallery";
  const MAX_DIMENSION = 1600;
  const JPEG_QUALITY = 0.82;

  const photoInput = document.getElementById("photoInput");
  const dropZone = document.getElementById("dropZone");
  const galleryGrid = document.getElementById("galleryGrid");
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxClose = document.getElementById("lightboxClose");

  const loadPhotos = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (err) {
      console.warn("Galeri: gagal membaca penyimpanan lokal.", err);
      return [];
    }
  };

  const savePhotos = (photos) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(photos));
    } catch (err) {
      console.warn("Galeri: gagal menyimpan foto (kuota penuh?).", err);
      alert("Penyimpanan browser penuh. Coba hapus beberapa foto lama sebelum menambah yang baru.");
    }
  };

  const renderEmptyState = () => {
    const empty = document.createElement("p");
    empty.className = "gallery__empty";
    empty.textContent = "Belum ada foto. Tambahkan momen pertama Anda di atas.";
    galleryGrid.appendChild(empty);
  };

  const renderGallery = () => {
    if (!galleryGrid) return;
    const photos = loadPhotos();
    galleryGrid.innerHTML = "";

    if (!photos.length) {
      renderEmptyState();
      return;
    }

    photos.forEach((photo) => {
      const item = document.createElement("div");
      item.className = "gallery__item";

      const img = document.createElement("img");
      img.src = photo.data;
      img.alt = photo.name || "Foto galeri";
      img.loading = "lazy";
      img.addEventListener("click", () => openLightbox(photo.data, photo.name));

      const removeBtn = document.createElement("button");
      removeBtn.className = "gallery__remove";
      removeBtn.setAttribute("aria-label", "Hapus foto");
      removeBtn.textContent = "✕";
      removeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const remaining = loadPhotos().filter((p) => p.id !== photo.id);
        savePhotos(remaining);
        renderGallery();
      });

      item.appendChild(img);
      item.appendChild(removeBtn);
      galleryGrid.appendChild(item);
    });
  };

  const resizeImage = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
            const scale = MAX_DIMENSION / Math.max(width, height);
            width = Math.round(width * scale);
            height = Math.round(height * scale);
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", JPEG_QUALITY));
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    if (!files.length) return;

    const photos = loadPhotos();

    for (const file of files) {
      try {
        const dataUrl = await resizeImage(file);
        photos.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name,
          data: dataUrl,
        });
      } catch (err) {
        console.warn("Gagal memproses foto:", file.name, err);
      }
    }

    savePhotos(photos);
    renderGallery();
  };

  if (photoInput) {
    photoInput.addEventListener("change", (e) => {
      handleFiles(e.target.files);
      photoInput.value = "";
    });
  }

  if (dropZone) {
    ["dragenter", "dragover"].forEach((evt) => {
      dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropZone.classList.add("dragover");
      });
    });
    ["dragleave", "drop"].forEach((evt) => {
      dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropZone.classList.remove("dragover");
      });
    });
    dropZone.addEventListener("drop", (e) => {
      if (e.dataTransfer && e.dataTransfer.files) handleFiles(e.dataTransfer.files);
    });
  }

  function openLightbox(src, alt) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    lightboxImg.alt = alt || "Foto galeri diperbesar";
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    document.body.style.overflow = "";
  }

  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLightbox();
  });

  renderGallery();
})();
