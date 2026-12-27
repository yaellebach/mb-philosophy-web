// Coffre : clé tirée du mot de passe (PBKDF2, puis AES-GCM). Elle est gardée sur l’appareil sous une forme non exportable.
const SALT = "O75HYi/3unDUFUZQhUMr8w==", TEST = "Wa9S7CLtS5rzfYVTL/HYD1IZEWlAboybakAsG2G4olxl1U3L9FGtJVU=", ROUNDS = 600000;
const bytes = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
function vault(mode, action) {
  return new Promise((done, fail) => {
    const open = indexedDB.open("mb-coffre", 1); open.onupgradeneeded = () => open.result.createObjectStore("coffre"); open.onerror = () => fail(open.error);
    open.onsuccess = () => { const t = open.result.transaction("coffre", mode), r = action(t.objectStore("coffre")); t.oncomplete = () => { open.result.close(); done(r.result); }; t.onerror = () => fail(t.error); };
  });
}
async function derive(password) {
  const clean = password.normalize("NFC").toLowerCase().replace(/[\s-]+/g, "");
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(clean), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({name: "PBKDF2", hash: "SHA-256", salt: bytes(SALT), iterations: ROUNDS}, base, {name: "AES-GCM", length: 256}, false, ["decrypt"]);
}
const unseal = (key, data) => crypto.subtle.decrypt({name: "AES-GCM", iv: data.subarray(0, 12)}, key, data.subarray(12));
const valid = key => unseal(key, bytes(TEST)).then(() => true, () => false);
