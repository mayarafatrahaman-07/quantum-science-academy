/*==========================================================
  QUANTUM SCIENCE ACADEMY
  APP.JS 2.0
  PART 1 — CORE ENGINE
==========================================================*/

"use strict";

/*==========================================================
  APP CONFIG
==========================================================*/

const QSA_APP = {

    name: "Quantum Science Academy",

    version: "2.0.0",

    initialized: false,

    debug: false

};


/*==========================================================
  SAFE LOGGER
==========================================================*/

const AppLogger = {

    info(message, data = null) {

        if (!QSA_APP.debug) return;

        if (data !== null) {
            console.info(`[QSA App] ${message}`, data);
        } else {
            console.info(`[QSA App] ${message}`);
        }

    },

    success(message, data = null) {

        if (!QSA_APP.debug) return;

        if (data !== null) {
            console.log(`%c[QSA App] ${message}`, "color: green;", data);
        } else {
            console.log(`%c[QSA App] ${message}`, "color: green;");
        }

    },

    warn(message, data = null) {

        if (data !== null) {
            console.warn(`[QSA App] ${message}`, data);
        } else {
            console.warn(`[QSA App] ${message}`);
        }

    },

    error(message, error = null) {

        if (error) {
            console.error(`[QSA App] ${message}`, error);
        } else {
            console.error(`[QSA App] ${message}`);
        }

    }

};


/*==========================================================
  SAFE DOM HELPERS
==========================================================*/

const AppDOM = {

    one(selector, parent = document) {

        try {

            return parent.querySelector(selector);

        } catch (error) {

            AppLogger.error(
                `Invalid selector: ${selector}`,
                error
            );

            return null;

        }

    },


    all(selector, parent = document) {

        try {

            return Array.from(
                parent.querySelectorAll(selector)
            );

        } catch (error) {

            AppLogger.error(
                `Invalid selector: ${selector}`,
                error
            );

            return [];

        }

    },


    exists(selector, parent = document) {

        return !!this.one(selector, parent);

    }

};


/*==========================================================
  SAFE EVENT HANDLER
==========================================================*/

function appOn(element, event, handler, options = {}) {

    if (!element) return false;

    if (typeof handler !== "function") {

        AppLogger.warn(
            `Invalid event handler for ${event}`
        );

        return false;

    }

    element.addEventListener(
        event,
        handler,
        options
    );

    return true;

}


/*==========================================================
  MISSING IMAGE FALLBACK
==========================================================*/

function initImageFallbacks() {
    AppDOM.all("img").forEach(image => {
        if (image.dataset.fallbackBound === "true") return;
        image.dataset.fallbackBound = "true";
        image.addEventListener("error", () => {
            if (image.dataset.fallbackShown === "true") return;
            image.dataset.fallbackShown = "true";
            const fallback = document.createElement("span");
            fallback.className = "qsa-image-fallback";
            fallback.setAttribute("role", "img");
            fallback.setAttribute("aria-label", image.alt || "Image unavailable");
            fallback.textContent = image.alt || "Image unavailable";
            fallback.style.cssText = "display:inline-flex;align-items:center;justify-content:center;min-height:64px;min-width:64px;max-width:100%;padding:10px;background:var(--bg-secondary, #f1f5f9);color:var(--text-secondary, #64748b);border:1px dashed var(--border-color, #cbd5e1);border-radius:8px;font-size:12px;text-align:center;";
            image.insertAdjacentElement("afterend", fallback);
            image.hidden = true;
        }, { once: true });
        if (image.complete && image.naturalWidth === 0) {
            image.dispatchEvent(new Event("error"));
        }
    });
}

/*==========================================================
  CURRENT YEAR
==========================================================*/

function initCurrentYear() {
    const year = String(new Date().getFullYear());
    AppDOM.all('#year, [data-current-year], .current-year').forEach(node => {
        node.textContent = year;
    });
}

/*==========================================================
  INITIALIZATION
==========================================================*/

function initAppV2() {

    if (QSA_APP.initialized) {

        AppLogger.warn(
            "App already initialized."
        );

        return;

    }

    QSA_APP.initialized = true;

    AppLogger.info(
        `Starting ${QSA_APP.name} App ${QSA_APP.version}`
    );


    /*------------------------------------------
      CORE MODULES
    ------------------------------------------*/

    initPageLoader();

    initStickyHeader();

    // Theme is controlled centrally by qsa-enhancements.js to avoid duplicate click handlers.

    initSmoothScroll();

    initScrollProgress();

    initBackToTop();


    /*------------------------------------------
      UI MODULES
    ------------------------------------------*/

    initCurrentYear();

    initImageFallbacks();


    AppLogger.success(
        "App.js 2.0 core initialized successfully."
    );

}


