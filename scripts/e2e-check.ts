/* eslint-disable @typescript-eslint/no-explicit-any */
// Backend smoke test: exercises the real API layer against the Appwrite in .env.
// Run with:  npx vite-node scripts/e2e-check.ts
import { readFileSync } from "node:fs";

// minimal browser shims so the Appwrite web SDK can keep its session
const NativeFormData = globalThis.FormData; // the SDK replaces the global one
const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};
(globalThis as any).window = globalThis;

const api = await import("../src/lib/appwrite/api");
const { storage, appwriteConfig } = await import("../src/lib/appwrite/config");

// The SDK's Node build can't upload File objects, so do the upload with fetch.
// (In the browser the SDK's own createFile is used.)
(storage as any).createFile = async (bucketId: string, fileId: string, f: File) => {
  const id = fileId === "unique()" ? Math.random().toString(16).slice(2, 22) : fileId;
  const form = new NativeFormData();
  form.append("fileId", id);
  form.append("file", f, f.name);
  const res = await fetch(`${appwriteConfig.url}/storage/buckets/${bucketId}/files`, {
    method: "POST",
    headers: {
      "X-Appwrite-Project": appwriteConfig.projectId,
      "X-Fallback-Cookies": store.get("cookieFallback") ?? "",
    },
    body: form,
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.message);
  return body;
};

let failures = 0;
const check = (name: string, ok: boolean, extra?: unknown) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`, ok ? "" : extra ?? "");
  if (!ok) failures++;
};
const expectFail = async (name: string, fn: () => Promise<unknown>) => {
  try {
    await fn();
    check(name, false, "expected an error but call succeeded");
  } catch {
    check(name, true);
  }
};

// each "browser session" is just the saved cookieFallback value
const sessions: Record<string, string> = {};
const switchTo = (who: string) => {
  if (sessions[who]) store.set("cookieFallback", sessions[who]);
  else store.delete("cookieFallback");
};
const saveSession = (who: string) => {
  sessions[who] = store.get("cookieFallback") ?? "";
};

const run = Date.now();
const mk = (role: "founder" | "investor", n: string) => ({
  name: `${n} Test`,
  username: n,
  email: `${n}${run}@example.com`,
  password: "password1234",
  role,
});

const founderIn = mk("founder", "fnd");
const investorIn = mk("investor", "inv");
const outsiderIn = mk("investor", "out");

// ---------- signup / login / persistence
for (const [who, u] of [
  ["founder", founderIn],
  ["investor", investorIn],
  ["outsider", outsiderIn],
] as const) {
  store.delete("cookieFallback");
  const doc = await api.createUserAccount(u);
  check(`signup ${who} creates profile with role`, doc.role === u.role);
  saveSession(who);
}

switchTo("founder");
const founder = await api.getCurrentUser();
check("getCurrentUser (session restored) returns founder", founder?.role === "founder");

await expectFail("wrong password rejected", () =>
  api.signInAccount({ email: founderIn.email, password: "nope-nope-nope" })
);
store.delete("cookieFallback");
check("signed-out getCurrentUser is null", (await api.getCurrentUser()) === null);
await api.signInAccount({ email: founderIn.email, password: founderIn.password });
saveSession("founder");
check("login again works", (await api.getCurrentUser())?.$id === founder!.$id);

switchTo("investor");
const investor = (await api.getCurrentUser())!;
switchTo("outsider");
const outsider = (await api.getCurrentUser())!;

// ---------- founder: profile + pitch
switchTo("founder");
const upd = await api.updateUser({
  userId: founder!.$id,
  name: "Founder Renamed",
  bio: "We build things",
  imageId: "",
  imageUrl: founder!.imageUrl,
  file: [],
});
check("founder updates profile (name, bio)", upd.bio === "We build things");

const mp4 = readFileSync("public/assets/images/WhatsApp Video 2024-04-21 at 12.16.51 PM (1).mp4");
const file = new File([mp4], "pitch.mp4", { type: "video/mp4" });
const pitch = await api.createPitch({
  userId: founder!.$id,
  caption: "AI for farmers",
  file: [file],
  location: "Pune",
  types: "AgriTech, AI",
});
check("founder creates pitch with video", !!pitch.videoUrl && pitch.types.length === 2);

const vres = await fetch(pitch.videoUrl, { headers: { Range: "bytes=0-99" } });
check("video URL is publicly viewable", vres.ok || vres.status === 206, vres.status);

const mine = await api.getUserPitches(founder!.$id);
check("founder sees own pitch with creator joined", mine.documents[0]?.creator?.name === "Founder Renamed");

const edited = await api.updatePitch({
  pitchId: pitch.$id,
  caption: "AI for farmers v2",
  videoId: pitch.videoId,
  videoUrl: pitch.videoUrl,
  file: [],
  location: "Mumbai",
  types: "AgriTech",
});
check("founder edits pitch", edited.caption === "AI for farmers v2" && edited.location === "Mumbai");

// ---------- investor: browse, save, like, message
switchTo("investor");
const feed = await api.getRecentPitches();
const seen = feed.documents.find((p) => p.$id === pitch.$id);
check("investor sees pitch in feed with creator", seen?.creator?.$id === founder!.$id);
const one = await api.getPitchById(pitch.$id);
check("investor opens pitch details", one.caption === "AI for farmers v2");

const investorsList = await api.getUsers("investor");
check("investor list only has investors", investorsList.documents.every((u) => u.role === "investor") && investorsList.total >= 2);

const save = await api.savePitch(pitch.$id, investor.$id);
check("investor saves pitch", !!save.$id);
check("saved list contains pitch", (await api.getSavedPitches(investor.$id)).some((p) => p.$id === pitch.$id));
await api.likePitch(pitch.$id, [investor.$id]);
check("investor likes pitch", (await api.getPitchById(pitch.$id)).likes.includes(investor.$id));

await expectFail("investor cannot delete founder's pitch", () => api.deletePitch(pitch.$id, pitch.videoId));
await expectFail("investor cannot edit founder's profile", () =>
  api.updateUser({ userId: founder!.$id, name: "hacked", bio: "", imageId: "", imageUrl: "", file: [] })
);

await api.sendMessage({ senderId: investor.$id, receiverId: founder!.$id, text: "Interested! Tell me more." });
check("investor sends message", (await api.getConversation(investor.$id, founder!.$id)).length === 1);

// ---------- founder: receives + replies
switchTo("founder");
const inbox = await api.getInbox(founder!.$id);
check("founder inbox shows investor conversation", inbox.length === 1 && inbox[0].user?.$id === investor.$id);
check("founder can read message", (await api.getConversation(founder!.$id, investor.$id))[0]?.text.startsWith("Interested"));
await api.sendMessage({ senderId: founder!.$id, receiverId: investor.$id, text: "Sure, let's talk." });
check("founder replied", (await api.getConversation(founder!.$id, investor.$id)).length === 2);

// ---------- scoping
switchTo("outsider");
check("outsider inbox (UI view) is empty", (await api.getInbox(outsider.$id)).length === 0);
check("outsider cannot see investor's saves", (await api.getUserSaves(investor.$id)).length === 0);
const theirMsgs = await api.getConversation(investor.$id, founder!.$id);
await expectFail("outsider cannot delete someone else's message", async () => {
  const { databases } = await import("../src/lib/appwrite/config");
  const { appwriteConfig: c } = await import("../src/lib/appwrite/config");
  await databases.deleteDocument(c.databaseId, c.messageCollectionId, theirMsgs[0].$id);
});

// ---------- unsave, delete
switchTo("investor");
await api.deleteSavedPitch(save.$id);
check("unsave works", (await api.getSavedPitches(investor.$id)).length === 0);

switchTo("founder");
await api.deletePitch(pitch.$id, pitch.videoId);
check("founder deletes pitch", (await api.getUserPitches(founder!.$id)).documents.length === 0);
const gone = await fetch(pitch.videoUrl);
check("video file deleted from storage", gone.status === 404, gone.status);

console.log(failures === 0 ? "\nALL PASSED" : `\n${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
