import * as z from "zod";

export const SignupValidation = z.object({
  name: z.string().min(2, { message: "Too Short" }),
  username: z.string().min(2, { message: "Too Short" }),
  email: z.string().email(),
  password: z
    .string()
    .min(8, { message: "Password must be atleast 8 characters" }),
  role: z.enum(["founder", "investor"]),
});

export const SigninValidation = z.object({
  email: z.string().email(),
  password: z
    .string()
    .min(8, { message: "Password must be atleast 8 characters" }),
});

export const PitchValidation = z.object({
  caption: z.string().min(5).max(2200),
  file: z.custom<File[]>(),
  location: z.string().min(2).max(100),
  types: z.string().min(1, { message: "Add at least one type" }),
});

export const ProfileValidation = z.object({
  name: z.string().min(2, { message: "Too Short" }),
  bio: z.string().max(2200),
  file: z.custom<File[]>(),
});
