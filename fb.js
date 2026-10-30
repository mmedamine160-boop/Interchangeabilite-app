// Pont Firebase : en mode normal, on utilise Firebase tel quel.
// En mode essai gratuit (window.__DECAPUS_TRIAL__), tout est stocké localement sur l'appareil
// de l'essayeur : AUCUNE lecture ni écriture dans la base Firebase réelle.
import * as FS from "firebase/firestore";
import * as AU from "firebase/auth";
import { db, auth } from "./firebase";

export { db, auth };

const isTrial = () => typeof window !== "undefined" && window.__DECAPUS_TRIAL__ === true;
const KEY = "decapus-inter-trial-data";
const readAll = () => {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; }
};
const snapOf = (path) => {
  const d = readAll()[path];
  return {
    exists: () => d !== undefined,
    data: () => (d === undefined ? undefined : JSON.parse(JSON.stringify(d))),
  };
};
const subs = {};
const authCbs = new Set();
const trialUser = () => ({ uid: "trial", email: "essai@decapus.local" });

export const doc = (...a) => (isTrial() ? { path: a.slice(1).join("/") } : FS.doc(...a));

export const getDoc = (ref) => (isTrial() ? Promise.resolve(snapOf(ref.path)) : FS.getDoc(ref));

export const setDoc = (ref, data, opts) => {
  if (!isTrial()) return FS.setDoc(ref, data, opts);
  const all = readAll();
  all[ref.path] = opts && opts.merge ? { ...(all[ref.path] || {}), ...data } : data;
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch (e) {
    return Promise.reject(e);
  }
  (subs[ref.path] || []).forEach((cb) => setTimeout(() => cb(snapOf(ref.path)), 0));
  return Promise.resolve();
};

export const onSnapshot = (ref, ok, err) => {
  if (!isTrial()) return FS.onSnapshot(ref, ok, err);
  const list = (subs[ref.path] = subs[ref.path] || []);
  list.push(ok);
  setTimeout(() => ok(snapOf(ref.path)), 0);
  return () => {
    const i = list.indexOf(ok);
    if (i >= 0) list.splice(i, 1);
  };
};

export const onAuthStateChanged = (a, cb) => {
  if (!isTrial()) return AU.onAuthStateChanged(a, cb);
  authCbs.add(cb);
  setTimeout(() => cb(trialUser()), 0);
  return () => authCbs.delete(cb);
};

// En essai, « Déconnexion » relance simplement la session d'essai (pas de comptes).
export const signOut = (a) => {
  if (!isTrial()) return AU.signOut(a);
  setTimeout(() => authCbs.forEach((cb) => cb(trialUser())), 0);
  return Promise.resolve();
};

export const signInWithEmailAndPassword = (a, e, p) =>
  isTrial() ? Promise.reject({ code: "auth/trial" }) : AU.signInWithEmailAndPassword(a, e, p);
