/* ==========================================================
   QUANTUM SCIENCE ACADEMY
   FIREBASE 2.0
   AUTHENTICATION MODULE
   PART 2
   ========================================================== */

"use strict";


/* ==========================================================
   FIREBASE AUTH IMPORTS
   ========================================================== */

import {
    createUserWithEmailAndPassword,
    deleteUser,
    signInWithEmailAndPassword,
    sendPasswordResetEmail,
    sendEmailVerification,
    updateProfile,
    signOut,
    onAuthStateChanged,
    setPersistence,
    browserLocalPersistence,
    browserSessionPersistence
}
from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";


/* ==========================================================
   CORE CHECK
   ========================================================== */

if (!window.QSA || !QSA.Firebase) {

    throw new Error(
        "Firebase Core must be loaded before Firebase Auth."
    );

}


const auth = QSA.Firebase.auth;


/* ==========================================================
   AUTH STATE
   ========================================================== */

const authReadyCallbacks = new Set();

QSA.Firebase.onReady = function(callback) {
    if (typeof callback !== "function") return () => {};
    if (QSA.Firebase.ready === true) {
        callback(QSA.Firebase.user || null);
        return () => {};
    }
    authReadyCallbacks.add(callback);
    return () => authReadyCallbacks.delete(callback);
};

onAuthStateChanged(auth, (user) => {

    QSA.Firebase.user = user || null;

    QSA.Firebase.ready = true;
    authReadyCallbacks.forEach(callback => {
        try { callback(QSA.Firebase.user); }
        catch (error) { console.error("Auth ready callback failed:", error); }
    });
    authReadyCallbacks.clear();


    if (user) {

        document.body.classList.add("user-logged");

    } else {

        document.body.classList.remove("user-logged");

        console.log(
            "Firebase Auth: Guest mode"
        );

    }

});


/* ==========================================================
   ERROR HANDLER
   ========================================================== */

function authError(error) {

    console.error(
        "Firebase Auth Error:",
        error
    );


    const messages = {

        "auth/email-already-in-use":
            "This email is already registered.",

        "auth/invalid-email":
            "Please enter a valid email address.",

        "auth/weak-password":
            "Password is too weak.",

        "auth/user-not-found":
            "The email or password is not right.",

        "auth/wrong-password":
            "The email or password is not right.",

        "auth/invalid-credential":
            "The email or password is not right.",

        "auth/operation-not-allowed":
            "Student accounts are not open yet. Please contact the academy.",

        "auth/too-many-requests":
            "Too many attempts. Please try again later.",

        "auth/network-request-failed":
            "Network error. Please check your internet connection.",

        "auth/user-disabled":
            "This account has been disabled."

    };


    return messages[error.code]
        || "Something went wrong. Please try again.";

}


/* ==========================================================
   REGISTER
   ========================================================== */

QSA.Firebase.register = async function(data) {

    try {

        if (!data) {

            throw new Error(
                "Registration data is required."
            );

        }


        const email =
            String(data.email || "")
                .trim()
                .toLowerCase();

        const password =
            String(data.password || "");

        const name =
            String(data.name || "").trim();


        if (!email) {

            return {
                success: false,
                message: "Email is required."
            };

        }


        if (!password) {

            return {
                success: false,
                message: "Password is required."
            };

        }


        if (!name) {

            return {
                success: false,
                message: "Name is required."
            };

        }


        /* CREATE ACCOUNT */

        const credential =
            await createUserWithEmailAndPassword(
                auth,
                email,
                password
            );


        const user =
            credential.user;


        /* UPDATE DISPLAY NAME */

        await updateProfile(
            user,
            {
                displayName: name
            }
        );


        /* SEND VERIFICATION EMAIL */

        const studentId = "QSA" + user.uid.slice(-8).toUpperCase();
        let profileResult = { success: false };
        if (typeof QSA.Firebase.createProfile === "function") {
            profileResult = await QSA.Firebase.createProfile(user.uid, {
                name,
                email,
                course: data.course || "",
                studentId
            });
        }
        if (!profileResult?.success) {
            console.error("Student profile could not be saved:", profileResult?.message);
            try { await deleteUser(user); } catch (rollbackError) {
                console.error("Could not roll back incomplete registration:", rollbackError);
            }
            return {
                success: false,
                code: "profile-save-failed",
                message: "Your account could not be finished, so it was not created. Please try again later, or contact the academy."
            };
        }

        await sendEmailVerification(user);

        return {
            success: true,
            user,
            studentId,
            message: "Account created successfully. Please verify your email."
        };


    } catch (error) {

        return {

            success: false,

            code: error.code || "unknown",

            message: authError(error)

        };

    }

};


