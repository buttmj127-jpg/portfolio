"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const header = document.querySelector("[data-header]");
  const menuToggle = document.querySelector(".menu-toggle");
  const navMenu = document.querySelector(".nav-menu");

  const updateHeader = () => header?.classList.toggle("scrolled", window.scrollY > 20);
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  const closeMenu = () => {
    menuToggle?.classList.remove("open");
    navMenu?.classList.remove("open");
    menuToggle?.setAttribute("aria-expanded", "false");
    menuToggle?.setAttribute("aria-label", "Open menu");
    document.body.style.overflow = "";
  };

  menuToggle?.addEventListener("click", () => {
    const isOpen = menuToggle.classList.toggle("open");
    navMenu?.classList.toggle("open", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    document.body.style.overflow = isOpen ? "hidden" : "";
  });

  navMenu?.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
  window.addEventListener("resize", () => {
    if (window.innerWidth > 760) closeMenu();
  });

  document.querySelectorAll("[data-year]").forEach((element) => {
    element.textContent = new Date().getFullYear();
  });

  const revealElements = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries, revealObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const delay = Number(entry.target.dataset.delay || 0);
          window.setTimeout(() => entry.target.classList.add("visible"), delay);
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealElements.forEach((element) => observer.observe(element));
  } else {
    revealElements.forEach((element) => element.classList.add("visible"));
  }

  const form = document.querySelector("#contact-form");
  if (form) {
    const fields = {
      fullName: {
        element: form.elements.fullName,
        error: document.querySelector("#full-name-error"),
        empty: "Please enter your full name.",
        invalid: "Please enter at least 2 characters."
      },
      phone: {
        element: form.elements.phone,
        error: document.querySelector("#phone-error"),
        empty: "Please enter your phone number.",
        invalid: "Use 7–20 characters with numbers, +, (), or -."
      },
      address: {
        element: form.elements.address,
        error: document.querySelector("#address-error"),
        empty: "Please enter your complete address.",
        invalid: "Please enter at least 5 characters."
      },
      message: {
        element: form.elements.message,
        error: document.querySelector("#message-error"),
        empty: "Please enter your message.",
        invalid: "Please enter at least 10 characters."
      }
    };

    const validateField = (field) => {
      const value = field.element.value.trim();
      let message = "";
      if (!value) message = field.empty;
      else if (!field.element.validity.valid) message = field.invalid;
      field.element.classList.toggle("invalid", Boolean(message));
      field.element.setAttribute("aria-invalid", String(Boolean(message)));
      field.error.textContent = message;
      return !message;
    };

    Object.values(fields).forEach((field) => {
      field.element.addEventListener("blur", () => validateField(field));
      field.element.addEventListener("input", () => {
        if (field.element.classList.contains("invalid")) validateField(field);
      });
    });

    const serviceParam = new URLSearchParams(window.location.search).get("service");
    if (serviceParam) {
      fields.message.element.value = `Hello Sara, I am interested in your ${serviceParam} service.`;
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const valid = Object.values(fields).map(validateField).every(Boolean);
      const status = form.querySelector(".form-status");
      if (!valid) {
        status.textContent = "Please correct the highlighted fields.";
        form.querySelector(".invalid")?.focus();
        return;
      }

      const name = fields.fullName.element.value.trim();
      const phone = fields.phone.element.value.trim();
      const address = fields.address.element.value.trim();
      const message = fields.message.element.value.trim();
      const whatsappMessage =
        `Hello Sara, I would like to contact you.%0A%0A` +
        `*Full Name:* ${encodeURIComponent(name)}%0A` +
        `*Phone Number:* ${encodeURIComponent(phone)}%0A` +
        `*Address:* ${encodeURIComponent(address)}%0A` +
        `*Message:* ${encodeURIComponent(message)}`;
      const whatsappUrl = `https://wa.me/923227233999?text=${whatsappMessage}`;
      status.textContent = "Opening WhatsApp — review and send your message there.";
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    });
  }

  const installButton = document.querySelector("#pwa-install-button");
  const updateButton = document.querySelector("#pwa-update-button");
  let deferredPrompt;
  let waitingWorker;
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const isIosSafari = isIos && /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

  if (isIosSafari && installButton) installButton.hidden = false;

  const showUpdateButton = (worker) => {
    waitingWorker = worker;
    if (updateButton) updateButton.hidden = false;
  };

  const trackRegistration = (registration) => {
    if (registration.waiting) showUpdateButton(registration.waiting);
    registration.addEventListener("updatefound", () => {
      const installing = registration.installing;
      installing?.addEventListener("statechange", () => {
        if (installing.state === "installed" && navigator.serviceWorker.controller) {
          showUpdateButton(installing);
        }
      });
    });
  };

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").then(trackRegistration).catch(() => {
      console.error("PWA service worker registration failed.");
    });
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      window.location.reload();
    });
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    if (installButton) installButton.hidden = false;
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    if (installButton) installButton.hidden = true;
  });

  installButton?.addEventListener("click", async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      installButton.hidden = true;
      return;
    }
    if (isIosSafari) {
      window.alert('To install Sara, tap Share, then "Add to Home Screen".');
    } else {
      window.alert('To install Sara, use the browser menu and choose "Install app" or "Add to Home Screen".');
    }
  });

  updateButton?.addEventListener("click", () => {
    waitingWorker?.postMessage({ type: "SKIP_WAITING" });
  });
});
