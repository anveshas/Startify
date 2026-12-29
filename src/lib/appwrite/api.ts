import { ID, Models, Query } from "appwrite";

import { appwriteConfig, account, databases, storage, avatars } from "./config";
import {
  IUpdatePitch,
  INewUser,
  IUpdateUser,
  INewPitch,
  INewMessage,
  Role as UserRole,
} from "@/types";

const { databaseId } = appwriteConfig;

// ============================================================
// HELPERS
// ============================================================

// Upload a file and return its id + a URL that can be used in <img>/<video>
async function uploadAndGetUrl(file: File) {
  const uploaded = await storage.createFile(
    appwriteConfig.storageId,
    ID.unique(),
    file
  );
  const url = storage.getFileView(appwriteConfig.storageId, uploaded.$id);
  return { id: uploaded.$id, url: url.toString() };
}

export async function deleteFile(fileId: string) {
  try {
    await storage.deleteFile(appwriteConfig.storageId, fileId);
  } catch (error) {
    console.log(error);
  }
}

// Pitches store only the creator's id. Swap it for the creator's user document.
async function withCreators(
  pitches: Models.Document[]
): Promise<Models.Document[]> {
  const ids = [...new Set(pitches.map((p) => p.creator as string))].filter(
    Boolean
  );
  if (ids.length === 0) return pitches;

  const users = await databases.listDocuments(
    databaseId,
    appwriteConfig.userCollectionId,
    [Query.equal("$id", ids), Query.limit(100)]
  );
  const byId = new Map(users.documents.map((u) => [u.$id, u]));

  return pitches.map(
    (p) => ({ ...p, creator: byId.get(p.creator) ?? null } as Models.Document)
  );
}

