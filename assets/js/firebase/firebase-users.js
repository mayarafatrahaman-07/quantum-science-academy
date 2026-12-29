/* ==========================================================
   QUANTUM SCIENCE ACADEMY
   FIREBASE 2.0
   USER / STUDENT MODULE
   PART 3
   ========================================================== */

"use strict";


/* ==========================================================
   FIRESTORE IMPORTS
   ========================================================== */

import {
    doc,
    getDoc,
    setDoc,
    updateDoc,
    serverTimestamp
}
from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";


/* ==========================================================
   CORE CHECK
   ========================================================== */

if (!window.QSA || !QSA.Firebase) {

    throw new Error(
        "Firebase Core must be loaded before Firebase Users."
    );

}


const db = QSA.Firebase.db;


/* ==========================================================
   USER COLLECTION
   ========================================================== */

const USERS_COLLECTION = "students";


/* ==========================================================
   NORMALIZE USER DATA
   ========================================================== */

function normalizeUserData(data = {}) {

    return {

        name:
            String(data.name || "").trim(),

        email:
            String(data.email || "")
                .trim()
                .toLowerCase(),

        phone:
            String(data.phone || "").trim(),

        course:
            String(data.course || "").trim(),

        className:
            String(data.className || "").trim(),

        rollNumber:
            String(data.rollNumber || "").trim(),

        photoURL:
            String(data.photoURL || "").trim()

    };

}


/* ==========================================================
   GET STUDENT PROFILE
   ========================================================== */

QSA.Firebase.getProfile = async function(uid) {

    try {

        if (!uid) {

            return {

                success: false,

                profile: null,

                message: "User ID is required."

            };

        }


        const userRef =
            doc(
                db,
                USERS_COLLECTION,
                uid
            );


        const snapshot =
            await getDoc(userRef);


        if (!snapshot.exists()) {

            return {

                success: true,

                exists: false,

                profile: null

            };

        }


        return {

            success: true,

            exists: true,

            profile: {

                uid: snapshot.id,

                ...snapshot.data()

            }

        };


    } catch (error) {

        console.error(
            "Firebase Users: getProfile failed",
            error
        );


        return {

            success: false,

            exists: false,

            profile: null,

            message:
                error.message ||
                "Unable to load profile."

        };

    }

};


/* ==========================================================
   GET CURRENT USER PROFILE
   ========================================================== */

QSA.Firebase.getCurrentProfile =
async function() {

    const user =
        QSA.Firebase.auth?.currentUser;


    if (!user) {

        return {

            success: false,

            profile: null,

            message: "User is not logged in."

        };

    }


    return await QSA.Firebase.getProfile(
        user.uid
    );

};


/* ==========================================================
   CREATE STUDENT PROFILE
   ========================================================== */

QSA.Firebase.createProfile =
async function(uid, data = {}) {

    try {

        if (!uid) {

            return {

                success: false,

                message: "User ID is required."

            };

        }


        const userRef =
            doc(
                db,
                USERS_COLLECTION,
                uid
            );


        const existing =
            await getDoc(userRef);


        if (existing.exists()) {

            return {

                success: true,

                alreadyExists: true,

                profile: {

                    uid: existing.id,

                    ...existing.data()

                }

            };

        }


        const cleanData =
            normalizeUserData(data);


        const profile = {

            uid,

            name:
                cleanData.name,

            email:
                cleanData.email,

            phone:
                cleanData.phone,

            course:
                cleanData.course,

            className:
                cleanData.className,

            rollNumber:
                cleanData.rollNumber,

            studentId:
                String(data.studentId || "").trim(),

            photoURL:
                cleanData.photoURL,

            role:
                "student",

            verified:
                false,

            active:
                true,

            createdAt:
                serverTimestamp(),

            updatedAt:
                serverTimestamp()

        };


        await setDoc(
            userRef,
            profile
        );


        return {

            success: true,

            created: true,

            profile

        };


    } catch (error) {

        console.error(
            "Firebase Users: createProfile failed",
            error
        );


        return {

            success: false,

            message:
                error.message ||
                "Unable to create profile."

        };

    }

};


/* ==========================================================
   UPDATE STUDENT PROFILE
   ========================================================== */

QSA.Firebase.updateStudentProfile =
async function(uid, data = {}) {

    try {

        if (!uid) {

            return {

                success: false,

                message: "User ID is required."

            };

        }


        const userRef =
            doc(
                db,
                USERS_COLLECTION,
                uid
            );


        const cleanData =
            normalizeUserData(data);


        const updates = {

            ...cleanData,

            updatedAt:
                serverTimestamp()

        };


        await updateDoc(
            userRef,
            updates
        );


        return {

            success: true,

            message:
                "Profile updated successfully."

        };


    } catch (error) {

        console.error(
            "Firebase Users: updateProfile failed",
            error
        );


        return {

            success: false,

            message:
                error.message ||
                "Unable to update profile."

        };

    }

};