/*==========================================================
  DOM READY
==========================================================*/

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initAppV2,
        {
            once: true
        }
    );

} else {

    initAppV2();

}


/*==========================================================
  PAGE LOADER
==========================================================*/

function initPageLoader() {

    const loaders =
        AppDOM.all(".page-loader");

    if (!loaders.length) return;

    // Keep one blocking overlay even if a page accidentally contains more
    // than one legacy loader shell.
    loaders.slice(1).forEach(loader => loader.remove());
    const loader = loaders[0];
    let hidden = false;
    let fallbackTimer = null;


    const hideLoader = () => {

        if (hidden) return;
        hidden = true;
        if (fallbackTimer) window.clearTimeout(fallbackTimer);

        loader.classList.add("hide");
        loader.setAttribute("aria-hidden", "true");


        window.setTimeout(() => {

            loader.style.display = "none";

        }, 500);

    };


    // A delayed third-party asset must never leave the page blocked forever.
    fallbackTimer = window.setTimeout(hideLoader, 4000);

    if (document.readyState === "complete") {

        hideLoader();

    } else {

        appOn(
            window,
            "load",
            hideLoader,
            {
                once: true
            }
        );

    }

    window.addEventListener("pageshow", hideLoader, { once: true });

}


/*==========================================================
  STICKY HEADER
==========================================================*/

function initStickyHeader() {

    const header =
        AppDOM.one(".header");

    if (!header) return;


    const updateHeader = () => {

        header.classList.toggle(
            "scrolled",
            window.scrollY > 60
        );

    };


    appOn(
        window,
        "scroll",
        updateHeader,
        {
            passive: true
        }
    );


    updateHeader();

}


/*==========================================================
  SMOOTH SCROLL
==========================================================*/

function initSmoothScroll() {

    const links =
        AppDOM.all(
            'a[href^="#"]'
        );


    if (!links.length) return;


    links.forEach(link => {

        appOn(
            link,
            "click",
            event => {

                const targetID =
                    link.getAttribute("href");


                if (
                    !targetID ||
                    targetID === "#"
                ) {

                    return;

                }


                const target =
                    AppDOM.one(targetID);


                if (!target) return;


                event.preventDefault();


                target.scrollIntoView({

                    behavior: "smooth",

                    block: "start"

                });

            }
        );

    });

}/*==========================================================
  QUANTUM SCIENCE ACADEMY
  APP.JS 2.0
  PART 2 — SCROLL & NAVIGATION ENGINE
==========================================================*/


/*==========================================================
  SCROLL PROGRESS
==========================================================*/

function initScrollProgress() {

    const progress =
        AppDOM.one(".scroll-progress");

    if (!progress) return;


    const updateProgress = () => {

        const documentHeight =
            document.documentElement.scrollHeight;

        const viewportHeight =
            window.innerHeight;

        const scrollableHeight =
            documentHeight - viewportHeight;


        if (scrollableHeight <= 0) {

            progress.style.width = "0%";

            return;

        }


        const percentage =
            (window.scrollY / scrollableHeight) * 100;


        progress.style.width =
            `${Math.min(100, Math.max(0, percentage))}%`;

    };


    appOn(
        window,
        "scroll",
        updateProgress,
        {
            passive: true
        }
    );


    appOn(
        window,
        "resize",
        updateProgress,
        {
            passive: true
        }
    );


    updateProgress();

}


/*==========================================================
  BACK TO TOP
==========================================================*/

function initBackToTop() {

    const button =
        AppDOM.one(".back-top");

    if (!button) return;


    const updateButton = () => {

        button.classList.toggle(
            "show",
            window.scrollY > 500
        );

    };


    appOn(
        window,
        "scroll",
        updateButton,
        {
            passive: true
        }
    );


    appOn(
        button,
        "click",
        () => {

            window.scrollTo({

                top: 0,

                behavior: "smooth"

            });

        }
    );


    updateButton();

}


/*==========================================================
  SCROLL REVEAL
==========================================================*/

