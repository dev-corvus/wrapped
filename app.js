document.addEventListener("DOMContentLoaded", () => {
  const bookElement = document.getElementById("book");
  const btnPrev = document.getElementById("btn-prev");
  const btnNext = document.getElementById("btn-next");
  const soundToggle = document.getElementById("sound-toggle");
  const iconOn = soundToggle.querySelector(".sound-icon-on");
  const iconOff = soundToggle.querySelector(".sound-icon-off");

  let isMuted = false;
  let pageFlip = null;
  let isClicking = false;
  let activeDragPage = null;
  let startX = 0;
  let startY = 0;
  let dragStarted = false;

  const DB_NAME = "memory-album";
  const DB_STORE = "stickers";
  let signedIn = false;
  let signupMode = false;
  const currentYear = new Date().getFullYear();
  let activeYear = currentYear;
  const API_PARAM = new URLSearchParams(window.location.search).get("api");
  const API_BASE_URL = API_PARAM || "";

  const authScreen = document.getElementById("auth-screen");
  const authForm = document.getElementById("auth-form");
  const authTitle = document.getElementById("auth-title");
  const authDescription = document.getElementById("auth-description");
  const authSubmit = document.getElementById("auth-submit");
  const authSwitch = document.getElementById("auth-switch");
  const authError = document.getElementById("auth-error");
  const authClose = document.getElementById("auth-close");
  const coverYear = document.querySelector(".cover-year");
  const accountButton = document.getElementById("account-button");
  const themeToggle = document.getElementById("theme-toggle");
  const languageToggle = document.getElementById("language-toggle");
  const recordedBy = document.getElementById("recorded-by");
  const recordedDate = document.getElementById("recorded-date");
  const shareLinkButton = document.getElementById("share-link-button");
  const copyLinkButton = document.getElementById("copy-link-button");
  const sharePdfButton = document.getElementById("share-pdf-button");
  const shareLink = document.getElementById("share-link");
  const themeIconMoon = themeToggle.querySelector(".theme-icon-moon");
  const themeIconSun = themeToggle.querySelector(".theme-icon-sun");

  const translations = {
    "Acesso ao álbum": "Album access",
    "ÁLBUM PESSOAL": "PERSONAL ALBUM",
    "Entrar no álbum": "Sign in to the album",
    "Acesse suas lembranças em qualquer dispositivo.": "Access your memories from any device.",
    "Email": "Email",
    "Senha": "Password",
    "Entrar": "Sign in",
    "Criar uma conta": "Create account",
    "Criar sua conta": "Create your account",
    "Crie uma conta para guardar suas lembranças.": "Create an account to save your memories.",
    "Criar conta": "Create account",
    "Já tenho uma conta": "I already have an account",
    "Conta": "Account",
    "Sair": "Sign out",
    "Alternar som": "Toggle sound",
    "Página anterior": "Previous page",
    "Próxima página": "Next page",
    "ÁLBUM DE MEMÓRIAS": "MEMORY ALBUM",
    "Meu Álbum": "My Album",
    "Pequenos momentos, grandes histórias": "Small moments, great stories",
    "EDIÇÃO ESPECIAL": "SPECIAL EDITION",
    "SUMÁRIO": "CONTENTS",
    "Índice do álbum": "Album index",
    "Índice": "Index",
    "Família & Lar": "Family & Home",
    "Amizades": "Friendships",
    "Viagens & Passeios": "Trips & Outings",
    "Conquistas": "Achievements",
    "Descobertas": "Discoveries",
    "Momentos Especiais": "Special Moments",
    "Pág. 2": "Page 2",
    "Pág. 3": "Page 3",
    "Pág. 4": "Page 4",
    "Pág. 5": "Page 5",
    "Pág. 6": "Page 6",
    "Pág. 7": "Page 7",
    "COLEÇÃO": "COLLECTION",
    "Anos preenchidos": "Completed years",
    "Um ano de novas histórias": "A year of new stories",
    "Momentos para guardar": "Moments to keep",
    "Capítulo memorável": "Memorable chapter",
    "Este álbum está em andamento": "This album is in progress",
    "Ver álbum": "View album",
    "Edição atual": "Current edition",
    "Arquivos pessoais": "Personal archives",
    "Quem marcou": "Someone who mattered",
    "Escreva uma pequena lembrança": "Write down a small memory",
    "Em casa": "At home",
    "Adicione uma foto ou frase": "Add a photo or a phrase",
    "Momento em família": "Family moment",
    "O que tornou este dia especial?": "What made this day special?",
    "Uma tradição": "A tradition",
    "Algo que vale repetir": "Something worth repeating",
    "Uma novidade": "A new thing",
    "Uma mudança importante": "An important change",
    "Novo amigo": "New friend",
    "Como vocês se conheceram?": "How did you meet?",
    "Plano perfeito": "Perfect plan",
    "Aquela tarde inesquecível": "That unforgettable afternoon",
    "Encontro especial": "Special get-together",
    "Quem estava com você?": "Who was with you?",
    "Riso garantido": "Guaranteed laughter",
    "Conte o motivo": "Tell us why",
    "Obrigado": "Thank you",
    "Uma pessoa para lembrar": "A person to remember",
    "Destino": "Destination",
    "Para onde você foi?": "Where did you go?",
    "Melhor vista": "Best view",
    "Descreva o cenário": "Describe the scene",
    "Aventura": "Adventure",
    "O que você não esquece?": "What do you remember most?",
    "Sabores": "Flavors",
    "Uma comida ou bebida especial": "A special food or drink",
    "Próximo destino": "Next destination",
    "Onde você sonha ir?": "Where do you dream of going?",
    "Meta alcançada": "Goal achieved",
    "Celebre o resultado": "Celebrate the result",
    "Aprendizado": "Learning",
    "O que você descobriu?": "What did you discover?",
    "Grande conquista": "Major achievement",
    "Registre o seu momento": "Record your moment",
    "Superação": "Overcoming",
    "Que obstáculo você venceu?": "What obstacle did you overcome?",
    "Próxima meta": "Next goal",
    "O que vem depois?": "What comes next?",
    "Novo hobby": "New hobby",
    "O que você começou a fazer?": "What did you start doing?",
    "Novo lugar": "New place",
    "Um canto favorito": "A favorite corner",
    "Uma paixão": "A passion",
    "O que ganhou seu coração?": "What won your heart?",
    "Livro ou filme": "Book or movie",
    "Algo que mudou sua ideia": "Something that changed your mind",
    "Sobre você": "About you",
    "O que aprendeu sobre si?": "What did you learn about yourself?",
    "Dia inesquecível": "Unforgettable day",
    "Guarde os detalhes": "Keep the details",
    "Surpresa": "Surprise",
    "Algo inesperado aconteceu": "Something unexpected happened",
    "Minha memória favorita": "My favorite memory",
    "Por que ela é tão especial?": "Why is it so special?",
    "Celebrar": "Celebrate",
    "Qual foi a ocasião?": "What was the occasion?",
    "Este sou eu": "This is me",
    "Coloque sua figurinha aqui": "Put your sticker here",
    "FIM DE MAIS UM CAPÍTULO": "END OF ONE MORE CHAPTER",
    "Até o próximo ano": "Until next year",
    "As melhores lembranças ficam melhores quando são compartilhadas e guardadas.": "The best memories become even better when they are shared and preserved.",
    "Registrado por": "Recorded by",
    "Nome": "Name",
    "Data": "Date",
    "Digite seu nome": "Enter your name",
    "Compartilhe este álbum": "Share this album",
    "Compartilhar link": "Share link",
    "Copiar link": "Copy link",
    "Compartilhar como PDF": "Share as PDF",
    "DATA · ____ / ____ / ______": "DATE · ____ / ____ / ______",
    "Álbum de exemplo": "Example album"
  };

  coverYear.textContent = currentYear;
  const currentYearCard = document.querySelector(".year-card.current-year");
  currentYearCard.dataset.year = currentYear;
  currentYearCard.querySelector("span").textContent = currentYear;

  const SHARED_ALBUM_URL = "https://wrapped-in-stickers.vercel.app/khorvs-2026";
  recordedBy.value = localStorage.getItem("album-recorded-by") || "";
  recordedDate.value = localStorage.getItem("album-recorded-date") || "";
  shareLink.href = SHARED_ALBUM_URL;
  shareLink.textContent = SHARED_ALBUM_URL;
  recordedBy.placeholder = (localStorage.getItem("album-language") || "en") === "en" ? "Enter your name" : "Digite seu nome";

  recordedBy.addEventListener("input", () => {
    localStorage.setItem("album-recorded-by", recordedBy.value);
  });
  recordedDate.addEventListener("input", () => {
    localStorage.setItem("album-recorded-date", recordedDate.value);
  });

  async function copySharedLink() {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(SHARED_ALBUM_URL);
      return;
    }
    const temporaryInput = document.createElement("textarea");
    temporaryInput.value = SHARED_ALBUM_URL;
    temporaryInput.setAttribute("readonly", "");
    temporaryInput.style.position = "fixed";
    temporaryInput.style.opacity = "0";
    document.body.appendChild(temporaryInput);
    temporaryInput.select();
    const copied = document.execCommand("copy");
    temporaryInput.remove();
    if (!copied) throw new Error("Unable to copy the link.");
  }

  shareLinkButton.addEventListener("click", async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "Meu Álbum 2026", url: SHARED_ALBUM_URL });
      } catch (error) {
        if (error.name !== "AbortError") alert("Não foi possível compartilhar o link.");
      }
    } else {
      try {
        await copySharedLink();
      } catch (_) {
        alert("Não foi possível copiar o link.");
      }
    }
  });
  copyLinkButton.addEventListener("click", async () => {
    try {
      await copySharedLink();
    } catch (_) {
      alert("Não foi possível copiar o link.");
    }
  });

  function preparePrintAlbum() {
    const existing = document.getElementById("print-container");
    if (existing) existing.remove();
    const printContainer = document.createElement("div");
    printContainer.id = "print-container";
    document.querySelectorAll(".page").forEach((page) => {
      const clone = page.cloneNode(true);
      clone.classList.add("print-page");
      const originalInputs = page.querySelectorAll("input");
      clone.querySelectorAll("input").forEach((input, index) => {
        input.value = originalInputs[index]?.value || "";
      });
      printContainer.appendChild(clone);
    });
    document.body.appendChild(printContainer);
  }
  sharePdfButton.addEventListener("click", () => {
    preparePrintAlbum();
    window.print();
  });

  const staticTextNodes = [];
  const staticOriginalText = [];
  const textWalker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let textNode;
  while ((textNode = textWalker.nextNode())) {
    const original = textNode.textContent.trim();
    if (original) {
      staticTextNodes.push(textNode);
      staticOriginalText.push(textNode.textContent);
    }
  }

  function applyLanguage(language) {
    document.documentElement.lang = language === "pt" ? "pt-BR" : "en";
    document.body.dataset.language = language;
    recordedBy.placeholder = language === "en" ? "Enter your name" : "Digite seu nome";
    staticTextNodes.forEach((node, index) => {
      const original = staticOriginalText[index].trim();
      node.textContent = language === "en" ? (translations[original] || original) : staticOriginalText[index];
    });
    languageToggle.textContent = language === "en" ? "PT-BR" : "EN";
    languageToggle.setAttribute("aria-label", language === "en" ? "Switch to Portuguese" : "Switch to English");
    languageToggle.title = language === "en" ? "Português" : "English";
    document.getElementById("sound-toggle").setAttribute("aria-label", language === "en" ? "Toggle sound" : "Alternar som");
    document.getElementById("btn-prev").setAttribute("aria-label", language === "en" ? "Previous page" : "Página anterior");
    document.getElementById("btn-next").setAttribute("aria-label", language === "en" ? "Next page" : "Próxima página");
    authScreen.setAttribute("aria-label", language === "en" ? "Album access" : "Acesso ao álbum");
    authClose.setAttribute("aria-label", language === "en" ? "Close" : "Fechar");
    document.querySelectorAll(".sticker-slot").forEach((slot) => {
      slot.setAttribute("aria-label", language === "en" ? "Add photo or video to this memory" : "Adicionar foto ou vídeo a esta lembrança");
    });
  }

  const savedLanguage = localStorage.getItem("album-language") || "en";
  applyLanguage(savedLanguage);
  languageToggle.addEventListener("click", () => {
    const nextLanguage = document.body.dataset.language === "en" ? "pt" : "en";
    localStorage.setItem("album-language", nextLanguage);
    applyLanguage(nextLanguage);
  });

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const isDark = theme === "dark";
    themeIconMoon.classList.toggle("hidden", isDark);
    themeIconSun.classList.toggle("hidden", !isDark);
    themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
    themeToggle.title = isDark ? "Light mode" : "Dark mode";
  }
  applyTheme(localStorage.getItem("album-theme") || "light");
  themeToggle.addEventListener("click", () => {
    const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    localStorage.setItem("album-theme", nextTheme);
    applyTheme(nextTheme);
  });

  async function apiRequest(path, options = {}) {
    const response = await fetch(`${API_BASE_URL}${path}`, { credentials: "include", ...options });
    if (!response.ok) {
      let message = "Unable to complete the request.";
      try {
        const body = await response.json();
        message = body.detail || message;
      } catch (_) {}
      throw new Error(message);
    }
    return response;
  }

  async function refreshSession() {
    try {
      const response = await apiRequest("/api/me");
      const user = await response.json();
      signedIn = true;
      authScreen.classList.add("hidden");
      accountButton.classList.remove("hidden");
      const isEnglish = document.body.dataset.language === "en";
      accountButton.textContent = isEnglish ? "Sign out" : "Sair";
      accountButton.setAttribute("aria-label", isEnglish ? `Sign out of ${user.email}` : `Sair de ${user.email}`);
      document.querySelectorAll(".example-year").forEach((card) => card.remove());
      await loadRealYears();
      await setupStickerUploads();
      return true;
    } catch (_) {
      signedIn = false;
      authScreen.classList.add("hidden");
      accountButton.classList.add("hidden");
      await setupStickerUploads();
      return false;
    }
  }

  authSwitch.addEventListener("click", () => {
    signupMode = !signupMode;
    const isEnglish = document.body.dataset.language === "en";
    authTitle.textContent = signupMode
      ? (isEnglish ? "Create your account" : "Criar sua conta")
      : (isEnglish ? "Sign in to the album" : "Entrar no álbum");
    authDescription.textContent = signupMode
      ? (isEnglish ? "Create an account to save your memories." : "Crie uma conta para guardar suas lembranças.")
      : (isEnglish ? "Access your memories from any device." : "Acesse suas lembranças em qualquer dispositivo.");
    authSubmit.textContent = signupMode
      ? (isEnglish ? "Create account" : "Criar conta")
      : (isEnglish ? "Sign in" : "Entrar");
    authSwitch.textContent = signupMode
      ? (isEnglish ? "I already have an account" : "Já tenho uma conta")
      : (isEnglish ? "Create account" : "Criar uma conta");
    authError.textContent = "";
  });

  authClose.addEventListener("click", () => {
    authScreen.classList.add("hidden");
    authError.textContent = "";
  });

  authForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    authError.textContent = "";
    authSubmit.disabled = true;
    const formData = new FormData(authForm);
    try {
      await apiRequest(signupMode ? "/api/signup" : "/api/login", {
        method: "POST",
        body: formData,
      });
      await refreshSession();
    } catch (error) {
      authError.textContent = error.message;
    } finally {
      authSubmit.disabled = false;
    }
  });

  accountButton.addEventListener("click", async () => {
    try {
      await apiRequest("/api/logout", { method: "POST" });
      window.location.reload();
    } catch (error) {
      authError.textContent = error.message;
    }
  });

  function openStickerDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(DB_STORE)) {
          database.createObjectStore(DB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function saveSticker(slotId, blob) {
    if (signedIn) {
      const formData = new FormData();
      formData.append("file", blob, blob.name || `${slotId}.media`);
      await apiRequest(`/api/stickers/${encodeURIComponent(`${activeYear}:${slotId}`)}`, {
        method: "PUT",
        body: formData,
      });
      return;
    }
    const database = await openStickerDatabase();
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(DB_STORE, "readwrite");
      transaction.objectStore(DB_STORE).put(blob, `${activeYear}:${slotId}`);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }

  async function getSticker(slotId) {
    if (signedIn) {
      try {
        const response = await apiRequest(`/api/stickers/${encodeURIComponent(`${activeYear}:${slotId}`)}`);
        if (response.status === 204) return null;
        return await response.blob();
      } catch (error) {
        if (error.message.includes("404") || error.message.includes("not found")) return null;
        throw error;
      }
    }
    const database = await openStickerDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(DB_STORE, "readonly");
      const store = transaction.objectStore(DB_STORE);
      const request = store.get(`${activeYear}:${slotId}`);
      request.onsuccess = () => {
        if (request.result || activeYear !== 2026) {
          resolve(request.result || null);
          return;
        }
        const legacyRequest = store.get(slotId);
        legacyRequest.onsuccess = () => resolve(legacyRequest.result || null);
        legacyRequest.onerror = () => reject(legacyRequest.error);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async function addStickerMedia(slot, blob) {
    const existing = slot.querySelector(".sticker-media");
    if (existing) {
      if (existing.dataset.objectUrl) URL.revokeObjectURL(existing.dataset.objectUrl);
      existing.remove();
    }

    const url = URL.createObjectURL(blob);
    let media;
    if (blob.type.startsWith("video/")) {
      media = document.createElement("video");
      media.controls = true;
      media.loop = true;
      media.muted = true;
      media.playsInline = true;
    } else {
      media = document.createElement("img");
      media.alt = slot.querySelector(".slot-name")?.textContent || "Memória adicionada";
    }

    media.className = "sticker-media";
    media.src = url;
    media.dataset.objectUrl = url;
    slot.prepend(media);
    slot.classList.add("slot-preenchido");
  }

  async function setupStickerUploads() {
    const slots = document.querySelectorAll(".sticker-slot");

    for (const [index, slot] of Array.from(slots).entries()) {
      const slotId = slot.dataset.slotId || `sticker-${index + 1}`;
      slot.dataset.slotId = slotId;
      let input = slot.querySelector(".sticker-upload");

      if (!input) {
        slot.setAttribute("role", "button");
        slot.setAttribute("tabindex", "0");
        slot.setAttribute("aria-label", "Adicionar foto ou vídeo a esta lembrança");

        input = document.createElement("input");
        input.type = "file";
        input.accept = "image/*,video/*";
        input.className = "sticker-upload";
        input.setAttribute("aria-hidden", "true");
        slot.appendChild(input);

        const openPicker = (event) => {
          event.stopPropagation();
          if (event.target?.tagName === "VIDEO") return;
          if (!signedIn) {
            authError.textContent = "";
            authScreen.classList.remove("hidden");
            return;
          }

          function switchYear(year) {
            activeYear = Number(year);
            coverYear.textContent = activeYear;
            setupStickerUploads();
          }

          function createRealYearCard(year) {
            const card = document.createElement("button");
            card.className = "year-card real-year";
            card.dataset.year = year;
            const isEnglish = document.body.dataset.language === "en";
            card.innerHTML = `<span>${year}</span><strong>${isEnglish ? "Completed year" : "Ano preenchido"}</strong><em>${isEnglish ? "View album" : "Ver álbum"}</em>`;
            card.addEventListener("click", () => switchYear(year));
            return card;
          }

          async function loadRealYears() {
            document.querySelectorAll(".real-year").forEach((card) => card.remove());
            try {
              const response = await apiRequest("/api/years");
              const { years } = await response.json();
              const yearList = document.querySelector(".year-list");
              years
                .filter((year) => year !== currentYear)
                .sort((a, b) => b - a)
                .forEach((year) => yearList.insertBefore(createRealYearCard(year), currentYearCard));
            } catch (error) {
              console.warn("Não foi possível carregar os anos preenchidos:", error);
            }
          }
          input.click();
        };

        slot.addEventListener("click", openPicker);
        slot.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") openPicker(event);
        });

        input.addEventListener("change", async () => {
          const file = input.files?.[0];
          if (!file) return;
          if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
            alert(document.body.dataset.language === "en" ? "Choose an image or a video." : "Escolha uma imagem ou um vídeo.");
            input.value = "";
            return;
          }
          await saveSticker(slotId, file);
          await addStickerMedia(slot, file);
          input.value = "";
        });
      }

      try {
        const savedSticker = await getSticker(slotId);
        if (savedSticker) {
          await addStickerMedia(slot, savedSticker);
        } else {
          const existing = slot.querySelector(".sticker-media");
          if (existing) {
            if (existing.dataset.objectUrl) URL.revokeObjectURL(existing.dataset.objectUrl);
            existing.remove();
          }
          slot.classList.remove("slot-preenchido");
        }
      } catch (error) {
        console.warn("Não foi possível restaurar uma figurinha:", error);
      }
    }
  }

  try {
    pageFlip = new St.PageFlip(bookElement, {
      width: 550,
      height: 800,
      size: "stretch",
      minWidth: 315,
      maxWidth: 1000,
      minHeight: 420,
      maxHeight: 1350,
      drawShadow: true,
      maxShadowOpacity: 0.35,
      showCover: true,
      mobileScrollSupport: true,
      useMouseEvents: false,
      showPageCorners: false,
      disableFlipByClick: true,
      flippingTime: 800,
    });

    pageFlip.loadFromHTML(document.querySelectorAll(".page"));
    bookElement.style.display = "block";

    document.querySelectorAll(".page").forEach((page, index) => {
      page.addEventListener("mousedown", (event) => {
        if (event.target.closest("button, a")) return;
        isClicking = true;
        startX = event.clientX;
        startY = event.clientY;
        dragStarted = false;
        activeDragPage = { page, index };
      });
      page.addEventListener("touchstart", (event) => {
        if (event.target.closest("button, a")) return;
        const touch = event.touches[0];
        isClicking = true;
        startX = touch.clientX;
        startY = touch.clientY;
        dragStarted = false;
        activeDragPage = { page, index };
      });
    });

    const handleMove = (clientX, clientY, isTouch) => {
      if (!isClicking || !activeDragPage) return;
      const distance = Math.hypot(clientX - startX, clientY - startY);
      const bookRect = bookElement.getBoundingClientRect();

      if (distance > 10 && !dragStarted) {
        dragStarted = true;
        const cornerY = startY < bookRect.top + bookRect.height / 2 ? 0 : bookRect.height;
        const cornerX = activeDragPage.index % 2 === 0 ? bookRect.width : 0;
        document.body.classList.add("dragging");
        pageFlip.startUserTouch({ x: cornerX, y: cornerY });
      }

      if (dragStarted) {
        pageFlip.userMove({ x: clientX - bookRect.left, y: clientY - bookRect.top }, isTouch);
      }
    };

    const handleRelease = (clientX, clientY, isTouch) => {
      if (dragStarted) {
        const bookRect = bookElement.getBoundingClientRect();
        pageFlip.userStop({ x: clientX - bookRect.left, y: clientY - bookRect.top }, isTouch);
      }
      isClicking = false;
      dragStarted = false;
      activeDragPage = null;
      document.body.classList.remove("dragging");
    };

    window.addEventListener("mousemove", (event) => handleMove(event.clientX, event.clientY, false));
    window.addEventListener("mouseup", (event) => handleRelease(event.clientX, event.clientY, false));
    window.addEventListener("touchmove", (event) => {
      if (event.touches.length) {
        const touch = event.touches[0];
        handleMove(touch.clientX, touch.clientY, true);
      }
    }, { passive: true });
    window.addEventListener("touchend", (event) => {
      const touch = event.changedTouches[0];
      if (touch) handleRelease(touch.clientX, touch.clientY, true);
      else handleRelease(startX, startY, true);
    });

    pageFlip.on("flip", (event) => {
      const currentPage = event.data;
      const totalPages = pageFlip.getPageCount();
      btnPrev.classList.toggle("hidden", currentPage === 0);
      btnNext.classList.toggle("hidden", currentPage === totalPages - 1);
    });

    pageFlip.on("changeState", (event) => {
      if (event.data === "flipping" && !isMuted) playPaperTurnSound();
    });

    btnPrev.addEventListener("click", () => pageFlip.flipPrev());
    btnNext.addEventListener("click", () => pageFlip.flipNext());
    document.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") pageFlip.flipPrev();
      if (event.key === "ArrowRight") pageFlip.flipNext();
    });
    document.querySelectorAll(".index-item").forEach((item) => {
      item.addEventListener("click", () => pageFlip.flip(Number(item.dataset.page)));
    });
    document.querySelectorAll(".year-card").forEach((card) => {
      card.addEventListener("click", () => {
        const label = card.querySelector("em");
        if (!card.classList.contains("current-year")) {
          label.textContent = "Álbum de exemplo";
        }
      });
    });
    currentYearCard.addEventListener("click", () => switchYear(currentYear));
    btnPrev.classList.add("hidden");
  } catch (error) {
    console.error("Não foi possível iniciar o álbum:", error);
  }

  refreshSession();

  soundToggle.addEventListener("click", () => {
    isMuted = !isMuted;
    iconOn.classList.toggle("hidden", isMuted);
    iconOff.classList.toggle("hidden", !isMuted);
  });

  function playPaperTurnSound() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const context = new AudioContext();
      const duration = 0.45;
      const buffer = context.createBuffer(1, context.sampleRate * duration, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        const progress = i / data.length;
        const envelope = progress < 0.3 ? progress / 0.3 : (1 - progress) / 0.7;
        data[i] = (Math.random() * 2 - 1) * envelope * 0.08;
      }
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 700;
      source.buffer = buffer;
      source.connect(filter);
      filter.connect(context.destination);
      source.start();
    } catch (error) {
      console.warn("Falha ao tocar som de virada:", error);
    }
  }
});
