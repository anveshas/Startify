import { createContext, useContext } from "react";
import { IContextType, IUser } from "@/types";

export const INITIAL_USER: IUser = {
  id: "",
  accountId: "",
  name: "",
  username: "",
  email: "",
  imageUrl: "",
  bio: "",
  role: "founder",
};

export const INITIAL_STATE: IContextType = {
  user: INITIAL_USER,
  isLoading: true,
  isAuthenticated: false,
  setUser: () => {},
  setIsAuthenticated: () => {},
  checkAuthUser: async () => false,
};

export const AuthContext = createContext<IContextType>(INITIAL_STATE);
export const useUserContext = () => useContext(AuthContext);
