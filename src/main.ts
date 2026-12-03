// Interactive behaviors for Ael's Portfolio

document.addEventListener("DOMContentLoaded", () => {
  const scrollContainer = document.getElementById("scroll-container");
  const siteNavbar = document.getElementById("site-navbar");
  const parallaxLayers = Array.from(document.querySelectorAll<HTMLElement>("[data-parallax-speed]"));
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // 1. Cinematic Slow-Mo Smooth Scroll + Multi-layer Parallax + Sticky Navbar State
  let smoothScrollTo: ((targetY: number) => void) | null = null;

  if (scrollContainer) {
    let currentScroll = scrollContainer.scrollTop;
    let targetScroll = scrollContainer.scrollTop;
    let isAnimatingScroll = false;

    const syncVisualEffects = (scrollTop: number) => {
      if (siteNavbar) {
        siteNavbar.classList.toggle("navbar-scrolled", scrollTop > 12);
      }

      if (!prefersReducedMotion) {
        for (const layer of parallaxLayers) {
          const speed = Number.parseFloat(layer.dataset.parallaxSpeed ?? "0");
          if (Number.isFinite(speed) && speed !== 0) {
            const offsetY = -(scrollTop * speed);
            layer.style.transform = `translate3d(0, ${offsetY.toFixed(2)}px, 0)`;
          }
        }
      }
    };

    const getMaxScroll = () => Math.max(0, scrollContainer.scrollHeight - scrollContainer.clientHeight);

    const stepSmoothScroll = () => {
      const diff = targetScroll - currentScroll;

      // Damping factor ~0.068 creates a silky, slow-motion cinematic inertia glide
      currentScroll += diff * 0.068;

      if (Math.abs(diff) < 0.35) {
        currentScroll = targetScroll;
        scrollContainer.scrollTop = currentScroll;
        syncVisualEffects(currentScroll);
        isAnimatingScroll = false;
        return;
      }

      scrollContainer.scrollTop = currentScroll;
      syncVisualEffects(currentScroll);
      window.requestAnimationFrame(stepSmoothScroll);
    };

    const startSmoothScroll = () => {
      if (!isAnimatingScroll) {
        isAnimatingScroll = true;
        window.requestAnimationFrame(stepSmoothScroll);
      }
    };

    smoothScrollTo = (targetY: number) => {
      const clamped = Math.min(getMaxScroll(), Math.max(0, targetY));
      if (prefersReducedMotion) {
        scrollContainer.scrollTop = clamped;
        currentScroll = clamped;
        targetScroll = clamped;
        syncVisualEffects(clamped);
        return;
      }
      currentScroll = scrollContainer.scrollTop;
      targetScroll = clamped;
      startSmoothScroll();
    };

    if (!prefersReducedMotion) {
      scrollContainer.addEventListener(
        "wheel",
        (event: WheelEvent) => {
          // Allow native pinch-zoom (ctrlKey) or horizontal-only scroll
          if (event.ctrlKey || Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;

          event.preventDefault();

          // Normalize line-based wheel deltas (e.g. Firefox) to pixels
          let deltaY = event.deltaY;
          if (event.deltaMode === 1) deltaY *= 28;
          else if (event.deltaMode === 2) deltaY *= scrollContainer.clientHeight;

          // Slightly temper step size for a controlled slow-mo glide
          const scaledDelta = deltaY * 0.78;

          if (!isAnimatingScroll) {
            currentScroll = scrollContainer.scrollTop;
            targetScroll = currentScroll;
          }

          targetScroll = Math.min(getMaxScroll(), Math.max(0, targetScroll + scaledDelta));
          startSmoothScroll();
        },
        { passive: false },
      );
    }

    // Keep state in sync if the user drags the scrollbar, uses keyboard, or scrolls on touch
    scrollContainer.addEventListener(
      "scroll",
      () => {
        if (!isAnimatingScroll) {
          currentScroll = scrollContainer.scrollTop;
          targetScroll = currentScroll;
          syncVisualEffects(currentScroll);
        }
      },
      { passive: true },
    );

    syncVisualEffects(scrollContainer.scrollTop);
  }

  // 2. Smooth internal anchor navigation inside the framed scroll container
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (event) => {
      const targetId = anchor.getAttribute("href");
      if (!targetId || targetId === "#") return;

      const targetElement = document.querySelector<HTMLElement>(targetId);
      if (!targetElement || !scrollContainer) return;

      event.preventDefault();

      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }

      const containerRect = scrollContainer.getBoundingClientRect();
      const targetRect = targetElement.getBoundingClientRect();
      const navbarOffset = 80;
      const topPosition = scrollContainer.scrollTop + (targetRect.top - containerRect.top) - navbarOffset;

      if (smoothScrollTo) {
        smoothScrollTo(topPosition);
      } else {
        scrollContainer.scrollTo({ top: Math.max(0, topPosition), behavior: "smooth" });
      }
    });
  });

  // 3. Project Category Filter
  const filterButtons = document.querySelectorAll<HTMLButtonElement>(".filter-btn");
  const projectCards = document.querySelectorAll<HTMLElement>(".project-card");

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const selectedCategory = button.dataset.filter ?? "all";

      filterButtons.forEach((btn) => {
        const isActive = btn === button;
        btn.classList.toggle("bg-blue-700", isActive);
        btn.classList.toggle("text-white", isActive);
        btn.classList.toggle("border-none", isActive);
        btn.classList.toggle("hover:bg-blue-800", isActive);

        btn.classList.toggle("bg-slate-100", !isActive);
        btn.classList.toggle("text-slate-700", !isActive);
        btn.classList.toggle("border-slate-200", !isActive);
        btn.classList.toggle("hover:bg-slate-200", !isActive);
      });

      projectCards.forEach((card) => {
        const cardCategories = (card.dataset.category ?? "").split(/\s+/).filter(Boolean);
        const shouldShow = selectedCategory === "all" || cardCategories.includes(selectedCategory);
        card.classList.toggle("hidden", !shouldShow);
      });
    });
  });

  // 4. Interactive 3D Tilt on Hero Floating Showcase
  const heroVisual = document.getElementById("hero-visual");
  const heroTiltCard = document.getElementById("hero-tilt-card");

  if (heroVisual && heroTiltCard && !prefersReducedMotion) {
    heroVisual.addEventListener("mousemove", (event) => {
      const rect = heroVisual.getBoundingClientRect();
      const relX = (event.clientX - rect.left) / rect.width - 0.5;
      const relY = (event.clientY - rect.top) / rect.height - 0.5;

      const rotateY = relX * 14;
      const rotateX = -relY * 14;

      heroTiltCard.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
    });

    heroVisual.addEventListener("mouseleave", () => {
      heroTiltCard.style.transform = "rotateX(0deg) rotateY(0deg)";
    });
  }

  // 5. Custom Circular Crosshair Cursor with Center Dot
  const cursorRing = document.getElementById("cursor-ring");
  const cursorDot = document.getElementById("cursor-dot");

  if (hasFinePointer && cursorRing && cursorDot) {
    document.body.classList.add("custom-cursor-active");

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;
    let cursorVisible = false;

    const interactiveSelector = 'a, button, input, textarea, select, [role="button"]';

    const animateCursor = () => {
      // Smooth slight lag for outer crosshair ring, pinpoint precision for center dot
      ringX += (mouseX - ringX) * 0.18;
      ringY += (mouseY - ringY) * 0.18;

      cursorRing.style.transform = `translate3d(${ringX.toFixed(2)}px, ${ringY.toFixed(2)}px, 0)`;
      cursorDot.style.transform = `translate3d(${mouseX.toFixed(2)}px, ${mouseY.toFixed(2)}px, 0)`;

      window.requestAnimationFrame(animateCursor);
    };

    window.requestAnimationFrame(animateCursor);

    document.addEventListener(
      "mousemove",
      (event) => {
        mouseX = event.clientX;
        mouseY = event.clientY;

        if (!cursorVisible) {
          cursorVisible = true;
          ringX = mouseX;
          ringY = mouseY;
          cursorRing.style.opacity = "1";
          cursorDot.style.opacity = "1";
        }

        const target = event.target;
        const isBugTarget = target instanceof Element && Boolean(target.closest(".bug-target"));
        const isInteractive = !isBugTarget && target instanceof Element && Boolean(target.closest(interactiveSelector));
        cursorRing.classList.toggle("is-target", isBugTarget);
        cursorDot.classList.toggle("is-target", isBugTarget);
        cursorRing.classList.toggle("is-hover", isInteractive);
        cursorDot.classList.toggle("is-hover", isInteractive);
      },
      { passive: true },
    );

    document.addEventListener("mousedown", () => {
      cursorRing.classList.add("is-down");
    });

    document.addEventListener("mouseup", () => {
      cursorRing.classList.remove("is-down");
    });

    document.addEventListener("mouseleave", () => {
      cursorVisible = false;
      cursorRing.style.opacity = "0";
      cursorDot.style.opacity = "0";
    });
  }

  // 6. Interactive Shootable Bugs Easter Egg
  const bugArena = document.getElementById("bug-arena");
  const bugCounter = document.getElementById("bug-counter");
  const bugCounterValue = document.getElementById("bug-counter-value");

  if (bugArena && !prefersReducedMotion) {
    interface BugEntity {
      el: HTMLButtonElement;
      x: number;
      y: number;
      angle: number;
      speed: number;
      turnRate: number;
      bornAt: number;
      lifeMs: number;
      alive: boolean;
    }

    const activeBugs: BugEntity[] = [];
    const maxBugs = 3;
    let fixedCount = 0;

    const bugSvgMarkup = `
      <svg class="bug-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path d="M12 7L9 3M20 7L23 3" stroke="#1e3a8a" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M9 13L4 11M8 18L3 18M9 23L5 26M23 13L28 11M24 18L29 18M23 23L27 26" stroke="#1d4ed8" stroke-width="1.7" stroke-linecap="round"/>
        <circle cx="16" cy="9.5" r="3.4" fill="#0f172a"/>
        <ellipse cx="16" cy="18.5" rx="6.2" ry="7.8" fill="#1d4ed8" stroke="#ffffff" stroke-width="1.4"/>
        <line x1="16" y1="11.5" x2="16" y2="25.8" stroke="#93c5fd" stroke-width="1.2"/>
        <circle cx="13.2" cy="16.5" r="1.2" fill="#e0f2fe"/>
        <circle cx="18.8" cy="16.5" r="1.2" fill="#e0f2fe"/>
        <circle cx="13.5" cy="21.2" r="1" fill="#bae6fd"/>
        <circle cx="18.5" cy="21.2" r="1" fill="#bae6fd"/>
      </svg>
    `;

    const spawnShotEffect = (x: number, y: number) => {
      const ring = document.createElement("div");
      ring.className = "shot-burst-ring";
      ring.style.left = `${x}px`;
      ring.style.top = `${y}px`;
      bugArena.appendChild(ring);
      window.setTimeout(() => ring.remove(), 520);

      for (let i = 0; i < 6; i += 1) {
        const spark = document.createElement("div");
        spark.className = "shot-spark";
        const sparkAngle = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.4;
        const dist = 20 + Math.random() * 18;
        spark.style.left = `${x}px`;
        spark.style.top = `${y}px`;
        spark.style.setProperty("--dx", `${(Math.cos(sparkAngle) * dist).toFixed(1)}px`);
        spark.style.setProperty("--dy", `${(Math.sin(sparkAngle) * dist).toFixed(1)}px`);
        bugArena.appendChild(spark);
        window.setTimeout(() => spark.remove(), 480);
      }

      const label = document.createElement("div");
      label.className = "shot-label";
      label.textContent = "Fixed";
      label.style.left = `${x}px`;
      label.style.top = `${y - 8}px`;
      bugArena.appendChild(label);
      window.setTimeout(() => label.remove(), 680);
    };

    const removeBug = (bug: BugEntity) => {
      const index = activeBugs.indexOf(bug);
      if (index !== -1) activeBugs.splice(index, 1);
      bug.el.remove();
    };

    const spawnBug = () => {
      if (activeBugs.length >= maxBugs || document.hidden) return;

      const el = document.createElement("button");
      el.type = "button";
      el.className = "bug-target";
      el.setAttribute("aria-label", "Catch bug");
      el.innerHTML = bugSvgMarkup;

      // Spawn near one of the four edges so it crawls naturally into view
      const edge = Math.floor(Math.random() * 4);
      const w = window.innerWidth;
      const h = window.innerHeight;
      let startX = 60 + Math.random() * (w - 120);
      let startY = 80 + Math.random() * (h - 160);
      let angle = Math.random() * Math.PI * 2;

      if (edge === 0) {
        startX = 24;
        angle = (Math.random() - 0.5) * 1.1;
      } else if (edge === 1) {
        startX = w - 24;
        angle = Math.PI + (Math.random() - 0.5) * 1.1;
      } else if (edge === 2) {
        startY = 88;
        angle = Math.PI / 2 + (Math.random() - 0.5) * 1.1;
      } else {
        startY = h - 24;
        angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.1;
      }

      const bug: BugEntity = {
        el,
        x: startX,
        y: startY,
        angle,
        speed: 0.75 + Math.random() * 0.65,
        turnRate: (Math.random() - 0.5) * 0.025,
        bornAt: performance.now(),
        lifeMs: 16000 + Math.random() * 6000,
        alive: true,
      };

      el.addEventListener("click", (event) => {
        event.stopPropagation();
        if (!bug.alive) return;

        bug.alive = false;
        el.classList.add("is-shot");
        spawnShotEffect(bug.x, bug.y);

        fixedCount += 1;
        if (bugCounter && bugCounterValue) {
          bugCounterValue.textContent = String(fixedCount);
          bugCounter.classList.remove("hidden");
          bugCounter.classList.add("flex");
        }

        cursorRing?.classList.remove("is-target");
        cursorDot?.classList.remove("is-target");

        window.setTimeout(() => removeBug(bug), 500);
      });

      bugArena.appendChild(el);
      activeBugs.push(bug);

      window.requestAnimationFrame(() => {
        el.classList.add("is-visible");
      });
    };

    const tickBugs = (now: number) => {
      const w = window.innerWidth;
      const h = window.innerHeight;

      for (let i = activeBugs.length - 1; i >= 0; i -= 1) {
        const bug = activeBugs[i];
        if (!bug.alive) continue;

        // Organic gentle wandering
        if (Math.random() < 0.03) {
          bug.turnRate = (Math.random() - 0.5) * 0.04;
        }
        bug.angle += bug.turnRate;
        bug.x += Math.cos(bug.angle) * bug.speed;
        bug.y += Math.sin(bug.angle) * bug.speed;

        // Gently turn back if near viewport borders
        const margin = 36;
        if (bug.x < margin || bug.x > w - margin) {
          bug.angle = Math.PI - bug.angle;
          bug.x = Math.min(w - margin, Math.max(margin, bug.x));
        }
        if (bug.y < 76 || bug.y > h - margin) {
          bug.angle = -bug.angle;
          bug.y = Math.min(h - margin, Math.max(76, bug.y));
        }

        const deg = (bug.angle * 180) / Math.PI + 90;
        bug.el.style.transform = `translate3d(${bug.x.toFixed(1)}px, ${bug.y.toFixed(1)}px, 0) rotate(${deg.toFixed(1)}deg)`;

        // Fade out naturally if ignored too long
        if (now - bug.bornAt > bug.lifeMs) {
          bug.alive = false;
          bug.el.classList.remove("is-visible");
          window.setTimeout(() => removeBug(bug), 500);
        }
      }

      window.requestAnimationFrame(tickBugs);
    };

    window.requestAnimationFrame(tickBugs);
    window.setTimeout(spawnBug, 2000);
    window.setInterval(spawnBug, 5200);
  }

  // 7. Contact Form Placeholder Submission Handler
  const contactForm = document.getElementById("contact-form") as HTMLFormElement | null;
  const feedbackBox = document.getElementById("form-feedback");

  if (contactForm && feedbackBox) {
    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const formData = new FormData(contactForm);
      const senderName = String(formData.get("name") ?? "there").trim() || "there";

      feedbackBox.textContent = `Thanks, ${senderName}! Your message has been received (placeholder mode).`;
      feedbackBox.classList.remove("hidden");

      contactForm.reset();
    });
  }
});
