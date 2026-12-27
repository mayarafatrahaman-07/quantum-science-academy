/* ==========================================================
   QUANTUM SCIENCE ACADEMY
   FIREBASE 2.0
   COURSES + ENROLLMENT MODULE
   PART 4
   ========================================================== */

"use strict";


/* ==========================================================
   FIRESTORE IMPORTS
   ========================================================== */

import {
    collection,
    doc,
    getDoc,
    getDocs,
    addDoc,
    setDoc,
    updateDoc,
    query,
    where,
    orderBy,
    serverTimestamp
}
from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";


/* ==========================================================
   FIREBASE CORE CHECK
   ========================================================== */

if (!window.QSA || !QSA.Firebase) {

    throw new Error(
        "Firebase Core must be loaded before Firebase Courses."
    );

}


const db = QSA.Firebase.db;


/* ==========================================================
   COLLECTIONS
   ========================================================== */

const COURSES_COLLECTION = "courses";

const ENROLLMENTS_COLLECTION = "enrollments";


/* ==========================================================
   COURSE DATA NORMALIZER
   ========================================================== */

function normalizeCourse(data = {}) {

    return {

        name:
            String(data.name || "").trim(),

        slug:
            String(data.slug || "").trim().toLowerCase(),

        description:
            String(data.description || "").trim(),

        category:
            String(data.category || "").trim(),

        duration:
            String(data.duration || "").trim(),

        fee:
            Number(data.fee || 0),

        active:
            data.active !== false,

        featured:
            data.featured === true,

        image:
            String(data.image || "").trim()

    };

}


/* ==========================================================
   GET ALL COURSES
   ========================================================== */

QSA.Firebase.getCourses =
async function(options = {}) {

    try {

        const coursesRef =
            collection(
                db,
                COURSES_COLLECTION
            );


        let snapshot;


        /*
         * Active-only query
         */

        if (options.activeOnly === true) {

            const q =
                query(
                    coursesRef,
                    where("active", "==", true)
                );

            snapshot =
                await getDocs(q);

        }

        else {

            snapshot =
                await getDocs(coursesRef);

        }


        const courses =
            snapshot.docs.map(item => ({

                id: item.id,

                ...item.data()

            }));


        return {

            success: true,

            courses

        };


    } catch (error) {

        console.error(
            "Firebase Courses: getCourses failed",
            error
        );


        return {

            success: false,

            courses: [],

            message:
                error.message ||
                "Unable to load courses."

        };

    }

};


/* ==========================================================
   GET SINGLE COURSE
   ========================================================== */

QSA.Firebase.getCourse =
async function(courseId) {

    try {

        if (!courseId) {

            return {

                success: false,

                course: null,

                message:
                    "Course ID is required."

            };

        }


        const courseRef =
            doc(
                db,
                COURSES_COLLECTION,
                courseId
            );


        const snapshot =
            await getDoc(courseRef);


        if (!snapshot.exists()) {

            return {

                success: true,

                exists: false,

                course: null

            };

        }


        return {

            success: true,

            exists: true,

            course: {

                id: snapshot.id,

                ...snapshot.data()

            }

        };


    } catch (error) {

        console.error(
            "Firebase Courses: getCourse failed",
            error
        );


        return {

            success: false,

            course: null,

            message:
                error.message ||
                "Unable to load course."

        };

    }

};


/* ==========================================================
   GET COURSE BY SLUG
   ========================================================== */

QSA.Firebase.getCourseBySlug =
async function(slug) {

    try {

        const cleanSlug =
            String(slug || "")
                .trim()
                .toLowerCase();


        if (!cleanSlug) {

            return {

                success: false,

                course: null

            };

        }


        const coursesRef =
            collection(
                db,
                COURSES_COLLECTION
            );


        const q =
            query(
                coursesRef,
                where(
                    "slug",
                    "==",
                    cleanSlug
                )
            );


        const snapshot =
            await getDocs(q);


        if (snapshot.empty) {

            return {

                success: true,

                course: null

            };

        }


        const item =
            snapshot.docs[0];


        return {

            success: true,

            course: {

                id: item.id,

                ...item.data()

            }

        };


    } catch (error) {

        console.error(
            "Firebase Courses: getCourseBySlug failed",
            error
        );


        return {

            success: false,

            course: null,

            message:
                error.message

        };

    }

};


/* ==========================================================
   CREATE COURSE
   ========================================================== */

QSA.Firebase.createCourse =
async function(data = {}) {

    try {

        const course =
            normalizeCourse(data);


        if (!course.name) {

            return {

                success: false,

                message:
                    "Course name is required."

            };

        }


        const coursesRef =
            collection(
                db,
                COURSES_COLLECTION
            );


        const result =
            await addDoc(
                coursesRef,
                {

                    ...course,

                    createdAt:
                        serverTimestamp(),

                    updatedAt:
                        serverTimestamp()

                }
            );


        return {

            success: true,

            courseId:
                result.id

        };


    } catch (error) {

        console.error(
            "Firebase Courses: createCourse failed",
            error
        );


        return {

            success: false,

            message:
                error.message ||
                "Unable to create course."

        };

    }

};


/* ==========================================================
   UPDATE COURSE
   ========================================================== */

