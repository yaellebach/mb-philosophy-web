// Coffre : clé tirée du mot de passe (PBKDF2, puis AES-GCM). Elle est gardée sur l’appareil sous une forme non exportable.
// Une seule propriété globale : la page d’accès peut laisser sa place à l’application sans conflit de noms.
self.MBCoffre = (() => {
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
return {vault, derive, unseal, valid, files: {"index.html": "362b45ba5b2bbf7e44fa.bin", "textes-1.js": "a2b072a3291349348d79.bin", "textes-2.js": "90adca1d798af227f32e.bin", "textes-3.js": "abc7607a7b89212a8a8a.bin", "textes-4.js": "8f96cc1236c937db07ca.bin", "textes-5.js": "afc73f8e6c1a96b19fc9.bin", "moteur-echecs.js": "58c21152e160baa1a40c.bin"}, sizes: {"index.html": 13898498, "textes-1.js": 6654127, "textes-2.js": 6784326, "textes-3.js": 6790228, "textes-4.js": 6555038, "textes-5.js": 1708939, "moteur-echecs.js": 1453942}};
})();
