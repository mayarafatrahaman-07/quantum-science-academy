/* ==========================================================
   QUANTUM SCIENCE ACADEMY
   FIREBASE 2.0
   CORE MODULE
   ========================================================== */

"use strict";

/* ==========================================================
   FIREBASE IMPORTS
   ========================================================== */

import { initializeApp }
    from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";

import { getAuth }
    from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";

import { getFirestore }
    from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

import { getStorage }
    from "https://www.gstatic.com/firebasejs/12.1.0/firebase-storage.js";


/* ==========================================================
   FIREBASE CONFIG
   ========================================================== */

const firebaseConfig = {

    apiKey:
        "AIzaSyCTTk2QAu8QkwffLQTsA7mJwXHQ9JCewkA",

    authDomain:
        "quantum-science-academy.firebaseapp.com",

    projectId:
        "quantum-science-academy",

    storageBucket:
        "quantum-science-academy.firebasestorage.app",

    messagingSenderId:
        "313198102886",

    appId:
        "1:313198102886:web:cfc68b226398b41a5720a7"

};


/* ==========================================================
   INITIALIZE FIREBASE APP
   ========================================================== */

const app = initializeApp(firebaseConfig);


/* ==========================================================
   FIREBASE SERVICES
   ========================================================== */

const auth = getAuth(app);

const db = getFirestore(app);

const storage = getStorage(app);


/* ==========================================================
   QSA FIREBASE CORE
   ========================================================== */

if (!window.QSA) {

    window.QSA = {};

}


if (!QSA.Firebase) {

    QSA.Firebase = {};

}


/* ==========================================================
   CORE SERVICES
   ========================================================== */

Object.assign(QSA.Firebase, {

    app,

    auth,

    db,

    storage,

    version: "2.0.0",

    initialized: true

});


/* ==========================================================
   DEVELOPMENT INFO
   ========================================================== */

console.group(
    "%cQuantum Science Academy — Firebase 2.0",
    "font-weight:bold;color:#2563eb;"
);

console.log("Firebase Core: Ready");
console.log("Authentication: Ready");
console.log("Firestore: Ready");
console.log("Storage: Ready");
console.log("Version: 2.0.0");

console.groupEnd();


/* ==========================================================
   EXPORTS
   ========================================================== */

export {

    app,
    auth,
    db,
    storage

};


/* ==========================================================
   END FIREBASE CORE
   ========================================================== */