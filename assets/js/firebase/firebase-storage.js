/* ==========================================================
   QUANTUM SCIENCE ACADEMY
   FIREBASE STORAGE MODULE
   ========================================================== */

import {
    ref,
    uploadBytes,
    uploadBytesResumable,
    getDownloadURL,
    deleteObject
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-storage.js";

if (!window.QSA?.Firebase?.storage) {
    throw new Error("Firebase Core must load before Firebase Storage.");
}

const storage = QSA.Firebase.storage;

QSA.Firebase.uploadFile = async function(file, path, metadata = {}) {
    try {
        if (!(file instanceof Blob)) throw new Error("A valid file is required.");
        if (!path || typeof path !== "string") throw new Error("A storage path is required.");
        const fileRef = ref(storage, path);
        const snapshot = await uploadBytes(fileRef, file, metadata);
        const url = await getDownloadURL(snapshot.ref);
        return { success: true, url, path: snapshot.ref.fullPath, metadata: snapshot.metadata };
    } catch (error) {
        console.error("Firebase Storage upload failed:", error);
        return { success: false, message: error.message || "File upload failed.", code: error.code || "unknown" };
    }
};

QSA.Firebase.uploadFileWithProgress = function(file, path, onProgress = () => {}, metadata = {}) {
    if (!(file instanceof Blob) || !path) throw new Error("A valid file and storage path are required.");
    const task = uploadBytesResumable(ref(storage, path), file, metadata);
    return new Promise(resolve => {
        task.on("state_changed", snapshot => {
            const progress = snapshot.totalBytes ? (snapshot.bytesTransferred / snapshot.totalBytes) * 100 : 0;
            try { onProgress(progress, snapshot); } catch (error) { console.warn("Upload progress callback failed:", error); }
        }, error => resolve({ success: false, message: error.message, code: error.code }), async () => {
            try {
                const url = await getDownloadURL(task.snapshot.ref);
                resolve({ success: true, url, path: task.snapshot.ref.fullPath });
            } catch (error) {
                resolve({ success: false, message: error.message, code: error.code });
            }
        });
    });
};

QSA.Firebase.getFileURL = async function(path) {
    try { return { success: true, url: await getDownloadURL(ref(storage, path)) }; }
    catch (error) { return { success: false, message: error.message || "File not found.", code: error.code || "unknown" }; }
};

QSA.Firebase.deleteFile = async function(path) {
    try { await deleteObject(ref(storage, path)); return { success: true }; }
    catch (error) { return { success: false, message: error.message || "File could not be deleted.", code: error.code || "unknown" }; }
};

QSA.Firebase.storageVersion = "2.0.0";
