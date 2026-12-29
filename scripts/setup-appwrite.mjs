// Sets up the Appwrite resources Startify needs and writes a .env file.
//
// It REUSES whatever already exists and only creates what is missing:
//   - database:    APPWRITE_DATABASE_ID if given, else "startify" / a database named
//                  "Startify" / your only database; a new one is created only if none exist
//   - collections: users, pitches, saves, messages. An existing collection is reused if
//                  its fields are compatible; otherwise "startify_<name>" is used instead
//                  (your existing collection is never modified)
//   - fields/indexes: only the missing ones are added
//   - bucket:      "media" is reused if it can hold our files, else "startify_media";
//                  APPWRITE_BUCKET_ID lets you point at any existing bucket
// Nothing is ever deleted. Permissions of existing resources are only changed when you
// pass --fix-permissions. Safe to run any number of times.
//
// Usage:
//   APPWRITE_ENDPOINT=... APPWRITE_PROJECT_ID=... APPWRITE_API_KEY=... \
//     node scripts/setup-appwrite.mjs --inspect      # read-only: shows the plan
//   ... node scripts/setup-appwrite.mjs              # apply it
//   optional: APPWRITE_DATABASE_ID=...  APPWRITE_BUCKET_ID=...  --fix-permissions
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const endpoint = (process.env.APPWRITE_ENDPOINT || "").replace(/\/$/, "");
const project = process.env.APPWRITE_PROJECT_ID;
const key = process.env.APPWRITE_API_KEY;
const INSPECT = process.argv.includes("--inspect");
const FIX_PERMISSIONS = process.argv.includes("--fix-permissions");

if (!endpoint || !project || !key) {
  console.error(
    "Set APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID and APPWRITE_API_KEY first (see README)."
  );
  process.exit(1);
}

const MAX_FILE_SIZE = 30_000_000; // Appwrite's self-hosted default limit
const EXTENSIONS = ["mp4", "mov", "webm", "jpg", "jpeg", "png", "gif", "webp"];
const usersOnly = ['read("users")', 'create("users")'];

// ---------------------------------------------------------------- what we need
const COLLECTIONS = [
  {
    id: "users",
    name: "Users",
    permissions: usersOnly,
    attributes: [
      { key: "accountId", required: true },
      { key: "name", required: true },
      { key: "email", required: true },
      { key: "username", required: true },
      { key: "role", required: true },
      { key: "imageUrl", size: 2000 },
      { key: "imageId" },
      { key: "bio", size: 2200 },
    ],
    indexes: ["accountId", "role"],
  },
  {
    // update("users") lets any signed-in user like a pitch; owners can delete their own
    id: "pitches",
    name: "Pitches",
    permissions: ['read("users")', 'create("users")', 'update("users")'],
    attributes: [
      { key: "creator", required: true },
      { key: "caption", size: 2200, required: true },
      { key: "videoUrl", size: 2000, required: true },
      { key: "videoId", required: true },
      { key: "location", size: 100, required: true },
      { key: "types", array: true },
      { key: "likes", array: true },
    ],
    indexes: ["creator"],
  },
  {
    id: "saves",
    name: "Saves",
    permissions: ['create("users")'],
    attributes: [
      { key: "user", required: true },
      { key: "pitch", required: true },
    ],
    indexes: ["user"],
  },
  {
    // read("users"): a browser client can't grant another user access to a document,
    // so any signed-in user can read; only the sender can edit/delete
    id: "messages",
    name: "Messages",
    permissions: ['read("users")', 'create("users")'],
    attributes: [
      { key: "conversationId", size: 100, required: true },
      { key: "senderId", required: true },
      { key: "receiverId", required: true },
      { key: "text", size: 2000, required: true },
    ],
    indexes: ["conversationId", "senderId", "receiverId"],
  },
];

const BUCKET = {
  id: "media",
  name: "Startify media",
  permissions: ['read("any")', 'create("users")'],
};