function initScrollReveal() {

    const elements =
        AppDOM.all(
            ".fade-up, .fade-down, .fade-left, .fade-right, .zoom-in"
        );


    if (!elements.length) return;


    /*------------------------------------------
      Fallback for old browsers
    ------------------------------------------*/

    if (
        !("IntersectionObserver" in window)
    ) {

        elements.forEach(element => {

            element.classList.add("show");

        });

        return;

    }


    const observer =
        new IntersectionObserver(

            entries => {

                entries.forEach(entry => {

                    if (!entry.isIntersecting) {
                        return;
                    }


                    entry.target.classList.add(
                        "show"
                    );


                    observer.unobserve(
                        entry.target
                    );

                });

            },

            {

                threshold: 0.15,

                rootMargin: "0px 0px -50px 0px"

            }

        );


    elements.forEach(element => {

        observer.observe(element);

    });

}


/*==========================================================
  NUMBER COUNTER
==========================================================*/

function initCounters() {

    const counters =
        AppDOM.all(
            "[data-target]"
        );


    if (!counters.length) return;


    if (
        !("IntersectionObserver" in window)
    ) {

        counters.forEach(counter => {

            setCounterFinalValue(counter);

        });

        return;

    }


    const observer =
        new IntersectionObserver(

            entries => {

                entries.forEach(entry => {

                    if (!entry.isIntersecting) {
                        return;
                    }


                    const counter =
                        entry.target;


                    animateCounter(
                        counter
                    );


                    observer.unobserve(
                        counter
                    );

                });

            },

            {

                threshold: 0.4

            }

        );


    counters.forEach(counter => {

        observer.observe(counter);

    });

}


/*==========================================================
  COUNTER ANIMATION
==========================================================*/

function animateCounter(counter) {

    const target =
        Number(
            counter.dataset.target
        );


    if (
        !Number.isFinite(target) ||
        target < 0
    ) {

        return;

    }


    const duration = 1500;

    const startTime =
        performance.now();


    const originalText =
        counter.textContent.trim();


    const suffix =
        getCounterSuffix(
            originalText
        );


    const update = currentTime => {

        const elapsed =
            currentTime - startTime;


        const progress =
            Math.min(
                elapsed / duration,
                1
            );


        /* Ease-out animation */

        const eased =
            1 - Math.pow(
                1 - progress,
                3
            );


        const value =
            Math.floor(
                target * eased
            );


        counter.textContent =
            formatCounterValue(
                value,
                suffix
            );


        if (progress < 1) {

            requestAnimationFrame(
                update
            );

        } else {

            counter.textContent =
                formatCounterValue(
                    target,
                    suffix
                );

        }

    };


    requestAnimationFrame(
        update
    );

}


/*==========================================================
  COUNTER SUFFIX
==========================================================*/

function getCounterSuffix(text) {

    if (!text) return "";


    if (text.includes("%")) {
        return "%";
    }


    if (text.includes("+")) {
        return "+";
    }


    return "";

}


/*==========================================================
  COUNTER FORMAT
==========================================================*/

function formatCounterValue(
    value,
    suffix = ""
) {

    if (
        value >= 1000 &&
        value % 1000 === 0
    ) {

        return (
            `${value / 1000}K${suffix}`
        );

    }


    return `${value}${suffix}`;

}


/*==========================================================
  FINAL COUNTER VALUE
==========================================================*/

function setCounterFinalValue(counter) {

    const target =
        Number(
            counter.dataset.target
        );


    if (!Number.isFinite(target)) {
        return;
    }


    const suffix =
        getCounterSuffix(
            counter.textContent.trim()
        );


    counter.textContent =
        formatCounterValue(
            target,
            suffix
        );

}


/*==========================================================
  ACTIVE NAVIGATION
==========================================================*/

function initActiveNavigation() {

    const sections =
        AppDOM.all(
            "section[id]"
        );


    const links =
        AppDOM.all(
            ".nav-menu a[href^='#']"
        );


    if (
        !sections.length ||
        !links.length
    ) {

        return;

    }


    const updateActiveLink = () => {

        const scrollPosition =
            window.scrollY + 180;


        let currentSection = "";


        sections.forEach(section => {

            const sectionTop =
                section.offsetTop;


            const sectionHeight =
                section.offsetHeight;


            if (
                scrollPosition >= sectionTop &&
                scrollPosition <
                    sectionTop + sectionHeight
            ) {

                currentSection =
                    section.id;

            }

        });


        links.forEach(link => {

            const href =
                link.getAttribute("href");


            const isActive =
                href === `#${currentSection}`;


            link.classList.toggle(
                "active",
                isActive
            );


            if (isActive) {

                link.setAttribute(
                    "aria-current",
                    "page"
                );

            } else {

                link.removeAttribute(
                    "aria-current"
                );

            }

        });

    };


    appOn(
        window,
        "scroll",
        updateActiveLink,
        {
            passive: true
        }
    );


    appOn(
        window,
        "resize",
        updateActiveLink,
        {
            passive: true
        }
    );


    updateActiveLink();

}