const parseTypes = (types?: string) =>
  (types || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

// ============================================================
// AUTH
// ============================================================

// ============================== SIGN UP
export async function createUserAccount(user: INewUser) {
  const newAccount = await account.create(
    ID.unique(),
    user.email,
    user.password,
    user.name
  );

  // The profile document can only be written once we have a session
  await account.createEmailSession(user.email, user.password);

  return await databases.createDocument(
    databaseId,
    appwriteConfig.userCollectionId,
    ID.unique(),
    {
      accountId: newAccount.$id,
      name: newAccount.name,
      email: newAccount.email,
      username: user.username,
      role: user.role,
      bio: "",
      imageUrl: avatars.getInitials(user.name).toString(),
    }
  );
}

// ============================== SIGN IN
export async function signInAccount(user: { email: string; password: string }) {
  return await account.createEmailSession(user.email, user.password);
}

// ============================== GET CURRENT USER (profile document)
export async function getCurrentUser() {
  try {
    const currentAccount = await account.get();

    const result = await databases.listDocuments(
      databaseId,
      appwriteConfig.userCollectionId,
      [Query.equal("accountId", currentAccount.$id)]
    );

    return result.documents[0] ?? null;
  } catch (error) {
    // Not logged in
    return null;
  }
}

// ============================== SIGN OUT
export async function signOutAccount() {
  return await account.deleteSession("current");
}

// ============================================================
// PITCHES
// ============================================================

// ============================== CREATE PITCH
export async function createPitch(pitch: INewPitch) {
  if (!pitch.file || pitch.file.length === 0) {
    throw new Error("Please add a pitch video");
  }

  const video = await uploadAndGetUrl(pitch.file[0]);

  try {
    const newPitch = await databases.createDocument(
      databaseId,
      appwriteConfig.pitchCollectionId,
      ID.unique(),
      {
        creator: pitch.userId,
        caption: pitch.caption,
        videoUrl: video.url,
        videoId: video.id,
        location: pitch.location,
        types: parseTypes(pitch.types),
        likes: [],
      }
    );
    return newPitch;
  } catch (error) {
    await deleteFile(video.id);
    throw error;
  }
}

// ============================== GET RECENT PITCHES (also used for search/filter)
export async function getRecentPitches() {
  const pitches = await databases.listDocuments(
    databaseId,
    appwriteConfig.pitchCollectionId,
    [Query.orderDesc("$createdAt"), Query.limit(100)]
  );

  return { ...pitches, documents: await withCreators(pitches.documents) };
}

// ============================== GET PITCH BY ID
export async function getPitchById(pitchId: string) {
  const pitch = await databases.getDocument(
    databaseId,
    appwriteConfig.pitchCollectionId,
    pitchId
  );
  const [withCreator] = await withCreators([pitch]);
  return withCreator;
}

// ============================== GET USER'S PITCHES
export async function getUserPitches(userId: string) {
  const pitches = await databases.listDocuments(
    databaseId,
    appwriteConfig.pitchCollectionId,
    [Query.equal("creator", userId), Query.orderDesc("$createdAt")]
  );

  return { ...pitches, documents: await withCreators(pitches.documents) };
}

// ============================== UPDATE PITCH
export async function updatePitch(pitch: IUpdatePitch) {
  const hasFileToUpdate = pitch.file.length > 0;

  let videoUrl = pitch.videoUrl;
  let videoId = pitch.videoId;

  if (hasFileToUpdate) {
    const video = await uploadAndGetUrl(pitch.file[0]);
    videoUrl = video.url;
    videoId = video.id;
  }

  try {
    const updated = await databases.updateDocument(
      databaseId,
      appwriteConfig.pitchCollectionId,
      pitch.pitchId,
      {
        caption: pitch.caption,
        videoUrl,
        videoId,
        location: pitch.location,
        types: parseTypes(pitch.types),
      }
    );

    if (hasFileToUpdate) await deleteFile(pitch.videoId);
    return updated;
  } catch (error) {
    if (hasFileToUpdate) await deleteFile(videoId);
    throw error;
  }
}

// ============================== DELETE PITCH
export async function deletePitch(pitchId: string, videoId: string) {
  await databases.deleteDocument(
    databaseId,
    appwriteConfig.pitchCollectionId,
    pitchId
  );
  if (videoId) await deleteFile(videoId);
  return { status: "Ok" };
}

// ============================== LIKE / UNLIKE PITCH
export async function likePitch(pitchId: string, likesArray: string[]) {
  return await databases.updateDocument(
    databaseId,
    appwriteConfig.pitchCollectionId,
    pitchId,
    { likes: likesArray }
  );
}

// ============================================================
// SAVED
// ============================================================

// ============================== SAVE PITCH
export async function savePitch(pitchId: string, userId: string) {
  return await databases.createDocument(
    databaseId,
    appwriteConfig.savedCollectionId,
    ID.unique(),
    { user: userId, pitch: pitchId }
  );
}

// ============================== DELETE SAVED PITCH
export async function deleteSavedPitch(savedRecordId: string) {
  await databases.deleteDocument(
    databaseId,
    appwriteConfig.savedCollectionId,
    savedRecordId
  );
  return { status: "Ok" };
}

// ============================== GET SAVE RECORDS OF A USER
export async function getUserSaves(userId: string) {
  const saves = await databases.listDocuments(
    databaseId,
    appwriteConfig.savedCollectionId,
    [Query.equal("user", userId), Query.orderDesc("$createdAt"), Query.limit(100)]
  );
  return saves.documents;
}

// ============================== GET SAVED PITCHES (full pitch documents)
export async function getSavedPitches(userId: string) {
  const saves = await getUserSaves(userId);
  const ids = saves.map((s) => s.pitch as string);
  if (ids.length === 0) return [];

  const pitches = await databases.listDocuments(
    databaseId,
    appwriteConfig.pitchCollectionId,
    [Query.equal("$id", ids), Query.limit(100)]
  );
  const withCreator = await withCreators(pitches.documents);
  const byId = new Map(withCreator.map((p) => [p.$id, p]));

  // keep "most recently saved first" order, skip pitches that were deleted
  return ids.map((id) => byId.get(id)).filter(Boolean) as Models.Document[];
}

// ============================================================
// USERS
// ============================================================

// ============================== GET USERS
export async function getUsers(role?: UserRole) {
  const queries = [Query.orderDesc("$createdAt"), Query.limit(100)];
  if (role) queries.push(Query.equal("role", role));

  return await databases.listDocuments(
    databaseId,
    appwriteConfig.userCollectionId,
    queries
  );
}

// ============================== GET USER BY ID
export async function getUserById(userId: string) {
  return await databases.getDocument(
    databaseId,
    appwriteConfig.userCollectionId,
    userId
  );
}

// ============================== UPDATE USER
export async function updateUser(user: IUpdateUser) {
  const hasFileToUpdate = user.file.length > 0;

  let imageUrl = user.imageUrl;
  let imageId = user.imageId;

  if (hasFileToUpdate) {
    const image = await uploadAndGetUrl(user.file[0]);
    imageUrl = image.url;
    imageId = image.id;
  }

  try {
    const updatedUser = await databases.updateDocument(
      databaseId,
      appwriteConfig.userCollectionId,
      user.userId,
      { name: user.name, bio: user.bio, imageUrl, imageId }
    );

    if (hasFileToUpdate && user.imageId) await deleteFile(user.imageId);
    return updatedUser;
  } catch (error) {
    if (hasFileToUpdate) await deleteFile(imageId);
    throw error;
  }
}

// ============================================================
// MESSAGES
// ============================================================

export const getConversationId = (a: string, b: string) =>
  [a, b].sort().join("_");

// ============================== SEND MESSAGE
// NOTE: a browser client can't grant another user access to a document in
// Appwrite, so messages are readable by any signed-in user (collection-level
// permission) and only the sender can edit/delete them. The UI only ever shows
// a user their own conversations. For real privacy, add an Appwrite Function.
export async function sendMessage({ senderId, receiverId, text }: INewMessage) {
  await getUserById(receiverId); // make sure the receiver exists

  return await databases.createDocument(
    databaseId,
    appwriteConfig.messageCollectionId,
    ID.unique(),
    {
      conversationId: getConversationId(senderId, receiverId),
      senderId,
      receiverId,
      text,
    }
  );
}

// ============================== GET MESSAGES OF ONE CONVERSATION
export async function getConversation(userId: string, otherId: string) {
  const result = await databases.listDocuments(
    databaseId,
    appwriteConfig.messageCollectionId,
    [
      Query.equal("conversationId", getConversationId(userId, otherId)),
      Query.orderDesc("$createdAt"),
      Query.limit(200),
    ]
  );
  return result.documents.reverse();
}

// ============================== GET INBOX (latest message per person)
export async function getInbox(userId: string) {
  const [sent, received] = await Promise.all([
    databases.listDocuments(databaseId, appwriteConfig.messageCollectionId, [
      Query.equal("senderId", userId),
      Query.orderDesc("$createdAt"),
      Query.limit(100),
    ]),
    databases.listDocuments(databaseId, appwriteConfig.messageCollectionId, [
      Query.equal("receiverId", userId),
      Query.orderDesc("$createdAt"),
      Query.limit(100),
    ]),
  ]);

  const all = [...sent.documents, ...received.documents].sort(
    (a, b) => +new Date(b.$createdAt) - +new Date(a.$createdAt)
  );

  const latest = new Map<string, Models.Document>();
  for (const m of all) {
    const otherId = m.senderId === userId ? m.receiverId : m.senderId;
    if (!latest.has(otherId)) latest.set(otherId, m);
  }

  const otherIds = [...latest.keys()];
  if (otherIds.length === 0) return [];

  const users = await databases.listDocuments(
    databaseId,
    appwriteConfig.userCollectionId,
    [Query.equal("$id", otherIds), Query.limit(100)]
  );
  const byId = new Map(users.documents.map((u) => [u.$id, u]));

  return otherIds
    .map((id) => ({ user: byId.get(id), lastMessage: latest.get(id)! }))
    .filter((c) => c.user);
}
