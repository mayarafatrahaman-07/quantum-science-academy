/* ==========================================================
   QUANTUM SCIENCE ACADEMY
   FIREBASE TESTS / ASSESSMENTS MODULE
   ========================================================== */

import {
    collection,
    doc,
    getDoc,
    getDocs,
    addDoc,
    setDoc,
    query,
    where,
    orderBy,
    limit,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";

if (!window.QSA?.Firebase?.db) {
    throw new Error("Firebase Core must load before Firebase Tests.");
}

const db = QSA.Firebase.db;
const TESTS_COLLECTION = "tests";
const RESULTS_COLLECTION = "testResults";

QSA.Firebase.getTests = async function(filters = {}) {
    try {
        const constraints = [];
        if (filters.course) constraints.push(where("course", "==", String(filters.course)));
        if (filters.className) constraints.push(where("className", "==", String(filters.className)));
        if (filters.type) constraints.push(where("type", "==", String(filters.type)));
        constraints.push(orderBy("createdAt", "desc"));
        if (Number.isInteger(filters.limit) && filters.limit > 0) constraints.push(limit(Math.min(filters.limit, 100)));
        const snapshot = await getDocs(query(collection(db, TESTS_COLLECTION), ...constraints));
        return { success: true, tests: snapshot.docs.map(item => ({ id: item.id, ...item.data() })) };
    } catch (error) {
        console.error("Firebase getTests failed:", error);
        return { success: false, tests: [], message: error.message || "Unable to load tests.", code: error.code || "unknown" };
    }
};

QSA.Firebase.getTest = async function(testId) {
    try {
        if (!testId) throw new Error("Test ID is required.");
        const snapshot = await getDoc(doc(db, TESTS_COLLECTION, String(testId)));
        if (!snapshot.exists()) return { success: false, test: null, message: "Test not found." };
        return { success: true, test: { id: snapshot.id, ...snapshot.data() } };
    } catch (error) {
        return { success: false, test: null, message: error.message || "Unable to load test.", code: error.code || "unknown" };
    }
};

QSA.Firebase.createTest = async function(data = {}) {
    try {
        const title = String(data.title || "").trim();
        if (!title) throw new Error("Test title is required.");
        const payload = {
            title,
            description: String(data.description || "").trim(),
            course: String(data.course || "").trim(),
            className: String(data.className || "").trim(),
            type: String(data.type || "chapter").trim(),
            durationMinutes: Math.max(1, Number(data.durationMinutes) || 60),
            totalMarks: Math.max(0, Number(data.totalMarks) || 0),
            questions: Array.isArray(data.questions) ? data.questions : [],
            published: Boolean(data.published),
            createdAt: serverTimestamp()
        };
        const created = await addDoc(collection(db, TESTS_COLLECTION), payload);
        return { success: true, id: created.id };
    } catch (error) {
        return { success: false, message: error.message || "Unable to create test.", code: error.code || "unknown" };
    }
};

QSA.Firebase.submitTestResult = async function(data = {}) {
    try {
        const user = QSA.Firebase.auth?.currentUser;
        const testId = String(data.testId || "").trim();
        if (!user) throw new Error("Please sign in before submitting a test.");
        if (!testId) throw new Error("Test ID is required.");
        const result = await addDoc(collection(db, RESULTS_COLLECTION), {
            testId,
            studentId: user.uid,
            studentEmail: user.email || "",
            answers: data.answers && typeof data.answers === "object" ? data.answers : {},
            score: Number.isFinite(Number(data.score)) ? Number(data.score) : 0,
            totalMarks: Number.isFinite(Number(data.totalMarks)) ? Number(data.totalMarks) : 0,
            submittedAt: serverTimestamp()
        });
        return { success: true, resultId: result.id };
    } catch (error) {
        return { success: false, message: error.message || "Unable to submit test result.", code: error.code || "unknown" };
    }
};

QSA.Firebase.getMyTestResults = async function() {
    try {
        const user = QSA.Firebase.auth?.currentUser;
        if (!user) throw new Error("Please sign in to view your results.");
        const snapshot = await getDocs(query(collection(db, RESULTS_COLLECTION), where("studentId", "==", user.uid), orderBy("submittedAt", "desc")));
        return { success: true, results: snapshot.docs.map(item => ({ id: item.id, ...item.data() })) };
    } catch (error) {
        return { success: false, results: [], message: error.message || "Unable to load results.", code: error.code || "unknown" };
    }
};

QSA.Firebase.testsVersion = "2.0.0";