/*==========================================================
  INITIALIZE PART 2
==========================================================*/

function initAppPart2() {

    initScrollProgress();

    initBackToTop();

    initScrollReveal();

    initCounters();

    initActiveNavigation();

}


/*==========================================================
  START PART 2
==========================================================*/

initAppPart2();


/*==========================================================
  END PART 2
==========================================================*/

/*==========================================================
  QUANTUM SCIENCE ACADEMY
  APP.JS 2.0
  PART 3 — UI INTERACTION ENGINE
==========================================================*/

"use strict";


/*==========================================================
  FAQ ACCORDION
==========================================================*/

function initFAQAccordion() {
    const items = AppDOM.all(".accordion-item");
    if (!items.length) return;
    const animations = new WeakMap();
    const animatePanel = (body, open) => {
        const currentHeight = body.hidden ? 0 : body.getBoundingClientRect().height;
        const previous = animations.get(body);
        if (previous) previous.cancel();
        body.hidden = false;
        body.style.removeProperty("display");
        const targetHeight = open ? body.scrollHeight : 0;
        const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!body.animate || reduced) {
            body.hidden = !open;
            body.style.removeProperty("height");
            body.style.removeProperty("overflow");
            return;
        }
        const from = open ? 0 : currentHeight;
        body.style.height = from + "px";
        body.style.overflow = "hidden";
        const animation = body.animate(
            [{ height: from + "px", opacity: open ? 0 : 1 }, { height: targetHeight + "px", opacity: open ? 1 : 0 }],
            { duration: 220, easing: "ease-out" }
        );
        animations.set(body, animation);
        animation.onfinish = () => {
            body.hidden = !open;
            body.style.removeProperty("height");
            body.style.removeProperty("overflow");
            animations.delete(body);
        };
        animation.oncancel = () => {
            body.style.removeProperty("height");
            body.style.removeProperty("overflow");
        };
    };
    items.forEach((item, index) => {
        const header = item.querySelector(".accordion-header");
        const body = item.querySelector(".accordion-body");
        if (!header || !body) return;
        const isNativeButton = header.tagName === "BUTTON";
        if (!isNativeButton) {
            header.setAttribute("role", "button");
            header.setAttribute("tabindex", "0");
        } else {
            header.type = "button";
        }
        if (!body.id) body.id = "qsa-faq-panel-" + (index + 1);
        header.setAttribute("aria-expanded", "false");
        header.setAttribute("aria-controls", body.id);
        body.style.removeProperty("display");
        body.hidden = true;
        body.setAttribute("aria-hidden", "true");
        if (header.dataset.qsaFaqBound === "true") return;
        header.dataset.qsaFaqBound = "true";
        const toggleItem = () => {
            const opening = !item.classList.contains("active");
            items.forEach(other => {
                const otherHeader = other.querySelector(".accordion-header");
                const otherBody = other.querySelector(".accordion-body");
                const shouldOpen = other === item && opening;
                other.classList.toggle("active", shouldOpen);
                if (otherHeader) otherHeader.setAttribute("aria-expanded", String(shouldOpen));
                if (otherBody) {
                    otherBody.setAttribute("aria-hidden", String(!shouldOpen));
                    animatePanel(otherBody, shouldOpen);
                }
            });
        };
        header.addEventListener("click", toggleItem);
        if (!isNativeButton) header.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                toggleItem();
            }
        });
    });
}
/*==========================================================
  TOAST SYSTEM
==========================================================*/

const QSAToast = {

    timer: null,


    show(message, type = "info", duration = 3000) {

        const toast =
            AppDOM.one("#toast");

        if (!toast) return;


        if (this.timer) {

            clearTimeout(this.timer);

        }


        toast.className = "toast";

        toast.classList.add("show");

        toast.classList.add(`toast-${type}`);

        toast.textContent = String(message);


        this.timer = setTimeout(() => {

            toast.classList.remove("show");

        }, duration);

    },


    success(message) {

        this.show(
            message,
            "success"
        );

    },


    error(message) {

        this.show(
            message,
            "error"
        );

    },


    warning(message) {

        this.show(
            message,
            "warning"
        );

    },


    info(message) {

        this.show(
            message,
            "info"
        );

    }

};


