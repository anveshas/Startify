export type INavLink = {
  imgURL: string;
  route: string;
  label: string;
};

export type Role = "founder" | "investor";

export type IUser = {
  id: string;
  accountId: string;
  name: string;
  username: string;
  email: string;
  imageUrl: string;
  bio: string;
  role: Role;
};

export type IContextType = {
  user: IUser;
  isLoading: boolean;
  isAuthenticated: boolean;
  setUser: React.Dispatch<React.SetStateAction<IUser>>;
  setIsAuthenticated: React.Dispatch<React.SetStateAction<boolean>>;
  checkAuthUser: () => Promise<boolean>;
};

export type INewUser = {
  name: string;
  email: string;
  username: string;
  password: string;
  role: Role;
};

export type IUpdateUser = {
  userId: string;
  name: string;
  bio: string;
  imageId: string;
  imageUrl: string;
  file: File[];
};

export type INewPitch = {
  userId: string;
  caption: string;
  file: File[];
  location: string;
  types?: string;
};

export type IUpdatePitch = {
  pitchId: string;
  caption: string;
  videoId: string;
  videoUrl: string;
  file: File[];
  location: string;
  types?: string;
};

export type INewMessage = {
  senderId: string;
  receiverId: string;
  text: string;
};
