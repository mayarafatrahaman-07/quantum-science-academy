/*==========================================================
  QUANTUM SCIENCE ACADEMY
  UTILS.JS V5
  FOUNDATION - PART 1
==========================================================*/

"use strict";

/*==========================================================
  GLOBAL APP
==========================================================*/

window.QSA = window.QSA || {};

/*==========================================================
  DOM HELPERS
==========================================================*/

QSA.$ = (selector, scope = document) =>

    scope.querySelector(selector);

QSA.$$ = (selector, scope = document) =>

    [...scope.querySelectorAll(selector)];

/*==========================================================
  EVENT HELPER
==========================================================*/

QSA.on = (

    element,

    event,

    callback,

    options = false

) => {

    if (!element) return;

    element.addEventListener(

        event,

        callback,

        options

    );

};

/*==========================================================
  DEBOUNCE
==========================================================*/

QSA.debounce = (

    callback,

    delay = 250

) => {

    let timer;

    return (...args) => {

        clearTimeout(timer);

        timer = setTimeout(

            () => callback(...args),

            delay

        );

    };

};

/*==========================================================
  THROTTLE
==========================================================*/

QSA.throttle = (

    callback,

    delay = 200

) => {

    let waiting = false;

    return (...args) => {

        if (waiting) return;

        waiting = true;

        callback(...args);

        setTimeout(() => {

            waiting = false;

        }, delay);

    };

};

/*==========================================================
  RANDOM ID
==========================================================*/

QSA.randomId = (

    prefix = "QSA"

) => {

    return `${prefix}-${

        Date.now()

    }-${

        Math.floor(

            Math.random() * 9000 + 1000

        )

    }`;

};

/*==========================================================
  CONSOLE
==========================================================*/

console.log(

    "✅ Utils V5 Part 1 Loaded"

);

/*==========================================================
  END PART 1
==========================================================*//*==========================================================
  QUANTUM SCIENCE ACADEMY
  UTILS.JS V5
  FOUNDATION - PART 2
==========================================================*/

/*==========================================================
  LOCAL STORAGE
==========================================================*/

QSA.storage = {

    set(key, value) {

        localStorage.setItem(

            key,

            JSON.stringify(value)

        );

    },

    get(key, defaultValue = null) {

        const value = localStorage.getItem(key);

        if (value === null) return defaultValue;

        try {

            return JSON.parse(value);

        }

        catch {

            return value;

        }

    },

    remove(key) {

        localStorage.removeItem(key);

    },

    clear() {

        localStorage.clear();

    }

};

/*==========================================================
  THEME MANAGER
==========================================================*/

QSA.theme = {

    get() {
        try {
            return localStorage.getItem("qsa-theme") || localStorage.getItem("theme") || "light";
        } catch (error) {
            return "light";
        }
    },

    apply(theme) {
        const normalized = theme === "dark" ? "dark" : "light";
        document.body.classList.toggle("dark-mode", normalized === "dark");
        document.documentElement.setAttribute("data-theme", normalized);
        try {
            localStorage.setItem("qsa-theme", normalized);
            localStorage.setItem("theme", normalized);
        } catch (error) {
            console.warn("Theme preference could not be saved.", error);
        }
        const icon = document.querySelector(".theme-toggle i");
        if (icon) {
            icon.classList.toggle("fa-sun", normalized === "dark");
            icon.classList.toggle("fa-moon", normalized !== "dark");
        }
        return normalized;
    },

    init() {
        this.apply(this.get());
    },

    toggle() {
        return this.apply(this.get() === "dark" ? "light" : "dark");
    }
};

/*==========================================================
  DEVICE
==========================================================*/

QSA.device = {

    mobile: () =>

        window.innerWidth < 768,

    tablet: () =>

        window.innerWidth >= 768 &&

        window.innerWidth < 1024,

    desktop: () =>

        window.innerWidth >= 1024

};

/*==========================================================
  DATE
==========================================================*/

QSA.formatDate = (

    date = new Date()

) => {

    return new Intl.DateTimeFormat(

        "en-IN",

        {

            day: "2-digit",

            month: "long",

            year: "numeric"

        }

    ).format(date);

};

/*==========================================================
  TIME
==========================================================*/

QSA.formatTime = (

    date = new Date()

) => {

    return new Intl.DateTimeFormat(

        "en-IN",

        {

            hour: "2-digit",

            minute: "2-digit"

        }

    ).format(date);

};

/*==========================================================
  COPY
==========================================================*/

QSA.copy = async text => {

    try {

        await navigator.clipboard.writeText(text);

        return true;

    }

    catch {

        return false;

    }

};

/*==========================================================
  NETWORK
==========================================================*/

QSA.network = {

    online() {

        return navigator.onLine;

    }

};

window.addEventListener(

    "online",

    () => console.log("🌐 Online")

);

window.addEventListener(

    "offline",

    () => console.log("📴 Offline")

);

/*==========================================================
  INITIALIZE
==========================================================*/

// Theme is managed centrally by app.js to ensure one consistent toggle.

console.log(

    "✅ Utils V5 Part 2 Loaded"

);

/*==========================================================
  END PART 2
==========================================================*//*==========================================================
  QUANTUM SCIENCE ACADEMY
  UTILS.JS V5
  FOUNDATION - PART 3
==========================================================*/

/*==========================================================
  VALIDATORS
==========================================================*/

QSA.validator = {

    email(email) {

        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    },

    phone(phone) {

        return /^[6-9]\d{9}$/.test(phone);

    },

    password(password) {

        let score = 0;

        if (password.length >= 8) score++;
        if (/[A-Z]/.test(password)) score++;
        if (/[a-z]/.test(password)) score++;
        if (/\d/.test(password)) score++;
        if (/[^A-Za-z0-9]/.test(password)) score++;

        return score;

    }

};

/*==========================================================
  FORM VALIDATION
==========================================================*/

QSA.validateForm = form => {

    if (!form) return false;

    let valid = true;

    form.querySelectorAll("[required]")

        .forEach(input => {

            if (!input.value.trim()) {

                input.classList.add("error");

                valid = false;

            }

            else {

                input.classList.remove("error");

            }

        });

    return valid;

};

/*==========================================================
  LOADER
==========================================================*/

QSA.loader = {

    show() {

        document.body.classList.add(

            "loading"

        );

    },

    hide() {

        document.body.classList.remove(

            "loading"

        );

    }

};

/*==========================================================
  LOGGER
==========================================================*/

QSA.log = {

    info(...msg) {

        console.log("ℹ️", ...msg);

    },

    success(...msg) {

        console.log("✅", ...msg);

    },

    warn(...msg) {

        console.warn("⚠️", ...msg);

    },

    error(...msg) {

        console.error("❌", ...msg);

    }

};

/*==========================================================
  PERFORMANCE
==========================================================*/

QSA.performance = {

    start(label = "QSA") {

        console.time(label);

    },

    end(label = "QSA") {

        console.timeEnd(label);

    }

};

/*==========================================================
  VERSION
==========================================================*/

QSA.version = {

    app: "5.0.0",

    build: "2026.08"

};

/*==========================================================
  FREEZE CORE
==========================================================*/

Object.freeze(QSA.validator);

Object.freeze(QSA.device);

Object.freeze(QSA.network);

/*==========================================================
  READY
==========================================================*/

QSA.log.success(

    "Quantum Science Academy",

    "Utils V5 Ready"

);

console.table({

    Version: QSA.version.app,

    Build: QSA.version.build,

    Status: "Ready"

});

/*==========================================================
  END OF UTILS.JS V5
==========================================================*/