/*==========================================================
  CONTACT FORM
==========================================================*/

function initContactForm() {
    // Contact actions are handled by qsa-enhancements.js, which opens
    // a prefilled WhatsApp or Gmail draft and never claims silent delivery.
    return;
}

/*==========================================================
  NEWSLETTER FORM
==========================================================*/

function initNewsletterForm() {
    // Newsletter delivery was not configured; the homepage now links to the consent-based callback flow.
    return;
}

/*==========================================================
  RIPPLE EFFECT
==========================================================*/

function initRippleEffect() {

    const buttons =
        AppDOM.all(".ripple");

    if (!buttons.length) return;


    buttons.forEach(button => {

        appOn(
            button,
            "click",
            event => {

                const rect =
                    button.getBoundingClientRect();


                const ripple =
                    document.createElement("span");


                const size =
                    Math.max(
                        rect.width,
                        rect.height
                    );


                const x =
                    event.clientX -
                    rect.left -
                    size / 2;


                const y =
                    event.clientY -
                    rect.top -
                    size / 2;


                ripple.className =
                    "ripple-effect";


                ripple.style.width =
                    `${size}px`;

                ripple.style.height =
                    `${size}px`;

                ripple.style.left =
                    `${x}px`;

                ripple.style.top =
                    `${y}px`;


                button.appendChild(ripple);


                setTimeout(() => {

                    ripple.remove();

                }, 600);

            }
        );

    });

}


/*==========================================================
  SEARCH BUTTON
==========================================================*/

function initSearchButton() {
    const button = AppDOM.one(".nav-actions .icon-btn:not(.theme-toggle)");
    if (!button || button.dataset.searchBound === "true") return;
    button.dataset.searchBound = "true";
    button.setAttribute("aria-label", "Search this page");

    appOn(button, "click", () => {
        const term = window.prompt("Search this page:");
        if (!term || !term.trim()) return;
        const needle = term.trim().toLocaleLowerCase();
        const candidates = AppDOM.all("main h1, main h2, main h3, main p, main li, main a, main label, main td");
        const match = candidates.find(node => node.textContent.toLocaleLowerCase().includes(needle));
        if (!match) {
            QSAToast.warning(`No results found for “${term.trim()}”.`);
            return;
        }
        match.scrollIntoView({ behavior: "smooth", block: "center" });
        match.classList.add("qsa-search-match");
        window.setTimeout(() => match.classList.remove("qsa-search-match"), 1800);
        QSAToast.success(`Found “${term.trim()}” on this page.`);
    });
}


/*==========================================================
  DISABLE EMPTY SOCIAL LINKS
==========================================================*/

function initSafeSocialLinks() {

    const links =
        AppDOM.all(
            '.social-links a[href="#"]'
        );


    links.forEach(link => {

        appOn(
            link,
            "click",
            event => {

                event.preventDefault();

                QSAToast.info(
                    "Social media link will be added soon."
                );

            }
        );

    });

}


/*==========================================================
  PREVENT DOUBLE CLICK ON SUBMIT BUTTONS
==========================================================*/

function initSubmitProtection() {

    const forms =
        AppDOM.all("form");


    forms.forEach(form => {

        appOn(
            form,
            "submit",
            () => {

                const button =
                    form.querySelector(
                        'button[type="submit"]'
                    );

                if (!button) return;

                /*
                  Individual form handlers can
                  control the disabled state.
                */

            }
        );

    });

}


/*==========================================================
  PART 3 INITIALIZATION
==========================================================*/

function initAppPart3() {

    initImageFallbacks();

    initFAQAccordion();

    initContactForm();

    initNewsletterForm();

    initRippleEffect();

    initSearchButton();

    initSafeSocialLinks();

    initSubmitProtection();


    AppLogger.success(
        "App.js 2.0 Part 3 initialized successfully."
    );

}


/*==========================================================
  START PART 3
==========================================================*/

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initAppPart3,
        {
            once: true
        }
    );

} else {

    initAppPart3();

}


/*==========================================================
  END PART 3
==========================================================*/