/* ==========================================================
   LOGIN
   ========================================================== */

QSA.Firebase.login = async function(
    email,
    password,
    rememberMe = true
) {

    try {

        email =
            String(email || "")
                .trim()
                .toLowerCase();

        password =
            String(password || "");


        if (!email) {

            return {

                success: false,

                message: "Email is required."

            };

        }


        if (!password) {

            return {

                success: false,

                message: "Password is required."

            };

        }


        await setPersistence(
            auth,
            rememberMe ? browserLocalPersistence : browserSessionPersistence
        );

        const credential =
            await signInWithEmailAndPassword(
                auth,
                email,
                password
            );


        console.log(
            "Firebase Auth: Login successful"
        );


        return {

            success: true,

            user: credential.user

        };


    } catch (error) {

        return {

            success: false,

            code: error.code || "unknown",

            message: authError(error)

        };

    }

};


/* ==========================================================
   LOGOUT
   ========================================================== */

QSA.Firebase.logout = async function() {

    try {

        await signOut(auth);


        console.log(
            "Firebase Auth: Logout successful"
        );


        return {

            success: true

        };


    } catch (error) {

        return {

            success: false,

            code: error.code || "unknown",

            message: authError(error)

        };

    }

};


/* ==========================================================
   PASSWORD RESET
   ========================================================== */

QSA.Firebase.resetPassword = async function(
    email
) {

    try {

        email =
            String(email || "")
                .trim()
                .toLowerCase();


        if (!email) {

            return {

                success: false,

                message: "Email is required."

            };

        }


        try {
            await sendPasswordResetEmail(auth, email);
        } catch (error) {
            // An unknown email gets the same answer as a known one.
            if (error.code !== "auth/user-not-found") throw error;
        }


        return {

            success: true,

            message:
                "Password reset email sent."

        };


    } catch (error) {

        return {

            success: false,

            code: error.code || "unknown",

            message: authError(error)

        };

    }

};


/* ==========================================================
   EMAIL VERIFICATION
   ========================================================== */

QSA.Firebase.verifyEmail = async function() {

    try {

        const user =
            auth.currentUser;


        if (!user) {

            return {

                success: false,

                message: "No user is currently logged in."

            };

        }


        if (user.emailVerified) {

            return {

                success: true,

                alreadyVerified: true,

                message:
                    "Email is already verified."

            };

        }


        await sendEmailVerification(user);


        return {

            success: true,

            message:
                "Verification email sent."

        };


    } catch (error) {

        return {

            success: false,

            code: error.code || "unknown",

            message: authError(error)

        };

    }

};


/* ==========================================================
   CURRENT USER
   ========================================================== */

QSA.Firebase.currentUser = function() {

    return auth.currentUser || null;

};


/* ==========================================================
   CHECK LOGIN
   ========================================================== */

QSA.Firebase.isLoggedIn = function() {

    return !!auth.currentUser;

};


/* ==========================================================
   CHECK EMAIL VERIFIED
   ========================================================== */

QSA.Firebase.isEmailVerified = function() {

    return !!(
        auth.currentUser &&
        auth.currentUser.emailVerified
    );

};


/* ==========================================================
   REQUIRE LOGIN
   ========================================================== */

QSA.Firebase.requireLogin = function(
    redirect = "login.html"
) {

    if (!auth.currentUser) {

        window.location.href = redirect;

        return false;

    }


    return true;

};


/* ==========================================================
   SESSION INFORMATION
   ========================================================== */

QSA.Firebase.session = function() {

    const user =
        auth.currentUser;


    return {

        loggedIn: !!user,

        uid:
            user?.uid || null,

        email:
            user?.email || null,

        displayName:
            user?.displayName || null,

        emailVerified:
            user?.emailVerified || false

    };

};


/* ==========================================================
   VERSION
   ========================================================== */

QSA.Firebase.authVersion = "2.0.0";


/* ==========================================================
   READY
   ========================================================== */

console.group(
    "%cQuantum Science Academy — Firebase Auth 2.0",
    "font-weight:bold;color:#2563eb;"
);

console.log("Authentication: Ready");
console.log("Register: Ready");
console.log("Login: Ready");
console.log("Logout: Ready");
console.log("Password Reset: Ready");
console.log("Email Verification: Ready");
console.log("Session Manager: Ready");

console.groupEnd();


/* ==========================================================
   END AUTH MODULE
   ========================================================== */