/* ==========================================================
   UPDATE ANY ALLOWED PROFILE DATA
   ========================================================== */

QSA.Firebase.updateProfile =
async function(uid, data = {}) {

    return await QSA.Firebase.updateStudentProfile(
        uid,
        data
    );

};


/* ==========================================================
   CURRENT AUTH USER
   ========================================================== */

QSA.Firebase.getAuthUser =
function() {

    return (
        QSA.Firebase.auth?.currentUser
        || null
    );

};


/* ==========================================================
   IS LOGGED IN
   ========================================================== */

QSA.Firebase.isLoggedIn =
function() {

    return !!(
        QSA.Firebase.auth?.currentUser
    );

};


/* ==========================================================
   REQUIRE LOGIN
   ========================================================== */

QSA.Firebase.requireLogin =
function(
    redirect = "login.html"
) {

    const user =
        QSA.Firebase.auth?.currentUser;


    if (!user) {

        window.location.href =
            redirect;

        return false;

    }


    return true;

};


/* ==========================================================
   ADMIN CHECK
   ========================================================== */

QSA.Firebase.isAdmin =
async function() {

    try {

        const user =
            QSA.Firebase.auth?.currentUser;


        if (!user) {

            return false;

        }


        const result =
            await QSA.Firebase.getProfile(
                user.uid
            );


        if (
            !result.success ||
            !result.profile
        ) {

            return false;

        }


        return (
            result.profile.role === "admin"
        );


    } catch (error) {

        console.error(
            "Firebase Users: admin check failed",
            error
        );


        return false;

    }

};


/* ==========================================================
   GET USER ROLE
   ========================================================== */

QSA.Firebase.getRole =
async function() {

    const user =
        QSA.Firebase.auth?.currentUser;


    if (!user) {

        return null;

    }


    const result =
        await QSA.Firebase.getProfile(
            user.uid
        );


    if (
        !result.success ||
        !result.profile
    ) {

        return null;

    }


    return result.profile.role || "student";

};


/* ==========================================================
   SESSION INFORMATION
   ========================================================== */

QSA.Firebase.getSession =
async function() {

    const user =
        QSA.Firebase.auth?.currentUser;


    if (!user) {

        return {

            loggedIn: false,

            uid: null,

            email: null,

            name: null,

            role: null,

            verified: false,

            profile: null

        };

    }


    const result =
        await QSA.Firebase.getProfile(
            user.uid
        );


    const profile =
        result.profile;


    return {

        loggedIn: true,

        uid:
            user.uid,

        email:
            user.email || null,

        name:
            profile?.name ||
            user.displayName ||
            null,

        role:
            profile?.role ||
            "student",

        verified:
            !!user.emailVerified,

        profile:
            profile || null

    };

};


/* ==========================================================
   LEGACY SESSION ALIAS
   ========================================================== */

QSA.Firebase.session =
function() {

    const user =
        QSA.Firebase.auth?.currentUser;


    return {

        loggedIn:
            !!user,

        uid:
            user?.uid || null,

        email:
            user?.email || null,

        verified:
            !!user?.emailVerified

    };

};


/* ==========================================================
   REQUIRE ADMIN
   ========================================================== */

QSA.Firebase.requireAdmin =
async function(
    redirect = "login.html"
) {

    const user =
        QSA.Firebase.auth?.currentUser;


    if (!user) {

        window.location.href =
            redirect;

        return false;

    }


    const admin =
        await QSA.Firebase.isAdmin();


    if (!admin) {

        window.location.href =
            "index.html";

        return false;

    }


    return true;

};


/* ==========================================================
   EMAIL VERIFIED CHECK
   ========================================================== */

QSA.Firebase.requireVerifiedEmail =
function(
    redirect = "verify-email.html"
) {

    const user =
        QSA.Firebase.auth?.currentUser;


    if (!user) {

        window.location.href =
            "login.html";

        return false;

    }


    if (!user.emailVerified) {

        window.location.href =
            redirect;

        return false;

    }


    return true;

};


/* ==========================================================
   USER MODULE VERSION
   ========================================================== */

QSA.Firebase.usersVersion =
    "2.0.0";


/* ==========================================================
   READY
   ========================================================== */

console.group(
    "%cQuantum Science Academy — Firebase Users 2.0",
    "font-weight:bold;color:#2563eb;"
);

console.log("Student Profiles: Ready");
console.log("Profile Creation: Ready");
console.log("Profile Updates: Ready");
console.log("Admin Check: Ready");
console.log("Role Manager: Ready");
console.log("Session Manager: Ready");
console.log("Login Protection: Ready");

console.groupEnd();


/* ==========================================================
   END PART 3
   ========================================================== */