QSA.Firebase.updateCourse =
async function(courseId, data = {}) {

    try {

        if (!courseId) {

            return {

                success: false,

                message:
                    "Course ID is required."

            };

        }


        const courseRef =
            doc(
                db,
                COURSES_COLLECTION,
                courseId
            );


        const updates =
            normalizeCourse(data);


        updates.updatedAt =
            serverTimestamp();


        await updateDoc(
            courseRef,
            updates
        );


        return {

            success: true,

            message:
                "Course updated successfully."

        };


    } catch (error) {

        console.error(
            "Firebase Courses: updateCourse failed",
            error
        );


        return {

            success: false,

            message:
                error.message ||
                "Unable to update course."

        };

    }

};


/* ==========================================================
   ENROLL CURRENT USER
   ========================================================== */

QSA.Firebase.enroll =
async function(courseId) {

    try {

        const user =
            QSA.Firebase.auth?.currentUser;


        if (!user) {

            return {

                success: false,

                requiresLogin: true,

                message:
                    "Please login first."

            };

        }


        if (!courseId) {

            return {

                success: false,

                message:
                    "Course ID is required."

            };

        }


        /*
         * Verify course exists
         */

        const courseResult =
            await QSA.Firebase.getCourse(
                courseId
            );


        if (
            !courseResult.success ||
            !courseResult.course
        ) {

            return {

                success: false,

                message:
                    "Course not found."

            };

        }


        /*
         * One enrollment document
         * per student + course
         */

        const enrollmentId =
            `${user.uid}_${courseId}`;


        const enrollmentRef =
            doc(
                db,
                ENROLLMENTS_COLLECTION,
                enrollmentId
            );


        const existing =
            await getDoc(
                enrollmentRef
            );


        if (existing.exists()) {

            return {

                success: true,

                alreadyEnrolled: true,

                enrollmentId

            };

        }


        await setDoc(
            enrollmentRef,
            {

                studentId:
                    user.uid,

                studentEmail:
                    user.email || "",

                courseId,

                courseName:
                    courseResult.course.name,

                status:
                    "pending",

                enrolledAt:
                    serverTimestamp(),

                updatedAt:
                    serverTimestamp()

            }
        );


        return {

            success: true,

            alreadyEnrolled: false,

            enrollmentId

        };


    } catch (error) {

        console.error(
            "Firebase Courses: enrollment failed",
            error
        );


        return {

            success: false,

            message:
                error.message ||
                "Unable to enroll."

        };

    }

};


/* ==========================================================
   GET MY ENROLLMENTS
   ========================================================== */

QSA.Firebase.getMyEnrollments =
async function() {

    try {

        const user =
            QSA.Firebase.auth?.currentUser;


        if (!user) {

            return {

                success: false,

                enrollments: [],

                requiresLogin: true

            };

        }


        const enrollmentsRef =
            collection(
                db,
                ENROLLMENTS_COLLECTION
            );


        const q =
            query(
                enrollmentsRef,
                where(
                    "studentId",
                    "==",
                    user.uid
                )
            );


        const snapshot =
            await getDocs(q);


        const enrollments =
            snapshot.docs.map(item => ({

                id: item.id,

                ...item.data()

            }));


        return {

            success: true,

            enrollments

        };


    } catch (error) {

        console.error(
            "Firebase Courses: getMyEnrollments failed",
            error
        );


        return {

            success: false,

            enrollments: [],

            message:
                error.message ||
                "Unable to load enrollments."

        };

    }

};


/* ==========================================================
   CHECK ENROLLMENT
   ========================================================== */

QSA.Firebase.isEnrolled =
async function(courseId) {

    try {

        const user =
            QSA.Firebase.auth?.currentUser;


        if (!user || !courseId) {

            return false;

        }


        const enrollmentId =
            `${user.uid}_${courseId}`;


        const enrollmentRef =
            doc(
                db,
                ENROLLMENTS_COLLECTION,
                enrollmentId
            );


        const snapshot =
            await getDoc(
                enrollmentRef
            );


        return snapshot.exists();


    } catch (error) {

        console.error(
            "Firebase Courses: isEnrolled failed",
            error
        );


        return false;

    }

};


/* ==========================================================
   GET SINGLE ENROLLMENT
   ========================================================== */

QSA.Firebase.getEnrollment =
async function(courseId) {

    try {

        const user =
            QSA.Firebase.auth?.currentUser;


        if (!user || !courseId) {

            return {

                success: false,

                enrollment: null

            };

        }


        const enrollmentId =
            `${user.uid}_${courseId}`;


        const enrollmentRef =
            doc(
                db,
                ENROLLMENTS_COLLECTION,
                enrollmentId
            );


        const snapshot =
            await getDoc(
                enrollmentRef
            );


        if (!snapshot.exists()) {

            return {

                success: true,

                enrollment: null

            };

        }


        return {

            success: true,

            enrollment: {

                id: snapshot.id,

                ...snapshot.data()

            }

        };


    } catch (error) {

        console.error(
            "Firebase Courses: getEnrollment failed",
            error
        );


        return {

            success: false,

            enrollment: null,

            message:
                error.message

        };

    }

};


/* ==========================================================
   COURSE MODULE VERSION
   ========================================================== */

QSA.Firebase.coursesVersion =
    "2.0.0";


/* ==========================================================
   READY
   ========================================================== */

console.group(
    "%cQuantum Science Academy — Firebase Courses 2.0",
    "font-weight:bold;color:#2563eb;"
);

console.log("Course Listing: Ready");
console.log("Course Details: Ready");
console.log("Course Creation: Ready");
console.log("Course Updates: Ready");
console.log("Student Enrollment: Ready");
console.log("Enrollment Check: Ready");
console.log("My Enrollments: Ready");

console.groupEnd();


/* ==========================================================
   END PART 4
   ========================================================== */