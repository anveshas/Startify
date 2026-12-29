import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createPitch,
  createUserAccount,
  deletePitch,
  deleteSavedPitch,
  getConversation,
  getCurrentUser,
  getInbox,
  getPitchById,
  getRecentPitches,
  getSavedPitches,
  getUserById,
  getUserPitches,
  getUserSaves,
  getUsers,
  likePitch,
  savePitch,
  sendMessage,
  signInAccount,
  signOutAccount,
  updatePitch,
  updateUser,
} from "../appwrite/api";
import {
  INewMessage,
  INewPitch,
  INewUser,
  IUpdatePitch,
  IUpdateUser,
  Role,
} from "@/types";
import { QUERY_KEYS } from "./queryKeys";
import { INITIAL_USER, useUserContext } from "@/context/userContext";
import { useNavigate } from "react-router-dom";

// ============================== AUTH
export const useCreateUserAccount = () =>
  useMutation({ mutationFn: (user: INewUser) => createUserAccount(user) });

export const useSignInAccount = () =>
  useMutation({
    mutationFn: (user: { email: string; password: string }) =>
      signInAccount(user),
  });

// Logs out, clears all cached data and goes back to the sign-in page
export const useSignOutAccount = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { setUser, setIsAuthenticated } = useUserContext();

  return useMutation({
    mutationFn: signOutAccount,
    onSuccess: () => {
      queryClient.clear();
      setUser(INITIAL_USER);
      setIsAuthenticated(false);
      navigate("/sign-in");
    },
  });
};

// ============================== PITCHES
export const useGetRecentPitches = () =>
  useQuery({
    queryKey: [QUERY_KEYS.GET_RECENT_PITCHES],
    queryFn: getRecentPitches,
  });

export const useGetPitchById = (pitchId: string) =>
  useQuery({
    queryKey: [QUERY_KEYS.GET_PITCH_BY_ID, pitchId],
    queryFn: () => getPitchById(pitchId),
    enabled: !!pitchId,
  });

export const useGetUserPitches = (userId: string) =>
  useQuery({
    queryKey: [QUERY_KEYS.GET_USER_PITCHES, userId],
    queryFn: () => getUserPitches(userId),
    enabled: !!userId,
  });

const useInvalidatePitches = () => {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.GET_RECENT_PITCHES] });
    queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.GET_PITCH_BY_ID] });
    queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.GET_USER_PITCHES] });
    queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.GET_SAVED_PITCHES] });
  };
};

export const useCreatePitch = () => {
  const invalidate = useInvalidatePitches();
  return useMutation({
    mutationFn: (pitch: INewPitch) => createPitch(pitch),
    onSuccess: invalidate,
  });
};

export const useUpdatePitch = () => {
  const invalidate = useInvalidatePitches();
  return useMutation({
    mutationFn: (pitch: IUpdatePitch) => updatePitch(pitch),
    onSuccess: invalidate,
  });
};

export const useDeletePitch = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ pitchId, videoId }: { pitchId: string; videoId: string }) =>
      deletePitch(pitchId, videoId),
    onSuccess: () => {
      // (the deleted pitch's own detail query is left alone: refetching it would 404)
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.GET_RECENT_PITCHES] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.GET_USER_PITCHES] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.GET_SAVED_PITCHES] });
    },
  });
};

export const useLikePitch = () => {
  const invalidate = useInvalidatePitches();
  return useMutation({
    mutationFn: ({
      pitchId,
      likesArray,
    }: {
      pitchId: string;
      likesArray: string[];
    }) => likePitch(pitchId, likesArray),
    onSuccess: invalidate,
  });
};

// ============================== SAVED
export const useGetUserSaves = (userId: string) =>
  useQuery({
    queryKey: [QUERY_KEYS.GET_USER_SAVES, userId],
    queryFn: () => getUserSaves(userId),
    enabled: !!userId,
  });

export const useGetSavedPitches = (userId: string) =>
  useQuery({
    queryKey: [QUERY_KEYS.GET_SAVED_PITCHES, userId],
    queryFn: () => getSavedPitches(userId),
    enabled: !!userId,
  });

const useInvalidateSaves = () => {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.GET_USER_SAVES] });
    queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.GET_SAVED_PITCHES] });
  };
};

export const useSavePitch = () => {
  const invalidate = useInvalidateSaves();
  return useMutation({
    mutationFn: ({ userId, pitchId }: { userId: string; pitchId: string }) =>
      savePitch(pitchId, userId),
    onSuccess: invalidate,
  });
};

export const useDeleteSavedPitch = () => {
  const invalidate = useInvalidateSaves();
  return useMutation({
    mutationFn: (savedRecordId: string) => deleteSavedPitch(savedRecordId),
    onSuccess: invalidate,
  });
};

// ============================== USERS
export const useGetCurrentUser = () =>
  useQuery({
    queryKey: [QUERY_KEYS.GET_CURRENT_USER],
    queryFn: getCurrentUser,
  });

export const useGetUsers = (role?: Role) =>
  useQuery({
    queryKey: [QUERY_KEYS.GET_USERS, role],
    queryFn: () => getUsers(role),
  });

export const useGetUserById = (userId: string) =>
  useQuery({
    queryKey: [QUERY_KEYS.GET_USER_BY_ID, userId],
    queryFn: () => getUserById(userId),
    enabled: !!userId,
  });

export const useUpdateUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (user: IUpdateUser) => updateUser(user),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.GET_CURRENT_USER] });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GET_USER_BY_ID, data.$id],
      });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.GET_USERS] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.GET_RECENT_PITCHES] });
    },
  });
};

// ============================== MESSAGES
export const useGetConversation = (userId: string, otherId: string) =>
  useQuery({
    queryKey: [QUERY_KEYS.GET_CONVERSATION, userId, otherId],
    queryFn: () => getConversation(userId, otherId),
    enabled: !!userId && !!otherId,
    refetchInterval: 4000, // simple "live" updates without realtime
  });

export const useGetInbox = (userId: string) =>
  useQuery({
    queryKey: [QUERY_KEYS.GET_INBOX, userId],
    queryFn: () => getInbox(userId),
    enabled: !!userId,
    refetchInterval: 8000,
  });

export const useSendMessage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (message: INewMessage) => sendMessage(message),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.GET_CONVERSATION] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.GET_INBOX] });
    },
  });
};