// ---------------------------------------------------------------- helpers
class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function api(method, path, body) {
  const res = await fetch(endpoint + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-Appwrite-Project": project,
      "X-Appwrite-Key": key,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    /* non-JSON error body */
  }
  if (!res.ok) {
    throw new ApiError(
      `${method} ${path} -> ${res.status}: ${data.message || text}`,
      res.status
    );
  }
  return data;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const same = (a, b) =>
  JSON.stringify([...(a || [])].sort()) === JSON.stringify([...(b || [])].sort());
const warnings = [];
const warn = (msg) => {
  warnings.push(msg);
  console.log(`  ! ${msg}`);
};
// run a write operation, or just describe it in --inspect mode
async function act(description, fn) {
  if (INSPECT) {
    console.log(`  (would) ${description}`);
    return undefined;
  }
  const result = await fn();
  console.log(`  + ${description}`);
  return result;
}

// Appwrite (1.x and newer, incl. Cloud) wants every query as a JSON string,
// e.g. {"method":"limit","values":[100]}. The old "limit(100)" text form is rejected.
const query = (method, ...values) => JSON.stringify({ method, values });

async function listAll(path, field) {
  const out = [];
  for (let offset = 0; ; offset += 100) {
    const params = new URLSearchParams();
    params.append("queries[]", query("limit", 100));
    params.append("queries[]", query("offset", offset));
    const r = await api("GET", `${path}?${params}`);
    out.push(...r[field]);
    if (r[field].length < 100) return out;
  }
}

// ---------------------------------------------------------------- database
async function resolveDatabase() {
  console.log("\nDatabase");
  const dbs = await listAll("/databases", "databases");
  console.log(
    `  found ${dbs.length}: ${dbs.map((d) => `${d.name} (${d.$id})`).join(", ") || "none"}`
  );

  const wanted = process.env.APPWRITE_DATABASE_ID;
  let db;
  if (wanted) {
    db = dbs.find((d) => d.$id === wanted);
    if (!db) throw new Error(`APPWRITE_DATABASE_ID=${wanted} does not exist in this project.`);
  } else {
    db =
      dbs.find((d) => d.$id === "startify") ||
      dbs.find((d) => d.name.toLowerCase() === "startify") ||
      (dbs.length === 1 ? dbs[0] : undefined);
    if (!db && dbs.length > 1) {
      throw new Error(
        "Several databases exist and none is named Startify. Re-run with " +
          "APPWRITE_DATABASE_ID=<one of the ids above> to choose which one to use."
      );
    }
  }

  if (db) {
    console.log(`  = reusing database "${db.name}" (${db.$id}); nothing is created or changed`);
    return db.$id;
  }

  try {
    const id = await act('create database "Startify"', async () => {
      const created = await api("POST", "/databases", { databaseId: "startify", name: "Startify" });
      return created.$id;
    });
    return id || "startify";
  } catch (e) {
    if (e.status === 403) {
      throw new Error(
        `${e.message}\nYour plan's database limit is reached but no database could be chosen automatically. ` +
          "Re-run with APPWRITE_DATABASE_ID=<an existing database id> to use that database."
      );
    }
    throw e;
  }
}

// ---------------------------------------------------------------- collections
// Returns a list of reasons this existing collection can't be used as-is (empty = compatible)
function collectionProblems(col, spec) {
  const problems = [];
  const have = new Map((col.attributes || []).map((a) => [a.key, a]));
  for (const want of spec.attributes) {
    const a = have.get(want.key);
    if (!a) continue;
    if (a.type !== "string") problems.push(`"${want.key}" is a ${a.type}, needs string`);
    else if (!!a.array !== !!want.array) problems.push(`"${want.key}" array mismatch`);
    else if (a.size < (want.size ?? 255)) problems.push(`"${want.key}" size ${a.size} is too small`);
    if (a.status === "failed") problems.push(`"${want.key}" is in a failed state`);
  }
  const wantedKeys = new Set(spec.attributes.map((a) => a.key));
  for (const a of col.attributes || []) {
    if (!wantedKeys.has(a.key) && a.required) {
      problems.push(`has its own required field "${a.key}" which Startify can't fill`);
    }
  }
  return problems;
}

async function ensureCollection(dbId, existing, spec) {
  console.log(`\nCollection "${spec.id}"`);
  const candidates = [spec.id, `startify_${spec.id}`];
  let col;
  let id;

  for (const cid of candidates) {
    const found = existing.find((c) => c.$id === cid);
    if (!found) {
      id = cid;
      break;
    }
    const problems = collectionProblems(found, spec);
    if (problems.length === 0) {
      col = found;
      id = cid;
      break;
    }
    console.log(
      `  - "${cid}" exists but isn't compatible (${problems.join("; ")}); leaving it untouched`
    );
  }
  if (!id) {
    throw new Error(`Both "${candidates[0]}" and "${candidates[1]}" exist and are incompatible.`);
  }

  const path = `/databases/${dbId}/collections/${id}`;

  if (!col) {
    await act(`create collection "${id}"`, () =>
      api("POST", `/databases/${dbId}/collections`, {
        collectionId: id,
        name: spec.id === id ? spec.name : `Startify ${spec.name}`,
        permissions: spec.permissions,
        documentSecurity: true,
      })
    );
    col = { attributes: [], indexes: [], $permissions: spec.permissions, documentSecurity: true };
  } else {
    console.log(`  = reusing existing collection "${id}"`);
    const permsOk = same(col.$permissions, spec.permissions) && col.documentSecurity === true;
    if (!permsOk) {
      if (FIX_PERMISSIONS) {
        await act(`update permissions of "${id}"`, () =>
          api("PUT", path, {
            name: col.name,
            permissions: spec.permissions,
            documentSecurity: true,
            enabled: col.enabled ?? true,
          })
        );
      } else {
        warn(
          `"${id}" permissions are [${(col.$permissions || []).join(", ")}], ` +
            `Startify needs [${spec.permissions.join(", ")}] with document security on. ` +
            `Re-run with --fix-permissions to apply (or change them in the console).`
        );
      }
    }
  }

  // missing attributes only
  const haveKeys = new Set(col.attributes.map((a) => a.key));
  let added = 0;
  for (const a of spec.attributes) {
    if (haveKeys.has(a.key)) continue;
    added++;
    await act(`add field ${id}.${a.key}`, () =>
      api("POST", `${path}/attributes/string`, {
        key: a.key,
        size: a.size ?? 255,
        required: !!a.required,
        array: !!a.array,
        ...(a.required || a.array ? {} : { default: a.default ?? "" }),
      })
    );
  }
  if (added === 0) console.log("  = all fields already present");

  // indexes can only be created once their attributes are "available"
  if (!INSPECT && added > 0) {
    let ready = false;
    for (let i = 0; i < 90 && !ready; i++) {
      const list = (await api("GET", `${path}/attributes`)).attributes;
      const failed = list.find((x) => x.status === "failed");
      if (failed) throw new Error(`Field ${id}.${failed.key} failed to build: ${failed.error || ""}`);
      ready = list.every((x) => x.status === "available");
      if (!ready) await sleep(1000);
    }
    if (!ready) throw new Error(`Fields of "${id}" did not become available in time.`);
  }

  // missing indexes only: an existing index that starts with the attribute is good enough
  let addedIdx = 0;
  for (const attr of spec.indexes) {
    const covered = (col.indexes || []).some((ix) => ix.attributes?.[0] === attr);
    if (covered) continue;
    addedIdx++;
    await act(`add index ${id}.${attr}`, () =>
      api("POST", `${path}/indexes`, {
        key: `idx_${attr}`,
        type: "key",
        attributes: [attr],
      })
    );
  }
  if (addedIdx === 0) console.log("  = all indexes already present");

  return id;
}

// ---------------------------------------------------------------- bucket
function bucketProblems(b) {
  const problems = [];
  const ext = b.allowedFileExtensions || [];
  const missing = EXTENSIONS.filter((e) => ext.length > 0 && !ext.includes(e));
  if (missing.length) problems.push(`doesn't allow file types: ${missing.join(", ")}`);
  if (b.maximumFileSize < MAX_FILE_SIZE) {
    problems.push(`max file size is ${b.maximumFileSize} bytes (need ${MAX_FILE_SIZE})`);
  }
  return problems;
}

async function ensureBucket() {
  console.log("\nStorage bucket");
  const buckets = await listAll("/storage/buckets", "buckets");
  console.log(
    `  found ${buckets.length}: ${buckets.map((b) => `${b.name} (${b.$id})`).join(", ") || "none"}`
  );

  let bucket;
  let id;
  const forced = process.env.APPWRITE_BUCKET_ID;

  if (forced) {
    bucket = buckets.find((b) => b.$id === forced);
    if (!bucket) throw new Error(`APPWRITE_BUCKET_ID=${forced} does not exist in this project.`);
    id = forced;
    for (const p of bucketProblems(bucket)) warn(`bucket "${id}" ${p}`);
  } else {
    for (const cid of [BUCKET.id, `startify_${BUCKET.id}`]) {
      const found = buckets.find((b) => b.$id === cid);
      if (!found) {
        id = cid;
        break;
      }
      const problems = bucketProblems(found);
      if (problems.length === 0) {
        bucket = found;
        id = cid;
        break;
      }
      console.log(`  - "${cid}" exists but ${problems.join("; ")}; leaving it untouched`);
    }
    if (!id) throw new Error('Buckets "media" and "startify_media" both exist and are unsuitable.');
  }

  if (!bucket) {
    try {
      await act(`create bucket "${id}"`, () =>
        api("POST", "/storage/buckets", {
          bucketId: id,
          name: BUCKET.name,
          permissions: BUCKET.permissions,
          fileSecurity: true,
          maximumFileSize: MAX_FILE_SIZE,
          allowedFileExtensions: EXTENSIONS,
        })
      );
    } catch (e) {
      if (e.status === 403) {
        throw new Error(
          `${e.message}\nBucket limit reached. Re-run with APPWRITE_BUCKET_ID=<an existing bucket id> to reuse one.`
        );
      }
      throw e;
    }
    return id;
  }

  console.log(`  = reusing existing bucket "${id}"`);
  const permsOk = same(bucket.$permissions, BUCKET.permissions) && bucket.fileSecurity === true;
  if (!permsOk) {
    if (FIX_PERMISSIONS) {
      await act(`update permissions of bucket "${id}"`, () =>
        api("PUT", `/storage/buckets/${id}`, {
          name: bucket.name,
          permissions: BUCKET.permissions,
          fileSecurity: true,
          maximumFileSize: bucket.maximumFileSize,
          allowedFileExtensions: bucket.allowedFileExtensions,
          enabled: bucket.enabled ?? true,
        })
      );
    } else {
      warn(
        `bucket "${id}" permissions are [${(bucket.$permissions || []).join(", ")}], ` +
          `Startify needs [${BUCKET.permissions.join(", ")}] with file security on ` +
          `(public read is what lets <video> play). Re-run with --fix-permissions to apply.`
      );
    }
  }
  return id;
}

// ---------------------------------------------------------------- main
async function main() {
  console.log(INSPECT ? "INSPECT MODE: read-only, nothing will be changed" : "Applying setup");
  console.log(`Project ${project} @ ${endpoint}`);

  const dbId = await resolveDatabase();

  const existing =
    INSPECT && !(await api("GET", `/databases/${dbId}`).catch(() => null))
      ? []
      : await listAll(`/databases/${dbId}/collections`, "collections");
  console.log(
    `\nExisting collections: ${existing.map((c) => `${c.name} (${c.$id})`).join(", ") || "none"}`
  );

  const ids = {};
  for (const spec of COLLECTIONS) ids[spec.id] = await ensureCollection(dbId, existing, spec);
  const bucketId = await ensureBucket();

  if (warnings.length) {
    console.log(`\n${warnings.length} warning(s) above need your attention.`);
  }

  if (INSPECT) {
    console.log("\nNothing was changed. Run again without --inspect to apply the lines marked (would).");
    return;
  }

  const env = `VITE_APPWRITE_URL=${endpoint}
VITE_APPWRITE_PROJECT_ID=${project}
VITE_APPWRITE_DATABASE_ID=${dbId}
VITE_APPWRITE_STORAGE_ID=${bucketId}
VITE_APPWRITE_USER_COLLECTION_ID=${ids.users}
VITE_APPWRITE_PITCH_COLLECTION_ID=${ids.pitches}
VITE_APPWRITE_SAVED_COLLECTION_ID=${ids.saves}
VITE_APPWRITE_MESSAGE_COLLECTION_ID=${ids.messages}
`;
  const envUrl = new URL("../.env", import.meta.url);
  if (existsSync(envUrl) && readFileSync(envUrl, "utf8") !== env) {
    writeFileSync(new URL("../.env.bak", import.meta.url), readFileSync(envUrl));
    console.log("\n(previous .env saved as .env.bak)");
  }
  writeFileSync(envUrl, env);
  console.log("\nDone. Wrote .env. Now run: npm run dev");
}

main().catch((e) => {
  console.error("\nSetup failed:", e.message);
  process.exit(1);
});
